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

Ads are **disabled by default** so the game runs cleanly with zero fake advertisements.

1. Sign in to your **Monetag** publisher dashboard and add your deployed Vercel domain.
2. Create the official web ad zones you want to use (for example: **In-Page Push**, **OnClick / Popunder**, and/or a supported **Rewarded Interstitial** zone).
3. In **Vercel → Project Settings → Environment Variables**, add:

```env
VITE_MONETAG_ENABLED=true
VITE_MONETAG_SCRIPT_URL=https://YOUR_OFFICIAL_MONETAG_SCRIPT_URL
VITE_MONETAG_INPAGE_ZONE_ID=YOUR_INPAGE_ZONE_ID
VITE_MONETAG_ONCLICK_ZONE_ID=YOUR_ONCLICK_ZONE_ID
VITE_MONETAG_REWARDED_ZONE_ID=YOUR_REWARDED_ZONE_ID
```

4. Redeploy in Vercel so Vite injects those values into the build.
5. `src/game/ads.ts` will safely load your official Monetag script and display placements only on non-gameplay screens (`Main Menu`, `Level Select`, `Game Over`, `Level Completed`).

## 7. How to Configure Skip Level Advertisement Functionality

The **Skip Level** button appears in both the **Pause Menu** and **Game Over** screen:

1. Clicking **SKIP LEVEL** opens the pure white `"Skip This Level?"` confirmation dialog.
2. Clicking **WATCH AD & SKIP** calls `skipAdController.attemptSkip()` -> `monetagAds.showRewardedAd()`.
3. `showRewardedAd()` checks for your configured Monetag rewarded zone SDK function (`window.show_<VITE_MONETAG_REWARDED_ZONE_ID>()`), which resolves only when the ad finishes reliably.
4. **If completed:** The current level is marked **Skipped**, the next level unlocks and saves to LocalStorage, the next level loads immediately, and `"LEVEL SKIPPED!"` appears.
5. **If unconfigured, blocked, or failed:** No level is skipped, and the dialog displays `"Advertisement unavailable. Please try again later."` with **Retry** and **Cancel** buttons.

*(If your Monetag publisher account does not currently have a rewarded format with a reliable completion callback, keep `VITE_MONETAG_REWARDED_ZONE_ID` empty so players are never falsely rewarded.)*

## Offline Support

A lightweight service worker (`public/sw.js`) caches the app shell on production builds so the game remains playable offline after loading.
