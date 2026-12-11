"""YPP-Safe Autopilot Scheduler (hard <=2/day anti-farm cap + 24h review buffer)."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from .config import DEFAULT_REVIEW_BUFFER_HOURS, MAX_AUTOPILOT_POSTS_PER_DAY
from .db import get_json_record, list_json_records, save_json_record, utc_now_iso
from .schemas import AutopilotScheduleRequest, AutopilotSlot, VideoCreateRequest, VideoProject
from .video_engine import create_video_project

WEEKDAY_MAP = {"mon": 0, "tue": 1, "wed": 2, "thu": 3, "fri": 4, "sat": 5, "sun": 6}


def schedule_autopilot(req: AutopilotScheduleRequest) -> list[AutopilotSlot]:
    capped_per_day = min(MAX_AUTOPILOT_POSTS_PER_DAY, max(1, req.posts_per_day))
    target_weekdays = {WEEKDAY_MAP[d[:3].lower()] for d in req.days_of_week if d[:3].lower() in WEEKDAY_MAP} or {0, 2, 4}

    created_slots: list[AutopilotSlot] = []
    day_cursor = datetime.now(timezone.utc).date() + timedelta(days=1)
    topic_idx = 0

    while topic_idx < len(req.topics):
        if day_cursor.weekday() in target_weekdays:
            for slot_num in range(capped_per_day):
                if topic_idx >= len(req.topics):
                    break
                # Stagger second daily slot by 6 hours if posts_per_day == 2
                hh, mm = (int(x) for x in req.post_time_utc.split(":"))
                slot_hour = (hh + (6 if slot_num == 1 else 0)) % 24
                sched_dt = datetime(day_cursor.year, day_cursor.month, day_cursor.day, slot_hour, mm, tzinfo=timezone.utc)
                review_dt = sched_dt - timedelta(hours=DEFAULT_REVIEW_BUFFER_HOURS)

                slot = AutopilotSlot(
                    id=f"aut_{uuid.uuid4().hex[:10]}",
                    channel_handle=req.channel_handle,
                    topic=req.topics[topic_idx].strip(),
                    scheduled_date=day_cursor.isoformat(),
                    scheduled_time_utc=f"{slot_hour:02d}:{mm:02d}",
                    format=req.format,
                    style=req.style,
                    voice_id=req.voice_id,
                    status="queued",
                    review_ready_at=review_dt.replace(microsecond=0).isoformat(),
                )
                save_json_record(
                    "autopilot_slots",
                    slot.id,
                    slot.model_dump(),
                    utc_now_iso(),
                    extra_cols={"scheduled_date": slot.scheduled_date},
                )
                created_slots.append(slot)
                topic_idx += 1
        day_cursor += timedelta(days=1)

    return created_slots


def list_autopilot_slots() -> list[AutopilotSlot]:
    return [AutopilotSlot(**r) for r in list_json_records("autopilot_slots", ascending=True)]


def build_autopilot_slot(slot_id: str) -> tuple[AutopilotSlot, VideoProject] | None:
    raw = get_json_record("autopilot_slots", slot_id)
    if not raw:
        return None
    slot = AutopilotSlot(**raw)
    vid = create_video_project(
        VideoCreateRequest(
            topic=slot.topic,
            format=slot.format,
            style=slot.style,
            duration_minutes=0.75 if slot.format == "shorts" else 4.0,
            voice_id=slot.voice_id,
            enforce_zero_cta=True,
        )
    )
    slot.status = "built"
    slot.video_id = vid.id
    save_json_record(
        "autopilot_slots",
        slot.id,
        slot.model_dump(),
        utc_now_iso(),
        extra_cols={"scheduled_date": slot.scheduled_date},
    )
    return slot, vid
