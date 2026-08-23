import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, addDoc, query, where, getDocs, doc, getDoc, setDoc } from "firebase/firestore";
import { t } from "../translations";

// ── Gemini API config ───────────────────────────────────
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_MODEL  = import.meta.env.VITE_GEMINI_MODEL || "gemini-3.6-flash";
const GEMINI_URL    = `https://generativelanguage.googleapis.com/v1/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

const ALL_LANGUAGES = [
  "İngilizce", "Endonezce", "Almanca", "Fransızca",
  "Japonca", "Korece", "Arapça", "Rusça", "İspanyolca",
  "İtalyanca", "Portekizce", "Çince", "Hintçe", "Türkçe",
];

function buildEvaluationPrompt(word, deckName, reminder, uiLanguage) {
  return `You are a strict linguistic AI. The target word is "${word}" and the target language is STRICTLY "${deckName}". You MUST IGNORE the English meaning completely if it is a false friend. For example, if the word is "liar" and the language is "Indonesian", it means "wild", NOT a person who tells lies. Score the user's story "${reminder}" based ONLY on the ${deckName} meaning. Provide your feedback in the language: ${uiLanguage}. Produce a minimalist black-and-white SVG (paths, rects, circles only). Return ONLY JSON: {"translation": "exact meaning in user language", "score": 8, "feedback": "...", "svg_code": "..."}`;
}

function buildSuggestPrompt(word, deckName, uiLanguage) {
  return `Write a short, catchy, interesting single-sentence mnemonic to memorize the word '${word}' in the language '${deckName}'. Provide the mnemonic STRICTLY in the language: ${uiLanguage}. Do not provide any extra explanations.`;
}

function buildQuickAddPrompt(word, deckName, reminder, uiLanguage) {
  return `You are a quick mnemonic visualizer. The target word is "${word}" in the language "${deckName}". The user's story is: "${reminder}". Produce a minimalist black-and-white SVG (paths, rects, circles only) that represents this word/story. Provide a very short encouraging feedback sentence in the language: ${uiLanguage}. Return ONLY JSON: {"translation": "exact meaning in user language", "feedback": "...", "svg_code": "..."}`;
}

