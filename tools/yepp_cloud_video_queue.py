#!/usr/bin/env python3
"""
3-Phase Cloud-Autonomous Queue Refill, Nano3 3DGS Renderer & YPP-Safe YouTube Scheduler
for @influenzian (`UCcJFqC7z0f-ARNcJadKiKpQ`).

Decoupled 3-Phase Execution (Zero Local PC Required):
  Phase 0 (--auto-refill-queue): When pending unscheduled episodes in
      `gdrive:Influenzian/YEPP_Creator_Mastery_Daily/` fall below `--min-queue-buffer` (default 5),
      authors the next alternating archetype episode from `curriculum_365_alternating.json` via
      Gemini (strict Zero-CTA), synthesizes voiceover strictly with ElevenLabs `ShishyanEN`
      (`eleven_v4`), mixes the 4 studio stems (`Intro.wav`, `Interlude.wav`, `Background.wav`,
      `Outro.wav`), renders `thumbnail_16x9.jpg` + `manifest.json` + `.openreel.json`, and stages
      the episode into Google Drive.
  Phase 1 (--auto-render-3dgs, --max-renders-per-run N): Independently of YouTube upload limits,
      scans pending episodes for `<50 MB` slide/placeholder MP4s (`YEPP_EP11+`) and upgrades up to N
      per run to 10-shot Nano3 -> Apple `ml-sharp` -> CUDA `gsplat` 1080p30 masters on Colab GPU.
  Phase 2 (--max-per-day N): Schedules ready 3DGS masters onto unoccupied daily `5:30 PM IST`
      slots (`12:00 UTC`) via YouTube Data API v3 OAuth pool with hardened Playwright Studio
      fallback and Google Drive registry sync.
"""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import io
import json
import math
import os
import re
import smtplib
import subprocess
import sys
import tarfile
import tempfile
import time
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import numpy as np
import requests

CHANNEL_ID = "UCcJFqC7z0f-ARNcJadKiKpQ"
STUDIO_URL = f"https://studio.youtube.com/channel/{CHANNEL_ID}"
DRIVE_ROOT = "gdrive:Influenzian/YEPP_Creator_Mastery_Daily"
DRIVE_MIRROR = "gdrive:GuruKulaDesam/Influenzian/YEPP_Creator_Mastery_Daily"
STUDIO_STEMS_DRIVE = "gdrive:GuruKulaDesam/Assets/tamil-daily-life"

REQUIRED_VOICE_ID = "or59qp1AdLQQiyGE2f0K"
PRIMARY_SHISHYAN_EN_ID = "Nk3ySQLp8D2ib5z5sqpT"
ELEVEN_MODEL_ID = "eleven_v4"
SR = 48000
FPS = 30
SAMPLES_PER_FRAME = SR // FPS
IST = ZoneInfo("Asia/Kolkata")

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))
from gdrive_cloud_lock import acquire_drive_execution_lease, fetch_channel_existing_titles

BANNED_CTA = (
    "subscribe",
    "hit the bell",
    "notification bell",
    "smash that like",
    "like and share",
    "leave a comment",
    "comment below",
    "follow for more",
    "follow us",
    "#viral",
    "#trending",
    "#fyp",
)

ARCHETYPE_LABELS: dict[str, tuple[str, str]] = {
    "on_camera_educator": ("On-Camera Educator", "indigo_educator"),
    "video_podcast": ("Video Podcast", "teal_studio"),
    "vlog_lifestyle": ("Vlog & Personal Brand", "teal_studio"),
    "gaming_live": ("Gaming & Live Stream", "indigo_educator"),
    "music_artist": ("Music & Visual Artist", "amber_wealth"),
    "tech_shopping": ("Tech & Shopping Affiliate", "amber_wealth"),
    "kids_family": ("Family & Animation", "teal_studio"),
    "faceless_studio": ("Faceless Documentary", "slate_research"),
}

FALLBACK_ARCHETYPES = list(ARCHETYPE_LABELS.keys())

ULTRA_CRISP_VOCAL_CHAIN = (
    "highpass=f=105:poles=2,"
    "equalizer=f=220:t=q:w=1.2:g=-4.5,"
    "equalizer=f=400:t=q:w=1.4:g=-2.0,"
    "equalizer=f=3200:t=q:w=1.1:g=3.8,"
    "equalizer=f=5200:t=q:w=1.0:g=5.0,"
    "treble=g=4.5:f=8000,"
    "acompressor=threshold=-20dB:ratio=3.5:attack=4:release=65:makeup=3.4,"
    "alimiter=limit=0.95"
)

ARCHETYPE_STUDIO_SCENES = [
    ("slider_push_right", 1.4, [0.22, 0.84, 0.98], "Wide photorealistic ARRI Alexa 65 architectural photograph of a sunlit modern creator studio: in the immediate close left foreground a cinema camera with carbon-fiber matte box on an aluminum slider rail, in the mid-ground a glowing glass storyboard wall and walnut desk, and beyond tall steel-framed windows sunlit courtyard trees, zero text, zero borders"),
    ("crane_dolly_left", -1.3, None, "Wide photorealistic ARRI Alexa 65 architectural photograph of an acoustic timber media theater: in the immediate close right foreground a polished brass stopwatch and fountain pen on a walnut podium edge, in the mid-ground warm oak seating illuminated by volumetric sunbeams, receding into a tall glass atrium, zero text, zero borders"),
    ("arc_orbit_cw", 1.5, None, "Wide photorealistic ARRI Alexa 65 architectural photograph of a broadcast filming set: in the immediate close left foreground a glass teleprompter hood and articulated broadcast microphone arm, in the mid-ground a studio table under dramatic cyan and warm tungsten Fresnels, and in the deep background a glass control room, zero text, zero borders"),
    ("slider_push_left", -1.4, [0.98, 0.76, 0.28], "Wide photorealistic ARRI Alexa 65 architectural photograph of an authentic craftsman creator workshop: in the immediate close right foreground an open leather field notebook with brass calipers on an oak bench corner, in the mid-ground precision instruments and warm tungsten lamp, and tall loft windows overlooking green foliage, zero text, zero borders"),
    ("figure8_dolly", 1.3, None, "Wide photorealistic ARRI Alexa 65 architectural photograph of a sunlit architectural seminar room: in the immediate close left foreground a wooden pyramid metronome and brass drafting compass on a walnut table, in the mid-ground illuminated scale models, receding toward a deep oak library colonnade, zero text, zero borders"),
    ("arc_orbit_ccw", -1.5, None, "Wide photorealistic ARRI Alexa 65 architectural photograph from an acoustic vocal desk: in the immediate close right foreground a brass large-diaphragm condenser microphone with pop filter beside cloth-bound workbooks, in the mid-ground a wooden terrestrial globe, opening onto panoramic skyline windows, zero text, zero borders"),
    ("slider_push_right", 1.5, [0.16, 0.90, 0.78], "Wide photorealistic ARRI Alexa 65 architectural photograph of a lightboard studio: in the immediate close left foreground an optical glass prism refracting warm light on a slate ledge, in the mid-ground an edge-lit transparent glass board glowing with geometric wave arcs without letters, and warm studio haze behind, zero text, zero borders"),
    ("crane_dolly_left", -1.3, None, "Wide photorealistic ARRI Alexa 65 architectural photograph of a brick-and-glass engineering conservatory: in the immediate close right foreground a wound copper coil on a workbench, in the mid-ground an articulated aluminum camera rig in golden morning sunbeams, receding into a botanical courtyard, zero text, zero borders"),
    ("arc_orbit_cw", 1.4, None, "Wide photorealistic ARRI Alexa 65 architectural photograph of a sunlit scholar study: in the immediate close left foreground an antique brass compass and leather journal on a mahogany desk, in the mid-ground a leather armchair and two-story walnut bookshelves opening onto misty hills at sunrise, zero text, zero borders"),
    ("figure8_dolly", -1.4, [0.24, 0.84, 0.98], "Wide photorealistic ARRI Alexa 65 architectural photograph of a flagship brick-and-walnut video podcast studio: in the immediate close right foreground a broadcast microphone on boom arm and studio headphones on a live-edge walnut table, in the mid-ground cognac leather chairs and twilight city skyline windows, zero text, zero borders"),
]


def assert_zero_cta(text: str, context: str) -> None:
    low = (text or "").lower()
    for w in BANNED_CTA:
        if w in low:
            raise ValueError(f"ZERO-CTA VIOLATION in {context}: found '{w}'")


def audit_nested_zero_cta(obj: Any, path: str) -> None:
    if isinstance(obj, str):
        assert_zero_cta(obj, path)
    elif isinstance(obj, dict):
        for k, v in obj.items():
            audit_nested_zero_cta(v, f"{path}.{k}")
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            audit_nested_zero_cta(item, f"{path}[{i}]")


def clean_yt_text(text: str) -> str:
    return (
        (text or "")
        .replace("->", "→")
        .replace("<=", "≤")
        .replace(">=", "≥")
        .replace("<", "under ")
        .replace(">", "over ")
    )


def fmt_mmss(sec: float) -> str:
    s = max(0, int(round(sec)))
    return f"{s // 60:02d}:{s % 60:02d}"


def ffprobe_mp4_duration(mp4: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(mp4)],
        text=True,
    ).strip()
    return float(out or 0.0)


def parse_episode_num(ep_id: str) -> int:
    m = re.match(r"^YEPP_EP(\d+)", ep_id or "")
    return int(m.group(1)) if m else -1


