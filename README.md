# trap-devil-game

A minimalist **pure-white** 2D troll platformer game featuring unexpected traps, hidden spikes, collapsing floors, moving walls, fake exit doors, procedural Web Audio SFX & background music, responsive mobile touch controls, LocalStorage progression, and ready-to-configure **Monetag** monetization with a verified **Skip Level** ad flow.

Built with HTML5 Canvas, TypeScript, React, Vite, and Tailwind CSS.

## Project Structure

- `src/game/engine.ts` — Main `requestAnimationFrame` loop, input hub, DPR scaling, and save synchronization
- `src/game/physics.ts` — Player physics, gravity, coyote time, jump buffering, collision resolution, traps, particles, and death/respawn flow
- `src/game/renderer.ts` — Pure white (`#FFFFFF`) HTML5 Canvas renderer
- `src/game/rng.ts` — Seeded Mulberry32 PRNG and infinite difficulty tier scaling (Easy through Endless 501+)
- `src/game/templates.ts` — Reusable library of 12 trap & platforming level template categories with varied combinations
- `src/game/validator.ts` — Automated spawn-safety, door-clearance, and jump-reachability level validator
- `src/game/levelManager.ts` — On-demand infinite level manager (caches current + next level only)
- `src/game/audio.ts` — Procedural Web Audio API SFX + looping background music with independent volume & mute controls
- `src/game/storage.ts` — LocalStorage persistence (with in-memory fallback) for unlocked, completed, and skipped levels + audio settings
- `src/game/ads.ts` — Official Monetag advertisement integration module (disabled until real publisher config is supplied)
- `src/game/skipController.ts` — Dedicated Skip Level rewarded ad controller (never fakes ad completions)
- `src/components/` — Pure white UI overlays (Main Menu, HUD, Mobile Controls, Level Select, Settings, Pause/Game Over/Complete modals, Skip Level dialog, AdSlot)
- `vercel.json` — Vercel build, SPA routing, and security header configuration

## 1. How to Test the Game Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in a desktop or mobile browser.

To run the automated physics, level-safety, and Skip Level unit tests:

```bash
npx tsx --test src/game/rules.test.ts
```

To verify a production build:

```bash
npm run build
npm run preview
```

## 2. How to Export the Source Code

Export or download the project archive from your editor, then extract it into a local folder named `trap-devil-game`. Confirm `node_modules` and `.env` are ignored by `.gitignore` before committing.

## 3. How to Upload to GitHub

1. Create a new empty repository on GitHub named **`trap-devil-game`** with description:
   > A challenging 2D troll platformer game featuring unexpected traps, hidden obstacles, multiple levels, and exciting gameplay. Built with HTML5 Canvas, CSS, and JavaScript. Deployed on Vercel with Monetag monetization support.
2. In your local project folder, run:

```bash
git init
git add .
git commit -m "Initial release of TRAP DEVIL"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/trap-devil-game.git
git push -u origin main
```

## 4. How to Connect GitHub to Vercel

1. Sign in to [vercel.com](https://vercel.com) with your GitHub account.
2. Click **Add New → Project**.
3. Select your **`trap-devil-game`** GitHub repository and click **Import**.

## 5. How to Deploy the Website

Vercel automatically detects `vercel.json` and Vite:
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

Click **Deploy**. Vercel provides HTTPS automatically and works on both your `.vercel.app` domain and any custom domain you connect under **Project Settings → Domains**.

## 6. How to Add Official Monetag Advertising Scripts

The official **Monetag Vignette Banner** (`data-zone="12547327"`, `https://n6wxm.com/vignette.min.js`) and website verification meta tag (`<meta name="monetag" content="27deb1533474501ac590cf7e7e89ba52">`) are integrated directly in `index.html` so they load **once** on page load and never duplicate across levels or menus.

> **Important Monetag Platform Note:** The standard website **Vignette Banner** manages its own display cadence automatically and does **not** provide a `show_<ZONE_ID>()` Promise or `reward_event_type === 'valued'` reward callback. Monetag's Promise-based SDK (`inAppSettings` and `reward_event_type`) is officially documented for **Monetag Telegram Mini App (TMA)** zones. This app never treats the Vignette Banner as a rewarded ad and never fakes reward confirmation for Skip Level.

To additionally configure a separate supported Monetag Promise SDK zone in **Vercel → Project Settings → Environment Variables**, supply only real values from your dashboard:

```env
VITE_MONETAG_ENABLED=true
VITE_MONETAG_VERIFICATION=YOUR_VERIFICATION_META_CONTENT
VITE_MONETAG_SCRIPT_URL=https://YOUR_OFFICIAL_MONETAG_SCRIPT_URL
VITE_MONETAG_MAIN_ZONE_ID=YOUR_NUMERIC_MAIN_ZONE_ID
# Optional explicit SDK global name (defaults to show_<MAIN_ZONE_ID>)
VITE_MONETAG_SDK_FN=
# Optional separate zone IDs (NEVER use OnClick/Popunder for rewarded ads)
VITE_MONETAG_INTERSTITIAL_ZONE_ID=
VITE_MONETAG_REWARDED_ZONE_ID=
# Optional In-Page Push display zone for menu/end-screen slots
VITE_MONETAG_INPAGE_ZONE_ID=
```

3. Redeploy on Vercel. `vite.config.ts` injects the Monetag verification meta tag into `<head>` only when `VITE_MONETAG_VERIFICATION` is set, and `src/game/ads.ts` injects the official SDK script strictly **once**.

## 7. How the Two Full-Screen Ad Placements Work

1. **Automatic Interstitial (Every 2 Completed Levels)** — `automatic_interstitial`
   - Tracked in LocalStorage (`completedSinceLastAd` & `lastInterstitialEventId`) so refreshing the browser never resets the counter or repeats the same ad.
   - Level 1 complete → no ad. Level 2 complete → In-App Interstitial (`type: 'inApp'`) on the Level Complete screen before starting the next level. Level 3 → no ad. Level 4 → ad.
   - Gameplay inputs and `Next Level` buttons stay paused while the ad runs, and resume normally if it closes, fails, or is blocked by an ad blocker.

2. **Skip Level Advertisement** — `rewarded_skip` / Zone `12547659` (`https://al5sm.com/tag.min.js`)
   - Clicking **SKIP LEVEL** in the **Pause Menu** or **Game Over** screen opens the pure white confirmation dialog and keeps gameplay paused.
   - `al5sm.com/tag.min.js` (Zone `12547659`) is **never** loaded on page load; it is injected strictly **once** only after the player confirms.
   - Because `tag.min.js` does not provide a verified reward-completion callback, loading it shows an honest `"Ad Loaded"` notice and does **not** automatically skip the level. If a separate supported rewarded Monetag SDK zone is configured via env vars, levels unlock **only** when `result?.reward_event_type === 'valued'`.
   - Blocked or failed loads display *"Advertisement unavailable. Please try again later."* with **RETRY** and **CANCEL** buttons.

## Offline Support

A lightweight service worker (`public/sw.js`) caches the app shell on production builds so the game remains playable offline after loading.
