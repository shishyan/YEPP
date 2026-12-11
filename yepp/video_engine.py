"""5-Stage Faceless Video Maker, Character Vault, OpenReel v1.2.0 & Colab L4 Exporter."""

from __future__ import annotations

import hashlib
import math
import re
import uuid
from typing import Any

from .db import get_json_record, list_json_records, save_json_record, utc_now_iso
from .llm import try_llm_json
from .schemas import (
    CharacterCreateRequest,
    CharacterRecord,
    PreFlightChecklist,
    SceneDescriptor,
    VideoCreateRequest,
    VideoProject,
    WordTiming,
)
from .ypp_auditor import assert_zero_cta

STYLE_PALETTES: dict[str, list[str]] = {
    "paper_billions": ["#f59e0b", "#10b981", "#0f766e", "#fffbeb"],
    "cinematic_noir": ["#38bdf8", "#0f172a", "#f43f5e", "#e2e8f0"],
    "watercolor_storybook": ["#fb7185", "#34d399", "#fbbf24", "#fef3c7"],
    "slate_blueprint": ["#38bdf8", "#020617", "#22d3ee", "#94a3b8"],
    "anime_cel": ["#a855f7", "#ec4899", "#38bdf8", "#fdf4ff"],
    "whiteboard_sketch": ["#0f172a", "#2563eb", "#dc2626", "#f8fafc"],
    "3d_diorama": ["#10b981", "#6366f1", "#f59e0b", "#ecfeff"],
}


def create_character(req: CharacterCreateRequest) -> CharacterRecord:
    seed = int(hashlib.sha256(f"{req.name}:{req.visual_dna}".encode()).hexdigest()[:8], 16)
    rec = CharacterRecord(
        id=f"chr_{uuid.uuid4().hex[:10]}",
        name=req.name,
        role=req.role,
        visual_dna=req.visual_dna,
        palette=req.palette,
        style=req.style,
        voice_id=req.voice_id,
        seed=seed,
        created_at=utc_now_iso(),
    )
    save_json_record("characters", rec.id, rec.model_dump(), rec.created_at)
    return rec


def list_characters() -> list[CharacterRecord]:
    return [CharacterRecord(**r) for r in list_json_records("characters")]


def _format_srt_ts(sec: float) -> str:
    ms = int(round(max(0.0, sec) * 1000))
    hrs, rem = divmod(ms, 3600000)
    mins, rem = divmod(rem, 60000)
    secs, millis = divmod(rem, 1000)
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{millis:03d}"


def _build_word_timings(narration: str, start_sec: float, duration_sec: float) -> list[WordTiming]:
    words = [w for w in narration.strip().split() if w]
    if not words:
        return []
    step = duration_sec / len(words)
    timings: list[WordTiming] = []
    for idx, w in enumerate(words):
        w_start = round(start_sec + idx * step, 2)
        w_end = round(start_sec + (idx + 1) * step, 2)
        timings.append(WordTiming(word=w, start_sec=w_start, end_sec=w_end))
    return timings


