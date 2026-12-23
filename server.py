#!/usr/bin/env python3
"""
DSA Journey Pro — Zero-dependency Python Backend Server
Provides:
  - Secure static serving for the web app
  - SQLite persistence (users, sessions, progress, prefs, global settings)
  - Email/Password authentication with salted PBKDF2-SHA256 & HttpOnly sessions
  - Server-side authoritative XP, Streak, Badge & Leaderboard ranking engine
  - Protected Admin Console API (full user directory, details, CSV export, announcements)
"""

import csv
import datetime
import hashlib
import hmac
import io
import json
import math
import mimetypes
import os
import re
import secrets
import sqlite3
import threading
import time
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "dsa_roadmap.db")
CATALOG_PATH = os.path.join(BASE_DIR, "catalog_meta.json")
PORT = int(os.environ.get("PORT", "8000"))

ADMIN_NAME = "ANIKET KUMAR RAMAN"
ADMIN_EMAIL = "ANIKET7720KUMAR@gmail.com"
ADMIN_PASSWORD = os.environ.get("DSA_ADMIN_PASSWORD", "Aniket@7720")

SESSION_TTL = 30 * 86400  # 30 days
PBKDF2_ITERS = 120_000
STAGES = [1, 3, 7, 14, 30, 60]
DAY_MS = 86_400_000

PUBLIC_FILES = {
    "/": "DSA.html",
    "/index.html": "DSA.html",
    "/DSA.html": "DSA.html",
    "/styles.css": "styles.css",
    "/subject-theme.css": "subject-theme.css",
    "/app.js": "app.js",
    "/data.js": "data.js",
    "/cpp_templates.js": "cpp_templates.js",
    "/favicon.svg": "favicon.svg",
    "/DBMS.html": "DBMS.html",
    "/Aptitude.html": "Aptitude.html",
    "/Operating System.html": "Operating System.html",
    "/Computer Network.html": "Computer Network.html",
    "/OOPs.html": "OOPs.html",
    "/deep_learning.html": "deep_learning.html",
    "/pdf-notes-viewer.js": "pdf-notes-viewer.js",
    "/dbms_pdf_notes.js": "dbms_pdf_notes.js",
    "/os_pdf_notes.js": "os_pdf_notes.js",
    "/DBMS_Full_Notes.pdf": "DBMS_Full_Notes.pdf",
    "/os-notes-babbar_compress.pdf": "os-notes-babbar_compress.pdf",
}

NOTES_ASSET_RE = re.compile(r"^/notes_assets/(dbms|os)/p-\d{2}\.jpg$")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
DB_LOCK = threading.RLock()

# Load authoritative problem catalog
with open(CATALOG_PATH, "r", encoding="utf-8") as _cf:
    _META = json.load(_cf)
CATALOG = _META["catalog"]
ALIASES = _META["aliases"]
TOPIC_LIST = _META["topics"]
TOTAL_PROBLEMS = _META["total"]
TOPIC_TOTALS = {}
for _pid, _info in CATALOG.items():
    TOPIC_TOTALS[_info["topic"]] = TOPIC_TOTALS.get(_info["topic"], 0) + 1

MISTAKE_LABELS = [
    "Edge case missed",
    "Off-by-one / index",
    "Wrong pattern chosen",
    "Time limit / brute force",
    "Space complexity",
    "Implementation bug",
    "Misread problem",
    "Forgot base case",
]


def get_conn():
    conn = sqlite3.connect(DB_PATH, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def hash_password(password: str, salt_hex: str | None = None):
    if salt_hex is None:
        salt = secrets.token_bytes(16)
        salt_hex = salt.hex()
    else:
        salt = bytes.fromhex(salt_hex)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERS)
    return dk.hex(), salt_hex


def verify_password(password: str, stored_hash: str, salt_hex: str) -> bool:
    dk_hex, _ = hash_password(password, salt_hex)
    return hmac.compare_digest(dk_hex, stored_hash)


def sanitize_progress(raw):
    if not isinstance(raw, dict):
        return {}
    keep = ("s", "m", "r", "n", "t", "c", "l", "e", "f", "x")
    out = {}
    for k, v in raw.items():
        pid = ALIASES.get(k, k)
        if pid not in CATALOG:
            continue
        if v is True:
            now_ms = int(time.time() * 1000)
            out[pid] = {"s": now_ms, "r": 0, "n": now_ms + DAY_MS}
            continue
        if not isinstance(v, dict):
            continue
        clean = {}
        for field in keep:
            if field not in v:
                continue
            val = v[field]
            if field in ("s", "n", "l"):
                if isinstance(val, (int, float)) and val > 0:
                    clean[field] = int(val)
            elif field in ("r", "m", "e", "f"):
                if isinstance(val, (int, float)) and val > 0:
                    clean[field] = int(val)
            elif field == "c":
                if isinstance(val, (int, float)) and 0 <= val <= 5:
                    clean[field] = int(val)
            elif field == "t":
                if isinstance(val, str) and val.strip():
                    clean[field] = val[:4000]
            elif field == "x":
                if isinstance(val, list):
                    arr = [str(item)[:500] for item in val[:7]]
                    if any(arr):
                        clean[field] = arr
        if clean:
            out[pid] = clean
    return out


def sanitize_prefs(raw, existing=None):
    base = {
        "sort": "diff",
        "weeks": 12,
        "theme": "dark",
        "quiz": {"right": 0, "total": 0},
        "oa": {"results": {}},
    }
    if isinstance(existing, dict):
        base.update(existing)
    if not isinstance(raw, dict):
        return base
    if raw.get("sort") in ("diff", "orig"):
        base["sort"] = raw["sort"]
    if isinstance(raw.get("weeks"), (int, float)):
        base["weeks"] = max(1, min(104, int(raw["weeks"])))
    if raw.get("theme") in ("light", "dark", "system"):
        base["theme"] = raw["theme"]
    if isinstance(raw.get("quiz"), dict):
        qr = int(max(0, raw["quiz"].get("right", 0)))
        qt = int(max(qr, raw["quiz"].get("total", 0)))
        base["quiz"] = {"right": min(qr, 50000), "total": min(qt, 50000)}
    if isinstance(raw.get("oa"), dict) and isinstance(raw["oa"].get("results"), dict):
        res_clean = {}
        for tid, r in raw["oa"]["results"].items():
            if not isinstance(r, dict):
                continue
            n = int(max(1, min(500, r.get("n", 50))))
            best = int(max(0, min(n, r.get("best", 0))))
            last = int(max(0, min(n, r.get("last", 0))))
            attempts = int(max(1, min(1000, r.get("attempts", 1))))
            at = int(r.get("at", int(time.time() * 1000)))
            res_clean[str(tid)[:12]] = {
                "best": best,
                "last": last,
                "n": n,
                "attempts": attempts,
                "at": at,
            }
        base["oa"] = {"results": res_clean}
    # Custom Lists (100% Free personalized DSA lists)
    if isinstance(raw.get("lists"), list):
        clean_lists = []
        for item in raw["lists"][:40]:
            if not isinstance(item, dict):
                continue
            lid = str(item.get("id", ""))[:40]
            lname = str(item.get("name", "")).strip()[:80]
            ldesc = str(item.get("desc", "")).strip()[:200]
            lids = [str(pid) for pid in (item.get("ids") or []) if str(pid) in CATALOG][:300]
            if lid and lname:
                clean_lists.append({"id": lid, "name": lname, "desc": ldesc, "ids": lids})
        base["lists"] = clean_lists
    # Planly Roadmap Generator config & checked tasks
    if isinstance(raw.get("planly"), dict):
        pl = raw["planly"]
        clean_done = [str(k)[:40] for k in (pl.get("done") or [])[:400]]
        subjects = [str(s)[:30] for s in (pl.get("subjects") or ["DSA", "DBMS", "OS", "CN", "OOPs", "Aptitude"])[:10]]
        base["planly"] = {
            "weeks": max(2, min(52, int(pl.get("weeks", 8) or 8))),
            "hoursPerWeek": max(2, min(60, int(pl.get("hoursPerWeek", 14) or 14))),
            "level": pl.get("level") if pl.get("level") in ("beginner", "intermediate", "advanced") else "intermediate",
            "subjects": subjects,
            "done": clean_done,
        }
    # C++ code drafts saved per problem
    if isinstance(raw.get("codeDrafts"), dict):
        drafts = {}
        for pid, code in list(raw["codeDrafts"].items())[:250]:
            if pid in CATALOG and isinstance(code, str) and code.strip():
                drafts[pid] = code[:12000]
        base["codeDrafts"] = drafts
    return base


