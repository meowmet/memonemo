import React, { useState, useEffect, useRef } from "react";
import CreationCard from "./components/CreationCard";
import ReviewCard from "./components/ReviewCard";
import DecksList from "./components/DecksList";
import { auth, signInWithGoogle, logOut, onAuthStateChanged } from "./firebase";
import { t } from "./translations";

const DEFAULT_LANGUAGES = [
  "İngilizce", "Endonezce", "Almanca", "Fransızca",
  "Japonca", "Korece", "Arapça", "Rusça", "İspanyolca",
  "İtalyanca", "Portekizce", "Çince", "Hintçe", "Türkçe",
];

export default function App() {
  // ── Auth ──────────────────────────────────────────────
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // ── Navigation ────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("decks");
  const [selectedDeck, setSelectedDeck] = useState("ALL");

  // ── Settings ──────────────────────────────────────────
  const [showSettings, setShowSettings] = useState(false);
  const [defaultDeck, setDefaultDeck] = useState(
    localStorage.getItem("mnemo_default_deck") || "İngilizce"
  );
  // uiLanguage state added
  const [uiLanguage, setUiLanguage] = useState(
    localStorage.getItem("mnemo_ui_language") || "en"
  );
  const settingsRef = useRef(null);

  // ── Firebase Auth listener ────────────────────────────
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        localStorage.setItem("mnemo_user", firebaseUser.uid);
      } else {
        setUser(null);
        localStorage.removeItem("mnemo_user");
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Close settings on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setShowSettings(false);
      }
    };
    if (showSettings) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showSettings]);

  // ── Handlers ─────────────────────────────────────
  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      if (err.code !== "auth/popup-closed-by-user") {
        setAuthError(err.message);
      }
    }
  };

  const handleLogout = async () => {
    await logOut();
    setActiveTab("decks");
    setShowSettings(false);
  };

  const handleDefaultDeckChange = (value) => {
    setDefaultDeck(value);
    localStorage.setItem("mnemo_default_deck", value);
  };

  const handleUiLanguageChange = (value) => {
    setUiLanguage(value);
    localStorage.setItem("mnemo_ui_language", value);
  };

  const navigateToReview = (deckName) => {
    setSelectedDeck(deckName);
    setActiveTab("review");
  };

  // ═══════════════════════════════════════════════════════
  // LOADING
  // ═══════════════════════════════════════════════════════
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
        <div className="text-slate-400 text-sm">{t('loading', uiLanguage)}</div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════
  // AUTH SCREEN
  // ═══════════════════════════════════════════════════════
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
        <div className="bg-white p-10 rounded-2xl shadow-sm border border-slate-200 text-center space-y-6 max-w-sm w-full">
          <div>
            <h1 className="text-3xl font-extrabold text-indigo-600 tracking-tight">
              {t('brandName', uiLanguage)}
            </h1>
            <p className="text-sm text-slate-500 mt-2">
              {t('tagline', uiLanguage)}
            </p>
          </div>

          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 shadow-sm hover:shadow transition font-medium text-slate-700"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            {t('signInWithGoogle', uiLanguage)}
          </button>

          {authError && (
            <p className="text-sm text-red-500">{authError}</p>
          )}

          <p className="text-xs text-slate-400">
            {t('tos', uiLanguage)}
          </p>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════
  // MAIN APP
  // ═══════════════════════════════════════════════════════
  const navItems = [
    { key: "decks",  label: t('myDecks', uiLanguage) },
    { key: "create", label: t('addWord', uiLanguage) },
    { key: "review", label: t('review', uiLanguage) },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <nav className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold tracking-tight text-indigo-600">
            {t('brandName', uiLanguage)}
          </h1>

          <div className="flex gap-4 items-center">
            <div className="flex gap-2">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => {
                    if (item.key === "review") setSelectedDeck("ALL");
                    setActiveTab(item.key);
                  }}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                    activeTab === item.key
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}

              <button
                onClick={() => setShowSettings(!showSettings)}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition ${
                  showSettings
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
                title={t('settings', uiLanguage)}
              >
                ⚙️
              </button>
            </div>

            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              {user.photoURL && (
                <img
                  src={user.photoURL}
                  alt=""
                  className="w-7 h-7 rounded-full"
                  referrerPolicy="no-referrer"
                />
              )}
              <span className="text-sm font-medium text-slate-700 hidden sm:inline">
                {user.displayName?.split(" ")[0] || "User"}
              </span>
              <button
                onClick={handleLogout}
                className="text-xs text-red-500 hover:text-red-700 font-semibold"
              >
                {t('logout', uiLanguage)}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-start justify-center pt-24">
          <div
            ref={settingsRef}
            className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 w-full max-w-md space-y-5"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800">{t('settings', uiLanguage)}</h2>
              <button
                onClick={() => setShowSettings(false)}
                className="text-slate-400 hover:text-slate-600 text-xl leading-none"
              >
                ✕
              </button>
            </div>

            {/* Default Deck Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                {t('defaultDeckLang', uiLanguage)}
              </label>
              <select
                value={defaultDeck}
                onChange={(e) => handleDefaultDeckChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              >
                {DEFAULT_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {t(lang, uiLanguage)}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-400">
                {t('defaultDeckDesc', uiLanguage)}
              </p>
            </div>

            {/* App Language Selection */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-sm font-medium text-slate-700">
                {t('appLanguage', uiLanguage)}
              </label>
              <select
                value={uiLanguage}
                onChange={(e) => handleUiLanguageChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              >
                <option value="en">English</option>
                <option value="tr">Türkçe</option>
              </select>
              <p className="text-xs text-slate-400">
                {t('appLanguageDesc', uiLanguage)}
              </p>
            </div>

            {/* Account Info */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <label className="text-sm font-medium text-slate-700">{t('account', uiLanguage)}</label>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {user.photoURL && (
                    <img
                      src={user.photoURL}
                      alt=""
                      className="w-8 h-8 rounded-full"
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {user.displayName || "User"}
                    </p>
                    <p className="text-xs text-slate-400">{user.email}</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-xs text-red-500 hover:text-red-700 font-semibold"
                >
                  {t('logout', uiLanguage)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Page Content */}
      <main className="max-w-3xl mx-auto pt-8 px-4 pb-12">
        {activeTab === "decks" && <DecksList onSelectDeck={navigateToReview} uiLanguage={uiLanguage} />}
        {activeTab === "create" && <CreationCard defaultDeck={defaultDeck} uiLanguage={uiLanguage} />}
        {activeTab === "review" && <ReviewCard initialDeck={selectedDeck} uiLanguage={uiLanguage} />}
      </main>
    </div>
  );
}
