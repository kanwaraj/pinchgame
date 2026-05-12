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

## Gameplay tips

- Two-finger pinch to resize the colorful shape.
- Watch the “Δ scale” badge—keep adjusting until it turns green.
- Trackpad users can hold **Ctrl** and scroll up/down to zoom.
- Use **Reset shape** to restart a round or jump between challenges.
- Tap the difficulty chips to widen (Calm) or shrink (Expert) the allowed outline.
