# HALO DRIFT

You are a ball of light circling a glowing core. **Hold to drift out, release to fall back in.**
A one-finger neon arcade game with 30–90 second runs. Every graphic is drawn in code and every sound is synthesized with the Web Audio API — there isn't a single image or audio file.

## How to play
- The ball orbits the core on its own. You only control the **radius**:
  - **Hold the screen** → drift to the outer orbit.
  - **Release** → fall back to the inner orbit.
- **Red arcs** appear on the inner or outer track (a flashing outline warns you first). Switch to the free track.
- After 11 seconds, **red shards** fly in from the edges toward the core; an arrow on the edge shows where they will come from.
- Collect **golden orbs**. Grab them in quick succession to grow your combo multiplier (up to x5).
- 8 orbs fill the ring around the core → **NOVA**: every hazard on screen explodes.
- Dodge a hazard by a hair to earn a **CLOSE!** bonus.
- On desktop the Space key works too.
- **Language:** Türkçe / English. Switch with the **TR | EN** toggle in the top-right of the menu; your choice is saved. On first launch it follows the device language (English unless it is Turkish).

## Running locally
Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

Other commands:

```bash
npm run build     # type-checks with tsc --noEmit, then builds to dist/
npm run preview   # serves the production build
```

The `dist/` folder is plain static files, so it can be hosted anywhere (GitHub Pages, Netlify, any web server).

## Testing on a phone
1. Make sure your computer and phone are on the **same Wi-Fi** network.
2. Start the dev server exposed to the network:

   ```bash
   npm run dev -- --host
   ```

3. The terminal prints a line like `Network: http://192.168.x.x:5173/`. Open that address in your phone's browser.
   (If it doesn't show up, find your computer's IP with `ipconfig` → "IPv4 Address".)
4. If Windows Firewall asks, allow access on private networks.
5. For the best experience use the fullscreen button in the menu (Android). On iPhone, use Safari → Share → **Add to Home Screen** to launch it full screen like an app.

## Project structure
```
index.html              mobile viewport/meta tags, scroll & zoom blocking
src/main.ts             Phaser game config (720x1280, Scale.FIT + autoCenter)
src/config.ts           ALL balance values (speeds, spawn timings, difficulty curve, scoring)
src/scenes/             Boot, Menu, Game, GameOver
src/objects/            Background (parallax), Button / IconButton
src/audio/Sfx.ts        Web Audio sound effects + procedural music
src/i18n.ts             TR/EN strings (new language = one new key)
src/utils/              localStorage (best score, sound setting), mobile guards
GDD.md                  game design document, balance notes, assumptions (Turkish)
```

## Tech
Phaser 3.90 · TypeScript · Vite
