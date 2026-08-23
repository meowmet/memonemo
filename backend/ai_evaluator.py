"""
ai_evaluator.py

İzole backend modülü: kullanıcının girdiği kelime + mnemonic (hafıza) bağlantısını
LLM'e (NVIDIA NIM veya Gemini) gönderir, fonetik/semantik gücünü değerlendirtir,
kısa geri bildirim ve minimalist siyah-beyaz SVG üretimini ister.

Ortam değişkenleri (.env):
    LLM_PROVIDER=nim | gemini
    NIM_API_KEY=...
    NIM_MODEL=meta/llama-3.1-70b-instruct   (örnek)
    GEMINI_API_KEY=...
    GEMINI_MODEL=gemini-1.5-flash            (örnek)
"""

import os
import re
import json
import requests
from dotenv import load_dotenv

load_dotenv()

FALLBACK_SVG = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><text x="50" y="60" font-size="40" text-anchor="middle">❓</text></svg>'

_ALLOWED_SVG_TAGS = {"svg", "path", "circle", "rect"}


def _build_prompt(word: str, user_connection: str, deck_name: str) -> str:
    return f"""Sen uzman bir dil eğitmeni ve hafıza koçusun. Görevin kullanıcının hafıza bağlantısını (mnemonic) değerlendirmek.

== BAĞLAM (MUTLAKA OKU) ==
Kullanıcı "{deck_name}" dilini öğreniyor.
Değerlendirilecek kelime: "{word}"
Bu kelimenin ANLAMI ve YORUMU tamamen "{deck_name}" diline aittir.

UYARI: Aynı yazılış farklı dillerde TAMAMEN farklı anlam taşıyabilir.
Örnek: "liar" kelimesi
  - İngilizce'de: "yalancı" anlamına gelir.
  - Endonezce (Bahasa Indonesia)'da: "vahşi, yabani" anlamına gelir.
Kullanıcı "{deck_name}" dilini öğrendiğinden, "{word}" kelimesine
YALNIZCA "{deck_name}" dilindeki anlamıyla yaklaş. Başka dil varsayımı yapma.

== DEĞERLENDİRİLECEK MNEMONİC ==
Kullanıcının bağlantısı: "{user_connection}"

== GÖREVLERİN ==
1. PUAN (1-10): Mnemonic'in, "{word}" kelimesinin "{deck_name}" DİLİNDEKİ anlamıyla fonetik veya semantik bağlantısını puanla.
2. GERİ BİLDİRİM (Türkçe): "{word}" kelimesinin "{deck_name}" dilindeki doğru anlamını belirt. Bağlantı bu anlama ne kadar uyuyor, kısaca açıkla.
3. SVG: Mnemonic'i temsil eden minimalist, siyah-beyaz SVG üret.
   - Sadece <path>, <circle>, <rect> etiketleri kullan
   - viewBox="0 0 100 100" zorunlu
   - Sadece black ve white renk kullan
   - Script/style/text etiketi ekleme

SADECE aşağıdaki JSON formatında yanıt ver, başka hiçbir metin yazma:
{{"score": <int 1-10>, "feedback": "<Türkçe string>", "svg_code": "<svg>...</svg>"}}"""


def _extract_json(raw_text: str) -> dict:
    """LLM cevabından JSON bloğunu çıkarır (markdown code fence olsa da olmasa da)."""
    text = raw_text.strip()
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        raise ValueError("JSON bulunamadı")
    return json.loads(match.group(0))


def _validate_svg(svg_code: str) -> str:
    """SVG'yi markdown code fence'lerden temizler ve sadece izin verilen etiketleri doğrular."""
    if not isinstance(svg_code, str):
        return FALLBACK_SVG

    # Markdown code fence'leri temizle (```xml ... ``` veya ``` ... ```)
    svg_code = re.sub(r"```[a-zA-Z]*\n?", "", svg_code).strip()
    
    # Eğer içinde <svg etiketi yoksa SVG olmayabilir, raw metin içinden çıkar
    svg_match = re.search(r"(<svg[\s\S]*?</svg>)", svg_code, re.IGNORECASE)
    if svg_match:
        svg_code = svg_match.group(1)
    elif "<svg" not in svg_code:
        return FALLBACK_SVG

    tags_found = set(re.findall(r"<\s*([a-zA-Z0-9]+)", svg_code))
    if not tags_found.issubset(_ALLOWED_SVG_TAGS):
        # Tag'leri temizlemeye çalış (sadece izin verilen tag'leri tut)
        svg_code = re.sub(r"<(?!/?(?:svg|path|circle|rect)\b)[^>]+>", "", svg_code)
        # İzin verilmeyen tag kaldıysa fallback
        remaining_tags = set(re.findall(r"<\s*([a-zA-Z0-9]+)", svg_code))
        if not remaining_tags.issubset(_ALLOWED_SVG_TAGS):
            return FALLBACK_SVG

    if "viewBox" not in svg_code:
        # viewBox yoksa ekle
        svg_code = svg_code.replace("<svg", '<svg viewBox="0 0 100 100"', 1)

    return svg_code


