import os
import tempfile
import unittest
from pathlib import Path

_TMP_DB = Path(tempfile.gettempdir()) / "yepp_test_suite.db"
os.environ["YEPP_DB_PATH"] = str(_TMP_DB)

from fastapi.testclient import TestClient  # noqa: E402
from yepp.app import app  # noqa: E402
from yepp.db import init_db  # noqa: E402


class TestApiEndpoints(unittest.TestCase):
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

    def test_health_and_video_lifecycle(self) -> None:
        h = self.client.get("/api/health")
        self.assertEqual(h.status_code, 200)
        self.assertTrue(h.json()["ok"])

        ch = self.client.post(
            "/api/characters",
            json={
                "name": "Bala-Rishi",
                "role": "Wisdom Guide",
                "visual_dna": "Ivory kurta, bright eyes, paper-cut studio style",
                "style": "paper_billions",
            },
        )
        self.assertEqual(ch.status_code, 200)
        char_id = ch.json()["id"]

        vid = self.client.post(
            "/api/videos",
            json={
                "topic": "Why Most Productivity Trackers Fail",
                "format": "multi_scene",
                "style": "paper_billions",
                "duration_minutes": 2.0,
                "character_id": char_id,
                "custom_script": "Most trackers fail because friction exceeds reward.\nPlease subscribe for more!",
                "enforce_zero_cta": True,
            },
        )
        self.assertEqual(vid.status_code, 200)
        data = vid.json()
        self.assertTrue(data["preflight"]["zero_cta_passed"])
        self.assertEqual(data["openreel_project"]["schemaVersion"], "1.2.0")
        self.assertIn("colab new --gpu l4", data["colab_l4_script"])

        listed = self.client.get("/api/videos")
        self.assertEqual(listed.status_code, 200)
        self.assertTrue(any(v["id"] == data["id"] for v in listed.json()))

    def test_research_coach_autopilot_products_prompts(self) -> None:
        fc = self.client.get("/api/research/faceless?niche=Money")
        self.assertEqual(fc.status_code, 200)
        self.assertGreaterEqual(len(fc.json()), 1)

        out = self.client.get("/api/research/outliers")
        self.assertEqual(out.status_code, 200)
        self.assertGreaterEqual(len(out.json()), 5)

        tr = self.client.get("/api/research/trends?query=AI+Automation")
        self.assertEqual(tr.status_code, 200)
        self.assertEqual(len(tr.json()["monthly_series"]), 12)

        coach = self.client.post(
            "/api/coach/chat",
            json={"message": "Audit @DemoCreator for YPP risk", "execute_immediately": True},
        )
        self.assertEqual(coach.status_code, 200)
        self.assertTrue(coach.json()["action_card"]["executed"])

        ap = self.client.post(
            "/api/autopilot/schedule",
            json={
                "channel_handle": "@TestAuto",
                "topics": ["Topic Alpha", "Topic Beta"],
                "posts_per_day": 2,
            },
        )
        self.assertEqual(ap.status_code, 200)
        slots = ap.json()
        self.assertEqual(len(slots), 2)
        built = self.client.post(f"/api/autopilot/slots/{slots[0]['id']}/build")
        self.assertEqual(built.status_code, 200)
        self.assertEqual(built.json()["slot"]["status"], "built")

        prd = self.client.post(
            "/api/products",
            json={"product_type": "ebook", "niche": "AI Workflows", "title": "Solo Operator Guide", "price_usd": 29},
        )
        self.assertEqual(prd.status_code, 200)
        self.assertTrue(prd.json()["primary_filename"].endswith(".md"))

        store = self.client.post("/api/products/analyze-store", json={"store_name_or_url": "notionhq-templates.com", "niche": "Planners"})
        self.assertEqual(store.status_code, 200)
        self.assertGreater(store.json()["est_monthly_revenue_usd"], 0)

        prm = self.client.post("/api/prompts/generate", json={"platform": "google_flow", "goal": "thumbnail_poster", "topic": "Deep Work"})
        self.assertEqual(prm.status_code, 200)
        self.assertIn("gflow-headless", prm.json()["compiled_prompt"])


if __name__ == "__main__":
    unittest.main()
