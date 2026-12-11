# YEPP! Architecture & Research Report

> **YEPP! (YouTube Existential Partner Program)** is an open-source, local-first Faceless YouTube Studio, Niche & Outlier Intelligence Suite, Digital Product Builder, Browser Extension, and MCP Server engineered specifically to survive and thrive under modern YouTube Partner Program (YPP) **"Inauthentic / Repetitious Content"** enforcement.

---

## 1. Research Findings: `digitalmaker.ai` Product Teardown

During architectural scoping, we analyzed **Digital Maker AI (`digitalmaker.ai`)** across its creator studio, discovery tools, automation stack, Chrome extension, and AI agent integrations. Digital Maker AI's core value proposition is unifying faceless video creation, niche research, monetization products, and orchestration into one workspace:

### 1.1 Faceless Video Maker & 6 Core Formats
1. **Multi-Scene (`multi_scene`)** — Structured 4–10+ scene documentary/explainer narratives with dynamic pacing and visual transitions.
2. **YouTube Shorts (`shorts`)** — Vertical `9:16` rapid-hook cuts optimized for retention under 60 seconds.
3. **Whiteboard (`whiteboard`)** — Sketch-driven visual reasoning and step-by-step diagram reveals (`whiteboard_draw`).
4. **Animated Podcast (`animated_podcast`)** — Two-angle or host-driven conversational commentary (`podcast_split`).
5. **AI Avatar (`ai_avatar`)** — Presenter-anchored storytelling with consistent character identity.
6. **Single-Scene (`single_scene`)** — Continuous ambient or meditative/monologue visual framing.

### 1.2 5-Stage Video Production Pipeline
Digital Maker AI abstracts faceless production into a deterministic 5-stage flow:
1. **Stage 1 — Topic & Script Architecture**: Hook, tension, mechanism, proof, and takeaway.
2. **Stage 2 — Voiceover Synthesis**: Persona-matched narration with predictable pacing.
3. **Stage 3 — Visual Scene Generation**: Consistent character DNA + style palette (`paper_billions`, `cinematic_noir`, `watercolor_storybook`, `slate_blueprint`, `anime_cel`, `whiteboard_sketch`, `3d_diorama`).
4. **Stage 4 — Captions, Motion & Audio Timing**: Word-level caption cues (`.srt`) and camera motion vectors (`push_in`, `pan_left`, `pan_right`, `whip_pan`, etc.).
5. **Stage 5 — Multi-Format Export & Publishing**: Master render scripts + scheduled release queues.

### 1.3 AI Coach, Discovery Intelligence & Monetization Modules
- **AI Coach**: Conversational assistant translating creator questions into executable studio actions (draft video, inspect channel, search outliers, create character, build digital product, schedule autopilot).
- **Faceless Finder (`3,700+` Channels)**: Indexed directory of faceless channels segmented by niche, subscriber tier, upload velocity, format type, estimated niche RPM, monthly views, and digital product funnel presence.
- **Outlier Finder**: Surfaces breakout videos outperforming their own channel's median views by `3x–10x+`, paired with hook anatomy and remixable angles.
- **Trend Finder**: Evaluates 12-month search momentum, year-over-year growth, saturation level, estimated RPM, rising queries, and concrete video concepts.
- **Autopilot**: Recurring calendar scheduling for consistent publishing cadence.
- **Digital Product Suite & Store Analyzer**: Generates lead magnets and paid products (eBooks, interactive HTML Planners, CSV Spreadsheets, Landing Pages) and models competitor storefront conversion rates, AOV, and funnel hooks.
- **Prompt Generator**: Compiles goal-specific prompts tailored for **7 platforms**: `claude`, `chatgpt`, `gemini`, `notebooklm`, `google_flow`, `antigravity`, and `make_com`.
- **Chrome Extension ("YouTube Channel Stats")**: In-page YouTube overlay displaying channel stats, view velocity, and outlier signals directly while browsing `youtube.com`.
- **MCP HTTP Integration**: Exposes studio tools over Model Context Protocol (`/mcp`) so external coding/AI agents can invoke workflows programmatically.

---

## 2. Why Naive Faceless Automation Fails YPP (The Existential Gap)

