# Lorraine Farm

A browser farming game set on the real street map of **Lorraine, Québec**.
Streets from OpenStreetMap become dirt paths, every house becomes a fenced lot of
tall grass ready to harvest, the rest of town is open pasture, and the town is
surrounded by forest. Autoroute 640 is now a river (with wooden bridges), the
Rivière des Mille Îles runs along the south edge, and in-town woods are open groves.

A few lots hold farm buildings, crop fields and apple orchards from the
Cloverbrook Farm Starter Kit, with cows, horses and hens; deer, foxes, rabbits
and ducks roam wild and run from the farmer.

**Play:** https://truffio.github.io/lorraine-farm/ (works on iPad too)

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
- `src/chunks.js`: renders pixel-art chunks (class map, then palette and 1px outlines), with 3 zoom levels of detail
- `src/assets.js`: all art drawn in code, in a soft 16x16 style inspired by Cozy Lands (trees, decor, farmer)
- `src/input.js`: keyboard, virtual joystick and pinch zoom
- `src/kit.js`: loads the Cloverbrook kit sprites (`Cloverbrook_Farm_Starter_Kit/`) from its manifest
- `src/animals.js`: wild (pixel) and farm (kit) animals, wandering and fleeing
- `src/main.js`: game loop, camera, y-sorted sprites, minimap, HUD
