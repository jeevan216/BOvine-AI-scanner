# ATC Scanner — Bovine AI Scanner

An AI-powered **Animal Type Classification (ATC)** web application for cattle and buffalo livestock management and breeding evaluation. Capture a photo with your device camera or upload an image to identify the animal's breed, inspect key characteristics, and generate physical conformation scores.

**Live App:** https://b-ovine-ai-scanner.vercel.app

---

## Features

- **Live Camera & Image Upload:** Capture livestock photos directly via `react-webcam` (rear-facing camera with positioning overlay) or upload an existing image file.
- **Client-Side Image Optimization:** Automatically resizes large images on an HTML5 canvas before upload to keep requests fast and within serverless payload limits.
- **AI Breed Recognition:** Classifies animals as **Cattle** or **Buffalo**, identifies the specific breed, reports a confidence score, and lists observed physical traits.
- **ATC Conformation Scoring:** Evaluates physical parameters—**Body Length**, **Height at Withers**, **Chest Width**, and **Rump Angle**—with measured values, ideal targets, individual scores, overall grade, and breeding recommendations.
- **AR Guidance Modal:** Displays the captured animal image side-by-side with the detailed ATC parameter breakdown.
- **Livestock Dashboard:** Provides quick scan launch, connectivity/BPA status indicator, summary metrics, and recent scan history.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, React Router DOM
- **UI & Styling:** Tailwind CSS, shadcn/ui (Radix UI), Lucide React, Sonner
- **Camera & State:** `react-webcam`, TanStack React Query
- **Backend / API:** Vercel Serverless Functions (`api/analyze.ts`)
- **AI Model:** Google Gemini API (`gemini-3.5-flash-lite` with automatic fallback to `gemini-3.1-flash-lite` and `gemini-flash-lite-latest`)
- **Deployment:** Vercel

---

## Architecture

To keep the Gemini API key private and out of the browser bundle, all AI requests go through a Vercel Serverless Function:

1. The React frontend (`src/pages/Index.tsx` -> `src/lib/gemini.ts`) resizes oversized images and sends `{ imageBase64, mimeType }` to `POST /api/analyze`.
2. `api/analyze.ts` reads `process.env.GEMINI_API_KEY` on the server, calls Gemini (`x-goog-api-key`) with structured JSON output (`responseMimeType: "application/json"`), and returns `{ breedData, parameters }`.

---

## Project Structure

```text
BOvine-AI-scanner/
├── api/
│   └── analyze.ts                # Vercel serverless endpoint calling Gemini API
├── src/
│   ├── components/
│   │   ├── ARGuidance.tsx        # Side-by-side image & ATC scoring modal
│   │   ├── ATCScoring.tsx        # Conformation scores, grade, and recommendations
│   │   ├── BreedRecognition.tsx  # Breed classification & characteristics card
│   │   ├── CameraInterface.tsx   # Webcam capture & file upload UI
│   │   ├── Dashboard.tsx         # Overview stats, recent scans, quick action
│   │   ├── Header.tsx            # Top navigation header
│   │   └── ui/                   # shadcn/ui components
│   ├── lib/
│   │   └── gemini.ts             # Image resizing & /api/analyze client helper
│   ├── pages/
│   │   ├── Index.tsx             # Main application workflow
│   │   └── NotFound.tsx          # 404 fallback page
│   ├── App.tsx
│   └── main.tsx
├── vercel.json                   # SPA rewrite rules excluding /api/*
└── package.json
```

---

## Local Development

### Prerequisites

- Node.js 22+ and npm
- A Google AI Studio API key ([create one here](https://aistudio.google.com/apikey))
- [Vercel CLI](https://vercel.com/docs/cli) (recommended for running `/api/analyze` locally)

### Setup

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/jeevan216/BOvine-AI-scanner.git
   cd BOvine-AI-scanner
   npm install
   ```

2. Create a `.env.local` file in the project root (ignored by Git):

   ```env
   GEMINI_API_KEY=your_google_ai_studio_api_key
   ```

3. Run the full-stack app (Vite frontend + `/api/analyze` serverless function) using Vercel CLI:

   ```bash
   npx vercel dev
   ```

   > If you only need to work on frontend UI components without calling `/api/analyze`, you can run `npm run dev`.

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Vite frontend dev server |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the built production bundle |
| `npm run lint` | Run ESLint across the project |

---

## Deployment (Vercel)

1. Connect the repository to a Vercel project (Framework Preset: **Vite**).
2. Add the **`GEMINI_API_KEY`** environment variable in **Project Settings → Environment Variables** (never prefix it with `VITE_`).
3. Push to `main` (or run `vercel --prod`) to deploy both the Vite frontend and `/api/analyze`.