While mass-automation tools make it easy to publish high volumes of templated AI videos, YouTube's **July 2025 "Inauthentic / Repetitious Content"** policy updates punish channels exhibiting **content-farm signatures**:
- **Identical Duration & Template Cloning ("Failed Swap Test")**: Publishing dozens of Shorts locked to identical durations (e.g., exact 34s cuts) or identical title prefixes (`"Fact #1..."`, `"Fact #2..."`).
- **High-Velocity Farm Bursts**: Flooding 5–15+ automated uploads in a single 24-hour window.
- **Engagement-Bait CTA Spam**: Repeating robotic `"Subscribe, hit the bell, smash that like, comment below"` filler across every script and description.
- **Undisclosed Synthetic Media**: Omitting YouTube Studio's *Altered or synthetic content* disclosure when realistic AI scenes or cloned voices are present.
- **Duplicate / Compilation Self-Reuse**: Re-uploading near-identical remasters or `>= 40m` stitched compilations without clear differentiation.
- **Title Truncation, Tamil Sandhi & Hashtag Spam**: Cutting titles mid-word near 100 chars, ending Tamil titles on hard sandhi stops (`க்`, `ச்`, `த்`, `ப்`), or stuffing `#viral #fyp #trending`.

---

## 3. YEPP! Existential YPP Survival Architecture

YEPP! retains **100% feature parity** with Digital Maker AI's creator workflow while embedding hard YPP survival guardrails across every engine (`yepp/`):

```
┌──────────────────────────────────────────────────────────────────────┐
│               Clients & Orchestrators                                │
│  React Studio UI (:8787)  │  Chrome/Firefox Extension  │  MCP Agents │
└──────────────┬────────────┴─────────────┬──────────────┴──────┬──────┘
               │ REST / SSE               │ YEPP_API_CALL       │ JSON-RPC 2.0
               ▼                          ▼                     ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   FastAPI Core (`yepp/app.py`)                       │
│  • video_engine.py (5-stage + OpenReel v1.2.0 + Colab L4 exporter)   │
│  • ypp_auditor.py  (7-Dim Existential Scorecard + Zero-CTA guard)    │
│  • research_engine.py (Faceless Finder, Outliers, Trend Analyzer)    │
│  • coach_engine.py (Intent router + executable Action Cards)         │
│  • autopilot_engine.py (<=2/day anti-farm cap + 24h review buffer)   │
│  • digital_products.py (eBook/Planner/CSV/Landing + Store Analyzer)  │
│  • prompt_engine.py (7-platform prompt compiler)                     │
└──────────────┬─────────────────────────────────────────┬─────────────┘
               │                                         │
               ▼                                         ▼
     SQLite (`data/yepp.db`)                Optional Live LLM / yt-dlp
     Zero-dependency local state            (Gemini / OpenAI / Anthropic
                                             with deterministic fallback)
```

### 3.1 The 7-Dimension Existential Scorecard (`yepp/ypp_auditor.py`)
Every audited channel (via live zero-quota `yt-dlp` extraction, custom catalog, or deterministic benchmark preset) is scored across **7 dimensions** (`0–10` each, `70` raw points normalized to `0–100`):

1. **Upload Velocity & Anti-Farm (`upload_velocity`)**: Flags single-day cluster spikes (`> 2` warns, `> 3` penalizes, `> 10` severe farm risk).
2. **Template & Duration Diversity — "Swap Test" (`template_diversity`)**: Measures identical Short duration clustering and title-prefix repetition; enforces dynamic phrase-boundary pacing.
3. **Zero Duplicates & Self-Reuse (`zero_duplicates`)**: Detects normalized title collisions and excessive `>= 40m` compilation ratios (`> 20%`).
4. **Title, Tamil Sandhi & Hashtag Hygiene (`title_hygiene`)**: Catches `>= 98`-char mid-word truncations, trailing Tamil hard sandhi stops (`க்`, `ச்`, `த்`, `ப்`), `#viral/#trending/#fyp` spam, and `> 3` title hashtags.
5. **Synthetic Media Disclosure (`synthetic_disclosure`)**: Audits `contains_synthetic_media` readiness so realistic AI voices/visuals carry YouTube Studio disclosure flags.
6. **Catalog Reach & Dead-Short Drag (`catalog_reach`)**: Tracks `< 10`-view throttling share and stalled Shorts (`< 100` views) dragging channel-wide CTR/impressions.
7. **Policy, YMYL & Zero-CTA Purity (`policy_zero_cta`)**: Runs `assert_zero_cta()` across titles/descriptions and flags unhedged YMYL claims (`guaranteed returns`, `100% cure`, etc.).

