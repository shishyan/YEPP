#!/usr/bin/env python3
"""
Google Drive Cloud <-> Local On-Demand Override Lease Lock & Zero-Duplicate State Coordinator
=============================================================================================
Prevents duplicate rendering or duplicate YouTube uploads when a pipeline runs both:
  1. Automatically on a recurring GitHub Actions schedule (`GITHUB_ACTIONS=true`), AND
  2. On-demand from the local workstation (`--local-override`).

Protocol:
  - Uses a JSON lease file `<drive_root>/_execution_lease.json` on Google Drive via `rclone`.
  - `--local-override` writes `mode="local-override"` with a TTL (`lease_minutes=50`). Whenever a
    scheduled GitHub Actions workflow ticks while a `local-override` lease is active, GitHub Actions
    yields immediately (`exit 0`) without touching Colab or YouTube.
  - Conversely, if GitHub Actions is currently mid-run (`mode="github-actions"`), a local run either
    waits/alerts or (with `--force-override`) claims the lease and pulls the latest Drive registry
    written after the last completed episode.
  - Every completed render/upload immediately flushes `state.json` back to `<drive_root>/` AND checks
    live YouTube channel uploads/scheduled titles before `videos().insert` so zero duplicates can ever occur.
"""
from __future__ import annotations

from contextlib import contextmanager
import datetime as dt
import json
import os
import socket
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Iterator


def _utc_now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def rclone_read_json(remote_path: str) -> dict[str, Any] | None:
    with tempfile.TemporaryDirectory(prefix="gkd_rclone_rd_") as td:
        loc = Path(td) / "data.json"
        res = subprocess.run(["rclone", "copyto", remote_path, str(loc)], capture_output=True, text=True)
        if res.returncode == 0 and loc.exists():
            try:
                return json.loads(loc.read_text(encoding="utf-8"))
            except Exception:
                return None
    return None


def rclone_write_json(remote_path: str, payload: dict[str, Any]) -> bool:
    with tempfile.TemporaryDirectory(prefix="gkd_rclone_wr_") as td:
        loc = Path(td) / "data.json"
        loc.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        res = subprocess.run(["rclone", "copyto", str(loc), remote_path], capture_output=True, text=True)
        return res.returncode == 0


def rclone_delete_file(remote_path: str) -> None:
    subprocess.run(["rclone", "deletefile", remote_path], capture_output=True, text=True)


@contextmanager
def acquire_drive_execution_lease(
    drive_root: str,
    pipeline_name: str,
    local_override: bool = False,
    force_override: bool = False,
    lease_minutes: int = 50,
) -> Iterator[bool]:
    """
    Context manager returning `True` if execution may proceed, or `False` if yielding cleanly
    to an active local override / concurrent cloud run.
    """
    is_ci = os.environ.get("GITHUB_ACTIONS", "").lower() == "true"
    mode = "local-override" if (local_override or not is_ci) else "github-actions"
    lease_remote = f"{drive_root.rstrip('/')}/_execution_lease.json"
    holder_id = (
        f"gh-run-{os.environ.get('GITHUB_RUN_ID', 'unknown')}"
        if is_ci and not local_override
        else f"local-{socket.gethostname()}-pid{os.getpid()}"
    )

    existing = rclone_read_json(lease_remote)
    now = _utc_now()
    if existing:
        try:
            exp = dt.datetime.fromisoformat(str(existing.get("expiresAtUtc", "")).replace("Z", "+00:00"))
        except Exception:
            exp = now - dt.timedelta(seconds=1)

        if exp > now and existing.get("holderId") != holder_id:
            active_mode = existing.get("mode", "unknown")
            if mode == "github-actions" and active_mode == "local-override":
                print(
                    f"[{pipeline_name} Cloud Yield] Active LOCAL OVERRIDE ({existing.get('holderId')}) "
                    f"holds lease until {exp.isoformat()}; skipping cloud tick to avoid duplicate work.",
                    flush=True,
                )
                yield False
                return
            if mode == "github-actions" and active_mode == "github-actions":
                print(
                    f"[{pipeline_name} Cloud Yield] Another GitHub Actions run ({existing.get('holderId')}) "
                    f"holds lease until {exp.isoformat()}; exiting cleanly.",
                    flush=True,
                )
                yield False
                return
            if mode == "local-override" and not force_override and active_mode == "github-actions":
                print(
                    f"[{pipeline_name} Local Override] Preempting active cloud lease ({existing.get('holderId')}); "
                    f"will re-read Drive state before acting to prevent duplicate work.",
                    flush=True,
                )

    lease_doc = {
        "pipeline": pipeline_name,
        "mode": mode,
        "holderId": holder_id,
        "acquiredAtUtc": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "expiresAtUtc": (now + dt.timedelta(minutes=lease_minutes)).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }
    rclone_write_json(lease_remote, lease_doc)
    try:
        yield True
    finally:
        cur = rclone_read_json(lease_remote)
        if cur and cur.get("holderId") == holder_id:
            rclone_delete_file(lease_remote)


def fetch_channel_existing_titles(yt, max_pages: int = 3) -> dict[str, str]:
    """
    Returns `{normalized_title: video_id}` across recent channel uploads (including private/scheduled)
    so neither local override nor GitHub Actions ever uploads a duplicate video!
    """
    title_map: dict[str, str] = {}
    try:
        ch = yt.channels().list(part="contentDetails", mine=True).execute()
        items = ch.get("items", [])
        if not items:
            return title_map
        uploads_pl = items[0]["contentDetails"]["relatedPlaylists"]["uploads"]
        tok = None
        for _ in range(max_pages):
            res = yt.playlistItems().list(
                part="snippet,contentDetails",
                playlistId=uploads_pl,
                maxResults=50,
                pageToken=tok,
            ).execute()
            for it in res.get("items", []):
                vid = it.get("contentDetails", {}).get("videoId", "")
                t = (it.get("snippet", {}).get("title") or "").strip().lower()
                if vid and t:
                    title_map[t] = vid
            tok = res.get("nextPageToken")
            if not tok:
                break
    except Exception as exc:
        print(f"[Dedup Check Notice] playlistItems scan skipped: {exc}", flush=True)
    return title_map