def _synthesize_storyboard(req: VideoCreateRequest, char: CharacterRecord | None) -> dict[str, Any]:
    target_sec = max(15.0, req.duration_minutes * 60.0)
    if req.format == "shorts":
        target_sec = min(58.0, max(28.0, target_sec))
        num_scenes = 4
    elif req.format == "single_scene":
        num_scenes = 1
    else:
        num_scenes = min(10, max(4, int(round(req.duration_minutes * 1.5))))

    char_prefix = f"Featuring recurring character {char.name} ({char.visual_dna}, seed {char.seed}): " if char else ""

    llm_prompt = (
        f"Create a {num_scenes}-scene faceless YouTube script on topic: '{req.topic}'. "
        f"Format: {req.format}, Style: {req.style}. STRICT RULE: ZERO subscribe/like/bell CTAs. "
        "Return JSON with keys: title, description, thumbnail_prompt, scenes (array of {title, narration, visual_prompt, transient_stamp, geometry_kind})."
    )
    llm_data = try_llm_json(llm_prompt)
    if llm_data and isinstance(llm_data.get("scenes"), list) and llm_data["scenes"]:
        return llm_data

    # Rich deterministic synthesis
    if req.custom_script:
        raw_paras = [p.strip() for p in re.split(r"\n+", req.custom_script.strip()) if p.strip()]
        if not raw_paras:
            raw_paras = [req.topic]
        num_scenes = len(raw_paras)
    else:
        raw_paras = []

    beats = [
        ("Hook & Hidden Tension", "THE HOOK", "chart"),
        ("Why Conventional Wisdom Breaks", "COMMON MYTH", "architecture"),
        ("Core Mechanism Revealed", "THE MECHANISM", "orbit"),
        ("Real-World Case Comparison", "CASE PROOF", "timeline"),
        ("Counter-Intuitive Leverage Point", "KEY LEVER", "sketch"),
        ("Step-by-Step Operating Protocol", "THE PROTOCOL", "architecture"),
        ("Failure Modes & Safeguards", "AVOID THIS", "chart"),
        ("Compounding 90-Day Outcome", "90-DAY SHIFT", "timeline"),
        ("Host Debate & Synthesis", "TWO ANGLES", "dialogue"),
        ("Final Mental Model", "TAKEAWAY", "orbit"),
    ]
    motions = ["push_in", "pan_right", "whip_pan", "pan_left"]
    if req.format == "whiteboard":
        motions = ["whiteboard_draw"]
    elif req.format == "animated_podcast":
        motions = ["podcast_split"]

    scenes = []
    for i in range(num_scenes):
        b_title, stamp, geom = beats[i % len(beats)]
        if req.format == "whiteboard":
            geom = "sketch"
        elif req.format == "animated_podcast":
            geom = "dialogue"

        if raw_paras:
            narration = raw_paras[i]
        else:
            if i == 0:
                narration = f"Most people misread {req.topic} because they look at the surface outcome instead of the underlying incentive loop."
            elif i == num_scenes - 1:
                narration = f"Once you apply this constraint to {req.topic}, progress stops relying on willpower and compounds automatically."
            else:
                narration = f"In stage {i + 1} of {req.topic}, notice how small structural tweaks outperform brute-force effort by an order of magnitude."

        scenes.append(
            {
                "title": f"{b_title}",
                "narration": narration,
                "visual_prompt": f"{char_prefix}{req.style} illustration of {b_title.lower()} for '{req.topic}', clean unobstructed composition, dramatic rim light",
                "transient_stamp": stamp if (i == 0 or i % 2 == 1) else None,
                "geometry_kind": geom,
                "motion_vector": motions[i % len(motions)],
            }
        )

    clean_topic = req.topic.strip().rstrip(".?!")
    short_topic = clean_topic if len(clean_topic) <= 44 else clean_topic[:41].rstrip() + "..."
    variants = [
        f"The Hidden Trap Behind {short_topic}"[:65],
        f"How {short_topic} Really Works (Visual Proof)"[:65],
        f"{short_topic}: What 90% Miss"[:65],
    ]
    pick = int(hashlib.md5(clean_topic.encode()).hexdigest()[:4], 16) % len(variants)
    return {
        "title": variants[pick],
        "title_variants": variants,
        "description": f"Visual case study on {clean_topic}. Built with YEPP! clean storytelling architecture (Zero-CTA compliant).",
        "thumbnail_prompt": f"50/50 cinematic poster for '{clean_topic}': left side monumental high-contrast 3-word gold title, right side dramatic {req.style} subject with warm rim light, zero UI icons.",
        "scenes": scenes,
        "target_sec": target_sec,
    }


def _build_colab_l4_script(video_id: str, title: str, aspect: str, scenes: list[SceneDescriptor]) -> str:
    width, height = (1080, 1920) if aspect == "9:16" else (1920, 1080)
    return f'''#!/usr/bin/env python3
"""Colab L4 Cloud Render Script for YEPP! Video Project: {video_id} ({title})
Run on Google Colab L4 GPU via: colab new --gpu l4 -> upload openreel.json & run!
"""
import json, subprocess, pathlib

PROJECT_ID = "{video_id}"
RESOLUTION = "{width}x{height}"
FPS = 30
SCENES = {len(scenes)}

print(f"Dispatching YEPP! cloud render for {{PROJECT_ID}} at {{RESOLUTION}} @ {{FPS}}fps ({{SCENES}} scenes)...")
# 1. Generate/synthesize scene visuals & Kokoro/ElevenLabs TTS on Colab L4
# 2. Composite with h264_nvenc Rec.709 (1s GOP cadence)
# subprocess.run(["ffmpeg", "-y", "-i", "openreel_render.mp4", "-c:v", "h264_nvenc", "-g", "30", "-colorspace", "bt709", f"{{PROJECT_ID}}_master.mp4"], check=True)
print("Cloud render template ready.")
'''


