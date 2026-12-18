// World model built from the baked OSM data: a terrain mask for collision and
// tree placement, a spatial index for chunk rendering, and small queries.
import { hash2 } from './assets.js';

export const CHUNK_M = 64;     // chunk size in metres
const MASK_M = 2;              // mask resolution: metres per mask pixel
const MARGIN = 450;            // mask margin around the town, metres
const TREE_STEP = 4;           // forest tree grid spacing, metres

function bboxOf(p, pad = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i];
    if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1];
  }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}

// Grows a polygon around its centroid: a building footprint becomes a farm lot.
function growLot(p, factor) {
  let cx = 0, cy = 0;
  const n = p.length / 2;
  for (let i = 0; i < p.length; i += 2) { cx += p[i]; cy += p[i + 1]; }
  cx /= n; cy /= n;
  const out = new Array(p.length);
  for (let i = 0; i < p.length; i += 2) {
    out[i] = cx + (p[i] - cx) * factor;
    out[i + 1] = cy + (p[i + 1] - cy) * factor;
  }
  return out;
}

const LOT_BUILDINGS = [
  ['farmhouse', 0.025], ['cow_barn', 0.007], ['horse_stable', 0.005], ['chicken_coop', 0.006],
  ['storage_shed', 0.006], ['dairy', 0.003], ['farm_shop', 0.003], ['ice_cream_stand', 0.002], ['riding_arena', 0.003],
];

