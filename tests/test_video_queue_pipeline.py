import datetime as dt
import sys
import unittest
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
TOOLS_DIR = ROOT / "tools"
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import yepp_cloud_video_queue as q


class TestVideoQueuePipeline(unittest.TestCase):
    def test_zero_cta_blocks_banned_phrases(self) -> None:
        with self.assertRaises(ValueError):
            q.assert_zero_cta("Don't forget to subscribe and hit the bell!", "unit")
        q.assert_zero_cta("Clean retention tactics for 2027 YPP audits.", "unit")

    def test_build_unique_seo_package_clean(self) -> None:
        manifest = {
            "episodeId": "YEPP_EP18_Test_Episode",
            "episodeCode": "DAY 18 · ON-CAMERA EDUCATOR",
            "archetypeLabel": "On-Camera Educator",
            "title": "Educators: Fixing Mid-Video Dropoff & 2027 YPP Disclosures",
            "uniqueSummary": "Concrete pacing and disclosure fixes for classroom-style creators.",
            "extraTags": ["educator rpm", "ypp 2027"],
            "beats": [
                {"startSec": 0.0, "headline": "Cold Open Proof", "citationLabel": "Watch-Time Share"},
                {"startSec": 28.4, "headline": "Disclosure Clarity", "citationLabel": "Synthetic Policy"},
            ],
        }
        title, desc, tags = q.build_unique_seo_package(manifest)
        self.assertIn("https://shishyan.github.io/YEPP/", desc)
        self.assertIn("00:00 Cold Open Proof", desc)
        self.assertIn("00:28 Disclosure Clarity", desc)
        self.assertTrue(all("subscribe" not in t.lower() for t in tags))
        self.assertLessEqual(len(title), 98)

    def test_next_schedule_slot_skips_occupied_and_past_cutoff(self) -> None:
        ist = ZoneInfo("Asia/Kolkata")
        now_ist = dt.datetime(2026, 12, 15, 17, 10, 0, tzinfo=ist)  # within 30m of 17:30 -> skips Dec 15
        occupied = {"2026-12-16", "2026-12-17"}
        pub_now, slot = q.next_schedule_slot(18, occupied, publish_immediate=False, now_ist=now_ist)
        self.assertFalse(pub_now)
        self.assertEqual(slot["istDate"], "2026-12-18")
        self.assertEqual(slot["publishAtUtc"], "2026-12-18T12:00:00Z")

    def test_workflow_yaml_contains_schedule_and_runner(self) -> None:
        wf = ROOT / ".github/workflows/yepp-video-queue.yml"
        self.assertTrue(wf.exists())
        txt = wf.read_text(encoding="utf-8")
        self.assertIn("cron: '15 1-21/4 * * *'", txt)
        self.assertIn("workflow_dispatch:", txt)
        self.assertIn("tools/yepp_cloud_video_queue.py", txt)
        self.assertIn("--auto-refill-queue", txt)
        self.assertIn("--auto-render-3dgs", txt)


if __name__ == "__main__":
    unittest.main()