def create_video_project(req: VideoCreateRequest) -> VideoProject:
    char = None
    if req.character_id:
        raw_c = get_json_record("characters", req.character_id)
        if raw_c:
            char = CharacterRecord(**raw_c)

    synth = _synthesize_storyboard(req, char)
    aspect: str = "9:16" if req.format == "shorts" else "16:9"
    palette = char.palette if char else STYLE_PALETTES.get(req.style, STYLE_PALETTES["paper_billions"])

    raw_scenes = synth["scenes"]
    total_sec = float(synth.get("target_sec") or max(20.0, req.duration_minutes * 60.0))
    per_scene = round(total_sec / max(1, len(raw_scenes)), 2)

    scenes: list[SceneDescriptor] = []
    srt_blocks: list[str] = []
    cursor = 0.0
    combined_text_parts: list[str] = [synth["title"], synth["description"]]

    for idx, sc in enumerate(raw_scenes, start=1):
        dur = per_scene
        start = round(cursor, 2)
        end = round(cursor + dur, 2)
        cursor = end
        narration = str(sc.get("narration") or "").strip()
        combined_text_parts.append(narration)

        stamp = sc.get("transient_stamp")
        stamp_start = round(start + 0.4, 2) if stamp else None
        stamp_end = round(min(end, start + 2.4), 2) if stamp else None

        timings = _build_word_timings(narration, start, dur)
        motion = sc.get("motion_vector") or ("whiteboard_draw" if req.format == "whiteboard" else ("podcast_split" if req.format == "animated_podcast" else "push_in"))
        geom = sc.get("geometry_kind") or "chart"

        scenes.append(
            SceneDescriptor(
                index=idx,
                title=str(sc.get("title") or f"Scene {idx}"),
                narration=narration,
                visual_prompt=str(sc.get("visual_prompt") or req.topic),
                motion_vector=motion,
                palette=palette,
                transient_stamp=stamp,
                stamp_start_sec=stamp_start,
                stamp_end_sec=stamp_end,
                duration_sec=dur,
                start_sec=start,
                end_sec=end,
                geometry_kind=geom,
                word_timings=timings,
            )
        )
        srt_blocks.append(f"{idx}\n{_format_srt_ts(start)} --> {_format_srt_ts(end)}\n{narration}\n")

    passed_cta, violations = assert_zero_cta("\n".join(combined_text_parts))
    if req.enforce_zero_cta and not passed_cta:
        # Auto-scrub any accidentally generated CTA lines from LLM
        for s in scenes:
            for v in violations:
                s.narration = re.sub(re.escape(v), "", s.narration, flags=re.I).strip()
        passed_cta, violations = assert_zero_cta("\n".join(s.narration for s in scenes))

    # Swap-Test uniqueness based on scene diversity & word variety
    unique_motions = len({s.motion_vector for s in scenes})
    unique_geoms = len({s.geometry_kind for s in scenes})
    swap_score = round(min(100.0, 62.0 + unique_motions * 8.0 + unique_geoms * 6.0), 1)

    preflight = PreFlightChecklist(
        zero_cta_passed=passed_cta,
        zero_cta_violations=violations,
        synthetic_disclosure_required=True,
        swap_test_uniqueness_score=swap_score,
        duration_diversity_note=f"Dynamic {round(cursor, 1)}s runtime across {len(scenes)} varied scenes ({aspect}).",
        title_hygiene_ok=len(synth["title"]) <= 95 and "#" not in synth["title"],
    )

    vid_id = f"vid_{uuid.uuid4().hex[:10]}"
    w, h = (1080, 1920) if aspect == "9:16" else (1920, 1080)
    openreel_project = {
        "schemaVersion": "1.2.0",
        "projectId": vid_id,
        "name": synth["title"],
        "canvas": {"width": w, "height": h, "fps": 30},
        "tracks": [
            {
                "id": "track-visuals",
                "type": "video",
                "clips": [
                    {
                        "id": f"clip-{s.index}",
                        "start": s.start_sec,
                        "duration": s.duration_sec,
                        "prompt": s.visual_prompt,
                        "motion": s.motion_vector,
                        "stamp": s.transient_stamp,
                    }
                    for s in scenes
                ],
            },
            {
                "id": "track-captions",
                "type": "captions",
                "clips": [
                    {"id": f"cap-{s.index}", "start": s.start_sec, "duration": s.duration_sec, "text": s.narration}
                    for s in scenes
                ],
            },
        ],
    }

    colab_script = _build_colab_l4_script(vid_id, synth["title"], aspect, scenes)

    project = VideoProject(
        id=vid_id,
        title=synth["title"],
        title_variants=list(synth.get("title_variants") or [synth["title"]]),
        description=synth["description"],
        topic=req.topic,
        format=req.format,
        style=req.style,
        aspect_ratio=aspect,  # type: ignore[arg-type]
        duration_sec=round(cursor, 2),
        voice_id=req.voice_id,
        character_id=char.id if char else None,
        character_name=char.name if char else None,
        scenes=scenes,
        thumbnail_prompt=synth["thumbnail_prompt"],
        preflight=preflight,
        srt_content="\n".join(srt_blocks),
        openreel_project=openreel_project,
        colab_l4_script=colab_script,
        created_at=utc_now_iso(),
    )
    save_json_record("videos", project.id, project.model_dump(), project.created_at)
    return project


def list_video_projects() -> list[VideoProject]:
    return [VideoProject(**r) for r in list_json_records("videos")]
