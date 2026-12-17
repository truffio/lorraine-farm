# Lorraine Farm

A browser farming game set on the real street map of **Lorraine, Québec**.
Streets from OpenStreetMap become dirt paths, every house becomes a fenced lot of
tall grass ready to harvest, the rest of town is open pasture, and the town is
surrounded by forest.

**Play:** run it locally (below), or turn on GitHub Pages (Settings → Pages → `main` / root) to play from an iPad.

## Controls
- **Keyboard:** Arrows / WASD to walk, Shift to run, `+` / `-` (or mouse wheel) to zoom
- **iPad / touch:** drag anywhere to walk (push the stick to the edge to run), pinch to zoom, or use the + / − buttons

## Run locally
No build step and no dependencies:

```
node tools/serve.mjs        # http://localhost:8080
```

## Map data
`data/lorraine.json` is baked from OpenStreetMap by `node tools/fetch-osm.mjs`
(roads, buildings, water and woods inside the Lorraine boundary, projected to metres).
Re-run it to refresh the map.

Map data © OpenStreetMap contributors, available under the ODbL.

## Code
- `src/world.js`: OSM data to world: terrain mask (collision, forest), spatial index
- `src/chunks.js`: renders the world in cached 64 m chunks
- `src/assets.js`: all art drawn in code (grass, paths, fields, trees, farmer sprite)
- `src/input.js`: keyboard, virtual joystick and pinch zoom
- `src/main.js`: game loop, camera, minimap, HUD
