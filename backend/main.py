"""
Flashcard Leitner-System Backend
---------------------------------
Endpoints:
  POST /evaluate         – evaluate word+connection, persist card, return result
  GET  /review           – return cards whose next_review is due
  POST /update_progress  – advance or reset a card in the Leitner box system
"""

import asyncio
import hashlib
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from database import (
    DB_PATH,
    MAX_BOX,
    get_db,
    init_db,
    next_review_timestamp,
    now_utc_iso,
)

# ── AI Evaluator Imports ─────────────────────────────────────────────────────
from ai_evaluator import evaluate_connection, suggest_mnemonic, generate_svg_only
import asyncio


# ── Lifespan ─────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


# ── App ──────────────────────────────────────────────────────────────────────
app = FastAPI(title="Flashcard Leitner API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Pydantic schemas ─────────────────────────────────────────────────────────
class EvaluateRequest(BaseModel):
    word: str
    connection: str
    deck_name: str
    skip_ai: bool = False

class AuthRequest(BaseModel):
    username: str
    password: str

class SuggestRequest(BaseModel):
    word: str

class UpdateProgressRequest(BaseModel):
    id: int
    remembered: bool


# ── Helpers ──────────────────────────────────────────────────────────────────
def row_to_dict(row) -> dict:
    return dict(row)


# ── Helper: Password Hashing ───────────────────────────────────────────────
def get_password_hash(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

# ── Endpoints ────────────────────────────────────────────────────────────────

@app.post("/signup", summary="Create a new user account")
async def signup(req: AuthRequest):
    if not req.username.strip() or not req.password.strip():
        raise HTTPException(status_code=400, detail="Username and password cannot be empty.")
    
    db = await get_db()
    try:
        user = await (await db.execute("SELECT * FROM users WHERE username = ?", (req.username.strip(),))).fetchone()
        if user:
            raise HTTPException(status_code=400, detail="Username already exists.")
        
        hashed = get_password_hash(req.password.strip())
        await db.execute("INSERT INTO users (username, password_hash) VALUES (?, ?)", (req.username.strip(), hashed))
        await db.commit()
    finally:
        await db.close()
    
    return {"message": "User created successfully"}

@app.post("/login", summary="Login user")
async def login(req: AuthRequest):
    db = await get_db()
    try:
        user = await (await db.execute("SELECT * FROM users WHERE username = ?", (req.username.strip(),))).fetchone()
        if not user or user["password_hash"] != get_password_hash(req.password.strip()):
            raise HTTPException(status_code=401, detail="Invalid username or password.")
    finally:
        await db.close()
        
    return {"message": "Login successful", "username": req.username.strip()}

@app.get("/decks", summary="Get all decks for a user")
async def get_decks(x_user_id: str = Header(...)):
    db = await get_db()
    try:
        rows = await (
            await db.execute(
                "SELECT deck_name, COUNT(*) as count FROM cards WHERE user_id = ? GROUP BY deck_name",
                (x_user_id,)
            )
        ).fetchall()
    finally:
        await db.close()
    
    return {"decks": [dict(r) for r in rows]}

@app.post("/evaluate", summary="Evaluate a word+connection pair and store it")
async def evaluate(req: EvaluateRequest, x_user_id: str = Header(...)):
    """
    1. Calls ai_evaluator with word & connection via asyncio to avoid blocking.
    2. Persists the card (user_id, deck_name, box_number=1, next_review=now+1day) to SQLite.
    3. Returns the full card row + AI feedback.
    """
    if not req.word.strip() or not req.connection.strip() or not req.deck_name.strip():
        raise HTTPException(status_code=422, detail="word, connection and deck_name must not be empty.")

    if req.skip_ai:
        # Puanlama veya yorum isteme, SADECE hızlıca resim (SVG) çiz
        svg = await asyncio.to_thread(generate_svg_only, req.word.strip(), req.connection.strip(), req.deck_name.strip())
        ai_result = {
            "score": 0,
            "feedback": "⚡ Hızlı eklendi. (Yapay zeka sadece bu güzel resmi çizdi!)",
            "svg_code": svg
        }
    else:
        ai_result = await asyncio.to_thread(evaluate_connection, req.word.strip(), req.connection.strip(), req.deck_name.strip())

    # Hackathon / Test için: Yeni eklenen kelimeler yarın değil, anında tekrar edilebilir olsun
    first_review = now_utc_iso()

    db = await get_db()
    try:
        cursor = await db.execute(
            """
            INSERT INTO cards (user_id, deck_name, word, connection, svg_code, box_number, next_review)
            VALUES (?, ?, ?, ?, ?, 1, ?)
            """,
            (x_user_id, req.deck_name.strip(), req.word.strip(), req.connection.strip(), ai_result["svg_code"], first_review),
        )
        await db.commit()
        card_id = cursor.lastrowid

        row = await (await db.execute("SELECT * FROM cards WHERE id = ?", (card_id,))).fetchone()
    finally:
        await db.close()

    return {
        "card": row_to_dict(row),
        "ai_feedback": ai_result["feedback"],
        "ai_score": ai_result["score"],
    }


@app.get("/review", summary="Get all cards due for review")
async def review(x_user_id: str = Header(...)):
    """
    Returns every card whose next_review timestamp <= now (UTC) for the user.
    Frontend should display these for the study session.
    """
    now = now_utc_iso()

    db = await get_db()
    try:
        rows = await (
            await db.execute(
                "SELECT * FROM cards WHERE user_id = ? AND next_review <= ? ORDER BY next_review ASC",
                (x_user_id, now,),
            )
        ).fetchall()
    finally:
        await db.close()

    return {"due": [row_to_dict(r) for r in rows], "count": len(rows)}


@app.post("/suggest", summary="Kelime için otomatik bağlantı önerir")
async def suggest(req: SuggestRequest):
    if not req.word.strip():
        raise HTTPException(status_code=422, detail="Kelime boş olamaz.")
    # Run the blocking suggest_mnemonic call in a thread
    suggestion = await asyncio.to_thread(suggest_mnemonic, req.word.strip())
    return {"suggestion": suggestion}


@app.post("/update_progress", summary="Advance or reset a card in the Leitner system")
async def update_progress(req: UpdateProgressRequest, x_user_id: str = Header(...)):
    """
    Leitner rules:
      - remembered=True  -> box_number += 1 (capped at MAX_BOX), interval doubles
      - remembered=False -> box_number  = 1, interval resets to 1 day
    Updates next_review accordingly and returns the updated card.
    """
    db = await get_db()
    try:
        row = await (
            await db.execute("SELECT * FROM cards WHERE id = ? AND user_id = ?", (req.id, x_user_id,))
        ).fetchone()

        if row is None:
            raise HTTPException(status_code=404, detail=f"Card {req.id} not found or access denied.")

        current_box: int = row["box_number"]

        if req.remembered:
            new_box = min(current_box + 1, MAX_BOX)
        else:
            new_box = 1

        new_next_review = next_review_timestamp(new_box)

        await db.execute(
            "UPDATE cards SET box_number = ?, next_review = ? WHERE id = ? AND user_id = ?",
            (new_box, new_next_review, req.id, x_user_id),
        )
        await db.commit()

        updated = await (
            await db.execute("SELECT * FROM cards WHERE id = ?", (req.id,))
        ).fetchone()
    finally:
        await db.close()

    return {
        "card": row_to_dict(updated),
        "message": (
            f"Remembered ✓ — moved to box {new_box}."
            if req.remembered
            else f"Forgotten — reset to box 1."
        ),
    }


# ── Dev runner ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
