import aiosqlite
from datetime import datetime

DB_PATH = "flashcards.db"

CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS users (
    username        TEXT PRIMARY KEY,
    password_hash   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cards (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     TEXT    NOT NULL,
    deck_name   TEXT    NOT NULL,
    word        TEXT    NOT NULL,
    connection  TEXT    NOT NULL,
    svg_code    TEXT    NOT NULL DEFAULT '',
    box_number  INTEGER NOT NULL DEFAULT 1,
    next_review TEXT    NOT NULL
);
"""

async def get_db() -> aiosqlite.Connection:
    db = await aiosqlite.connect(DB_PATH)
    db.row_factory = aiosqlite.Row
    return db

async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.executescript(CREATE_TABLE_SQL)
        await db.commit()

# ── Leitner box → interval mapping (days) ──────────────────────────────────
LEITNER_INTERVALS: dict[int, int] = {
    1: 1,
    2: 2,
    3: 4,
    4: 8,
    5: 16,
}
MAX_BOX = max(LEITNER_INTERVALS)

def next_review_timestamp(box: int) -> str:
    """Return ISO-8601 UTC timestamp for the next review based on box number."""
    from datetime import timedelta, timezone
    interval_days = LEITNER_INTERVALS.get(box, 16)
    due = datetime.now(timezone.utc) + timedelta(days=interval_days)
    return due.isoformat()

def now_utc_iso() -> str:
    from datetime import timezone
    return datetime.now(timezone.utc).isoformat()