export function pointInPoly(x, y, p) {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function tracePath(g, p, close) {
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  if (close) g.closePath();
}

export class World {
  constructor(data, kit) {
    this.kit = kit;
    this.data = data;
    this.boundary = data.boundary;
    // Autoroute 640 becomes a river; its ramps disappear.
    const isHighway = (r) => r.k === 'motorway' || r.k === 'motorway_link';
    this.roads = data.roads.filter((r) => !isHighway(r)).map((r) => ({ ...r, bb: bboxOf(r.p, r.w) }));
    this.water = data.water.map((p) => ({ p, bb: bboxOf(p) }));
    this.streams = data.streams.map((p) => ({ p, w: 2.6, bb: bboxOf(p, 2) }));
    for (const r of data.roads) if (r.k === 'motorway') this.streams.push({ p: r.p, w: 24, river: true, bb: bboxOf(r.p, 14) });
    this.solids = [];
    this.props = [];
    this.farmAnimals = [];
    this.lots = data.lots.map((p, i) => this.planLot(growLot(p, 1.3), i));
    this.woods = data.woods.map((p) => ({ p, bb: bboxOf(p) }));
    this.buildIndex();
    this.buildMask();
  }

  // Decide what a lot holds: open field (most), a kit building, a crop field or an orchard.
  planLot(p, i) {
    const bb = bboxOf(p, 1), lot = { p, bb };
    const w = bb[2] - bb[0] - 2, h = bb[3] - bb[1] - 2, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
    const K = this.kit, r = hash2(i, 0, 77);
    const fits = (id) => K[id].wm < w * 0.95 && K[id].hm * 0.55 < h;
    let acc = 0;
    for (const [id, share] of LOT_BUILDINGS) {
      acc += share;
      if (r < acc) {
        if (!fits(id)) break;
        lot.kind = 'building';
        const foot = cy + K[id].hm * 0.3;
        this.addProp(id, cx, foot, true);
        // a few farm animals and props with some buildings
        const rr = (k) => hash2(i, k, 78);
        const herd = { cow_barn: ['cow', 2], horse_stable: ['horse', 2], riding_arena: ['horse', 1], chicken_coop: ['hen_white', 4] }[id];
        if (herd) for (let k = 0; k < herd[1]; k++)
          this.farmAnimals.push({ id: herd[0] === 'hen_white' && rr(k) < 0.5 ? 'hen_brown' : herd[0], lot, seed: i * 10 + k });
        if ((id === 'cow_barn' || id === 'horse_stable') && w > K[id].wm + 6) this.addProp('water_trough', cx + K[id].wm / 2 + 1.6, foot - 0.5, true);
        if (id === 'farmhouse' && rr(9) < 0.3 && w > K[id].wm + 4) this.addProp('roadside_board', cx - K[id].wm / 2 - 1.2, foot + 0.5, true);
        return lot;
      }
    }
    if (r > 0.83 && r < 0.88 && w > 6 && h > 6) {
      lot.kind = 'field';
      const crops = ['hay_ready', 'strawberry_ready', 'hay_growing', 'strawberry_growing', 'hay_seedling', 'strawberry_seedling', 'soil_empty'];
      const id = crops[Math.floor(hash2(i, 2, 77) * crops.length)];
      const step = K[id].wm * 0.95;
      for (let y = bb[1] + 1 + step; y <= bb[3] - 0.5; y += step * 0.8)
        for (let x = bb[0] + 1 + step / 2; x <= bb[2] - 1; x += step) {
          if (pointInPoly(x - step * 0.45, y - 0.2, p) && pointInPoly(x + step * 0.45, y - 0.2, p) && pointInPoly(x, y - step * 0.7, p))
            this.addProp(id, x, y, false, true);
        }
      return lot;
    }
    if (r >= 0.88 && r < 0.90 && w > 8 && h > 8) {
      lot.kind = 'orchard';
      for (let y = bb[1] + 4.5; y <= bb[3] - 1; y += 4.5)
        for (let x = bb[0] + 3; x <= bb[2] - 2; x += 4.5)
          if (pointInPoly(x, y, p)) this.addProp('apple_tree', x, y, true);
    }
    return lot;
  }

  addProp(id, x, y, solid, crop) {
    const k = this.kit[id];
    const prop = { id, x, y, crop: !!crop, bb: [x - k.wm / 2, y - k.hm, x + k.wm / 2, y] };
    this.props.push(prop);
    if (solid) {
      const big = k.wm > 5;
      this.solids.push({ bb: big ? [x - k.wm * 0.4, y - k.hm * 0.38, x + k.wm * 0.4, y - 0.15] : [x - k.wm * 0.2, y - 0.8, x + k.wm * 0.2, y] });
    }
  }

  buildIndex() {
    this.index = new Map();
    const add = (kind, item) => {
      const [x0, y0, x1, y1] = item.bb;
      for (let cy = Math.floor(y0 / CHUNK_M); cy <= Math.floor(y1 / CHUNK_M); cy++)
        for (let cx = Math.floor(x0 / CHUNK_M); cx <= Math.floor(x1 / CHUNK_M); cx++) {
          const k = cx + ',' + cy;
          let cell = this.index.get(k);
          if (!cell) this.index.set(k, (cell = { roads: [], lots: [], water: [], streams: [], woods: [], solids: [], props: [] }));
          cell[kind].push(item);
        }
    };
    for (const k of ['roads', 'lots', 'water', 'streams', 'woods', 'solids', 'props']) for (const it of this[k]) add(k, it);
  }

  cell(cx, cy) {
    return this.index.get(cx + ',' + cy);
  }

  // Mask channels: R = town (255) / woods (128), G = path, B = water.
  buildMask() {
    const [bx0, by0, bx1, by1] = this.data.bounds;
    this.mx0 = bx0 - MARGIN; this.my0 = by0 - MARGIN;
    this.mw = Math.ceil((bx1 - bx0 + 2 * MARGIN) / MASK_M);
    this.mh = Math.ceil((by1 - by0 + 2 * MARGIN) / MASK_M);
    const c = document.createElement('canvas');
    c.width = this.mw; c.height = this.mh;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillRect(0, 0, this.mw, this.mh);
    g.setTransform(1 / MASK_M, 0, 0, 1 / MASK_M, -this.mx0 / MASK_M, -this.my0 / MASK_M);
    g.beginPath();
    for (const r of this.boundary) tracePath(g, r, true);
    g.fillStyle = '#f00'; g.fill('evenodd');
    g.fillStyle = 'rgb(128,0,0)';
    for (const w of this.woods) { g.beginPath(); tracePath(g, w.p, true); g.fill(); }
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#0f0';
    for (const r of this.roads) { g.lineWidth = r.w; g.beginPath(); tracePath(g, r.p); g.stroke(); }
    g.fillStyle = '#00f'; g.strokeStyle = '#00f';
    for (const w of this.water) { g.beginPath(); tracePath(g, w.p, true); g.fill(); }
    for (const s of this.streams) { g.lineWidth = s.w; g.beginPath(); tracePath(g, s.p); g.stroke(); }
    const px = g.getImageData(0, 0, this.mw, this.mh).data;
    this.mask = new Uint8Array(this.mw * this.mh);
    for (let i = 0, j = 0; j < this.mask.length; i += 4, j++) {
      let v = 0;
      if (px[i] > 192) v |= 1;           // town
      else if (px[i] > 64) v |= 8;       // woods inside town
      if (px[i + 1] > 90) v |= 2;        // path
      if (px[i + 2] > 110) v |= 4;       // water
      this.mask[j] = v;
    }
    this.maskCanvas = c; // reused by the minimap
  }

  sample(x, y) {
    const i = Math.floor((x - this.mx0) / MASK_M), j = Math.floor((y - this.my0) / MASK_M);
    if (i < 0 || j < 0 || i >= this.mw || j >= this.mh) return 0;
    return this.mask[j * this.mw + i];
  }

  walkable(x, y) {
    const cell = this.cell(Math.floor(x / CHUNK_M), Math.floor(y / CHUNK_M));
    if (cell) for (const s of cell.solids) if (x > s.bb[0] && x < s.bb[2] && y > s.bb[1] && y < s.bb[3]) return false;
    const m = this.sample(x, y);
    if (m & 4) return (m & 2) !== 0; // bridges
    return (m & 11) !== 0; // town, path or in-town grove
  }

  onPath(x, y) {
    return (this.sample(x, y) & 2) !== 0;
  }

  // Where wild animals may roam: anything but open water (bridges are fine).
  animalOk(x, y, swims) {
    const m = this.sample(x, y);
    if (swims) return (m & 4) !== 0 && (m & 2) === 0;
    if ((m & 4) && !(m & 2)) return false;
    const cell = this.cell(Math.floor(x / CHUNK_M), Math.floor(y / CHUNK_M));
    if (cell) for (const s of cell.solids) if (x > s.bb[0] && x < s.bb[2] && y > s.bb[1] && y < s.bb[3]) return false;
    return true;
  }

  isForest(x, y) {
    const m = this.sample(x, y);
    return (m & 6) === 0 && (m & 1) === 0;
  }

  // Deterministic forest trees whose foot lies in [x0,x1]x[y0,y1] (metres).
  treesIn(x0, y0, x1, y1) {
    const out = [];
    for (let j = Math.floor(y0 / TREE_STEP); j <= Math.floor(y1 / TREE_STEP); j++)
      for (let i = Math.floor(x0 / TREE_STEP); i <= Math.floor(x1 / TREE_STEP); i++) {
        const h = hash2(i, j, 7);
        if (h > 0.86) continue;
        const grove = (this.sample((i + 0.5) * TREE_STEP, (j + 0.5) * TREE_STEP) & 8) !== 0;
        if (grove && h > 0.22) continue; // woods inside town: open groves, not dense forest
        const x = (i + 0.15 + hash2(i, j, 8) * 0.7) * TREE_STEP;
        const y = (j + 0.15 + hash2(i, j, 9) * 0.7) * TREE_STEP;
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        if (!this.isForest(x, y) || !this.isForest(x, y - 2)) continue;
        out.push({ x, y, v: Math.floor(hash2(i, j, 10) * 9) });
      }
    out.sort((a, b) => a.y - b.y);
    return out;
  }

  // Nearest named path within `maxD` metres of (x, y).
  streetAt(x, y, maxD = 14) {
    const cell = this.cell(Math.floor(x / CHUNK_M), Math.floor(y / CHUNK_M));
    if (!cell) return null;
    let best = null, bestD = maxD * maxD;
    for (const r of cell.roads) {
      if (!r.n) continue;
      const p = r.p;
      for (let i = 0; i < p.length - 2; i += 2) {
        const ax = p[i], ay = p[i + 1], dx = p[i + 2] - ax, dy = p[i + 3] - ay;
        const L = dx * dx + dy * dy;
        const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
        const ex = ax + t * dx - x, ey = ay + t * dy - y, d = ex * ex + ey * ey;
        if (d < bestD) { bestD = d; best = r.n; }
      }
    }
    return best;
  }

  // A path point near the town centre to start on.
  spawnPoint() {
    let best = [0, 0], bestD = Infinity;
    for (const r of this.roads) {
      if (r.k !== 'residential') continue;
      for (let i = 0; i < r.p.length; i += 2) {
        const d = r.p[i] ** 2 + r.p[i + 1] ** 2;
        if (d < bestD) { bestD = d; best = [r.p[i], r.p[i + 1]]; }
      }
    }
    return best;
  }
}
