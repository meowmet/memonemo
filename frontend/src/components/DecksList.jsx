import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { t } from "../translations";

export default function DecksList({ onSelectDeck, uiLanguage }) {
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDecks = async () => {
      setLoading(true);
      setError(null);
      try {
        const user = localStorage.getItem("mnemo_user") || "anonymous";

        const q = query(
          collection(db, "cards"),
          where("user", "==", user)
        );
        const snapshot = await getDocs(q);

        const deckMap = {};
        snapshot.docs.forEach((doc) => {
          const data = doc.data();
          const name = data.deck_name || "Genel";
          if (!deckMap[name]) {
            deckMap[name] = { deck_name: name, count: 0, dueCount: 0 };
          }
          deckMap[name].count += 1;

          if (data.next_review && data.next_review <= new Date().toISOString()) {
            deckMap[name].dueCount += 1;
          }
        });

        setDecks(Object.values(deckMap));
      } catch (err) {
        console.error("Error fetching decks:", err);
        setError(t('errorLoadingDecks', uiLanguage));
      } finally {
        setLoading(false);
      }
    };

    fetchDecks();
  }, [uiLanguage]);

  if (loading) {
    return (
      <div className="text-center py-10 text-slate-500">
        {t('loadingDecks', uiLanguage)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-10 text-red-500">{error}</div>
    );
  }

  if (decks.length === 0) {
    return (
      <div className="bg-white p-10 rounded-2xl shadow-sm border border-slate-200 text-center max-w-lg mx-auto">
        <h2 className="text-xl font-bold text-slate-800 mb-2">
          {t('noDecksYet', uiLanguage)}
        </h2>
        <p className="text-slate-600 mb-4">
          {t('noDecksDesc', uiLanguage)}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-4 space-y-4">
      <h2 className="text-2xl font-bold text-slate-800 mb-6">{t('myDecks', uiLanguage)}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {decks.map((deck) => (
          <div
            key={deck.deck_name}
            onClick={() => onSelectDeck(deck.deck_name)}
            className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:border-indigo-300 hover:shadow-md transition cursor-pointer flex flex-col"
          >
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold text-indigo-700">
                {deck.deck_name}
              </h3>
              <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2 py-1 rounded-full">
                {deck.count} {t('wordCount', uiLanguage)}
              </span>
            </div>

            {deck.dueCount > 0 && (
              <p className="text-sm text-amber-600 font-medium mb-2">
                🔔 {deck.dueCount} {t('cardsDue', uiLanguage)}
              </p>
            )}

            <div className="mt-auto pt-4 border-t border-slate-100 text-right">
              <button className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
                {t('startReviewing', uiLanguage)}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
