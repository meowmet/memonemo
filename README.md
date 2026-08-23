# memonemo 🧠⚡

A serverless, AI-powered flashcard application that turns generative AI into a personal memory champion. Built for the Pixel Forge AI Hackathon.

## 🚀 The Vision
Classic rote memorization is outdated. Language learners often fall into "false friend" traps (e.g., "merak" means "curiosity" in Turkish, but "peacock" in Indonesian). **memonemo** solves this by using Gemini 3.6 Flash to isolate linguistic context, filtering out biases, and generating raw, minimalist SVG visual hooks on the fly. 

No external image APIs. No backend rendering costs. Just pure, serverless context visualization.

## ✨ Features
* **Contextual AI Generation:** Prevents inter-lingual homonym confusion and generates highly accurate mnemonic stories.
* **Serverless SVG Rendering:** The AI outputs raw SVG code natively, rendering instantly on the client side.
* **Spaced Repetition (Leitner System):** Smart review algorithms ensure words are committed to long-term memory.
* **Global Dictionary Architecture:** Once a word's SVG is generated, it enters a global pool. Future users retrieve the hook instantly with zero additional API cost.

## 🛠️ Tech Stack
* **Frontend:** React.js, Vite, Tailwind CSS
* **Backend & Database:** Firebase (Authentication, Firestore, Hosting)
* **AI Engine:** Google Gemini API (gemini-3.6-flash)

## ⚙️ Local Setup

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/YOUR_GITHUB_USERNAME/memonemo.git](https://github.com/YOUR_GITHUB_USERNAME/memonemo.git)
   cd memonemo/frontend
