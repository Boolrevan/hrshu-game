# for hrshuu ♡

A small pixel-art story game (retro desktop landing → side-scrolling scenes).

## Play
Open `index.html` through any static server, or the GitHub Pages link.
- Desktop: ← → / A D to walk, Space / Enter to talk & continue.
- Phone: hold ◀ ▶ to walk, tap ♡ to interact, tap the window to continue.

## Edit the story
Everything you write lives in **`story.js`**: scenes, dialogue, choices, the landing question, the ending, and the desktop pop-ups. Comments at the top explain each field.

## Files
- `index.html` – page + retro desktop UI
- `style.css` – Win95-style windows, taskbar, mobile controls
- `ui.js` – typewriter dialogue + choice buttons
- `game.js` – Phaser 3 engine: walking, animation, camera, hotspots, scene changes
- `assets/` – backgrounds (`bg_*.jpg`), sprite sheets (`him.png` 4×97px, `her.png` 4×86px), icons, cursor
- `lib/phaser.min.js` – Phaser 3.80.1 (MIT)
- `fonts/VT323.ttf` – VT323 (OFL)

## Adding a new place
1. Put a 1376×768 background in `assets/` as `bg_name.jpg`.
2. Add a block to `SCENES` in `story.js` (copy an existing one), set `groundY` to where feet touch the floor.
3. Point a choice's `goto` at it.
