# PinchFit Lab

A touch-first mini game that measures how accurately children can pinch and zoom. Each round shows a playful outline (bubble, marshmallow square, kite, mountain). Players pinch the colorful shape so it lines up with the outline — the closer the scale, the higher the score.

## Features

- Multi-touch pinch handling (Pointer Events) with trackpad fallback (`Ctrl + scroll`).
- Ten handcrafted shape puzzles (bubble, square, diamond, capsule, star, and more).
- Difficulty presets (Calm, Focus, Expert) that widen or tighten the tolerance window.
- Real-time feedback for scale difference, closeness percentage, and completion time.
- Friendly visuals with clear instructions for educators or facilitators.

## Requirements

- Node.js ≥ 18 (or the newest LTS).
- npm ≥ 9.
- A touch-enabled device for the best experience (trackpads work in a pinch).

## Getting started

```powershell
npm install
npm run dev
```

Leave this command running; the game is only available while the Vite dev server is active.

### Testing on another device (tablet/phone)

If your touch device isn’t the same machine that’s running the dev server, expose Vite on your local network:

```powershell
npm run dev -- --host 0.0.0.0 --port 5173
```

Then open the **Network** URL that Vite prints (for example `http://192.168.1.42:5173`) on the tablet/phone while both devices share the same Wi‑Fi.

## Testing

The helper logic (tolerance checks, level cycling, etc.) is covered with Vitest:

```powershell
npm test
```

## Building for deployment

```powershell
npm run build
```

The production bundle lands in `dist/` and can be served with `npm run preview`.

## Sharing your game (hosting)

The project is preconfigured for **GitHub Pages** auto-deploy via GitHub Actions. Three quick paths to a public link:

### Option A — GitHub Pages (recommended, free, permanent)

1. Create a new public GitHub repo (any name, e.g. `pinchgame`).
2. Push this project to it:
   ```powershell
   git remote add origin https://github.com/<your-user>/<repo>.git
   git push -u origin main
   ```
3. In the repo on github.com, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
4. The workflow in `.github/workflows/deploy.yml` builds and publishes on every push to `main`.
5. Your shareable URL: `https://<your-user>.github.io/<repo>/`

The Vite `base` path is picked up automatically from the repo name via `BASE_PATH` in the workflow.

### Option B — Netlify Drop (no account, drag-and-drop)

1. Run `npm run build` locally.
2. Open https://app.netlify.com/drop and drag the `dist/` folder onto the page.
3. You get an instant public URL.

### Option C — Vercel CLI (one command)

```powershell
npx vercel --prod
```

Sign in once when prompted; subsequent deploys are a single command.

## Gameplay tips

- Two-finger pinch to resize the colorful shape.
- Watch the “Δ scale” badge—keep adjusting until it turns green.
- Trackpad users can hold **Ctrl** and scroll up/down to zoom.
- Use **Reset shape** to restart a round or jump between challenges.
- Tap the difficulty chips to widen (Calm) or shrink (Expert) the allowed outline.
