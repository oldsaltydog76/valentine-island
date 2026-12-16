# Valentine Island

A small, cosy 3D island game for a four-year-old. It's keyboard and touch friendly, runs offline in the browser, and has no way to fail.

The engine and island are ported from Donny's Life (same island size and features). Valentine's own theme and content are still to come.

## Run

- `npm run dev` serves the folder at http://localhost:8000 (needs Python 3), then open that address.
- Or open `index.html` directly in a browser. The game and its Three.js library are bundled locally, so it works without a network connection.

The first key press or tap starts the game.

## Controls

| Key | Action |
|---|---|
| Up / Down or W / S | Walk forward / back |
| Left / Right or A / D | Turn |
| Shift | Run |
| Space | Jump (honks the horn in a car) |
| Enter | Play, ride, get in / out |
| H | Grown-up key: back home |
| M | Music on / off |
| N | Grown-up key: day / cosy moonlit night |
| Ctrl+Q | Grown-up key: quit |

Touch controls appear on phones and tablets.

## Project layout

- `index.html` is the app shell and loads the scripts in order.
- `js/core.js` holds shared shapes, collision, ground heights, interactables and effects, all on `window.G`.
- `js/world.js`, `js/village.js`, `js/park.js`, `js/farm.js`, `js/forest.js`, `js/beach.js`, `js/nature.js` build the island areas.
- `js/vehicles.js`, `js/horse.js`, `js/train.js` are the rides.
- `js/player.js`, `js/camera.js`, `js/input.js`, `js/audio.js`, `js/daynight.js`, `js/hud.js`, `js/stars.js`, `js/main.js` handle Donny (the player character), camera, input, sound, day/night, the HUD and the main loop.
- `lib/three.min.js` is the locally bundled Three.js r150 build (MIT).
