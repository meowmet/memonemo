// memonemo — UI Çeviri / Translation Table
// Kullanım: import { t } from '../i18n'; t('key', lang)

export const LANGUAGES = [
  {
    code: "tr",
    label: "Türkçe",
    flag: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#E30A17"/>
      <circle cx="11" cy="10" r="5.5" fill="white"/>
      <circle cx="12.5" cy="10" r="4.4" fill="#E30A17"/>
      <polygon points="17,10 19.5,8.5 19,11.2 21.5,9.5 20.5,12 23,11 20.8,13 23.5,13.5 21,14.5 22.5,17 19.8,15.5 19.5,18.5 18,16 16,18 16.5,15 14,16 15.8,13.5 13,13.5 15.5,12 13.5,10.5 16.5,11" fill="white"/>
    </svg>`,
  },
  {
    code: "en",
    label: "English",
    flag: `<svg viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg">
      <rect width="30" height="20" fill="#012169"/>
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="white" stroke-width="4"/>
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" stroke-width="2.5"/>
      <path d="M15,0 V20 M0,10 H30" stroke="white" stroke-width="6"/>
      <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" stroke-width="4"/>
    </svg>`,
  },
];

const strings = {
  // Auth
  appName:       { tr: "memonemo",               en: "memonemo" },
  signupTitle:   { tr: "memonemo'ya Kayıt Ol",   en: "Sign Up for memonemo" },
  loginTitle:    { tr: "memonemo'ya Giriş Yap",  en: "Login to memonemo" },
  signupSub:     { tr: "Hangi dilde konuşuyorsun?", en: "What's your native language?" },
  loginSub:      { tr: "Kelime destelerine giriş yap.", en: "Access your word decks." },
  usernamePlaceholder: { tr: "Kullanıcı Adı", en: "Username" },
  passwordPlaceholder: { tr: "Şifre",          en: "Password" },
  loginBtn:      { tr: "Giriş Yap",            en: "Log In" },
  signupBtn:     { tr: "Kayıt Ol",             en: "Sign Up" },
  toSignup:      { tr: "Hesabın yok mu? Kayıt Ol", en: "No account? Sign Up" },
  toLogin:       { tr: "Zaten hesabın var mı? Giriş Yap", en: "Already have an account? Log In" },
  signupSuccess: { tr: "Kayıt başarılı! Giriş yapabilirsin.", en: "Registered! You can now log in." },
  logout:        { tr: "Çıkış Yap",            en: "Log Out" },

  // Navbar
  navDecks:      { tr: "Destelerim",           en: "My Decks" },
  navAdd:        { tr: "Kelime Ekle",          en: "Add Word" },
  navReview:     { tr: "Tekrar Et",            en: "Review" },

  // CreationCard
  wordLabel:     { tr: "Öğrenilecek Kelime",   en: "Word to Learn" },
  wordPlaceholder: { tr: "Örn: Serendipity",   en: "E.g. Serendipity" },
  deckLabel:     { tr: "Deste Adı",            en: "Deck Name" },
  connectionLabel: { tr: "Sana Ne Hatırlatıyor?", en: "What Does It Remind You Of?" },
  connectionPlaceholder: { tr: "Bu kelime sana neyi çağrıştırıyor? Veya sihirli değneğe tıkla AI üretsin.", en: "What does this word remind you of? Or click the wand for AI." },
  autoSuggest:   { tr: "✨ Otomatik Üret",     en: "✨ Auto Generate" },
  generating:    { tr: "Üretiliyor...",         en: "Generating..." },
  evaluate:      { tr: "Değerlendir",          en: "Evaluate" },
  quickAdd:      { tr: "⚡ Hızlı Ekle",         en: "⚡ Quick Add" },
  newDeck:       { tr: "➕ Yeni Deste Ekle...", en: "➕ Add New Deck..." },
  newDeckPlaceholder: { tr: "Yeni deste adı yaz...", en: "Type new deck name..." },
  waiting:       { tr: "Bekleniyor...",         en: "Please wait..." },
  scoreLabel:    { tr: "Puan",                 en: "Score" },
  feedbackLabel: { tr: "Geri Bildirim",        en: "Feedback" },

  // ReviewCard
  reviewTitle:   { tr: "Tekrar Et",            en: "Review" },
  showAnswer:    { tr: "Cevabı Göster",        en: "Show Answer" },
  remembered:    { tr: "Hatırladım ✓",         en: "Got It ✓" },
  forgot:        { tr: "Hatırlamadım ✗",       en: "Forgot ✗" },
  allDone:       { tr: "Harika!",              en: "All Done!" },
  noCards:       { tr: "Şu an için bu destede tekrar edilecek kelime kalmadı.", en: "No cards due for review in this deck." },
  refresh:       { tr: "Yenile",               en: "Refresh" },
  loading:       { tr: "Yükleniyor...",        en: "Loading..." },
  swipeHint:     { tr: "← Hatırlamadım   Hatırladım →", en: "← Forgot   Got It →" },
  iKnow:         { tr: "BİLİYORUM",            en: "GOT IT" },
  iDontKnow:     { tr: "BİLMİYORUM",          en: "FORGOT" },

  // DecksList
  myDecks:       { tr: "Destelerim",           en: "My Decks" },
  wordsCount:    { tr: "Kelime",               en: "Words" },
  startStudy:    { tr: "Çalışmaya Başla →",    en: "Start Studying →" },
  noDecksTitle:  { tr: "Henüz Desten Yok",     en: "No Decks Yet" },
  noDecksSub:    { tr: "Kelime Ekle sekmesinden yeni kelimeler ekleyerek destelerini oluşturmaya başlayabilirsin.", en: "Go to Add Word to start building your decks." },
};

export function t(key, lang = "tr") {
  const entry = strings[key];
  if (!entry) return key;
  return entry[lang] ?? entry["tr"] ?? key;
}

export function getLang() {
  return localStorage.getItem("mnemo_lang") || "tr";
}

export function setLang(lang) {
  localStorage.setItem("mnemo_lang", lang);
}
