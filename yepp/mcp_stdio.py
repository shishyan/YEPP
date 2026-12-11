"""Standalone stdio MCP transport for Claude Code, Antigravity, and Cursor."""

from __future__ import annotations

import json
import sys

from .db import init_db
from .mcp_server import handle_mcp_request


def main() -> None:
    init_db()
    for line in sys.stdin:
        raw = line.strip()
        if not raw:
            continue
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError as exc:
            resp = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": str(exc)}}
            sys.stdout.write(json.dumps(resp) + "\n")
            sys.stdout.flush()
            continue

        # Notifications without id do not require a response unless specified
        if "id" not in payload and payload.get("method", "").startswith("notifications/"):
            continue
        resp = handle_mcp_request(payload)
        sys.stdout.write(json.dumps(resp, ensure_ascii=False) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