def build_unique_seo_package(manifest: dict[str, Any]) -> tuple[str, str, list[str]]:
    title = clean_yt_text(manifest["title"].strip())[:98]
    assert_zero_cta(title, f"{manifest['episodeId']}.title")

    chapters: list[str] = []
    citations: list[str] = []
    seen_citations: set[str] = set()
    for idx, beat in enumerate(manifest.get("beats", [])):
        ts = "00:00" if idx == 0 else fmt_mmss(float(beat.get("startSec", 0.0)))
        chapters.append(f"{ts} {beat.get('headline', f'Chapter {idx + 1}')}")
        cit = (beat.get("citationLabel") or "").strip()
        if cit and cit not in seen_citations:
            seen_citations.add(cit)
            citations.append(f"• [{ts}] {cit}")

    summary = manifest.get("uniqueSummary") or title
    archetype = manifest.get("archetypeLabel") or "All Channel Types"
    ep_code = manifest.get("episodeCode") or "YEPP! Series"

    desc = clean_yt_text(
        f"{ep_code} · {archetype}\n\n"
        f"{summary}\n\n"
        f"Download or Run YEPP! Offline Toolkit Free:\n"
        f"https://shishyan.github.io/YEPP/\n\n"
        f"Core Reminder: Your time is finite and priceless — never waste it copying another creator's voice or living another person's dream. Express your own irreplaceable version.\n\n"
        f"Chapters:\n" + "\n".join(chapters) + "\n\n"
        f"References & Standards:\n" + "\n".join(citations) + "\n\n"
        "#YouTubeCreatorTips #YPP2027 #OriginalContent #YouTubeStrategy #CreatorEconomy"
    )[:4850]
    assert_zero_cta(desc, f"{manifest['episodeId']}.description")

    raw_tags = list(manifest.get("extraTags") or []) + [
        "youtube partner program 2027",
        "inauthentic content youtube",
        "reused content fix",
        "yepp toolkit",
        "youtube retention strategy",
    ]
    seen_t: set[str] = set()
    tags: list[str] = []
    for t in raw_tags:
        clean_t = t.strip()
        if clean_t and clean_t.lower() not in seen_t:
            assert_zero_cta(clean_t, f"tag:{clean_t}")
            seen_t.add(clean_t.lower())
            tags.append(clean_t)
    return title, desc, tags[:12]


def send_cookie_alert_email(reason: str) -> None:
    smtp_host = os.environ.get("YPP_AUDIT_SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port = int(os.environ.get("YPP_AUDIT_SMTP_PORT", "587").strip() or "587")
    smtp_user = os.environ.get("YPP_AUDIT_SMTP_USER", "").strip()
    smtp_pass = os.environ.get("YPP_AUDIT_SMTP_PASSWORD", "").strip()
    email_to = os.environ.get("YPP_AUDIT_EMAIL_TO", smtp_user).strip()
    email_from = os.environ.get("YPP_AUDIT_EMAIL_FROM", smtp_user).strip()
    if not (smtp_user and smtp_pass and email_to):
        return
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "[Action Needed] Refresh @influenzian GitHub Actions YouTube Cookie"
    msg["From"] = email_from
    msg["To"] = email_to
    html = (
        f"<h3>@influenzian GitHub Actions Session Needs Refresh</h3>"
        f"<p>Reason: <code>{reason}</code></p>"
        f"<p>Run on workstation: <code>python3 tools/refresh_yt_community_secrets.py --refresh-local</code></p>"
    )
    msg.attach(MIMEText(html, "html", "utf-8"))
    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=25) as s:
            s.starttls()
            s.login(smtp_user, smtp_pass)
            s.sendmail(email_from, [email_to], msg.as_string())
    except Exception as exc:
        print(f"[SMTP Warn] {exc}")


def get_youtube_client(cred_dir: Path):
    try:
        from google.auth.transport.requests import Request
        from google.oauth2.credentials import Credentials
        from googleapiclient.discovery import build
    except ImportError:
        return None

    candidates = [cred_dir / "token_influenzian.json"]
    tok_sub = cred_dir / "tokens_influenzian"
    if tok_sub.is_dir():
        candidates.extend(sorted(tok_sub.glob("*.json")))

    for tpath in candidates:
        if not tpath.exists():
            continue
        try:
            creds = Credentials.from_authorized_user_file(str(tpath))
            if creds.expired and creds.refresh_token:
                creds.refresh(Request())
                tpath.write_text(creds.to_json(), encoding="utf-8")
            yt = build("youtube", "v3", credentials=creds)
            ch = yt.channels().list(part="id,snippet", mine=True).execute()
            items = ch.get("items", [])
            if items and items[0]["id"] == CHANNEL_ID:
                print(f"[OAuth Active] {items[0]['snippet']['title']} ({items[0]['id']}) via {tpath.name}")
                return yt
        except Exception as exc:
            print(f"[OAuth Skip] {tpath.name}: {exc}")
    return None


def next_schedule_slot(
    order: int,
    occupied_ist_dates: set[str],
    publish_immediate: bool = False,
    now_ist: dt.datetime | None = None,
) -> tuple[bool, dict[str, str]]:
    ref_now = now_ist or dt.datetime.now(IST)
    if order <= 0 or publish_immediate:
        return True, {"istDate": ref_now.date().isoformat(), "studioDateStr": "", "studioTimeStr": "", "publishAtUtc": ""}

    day_d = ref_now.date()
    while True:
        cand = dt.datetime(day_d.year, day_d.month, day_d.day, 17, 30, 0, tzinfo=IST)
        date_iso = day_d.isoformat()
        if cand <= ref_now + dt.timedelta(minutes=30) or date_iso in occupied_ist_dates:
            day_d += dt.timedelta(days=1)
            continue
        return False, {
            "istDate": date_iso,
            "studioDateStr": f"{cand.strftime('%b')} {cand.day}, {cand.year}",
            "studioTimeStr": "5:30 PM",
            "publishAtUtc": cand.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        }


# ---------------------------------------------------------------------------
# Phase 0: Cloud Queue Auto-Refill (Gemini Script + ElevenLabs ShishyanEN)
# ---------------------------------------------------------------------------
def _decode_audio_48k_stereo(path: Path) -> np.ndarray:
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path), "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "2", "-ar", str(SR), "-"]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def _write_f32_wav(arr: np.ndarray, out_path: Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-nostdin", "-v", "error", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "pipe:0", "-c:a", "pcm_s16le", str(out_path)],
        input=np.clip(arr, -0.99, 0.99).astype(np.float32).tobytes(),
        check=True,
    )


def _trim_silence_bounds(arr: np.ndarray, pad_head: float = 0.06, pad_tail: float = 0.12) -> tuple[np.ndarray, float]:
    mono = np.abs(arr).mean(axis=1)
    win = max(1, int(0.015 * SR))
    env = np.convolve(mono, np.ones(win, dtype=np.float32) / win, mode="same")
    active = np.where(env > 0.0025)[0]
    if len(active) == 0:
        return arr, 0.0
    s0 = max(0, int(active[0] - pad_head * SR))
    s1 = min(len(arr), int(active[-1] + pad_tail * SR))
    return arr[s0:s1], s0 / float(SR)


def _extract_words_from_alignment(
    align_obj: dict[str, Any] | None,
    written_text: str,
    beat_start_sec: float,
    beat_speech_dur: float,
    lead_trim_sec: float,
) -> list[dict[str, Any]]:
    tokens = re.sub(r"\s+", " ", written_text).strip().split()
    if not tokens:
        return []

    al = (align_obj or {}).get("alignment") or (align_obj or {}).get("normalized_alignment")
    raw_words: list[tuple[str, float, float]] = []
    if al and al.get("characters"):
        buf: list[str] = []
        w_s: float | None = None
        w_e = 0.0
        for ch, cs, ce in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
            if str(ch).isspace():
                if buf and w_s is not None:
                    raw_words.append(("".join(buf), float(w_s), float(w_e)))
                    buf, w_s = [], None
            else:
                if w_s is None:
                    w_s = float(cs)
                w_e = float(ce)
                buf.append(str(ch))
        if buf and w_s is not None:
            raw_words.append(("".join(buf), float(w_s), float(w_e)))

    if not raw_words:
        total_chars = sum(len(t) for t in tokens) or 1
        cur = 0.05
        avail = max(0.3, beat_speech_dur - 0.10)
        out = []
        for tok in tokens:
            dur = max(0.08, avail * (len(tok) / total_chars))
            out.append({"word": tok, "start": round(beat_start_sec + cur, 3), "end": round(beat_start_sec + cur + dur, 3)})
            cur += dur
        return out

    nr, ns = len(raw_words), len(tokens)
    out = []
    for i, tok in enumerate(tokens):
        idx = i if nr == ns else min(nr - 1, int(round(i * (nr - 1) / max(1, ns - 1))))
        _, st_rel, en_rel = raw_words[idx]
        st_adj = max(0.0, st_rel - lead_trim_sec)
        en_adj = max(st_adj + 0.08, en_rel - lead_trim_sec)
        out.append({"word": tok, "start": round(beat_start_sec + st_adj, 3), "end": round(beat_start_sec + en_adj, 3)})
    return out


def _load_shishyan_en_pool(min_chars: int = 2400) -> list[tuple[str, str, str]]:
    """Verify ElevenLabs ShishyanEN quota on eleven_v4 (strict zero synthetic TTS)."""
    pool: list[tuple[str, str, str]] = []
    candidates = [
        (os.environ.get("ELEVENLABS_FALLBACK_API_KEY", "").strip(), REQUIRED_VOICE_ID, "GuruKulaDesam_ShishyanEN"),
        (os.environ.get("ELEVENLABS_API_KEY", "").strip(), PRIMARY_SHISHYAN_EN_ID, "Primary_ShishyanEN"),
    ]
    for api_key, vid, label in candidates:
        if not api_key:
            continue
        try:
            r = requests.get("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": api_key}, timeout=15)
            if r.status_code != 200:
                continue
            sub = r.json()
            rem = int(sub.get("character_limit", 0)) - int(sub.get("character_count", 0))
            print(f"[Queue Refill TTS] {label} ({vid}) remaining_chars={rem}", flush=True)
            if rem >= min_chars:
                pool.append((api_key, vid, label))
        except Exception as exc:
            print(f"[Queue Refill TTS Skip] {label}: {exc}", flush=True)
    return pool


