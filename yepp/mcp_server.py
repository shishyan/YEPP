"""Model Context Protocol (MCP) JSON-RPC 2.0 Server exposing 8 YEPP! tools."""

from __future__ import annotations

import json
from typing import Any

from .autopilot_engine import schedule_autopilot
from .digital_products import create_digital_product
from .research_engine import analyze_trend, find_outliers, search_faceless_channels
from .schemas import (
    AutopilotScheduleRequest,
    CharacterCreateRequest,
    DigitalProductRequest,
    VideoCreateRequest,
)
from .video_engine import create_character, create_video_project
from .ypp_auditor import audit_channel_catalog

MCP_TOOLS: list[dict[str, Any]] = [
    {
        "name": "create_faceless_video",
        "description": "Generate a multi-scene faceless YouTube video or Short with YPP Zero-CTA preflight, SRT captions, OpenReel v1.2.0 project, and Colab L4 script.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "topic": {"type": "string"},
                "format": {"type": "string", "enum": ["multi_scene", "shorts", "whiteboard", "animated_podcast", "ai_avatar", "single_scene"]},
                "style": {"type": "string", "enum": ["paper_billions", "cinematic_noir", "watercolor_storybook", "slate_blueprint", "anime_cel", "whiteboard_sketch", "3d_diorama"]},
                "duration_minutes": {"type": "number"},
                "voice_id": {"type": "string"},
                "character_id": {"type": "string"},
            },
            "required": ["topic"],
        },
    },
    {
        "name": "create_character",
        "description": "Register a recurring character with deterministic visual seed and palette in the Character Vault.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": {"type": "string"},
                "visual_dna": {"type": "string"},
                "role": {"type": "string"},
                "style": {"type": "string"},
            },
            "required": ["name", "visual_dna"],
        },
    },
    {
        "name": "audit_channel_ypp",
        "description": "Run the 7-Dimension YEPP! Existential YouTube Partner Program audit on any @handle or URL.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "handle_or_url": {"type": "string"},
                "use_live_ytdlp": {"type": "boolean"},
            },
            "required": ["handle_or_url"],
        },
    },
    {
        "name": "find_faceless_channels",
        "description": "Search curated faceless YouTube channels by niche, minimum subscribers, and visual format.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "niche": {"type": "string"},
                "min_subs": {"type": "integer"},
                "format": {"type": "string"},
                "q": {"type": "string"},
            },
        },
    },
    {
        "name": "find_youtube_outliers",
        "description": "Discover breakout outlier YouTube videos beating their channel median views by 3x-10x.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "niche": {"type": "string"},
                "q": {"type": "string"},
            },
        },
    },
    {
        "name": "analyze_youtube_trend",
        "description": "Analyze 12-month search momentum, saturation, RPM, and YPP-safe video ideas for a topic.",
        "inputSchema": {
            "type": "object",
            "properties": {"query": {"type": "string"}},
            "required": ["query"],
        },
    },
    {
        "name": "generate_digital_product",
        "description": "Generate an exportable eBook (.md), Planner (.html), Spreadsheet (.csv), or Storefront Landing Page (.html).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "product_type": {"type": "string", "enum": ["ebook", "planner", "spreadsheet", "landing_page"]},
                "niche": {"type": "string"},
                "title": {"type": "string"},
                "price_usd": {"type": "number"},
            },
            "required": ["product_type", "niche", "title"],
        },
    },
    {
        "name": "schedule_autopilot_queue",
        "description": "Schedule a YPP-safe Autopilot release queue (hard <=2 posts/day anti-farm cap + 24h review buffer).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "channel_handle": {"type": "string"},
                "topics": {"type": "array", "items": {"type": "string"}},
                "posts_per_day": {"type": "integer"},
            },
            "required": ["topics"],
        },
    },
]


def _call_tool(name: str, args: dict[str, Any]) -> Any:
    if name == "create_faceless_video":
        return create_video_project(VideoCreateRequest(**args)).model_dump()
    if name == "create_character":
        return create_character(CharacterCreateRequest(**args)).model_dump()
    if name == "audit_channel_ypp":
        return audit_channel_catalog(
            str(args["handle_or_url"]),
            use_live_ytdlp=bool(args.get("use_live_ytdlp", True)),
        ).model_dump()
    if name == "find_faceless_channels":
        return [
            c.model_dump()
            for c in search_faceless_channels(
                niche=args.get("niche"),
                min_subs=int(args.get("min_subs") or 0),
                format_type=args.get("format"),
                q=args.get("q"),
            )[:20]
        ]
    if name == "find_youtube_outliers":
        return [o.model_dump() for o in find_outliers(niche=args.get("niche"), q=args.get("q"))]
    if name == "analyze_youtube_trend":
        return analyze_trend(str(args["query"])).model_dump()
    if name == "generate_digital_product":
        return create_digital_product(DigitalProductRequest(**args)).model_dump()
    if name == "schedule_autopilot_queue":
        return [s.model_dump() for s in schedule_autopilot(AutopilotScheduleRequest(**args))]
    raise ValueError(f"Unknown MCP tool: {name}")


def handle_mcp_request(payload: dict[str, Any]) -> dict[str, Any]:
    req_id = payload.get("id")
    method = payload.get("method")
    params = payload.get("params") or {}

    try:
        if method == "initialize":
            result = {
                "protocolVersion": "2024-11-05",
                "serverInfo": {"name": "yepp-mcp", "version": "1.0.0"},
                "capabilities": {"tools": {}},
            }
        elif method == "tools/list":
            result = {"tools": MCP_TOOLS}
        elif method == "tools/call":
            tool_name = params.get("name", "")
            tool_args = params.get("arguments") or {}
            output = _call_tool(tool_name, tool_args)
            result = {
                "content": [{"type": "text", "text": json.dumps(output, ensure_ascii=False, indent=2)}],
                "isError": False,
            }
        elif method == "ping":
            result = {}
        else:
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "error": {"code": -32601, "message": f"Method not found: {method}"},
            }
        return {"jsonrpc": "2.0", "id": req_id, "result": result}
    except Exception as exc:
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "error": {"code": -32000, "message": str(exc)},
        }