async function callGemini(prompt) {
  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4 },
    }),
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gemini API Error: ${errBody}`);
  }
  const data = await res.json();
  return data.candidates[0].content.parts[0].text;
}

function extractJson(raw) {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("JSON not found");
  return JSON.parse(match[0]);
}

function tomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString();
}

function formatBold(text) {
  if (!text) return "";
  return text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
}

export default function CreationCard({ defaultDeck: propDefaultDeck, uiLanguage }) {
  const effectiveDeck = propDefaultDeck || localStorage.getItem("mnemo_default_deck") || "İngilizce";

  const [deckOptions, setDeckOptions] = useState(ALL_LANGUAGES);
  const [deckMode, setDeckMode] = useState("select");
  const [deckName, setDeckName] = useState(effectiveDeck);

  const [word, setWord] = useState("");
  const [reminder, setReminder] = useState("");
  const [loading, setLoading] = useState(false);
  const [quickAddLoading, setQuickAddLoading] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (propDefaultDeck && deckMode === "select") {
      setDeckName(propDefaultDeck);
    }
  }, [propDefaultDeck, deckMode]);

  useEffect(() => {
    const fetchUserDecks = async () => {
      try {
        const user = localStorage.getItem("mnemo_user") || "anonymous";
        const q = query(collection(db, "cards"), where("user", "==", user));
        const snapshot = await getDocs(q);

        const firestoreDecks = new Set();
        snapshot.docs.forEach((docSnap) => {
          const name = docSnap.data().deck_name;
          if (name) firestoreDecks.add(name);
        });

        const baseValues = ALL_LANGUAGES;
        const extras = [...firestoreDecks].filter((d) => !baseValues.includes(d));
        setDeckOptions([...baseValues, ...extras]);
      } catch (err) {
        console.error("Error fetching decks:", err);
      }
    };
    fetchUserDecks();
  }, []);

  useEffect(() => {
    // Clear result if user starts typing a new word or story
    if (result) setResult(null);
  }, [word, reminder]);

  const handleAutoSuggest = async () => {
    if (!word.trim()) {
      setError(t('typeWordFirst', uiLanguage));
      return;
    }
    setSuggesting(true);
    setError(null);
    try {
      const currentDeck = deckName.trim() || effectiveDeck;
      const cleanedWord = word.trim().toLowerCase();
      const globalId = `${currentDeck}_${cleanedWord}_${uiLanguage}`;

      const globalRef = doc(db, "global_words", globalId);
      const globalSnap = await getDoc(globalRef);
      if (globalSnap.exists() && globalSnap.data().connection) {
        setReminder(globalSnap.data().connection);
        return;
      }
      
      const raw = await callGemini(buildSuggestPrompt(word.trim(), currentDeck, uiLanguage));
      setReminder(raw.trim().replace(/\*\*/g, ""));
    } catch (err) {
      const errMsg = err.message || "";
      if (errMsg.includes("429") || errMsg.includes("Quota exceeded") || errMsg.includes("RESOURCE_EXHAUSTED")) {
        setError(uiLanguage === 'tr' ? "Gemini API kotanız doldu. Lütfen bir süre sonra tekrar deneyin veya API anahtarınızı güncelleyin." : "Gemini API quota exceeded. Please try again later or upgrade your API key.");
      } else {
        setError(errMsg);
      }
    } finally {
      setSuggesting(false);
    }
  };

  const submitData = async (isQuickAdd) => {
    if (!word.trim()) {
      setError(t('typeWordFirst', uiLanguage));
      return;
    }
    // Quick Add doesn't strictly require a reminder to proceed, but evaluate does.
    if (!isQuickAdd && !reminder.trim()) {
      setError(t('somethingWentWrong', uiLanguage)); // Or a more specific message
      return;
    }

    if (isQuickAdd) setQuickAddLoading(true);
    else setLoading(true);
    
    setError(null);
    setResult(null);

    const currentDeck = deckName.trim() || effectiveDeck;
    const cleanedWord = word.trim().toLowerCase();
    const globalId = `${currentDeck}_${cleanedWord}_${uiLanguage}`;
    let aiResult;

    try {
      // Check the global dictionary first
      const globalRef = doc(db, "global_words", globalId);
      const globalSnap = await getDoc(globalRef);

      let usedConnection = reminder.trim();

      if (globalSnap.exists()) {
        const globalData = globalSnap.data();
        aiResult = {
          translation: globalData.translation || "",
          score: globalData.ai_score || 10,
          feedback: globalData.ai_feedback || t('quickAddedMsg', uiLanguage),
          svg_code: globalData.svg_code || "",
        };
        // If user didn't type a reminder, and we are quick adding, fallback to global's connection
        if (isQuickAdd && !usedConnection && globalData.connection) {
          usedConnection = globalData.connection;
        }
      } else {
        if (isQuickAdd) {
          // VERY CHEAP REQUEST: No score, no feedback analysis, just SVG and a short phrase.
          const prompt = buildQuickAddPrompt(word.trim(), currentDeck, usedConnection || word.trim(), uiLanguage);
          const raw = await callGemini(prompt);
          const parsed = extractJson(raw);
          aiResult = {
            translation: parsed.translation || "",
            score: 10,
            feedback: parsed.feedback || t('quickAddedMsg', uiLanguage),
            svg_code: parsed.svg_code || '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><text x="50" y="60" font-size="40" text-anchor="middle">📝</text></svg>',
          };
        } else {
          // EXPENSIVE REQUEST: Full Evaluation
          const prompt = buildEvaluationPrompt(word.trim(), currentDeck, usedConnection, uiLanguage);
          const raw = await callGemini(prompt);
          aiResult = extractJson(raw);
          aiResult.score = Math.max(1, Math.min(10, parseInt(aiResult.score) || 5));
        }

        // Save new AI data to global pool
        await setDoc(globalRef, {
          word: word.trim(),
          deck_name: currentDeck,
          translation: aiResult.translation || "",
          svg_code: aiResult.svg_code || "",
          ai_feedback: aiResult.feedback || "",
          ai_score: aiResult.score || 10,
          connection: usedConnection || word.trim(),
          created_at: new Date().toISOString()
        });
      }

      const cardData = {
        user: localStorage.getItem("mnemo_user") || "anonymous",
        word: word.trim(),
        translation: aiResult.translation || "",
        connection: usedConnection,
        deck_name: currentDeck,
        box_number: 1,
        next_review: new Date().toISOString(),
        created_at: new Date().toISOString(),
        global_word_id: globalId,
      };

      const docRef = await addDoc(collection(db, "cards"), cardData);

      setResult({
        ai_score: aiResult.score,
        ai_feedback: aiResult.feedback,
        card: { ...cardData, id: docRef.id, svg_code: aiResult.svg_code },
      });

      if (!deckOptions.includes(currentDeck)) {
        setDeckOptions((prev) => [...prev, currentDeck]);
        setDeckMode("select");
      }
    } catch (err) {
      const errMsg = err.message || "";
      if (errMsg.includes("429") || errMsg.includes("Quota exceeded") || errMsg.includes("RESOURCE_EXHAUSTED")) {
        setError(uiLanguage === 'tr' ? "Gemini API kotanız doldu. Lütfen bir süre sonra tekrar deneyin veya API anahtarınızı güncelleyin." : "Gemini API quota exceeded. Please try again later or upgrade your API key.");
      } else {
        setError(errMsg || t('somethingWentWrong', uiLanguage));
      }
    } finally {
      setLoading(false);
      setQuickAddLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitData(false);
  };

  return (
    <div className="w-full max-w-md mx-auto p-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5"
      >
        <div className="flex gap-4">
          <div className="space-y-1.5 flex-1">
            <label className="text-sm font-medium text-slate-700">
              {t('wordToLearn', uiLanguage)}
            </label>
            <input
              type="text"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder={t('wordPlaceholder', uiLanguage)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              required
            />
          </div>
          <div className="space-y-1.5 flex-1">
            <label className="text-sm font-medium text-slate-700">
              {t('deckLang', uiLanguage)}
            </label>
            <select
              value={deckMode === "new" ? "__NEW__" : deckName}
              onChange={(e) => {
                if (e.target.value === "__NEW__") {
                  setDeckMode("new");
                  setDeckName("");
                } else {
                  setDeckMode("select");
                  setDeckName(e.target.value);
                }
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
            >
              {deckOptions.map((val) => (
                <option key={val} value={val}>
                  {t(val, uiLanguage)}
                </option>
              ))}
              <option value="__NEW__">{t('addNewDeck', uiLanguage)}</option>
            </select>
            {deckMode === "new" && (
              <input
                type="text"
                value={deckName}
                onChange={(e) => setDeckName(e.target.value)}
                placeholder={t('newDeckPlaceholder', uiLanguage)}
                autoFocus
                className="w-full mt-1.5 px-3 py-2 rounded-xl border border-indigo-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition text-sm"
                required
              />
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-slate-700">
              {t('whatReminds', uiLanguage)}
            </label>
            <button
              type="button"
              onClick={handleAutoSuggest}
              disabled={suggesting || loading || quickAddLoading}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 disabled:opacity-50 transition"
            >
              {suggesting ? (
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></span>
                  {t('generating', uiLanguage)}
                </span>
              ) : t('autoGenerate', uiLanguage)}
            </button>
          </div>
          <textarea
            value={reminder}
            onChange={(e) => setReminder(e.target.value)}
            placeholder={t('reminderPlaceholder', uiLanguage)}
            rows={3}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition resize-none"
            required={!quickAddLoading}
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading || quickAddLoading || !!result}
            className="w-2/3 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 text-white font-medium text-sm hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
            {loading ? t('pleaseWait', uiLanguage) : t('evaluate', uiLanguage)}
          </button>
          <button
            type="button"
            onClick={() => submitData(true)}
            disabled={loading || quickAddLoading || !!result}
            className="w-1/3 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-medium text-sm hover:bg-slate-200 disabled:opacity-50 transition whitespace-nowrap"
          >
            {quickAddLoading && <span className="w-4 h-4 border-2 border-slate-600 border-t-transparent rounded-full animate-spin"></span>}
            {quickAddLoading ? t('pleaseWait', uiLanguage) : t('quickAdd', uiLanguage)}
          </button>
        </div>

        {error && (
          <p className="text-sm text-red-500 text-center">{error}</p>
        )}
      </form>

      {result && (
        <div className="mt-4 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">{t('score', uiLanguage)}</span>
            <span className="text-2xl font-semibold text-slate-900">
              {result.ai_score}/10
            </span>
          </div>
          <div className="space-y-1">
            <span className="text-sm font-medium text-slate-500">
              {t('feedback', uiLanguage)}
            </span>
            <p
              className="text-sm text-slate-700 leading-relaxed"
              dangerouslySetInnerHTML={{
                __html: formatBold(result.ai_feedback),
              }}
            />
          </div>
          {result.card && result.card.svg_code && (
            <div className="pt-2 border-t border-slate-100 flex justify-center">
              <div
                dangerouslySetInnerHTML={{ __html: result.card.svg_code }}
                className="w-full max-w-[200px] h-32 flex justify-center items-center [&>svg]:w-full [&>svg]:h-full"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
