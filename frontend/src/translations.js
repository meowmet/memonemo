export const t = (key, lang = 'en') => {
  const translations = {
    // Auth & Generic
    brandName: { en: "memonemo", tr: "memonemo" },
    tagline: { en: "Supercharge your vocabulary with AI.", tr: "Kelime ezberini yapay zekâ ile güçlendir." },
    signInWithGoogle: { en: "Sign in with Google", tr: "Google ile Giriş Yap" },
    tos: { en: "By signing in, you agree to our Terms of Service.", tr: "Giriş yaparak hizmet şartlarını kabul etmiş olursun." },
    loading: { en: "Loading...", tr: "Yükleniyor..." },
    logout: { en: "Logout", tr: "Çıkış Yap" },
    
    // Navbar
    myDecks: { en: "My Decks", tr: "Destelerim" },
    addWord: { en: "Add Word", tr: "Kelime Ekle" },
    review: { en: "Review", tr: "Tekrar Et" },
    settings: { en: "Settings", tr: "Ayarlar" },
    
    // Settings Modal
    defaultDeckLang: { en: "Default Deck / Language", tr: "Varsayılan Deste / Dil" },
    defaultDeckDesc: { en: "The deck selected by default when adding words.", tr: "Kelime eklerken varsayılan olarak seçili gelen deste." },
    appLanguage: { en: "App Language", tr: "Uygulama Dili" },
    appLanguageDesc: { en: "The language of the application interface.", tr: "Uygulama arayüzünün dili." },
    account: { en: "Account", tr: "Hesap" },
    
    // CreationCard
    wordToLearn: { en: "Word to Learn", tr: "Öğrenilecek Kelime" },
    wordPlaceholder: { en: "e.g., Serendipity", tr: "Örn: Serendipity" },
    deckLang: { en: "Deck / Language", tr: "Deste / Dil" },
    addNewDeck: { en: "➕ Add New Deck...", tr: "➕ Yeni Deste Ekle..." },
    newDeckPlaceholder: { en: "Type new deck name...", tr: "Yeni deste adı yaz..." },
    whatReminds: { en: "What does it remind you of?", tr: "Sana Ne Hatırlatıyor?" },
    generating: { en: "Generating...", tr: "Üretiliyor..." },
    autoGenerate: { en: "✨ Auto Generate", tr: "✨ Otomatik Üret" },
    reminderPlaceholder: { en: "What does this word remind you of? Or click the wand for AI to generate.", tr: "Bu kelime sana neyi çağrıştırıyor? Veya sihirli değneğe tıkla AI üretsin." },
    evaluate: { en: "Evaluate", tr: "Değerlendir" },
    quickAdd: { en: "⚡ Quick Add", tr: "⚡ Hızlı Ekle" },
    pleaseWait: { en: "Please wait...", tr: "Bekleniyor..." },
    score: { en: "Score", tr: "Puan" },
    feedback: { en: "Feedback", tr: "Geri Bildirim" },
    typeWordFirst: { en: "You must type a word first.", tr: "Önce bir kelime yazmalısın." },
    somethingWentWrong: { en: "Something went wrong.", tr: "Bir şeyler ters gitti." },
    quickAddedMsg: { en: "⚡ Added quickly. AI evaluation skipped.", tr: "⚡ Hızlı eklendi. AI değerlendirmesi atlandı." },
    
    // ReviewCard
    knowIt: { en: "KNOW IT", tr: "BİLİYORUM" },
    dontKnow: { en: "DON'T KNOW", tr: "BİLMİYORUM" },
    showAnswer: { en: "Show Answer", tr: "Cevabı Göster" },
    btnDontKnow: { en: "Don't Know", tr: "Hatırlamadım" },
    btnKnowIt: { en: "Know It", tr: "Hatırladım" },
    swipeHelp: { en: "← Swipe left: Don't Know  |  Swipe right: Know It →", tr: "← Sola kaydır: Hatırlamadım  |  Sağa kaydır: Hatırladım →" },
    awesome: { en: "Awesome!", tr: "Harika!" },
    noMoreReview: { en: "No more words to review in this deck for now.", tr: "Şu an için bu destede tekrar edilecek kelime kalmadı." },
    refresh: { en: "Refresh", tr: "Yenile" },
    practiceAgain: { en: "Practice Again", tr: "Hepsini Baştan Pratik Yap" },
    reviewMistakes: { en: "Review Mistakes", tr: "Unuttuklarımı Tekrar Et" },
    
    // DecksList
    loadingDecks: { en: "Loading decks...", tr: "Desteler yükleniyor..." },
    errorLoadingDecks: { en: "An error occurred while loading decks.", tr: "Desteler yüklenirken bir hata oluştu." },
    noDecksYet: { en: "No Decks Yet", tr: "Henüz Desten Yok" },
    noDecksDesc: { en: "You can start creating your decks by adding new words from the Add Word tab.", tr: "Kelime Ekle sekmesinden yeni kelimeler ekleyerek destelerini oluşturmaya başlayabilirsin." },
    wordCount: { en: "Words", tr: "Kelime" },
    cardsDue: { en: "cards due for review", tr: "kart tekrar bekliyor" },
    startReviewing: { en: "Start Reviewing →", tr: "Çalışmaya Başla →" },
    allDecks: { en: "All Decks", tr: "Tüm Desteler" },
    
    // Languages
    "İngilizce": { en: "English", tr: "İngilizce" },
    "Endonezce": { en: "Indonesian", tr: "Endonezce" },
    "Almanca": { en: "German", tr: "Almanca" },
    "Fransızca": { en: "French", tr: "Fransızca" },
    "Japonca": { en: "Japanese", tr: "Japonca" },
    "Korece": { en: "Korean", tr: "Korece" },
    "Arapça": { en: "Arabic", tr: "Arapça" },
    "Rusça": { en: "Russian", tr: "Rusça" },
    "İspanyolca": { en: "Spanish", tr: "İspanyolca" },
    "İtalyanca": { en: "Italian", tr: "İtalyanca" },
    "Portekizce": { en: "Portuguese", tr: "Portekizce" },
    "Çince": { en: "Chinese", tr: "Çince" },
    "Hintçe": { en: "Hindi", tr: "Hintçe" },
    "Türkçe": { en: "Turkish", tr: "Türkçe" },
  };

  return translations[key]?.[lang] || key;
};
