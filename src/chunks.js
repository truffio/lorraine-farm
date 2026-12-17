// Renders the world into cached square chunk canvases.
import { CHUNK_M, tracePath } from './world.js';
import { hash2 } from './assets.js';

export const PXM = 6;                    // chunk pixels per metre
export const CHUNK_PX = CHUNK_M * PXM;   // 384
const MAX_CACHE = 90;

export class ChunkRenderer {
  constructor(world, tiles, trees, decor) {
    this.world = world; this.trees = trees; this.decor = decor;
    this.cache = new Map();
    this.tick = 0;
    const scratch = document.createElement('canvas').getContext('2d');
    this.pat = {};
    const m = new DOMMatrix().scaleSelf(1 / PXM, 1 / PXM);
    for (const [k, c] of Object.entries(tiles)) {
      const p = scratch.createPattern(c, 'repeat');
      p.setTransform(m); // patterns stay in pixel units while drawing in metres
      this.pat[k] = p;
    }
  }

  get(cx, cy, allowBuild) {
    const k = cx + ',' + cy;
    let e = this.cache.get(k);
    if (e) { e.t = ++this.tick; return e.c; }
    if (!allowBuild) return null;
    const c = this.render(cx, cy);
    this.cache.set(k, { c, t: ++this.tick });
    if (this.cache.size > MAX_CACHE) {
      let oldK, oldT = Infinity;
      for (const [kk, v] of this.cache) if (v.t < oldT) { oldT = v.t; oldK = kk; }
      this.cache.delete(oldK);
    }
    return c;
  }

  render(cx, cy) {
    const W = this.world, P = this.pat;
    const c = document.createElement('canvas');
    c.width = c.height = CHUNK_PX;
    const g = c.getContext('2d');
    const ox = cx * CHUNK_PX, oy = cy * CHUNK_PX;
    const x0 = cx * CHUNK_M, y0 = cy * CHUNK_M, x1 = x0 + CHUNK_M, y1 = y0 + CHUNK_M;
    const metres = () => g.setTransform(PXM, 0, 0, PXM, -ox, -oy);
    const pixels = () => g.setTransform(1, 0, 0, 1, -ox, -oy);
    const cell = W.cell(cx, cy) || { roads: [], lots: [], water: [], streams: [], woods: [] };
    metres();

    // 1. forest floor everywhere, pasture inside the town boundary
    g.fillStyle = P.forest; g.fillRect(x0, y0, CHUNK_M, CHUNK_M);
    g.save();
    g.beginPath();
    for (const r of W.boundary) tracePath(g, r, true);
    g.clip('evenodd');
    g.fillStyle = P.grass; g.fillRect(x0, y0, CHUNK_M, CHUNK_M);
    g.restore();
    g.fillStyle = P.forest;
    for (const w of cell.woods) { g.beginPath(); tracePath(g, w.p, true); g.fill(); }

    // 2. meadow decor (drawn first so lots, water and paths cover it)
    pixels();
    const D = this.decor, step = 3;
    for (let j = Math.floor(y0 / step); j < Math.ceil(y1 / step); j++)
      for (let i = Math.floor(x0 / step); i < Math.ceil(x1 / step); i++) {
        const h = hash2(i, j, 3);
        if (h > 0.11) continue;
        const x = (i + hash2(i, j, 4)) * step, y = (j + hash2(i, j, 5)) * step;
        if ((W.sample(x, y) & 15) !== 1) continue;
        const img = h < 0.06 ? D.tuft : h < 0.085 ? D.flowers[Math.floor(hash2(i, j, 6) * 3)] : h < 0.1 ? D.bush : D.rock;
        g.drawImage(img, Math.round(x * PXM - img.width / 2), Math.round(y * PXM - img.height));
      }

    // 3. lots: fields of tall grass with rope and corner stakes
    metres();
    for (const l of cell.lots) {
      g.beginPath(); tracePath(g, l.p, true);
      g.fillStyle = P.field; g.fill();
      g.strokeStyle = 'rgba(60,80,20,0.35)'; g.lineWidth = 0.5; g.stroke();
    }
    g.setLineDash([0.9, 0.5]);
    g.strokeStyle = '#a07a4a'; g.lineWidth = 0.18;
    for (const l of cell.lots) { g.beginPath(); tracePath(g, l.p, true); g.stroke(); }
    g.setLineDash([]);
    for (const l of cell.lots) {
      const p = l.p;
      for (let i = 0; i < p.length - 2; i += 2) {
        g.fillStyle = '#5c3d22'; g.fillRect(p[i] - 0.3, p[i + 1] - 0.6, 0.6, 0.9);
        g.fillStyle = '#8a6239'; g.fillRect(p[i] - 0.3, p[i + 1] - 0.6, 0.6, 0.25);
      }
    }

    // 4. water
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const w of cell.water) {
      g.beginPath(); tracePath(g, w.p, true);
      g.strokeStyle = '#3d7099'; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = P.water; g.fill();
    }
    for (const s of cell.streams) {
      g.beginPath(); tracePath(g, s.p);
      g.strokeStyle = '#3d7099'; g.lineWidth = 3.6; g.stroke();
      g.strokeStyle = P.water; g.lineWidth = 2.6; g.stroke();
    }

    // 5. paths: worn grass verge, dirt, and a grass strip between cart tracks
    const roads = cell.roads;
    g.strokeStyle = 'rgba(96,120,52,0.75)';
    for (const r of roads) { g.lineWidth = r.w + 1.4; g.beginPath(); tracePath(g, r.p); g.stroke(); }
    g.strokeStyle = '#9a7048';
    for (const r of roads) { g.lineWidth = r.w + 0.3; g.beginPath(); tracePath(g, r.p); g.stroke(); }
    g.strokeStyle = P.dirt;
    for (const r of roads) { g.lineWidth = r.w; g.beginPath(); tracePath(g, r.p); g.stroke(); }
    g.strokeStyle = P.grass;
    for (const r of roads) {
      if (r.w < 6) continue;
      g.lineWidth = r.w * 0.16; g.beginPath(); tracePath(g, r.p); g.stroke();
    }

    // 6. forest trees, y-sorted; include neighbours whose canopy reaches in
    pixels();
    for (const t of W.treesIn(x0 - 4, y0 - 1, x1 + 4, y1 + 11)) {
      const img = this.trees[t.v];
      g.drawImage(img, Math.round(t.x * PXM - img.width / 2), Math.round(t.y * PXM - img.height + 4));
    }
    return c;
  }
}
