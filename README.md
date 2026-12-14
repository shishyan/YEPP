# YEPP! — YouTube & YPP Toolkit (`v4.4.0`)

> **Live Web App:** **https://shishyan.github.io/YEPP/**
> **Offline Standalone HTML:** **https://shishyan.github.io/YEPP/downloads/YEPP-Offline-Standalone.html** | [GitHub Release v4.4.0](https://github.com/shishyan/YEPP/releases/tag/v4.4.0)
> **Offline Studio ZIP:** **https://shishyan.github.io/YEPP/downloads/YEPP-Offline-Studio.zip**

**Open-source, local-first YouTube & YPP Toolkit covering Channel Risk Audits, Pre-Upload Policy Checks, Video Script & Scene Builder, Niche Research, Digital Products, Browser Extension, and MCP Server.**

Built for **2025–2027 YouTube Partner Program (YPP) rules** across all creator formats (On-Camera, Podcasts, Gaming, Music, Shopping, Kids, and Faceless) with a choice-driven drill-down workflow and offline-capable browser execution (or auto-connects to the local Python backend + MCP server via `python3 -m yepp`).

---

## Feature Parity & YPP Survival Upgrades

| Capability | Digital Maker AI Baseline | YEPP! Survival Upgrade |
| :--- | :--- | :--- |
| **Faceless Video Studio** | 6 formats (`multi_scene`, `shorts`, `whiteboard`, `animated_podcast`, `ai_avatar`, `single_scene`), 5-stage pipeline | Auto-computes **Swap-Test uniqueness**, exports **OpenReel `v1.2.0`** `.openreel.json` + **Colab L4 `h264_nvenc`** cloud render script |
| **CTA & Spam Hygiene** | Generic AI script generation | **Strict Zero-CTA Invariant (`assert_zero_cta`)** blocks & scrubs subscribe/like/bell spam (English + Tamil) |
| **YPP Risk Auditing** | Basic channel stats | **7-Dimension Existential Scorecard** (`0–100`) via zero-quota `yt-dlp` (Velocity, Swap Test, Duplicates, Sandhi/Title Hygiene, Synthetic Disclosure, Reach Drag, YMYL/Zero-CTA) |
| **Autopilot Scheduler** | Unbounded automated posting | **Hard `<= 2 posts/day` Anti-Farm Cap** + mandatory **24-hour human review buffer** |
| **Research & Outliers** | Faceless channel directory, Outlier & Trend finders | Live searchable directory, `3x–10x` outlier remix hooks, 12-month trend momentum & RPM estimator |
| **AI Coach** | Chat assistant | Intent-routed coach emitting executable **Action Cards** (`create_video`, `audit_channel`, `find_outliers`, `create_character`, `create_product`, `schedule_autopilot`) |
| **Digital Product Suite** | eBooks, Planners, Spreadsheets, Landing Pages | Exportable `.md`, `.html`, `.csv` assets + **Store Analyzer** (conversion rate, AOV, UGC ad angles, funnel gaps) |
| **Prompt Generator** | Multi-tool prompt builder | Compiles tuned prompts for **7 platforms**: Claude, ChatGPT, Gemini, NotebookLM, Google Flow, Antigravity, Make.com |
| **Browser Extension** | Chrome overlay for channel stats | **Chrome/Edge + Firefox MV3** overlay with live Outlier sparkline, Title/Sandhi/Hashtag check, Zero-CTA check, Synthetic reminder, **7-Dim Audit**, and **Ask Coach** |
| **MCP Integration** | Remote MCP HTTP endpoint | Dual **HTTP (`POST /mcp`)** and **stdio (`python3 -m yepp.mcp_stdio`)** JSON-RPC 2.0 server with 8 tools |

---

## 2-Command Quickstart

```bash
pip install -e .
python3 -m yepp
```

- **API & Studio Server**: `http://127.0.0.1:8787` (OpenAPI docs at `http://127.0.0.1:8787/docs`)
- **Optional React UI Build**:
  ```bash
  cd frontend && npm install && npm run build
  ```
- **Optional Live LLM Keys** (works 100% deterministically offline with zero keys; set any one for live LLM synthesis):
  ```bash
  export GEMINI_API_KEY="..."   # or OPENAI_API_KEY / ANTHROPIC_API_KEY
  ```

---

## MCP Setup (Claude Code, Antigravity, Cursor)

YEPP! exposes 8 MCP tools (`create_faceless_video`, `create_character`, `audit_channel_ypp`, `find_faceless_channels`, `find_youtube_outliers`, `analyze_youtube_trend`, `generate_digital_product`, `schedule_autopilot_queue`) over both HTTP and stdio.

### Option A — HTTP Transport (when `python3 -m yepp` is running)

```json
{
  "mcpServers": {
    "yepp": {
      "url": "http://127.0.0.1:8787/mcp"
    }
  }
}
```

### Option B — Stdio Transport (Claude Code / Antigravity / Cursor)

```json
{
  "mcpServers": {
    "yepp": {
      "command": "python3",
      "args": ["-m", "yepp.mcp_stdio"]
    }
  }
}
```

---

## Browser Extension Install (Chrome / Edge & Firefox)

### Chrome / Edge (Manifest V3)
1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the [`extension/`](extension/) folder.
4. Visit any `youtube.com/watch*`, `youtube.com/@*`, or `youtube.com/channel/*` page to use the collapsible **YEPP!** badge, sparkline, client-side hygiene checks, **Run Full 7-Dim Audit**, and **Ask YEPP! Coach** drawer.

### Firefox (Manifest V3)
1. Temporarily swap or copy `extension/manifest.firefox.json` to `extension/manifest.json` (or package `extension/` with `manifest.firefox.json` renamed to `manifest.json`).
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select `manifest.json` inside [`extension/`](extension/).

Configure custom local server URLs, auto-injection, and strict Zero-CTA enforcement anytime in **Extension Options**.

---

## Documentation

- Deep architectural breakdown & Digital Maker AI research findings: [`docs/ARCHITECTURE_AND_RESEARCH.md`](docs/ARCHITECTURE_AND_RESEARCH.md)

---

## License

Released under the [MIT License](LICENSE).
