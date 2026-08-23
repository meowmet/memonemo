import React, { useState, useEffect, useCallback } from "react";
import DOMPurify from "dompurify";
import { db } from "../firebase";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  getDoc,
} from "firebase/firestore";
import { t } from "../translations";

const LEITNER_INTERVALS = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };
const MAX_BOX = 5;

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export default function ReviewCard({ initialDeck = "ALL", uiLanguage }) {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [deckFilter, setDeckFilter] = useState(initialDeck);
  const [sessionMistakes, setSessionMistakes] = useState([]);

  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [swipeOffset, setSwipeOffset] = useState(0);

  useEffect(() => {
    setDeckFilter(initialDeck);
    setCurrentIndex(0);
    setShowAnswer(false);
    setSessionMistakes([]);
  }, [initialDeck]);

  const fetchDueCards = useCallback(async () => {
    setLoading(true);
    try {
      const user = localStorage.getItem("mnemo_user") || "anonymous";
      const now = new Date().toISOString();

      const q = query(
        collection(db, "cards"),
        where("user", "==", user),
        where("next_review", "<=", now)
      );

      const snapshot = await getDocs(q);
      const fetched = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

      const globalPromises = fetched.map(async (card) => {
        if (card.global_word_id) {
          try {
            const gSnap = await getDoc(doc(db, "global_words", card.global_word_id));
            if (gSnap.exists()) {
              const gData = gSnap.data();
              return { ...card, svg_code: gData.svg_code, ai_feedback: gData.ai_feedback, translation: card.translation || gData.translation };
            }
          } catch (gErr) {
            console.error("Error fetching global word:", gErr);
          }
        }
        return card;
      });

      const cardsWithGlobals = await Promise.all(globalPromises);

      setCards(cardsWithGlobals);
      setCurrentIndex(0);
      setShowAnswer(false);
      setSessionMistakes([]);
    } catch (err) {
      console.error("Error fetching cards:", err);
    }
    setLoading(false);
  }, []);

  const practiceAllCards = async () => {
    setLoading(true);
    try {
      const user = localStorage.getItem("mnemo_user") || "anonymous";
      const q = query(collection(db, "cards"), where("user", "==", user));

      const snapshot = await getDocs(q);
      const fetched = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

      const globalPromises = fetched.map(async (card) => {
        if (card.global_word_id) {
          try {
            const gSnap = await getDoc(doc(db, "global_words", card.global_word_id));
            if (gSnap.exists()) {
              const gData = gSnap.data();
              return { ...card, svg_code: gData.svg_code, ai_feedback: gData.ai_feedback, translation: card.translation || gData.translation };
            }
          } catch (gErr) {
            console.error("Error fetching global word:", gErr);
          }
        }
        return card;
      });

      const cardsWithGlobals = await Promise.all(globalPromises);

      setCards(cardsWithGlobals);
      setCurrentIndex(0);
      setShowAnswer(false);
      setSessionMistakes([]);
    } catch (err) {
      console.error("Error fetching all cards:", err);
    }
    setLoading(false);
  };

  const practiceMistakes = () => {
    setCards(sessionMistakes);
    setCurrentIndex(0);
    setShowAnswer(false);
    setSessionMistakes([]);
  };

  useEffect(() => {
    fetchDueCards();
  }, [fetchDueCards]);

  const handleUpdate = async (remembered) => {
    const card = filteredCards[currentIndex];
    if (!card) return;

    try {
      const currentBox = card.box_number || 1;
      let newBox, newReview;

      if (remembered) {
        newBox = Math.min(currentBox + 1, MAX_BOX);
      } else {
        newBox = 1;
        setSessionMistakes((prev) => {
          if (prev.some((c) => c.id === card.id)) return prev;
          return [...prev, card];
        });
      }

      const intervalDays = LEITNER_INTERVALS[newBox] || 1;
      newReview = addDays(intervalDays);

      const cardRef = doc(db, "cards", card.id);
      await updateDoc(cardRef, {
        box_number: newBox,
        next_review: newReview,
      });

      setCards((prev) => prev.filter((c) => c.id !== card.id));
      setCurrentIndex(0);
      setShowAnswer(false);
    } catch (err) {
      console.error("Error updating card:", err);
    }
  };

  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientX);
    setTouchEnd(0);
  };

  const handleTouchMove = (e) => {
    const currentX = e.targetTouches[0].clientX;
    setTouchEnd(currentX);
    if (touchStart) {
      setSwipeOffset(currentX - touchStart);
    }
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) {
      setSwipeOffset(0);
      return;
    }

    const distance = touchEnd - touchStart;

    if (showAnswer) {
      if (distance > 100) {
        handleUpdate(true);
      } else if (distance < -100) {
        handleUpdate(false);
      }
    }

    setTouchStart(0);
    setTouchEnd(0);
    setSwipeOffset(0);
  };

  const uniqueDecks = ["ALL", ...new Set(cards.map((c) => c.deck_name))];
  const filteredCards =
    deckFilter === "ALL"
      ? cards
      : cards.filter((c) => c.deck_name === deckFilter);

  if (loading) {
    return (
      <div className="text-center py-10 text-slate-500">{t('loading', uiLanguage)}</div>
    );
  }

  if (filteredCards.length === 0 || currentIndex >= filteredCards.length) {
    return (
      <div className="bg-white p-10 rounded-2xl shadow-sm border border-slate-200 text-center max-w-lg mx-auto">
        <div className="mb-6 flex justify-center">
          <span className="text-6xl">🎉</span>
        </div>
        <h2 className="text-2xl font-bold text-indigo-700 mb-2">{t('awesome', uiLanguage)}</h2>
        <p className="text-slate-600 mb-8">
          {t('noMoreReview', uiLanguage)}
        </p>

        {cards.length > 0 && (
          <div className="mb-6 max-w-xs mx-auto">
            <select
              value={deckFilter}
              onChange={(e) => {
                setDeckFilter(e.target.value);
                setCurrentIndex(0);
                setShowAnswer(false);
              }}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {uniqueDecks.map((deck) => (
                <option key={deck} value={deck}>
                  {deck === "ALL" ? t('allDecks', uiLanguage) : (t(deck, uiLanguage) || deck)}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-3 max-w-xs mx-auto">
          {sessionMistakes.length > 0 && (
            <button
              onClick={practiceMistakes}
              className="w-full bg-amber-100 text-amber-700 hover:bg-amber-200 px-4 py-3 rounded-xl font-bold transition flex items-center justify-center gap-2"
            >
              <span>🔄</span> {t('reviewMistakes', uiLanguage)} ({sessionMistakes.length})
            </button>
          )}

          <button
            onClick={practiceAllCards}
            className="w-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-4 py-3 rounded-xl font-semibold transition"
          >
            {t('practiceAgain', uiLanguage)}
          </button>
          
          <button
            onClick={fetchDueCards}
            className="w-full bg-slate-100 text-slate-600 hover:bg-slate-200 px-4 py-3 rounded-xl font-semibold transition mt-2"
          >
            {t('refresh', uiLanguage)}
          </button>
        </div>
      </div>
    );
  }

  const currentCard = filteredCards[currentIndex];

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 max-w-lg mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-slate-800">{t('review', uiLanguage)}</h2>
        <select
          value={deckFilter}
          onChange={(e) => {
            setDeckFilter(e.target.value);
            setCurrentIndex(0);
            setShowAnswer(false);
          }}
          className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {uniqueDecks.map((deck) => (
            <option key={deck} value={deck}>
              {deck === "ALL" ? t('allDecks', uiLanguage) : (t(deck, uiLanguage) || deck)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-end items-center mb-6">
        <span className="text-sm font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
          {currentIndex + 1} / {filteredCards.length}
        </span>
      </div>

      <div
        className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-200 rounded-xl mb-6 min-h-[250px] relative select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: `translateX(${swipeOffset}px) rotate(${swipeOffset * 0.05}deg)`,
          transition: touchStart ? "none" : "transform 0.3s ease-out",
        }}
      >
        <span className="text-3xl font-bold text-slate-900 mb-2">
          {currentCard.word}
        </span>
        {currentCard.translation && (
          <span className="text-lg font-bold text-indigo-600 mb-4">
            {currentCard.translation}
          </span>
        )}

        {swipeOffset > 50 && (
          <div className="absolute top-4 left-4 text-green-500 font-bold border-2 border-green-500 px-2 py-1 rounded transform -rotate-12 opacity-80">
            {t('knowIt', uiLanguage)}
          </div>
        )}
        {swipeOffset < -50 && (
          <div className="absolute top-4 right-4 text-red-500 font-bold border-2 border-red-500 px-2 py-1 rounded transform rotate-12 opacity-80">
            {t('dontKnow', uiLanguage)}
          </div>
        )}

        {!showAnswer ? (
          <button
            onClick={() => setShowAnswer(true)}
            className="mt-6 px-6 py-2 rounded-full bg-slate-100 text-slate-600 font-medium hover:bg-slate-200 transition"
          >
            {t('showAnswer', uiLanguage)}
          </button>
        ) : (
          <div className="mt-6 w-full text-center">
            <p 
              className="text-lg text-slate-700 mb-4"
              dangerouslySetInnerHTML={{
                __html: currentCard.connection ? currentCard.connection.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") : ""
              }}
            />
            {currentCard.svg_code ? (
              <div
                className="flex justify-center my-4"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(currentCard.svg_code),
                }}
              />
            ) : (
              <div className="flex justify-center my-4 opacity-50">
                <span className="text-6xl">📝</span>
              </div>
            )}
            <p className="text-xs text-slate-400 mb-4 md:hidden">
              {t('swipeHelp', uiLanguage)}
            </p>
            <div className="flex gap-4 justify-center mt-4">
              <button
                onClick={() => handleUpdate(false)}
                className="px-6 py-2 bg-red-100 text-red-700 hover:bg-red-200 rounded-xl font-medium transition"
              >
                {t('btnDontKnow', uiLanguage)}
              </button>
              <button
                onClick={() => handleUpdate(true)}
                className="px-6 py-2 bg-green-100 text-green-700 hover:bg-green-200 rounded-xl font-medium transition"
              >
                {t('btnKnowIt', uiLanguage)}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