def merge_progress(server_p: dict, local_p: dict) -> dict:
    merged = dict(server_p)
    for pid, lv in local_p.items():
        if pid not in merged:
            merged[pid] = lv
            continue
        sv = merged[pid]
        out = dict(sv)
        # Keep solved state if either is solved (earliest solve date preserved)
        if lv.get("s") and not sv.get("s"):
            out["s"] = lv["s"]
            out["r"] = lv.get("r", 0)
            out["n"] = lv.get("n", lv["s"] + DAY_MS)
        elif lv.get("s") and sv.get("s"):
            out["s"] = min(sv["s"], lv["s"])
            if lv.get("l", 0) > sv.get("l", 0):
                out["l"] = lv["l"]
                out["r"] = max(sv.get("r", 0), lv.get("r", 0))
                if "n" in lv:
                    out["n"] = lv["n"]
        if lv.get("m"):
            out["m"] = 1
        if lv.get("t") and not sv.get("t"):
            out["t"] = lv["t"]
        if "c" in lv and "c" not in sv:
            out["c"] = lv["c"]
        if lv.get("e"):
            out["e"] = sv.get("e", 0) | lv["e"]
        if lv.get("f") and not sv.get("f"):
            out["f"] = lv["f"]
        if lv.get("x") and not sv.get("x"):
            out["x"] = lv["x"]
        merged[pid] = out
    return merged


def merge_prefs(server_prefs: dict, local_prefs: dict) -> dict:
    merged = dict(server_prefs)
    sq = server_prefs.get("quiz", {"right": 0, "total": 0})
    lq = local_prefs.get("quiz", {"right": 0, "total": 0})
    if lq.get("total", 0) > sq.get("total", 0):
        merged["quiz"] = lq
    soa = (server_prefs.get("oa") or {}).get("results") or {}
    loa = (local_prefs.get("oa") or {}).get("results") or {}
    res = dict(soa)
    for k, lv in loa.items():
        if k not in res or lv.get("best", 0) > res[k].get("best", 0):
            res[k] = lv
    merged["oa"] = {"results": res}
    return merged


def _day_str(ts_ms: int) -> str:
    return datetime.datetime.fromtimestamp(ts_ms / 1000.0).strftime("%Y-%m-%d")


def compute_streaks(day_set: set[str]):
    if not day_set:
        return 0, 0
    dates = sorted(datetime.date.fromisoformat(d) for d in day_set)
    # Longest streak
    longest = 1
    run = 1
    for i in range(1, len(dates)):
        if (dates[i] - dates[i - 1]).days == 1:
            run += 1
            if run > longest:
                longest = run
        else:
            run = 1
    # Current streak (active today or yesterday)
    today = datetime.date.today()
    last = dates[-1]
    if (today - last).days > 1:
        current = 0
    else:
        current = 1
        cur_d = last
        date_set = set(dates)
        while (cur_d - datetime.timedelta(days=1)) in date_set:
            cur_d -= datetime.timedelta(days=1)
            current += 1
    return current, longest


def compute_badges(stats: dict) -> list[dict]:
    badges = []
    s = stats["solved_count"]
    h = stats["hard_count"]
    st = stats["current_streak"]
    ls = stats["longest_streak"]
    m = stats["mastered_count"]
    qr = stats["quiz_right"]
    oa_best = stats["oa_best_pct"]
    if s >= 1:
        badges.append({"id": "first_blood", "icon": "🚀", "name": "First Solve", "desc": "Solved your first DSA problem"})
    if s >= 10:
        badges.append({"id": "starter_10", "icon": "⚡", "name": "Warming Up", "desc": "Solved 10 problems"})
    if s >= 50:
        badges.append({"id": "half_century", "icon": "🎯", "name": "Half Century", "desc": "Solved 50 problems"})
    if s >= 100:
        badges.append({"id": "century", "icon": "💯", "name": "Century Club", "desc": "Solved 100 problems"})
    if s >= 250:
        badges.append({"id": "veteran", "icon": "🛡️", "name": "DSA Veteran", "desc": "Solved 250 problems"})
    if s >= 500:
        badges.append({"id": "legend", "icon": "👑", "name": "Roadmap Legend", "desc": "Solved 500+ problems"})
    if h >= 5:
        badges.append({"id": "hard_5", "icon": "🔥", "name": "Hard Climber", "desc": "Solved 5 Hard problems"})
    if h >= 25:
        badges.append({"id": "hard_25", "icon": "💎", "name": "Hard Slayer", "desc": "Solved 25 Hard problems"})
    if max(st, ls) >= 3:
        badges.append({"id": "streak_3", "icon": "✨", "name": "3-Day Streak", "desc": "Consistent 3 days in a row"})
    if max(st, ls) >= 7:
        badges.append({"id": "streak_7", "icon": "🔥", "name": "Week Warrior", "desc": "7-day coding streak"})
    if max(st, ls) >= 30:
        badges.append({"id": "streak_30", "icon": "🏆", "name": "Unstoppable", "desc": "30-day coding streak"})
    if m >= 5:
        badges.append({"id": "master_5", "icon": "🧠", "name": "Spaced Master", "desc": "Mastered 5+ problems"})
    if qr >= 10:
        badges.append({"id": "quiz_10", "icon": "🎓", "name": "Pattern Spotter", "desc": "10+ correct quiz answers"})
    if oa_best >= 70:
        badges.append({"id": "oa_70", "icon": "🖥️", "name": "OA Ready", "desc": "Scored 70%+ in an OA test"})
    return badges


