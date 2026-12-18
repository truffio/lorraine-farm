// Loads the Cloverbrook Farm Starter Kit sprites (painted art) listed in its manifest,
// and prepares smaller copies so drawing far-zoomed views stays fast and smooth.
export const KIT_DIR = 'Cloverbrook_Farm_Starter_Kit/cloverbrook_starter/';
export const M_PER_TILE = 2.8; // the kit's 64px logical tile, in metres

const WANTED = [
  'farmhouse', 'chicken_coop', 'cow_barn', 'horse_stable', 'dairy', 'ice_cream_stand', 'farm_shop',
  'riding_arena', 'storage_shed', 'apple_tree', 'water_trough', 'hay_rack', 'roadside_board',
  'cow', 'horse', 'hen_white', 'hen_brown',
  'soil_empty', 'hay_seedling', 'hay_growing', 'hay_ready',
  'strawberry_seedling', 'strawberry_growing', 'strawberry_ready',
];

function mips(img) {
  const out = [img];
  let src = img, w = img.width, h = img.height;
  while (w > 24) {
    w = Math.round(w / 2); h = Math.round(h / 2);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, w, h);
    out.push(c); src = c;
  }
  return out;
}

export async function loadKit() {
  const manifest = await (await fetch(KIT_DIR + 'asset_manifest.json')).json();
  const kit = {};
  await Promise.all(WANTED.map(async (id) => {
    const a = manifest.assets[id];
    const img = new Image();
    img.src = KIT_DIR + a.path;
    await img.decode();
    const wm = (a.suggestedWorldWidth / manifest.tileSizeWorldPx) * M_PER_TILE;
    kit[id] = { id, levels: mips(img), wm, hm: (wm * img.height) / img.width, anchor: a.anchor };
  }));
  return kit;
}

// Best pre-scaled copy for a target on-screen width.
export function pick(sprite, screenW) {
  const L = sprite.levels;
  let i = 0;
  while (i + 1 < L.length && L[i + 1].width >= screenW) i++;
  return L[i];
}
