"""FastAPI application exposing all 8 YEPP! Studio modules, MCP HTTP endpoint, and built SPA."""

from __future__ import annotations

from typing import Any

from fastapi import Body, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

from . import __version__
from .autopilot_engine import build_autopilot_slot, list_autopilot_slots, schedule_autopilot
from .coach_engine import chat_with_coach, execute_action, list_coach_history
from .config import FRONTEND_DIST_DIR, VOICE_PROFILES
from .db import delete_json_record, init_db, list_json_records
from .digital_products import analyze_store, create_digital_product, list_digital_products
from .llm import active_llm_mode
from .mcp_server import handle_mcp_request
from .prompt_engine import generate_prompt
from .research_engine import analyze_trend, find_outliers, search_faceless_channels
from .schemas import (
    AutopilotScheduleRequest,
    CharacterCreateRequest,
    CoachChatRequest,
    DigitalProductRequest,
    PromptGenerateRequest,
    StoreAnalysisRequest,
    VideoCreateRequest,
    YppAuditRequest,
)
from .video_engine import create_character, create_video_project, list_characters, list_video_projects
from .ypp_auditor import audit_channel_catalog

init_db()

app = FastAPI(
    title="YEPP! — YouTube Existential Partner Program Studio",
    version=__version__,
    description="Open-source Digital Maker AI alternative upgraded with 7-Dimension YPP Survival Auditing, MCP Server, and Browser Extension.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "ok": True,
        "version": __version__,
        "mcp_endpoint": "/mcp",
        "llm_mode": active_llm_mode(),
        "voices": VOICE_PROFILES,
    }


# --- 1. Video Maker & Character Vault ---

@app.get("/api/videos")
def api_list_videos():
    return list_video_projects()


@app.post("/api/videos")
def api_create_video(req: VideoCreateRequest):
    return create_video_project(req)


@app.delete("/api/videos/{video_id}")
def api_delete_video(video_id: str):
    ok = delete_json_record("videos", video_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Video not found")
    return {"deleted": True, "id": video_id}


@app.get("/api/characters")
def api_list_characters():
    return list_characters()


@app.post("/api/characters")
def api_create_character(req: CharacterCreateRequest):
    return create_character(req)


# --- 2. YEPP! 7-Dimension Auditor ---

@app.post("/api/yepp/audit")
def api_run_ypp_audit(req: YppAuditRequest):
    return audit_channel_catalog(
        handle_or_url=req.handle_or_url,
        videos=req.videos,
        use_live_ytdlp=req.use_live_ytdlp,
    )


@app.get("/api/yepp/audits")
def api_list_ypp_audits():
    return list_json_records("audits")


# --- 3. Research & Discovery Intelligence ---

@app.get("/api/research/faceless")
def api_faceless_finder(niche: str | None = None, min_subs: int = 0, format: str | None = None, q: str | None = None):
    return search_faceless_channels(niche=niche, min_subs=min_subs, format_type=format, q=q)


@app.get("/api/research/outliers")
def api_outlier_finder(niche: str | None = None, q: str | None = None):
    return find_outliers(niche=niche, q=q)


@app.get("/api/research/trends")
def api_trend_finder(query: str = "AI faceless channels"):
    return analyze_trend(query)


# --- 4. AI Coach ---

@app.get("/api/coach/history")
def api_coach_history():
    return list_coach_history()


@app.post("/api/coach/chat")
def api_coach_chat(req: CoachChatRequest):
    return chat_with_coach(req)


@app.post("/api/coach/execute")
def api_coach_execute(body: dict[str, Any] = Body(...)):
    action_type = str(body.get("action_type") or "")
    payload = dict(body.get("payload") or {})
    try:
        summary, data = execute_action(action_type, payload)
        return {"ok": True, "result_summary": summary, "data": data}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# --- 5. Autopilot Scheduler ---

@app.get("/api/autopilot/slots")
def api_autopilot_slots():
    return list_autopilot_slots()


@app.post("/api/autopilot/schedule")
def api_schedule_autopilot(req: AutopilotScheduleRequest):
    return schedule_autopilot(req)


@app.post("/api/autopilot/slots/{slot_id}/build")
def api_build_autopilot_slot(slot_id: str):
    res = build_autopilot_slot(slot_id)
    if not res:
        raise HTTPException(status_code=404, detail="Autopilot slot not found")
    slot, video = res
    return {"slot": slot, "video": video}


# --- 6. Digital Products & Store Analyzer ---

@app.get("/api/products")
def api_list_products():
    return list_digital_products()


@app.post("/api/products")
def api_create_product(req: DigitalProductRequest):
    return create_digital_product(req)


@app.post("/api/products/analyze-store")
def api_analyze_store(req: StoreAnalysisRequest):
    return analyze_store(req)


# --- 7. AI Prompt Generator ---

@app.post("/api/prompts/generate")
def api_generate_prompt(req: PromptGenerateRequest):
    return generate_prompt(req)


# --- 8. MCP HTTP JSON-RPC 2.0 Endpoint ---

@app.post("/mcp")
def api_mcp_rpc(payload: dict[str, Any] = Body(...)):
    return handle_mcp_request(payload)


# --- Serve built React SPA when present ---

assets_dir = FRONTEND_DIST_DIR / "assets"
if assets_dir.exists():
    app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")


@app.get("/{full_path:path}", include_in_schema=False)
def serve_spa(full_path: str):
    if full_path.startswith("api/") or full_path == "mcp":
        raise HTTPException(status_code=404, detail="Not found")
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)
    return HTMLResponse(
        "<html><body style='background:#020617;color:#e2e8f0;font-family:system-ui;padding:40px'>"
        "<h1>YEPP! API Server Running</h1>"
        "<p>Build frontend via <code>cd frontend && npm install && npm run build</code> to serve the full Studio UI here.</p>"
        "<p>Docs: <a href='/docs' style='color:#10b981'>/docs</a></p></body></html>"
    )
