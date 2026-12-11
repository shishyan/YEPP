import unittest

from yepp.schemas import AuditVideoItem
from yepp.ypp_auditor import assert_zero_cta, audit_channel_catalog


class TestYppAuditor(unittest.TestCase):
    def test_zero_cta_blocks_english_and_tamil_begging(self) -> None:
        ok1, v1 = assert_zero_cta("Don't forget to like and subscribe and hit the bell!")
        self.assertFalse(ok1)
        self.assertTrue(len(v1) >= 2)

        ok2, v2 = assert_zero_cta("சப்ஸ்கிரைப் பண்ணுங்க நண்பர்களே")
        self.assertFalse(ok2)
        self.assertIn("சப்ஸ்கிரைப்", v2)

        ok3, v3 = assert_zero_cta("Pure structural storytelling earns organic return viewers.")
        self.assertTrue(ok3)
        self.assertEqual(v3, [])

    def test_clean_channel_scores_low_risk(self) -> None:
        videos = [
            AuditVideoItem(id="1", title="Why Compounding Systems Beat Goals", views=24000, duration_sec=610, published_at="20261201", is_short=False, contains_synthetic_media=True),
            AuditVideoItem(id="2", title="Hidden Leverage in Local AI Workflows", views=18500, duration_sec=540, published_at="20261203", is_short=False, contains_synthetic_media=True),
            AuditVideoItem(id="3", title="Micro Habit Reset in 39 Seconds", views=9200, duration_sec=39, published_at="20261204", is_short=True, contains_synthetic_media=True),
            AuditVideoItem(id="4", title="Stoic Decision Filter Explained", views=11400, duration_sec=51, published_at="20261206", is_short=True, contains_synthetic_media=True),
        ]
        rep = audit_channel_catalog("@CleanStudio", videos=videos, use_live_ytdlp=False, persist=False)
        self.assertEqual(len(rep.dimensions), 7)
        self.assertGreaterEqual(rep.overall_score, 85.0)
        self.assertEqual(rep.risk_tier, "Low Risk (YPP-Ready Clean)")

    def test_spam_farm_channel_triggers_high_risk(self) -> None:
        # 12 identical-day cloned Shorts with identical duration, CTA spam, and #viral tags
        videos = [
            AuditVideoItem(
                id=f"s{i}",
                title="Daily Motivation Clip #viral",
                views=4,
                duration_sec=30,
                published_at="20261201",
                is_short=True,
                description="Subscribe and hit the bell #fyp #trending",
                contains_synthetic_media=False,
            )
            for i in range(12)
        ]
        rep = audit_channel_catalog("@SpamFarmTest", videos=videos, use_live_ytdlp=False, persist=False)
        self.assertLess(rep.overall_score, 52.0)
        self.assertEqual(rep.risk_tier, "High Risk (Inauthentic / Repetitious Content Flag)")


if __name__ == "__main__":
    unittest.main()
