"""SQLite persistence layer for YEPP!."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator

from .config import DB_PATH


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def init_db(db_path: Path | None = None) -> Path:
    path = db_path or DB_PATH
    path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS characters (
                id TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS videos (
                id TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS audits (
                id TEXT PRIMARY KEY,
                channel_handle TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS autopilot_slots (
                id TEXT PRIMARY KEY,
                scheduled_date TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS chat_messages (
                id TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )
    return path


@contextmanager
def get_conn(db_path: Path | None = None) -> Iterator[sqlite3.Connection]:
    path = init_db(db_path)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def save_json_record(table: str, record_id: str, payload: dict[str, Any], created_at: str, extra_cols: dict[str, Any] | None = None, db_path: Path | None = None) -> None:
    raw = json.dumps(payload, ensure_ascii=False)
    with get_conn(db_path) as conn:
        if table == "audits" and extra_cols:
            conn.execute(
                "INSERT OR REPLACE INTO audits (id, channel_handle, payload_json, created_at) VALUES (?, ?, ?, ?)",
                (record_id, extra_cols["channel_handle"], raw, created_at),
            )
        elif table == "autopilot_slots" and extra_cols:
            conn.execute(
                "INSERT OR REPLACE INTO autopilot_slots (id, scheduled_date, payload_json, created_at) VALUES (?, ?, ?, ?)",
                (record_id, extra_cols["scheduled_date"], raw, created_at),
            )
        else:
            conn.execute(
                f"INSERT OR REPLACE INTO {table} (id, payload_json, created_at) VALUES (?, ?, ?)",
                (record_id, raw, created_at),
            )


def list_json_records(table: str, limit: int = 50, ascending: bool = False, db_path: Path | None = None) -> list[dict[str, Any]]:
    order = "ASC" if ascending else "DESC"
    with get_conn(db_path) as conn:
        rows = conn.execute(
            f"SELECT payload_json FROM {table} ORDER BY created_at {order} LIMIT ?",
            (limit,),
        ).fetchall()
    return [json.loads(r["payload_json"]) for r in rows]


def get_json_record(table: str, record_id: str, db_path: Path | None = None) -> dict[str, Any] | None:
    with get_conn(db_path) as conn:
        row = conn.execute(
            f"SELECT payload_json FROM {table} WHERE id = ?",
            (record_id,),
        ).fetchone()
    return json.loads(row["payload_json"]) if row else None


def delete_json_record(table: str, record_id: str, db_path: Path | None = None) -> bool:
    with get_conn(db_path) as conn:
        cur = conn.execute(f"DELETE FROM {table} WHERE id = ?", (record_id,))
    return cur.rowcount > 0