def compute_user_stats(progress: dict, prefs: dict) -> dict:
    now_ms = int(time.time() * 1000)
    solved_count = easy_count = medium_count = hard_count = 0
    mastered_count = due_count = marked_count = notes_count = 0
    topic_solved = {}
    activity_days = {}
    mistake_counts = [0] * len(MISTAKE_LABELS)
    conf_sum = conf_n = 0

    for pid, x in progress.items():
        info = CATALOG.get(pid)
        if not info or not isinstance(x, dict):
            continue
        if x.get("m"):
            marked_count += 1
        if x.get("t"):
            notes_count += 1
        if "c" in x and isinstance(x["c"], int):
            conf_sum += x["c"]
            conf_n += 1
        if x.get("e"):
            eb = int(x["e"])
            for k in range(len(MISTAKE_LABELS)):
                if eb & (1 << k):
                    mistake_counts[k] += 1
        if x.get("s"):
            solved_count += 1
            d = info["diff"]
            if d == "Easy":
                easy_count += 1
            elif d == "Medium":
                medium_count += 1
            elif d == "Hard":
                hard_count += 1
            tname = info["topic"]
            topic_solved[tname] = topic_solved.get(tname, 0) + 1
            ds = _day_str(x["s"])
            activity_days[ds] = activity_days.get(ds, 0) + 1
            if (x.get("r") or 0) >= len(STAGES):
                mastered_count += 1
            elif x.get("n") and x["n"] <= now_ms:
                due_count += 1
        if x.get("l"):
            ds = _day_str(x["l"])
            activity_days[ds] = activity_days.get(ds, 0) + 1

    current_streak, longest_streak = compute_streaks(set(activity_days.keys()))

    quiz = prefs.get("quiz") or {}
    quiz_right = int(quiz.get("right", 0))
    quiz_total = int(quiz.get("total", 0))

    oa_results = (prefs.get("oa") or {}).get("results") or {}
    oa_best_pct = 0
    oa_attempts = 0
    oa_xp = 0
    for r in oa_results.values():
        if not isinstance(r, dict):
            continue
        n = max(1, int(r.get("n", 50)))
        best = int(r.get("best", 0))
        pct = round(best / n * 100)
        oa_best_pct = max(oa_best_pct, pct)
        oa_attempts += int(r.get("attempts", 0))
        oa_xp += pct

    xp = (
        easy_count * 10
        + medium_count * 25
        + hard_count * 50
        + mastered_count * 15
        + min(quiz_right * 2, 2000)
        + oa_xp
        + min(current_streak, 100) * 5
    )
    level = 1 + int(math.sqrt(xp / 60))
    next_level_xp = (level ** 2) * 60
    prev_level_xp = ((level - 1) ** 2) * 60

    stats = {
        "total_problems": TOTAL_PROBLEMS,
        "solved_count": solved_count,
        "easy_count": easy_count,
        "medium_count": medium_count,
        "hard_count": hard_count,
        "mastered_count": mastered_count,
        "due_count": due_count,
        "marked_count": marked_count,
        "notes_count": notes_count,
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "quiz_right": quiz_right,
        "quiz_total": quiz_total,
        "oa_best_pct": oa_best_pct,
        "oa_attempts": oa_attempts,
        "avg_confidence": round(conf_sum / conf_n, 2) if conf_n else None,
        "xp": xp,
        "level": level,
        "prev_level_xp": prev_level_xp,
        "next_level_xp": next_level_xp,
        "topic_solved": topic_solved,
        "activity_days": activity_days,
        "mistake_counts": mistake_counts,
    }
    stats["badges"] = compute_badges(stats)
    return stats


