# SnackSteady

A calm, responsive, single-file workout-video-to-tracker web app and editorial hub tailored for micro-dose workouts, resistance bands, POTS/EDS-friendly pacing, and smaller frequent whole-food plant-based meals.

## What's Inside

- `index.html` — Complete self-contained SnackSteady app (Video Tracker, Featured Workouts, 10 Articles & Guides, My Log, Rest / Pacing Timer, Session Tags, Today's SnackSteady Check, Dark/Light mode toggle, and `localStorage` persistence).
- `netlify/functions/parse-video.js` — Dependency-free starter Netlify Function (Node 18+ `fetch`) that validates a YouTube URL, fetches basic title/author metadata via oEmbed, and attempts best-effort chapter timestamp extraction from the public video description.
- `netlify.toml` — Minimal Netlify configuration (`publish = "."`, `functions = "netlify/functions"`).

## Deploy to Netlify from GitHub

1. Push this repository to GitHub as `snacksteady`.
2. Sign in to [Netlify](https://app.netlify.com/) and click **Add new site → Import an existing project**.
3. Choose **GitHub** and select the `snacksteady` repository.
4. Confirm the detected build settings (Netlify reads `netlify.toml` automatically):
   - **Publish directory:** `.`
   - **Functions directory:** `netlify/functions`
5. Click **Deploy site**.

When hosted on Netlify, clicking **Build Tracker from Video** automatically calls `/.netlify/functions/parse-video?url=<encoded>` if you enter a YouTube URL without pasting chapters yet. Running `index.html` locally or on GitHub Pages gracefully falls back to the built-in client-side chapter parser with zero errors.

## Local Use

Open `index.html` directly in any modern browser — no build step or `npm install` required.

*General educational content only — not individualized medical advice.*