def _synth_elevenlabs_beat(
    pool: list[tuple[str, str, str]],
    text: str,
    prev_text: str | None,
    next_text: str | None,
    mp3_path: Path,
) -> dict[str, Any] | None:
    payload: dict[str, Any] = {
        "text": re.sub(r"\s+", " ", text).strip(),
        "model_id": ELEVEN_MODEL_ID,
        "voice_settings": {"stability": 0.55, "similarity_boost": 0.86, "style": 0.04, "use_speaker_boost": True},
    }
    if prev_text:
        payload["previous_text"] = prev_text[-450:]
    if next_text:
        payload["next_text"] = next_text[:450]

    for api_key, vid, _ in pool:
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_192"
        for attempt in range(1, 3):
            try:
                r = requests.post(url, headers={"xi-api-key": api_key, "Content-Type": "application/json"}, json=payload, timeout=120)
                if r.status_code == 200:
                    j = r.json()
                    raw = base64.b64decode(j["audio_base64"])
                    if len(raw) > 2048:
                        mp3_path.write_bytes(raw)
                        return {"alignment": j.get("alignment"), "normalized_alignment": j.get("normalized_alignment")}
                if r.status_code in (401, 402, 403, 429):
                    break
            except Exception:
                pass
            time.sleep(2 * attempt)
    raise RuntimeError("ElevenLabs ShishyanEN synthesis failed across all verified keys")


def _render_cloud_thumbnail(out_jpg: Path, ep_code: str, title: str, arch_label: str) -> None:
    from PIL import Image, ImageDraw, ImageFont

    w, h = 1280, 720
    img = Image.new("RGB", (w, h), (10, 22, 34))
    drw = ImageDraw.Draw(img)
    for y in range(h):
        t = y / float(h)
        c = (int(12 + 8 * t), int(28 + 38 * (1 - t)), int(44 + 26 * (1 - t)))
        drw.line([(0, y), (w, y)], fill=c)

    drw.rounded_rectangle([(56, 56), (w - 56, h - 56)], radius=28, outline=(13, 148, 136), width=4, fill=(14, 28, 42))
    font_candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ]
    f_path = next((p for p in font_candidates if os.path.exists(p)), None)
    f_badge = ImageFont.truetype(f_path, 26) if f_path else ImageFont.load_default()
    f_title = ImageFont.truetype(f_path, 52) if f_path else ImageFont.load_default()
    f_sub = ImageFont.truetype(f_path, 30) if f_path else ImageFont.load_default()

    drw.rounded_rectangle([(96, 108), (540, 162)], radius=12, fill=(13, 148, 136))
    drw.text((118, 120), ep_code[:28].upper(), font=f_badge, fill=(255, 255, 255))

    words = clean_yt_text(title).split()
    lines, cur = [], ""
    for w_tok in words:
        cand = f"{cur} {w_tok}".strip()
        if len(cand) <= 28:
            cur = cand
        else:
            lines.append(cur)
            cur = w_tok
    if cur:
        lines.append(cur)
    for li, line in enumerate(lines[:4]):
        drw.text((96, 210 + li * 68), line, font=f_title, fill=(248, 250, 252))

    drw.text((96, h - 138), f"{arch_label} · YPP 2027 Guide", font=f_sub, fill=(148, 226, 213))
    img.save(out_jpg, "JPEG", quality=92)