**Risk Tiers**:
- **`>= 75.0`**: `Low Risk (YPP-Ready Clean)`
- **`52.0 – 74.9`**: `Moderate Risk (Cleanup Advised)`
- **`< 52.0`**: `High Risk (Inauthentic / Repetitious Content Flag)`

### 3.2 Strict Zero-CTA Invariant (`assert_zero_cta`)
- `yepp/ypp_auditor.py` enforces `assert_zero_cta()` against English and Tamil engagement-bait phrases (`subscribe`, `hit the bell`, `notification bell`, `smash that like`, `like and subscribe`, `comment below`, `சப்ஸ்கிரைப்`, `லைக் பண்ணுங்க`, `பெல் பட்டன்`).
- `yepp/video_engine.py` automatically scrubs accidental CTA phrases when `enforce_zero_cta=True` and reports compliance in `PreFlightChecklist.zero_cta_passed`.
- The browser extension's `content.js` runs the same Zero-CTA check live in the YouTube DOM, flagging violations strictly when `strictZeroCta` is enabled.

### 3.3 Swap-Test Visual & Structural Diversity
- `video_engine.py` computes a `swap_test_uniqueness_score` based on unique camera `motion_vector` assignments (`push_in`, `pan_left`, `pan_right`, `whip_pan`, `whiteboard_draw`, `podcast_split`) and `geometry_kind` diversity (`chart`, `orbit`, `architecture`, `timeline`, `dialogue`, `sketch`) across scenes, paired with transient `~2s` on-screen stamps rather than static slide templates.

### 3.4 `<= 2/day` Anti-Farm Autopilot (`yepp/autopilot_engine.py` & `yepp/config.py`)
- Hard-coded invariant: `MAX_AUTOPILOT_POSTS_PER_DAY = 2`.
- Mandatory human review staging: `DEFAULT_REVIEW_BUFFER_HOURS = 24`, holding queued slots in `ready_for_review` before public release.

### 3.5 OpenReel `v1.2.0` + Colab L4 Cloud Render Policy
- Every generated `VideoProject` outputs:
  - A full **OpenReel Video `schemaVersion: "1.2.0"`** multi-track project JSON (`track-visuals` + `track-captions`) with word-level timings and `.srt` subtitles.
  - A ready-to-run **Colab L4 GPU script (`colab_l4_script`)** targeting `1920x1080` (`16:9`) or `1080x1920` (`9:16`) at `30fps` using `h264_nvenc` with `bt709` colorspace and 1-second GOP cadence (`-g 30`), enforcing zero local master video renders or local Whisper runs on the workstation.

### 3.6 Browser Extension (`extension/`)
- **MV3 Dual-Manifest**: `manifest.json` (Chrome/Edge) and `manifest.firefox.json` (Firefox Gecko `>= 109.0`).
- **On-Page Overlay (`content.js` + `styles.css`)**: Collapsible dark-slate + emerald/amber panel injected on `youtube.com/watch*`, `youtube.com/@*`, and `youtube.com/channel/*`, featuring:
  - DOM metadata extraction (title, channel/handle, views, subs, cadence hints, hashtags).
  - Instant offline-capable client checks (Outlier vs Baseline Estimate + SVG sparkline, Title/Sandhi/Hashtag hygiene, Zero-CTA compliance, Synthetic disclosure reminder).
  - Live backend actions via `background.js` (`YEPP_API_CALL`): **Run Full 7-Dim Audit** (`/api/yepp/audit`), **Outliers** (`/api/research/outliers`), and **Ask YEPP! Coach** (`/api/coach/chat`) with graceful offline fallback.

### 3.7 Dual-Transport MCP Server (`yepp/mcp_server.py` & `yepp/mcp_stdio.py`)
Exposes **8 JSON-RPC 2.0 tools** over both HTTP (`POST /mcp`) and stdio (`python3 -m yepp.mcp_stdio` / `yepp-mcp`):
1. `create_faceless_video`
2. `create_character`
3. `audit_channel_ypp`
4. `find_faceless_channels`
5. `find_youtube_outliers`
6. `analyze_youtube_trend`
7. `generate_digital_product`
8. `schedule_autopilot_queue`
