# Cloverbrook Farm — browser game design and starter assets

This is an original prototype design and art kit, intended for a tablet-first 2D farm game. It is **not yet a playable game**.

## What's included

- `Cloverbrook_Farm_Gameplay_Spec.md`: functional gameplay specification, provisional balance, progression, persistence, offline rules and acceptance scenarios.
- `catalogue.json`: example machine-readable balance data and identifiers for the first implementation; it is a starting point, not executable game logic or a save file.
- `asset_manifest.json`: paths, natural pixel dimensions, suggested render scales, anchors, and source-atlas crop rectangles for each sprite. Paths are relative to this folder.
- `assets/source/`: the original generated sprite sheets for future reference.
- `assets/sprites/`: separately extracted PNG sprites (preserved RGBA alpha), so a browser or game engine can load a single building, animal, product or icon without slicing an atlas at runtime.
- `assets/terrain/`: simple repeatable 128×128 bitmap base terrain tiles, created as neutral map fills.
- `asset_contact_sheet.png`: a quick visual overview of all 47 individual assets.
- `asset_preview.html`: a local static visual sample and catalogue. Open it in a browser after extracting the archive; no server or remote resources needed.
- `art_prompts.txt`: generation prompts for the supplied original artwork.

## Implementation use

A 64 CSS/world-pixel logical tile grid is suggested. Keep world and art pixels separate; scale images proportionally by their manifest's suggestedWorldWidth. Sort standing objects by their ground-contact y coordinate. Align most sprites by bottom-center anchor (0.5,1). Store the ground footprint separately from sprite bounds, and implement touch targets using a padded logical hit area rather than opaque pixels only. Crop sprites align by their soil footprint; UI items use center anchors.

Use the assets with Phaser, PixiJS, Canvas2D, or regular positioned HTML images as desired. The project is not tied to a particular engine. One simple integration pattern is to load `asset_manifest.json` with fetch from a local dev server, preload entries and resolve the IDs used in `catalogue.json`.

Original sheets preserve the generated artwork, while individual PNGs retain native resolution and alpha. These are prototype illustrations rather than precisely matched pixel-art map tiles. Building views are more frontal than strict overhead; exact foot positions, relative scale, art consistency, horizontal/vertical fence variants, multi-direction movement and animation frames are still to be refined during implementation. Source atlas spacing and edges may require production cleanup. The terrain fills are deliberately plain to avoid visual clutter.

Ready bubbles are optional artwork: for accessibility and exact labels, also render actual text and native UI progress bars. Goods with a quantity are represented by one icon plus a numerical count.

## Game content additions

Add a new item, animal, crop, building, recipe or services entry in the catalogue; provide a matching asset ID (or use a placeholder during development). One job engine can handle timed jobs for all production types, and the save should store stable IDs and timestamp fields rather than rendered state.

The initial timer lengths, prices, milestone gates and building pad layout are assumptions for playtesting. Adjust them in the catalogue as needed. For a real game implementation, add schema validation, a save migration version, and tests for idempotent purchases and rewards.

The art was generated with the built-in image generation tool for this game; no existing game artwork is included.