def maybe_refill_future_queue_episode(
    tmp_p: Path,
    existing_ep_ids: set[str],
    reg: dict[str, Any],
) -> str | None:
    """
    Generate the next alternating episode (`YEPP_EP18+`) in Google Drive whenever the pending queue
    buffer runs low, preserving ElevenLabs `ShishyanEN` (`eleven_v4`) + 4-stem mix + Zero-CTA.
    """
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("[Queue Refill Skip] GEMINI_API_KEY not set.", flush=True)
        return None

    el_pool = _load_shishyan_en_pool(min_chars=2400)
    if not el_pool:
        print("[Queue Refill Defer] ElevenLabs ShishyanEN quota insufficient or keys unavailable (zero synthetic TTS fallback).", flush=True)
        return None

    stems_dir = tmp_p / "_studio_stems"
    stems_dir.mkdir(parents=True, exist_ok=True)
    for stem in ("Intro.wav", "Interlude.wav", "Background.wav", "Outro.wav"):
        subprocess.run(["rclone", "copyto", f"{STUDIO_STEMS_DRIVE}/{stem}", str(stems_dir / stem)], check=False)
        if not (stems_dir / stem).exists():
            print(f"[Queue Refill Skip] Studio stem {stem} unavailable on Drive.", flush=True)
            return None

    curr_path = tmp_p / "curriculum_365_alternating.json"
    subprocess.run(["rclone", "copyto", f"{DRIVE_ROOT}/curriculum_365_alternating.json", str(curr_path)], check=False)
    curriculum: list[dict[str, Any]] = []
    if curr_path.exists():
        try:
            curriculum = json.loads(curr_path.read_text(encoding="utf-8"))
        except Exception:
            curriculum = []

    all_ids = existing_ep_ids | set((reg.get("episodes") or {}).keys())
    max_num = max([9] + [parse_episode_num(eid) for eid in all_ids])
    next_num = max_num + 1
    curr_idx = next_num - 10  # EP10 maps to Day 1+, cycling cleanly through 365 days
    entry = curriculum[curr_idx % len(curriculum)] if curriculum else {}
    arch_id = str(entry.get("archetype") or FALLBACK_ARCHETYPES[curr_idx % len(FALLBACK_ARCHETYPES)])
    if arch_id not in ARCHETYPE_LABELS:
        arch_id = FALLBACK_ARCHETYPES[curr_idx % len(FALLBACK_ARCHETYPES)]
    arch_label, theme_key = ARCHETYPE_LABELS[arch_id]
    focus = str(entry.get("focus") or "2027 YPP Retention, Originality & Multi-Rail Revenue")

    slug_arch = re.sub(r"[^A-Za-z0-9]+", "", arch_label.split("&")[0])[:16]
    slug_focus = re.sub(r"[^A-Za-z0-9]+", "_", focus).strip("_")[:24]
    ep_id = f"YEPP_EP{next_num:02d}_{slug_arch}_{slug_focus}"
    ep_code = f"DAY {next_num:02d} · {arch_label.upper()}"

    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    prompt = (
        f"Write an original, crisp YouTube educational video script (episode {ep_id}) for the channel type '{arch_label}' focused on '{focus}'.\n"
        "Return strict JSON with keys:\n"
        "- title (under 85 chars, specific, non-clickbait)\n"
        "- uniqueSummary (2 sentences)\n"
        "- extraTags (array of 4 short SEO phrases)\n"
        "- beats (array of exactly 6 objects, each with: kicker, headline, subheadline, heroStat, citationLabel, narration [35-55 natural spoken English words, concrete advice referencing 2025-2027 YPP Inauthentic vs Reused Content rules and yepp toolkit at shishyan.github.io/YEPP]).\n"
        "Strict rule: NEVER use call-to-action words like subscribe, bell, like, share, comment, follow, #viral, #fyp."
    )
    resp = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0.7),
    )
    script = json.loads(resp.text)
    audit_nested_zero_cta(script, f"refill.{ep_id}")
    raw_beats = script.get("beats") or []
    if len(raw_beats) < 4:
        raise RuntimeError(f"Generated too few beats ({len(raw_beats)}) for {ep_id}")

    ep_dir = tmp_p / ep_id
    ep_dir.mkdir(parents=True, exist_ok=True)
    voice_segs: list[np.ndarray] = []
    interlude_windows: list[tuple[int, int]] = []
    cursor_smp = 0
    intro_lead_smp = int(round(3.2 * FPS)) * SAMPLES_PER_FRAME
    voice_segs.append(np.zeros((intro_lead_smp, 2), dtype=np.float32))
    cursor_smp += intro_lead_smp
    interlude_smp = 102 * SAMPLES_PER_FRAME
    mid_idx = len(raw_beats) // 2

    built_beats: list[dict[str, Any]] = []
    for idx, rb in enumerate(raw_beats[:6]):
        if idx == mid_idx:
            s0 = cursor_smp
            voice_segs.append(np.zeros((interlude_smp, 2), dtype=np.float32))
            cursor_smp += interlude_smp
            interlude_windows.append((s0, cursor_smp))

        bid = f"B{idx + 1:02d}"
        narr = re.sub(r"\s+", " ", str(rb["narration"])).strip()
        prev_t = str(raw_beats[idx - 1]["narration"]) if idx > 0 else None
        next_t = str(raw_beats[idx + 1]["narration"]) if idx + 1 < len(raw_beats[:6]) else None
        mp3_b = ep_dir / f"{bid}.mp3"
        align_obj = _synth_elevenlabs_beat(el_pool, narr, prev_t, next_t, mp3_b)
        pcm = _decode_audio_48k_stereo(mp3_b)
        trimmed, lead_trim = _trim_silence_bounds(pcm)
        pre_smp, post_smp = int(round(0.20 * SR)), int(round(0.45 * SR))
        frames = max(45, int(math.ceil((pre_smp + len(trimmed) + post_smp) / float(SAMPLES_PER_FRAME))))
        exact_smp = frames * SAMPLES_PER_FRAME
        padded = np.concatenate(
            [np.zeros((pre_smp, 2), dtype=np.float32), trimmed, np.zeros((exact_smp - pre_smp - len(trimmed), 2), dtype=np.float32)],
            axis=0,
        )
        b_start = round(cursor_smp / float(SR), 3)
        sp_start = round((cursor_smp + pre_smp) / float(SR), 3)
        words = _extract_words_from_alignment(align_obj, narr, sp_start, len(trimmed) / float(SR), lead_trim)
        voice_segs.append(padded)
        cursor_smp += exact_smp
        mp3_b.unlink(missing_ok=True)
        built_beats.append({
            "id": bid,
            "mode": "ARCHETYPE_SYSTEM_BLUEPRINT",
            "kicker": str(rb.get("kicker") or ep_code)[:56],
            "headline": str(rb.get("headline") or f"Step {idx + 1}")[:72],
            "subheadline": str(rb.get("subheadline") or "")[:96],
            "heroStat": str(rb.get("heroStat") or "")[:36],
            "citationLabel": str(rb.get("citationLabel") or "YouTube YPP Standards")[:64],
            "narration": narr,
            "startSec": b_start,
            "durationSec": round(frames / float(FPS), 3),
            "endSec": round(cursor_smp / float(SR), 3),
            "words": words,
        })

    outro_tail_smp = int(round(4.5 * FPS)) * SAMPLES_PER_FRAME
    outro_s0 = cursor_smp
    voice_segs.append(np.zeros((outro_tail_smp, 2), dtype=np.float32))
    cursor_smp += outro_tail_smp

    dry_voice = np.concatenate(voice_segs, axis=0)
    total_smp = len(dry_voice)
    exact_total_sec = total_smp / float(SR)

    inst_buf = np.zeros((total_smp, 2), dtype=np.float32)
    bg_pcm = _decode_audio_48k_stereo(stems_dir / "Background.wav")
    reps = int(math.ceil(total_smp / float(len(bg_pcm)))) + 1
    bg_tiled = np.tile(bg_pcm, (reps, 1))[:total_smp] * 0.052
    for ms0, ms1 in interlude_windows:
        bg_tiled[ms0:ms1] *= 0.018 / 0.052
    inst_buf += bg_tiled

    in_pcm = _decode_audio_48k_stereo(stems_dir / "Intro.wav")
    n_in = min(intro_lead_smp, len(in_pcm))
    inst_buf[:n_in] += in_pcm[:n_in] * 0.42

    inter_pcm = _decode_audio_48k_stereo(stems_dir / "Interlude.wav")
    for ms0, ms1 in interlude_windows:
        n_mid = min(ms1 - ms0, len(inter_pcm))
        inst_buf[ms0 : ms0 + n_mid] += inter_pcm[:n_mid] * 0.40

    out_pcm = _decode_audio_48k_stereo(stems_dir / "Outro.wav")
    n_out = min(outro_tail_smp, len(out_pcm))
    inst_buf[outro_s0 : outro_s0 + n_out] += out_pcm[:n_out] * 0.46

    dry_wav, inst_wav = ep_dir / "_dry.wav", ep_dir / "_inst.wav"
    _write_f32_wav(dry_voice, dry_wav)
    _write_f32_wav(inst_buf, inst_wav)
    master_mp3 = ep_dir / f"{ep_id}_ShishyanEN_Master.mp3"
    subprocess.run(
        [
            "ffmpeg", "-y", "-nostdin", "-v", "error", "-i", str(dry_wav), "-i", str(inst_wav),
            "-filter_complex",
            f"[0:a]{ULTRA_CRISP_VOCAL_CHAIN},volume=1.12[v];[1:a]aresample={SR}[m];[v][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.96,atrim=0:{exact_total_sec:.6f},asetpts=PTS-STARTPTS[outa]",
            "-map", "[outa]", "-ar", str(SR), "-ac", "2", "-c:a", "libmp3lame", "-b:a", "256k", str(master_mp3),
        ],
        check=True,
    )
    dry_wav.unlink(missing_ok=True)
    inst_wav.unlink(missing_ok=True)

    thumb_p = ep_dir / "thumbnail_16x9.jpg"
    _render_cloud_thumbnail(thumb_p, ep_code, str(script["title"]), arch_label)

    # Light placeholder MP4 (<25MB) so Phase 1 reliably upgrades it to full 10-shot Nano3 3DGS on Colab GPU
    placeholder_mp4 = ep_dir / f"{ep_id}_1080p.mp4"
    subprocess.run(
        [
            "ffmpeg", "-y", "-nostdin", "-v", "error", "-loop", "1", "-framerate", str(FPS),
            "-i", str(thumb_p), "-i", str(master_mp3),
            "-vf", "scale=1920:1080,format=yuv420p", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "28",
            "-c:a", "aac", "-b:a", "192k", "-t", f"{exact_total_sec:.3f}", str(placeholder_mp4),
        ],
        check=True,
    )

    manifest = {
        "episodeId": ep_id,
        "episodeCode": ep_code,
        "archetypeId": arch_id,
        "archetypeLabel": f"{arch_label} · {focus}",
        "themeKey": theme_key,
        "title": str(script["title"]),
        "publishImmediatePublic": False,
        "voiceName": "ShishyanEN",
        "voiceId": REQUIRED_VOICE_ID,
        "voiceAccount": "GuruKulaDesam",
        "modelId": ELEVEN_MODEL_ID,
        "fps": FPS,
        "width": 1920,
        "height": 1080,
        "audioFile": master_mp3.name,
        "totalDurationSec": round(exact_total_sec, 3),
        "uniqueSummary": str(script.get("uniqueSummary") or script["title"]),
        "extraTags": list(script.get("extraTags") or []),
        "beats": built_beats,
    }
    (ep_dir / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (ep_dir / f"{ep_id}.openreel.json").write_text(
        json.dumps({"schema": "openreel-project/v1.2.0", "version": "1.2.0", "episodeId": ep_id, "title": manifest["title"]}, indent=2) + "\n",
        encoding="utf-8",
    )

    subprocess.run(["rclone", "copy", str(ep_dir), f"{DRIVE_ROOT}/{ep_id}"], check=True)
    subprocess.run(["rclone", "copy", str(ep_dir), f"{DRIVE_MIRROR}/{ep_id}"], check=False)
    print(f"[Queue Refill Added] {ep_id} ({exact_total_sec:.1f}s) staged into {DRIVE_ROOT}/{ep_id}", flush=True)
    return ep_id


# ---------------------------------------------------------------------------
# Phase 2 Engine B: Hardened Headless Playwright YouTube Studio Uploader
# ---------------------------------------------------------------------------
def _click_by_text_or_id(page, selectors: list[str] | None = None, texts: list[str] | None = None) -> bool:
    def _resilient_click(target) -> None:
        try:
            target.click(force=True, timeout=8000)
        except Exception:
            target.evaluate("node => node.click()")

    for sel in selectors or []:
        loc = page.locator(sel)
        if loc.count() > 0:
            for i in range(loc.count()):
                el = loc.nth(i)
                if el.is_visible():
                    el.scroll_into_view_if_needed()
                    _resilient_click(el)
                    return True
    for txt in texts or []:
        for role in ("button", "menuitem", "link"):
            loc = page.get_by_role(role, name=txt, exact=True)
            if loc.count() > 0 and loc.first.is_visible():
                _resilient_click(loc.first)
                return True
        loc2 = page.locator(f"ytcp-button:has-text('{txt}'), tp-yt-paper-item:has-text('{txt}')")
        if loc2.count() > 0 and loc2.first.is_visible():
            _resilient_click(loc2.first)
            return True
    return False


def _dismiss_non_upload_overlays(page) -> None:
    """Clear stray WhatsNew/backdrop overlays so ytcp-uploads-dialog stays unblocked."""
    try:
        page.keyboard.press("Escape")
    except Exception:
        pass
    try:
        page.evaluate(
            """() => {
                document.querySelectorAll('tp-yt-iron-overlay-backdrop.opened').forEach(b => {
                    b.style.pointerEvents = 'none';
                    b.removeAttribute('opened');
                });
                document.querySelectorAll('ytcp-feature-discovery-callout, ytcp-warm-welcome-dialog').forEach(d => d.remove());
            }"""
        )
    except Exception:
        pass


def upload_via_playwright_cloud(
    storage_state_path: Path,
    video_path: Path,
    thumb_path: Path,
    title: str,
    description: str,
    tags: list[str],
    publish_public_now: bool,
    slot_info: dict[str, str],
) -> tuple[str, str]:
    from playwright.sync_api import sync_playwright

    assert_zero_cta(title, "cloud_studio.title")
    assert_zero_cta(description, "cloud_studio.description")
    if not storage_state_path.exists():
        return "", "missing_storage_state"

    with sync_playwright() as p:
        launch_kw: dict[str, Any] = {
            "headless": True,
            "args": ["--disable-blink-features=AutomationControlled", "--disable-dev-shm-usage"],
        }
        if os.path.exists("/opt/google/chrome/google-chrome") and not os.environ.get("GITHUB_ACTIONS"):
            launch_kw["executable_path"] = "/opt/google/chrome/google-chrome"

        browser = p.chromium.launch(**launch_kw)
        ctx = browser.new_context(
            storage_state=str(storage_state_path),
            viewport={"width": 1600, "height": 1000},
            timezone_id="Asia/Kolkata",
            user_agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        )
        page = ctx.new_page()
        try:
            def _has_verify_challenge() -> bool:
                return bool(page.evaluate(
                    """() => {
                        const walk = (root) => {
                            if (!root) return false;
                            for (const el of (root.querySelectorAll ? root.querySelectorAll('*') : [])) {
                                const tag = el.tagName || '';
                                if (tag.endsWith('-DIALOG') || tag === 'TP-YT-PAPER-DIALOG') {
                                    const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : {width: 0, height: 0};
                                    if ((el.hasAttribute('opened') || (rect.width > 40 && rect.height > 40)) && rect.width > 0 && rect.height > 0) {
                                        const txt = (el.innerText || '').trim();
                                        if (/verify it.{1,3}s you|confirm it.{1,3}s really you/i.test(txt)) return true;
                                    }
                                }
                                if (el.shadowRoot && walk(el.shadowRoot)) return true;
                            }
                            return false;
                        };
                        return walk(document);
                    }"""
                ))

            page.goto(STUDIO_URL, wait_until="domcontentloaded", timeout=45000)
            page.wait_for_timeout(5000)
            if "accounts.google.com" in page.url or "ServiceLogin" in page.url:
                send_cookie_alert_email(f"Redirected to login: {page.url}")
                return "", "cookie_expired"

            skip_link = page.locator("a:has-text('SKIP TO YOUTUBE STUDIO'), button:has-text('SKIP TO YOUTUBE STUDIO')")
            if skip_link.count() > 0 and skip_link.first.is_visible():
                skip_link.first.click(force=True)
                page.wait_for_timeout(3000)

            if _has_verify_challenge():
                print("[YEPP Studio Cloud] Google verify challenge on cloud runner; deferring until OAuth window opens.", flush=True)
                return "", "google_verify_challenge"

            _dismiss_non_upload_overlays(page)
            _click_by_text_or_id(page, selectors=["#upload-icon", "ytcp-button#upload-button", "#create-icon"], texts=["Upload videos", "Create", "CREATE"])
            page.wait_for_timeout(1600)
            if _has_verify_challenge():
                return "", "google_verify_challenge"
            if page.locator("ytcp-uploads-dialog").count() == 0 or not page.locator("ytcp-uploads-dialog").first.is_visible():
                _click_by_text_or_id(page, selectors=["#text-item-0"], texts=["Upload videos"])
                page.wait_for_timeout(2000)

            cdp = ctx.new_cdp_session(page)
            cdp.send("DOM.enable")
            doc = cdp.send("DOM.getDocument", {"depth": -1, "pierce": True})

            def find_picker(node, inside=False):
                nname = node.get("nodeName", "")
                now_in = inside or (nname == "YTCP-UPLOADS-FILE-PICKER")
                if now_in and nname == "INPUT":
                    attrs = node.get("attributes", [])
                    amap = {attrs[i]: attrs[i + 1] for i in range(0, len(attrs) - 1, 2)}
                    if amap.get("type") == "file":
                        return node.get("nodeId")
                for ch in node.get("children", []):
                    r = find_picker(ch, now_in)
                    if r:
                        return r
                for sr in node.get("shadowRoots", []):
                    r = find_picker(sr, now_in)
                    if r:
                        return r
                return None

            node_id = find_picker(doc["root"], False) or find_picker(doc["root"], True)
            if not node_id:
                return "", "error:no_upload_picker"

            cdp.send("DOM.setFileInputFiles", {"files": [str(video_path.resolve())], "nodeId": node_id})

            dlg_txt = ""
            for _ in range(30):
                page.wait_for_timeout(2000)
                dlg_txt = page.locator("ytcp-uploads-dialog").inner_text() if page.locator("ytcp-uploads-dialog").count() else ""
                if "daily upload limit" in dlg_txt.lower():
                    return "", "daily_limit"
                tloc = page.locator("ytcp-video-title #textbox, #title-textarea #textbox")
                if tloc.count() > 0 and tloc.first.is_visible():
                    break
            else:
                if "daily upload limit" in dlg_txt.lower():
                    return "", "daily_limit"
                return "", f"error:details_timeout:{dlg_txt[:140]}"

            page.wait_for_timeout(1200)
            _dismiss_non_upload_overlays(page)
            video_id = ""
            for _ in range(30):
                hrefs = page.evaluate(
                    "() => Array.from(document.querySelectorAll('ytcp-uploads-dialog a, ytcp-video-info a, a.ytcp-video-info')).map(a => a.href).filter(h => h.includes('youtu.be/'))"
                )
                for h in hrefs:
                    m = re.search(r"youtu\.be/([A-Za-z0-9_-]{11})", h)
                    if m:
                        video_id = m.group(1)
                        break
                if video_id:
                    break
                page.wait_for_timeout(1500)

            title_box = page.locator("ytcp-video-title #textbox, #title-textarea #textbox").first
            title_box.click(force=True)
            page.keyboard.press("Control+A")
            page.keyboard.press("Backspace")
            title_box.fill(title[:98])
            page.wait_for_timeout(700)

            desc_box = page.locator("ytcp-video-description #textbox, #description-textarea #textbox").first
            desc_box.click(force=True)
            page.keyboard.press("Control+A")
            page.keyboard.press("Backspace")
            desc_box.fill(description)
            page.wait_for_timeout(700)

            if thumb_path.exists() and thumb_path.stat().st_size < 2 * 1024 * 1024:
                thumb_inputs = page.locator("ytcp-thumbnails-compact-editor-uploader input[type='file'], input#file-loader")
                if thumb_inputs.count() > 0:
                    thumb_inputs.first.set_input_files(str(thumb_path.resolve()))
                page.wait_for_timeout(1800)

            page.evaluate(
                "() => { const r = document.querySelector(\"tp-yt-paper-radio-button[name='VIDEO_MADE_FOR_KIDS_NOT_MFK']\"); if (r) r.click(); }"
            )
            page.wait_for_timeout(600)

            _click_by_text_or_id(page, selectors=["ytcp-video-metadata-editor #toggle-button"], texts=["Show more", "SHOW MORE"])
            page.wait_for_timeout(900)
            page.evaluate(
                """() => {
                    for (const r of document.querySelectorAll("tp-yt-paper-radio-button")) {
                        const name = (r.getAttribute("name") || "").toUpperCase();
                        if (name.includes("SYNTHETIC") && name.includes("YES")) { r.click(); break; }
                    }
                }"""
            )
            if tags:
                tag_inp = page.locator("ytcp-form-input-container#tags-container input#text-input, input[aria-label='Tags']").first
                if tag_inp.count() > 0 and tag_inp.is_visible():
                    tag_inp.click(force=True)
                    tag_inp.fill(",".join(tags) + ",")
                    page.keyboard.press("Enter")
                    page.wait_for_timeout(600)

            for _ in range(3):
                _click_by_text_or_id(page, selectors=["#next-button"], texts=["Next", "NEXT"])
                page.wait_for_timeout(1800)

            for wait_i in range(150):
                progress_txt = page.evaluate(
                    "() => { const el = document.querySelector('ytcp-video-upload-progress'); return el ? (el.innerText || '').trim() : ''; }"
                )
                if "Uploading " not in progress_txt and (
                    "Checks complete" in progress_txt
                    or "No issues found" in progress_txt
                    or ("Processing" in progress_txt and wait_i >= 5)
                    or ("complete" in progress_txt.lower() and wait_i >= 5)
                ):
                    break
                page.wait_for_timeout(3000)

            if publish_public_now:
                page.evaluate("() => { const r = document.querySelector(\"tp-yt-paper-radio-button[name='PUBLIC']\"); if (r) r.click(); }")
                page.wait_for_timeout(900)
                done_texts = ["Publish", "PUBLISH", "Save", "SAVE"]
            else:
                for sel in ("#second-container-expand-button", "tp-yt-paper-radio-button[name='SCHEDULE']", "#schedule-radio-button"):
                    loc = page.locator(sel)
                    if loc.count() > 0 and loc.first.is_visible():
                        loc.first.click(force=True)
                        break
                page.wait_for_timeout(1500)
                date_trig = page.locator("ytcp-date-picker #datepicker-trigger, ytcp-text-dropdown-trigger#datepicker-trigger").first
                date_trig.click(force=True)
                page.wait_for_timeout(900)
                date_inp = page.locator("ytcp-date-picker tp-yt-paper-dialog input, ytcp-date-picker input:visible, tp-yt-paper-dialog input:visible").first
                date_inp.click(force=True)
                page.keyboard.press("Control+A")
                page.keyboard.press("Backspace")
                date_inp.fill(slot_info["studioDateStr"])
                page.keyboard.press("Enter")
                page.wait_for_timeout(1000)

                time_inp = page.locator(
                    "ytcp-datetime-picker #time-of-day-container input, "
                    "ytcp-form-input-container#time-of-day-container input, "
                    "ytcp-datetime-picker input"
                ).first
                time_inp.click(force=True)
                page.keyboard.press("Control+A")
                page.keyboard.press("Backspace")
                time_inp.fill(slot_info["studioTimeStr"])
                page.keyboard.press("Enter")
                page.wait_for_timeout(1000)
                done_texts = ["Schedule", "SCHEDULE", "Save", "SAVE"]

            _click_by_text_or_id(page, selectors=["#done-button"], texts=done_texts)
            page.wait_for_timeout(4500)
            for _ in range(3):
                if _click_by_text_or_id(
                    page,
                    selectors=["ytcp-button#secondary-action-button"],
                    texts=["Schedule anyway", "SCHEDULE ANYWAY", "Publish anyway", "PUBLISH ANYWAY"],
                ):
                    page.wait_for_timeout(4000)
                    break
                page.wait_for_timeout(1000)

            return video_id, ("public" if publish_public_now else "scheduled") if video_id else "error:missing_video_id"
        except Exception as exc:
            print(f"[YEPP Studio Cloud Warn] {exc}", flush=True)
            return "", f"studio_defer:{str(exc)[:120]}"
        finally:
            browser.close()


# ---------------------------------------------------------------------------
# Phase 1: Colab GPU Brisk Nano3 -> Apple ml-sharp 3DGS Upgrade
# ---------------------------------------------------------------------------
def _group_phrases(beats: list[dict[str, Any]]) -> list[dict[str, Any]]:
    phrases: list[dict[str, Any]] = []
    for b in beats:
        words = [w for w in b.get("words", []) if str(w.get("word", "")).strip() not in ("", "—", "–")]
        cur: list[dict[str, Any]] = []
        cur_chars = 0
        for w in words:
            tok = str(w["word"]).strip()
            assert_zero_cta(tok, "subtitle.word")
            add_len = len(tok) + (1 if cur else 0)
            gap_break = bool(cur) and (float(w["start"]) - float(cur[-1]["end"]) > 0.42)
            punct_break = bool(cur) and str(cur[-1]["word"]).endswith((".", "?", "!", ":", ";"))
            if cur and (len(cur) >= 7 or cur_chars + add_len > 46 or gap_break or punct_break):
                phrases.append({"start": round(max(0.0, float(cur[0]["start"]) - 0.05), 3), "end": round(float(cur[-1]["end"]) + 0.14, 3), "words": cur})
                cur, cur_chars = [], 0
            cur.append({"word": tok, "start": round(float(w["start"]), 3), "end": round(float(w["end"]), 3)})
            cur_chars += len(tok) + (1 if len(cur) > 1 else 0)
        if cur:
            phrases.append({"start": round(max(0.0, float(cur[0]["start"]) - 0.05), 3), "end": round(float(cur[-1]["end"]) + 0.16, 3), "words": cur})
    for i in range(len(phrases) - 1):
        if phrases[i]["end"] > phrases[i + 1]["start"] - 0.02:
            phrases[i]["end"] = round(max(phrases[i]["start"] + 0.15, phrases[i + 1]["start"] - 0.02), 3)
    return phrases


def maybe_upgrade_episode_to_brisk_3dgs_cloud(ep_dir: Path, mf: dict[str, Any]) -> bool:
    ep_id = mf["episodeId"]
    mp4_p = ep_dir / f"{ep_id}_1080p.mp4"
    if mp4_p.exists() and mp4_p.stat().st_size >= 50 * 1024 * 1024:
        return True

    adc_path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "")
    if not (adc_path and os.path.exists(adc_path)):
        print(f"[3DGS Cloud Skip] {ep_id} is <50MB slide deck, no COLAB_ADC_JSON set.")
        return mp4_p.exists()

    worker_script = TOOLS_DIR / "colab_worker_influenzian_nano3_3dgs.py"
    master_mp3 = ep_dir / f"{ep_id}_ShishyanEN_Master.mp3"
    if not (worker_script.exists() and master_mp3.exists()):
        return mp4_p.exists()

    refs_dir = ep_dir / "refs_nano3"
    refs_dir.mkdir(parents=True, exist_ok=True)
    existing_shots = sorted(refs_dir.glob("shot_*.jpg"))

    if len(existing_shots) < 10:
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            print(f"[3DGS Cloud Defer] {ep_id} needs 10 refs_nano3/*.jpg plates (found {len(existing_shots)}) and GEMINI_API_KEY unset.")
            return False
        print(f"[3DGS Cloud Keyframes] Generating {10 - len(existing_shots)} missing 16:9 photorealistic studio plates for {ep_id}...")
        from google import genai
        from google.genai import types
        from PIL import Image

        client = genai.Client(api_key=api_key)
        for idx, (_, _, _, prompt) in enumerate(ARCHETYPE_STUDIO_SCENES, start=1):
            out_jpg = refs_dir / f"shot_{idx:02d}_studio.jpg"
            if out_jpg.exists() and out_jpg.stat().st_size > 80_000:
                continue
            res = client.models.generate_images(
                model="imagen-3.0-generate-002",
                prompt=f"{prompt}, inspired by {mf.get('archetypeLabel', 'creator studio')}",
                config=types.GenerateImagesConfig(number_of_images=1, aspect_ratio="16:9", output_mime_type="image/jpeg"),
            )
            im = Image.open(io.BytesIO(res.generated_images[0].image.image_bytes)).convert("RGB").resize((1920, 1080), Image.Resampling.LANCZOS)
            im.save(out_jpg, "JPEG", quality=95)

    shot_jpgs = sorted(refs_dir.glob("shot_*.jpg"))[:10]
    if len(shot_jpgs) < 10:
        return False

    total_dur = float(mf["totalDurationSec"])
    total_frames = int(round(total_dur * FPS))
    wav_p = ep_dir / f"{ep_id}_ShishyanEN_Master_48k.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-nostdin", "-v", "error", "-i", str(master_mp3),
            "-af", f"apad=whole_dur={total_dur:.3f},atrim=0:{total_dur:.3f}",
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(wav_p),
        ],
        check=True,
    )

    shots, acc, seg_dur = [], 0, total_dur / 10.0
    for idx in range(10):
        s_t = round(idx * seg_dur, 3)
        e_t = round(total_dur if idx == 9 else (idx + 1) * seg_dur, 3)
        nf = (total_frames - acc) if idx == 9 else int(round((e_t - s_t) * FPS))
        acc += nf
        tmode, rdeg, srgb, _ = ARCHETYPE_STUDIO_SCENES[idx]
        shots.append({
            "shotId": f"S{idx+1:02d}",
            "image": shot_jpgs[idx].name,
            "startSec": s_t,
            "endSec": e_t,
            "numFrames": max(30, nf),
            "trajMode": tmode,
            "rollDeg": rdeg,
            "scanRgb": srgb,
            "moteRgb": [1.0, 0.86, 0.54],
            "headline": f"Scene {idx+1:02d}",
        })

    accents = [[56, 189, 248], [251, 191, 36], [52, 211, 153], [129, 140, 248], [252, 211, 77]]
    cards = []
    for bi, b in enumerate(mf.get("beats", [])):
        tin = round(float(b.get("startSec", 0.0)) + 0.4, 2)
        tout = round(min(float(b.get("endSec", tin + 8.0)) - 0.4, tin + 10.0), 2)
        if tout > tin + 2.0:
            cards.append({
                "id": f"CARD_{bi+1:02d}",
                "eyebrow": str(b.get("kicker") or ep_id)[:56],
                "hero": str(b.get("heroStat") or b.get("headline") or "")[:38].upper(),
                "subtext": str(b.get("subheadline") or b.get("headline") or "")[:82],
                "tIn": tin,
                "tOut": tout,
                "accent": accents[bi % len(accents)],
            })

    plan = {
        "episodeId": ep_id,
        "title": mf["title"],
        "channel": "@influenzian",
        "fps": FPS,
        "width": 1920,
        "height": 1080,
        "totalDurationSec": total_dur,
        "totalFrames": total_frames,
        "audioWav": wav_p.name,
        "motionProfile": {"maxDisparity": 0.112, "maxZoom": 0.30, "renderWidth": 2080, "renderHeight": 1170, "xfadeSec": 0.55, "constantFlowRatio": 0.78, "volumetricMotes": 48},
        "shots": shots,
        "cards": cards,
        "phrases": _group_phrases(mf.get("beats", [])),
    }
    plan_p = ep_dir / "nano3_3dgs_plan.json"
    plan_p.write_text(json.dumps(plan, indent=2) + "\n", encoding="utf-8")

    session = f"inf{ep_id.lower()[:9].replace('_', '')}"
    colab_base = ["colab", "--auth", "adc"]
    snap = subprocess.run([*colab_base, "sessions"], text=True, capture_output=True)
    print(f"[Colab Capacity Check] Active sessions:\n{snap.stdout.strip()}", flush=True)

    provisioned = False
    for tier_args in (["--gpu", "l4"], ["--gpu", "t4", "--high-mem"], ["--gpu", "t4"]):
        r = subprocess.run([*colab_base, "new", "-s", session, *tier_args], text=True, capture_output=True)
        if r.returncode == 0:
            provisioned = True
            print(f"[Colab Provisioned] {session} ({' '.join(tier_args)})", flush=True)
            break
        print(f"[Colab Tier Busy] {' '.join(tier_args)} -> {(r.stderr or r.stdout).strip()[-180:]}", flush=True)

    if not provisioned:
        print(f"[Colab Capacity Guard] GPU slots busy; deferring {ep_id} 3DGS upgrade to next 4h run.", flush=True)
        return False

    bundle_tar = ep_dir / "_cloud_3dgs_bundle.tar.gz"
    try:
        with tarfile.open(bundle_tar, "w:gz") as tf:
            tf.add(worker_script, arcname="colab_worker_influenzian_nano3_3dgs.py")
            tf.add(plan_p, arcname="episode/nano3_3dgs_plan.json")
            tf.add(wav_p, arcname=f"episode/{wav_p.name}")
            for jpg in shot_jpgs:
                tf.add(jpg, arcname=f"episode/refs_nano3/{jpg.name}")

        subprocess.run([*colab_base, "upload", "-s", session, str(bundle_tar), "/content/ep_bundle.tar.gz"], check=True)
        time.sleep(6.0)

        boot_and_run = r"""
import glob, importlib.util, os, subprocess, time, torch
maj, min_v = torch.cuda.get_device_capability(0)
arch_str = f"{maj}.{min_v}"
def sh(c):
    lp = "/tmp/_b.log"
    with open(lp, "w") as lf:
        p = subprocess.Popen(c, shell=True, stdout=lf, stderr=subprocess.STDOUT, text=True)
        t0 = time.time()
        while p.poll() is None:
            time.sleep(0.5)
            if time.time() - t0 >= 5.0:
                print(f"[hb] {c[:50]}", flush=True); t0 = time.time()
    if p.returncode != 0: raise RuntimeError(open(lp).read()[-1500:])
sh("apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq aria2 ffmpeg fonts-liberation")
sh("rm -rf /content/influenzian_3dgs_work && mkdir -p /content/influenzian_3dgs_work /content/models && tar -xzf /content/ep_bundle.tar.gz -C /content/influenzian_3dgs_work")
sh("pip install -q ninja jaxtyping plyfile gsplat trimesh pillow-heif 'imageio[ffmpeg]' timm")
if not os.path.exists("/content/ml-sharp/pyproject.toml") and not os.path.exists("/content/ml-sharp/setup.py"):
    sh("git clone --depth 1 https://github.com/apple/ml-sharp.git /content/ml-sharp || git clone --depth 1 https://github.com/apple-aiml-research/ml-sharp.git /content/ml-sharp")
sh("pip install -q --no-deps -e /content/ml-sharp")
if not os.path.exists("/content/models/sharp_2572gikvuh.pt"):
    sh("aria2c -x 16 -s 16 -k 1M -d /content/models -o sharp_2572gikvuh.pt https://ml-site.cdn-apple.com/models/sharp/sharp_2572gikvuh.pt")
so_m = glob.glob("/root/.cache/torch_extensions/**/gsplat_cuda.so", recursive=True)
if not so_m:
    open("/tmp/pg.py", "w").write(f'import os,torch\nos.environ["MAX_JOBS"]="2"\nos.environ["TORCH_CUDA_ARCH_LIST"]="{arch_str}"\nos.environ["TORCH_NVCC_FLAGS"]="-O2"\nfrom gsplat.rendering import rasterization\nd=torch.device("cuda")\nrasterization(torch.zeros((8,3),device=d),torch.tensor([[1.,0.,0.,0.]]*8,device=d),torch.ones((8,3),device=d)*0.1,torch.ones((8,),device=d)*0.5,torch.ones((8,3),device=d)*0.5,torch.eye(4,device=d)[None],torch.tensor([[[500.,0.,32.],[0.,500.,32.],[0.,0.,1.]]],device=d),64,64,render_mode="RGB+D")\n')
    sh("python3 -u /tmp/pg.py")
    so_m = glob.glob("/root/.cache/torch_extensions/**/gsplat_cuda.so", recursive=True)
if so_m:
    sd = os.path.dirname(so_m[0])
    bp = os.path.join(os.path.dirname(importlib.util.find_spec("gsplat").origin), "cuda", "_backend.py")
    open(bp, "w").write(f'import torch.utils.cpp_extension as _ce\n_C = _ce._import_module_from_library("gsplat_cuda", {sd!r}, True)\n')
sh("python3 -u /content/influenzian_3dgs_work/colab_worker_influenzian_nano3_3dgs.py")
print("CLOUD_3DGS_DONE", flush=True)
"""
        proc = subprocess.Popen([*colab_base, "exec", "--timeout", "0", "-s", session], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        assert proc.stdin and proc.stdout
        proc.stdin.write(boot_and_run)
        proc.stdin.close()
        out_lines = []
        for ln in proc.stdout:
            sys.stdout.write(ln)
            sys.stdout.flush()
            out_lines.append(ln)
        rc = proc.wait()
        if rc != 0 or "CLOUD_3DGS_DONE" not in "".join(out_lines):
            raise RuntimeError("Cloud 3DGS worker did not complete cleanly")

        subprocess.run([*colab_base, "download", "-s", session, f"/content/influenzian_3dgs_work/outputs/{ep_id}_1080p.mp4", str(mp4_p)], check=True)
        qa_p = ep_dir / f"QA_{ep_id}_Nano3_3DGS_1080p.jpg"
        subprocess.run([*colab_base, "download", "-s", session, f"/content/influenzian_3dgs_work/outputs/QA_{ep_id}_Nano3_3DGS_1080p.jpg", str(qa_p)], check=False)

        wav_p.unlink(missing_ok=True)
        bundle_tar.unlink(missing_ok=True)
        subprocess.run(["rclone", "copyto", str(mp4_p), f"{DRIVE_ROOT}/{ep_id}/{ep_id}_1080p.mp4"], check=False)
        subprocess.run(["rclone", "copyto", str(mp4_p), f"{DRIVE_MIRROR}/{ep_id}/{ep_id}_1080p.mp4"], check=False)
        if qa_p.exists():
            subprocess.run(["rclone", "copyto", str(qa_p), f"{DRIVE_ROOT}/{ep_id}/{qa_p.name}"], check=False)
            subprocess.run(["rclone", "copyto", str(qa_p), f"{DRIVE_MIRROR}/{ep_id}/{qa_p.name}"], check=False)
        return True
    finally:
        bundle_tar.unlink(missing_ok=True)
        subprocess.run([*colab_base, "stop", "-s", session], text=True, capture_output=True)


def pre_render_pending_3dgs_queue(tmp_p: Path, pending: list[str], max_renders: int) -> None:
    """
    Phase 1: Independently pre-render `<50 MB` slide/placeholder MP4s (`YEPP_EP11+`) on Colab GPU
    so rolling-24h YouTube upload limits never stall rendering future queued videos.
    """
    if max_renders <= 0:
        return

    rendered = 0
    for ep_id in pending:
        if rendered >= max_renders:
            break
        sz_res = subprocess.run(["rclone", "lsjson", f"{DRIVE_ROOT}/{ep_id}"], capture_output=True, text=True)
        if sz_res.returncode != 0:
            continue
        try:
            items = json.loads(sz_res.stdout or "[]")
        except Exception:
            continue
        mp4_item = next((it for it in items if it.get("Name") == f"{ep_id}_1080p.mp4"), None)
        if mp4_item and int(mp4_item.get("Size", 0)) >= 50 * 1024 * 1024:
            continue

        ep_dir = tmp_p / f"_prerender_{ep_id}"
        ep_dir.mkdir(parents=True, exist_ok=True)
        print(f"[Phase 1 Pre-Render] Pulling {ep_id} for Nano3 3DGS upgrade...", flush=True)
        subprocess.run(["rclone", "copy", f"{DRIVE_ROOT}/{ep_id}", str(ep_dir), "--exclude", "gaussian_splats/**"], check=False)
        mf_p = ep_dir / "manifest.json"
        if not mf_p.exists():
            continue
        mf = json.loads(mf_p.read_text(encoding="utf-8"))
        if mf.get("voiceId") not in (REQUIRED_VOICE_ID, PRIMARY_SHISHYAN_EN_ID):
            continue
        try:
            if maybe_upgrade_episode_to_brisk_3dgs_cloud(ep_dir, mf):
                rendered += 1
        except Exception as exc:
            print(f"[Phase 1 Warn] {ep_id} 3DGS pre-render skipped: {exc}", flush=True)


def migrate_legacy_records(reg: dict[str, Any]) -> None:
    episodes = reg.setdefault("episodes", {})
    superseded = reg.setdefault("supersededKokoroVideos", {})
    for ep_id in list(episodes.keys()):
        rec = episodes[ep_id]
        if rec.get("youtubeVideoId") and rec.get("voiceId") not in (REQUIRED_VOICE_ID, PRIMARY_SHISHYAN_EN_ID):
            if ep_id not in superseded:
                superseded[ep_id] = dict(rec)
            del episodes[ep_id]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--max-per-day", type=int, default=2)
    ap.add_argument("--max-renders-per-run", type=int, default=1)
    ap.add_argument("--cred-dir", default="data/credentials")
    ap.add_argument("--registry", default="production/yepp_video_queue_registry.json")
    ap.add_argument("--storage-state", default="/tmp/inf_storage_state.json")
    ap.add_argument("--auto-render-3dgs", action="store_true", help="Pre-render legacy/placeholder MP4s via Colab GPU 3DGS")
    ap.add_argument("--auto-refill-queue", action="store_true", help="Refill next alternating episode from curriculum when buffer runs low")
    ap.add_argument("--force-refill-one", action="store_true")
    ap.add_argument("--min-queue-buffer", type=int, default=5)
    ap.add_argument("--require-3dgs", action="store_true", help="Only upload episodes >=50MB Nano3 3DGS masters")
    ap.add_argument("--local-override", action="store_true", help="Acquire Google Drive local-override lease so GitHub Actions yields")
    ap.add_argument("--force-override", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    with acquire_drive_execution_lease(
        DRIVE_ROOT,
        "influenzian-yepp-mastery",
        local_override=args.local_override,
        force_override=args.force_override,
    ) as may_proceed:
        if not may_proceed:
            return
        _run_yepp_queue(args)


def _run_yepp_queue(args: argparse.Namespace) -> None:
    reg_path = Path(args.registry)
    reg_path.parent.mkdir(parents=True, exist_ok=True)
    reg = json.loads(reg_path.read_text(encoding="utf-8")) if reg_path.exists() else {"episodes": {}}

    with tempfile.TemporaryDirectory(prefix="yepp_cloud_pub_") as tmp:
        tmp_p = Path(tmp)
        subprocess.run(["rclone", "copyto", f"{DRIVE_ROOT}/schedule_registry.json", str(tmp_p / "drive_reg.json")], check=False)
        if (tmp_p / "drive_reg.json").exists():
            dreg = json.loads((tmp_p / "drive_reg.json").read_text(encoding="utf-8"))
            for k, v in dreg.get("episodes", {}).items():
                reg.setdefault("episodes", {}).setdefault(k, {}).update(v)
            for k, v in dreg.get("supersededKokoroVideos", {}).items():
                reg.setdefault("supersededKokoroVideos", {}).setdefault(k, {}).update(v)

        migrate_legacy_records(reg)

        ls_res = subprocess.run(["rclone", "lsf", DRIVE_ROOT, "--dirs-only"], capture_output=True, text=True)
        if ls_res.returncode != 0:
            print(f"[YEPP Cloud] Drive folder unavailable: {ls_res.stderr.strip()}")
            return

        ep_folders = sorted([ln.strip().rstrip("/") for ln in ls_res.stdout.splitlines() if ln.strip().startswith("YEPP_EP")])
        pending = [
            ep for ep in ep_folders
            if not (
                reg.get("episodes", {}).get(ep, {}).get("youtubeVideoId")
                and reg.get("episodes", {}).get(ep, {}).get("voiceId") in (REQUIRED_VOICE_ID, PRIMARY_SHISHYAN_EN_ID)
            )
        ]

        # Phase 0: Refill future queue buffer from 365-day alternating curriculum when below threshold
        if not args.dry_run and (args.force_refill_one or (args.auto_refill_queue and len(pending) < args.min_queue_buffer)):
            try:
                added_ep = maybe_refill_future_queue_episode(tmp_p, set(ep_folders), reg)
                if added_ep:
                    ep_folders.append(added_ep)
                    pending.append(added_ep)
            except Exception as exc:
                print(f"[Phase 0 Warn] Queue refill skipped cleanly: {exc}", flush=True)

        if not pending:
            print("[YEPP Cloud] All synced ShishyanEN episodes are already published or scheduled.")
            reg_path.write_text(json.dumps(reg, indent=2, ensure_ascii=False), encoding="utf-8")
            return

        print(f"[YEPP Cloud Queue] {len(pending)} pending episode(s): {pending}", flush=True)

        # Phase 1: Decoupled Colab GPU 3DGS pre-render (runs even if YouTube upload cap is cooling down!)
        if args.auto_render_3dgs and not args.dry_run:
            pre_render_pending_3dgs_queue(tmp_p, pending, args.max_renders_per_run)

        # Phase 2: YouTube Daily 5:30 PM IST Scheduler
        occupied_dates = {
            v.get("istDate")
            for v in reg.get("episodes", {}).values()
            if v.get("voiceId") in (REQUIRED_VOICE_ID, PRIMARY_SHISHYAN_EN_ID) and v.get("istDate")
        }

        yt = get_youtube_client(Path(args.cred_dir))
        st_path = Path(args.storage_state)
        if not yt and not st_path.exists():
            print("[YEPP Cloud] Neither valid OAuth token nor INFLUENZIAN_YT_STORAGE_STATE_B64 available; exiting Phase 2 cleanly.")
            reg_path.write_text(json.dumps(reg, indent=2, ensure_ascii=False), encoding="utf-8")
            return
        existing_titles = fetch_channel_existing_titles(yt) if yt else {}

        for ep_id in pending[: max(1, args.max_per_day)]:
            ep_dir = tmp_p / ep_id
            ep_dir.mkdir(parents=True, exist_ok=True)
            print(f"[Phase 2 Sync] Pulling {ep_id} from {DRIVE_ROOT}/{ep_id} ...", flush=True)
            subprocess.run(
                ["rclone", "copy", f"{DRIVE_ROOT}/{ep_id}", str(ep_dir), "--exclude", "gaussian_splats/**", "--exclude", "*_legacy_slide.mp4"],
                check=False,
            )
            mf_p = ep_dir / "manifest.json"
            mp4_p = ep_dir / f"{ep_id}_1080p.mp4"
            th_p = ep_dir / "thumbnail_16x9.jpg"
            if not (mf_p.exists() and mp4_p.exists()):
                print(f"[Phase 2 Skip] Missing manifest or MP4 for {ep_id}")
                continue

            mf = json.loads(mf_p.read_text(encoding="utf-8"))
            if mf.get("voiceId") not in (REQUIRED_VOICE_ID, PRIMARY_SHISHYAN_EN_ID):
                print(f"[Phase 2 Skip] {ep_id} voiceId={mf.get('voiceId')} != ShishyanEN")
                continue

            if args.require_3dgs and mp4_p.stat().st_size < 50 * 1024 * 1024:
                print(f"[Phase 2 Hold] {ep_id} is {mp4_p.stat().st_size/(1024*1024):.1f}MB (<50MB 3DGS threshold); Phase 1 will upgrade on Colab GPU.")
                continue

            dur_mp4 = ffprobe_mp4_duration(mp4_p)
            dur_mf = float(mf.get("totalDurationSec") or 0.0)
            if abs(dur_mp4 - dur_mf) > 0.65:
                print(f"[Phase 2 Skip] Duration mismatch on {ep_id}: mp4={dur_mp4:.2f}s vs manifest={dur_mf:.2f}s")
                continue

            order = 0 if ep_id.startswith("YEPP_EP00") else parse_episode_num(ep_id)
            pub_now, slot_info = next_schedule_slot(order, occupied_dates, publish_immediate=bool(mf.get("publishImmediatePublic")))
            title, desc, tags = build_unique_seo_package(mf)

            print(
                f"[Phase 2 Ready] {ep_id} ({mp4_p.stat().st_size/(1024*1024):.1f} MB, {dur_mp4:.2f}s) -> "
                f"{'PUBLIC' if pub_now else slot_info['studioDateStr'] + ' ' + slot_info['studioTimeStr'] + ' IST'}",
                flush=True,
            )
            if args.dry_run:
                occupied_dates.add(slot_info["istDate"])
                continue

            vid, final_status = "", ""
            if title.strip().lower() in existing_titles:
                vid = existing_titles[title.strip().lower()]
                final_status = "scheduled"
                print(f"[Zero-Duplicate Guard] {ep_id} title already on @influenzian ({vid}); reusing.")

            if not vid and yt is not None:
                try:
                    from googleapiclient.http import MediaFileUpload

                    status_obj: dict[str, Any] = {"selfDeclaredMadeForKids": False, "containsSyntheticMedia": True}
                    if pub_now:
                        status_obj["privacyStatus"] = "public"
                    else:
                        status_obj["privacyStatus"] = "private"
                        status_obj["publishAt"] = slot_info["publishAtUtc"]

                    req = yt.videos().insert(
                        part="snippet,status",
                        body={
                            "snippet": {"title": title, "description": desc, "tags": tags, "categoryId": "27", "defaultLanguage": "en"},
                            "status": status_obj,
                        },
                        media_body=MediaFileUpload(str(mp4_p), chunksize=8 * 1024 * 1024, resumable=True),
                    )
                    resp = None
                    while resp is None:
                        _, resp = req.next_chunk()
                    vid = resp["id"]
                    final_status = "public" if pub_now else "scheduled"
                    if th_p.exists() and th_p.stat().st_size < 2 * 1024 * 1024:
                        try:
                            yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(str(th_p))).execute()
                        except Exception as te:
                            print(f"[OAuth Thumbnail Warn] {te}")
                except Exception as exc:
                    err_s = str(exc)
                    if "uploadLimitExceeded" in err_s or "exceeded the number of videos they may upload" in err_s:
                        reg["lastDailyLimitHitAt"] = dt.datetime.now(dt.timezone.utc).isoformat()
                        reg.setdefault("episodes", {}).setdefault(ep_id, {})["status"] = "queued_for_rolling_24h_window"
                        reg_path.write_text(json.dumps(reg, indent=2, ensure_ascii=False), encoding="utf-8")
                        subprocess.run(["rclone", "copyto", str(reg_path), f"{DRIVE_ROOT}/schedule_registry.json"], check=False)
                        print(f"[Phase 2 Hold] Rolling-24h YouTube upload cap active at {ep_id}; next 4h cron will schedule automatically.", flush=True)
                        break
                    print(f"[OAuth Fallback -> Playwright Studio] {ep_id}: {exc}", flush=True)
                    yt = None

            if not vid and st_path.exists():
                vid, st_res = upload_via_playwright_cloud(st_path, mp4_p, th_p, title, desc, tags, pub_now, slot_info)
                if st_res == "daily_limit":
                    reg["lastDailyLimitHitAt"] = dt.datetime.now(dt.timezone.utc).isoformat()
                    reg.setdefault("episodes", {}).setdefault(ep_id, {})["status"] = "queued_for_rolling_24h_window"
                    reg_path.write_text(json.dumps(reg, indent=2, ensure_ascii=False), encoding="utf-8")
                    subprocess.run(["rclone", "copyto", str(reg_path), f"{DRIVE_ROOT}/schedule_registry.json"], check=False)
                    print(f"[Phase 2 Hold] Rolling-24h upload cap cooling down at {ep_id}; next 4h cron will retry.")
                    break
                if not vid:
                    print(f"[Phase 2 Defer] {ep_id} Playwright status={st_res}")
                    break
                final_status = st_res

            if vid:
                occupied_dates.add(slot_info["istDate"])
                reg.setdefault("episodes", {})[ep_id] = {
                    "youtubeVideoId": vid,
                    "youtubeUrl": f"https://youtu.be/{vid}",
                    "status": final_status,
                    "istDate": slot_info["istDate"],
                    "publishAtUtc": slot_info["publishAtUtc"],
                    "uploadedIstDate": dt.datetime.now(IST).date().isoformat(),
                    "archetypeId": mf.get("archetypeId", ""),
                    "voiceName": "ShishyanEN",
                    "voiceId": REQUIRED_VOICE_ID,
                    "voiceAccount": "GuruKulaDesam",
                    "modelId": ELEVEN_MODEL_ID,
                    "visualEngine": "Nano3_SHARP_3DGS_1080p",
                    "title": title,
                }
                reg_path.write_text(json.dumps(reg, indent=2, ensure_ascii=False), encoding="utf-8")
                subprocess.run(["rclone", "copyto", str(reg_path), f"{DRIVE_ROOT}/schedule_registry.json"], check=False)
                print(f"[Phase 2 Scheduled OK] {ep_id} -> https://youtu.be/{vid} ({slot_info['istDate']} 5:30 PM IST)")


if __name__ == "__main__":
    main()