def _call_nim(prompt: str) -> str:
    api_key = os.getenv("NIM_API_KEY")
    model = os.getenv("NIM_MODEL", "meta/llama-3.1-70b-instruct")
    if not api_key:
        raise RuntimeError("NIM_API_KEY bulunamadı")

    url = "https://integrate.api.nvidia.com/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.4,
        "max_tokens": 1024,
    }

    resp = requests.post(url, headers=headers, json=payload, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    return data["choices"][0]["message"]["content"]


def _call_gemini(prompt: str) -> str:
    api_key = os.getenv("GEMINI_API_KEY")
    model = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY bulunamadı")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.4},
    }

    resp = requests.post(url, json=payload, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    return data["candidates"][0]["content"]["parts"][0]["text"]


def evaluate_connection(word: str, user_connection: str, deck_name: str) -> dict:
    """
    Kullanıcının mnemonic bağlantısını LLM ile değerlendirir.

    Returns:
        dict: {"score": int, "feedback": str, "svg_code": str}
    """
    provider = os.getenv("LLM_PROVIDER", "nim").lower()
    prompt = _build_prompt(word, user_connection, deck_name)

    try:
        if provider == "gemini":
            raw = _call_gemini(prompt)
        else:
            raw = _call_nim(prompt)

        parsed = _extract_json(raw)

        score = int(parsed.get("score", 0))
        score = max(1, min(10, score))

        feedback = str(parsed.get("feedback", "")).strip() or "Geri bildirim üretilemedi."

        svg_code = _validate_svg(parsed.get("svg_code", ""))

        return {"score": score, "feedback": feedback, "svg_code": svg_code}

    except Exception as e:
        return {
            "score": 0,
            "feedback": f"Değerlendirme sırasında bir hata oluştu: {e}",
            "svg_code": FALLBACK_SVG,
        }


def suggest_mnemonic(word: str) -> str:
    """Kullanıcı için otomatik hafıza bağlantısı üretir."""
    provider = os.getenv("LLM_PROVIDER", "nim").lower()
    prompt = f"Bana '{word}' kelimesini ezberlemek için Türkçe, akılda kalıcı, kısa ve ilginç tek cümlelik bir hafıza bağlantısı (mnemonic) yaz. Sadece bu cümleyi dön, açıklama yapma."

    try:
        if provider == "gemini":
            return _call_gemini(prompt).strip()
        else:
            return _call_nim(prompt).strip()
    except Exception as e:
        return f"Otomatik öneri üretilemedi: {e}"


def generate_svg_only(word: str, user_connection: str, deck_name: str) -> str:
    """Hızlı ekleme için puan/yorum olmadan sadece SVG üretir."""
    provider = os.getenv("LLM_PROVIDER", "nim").lower()
    prompt = (
        f"Bana '{deck_name}' dilindeki '{word}' kelimesini ve şu hafıza bağlantısını temsil eden "
        f"minimalist, siyah-beyaz bir SVG kodu üret: '{user_connection}'\n"
        f"- SADECE şu etiketleri kullan: <svg>, <path>, <circle>, <rect>\n"
        f"- viewBox=\"0 0 100 100\" olmalı\n"
        f"- Renk olarak sadece black ve white kullan\n"
        f"- Hiçbir açıklama yazma, sadece <svg> ile başlayıp </svg> ile biten kodu dön."
    )

    try:
        if provider == "gemini":
            raw = _call_gemini(prompt)
        else:
            raw = _call_nim(prompt)

        svg_code = _validate_svg(raw)
        return svg_code
    except Exception:
        return FALLBACK_SVG


if __name__ == "__main__":
    result = evaluate_connection("liar", "Ormanda liar gibi vahşice koştu", "Endonezce")
    print(json.dumps(result, ensure_ascii=False, indent=2))
