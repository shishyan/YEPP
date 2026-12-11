import json
import os
import tempfile
import unittest
from pathlib import Path

_TMP_DB = Path(tempfile.gettempdir()) / "yepp_test_mcp.db"
os.environ["YEPP_DB_PATH"] = str(_TMP_DB)

from fastapi.testclient import TestClient  # noqa: E402
from yepp.app import app  # noqa: E402
from yepp.db import init_db  # noqa: E402


class TestMcpProtocol(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if _TMP_DB.exists():
            _TMP_DB.unlink()
        init_db(_TMP_DB)
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls) -> None:
        if _TMP_DB.exists():
            _TMP_DB.unlink()

    def test_mcp_initialize_list_and_call_all_8_tools(self) -> None:
        init_resp = self.client.post("/mcp", json={"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}})
        self.assertEqual(init_resp.status_code, 200)
        self.assertEqual(init_resp.json()["result"]["serverInfo"]["name"], "yepp-mcp")

        list_resp = self.client.post("/mcp", json={"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}})
        tools = list_resp.json()["result"]["tools"]
        self.assertEqual(len(tools), 8)

        calls = [
            ("create_character", {"name": "Nova", "visual_dna": "Teal geometric owl"}),
            ("create_faceless_video", {"topic": "Compounding Knowledge"}),
            ("audit_channel_ypp", {"handle_or_url": "@Benchmark", "use_live_ytdlp": False}),
            ("find_faceless_channels", {"niche": "AI"}),
            ("find_youtube_outliers", {"niche": "Money"}),
            ("analyze_youtube_trend", {"query": "Faceless Shorts"}),
            ("generate_digital_product", {"product_type": "spreadsheet", "niche": "Finance", "title": "Cashflow Tracker"}),
            ("schedule_autopilot_queue", {"topics": ["Lesson 1"]}),
        ]
        for idx, (tool_name, args) in enumerate(calls, start=10):
            r = self.client.post(
                "/mcp",
                json={"jsonrpc": "2.0", "id": idx, "method": "tools/call", "params": {"name": tool_name, "arguments": args}},
            )
            self.assertEqual(r.status_code, 200, f"Failed {tool_name}")
            body = r.json()
            self.assertIn("result", body, f"Error on {tool_name}: {body}")
            text = body["result"]["content"][0]["text"]
            parsed = json.loads(text)
            self.assertIsNotNone(parsed)


if __name__ == "__main__":
    unittest.main()
