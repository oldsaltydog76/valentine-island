# Valentine Island

A small, standalone island game for a four-year-old. It follows the bright, friendly, no-fail feel of Donny's Life, while keeping its own world, app entry point, assets, and project configuration.

## Run

Open `index.html` in a browser. The game and its Three.js library are bundled locally, so it works without a network connection.

## Controls

| Key | Action |
|---|---|
| Up / Down or W / S | Walk forward / back |
| Left / Right or A / D | Turn |
| Space | Jump |
| Enter or E | Play, ride, get in / out |
| Shift | Run |

Touch controls appear on phones and tablets.

## Island

- **Town hub:** A fountain and four little houses.
- **Petting zoo:** A bunny, sheep, and pig react when Donny visits.
- **Forest:** Friendly little cupids flutter between the trees.
- **Carnival:** Butterfly flyers and a gently swinging boat run short, automatic rides.
- **Heart balloon:** A fixed, slow tour goes around the island and returns to the launch clearing.
- **Vehicles:** A little car and a tractor can be driven around the island paths.

There are no timers, scores, or failure states. Paths and movement stay inside one small, walkable island.

## Project layout

- `index.html` contains the app shell and loads scripts in order.
- `js/core.js` owns the app namespace and shared geometry, interaction, and ride helpers.
- `js/world.js`, `js/activities.js`, and `js/vehicles.js` each build one focused part of the world.
- `js/main.js` owns input, movement, camera, and the frame loop.
- `lib/three.min.js` is the locally bundled Three.js r150 build (MIT).

The app is independent today. Shared code or a launcher can be considered later without making this game depend on Donny's Life.
