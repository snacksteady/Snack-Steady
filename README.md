# SnackSteady

A calm, responsive, single-file workout-video-to-tracker web app and editorial hub tailored for micro-dose workouts, resistance bands, POTS/EDS-friendly pacing, and smaller frequent whole-food plant-based meals.

## What's Inside

- `index.html` — Complete self-contained SnackSteady app (Video Tracker, Featured Workouts, 10 Articles & Guides, My Log, Rest / Pacing Timer, Session Tags, Today's SnackSteady Check, Dark/Light mode toggle, and `localStorage` persistence).
- `functions/api/parse-video.js` — Dependency-free Cloudflare Pages Function (`GET /api/parse-video?url=<encoded>`) that validates a YouTube URL, fetches basic title/author metadata via oEmbed, and attempts best-effort chapter timestamp extraction from the public video description.
- `_headers` — Security headers and cache control for Cloudflare Pages.

## Deploy to Cloudflare Pages from GitHub

1. Push this repository to GitHub (`snacksteady/Snack-Steady`).
2. In the [Cloudflare Dashboard](https://dash.cloudflare.com/), go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Select the `Snack-Steady` repository.
4. Use these build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave blank)*
   - **Build output directory:** `/` (or `.`)
5. Click **Save and Deploy**.

Cloudflare Pages automatically serves `functions/api/parse-video.js` at `/api/parse-video` and applies `_headers`. Running `index.html` locally gracefully falls back to the built-in client-side chapter parser with zero errors.

## Local Use

Open `index.html` directly in any modern browser — no build step or `npm install` required.

*General educational content only — not individualized medical advice.*