def init_db():
    with DB_LOCK:
        conn = get_conn()
        try:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                    password_hash TEXT NOT NULL,
                    password_salt TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'user',
                    college TEXT NOT NULL DEFAULT '',
                    target_company TEXT NOT NULL DEFAULT '',
                    bio TEXT NOT NULL DEFAULT '',
                    daily_goal INTEGER NOT NULL DEFAULT 3,
                    is_demo INTEGER NOT NULL DEFAULT 0,
                    progress_json TEXT NOT NULL DEFAULT '{}',
                    prefs_json TEXT NOT NULL DEFAULT '{}',
                    created_at INTEGER NOT NULL,
                    last_active_at INTEGER NOT NULL,
                    xp INTEGER NOT NULL DEFAULT 0,
                    solved_count INTEGER NOT NULL DEFAULT 0,
                    easy_count INTEGER NOT NULL DEFAULT 0,
                    medium_count INTEGER NOT NULL DEFAULT 0,
                    hard_count INTEGER NOT NULL DEFAULT 0,
                    mastered_count INTEGER NOT NULL DEFAULT 0,
                    due_count INTEGER NOT NULL DEFAULT 0,
                    marked_count INTEGER NOT NULL DEFAULT 0,
                    current_streak INTEGER NOT NULL DEFAULT 0,
                    longest_streak INTEGER NOT NULL DEFAULT 0,
                    quiz_right INTEGER NOT NULL DEFAULT 0,
                    quiz_total INTEGER NOT NULL DEFAULT 0,
                    oa_best_pct INTEGER NOT NULL DEFAULT 0,
                    oa_attempts INTEGER NOT NULL DEFAULT 0
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token TEXT PRIMARY KEY,
                    user_id INTEGER NOT NULL,
                    created_at INTEGER NOT NULL,
                    expires_at INTEGER NOT NULL,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                );
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );
                """
            )
            now_ms = int(time.time() * 1000)
            # Seed default settings
            conn.execute(
                "INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)",
                ("announcement", "Welcome to the DSA 619 Journey! Stay consistent, solve Tier 1 patterns first, and climb the leaderboard."),
            )
            conn.execute(
                "INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)",
                ("announcement_updated_at", str(now_ms)),
            )
            conn.execute(
                "INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)",
                ("show_admin_on_leaderboard", "1"),
            )
            # Seed or verify Admin account
            row = conn.execute(
                "SELECT id FROM users WHERE LOWER(email) = LOWER(?)", (ADMIN_EMAIL,)
            ).fetchone()
            pw_hash, pw_salt = hash_password(ADMIN_PASSWORD)
            if not row:
                conn.execute(
                    """
                    INSERT INTO users (
                        name, email, password_hash, password_salt, role,
                        college, target_company, bio, daily_goal,
                        created_at, last_active_at
                    ) VALUES (?, ?, ?, ?, 'admin', ?, ?, ?, 4, ?, ?)
                    """,
                    (
                        ADMIN_NAME,
                        ADMIN_EMAIL,
                        pw_hash,
                        pw_salt,
                        "Creator & Admin",
                        "FAANG",
                        "Platform Creator & Mentor — DSA 619 Interview Roadmap.",
                        now_ms,
                        now_ms,
                    ),
                )
            else:
                conn.execute(
                    "UPDATE users SET role = 'admin' WHERE id = ?",
                    (row["id"],),
                )
            # Clean expired sessions
            conn.execute("DELETE FROM sessions WHERE expires_at < ?", (int(time.time()),))
            conn.commit()
        finally:
            conn.close()


def get_setting(conn, key: str, default: str = "") -> str:
    row = conn.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
    return row["value"] if row else default


def update_user_stats_cols(conn, user_id: int, progress: dict, prefs: dict, touch_active: bool = True):
    stats = compute_user_stats(progress, prefs)
    now_ms = int(time.time() * 1000)
    if touch_active:
        conn.execute(
            """
            UPDATE users SET
                progress_json = ?, prefs_json = ?, last_active_at = ?,
                xp = ?, solved_count = ?, easy_count = ?, medium_count = ?, hard_count = ?,
                mastered_count = ?, due_count = ?, marked_count = ?,
                current_streak = ?, longest_streak = ?,
                quiz_right = ?, quiz_total = ?, oa_best_pct = ?, oa_attempts = ?
            WHERE id = ?
            """,
            (
                json.dumps(progress),
                json.dumps(prefs),
                now_ms,
                stats["xp"],
                stats["solved_count"],
                stats["easy_count"],
                stats["medium_count"],
                stats["hard_count"],
                stats["mastered_count"],
                stats["due_count"],
                stats["marked_count"],
                stats["current_streak"],
                stats["longest_streak"],
                stats["quiz_right"],
                stats["quiz_total"],
                stats["oa_best_pct"],
                stats["oa_attempts"],
                user_id,
            ),
        )
    else:
        conn.execute(
            """
            UPDATE users SET
                xp = ?, solved_count = ?, easy_count = ?, medium_count = ?, hard_count = ?,
                mastered_count = ?, due_count = ?, marked_count = ?,
                current_streak = ?, longest_streak = ?,
                quiz_right = ?, quiz_total = ?, oa_best_pct = ?, oa_attempts = ?
            WHERE id = ?
            """,
            (
                stats["xp"],
                stats["solved_count"],
                stats["easy_count"],
                stats["medium_count"],
                stats["hard_count"],
                stats["mastered_count"],
                stats["due_count"],
                stats["marked_count"],
                stats["current_streak"],
                stats["longest_streak"],
                stats["quiz_right"],
                stats["quiz_total"],
                stats["oa_best_pct"],
                stats["oa_attempts"],
                user_id,
            ),
        )
    return stats


def compute_rank_map(conn, include_admin: bool = True) -> dict:
    if include_admin:
        rows = conn.execute(
            "SELECT id FROM users ORDER BY xp DESC, solved_count DESC, hard_count DESC, current_streak DESC, created_at ASC"
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT id FROM users WHERE role != 'admin' ORDER BY xp DESC, solved_count DESC, hard_count DESC, current_streak DESC, created_at ASC"
        ).fetchall()
    return {r["id"]: idx + 1 for idx, r in enumerate(rows)}


def user_summary_public(row, rank, me_id=None):
    prog = json.loads(row["progress_json"] or "{}")
    prefs = json.loads(row["prefs_json"] or "{}")
    stats = compute_user_stats(prog, prefs)
    return {
        "id": row["id"],
        "rank": rank,
        "name": row["name"],
        "role": row["role"],
        "is_demo": bool(row["is_demo"]),
        "college": row["college"],
        "target_company": row["target_company"],
        "bio": row["bio"],
        "xp": stats["xp"],
        "level": stats["level"],
        "solved_count": stats["solved_count"],
        "easy_count": stats["easy_count"],
        "medium_count": stats["medium_count"],
        "hard_count": stats["hard_count"],
        "mastered_count": stats["mastered_count"],
        "current_streak": stats["current_streak"],
        "longest_streak": stats["longest_streak"],
        "quiz_right": stats["quiz_right"],
        "quiz_total": stats["quiz_total"],
        "oa_best_pct": stats["oa_best_pct"],
        "badges": stats["badges"],
        "last_active_at": row["last_active_at"],
        "is_me": row["id"] == me_id,
    }


def user_payload_me(conn, row):
    prog = json.loads(row["progress_json"] or "{}")
    prefs = json.loads(row["prefs_json"] or "{}")
    stats = compute_user_stats(prog, prefs)
    show_admin = get_setting(conn, "show_admin_on_leaderboard", "1") == "1"
    ranks = compute_rank_map(conn, include_admin=show_admin)
    total_ranked = len(ranks)
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "role": row["role"],
        "college": row["college"],
        "target_company": row["target_company"],
        "bio": row["bio"],
        "daily_goal": row["daily_goal"],
        "created_at": row["created_at"],
        "last_active_at": row["last_active_at"],
        "rank": ranks.get(row["id"]),
        "total_ranked": total_ranked,
        "stats": stats,
        "progress": prog,
        "prefs": prefs,
    }


def safe_csv_cell(val):
    s = str(val if val is not None else "")
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + s
    return s


def seed_demo_users(conn):
    demo_specs = [
        ("Aarav Sharma", "aarav.demo@dsa619.local", "IIT Delhi", "Google", 142, 16, 12),
        ("Priya Verma", "priya.demo@dsa619.local", "NIT Trichy", "Amazon", 118, 12, 9),
        ("Rohan Patel", "rohan.demo@dsa619.local", "BITS Pilani", "Microsoft", 96, 8, 6),
        ("Sneha Iyer", "sneha.demo@dsa619.local", "VIT Vellore", "Meta", 84, 7, 5),
        ("Kabir Singh", "kabir.demo@dsa619.local", "DTU Delhi", "Uber", 67, 5, 4),
        ("Ananya Gupta", "ananya.demo@dsa619.local", "IIIT Hyderabad", "Atlassian", 54, 4, 7),
        ("Vikram Nair", "vikram.demo@dsa619.local", "SRM University", "Flipkart", 39, 2, 3),
        ("Meera Joshi", "meera.demo@dsa619.local", "NSUT Delhi", "Stripe", 26, 1, 2),
    ]
    all_ids = list(CATALOG.keys())
    easy_ids = [i for i in all_ids if CATALOG[i]["diff"] == "Easy"]
    med_ids = [i for i in all_ids if CATALOG[i]["diff"] == "Medium"]
    hard_ids = [i for i in all_ids if CATALOG[i]["diff"] == "Hard"]
    now_ms = int(time.time() * 1000)
    added = 0
    for idx, (name, email, college, target, total_s, hard_s, streak_d) in enumerate(demo_specs):
        exists = conn.execute("SELECT id FROM users WHERE LOWER(email) = LOWER(?)", (email,)).fetchone()
        if exists:
            continue
        prog = {}
        hard_pick = hard_ids[:hard_s]
        rem = max(0, total_s - len(hard_pick))
        med_count = int(rem * 0.55)
        easy_count = rem - med_count
        picked = easy_ids[:easy_count] + med_ids[:med_count] + hard_pick
        for j, pid in enumerate(picked):
            day_offset = j % max(1, streak_d)
            ts = now_ms - day_offset * DAY_MS - (j * 3600 * 1000) % 20_000_000
            r_stage = 6 if (j % 11 == 0) else (j % 4)
            prog[pid] = {
                "s": ts,
                "r": r_stage,
                "n": 0 if r_stage >= 6 else ts + STAGES[min(r_stage, 5)] * DAY_MS,
                "c": min(5, 2 + (j % 4)),
            }
        oa_score = max(22, 46 - idx * 3)
        prefs = {
            "sort": "diff",
            "weeks": 12,
            "theme": "dark",
            "quiz": {"right": max(8, 36 - idx * 3), "total": max(12, 42 - idx * 3)},
            "oa": {"results": {"1": {"best": oa_score, "last": oa_score, "n": 50, "attempts": 1 + (idx % 3), "at": now_ms - idx * DAY_MS}}},
        }
        pw_hash, pw_salt = hash_password(secrets.token_urlsafe(16))
        cur = conn.execute(
            """
            INSERT INTO users (
                name, email, password_hash, password_salt, role,
                college, target_company, bio, daily_goal, is_demo,
                progress_json, prefs_json, created_at, last_active_at
            ) VALUES (?, ?, ?, ?, 'user', ?, ?, ?, 3, 1, '{}', '{}', ?, ?)
            """,
            (
                name,
                email,
                pw_hash,
                pw_salt,
                college,
                target,
                f"Sample demo student targeting {target} (demo data).",
                now_ms - (30 - idx) * DAY_MS,
                now_ms - (idx % 3) * DAY_MS,
            ),
        )
        update_user_stats_cols(conn, cur.lastrowid, prog, prefs, touch_active=False)
        added += 1
    conn.commit()
    return added


class DSAHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Keep console output crisp
        pass

    def _send_json(self, code: int, data: dict, extra_headers: list | None = None):
        body = json.dumps(data).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return None
        if length < 0 or length > 5 * 1024 * 1024:
            return None
        raw = self.rfile.read(length) if length else b"{}"
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return None

    def _get_token(self) -> str | None:
        auth = self.headers.get("Authorization", "")
        if auth.lower().startswith("bearer "):
            tok = auth[7:].strip()
            if tok:
                return tok
        raw_cookie = self.headers.get("Cookie", "")
        if raw_cookie:
            c = cookies.SimpleCookie()
            try:
                c.load(raw_cookie)
                if "dsa_session" in c:
                    return c["dsa_session"].value
            except Exception:
                pass
        return None

    def _cookie_header(self, token: str, max_age: int = SESSION_TTL):
        return (
            "Set-Cookie",
            f"dsa_session={token}; Path=/; Max-Age={max_age}; HttpOnly; SameSite=Lax",
        )

    def _get_session_user(self, conn):
        tok = self._get_token()
        if not tok:
            return None
        now_s = int(time.time())
        row = conn.execute(
            """
            SELECT u.* FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ? AND s.expires_at > ?
            """,
            (tok, now_s),
        ).fetchone()
        return row

    def _create_session(self, conn, user_id: int) -> str:
        tok = secrets.token_urlsafe(32)
        now_s = int(time.time())
        conn.execute(
            "INSERT INTO sessions(token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
            (tok, user_id, now_s, now_s + SESSION_TTL),
        )
        return tok

    def _serve_static(self, path: str):
        if NOTES_ASSET_RE.match(path):
            filename = path.lstrip("/")
        else:
            filename = PUBLIC_FILES.get(path)
        if not filename:
            self._send_json(404, {"error": "Not found"})
            return
        full_path = os.path.realpath(os.path.join(BASE_DIR, filename))
        if not full_path.startswith(os.path.realpath(BASE_DIR) + os.sep) or not os.path.isfile(full_path):
            self._send_json(404, {"error": "File not found"})
            return
        ctype, _ = mimetypes.guess_type(full_path)
        if filename.endswith(".js"):
            ctype = "application/javascript; charset=utf-8"
        elif filename.endswith(".css"):
            ctype = "text/css; charset=utf-8"
        elif filename.endswith(".html"):
            ctype = "text/html; charset=utf-8"
        elif filename.endswith(".svg"):
            ctype = "image/svg+xml"
        elif filename.endswith(".pdf"):
            ctype = "application/pdf"
        elif filename.endswith(".jpg") or filename.endswith(".jpeg"):
            ctype = "image/jpeg"
        else:
            ctype = ctype or "application/octet-stream"
        with open(full_path, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        if filename.endswith(".jpg") or filename.endswith(".pdf"):
            self.send_header("Cache-Control", "public, max-age=86400")
            self.send_header("Accept-Ranges", "none")
        elif filename in ("data.js", "cpp_templates.js", "dbms_pdf_notes.js", "os_pdf_notes.js"):
            self.send_header("Cache-Control", "public, max-age=3600")
        else:
            self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        qs = parse_qs(parsed.query)

        if not path.startswith("/api/"):
            self._serve_static(path)
            return

        if path == "/api/health":
            self._send_json(200, {"ok": True, "mode": "server", "total_problems": TOTAL_PROBLEMS})
            return

        with DB_LOCK:
            conn = get_conn()
            try:
                if path == "/api/announcement":
                    self._send_json(
                        200,
                        {
                            "announcement": get_setting(conn, "announcement", ""),
                            "updated_at": int(get_setting(conn, "announcement_updated_at", "0") or 0),
                            "show_admin_on_leaderboard": get_setting(conn, "show_admin_on_leaderboard", "1") == "1",
                        },
                    )
                    return

                if path == "/api/auth/me":
                    user = self._get_session_user(conn)
                    if not user:
                        self._send_json(200, {"user": None})
                        return
                    self._send_json(200, {"user": user_payload_me(conn, user)})
                    return

                if path == "/api/leaderboard":
                    me = self._get_session_user(conn)
                    me_id = me["id"] if me else None
                    sort_by = (qs.get("sort", ["xp"])[0] or "xp").lower()
                    q = (qs.get("q", [""])[0] or "").strip().lower()
                    show_admin = get_setting(conn, "show_admin_on_leaderboard", "1") == "1"

                    rank_map = compute_rank_map(conn, include_admin=show_admin)
                    where = "" if show_admin else "WHERE role != 'admin'"
                    order_sql = {
                        "xp": "xp DESC, solved_count DESC, hard_count DESC, current_streak DESC, created_at ASC",
                        "solved": "solved_count DESC, xp DESC, hard_count DESC, created_at ASC",
                        "hard": "hard_count DESC, xp DESC, solved_count DESC, created_at ASC",
                        "streak": "current_streak DESC, longest_streak DESC, xp DESC, created_at ASC",
                        "oa": "oa_best_pct DESC, xp DESC, solved_count DESC, created_at ASC",
                    }.get(sort_by, "xp DESC, solved_count DESC, hard_count DESC, current_streak DESC, created_at ASC")

                    rows = conn.execute(f"SELECT * FROM users {where} ORDER BY {order_sql}").fetchall()
                    entries = []
                    for r in rows:
                        if q:
                            hay = f"{r['name']} {r['college']} {r['target_company']}".lower()
                            if q not in hay:
                                continue
                        entries.append(user_summary_public(r, rank_map.get(r["id"], 0), me_id))
                    self._send_json(
                        200,
                        {
                            "total_users": len(rank_map),
                            "total_problems": TOTAL_PROBLEMS,
                            "my_rank": rank_map.get(me_id) if me_id else None,
                            "show_admin_on_leaderboard": show_admin,
                            "entries": entries,
                        },
                    )
                    return

                m_pub = re.match(r"^/api/users/(\d+)/public$", path)
                if m_pub:
                    uid = int(m_pub.group(1))
                    row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
                    if not row:
                        self._send_json(404, {"error": "User not found"})
                        return
                    show_admin = get_setting(conn, "show_admin_on_leaderboard", "1") == "1"
                    rank_map = compute_rank_map(conn, include_admin=show_admin)
                    me = self._get_session_user(conn)
                    summary = user_summary_public(row, rank_map.get(row["id"]), me["id"] if me else None)
                    prog = json.loads(row["progress_json"] or "{}")
                    prefs = json.loads(row["prefs_json"] or "{}")
                    stats = compute_user_stats(prog, prefs)
                    topics = [
                        {"name": t, "solved": stats["topic_solved"].get(t, 0), "total": TOPIC_TOTALS.get(t, 0)}
                        for t in TOPIC_LIST
                    ]
                    summary["topics"] = topics
                    summary["activity_days"] = stats["activity_days"]
                    self._send_json(200, {"profile": summary})
                    return

                # Admin endpoints
                if path.startswith("/api/admin/"):
                    me = self._get_session_user(conn)
                    if not me:
                        self._send_json(401, {"error": "Admin sign-in required"})
                        return
                    if me["role"] != "admin":
                        self._send_json(403, {"error": "Forbidden — admin access only"})
                        return

                    show_admin = get_setting(conn, "show_admin_on_leaderboard", "1") == "1"
                    rank_map = compute_rank_map(conn, include_admin=True)
                    lb_rank_map = compute_rank_map(conn, include_admin=show_admin)

                    if path == "/api/admin/overview":
                        now_ms = int(time.time() * 1000)
                        rows = conn.execute("SELECT * FROM users").fetchall()
                        total_users = len(rows)
                        demo_users = sum(1 for r in rows if r["is_demo"])
                        real_users = total_users - demo_users
                        active_today = sum(1 for r in rows if (now_ms - r["last_active_at"]) <= DAY_MS)
                        active_7d = sum(1 for r in rows if (now_ms - r["last_active_at"]) <= 7 * DAY_MS)
                        total_solved = sum(r["solved_count"] for r in rows)
                        total_xp = sum(r["xp"] for r in rows)
                        avg_solved = round(total_solved / total_users, 1) if total_users else 0
                        oa_scores = [r["oa_best_pct"] for r in rows if r["oa_attempts"] > 0]
                        avg_oa = round(sum(oa_scores) / len(oa_scores), 1) if oa_scores else 0
                        self._send_json(
                            200,
                            {
                                "total_users": total_users,
                                "real_users": real_users,
                                "demo_users": demo_users,
                                "active_today": active_today,
                                "active_7d": active_7d,
                                "total_solved": total_solved,
                                "total_xp": total_xp,
                                "avg_solved": avg_solved,
                                "avg_completion_pct": round(avg_solved / TOTAL_PROBLEMS * 100, 1) if TOTAL_PROBLEMS else 0,
                                "avg_oa_pct": avg_oa,
                                "total_problems": TOTAL_PROBLEMS,
                                "announcement": get_setting(conn, "announcement", ""),
                                "announcement_updated_at": int(get_setting(conn, "announcement_updated_at", "0") or 0),
                                "show_admin_on_leaderboard": show_admin,
                            },
                        )
                        return

                    if path == "/api/admin/users":
                        q = (qs.get("q", [""])[0] or "").strip().lower()
                        sort_by = (qs.get("sort", ["rank"])[0] or "rank").lower()
                        order_sql = {
                            "rank": "xp DESC, solved_count DESC, hard_count DESC, current_streak DESC, created_at ASC",
                            "solved": "solved_count DESC, xp DESC",
                            "hard": "hard_count DESC, xp DESC",
                            "streak": "current_streak DESC, longest_streak DESC, xp DESC",
                            "active": "last_active_at DESC",
                            "newest": "created_at DESC",
                            "name": "name COLLATE NOCASE ASC",
                        }.get(sort_by, "xp DESC, solved_count DESC, hard_count DESC, current_streak DESC, created_at ASC")
                        rows = conn.execute(f"SELECT * FROM users ORDER BY {order_sql}").fetchall()
                        out = []
                        for r in rows:
                            if q:
                                hay = f"{r['name']} {r['email']} {r['college']} {r['target_company']}".lower()
                                if q not in hay:
                                    continue
                            prog = json.loads(r["progress_json"] or "{}")
                            notes_cnt = sum(1 for v in prog.values() if isinstance(v, dict) and v.get("t"))
                            prefs = json.loads(r["prefs_json"] or "{}")
                            stats = compute_user_stats(prog, prefs)
                            out.append(
                                {
                                    "id": r["id"],
                                    "rank": rank_map.get(r["id"]),
                                    "leaderboard_rank": lb_rank_map.get(r["id"]),
                                    "name": r["name"],
                                    "email": r["email"],
                                    "role": r["role"],
                                    "is_demo": bool(r["is_demo"]),
                                    "college": r["college"],
                                    "target_company": r["target_company"],
                                    "bio": r["bio"],
                                    "daily_goal": r["daily_goal"],
                                    "xp": stats["xp"],
                                    "level": stats["level"],
                                    "solved_count": stats["solved_count"],
                                    "easy_count": stats["easy_count"],
                                    "medium_count": stats["medium_count"],
                                    "hard_count": stats["hard_count"],
                                    "mastered_count": stats["mastered_count"],
                                    "due_count": stats["due_count"],
                                    "marked_count": stats["marked_count"],
                                    "notes_count": notes_cnt,
                                    "current_streak": stats["current_streak"],
                                    "longest_streak": stats["longest_streak"],
                                    "quiz_right": stats["quiz_right"],
                                    "quiz_total": stats["quiz_total"],
                                    "oa_best_pct": stats["oa_best_pct"],
                                    "oa_attempts": stats["oa_attempts"],
                                    "created_at": r["created_at"],
                                    "last_active_at": r["last_active_at"],
                                }
                            )
                        self._send_json(200, {"users": out, "total_problems": TOTAL_PROBLEMS})
                        return

                    m_adm_user = re.match(r"^/api/admin/users/(\d+)$", path)
                    if m_adm_user:
                        uid = int(m_adm_user.group(1))
                        r = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
                        if not r:
                            self._send_json(404, {"error": "User not found"})
                            return
                        prog = json.loads(r["progress_json"] or "{}")
                        prefs = json.loads(r["prefs_json"] or "{}")
                        stats = compute_user_stats(prog, prefs)
                        solved_list = []
                        notes_list = []
                        for pid, pv in prog.items():
                            info = CATALOG.get(pid)
                            if not info or not isinstance(pv, dict):
                                continue
                            if pv.get("s"):
                                solved_list.append(
                                    {
                                        "id": pid,
                                        "title": info["title"],
                                        "topic": info["topic"],
                                        "diff": info["diff"],
                                        "solved_at": pv.get("s"),
                                        "confidence": pv.get("c"),
                                        "reviews": pv.get("r", 0),
                                        "note": pv.get("t", ""),
                                    }
                                )
                            if pv.get("t"):
                                notes_list.append(
                                    {"id": pid, "title": info["title"], "topic": info["topic"], "note": pv["t"]}
                                )
                        solved_list.sort(key=lambda x: x["solved_at"] or 0, reverse=True)
                        topics = [
                            {"name": t, "solved": stats["topic_solved"].get(t, 0), "total": TOPIC_TOTALS.get(t, 0)}
                            for t in TOPIC_LIST
                        ]
                        self._send_json(
                            200,
                            {
                                "user": {
                                    "id": r["id"],
                                    "rank": rank_map.get(r["id"]),
                                    "name": r["name"],
                                    "email": r["email"],
                                    "role": r["role"],
                                    "is_demo": bool(r["is_demo"]),
                                    "college": r["college"],
                                    "target_company": r["target_company"],
                                    "bio": r["bio"],
                                    "daily_goal": r["daily_goal"],
                                    "created_at": r["created_at"],
                                    "last_active_at": r["last_active_at"],
                                    "stats": stats,
                                    "topics": topics,
                                    "recent_solved": solved_list[:80],
                                    "notes": notes_list[:50],
                                    "oa_results": (prefs.get("oa") or {}).get("results") or {},
                                }
                            },
                        )
                        return

                    if path == "/api/admin/export.csv":
                        rows = conn.execute(
                            "SELECT * FROM users ORDER BY xp DESC, solved_count DESC, hard_count DESC, created_at ASC"
                        ).fetchall()
                        buf = io.StringIO()
                        writer = csv.writer(buf)
                        writer.writerow(
                            [
                                "Rank",
                                "Name",
                                "Email",
                                "Role",
                                "Demo",
                                "College",
                                "Target Company",
                                "XP",
                                "Solved",
                                "Easy",
                                "Medium",
                                "Hard",
                                "Mastered",
                                "Due Review",
                                "Starred",
                                "Current Streak",
                                "Longest Streak",
                                "Quiz Right",
                                "Quiz Total",
                                "OA Best %",
                                "Joined",
                                "Last Active",
                            ]
                        )
                        for r in rows:
                            writer.writerow(
                                [
                                    rank_map.get(r["id"], ""),
                                    safe_csv_cell(r["name"]),
                                    safe_csv_cell(r["email"]),
                                    r["role"],
                                    "Yes" if r["is_demo"] else "No",
                                    safe_csv_cell(r["college"]),
                                    safe_csv_cell(r["target_company"]),
                                    r["xp"],
                                    r["solved_count"],
                                    r["easy_count"],
                                    r["medium_count"],
                                    r["hard_count"],
                                    r["mastered_count"],
                                    r["due_count"],
                                    r["marked_count"],
                                    r["current_streak"],
                                    r["longest_streak"],
                                    r["quiz_right"],
                                    r["quiz_total"],
                                    r["oa_best_pct"],
                                    _day_str(r["created_at"]),
                                    _day_str(r["last_active_at"]),
                                ]
                            )
                        body = buf.getvalue().encode("utf-8")
                        self.send_response(200)
                        self.send_header("Content-Type", "text/csv; charset=utf-8")
                        self.send_header("Content-Disposition", 'attachment; filename="dsa-619-users-report.csv"')
                        self.send_header("Content-Length", str(len(body)))
                        self.send_header("X-Content-Type-Options", "nosniff")
                        self.end_headers()
                        self.wfile.write(body)
                        return

                self._send_json(404, {"error": "API endpoint not found"})
            finally:
                conn.close()

    def do_POST(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        body = self._read_json()
        if body is None:
            self._send_json(400, {"error": "Invalid JSON body"})
            return

        with DB_LOCK:
            conn = get_conn()
            try:
                if path == "/api/auth/register":
                    name = str(body.get("name", "")).strip()[:80]
                    email = str(body.get("email", "")).strip()[:160]
                    password = str(body.get("password", ""))
                    college = str(body.get("college", "")).strip()[:100]
                    target = str(body.get("target_company", "")).strip()[:80]
                    if len(name) < 2:
                        self._send_json(400, {"error": "Please enter your full name (at least 2 characters)."})
                        return
                    if not EMAIL_RE.match(email):
                        self._send_json(400, {"error": "Please enter a valid email address."})
                        return
                    if len(password) < 6:
                        self._send_json(400, {"error": "Password must be at least 6 characters."})
                        return
                    existing = conn.execute(
                        "SELECT id FROM users WHERE LOWER(email) = LOWER(?)", (email,)
                    ).fetchone()
                    if existing:
                        self._send_json(409, {"error": "An account with this email already exists. Please sign in."})
                        return
                    pw_hash, pw_salt = hash_password(password)
                    now_ms = int(time.time() * 1000)
                    init_prog = sanitize_progress(body.get("progress") or {})
                    init_prefs = sanitize_prefs(body.get("prefs") or {})
                    cur = conn.execute(
                        """
                        INSERT INTO users (
                            name, email, password_hash, password_salt, role,
                            college, target_company, bio, daily_goal,
                            progress_json, prefs_json, created_at, last_active_at
                        ) VALUES (?, ?, ?, ?, 'user', ?, ?, '', 3, '{}', '{}', ?, ?)
                        """,
                        (name, email, pw_hash, pw_salt, college, target, now_ms, now_ms),
                    )
                    uid = cur.lastrowid
                    update_user_stats_cols(conn, uid, init_prog, init_prefs, touch_active=True)
                    tok = self._create_session(conn, uid)
                    conn.commit()
                    row = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
                    self._send_json(201, {"user": user_payload_me(conn, row), "token": tok}, [self._cookie_header(tok)])
                    return

                if path == "/api/auth/login":
                    email = str(body.get("email", "")).strip()
                    password = str(body.get("password", ""))
                    if not email or not password:
                        self._send_json(400, {"error": "Email and password are required."})
                        return
                    row = conn.execute(
                        "SELECT * FROM users WHERE LOWER(email) = LOWER(?)", (email,)
                    ).fetchone()
                    if not row or not verify_password(password, row["password_hash"], row["password_salt"]):
                        self._send_json(401, {"error": "Invalid email or password."})
                        return
                    # Optionally merge guest progress passed on sign-in
                    if body.get("merge_progress"):
                        srv_p = json.loads(row["progress_json"] or "{}")
                        srv_pr = json.loads(row["prefs_json"] or "{}")
                        loc_p = sanitize_progress(body.get("progress") or {})
                        loc_pr = sanitize_prefs(body.get("prefs") or {})
                        merged_p = merge_progress(srv_p, loc_p)
                        merged_pr = merge_prefs(srv_pr, loc_pr)
                        update_user_stats_cols(conn, row["id"], merged_p, merged_pr, touch_active=True)
                    else:
                        conn.execute(
                            "UPDATE users SET last_active_at = ? WHERE id = ?",
                            (int(time.time() * 1000), row["id"]),
                        )
                    tok = self._create_session(conn, row["id"])
                    conn.commit()
                    row = conn.execute("SELECT * FROM users WHERE id = ?", (row["id"],)).fetchone()
                    self._send_json(200, {"user": user_payload_me(conn, row), "token": tok}, [self._cookie_header(tok)])
                    return

                if path == "/api/auth/logout":
                    tok = self._get_token()
                    if tok:
                        conn.execute("DELETE FROM sessions WHERE token = ?", (tok,))
                        conn.commit()
                    self._send_json(200, {"ok": True}, [self._cookie_header("", max_age=0)])
                    return

                # Admin POST actions
                if path.startswith("/api/admin/"):
                    me = self._get_session_user(conn)
                    if not me:
                        self._send_json(401, {"error": "Admin sign-in required"})
                        return
                    if me["role"] != "admin":
                        self._send_json(403, {"error": "Forbidden — admin access only"})
                        return

                    if path == "/api/admin/demo/seed":
                        added = seed_demo_users(conn)
                        self._send_json(200, {"ok": True, "added": added})
                        return

                    m_reset = re.match(r"^/api/admin/users/(\d+)/reset-password$", path)
                    if m_reset:
                        uid = int(m_reset.group(1))
                        new_pw = str(body.get("new_password", ""))
                        if len(new_pw) < 6:
                            self._send_json(400, {"error": "Temporary password must be at least 6 characters."})
                            return
                        target = conn.execute("SELECT id FROM users WHERE id = ?", (uid,)).fetchone()
                        if not target:
                            self._send_json(404, {"error": "User not found"})
                            return
                        pw_hash, pw_salt = hash_password(new_pw)
                        conn.execute(
                            "UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?",
                            (pw_hash, pw_salt, uid),
                        )
                        conn.execute("DELETE FROM sessions WHERE user_id = ? AND user_id != ?", (uid, me["id"]))
                        conn.commit()
                        self._send_json(200, {"ok": True})
                        return

                self._send_json(404, {"error": "API endpoint not found"})
            finally:
                conn.close()

    def do_PUT(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        body = self._read_json()
        if body is None:
            self._send_json(400, {"error": "Invalid JSON body"})
            return

        with DB_LOCK:
            conn = get_conn()
            try:
                me = self._get_session_user(conn)
                if not me:
                    self._send_json(401, {"error": "Please sign in to save changes."})
                    return

                if path == "/api/progress":
                    merge = bool(body.get("merge", False))
                    srv_p = json.loads(me["progress_json"] or "{}")
                    srv_pr = json.loads(me["prefs_json"] or "{}")
                    inc_p = sanitize_progress(body.get("progress")) if "progress" in body else srv_p
                    inc_pr = sanitize_prefs(body.get("prefs"), srv_pr) if "prefs" in body else srv_pr
                    if merge:
                        final_p = merge_progress(srv_p, inc_p)
                        final_pr = merge_prefs(srv_pr, inc_pr)
                    else:
                        final_p = inc_p
                        final_pr = inc_pr
                    stats = update_user_stats_cols(conn, me["id"], final_p, final_pr, touch_active=True)
                    conn.commit()
                    show_admin = get_setting(conn, "show_admin_on_leaderboard", "1") == "1"
                    ranks = compute_rank_map(conn, include_admin=show_admin)
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "stats": stats,
                            "rank": ranks.get(me["id"]),
                            "total_ranked": len(ranks),
                            "saved_at": int(time.time() * 1000),
                            "progress": final_p if merge else None,
                            "prefs": final_pr if merge else None,
                        },
                    )
                    return

                if path == "/api/auth/profile":
                    name = str(body.get("name", me["name"])).strip()[:80]
                    college = str(body.get("college", me["college"])).strip()[:100]
                    target = str(body.get("target_company", me["target_company"])).strip()[:80]
                    bio = str(body.get("bio", me["bio"])).strip()[:300]
                    try:
                        daily_goal = max(1, min(30, int(body.get("daily_goal", me["daily_goal"]))))
                    except (ValueError, TypeError):
                        daily_goal = me["daily_goal"]
                    if len(name) < 2:
                        self._send_json(400, {"error": "Name must be at least 2 characters."})
                        return
                    conn.execute(
                        "UPDATE users SET name = ?, college = ?, target_company = ?, bio = ?, daily_goal = ? WHERE id = ?",
                        (name, college, target, bio, daily_goal, me["id"]),
                    )
                    if body.get("new_password"):
                        cur_pw = str(body.get("current_password", ""))
                        new_pw = str(body.get("new_password", ""))
                        if not verify_password(cur_pw, me["password_hash"], me["password_salt"]):
                            self._send_json(400, {"error": "Current password is incorrect."})
                            return
                        if len(new_pw) < 6:
                            self._send_json(400, {"error": "New password must be at least 6 characters."})
                            return
                        pw_hash, pw_salt = hash_password(new_pw)
                        conn.execute(
                            "UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?",
                            (pw_hash, pw_salt, me["id"]),
                        )
                    conn.commit()
                    row = conn.execute("SELECT * FROM users WHERE id = ?", (me["id"],)).fetchone()
                    self._send_json(200, {"user": user_payload_me(conn, row)})
                    return

                if path == "/api/admin/settings":
                    if me["role"] != "admin":
                        self._send_json(403, {"error": "Forbidden — admin access only"})
                        return
                    if "announcement" in body:
                        ann = str(body.get("announcement", "")).strip()[:500]
                        conn.execute("INSERT OR REPLACE INTO settings(key, value) VALUES (?, ?)", ("announcement", ann))
                        conn.execute(
                            "INSERT OR REPLACE INTO settings(key, value) VALUES (?, ?)",
                            ("announcement_updated_at", str(int(time.time() * 1000))),
                        )
                    if "show_admin_on_leaderboard" in body:
                        val = "1" if body.get("show_admin_on_leaderboard") else "0"
                        conn.execute(
                            "INSERT OR REPLACE INTO settings(key, value) VALUES (?, ?)",
                            ("show_admin_on_leaderboard", val),
                        )
                    conn.commit()
                    self._send_json(
                        200,
                        {
                            "ok": True,
                            "announcement": get_setting(conn, "announcement", ""),
                            "show_admin_on_leaderboard": get_setting(conn, "show_admin_on_leaderboard", "1") == "1",
                        },
                    )
                    return

                self._send_json(404, {"error": "API endpoint not found"})
            finally:
                conn.close()

    def do_DELETE(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        with DB_LOCK:
            conn = get_conn()
            try:
                me = self._get_session_user(conn)
                if not me:
                    self._send_json(401, {"error": "Admin sign-in required"})
                    return
                if me["role"] != "admin":
                    self._send_json(403, {"error": "Forbidden — admin access only"})
                    return

                if path == "/api/admin/demo":
                    cur = conn.execute("DELETE FROM users WHERE is_demo = 1")
                    conn.commit()
                    self._send_json(200, {"ok": True, "deleted": cur.rowcount})
                    return

                m_del = re.match(r"^/api/admin/users/(\d+)$", path)
                if m_del:
                    uid = int(m_del.group(1))
                    row = conn.execute("SELECT id, role FROM users WHERE id = ?", (uid,)).fetchone()
                    if not row:
                        self._send_json(404, {"error": "User not found"})
                        return
                    if row["role"] == "admin":
                        self._send_json(400, {"error": "Cannot delete an admin account."})
                        return
                    conn.execute("DELETE FROM users WHERE id = ?", (uid,))
                    conn.commit()
                    self._send_json(200, {"ok": True})
                    return

                self._send_json(404, {"error": "API endpoint not found"})
            finally:
                conn.close()


def main():
    init_db()
    server = ThreadingHTTPServer(("0.0.0.0", PORT), DSAHandler)
    print(f"DSA 619 Journey Pro running at http://localhost:{PORT}/")
    print(f"Total problems indexed: {TOTAL_PROBLEMS} across {len(TOPIC_LIST)} topics")
    print(f"SQLite DB: {DB_PATH}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
        server.server_close()


if __name__ == "__main__":
    main()
