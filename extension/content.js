/**
 * YEPP! YouTube Content Script Overlay
 * Runs non-intrusively on youtube.com/watch*, /@*, and /channel/* pages.
 */

(() => {
  const extApi = typeof browser !== "undefined" ? browser : chrome;
  const ROOT_ID = "yepp-overlay-root";

  const CTA_PATTERNS = [
    /\bsubscribe\b/i,
    /\bhit the bell\b/i,
    /\bnotification bell\b/i,
    /\bsmash (the )?like\b/i,
    /\blike and share\b/i,
    /\bcomment below\b/i,
    /\bdon'?t forget to like\b/i,
    /\bfollow me\b/i,
    /\bcheck out my link\b/i
  ];

  const SYNTHETIC_HINT_PATTERNS = [
    /\bai[- ]generated\b/i,
    /\bsynthetic\b/i,
    /\baltered or synthetic\b/i,
    /\bvoiceover\b/i,
    /\belevenlabs\b/i,
    /\bgoogle flow\b/i,
    /\bfaceless\b/i,
    /\bai animation\b/i
  ];

  const state = {
    collapsed: true,
    settings: {
      serverUrl: "http://127.0.0.1:8787",
      autoInject: true,
      strictZeroCta: true,
      defaultHandle: ""
    },
    lastUrl: "",
    meta: null,
    hygiene: null,
    auditResult: null,
    outliersResult: null,
    coachReply: null,
    busyAudit: false,
    busyOutliers: false,
    busyCoach: false
  };

  function isSupportedPage(urlStr) {
    try {
      const u = new URL(urlStr || window.location.href);
      if (!u.hostname.endsWith("youtube.com")) return false;
      return (
        u.pathname.startsWith("/watch") ||
        u.pathname.startsWith("/@") ||
        u.pathname.startsWith("/channel/")
      );
    } catch (_err) {
      return false;
    }
  }

  function parseCompactNumber(text) {
    if (!text) return null;
    const cleaned = String(text).replace(/,/g, "").trim();
    const m = cleaned.match(/(\d+(?:\.\d+)?)\s*([KMB])?/i);
    if (!m) return null;
    const base = parseFloat(m[1]);
    if (Number.isNaN(base)) return null;
    const suffix = (m[2] || "").toUpperCase();
    const mult = suffix === "K" ? 1e3 : suffix === "M" ? 1e6 : suffix === "B" ? 1e9 : 1;
    return Math.round(base * mult);
  }

  function formatCompact(num) {
    if (num === null || num === undefined || Number.isNaN(num)) return "—";
    if (num >= 1e6) return `${(num / 1e6).toFixed(1)}M`;
    if (num >= 1e3) return `${(num / 1e3).toFixed(1)}K`;
    return String(num);
  }

  function firstText(selectors) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.textContent && el.textContent.trim()) {
        return el.textContent.trim();
      }
    }
    return "";
  }

  function extractHandleFromPathOrDom() {
    const path = window.location.pathname;
    const handleMatch = path.match(/^\/(@[^/]+)/);
    if (handleMatch) return handleMatch[1];

    const channelLink = document.querySelector(
      "#owner ytd-channel-name a, ytd-video-owner-renderer a[href*='/@'], #channel-handle"
    );
    if (channelLink) {
      const href = channelLink.getAttribute("href") || "";
      const hm = href.match(/\/(@[^/?]+)/);
      if (hm) return hm[1];
      const txt = (channelLink.textContent || "").trim();
      if (txt.startsWith("@")) return txt;
    }

    const chanIdMatch = path.match(/^\/channel\/(UC[\w-]+)/);
    if (chanIdMatch) return chanIdMatch[1];
    return state.settings.defaultHandle || "";
  }

  function extractVisibleChannelCards() {
    const cards = Array.from(
      document.querySelectorAll("ytd-rich-grid-media, ytd-grid-video-renderer, ytm-shorts-lockup-view-model")
    ).slice(0, 12);
    const items = [];
    for (const card of cards) {
      const titleEl = card.querySelector("#video-title, h3");
      const metaSpans = Array.from(card.querySelectorAll("#metadata-line span, .inline-metadata-item"));
      const viewsText = metaSpans[0] ? metaSpans[0].textContent.trim() : "";
      const ageText = metaSpans[1] ? metaSpans[1].textContent.trim() : "";
      const views = parseCompactNumber(viewsText);
      const title = titleEl ? titleEl.textContent.trim() : "";
      if (title || views !== null) {
        items.push({ title, views: views || 0, ageText });
      }
    }
    return items;
  }

  function inferCadenceHint(publishText, channelCards) {
    if (channelCards.length > 0) {
      const ages = channelCards.map((c) => c.ageText).filter(Boolean);
      const recentDays = ages.filter((a) => /\b(hour|hours|day|days)\b/i.test(a)).length;
      if (recentDays >= 4) return `~${recentDays}+ recent/wk`;
      if (ages[0]) return `Latest: ${ages[0]}`;
    }
    if (publishText) {
      return publishText.replace(/^Premiered\s+/i, "").trim();
    }
    return "Cadence n/a";
  }

  function extractYouTubeMetadata() {
    const path = window.location.pathname;
    const isWatch = path.startsWith("/watch");
    const pageType = isWatch ? "watch" : "channel";

    const channelName =
      firstText([
        "#owner ytd-channel-name #text",
        "ytd-video-owner-renderer ytd-channel-name a",
        "#channel-name #text",
        "yt-page-header-view-model h1",
        "#channel-header-container #text"
      ]) || "YouTube Channel";

    const handle = extractHandleFromPathOrDom();
    const subText = firstText([
      "#owner-sub-count",
      "#subscriber-count",
      "yt-content-metadata-view-model span"
    ]);
    const subscribers = parseCompactNumber(subText);

    const videoTitle = isWatch
      ? firstText([
          "h1.ytd-watch-metadata yt-formatted-string",
          "#title h1 yt-formatted-string",
          "#above-the-fold #title h1"
        ]) || document.title.replace(/\s*-\s*YouTube\s*$/, "").trim()
      : "";

    const viewsText = isWatch
      ? firstText([
          "ytd-watch-info-text #tooltip",
          "#info-container yt-formatted-string#info span",
          "ytd-video-view-count-renderer span.view-count",
          "#info-strings yt-formatted-string"
        ])
      : "";
    const views = parseCompactNumber(viewsText);

    const publishText = isWatch
      ? firstText([
          "#info-strings yt-formatted-string:nth-child(2)",
          "#info-container yt-formatted-string#info span:nth-child(3)"
        ])
      : "";

    const descriptionSnippet = isWatch
      ? firstText([
          "#description-inline-expander yt-attributed-string",
          "#description-inner",
          "#snippet-text"
        ]).slice(0, 1200)
      : firstText(["#channel-tagline", "#description-container"]).slice(0, 600);

    const hashtagEls = Array.from(document.querySelectorAll('a[href*="/hashtag/"]'));
    const hashtags = Array.from(
      new Set(
        hashtagEls
          .map((a) => (a.textContent || "").trim())
          .filter((t) => t.startsWith("#"))
      )
    );

    const channelCards = isWatch ? [] : extractVisibleChannelCards();
    const cadenceHint = inferCadenceHint(publishText, channelCards);

    return {
      url: window.location.href,
      pageType,
      videoTitle,
      channelName,
      handle: handle || channelName,
      subscribers,
      views,
      publishText,
      cadenceHint,
      descriptionSnippet,
      hashtags,
      channelCards
    };
  }

  function runClientHygieneChecks(meta) {
    const textToScan = `${meta.videoTitle || ""}\n${meta.descriptionSnippet || ""}`;
    const checks = [];
    let score = 100;

    // 1. Outlier vs Baseline Estimate
    let multiplier = null;
    let series = [24, 31, 28, 35, 32, 39];
    if (meta.pageType === "watch" && meta.views !== null) {
      const estBaseline = meta.subscribers ? Math.max(500, Math.round(meta.subscribers * 0.12)) : 5000;
      multiplier = +(meta.views / estBaseline).toFixed(2);
      series = [22, 26, 24, 29, 27, Math.min(95, Math.max(18, Math.round(multiplier * 24)))];
      const status = multiplier >= 2.0 ? "pass" : multiplier >= 0.6 ? "warn" : "warn";
      checks.push({
        name: "Outlier vs Baseline Est.",
        status,
        badge: `${multiplier}x`,
        detail: `${formatCompact(meta.views)} views vs ~${formatCompact(estBaseline)} est. sub baseline`
      });
    } else if (meta.channelCards.length >= 2) {
      const sorted = meta.channelCards.map((c) => c.views).sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)] || 1;
      const top = Math.max(...sorted);
      multiplier = +(top / Math.max(1, median)).toFixed(2);
      series = meta.channelCards
        .slice(0, 8)
        .reverse()
        .map((c) => Math.max(10, Math.min(95, Math.round((c.views / Math.max(1, top)) * 90))));
      checks.push({
        name: "Channel Outlier Spread",
        status: multiplier >= 2.0 ? "pass" : "warn",
        badge: `${multiplier}x peak`,
        detail: `Median ~${formatCompact(median)} across ${meta.channelCards.length} visible uploads`
      });
    } else {
      checks.push({
        name: "Outlier vs Baseline Est.",
        status: "warn",
        badge: "n/a",
        detail: "Open a video or Videos tab to sample baseline view spread"
      });
    }

    // 2. Title / Sandhi / Hashtag Hygiene
    const title = meta.videoTitle || "";
    const titleIssues = [];
    if (title) {
      if (title.length > 85) titleIssues.push(`long title (${title.length} chars)`);
      if (title.length < 12) titleIssues.push("very short title");
      if (/[!?]{3,}/.test(title)) titleIssues.push("punctuation spam");
      const capsWords = title.split(/\s+/).filter((w) => w.length >= 4 && w === w.toUpperCase() && /[A-Z]/.test(w));
      if (capsWords.length >= 3) titleIssues.push("excessive ALL-CAPS");
      const longTamilToken = title.split(/\s+/).find((w) => /[\u0B80-\u0BFF]/.test(w) && w.length > 22);
      if (longTamilToken) titleIssues.push("long Tamil sandhi compound — split for readability");
    }
    if (meta.hashtags.length > 3) {
      titleIssues.push(`${meta.hashtags.length} hashtags (keep <= 3)`);
    }
    if (titleIssues.length > 0) score -= Math.min(24, titleIssues.length * 10);
    checks.push({
      name: "Title / Sandhi / Hashtags",
      status: titleIssues.length === 0 ? "pass" : "warn",
      badge: titleIssues.length === 0 ? "Clean" : `${titleIssues.length} note`,
      detail:
        titleIssues.length === 0
          ? title
            ? `${title.length} chars, ${meta.hashtags.length} hashtags — crisp readability`
            : `${meta.hashtags.length} hashtags detected on channel`
          : titleIssues.join("; ")
    });

    // 3. Zero-CTA Compliance Check
    const ctaHits = [];
    for (const rx of CTA_PATTERNS) {
      const m = textToScan.match(rx);
      if (m) ctaHits.push(m[0]);
    }
    const zeroCtaFail = ctaHits.length > 0;
    if (zeroCtaFail) {
      score -= state.settings.strictZeroCta ? 28 : 15;
    }
    checks.push({
      name: "Zero-CTA Compliance",
      status: zeroCtaFail ? (state.settings.strictZeroCta ? "fail" : "warn") : "pass",
      badge: zeroCtaFail ? `${ctaHits.length} hit` : "Zero-CTA",
      detail: zeroCtaFail
        ? `Detected: "${ctaHits.slice(0, 3).join('", "')}" — remove engagement-bait CTAs`
        : "No subscribe/like/bell spam found in visible title or description"
    });

    // 4. Synthetic Disclosure Reminder
    const hasSyntheticText = SYNTHETIC_HINT_PATTERNS.some((rx) => rx.test(textToScan));
    const hasExplicitDisclosure = /altered or synthetic|synthetic content|ai-generated/i.test(
      meta.descriptionSnippet || ""
    );
    if (hasSyntheticText && !hasExplicitDisclosure) {
      score -= 10;
    }
    checks.push({
      name: "Synthetic Disclosure",
      status: hasExplicitDisclosure ? "pass" : hasSyntheticText ? "warn" : "pass",
      badge: hasExplicitDisclosure ? "Disclosed" : hasSyntheticText ? "Verify" : "Reminder",
      detail: hasExplicitDisclosure
        ? "Synthetic/AI disclosure note visible in metadata"
        : hasSyntheticText
          ? "AI/faceless cues detected — verify YouTube Studio altered-content checkbox"
          : "If using AI voices or generated visuals, enable YouTube synthetic disclosure"
    });

    score = Math.max(0, Math.min(100, score));
    const tierStatus = score >= 80 ? "pass" : score >= 55 ? "warn" : "fail";

    return {
      score,
      tierStatus,
      multiplier,
      series,
      checks
    };
  }

  function buildSparklineSvg(values, status) {
    const nums = values && values.length >= 2 ? values : [20, 35, 30, 48, 42, 65];
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const span = Math.max(1, max - min);
    const w = 112;
    const h = 30;
    const pts = nums.map((v, i) => {
      const x = Math.round((i / (nums.length - 1)) * (w - 6) + 3);
      const y = Math.round(h - 4 - ((v - min) / span) * (h - 8));
      return `${x},${y}`;
    });
    const stroke = status === "fail" ? "#f87171" : status === "warn" ? "#fbbf24" : "#10b981";
    return `<svg class="yepp-sparkline" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <polyline fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(" ")}" />
    </svg>`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function callBackground(type, payload) {
    return new Promise((resolve) => {
      try {
        extApi.runtime.sendMessage({ type, payload }, (resp) => {
          if (extApi.runtime && extApi.runtime.lastError) {
            resolve({
              ok: false,
              offline: true,
              error: extApi.runtime.lastError.message || "Extension background error"
            });
            return;
          }
          resolve(resp || { ok: false, offline: true, error: "Empty response" });
        });
      } catch (err) {
        resolve({ ok: false, offline: true, error: String(err) });
      }
    });
  }

  async function handleRunAudit() {
    if (state.busyAudit || !state.meta) return;
    state.busyAudit = true;
    render();

    const sampleVideos = [];
    if (state.meta.pageType === "watch" && state.meta.videoTitle) {
      sampleVideos.push({
        id: new URL(window.location.href).searchParams.get("v") || "watch_01",
        title: state.meta.videoTitle,
        views: state.meta.views || 0,
        duration_sec: 180,
        is_short: window.location.pathname.includes("/shorts/"),
        description: state.meta.descriptionSnippet || ""
      });
    } else if (state.meta.channelCards.length > 0) {
      state.meta.channelCards.forEach((c, idx) => {
        sampleVideos.push({
          id: `dom_${idx + 1}`,
          title: c.title || `Video ${idx + 1}`,
          views: c.views || 0,
          duration_sec: 240,
          is_short: false,
          description: ""
        });
      });
    }

    const resp = await callBackground("YEPP_API_CALL", {
      endpoint: "/api/yepp/audit",
      method: "POST",
      body: {
        handle_or_url: state.meta.handle || window.location.href,
        use_live_ytdlp: true,
        videos: sampleVideos.length > 0 ? sampleVideos : null
      }
    });

    state.busyAudit = false;
    state.auditResult = resp;
    render();
  }

  async function handleFindOutliers() {
    if (state.busyOutliers || !state.meta) return;
    state.busyOutliers = true;
    render();

    const resp = await callBackground("YEPP_API_CALL", {
      endpoint: "/api/research/outliers",
      method: "GET",
      query: {
        q: (state.meta.videoTitle || state.meta.channelName || "").slice(0, 60)
      }
    });

    state.busyOutliers = false;
    state.outliersResult = resp;
    render();
  }

  async function handleCoachAsk(promptText) {
    const clean = String(promptText || "").trim();
    if (!clean || state.busyCoach) return;
    state.busyCoach = true;
    render();

    const contextPrefix = state.meta
      ? `[YouTube Context: channel=${state.meta.handle}, title="${state.meta.videoTitle || "channel page"}", local_score=${state.hygiene ? state.hygiene.score : "?"}/100] `
      : "";

    const resp = await callBackground("YEPP_API_CALL", {
      endpoint: "/api/coach/chat",
      method: "POST",
      body: {
        message: `${contextPrefix}${clean}`,
        execute_immediately: false
      }
    });

    state.busyCoach = false;
    state.coachReply = resp;
    render();
  }

  function buildOfflineAuditFallback() {
    const h = state.hygiene;
    return `
      <div class="yepp-offline-banner">
        <strong>Offline Mode:</strong> Local YEPP! server unreachable at <code>${escapeHtml(state.settings.serverUrl)}</code>.
        Start it with <code>python3 -m yepp</code> for live 7-Dimension yt-dlp audits.
        <div style="margin-top:4px;">Client-side hygiene score: <strong>${h.score}/100</strong></div>
      </div>
    `;
  }

  function renderAuditSection() {
    const res = state.auditResult;
    if (!res) return "";
    if (!res.ok) {
      return res.offline
        ? buildOfflineAuditFallback()
        : `<div class="yepp-offline-banner">Audit error: ${escapeHtml(res.error)}</div>`;
    }

    const r = res.data || {};
    const overall = Number(r.overall_score || 0).toFixed(1);
    const dims = Array.isArray(r.dimensions) ? r.dimensions : [];
    const dimsHtml = dims
      .map((d) => {
        const pct = Math.max(4, Math.min(100, Math.round(((d.score || 0) / (d.max_score || 10)) * 100)));
        const color = d.status === "pass" ? "#10b981" : d.status === "warn" ? "#f59e0b" : "#ef4444";
        return `
          <div class="yepp-dim-row" title="${escapeHtml(d.finding)}">
            <div class="yepp-dim-head">
              <span>${escapeHtml(d.name)}</span>
              <span style="color:${color};font-weight:700;">${d.score}/${d.max_score || 10}</span>
            </div>
            <div class="yepp-bar-track">
              <div class="yepp-bar-fill" style="width:${pct}%;background:${color};"></div>
            </div>
          </div>
        `;
      })
      .join("");

    const rem = Array.isArray(r.remediation_checklist) ? r.remediation_checklist.slice(0, 3) : [];
    const remHtml = rem.length
      ? `<div class="yepp-muted" style="margin-top:6px;">Next fix: ${escapeHtml(rem[0])}</div>`
      : "";

    return `
      <div class="yepp-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>7-Dim Survival Audit</strong>
          <span class="yepp-score-chip ${
            Number(overall) >= 56 ? "yepp-score-pass" : Number(overall) >= 40 ? "yepp-score-warn" : "yepp-score-fail"
          }">${overall}/70</span>
        </div>
        <div class="yepp-muted" style="margin-top:2px;">${escapeHtml(r.risk_tier || "")} · ${r.total_videos_analyzed || 0} videos</div>
        ${dimsHtml}
        ${remHtml}
      </div>
    `;
  }

  function renderOutliersSection() {
    const res = state.outliersResult;
    if (!res) return "";
    if (!res.ok) {
      return `<div class="yepp-offline-banner">Outliers offline (${escapeHtml(res.error)}). Run <code>python3 -m yepp</code> to query local Outlier DB.</div>`;
    }
    const list = Array.isArray(res.data) ? res.data : (res.data && res.data.items) || [];
    const top = list.slice(0, 3);
    if (top.length === 0) {
      return `<div class="yepp-card yepp-muted">No matching outliers returned yet.</div>`;
    }
    return `
      <div class="yepp-card">
        <strong>Outlier Benchmarks</strong>
        <div class="yepp-checks-list" style="margin-top:6px;">
          ${top
            .map(
              (o) => `
            <div class="yepp-check-row">
              <div>
                <div class="yepp-check-name">${escapeHtml(o.title)}</div>
                <div class="yepp-check-detail">${escapeHtml(o.channel_handle)} · ${formatCompact(o.views)} views</div>
              </div>
              <span class="yepp-score-chip yepp-score-pass">${o.outlier_multiplier}x</span>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderCoachSection() {
    const res = state.coachReply;
    let bodyHtml = "";
    if (res) {
      if (res.ok && res.data) {
        const card = res.data.action_card
          ? `\n\n[Suggested Action: ${res.data.action_card.label} — ${res.data.action_card.summary}]`
          : "";
        bodyHtml = `<div class="yepp-coach-reply">${escapeHtml((res.data.content || "") + card)}</div>`;
      } else {
        bodyHtml = `<div class="yepp-offline-banner">Coach offline: ${escapeHtml(res.error)}. Local hygiene tips: keep titles under 70 chars, zero CTA spam, and enable synthetic disclosure when needed.</div>`;
      }
    }

    return `
      <div class="yepp-coach-drawer">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>Ask YEPP! Coach</strong>
          <span class="yepp-muted">${escapeHtml(state.settings.serverUrl)}</span>
        </div>
        <div class="yepp-chip-row">
          <button type="button" class="yepp-chip" data-coach-prompt="Audit YPP survival risk for this channel">Audit risk</button>
          <button type="button" class="yepp-chip" data-coach-prompt="Suggest 3 Zero-CTA curiosity titles">Zero-CTA titles</button>
          <button type="button" class="yepp-chip" data-coach-prompt="Create a multi-scene paper_billions remix plan">Remix plan</button>
        </div>
        <form class="yepp-coach-form" id="yepp-coach-form">
          <input
            type="text"
            class="yepp-coach-input"
            id="yepp-coach-input"
            placeholder="Ask coach about hook, YPP risk, or remix..."
            ${state.busyCoach ? "disabled" : ""}
          />
          <button type="submit" class="yepp-icon-btn" ${state.busyCoach ? "disabled" : ""}>
            ${state.busyCoach ? "..." : "Ask"}
          </button>
        </form>
        ${bodyHtml}
      </div>
    `;
  }

  function ensureRoot() {
    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = document.createElement("div");
      root.id = ROOT_ID;
      document.body.appendChild(root);
    }
    return root;
  }

  function removeRoot() {
    const root = document.getElementById(ROOT_ID);
    if (root) root.remove();
  }

  function render() {
    if (!state.settings.autoInject || !isSupportedPage(window.location.href)) {
      removeRoot();
      return;
    }

    if (!state.meta || !state.hygiene) return;
    const root = ensureRoot();
    const { meta, hygiene } = state;

    if (state.collapsed) {
      root.innerHTML = `
        <button type="button" class="yepp-pill-btn" id="yepp-expand-btn" title="Open YEPP! Hygiene & Audit Overlay">
          <span class="yepp-logo-mark"><span class="yepp-logo-y">Y</span><span class="yepp-logo-bang">!</span></span>
          <span>YEPP!</span>
          <span class="yepp-score-chip yepp-score-${hygiene.tierStatus}">${hygiene.score}/100</span>
        </button>
      `;
      const btn = root.querySelector("#yepp-expand-btn");
      if (btn) {
        btn.addEventListener("click", () => {
          state.collapsed = false;
          render();
        });
      }
      return;
    }

    const checksHtml = hygiene.checks
      .map(
        (c) => `
      <div class="yepp-check-row">
        <div>
          <div class="yepp-check-name">${escapeHtml(c.name)}</div>
          <div class="yepp-check-detail">${escapeHtml(c.detail)}</div>
        </div>
        <span class="yepp-score-chip yepp-score-${c.status}">${escapeHtml(c.badge)}</span>
      </div>
    `
      )
      .join("");

    root.innerHTML = `
      <div class="yepp-panel" role="region" aria-label="YEPP YouTube Overlay">
        <div class="yepp-header">
          <div class="yepp-header-left">
            <span class="yepp-logo-mark"><span class="yepp-logo-y">Y</span><span class="yepp-logo-bang">!</span></span>
            <div class="yepp-title-stack">
              <span class="yepp-brand-title">YEPP! YPP Hygiene</span>
              <span class="yepp-brand-sub">${escapeHtml(meta.handle)} · ${meta.pageType === "watch" ? "Watch" : "Channel"}</span>
            </div>
          </div>
          <div class="yepp-header-actions">
            <button type="button" class="yepp-icon-btn" id="yepp-refresh-btn" title="Re-scan DOM">Scan</button>
            <button type="button" class="yepp-icon-btn" id="yepp-studio-btn" title="Open YEPP Studio">Studio</button>
            <button type="button" class="yepp-icon-btn" id="yepp-collapse-btn" title="Collapse">—</button>
          </div>
        </div>

        <div class="yepp-body">
          <div class="yepp-card">
            <div class="yepp-spark-row">
              <div>
                <div style="font-weight:700;color:#f8fafc;">${escapeHtml(meta.channelName)}</div>
                <div class="yepp-muted">${escapeHtml(meta.videoTitle ? meta.videoTitle.slice(0, 62) : meta.cadenceHint)}</div>
              </div>
              ${buildSparklineSvg(hygiene.series, hygiene.tierStatus)}
            </div>
            <div class="yepp-meta-grid">
              <div class="yepp-stat-box">
                <div class="yepp-stat-label">Views</div>
                <div class="yepp-stat-val">${formatCompact(meta.views)}</div>
              </div>
              <div class="yepp-stat-box">
                <div class="yepp-stat-label">Subs</div>
                <div class="yepp-stat-val">${formatCompact(meta.subscribers)}</div>
              </div>
              <div class="yepp-stat-box">
                <div class="yepp-stat-label">Hygiene</div>
                <div class="yepp-stat-val">${hygiene.score}/100</div>
              </div>
            </div>
          </div>

          <div class="yepp-checks-list">${checksHtml}</div>

          <div class="yepp-btn-row">
            <button type="button" class="yepp-btn-primary" id="yepp-audit-btn" ${state.busyAudit ? "disabled" : ""}>
              ${state.busyAudit ? "Auditing..." : "Run Full 7-Dim Audit"}
            </button>
            <button type="button" class="yepp-btn-secondary" id="yepp-outliers-btn" ${state.busyOutliers ? "disabled" : ""}>
              ${state.busyOutliers ? "..." : "Outliers"}
            </button>
          </div>

          ${renderAuditSection()}
          ${renderOutliersSection()}
          ${renderCoachSection()}
        </div>
      </div>
    `;

    root.querySelector("#yepp-collapse-btn")?.addEventListener("click", () => {
      state.collapsed = true;
      render();
    });
    root.querySelector("#yepp-refresh-btn")?.addEventListener("click", () => {
      refreshMetadataAndRender();
    });
    root.querySelector("#yepp-studio-btn")?.addEventListener("click", () => {
      window.open(state.settings.serverUrl, "_blank", "noopener");
    });
    root.querySelector("#yepp-audit-btn")?.addEventListener("click", handleRunAudit);
    root.querySelector("#yepp-outliers-btn")?.addEventListener("click", handleFindOutliers);

    root.querySelectorAll("[data-coach-prompt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        handleCoachAsk(btn.getAttribute("data-coach-prompt"));
      });
    });

    const coachForm = root.querySelector("#yepp-coach-form");
    coachForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = root.querySelector("#yepp-coach-input");
      if (input && input.value.trim()) {
        handleCoachAsk(input.value);
      }
    });
  }

  function refreshMetadataAndRender() {
    if (!isSupportedPage(window.location.href)) {
      removeRoot();
      return;
    }
    state.meta = extractYouTubeMetadata();
    state.hygiene = runClientHygieneChecks(state.meta);
    render();
  }

  async function init() {
    const resp = await callBackground("YEPP_GET_SETTINGS", {});
    if (resp && resp.ok && resp.settings) {
      state.settings = resp.settings;
    }
    state.lastUrl = window.location.href;
    refreshMetadataAndRender();

    // Delayed second pass so YouTube Polymer/Lit metadata finishes hydrating
    setTimeout(refreshMetadataAndRender, 1600);

    window.addEventListener("yt-navigate-finish", () => {
      state.auditResult = null;
      state.outliersResult = null;
      state.lastUrl = window.location.href;
      setTimeout(refreshMetadataAndRender, 900);
    });

    setInterval(() => {
      if (window.location.href !== state.lastUrl) {
        state.lastUrl = window.location.href;
        state.auditResult = null;
        state.outliersResult = null;
        setTimeout(refreshMetadataAndRender, 900);
      }
    }, 1500);
  }

  init();
})();
