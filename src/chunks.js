// Renders the world into cached square chunk canvases, pixel-art style.
// Terrain is first rasterised into a class map (forest/grass/lot/water/path), then each
// pixel is painted from a small palette with crisp 1px outlines where classes meet.
// Zoomed out, coarser levels of detail cover 2x2 or 4x4 times more ground per chunk.
import { CHUNK_M, tracePath } from './world.js';
import { hash2, PAL_T } from './assets.js';

export const PXM = 6;                    // art pixels per metre at full detail
export const CHUNK_PX = CHUNK_M * PXM;   // 384
const PAD = 3;
const MAX_CACHE = 140;
const FOREST = 0, GRASS = 1, LOT = 2, WATER = 3, PATH = 4, SOIL = 5;
const CLASS_RGB = [[0, 0, 0], [255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 255], [255, 0, 255]];
const SOIL_C = ['#b9784a', '#9c5f39', '#cf9466', '#7e4a2c'].map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const PLANK = [[176, 122, 72], [138, 90, 52], [201, 149, 96]];

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const P = Object.fromEntries(Object.entries(PAL_T).map(([k, v]) => [k, Array.isArray(v) ? v.map(hex) : hex(v)]));

export class ChunkRenderer {
  constructor(world, trees, decor) {
    this.world = world; this.trees = trees; this.decor = decor;
    this.cache = new Map();
    this.tick = 0;
    this.frameTick = 0;
    const S = CHUNK_PX + 2 * PAD;
    this.cls = document.createElement('canvas');
    this.cls.width = this.cls.height = S;
    this.cg = this.cls.getContext('2d', { willReadFrequently: true });
    this.classes = new Uint8Array(S * S);
  }

  beginFrame() { this.frameTick = this.tick + 1; }

  get(L, cx, cy, allowBuild) {
    const k = L + ':' + cx + ',' + cy;
    const e = this.cache.get(k);
    if (e) { e.t = ++this.tick; return e.c; }
    if (!allowBuild) return null;
    const c = this.render(L, cx, cy);
    this.cache.set(k, { c, t: ++this.tick });
    // evict least recently used, but never anything drawn this frame
    while (this.cache.size > MAX_CACHE) {
      let oldK = null, oldT = Infinity;
      for (const [kk, v] of this.cache) if (v.t < oldT && v.t < this.frameTick) { oldT = v.t; oldK = kk; }
      if (oldK === null) break;
      this.cache.delete(oldK);
    }
    return c;
  }

  // Gather features from every index cell this chunk covers (deduplicated).
  features(L, cx, cy) {
    const n = 1 << L, out = { roads: new Set(), lots: new Set(), water: new Set(), streams: new Set(), woods: new Set() };
    for (let j = cy * n - 1; j <= cy * n + n; j++)
      for (let i = cx * n - 1; i <= cx * n + n; i++) {
        const c = this.world.cell(i, j);
        if (c) for (const k in out) for (const it of c[k]) out[k].add(it);
      }
    return out;
  }

  render(L, cx, cy) {
    const W = this.world, f = 1 << L, ppm = PXM / f, M = CHUNK_M * f;
    const x0 = cx * M, y0 = cy * M, x1 = x0 + M, y1 = y0 + M;
    const F = this.features(L, cx, cy);
    const S = CHUNK_PX + 2 * PAD;

    // 1. class map, with a small pad so outlines are continuous across chunk seams
    const g = this.cg;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    g.setTransform(ppm, 0, 0, ppm, PAD - x0 * ppm, PAD - y0 * ppm);
    g.beginPath(); for (const r of W.boundary) tracePath(g, r, true);
    g.fillStyle = '#f00'; g.fill('evenodd');
    g.fillStyle = '#0f0';
    for (const l of F.lots) { g.beginPath(); tracePath(g, l.p, true); g.fill(); }
    g.fillStyle = '#f0f';
    for (const l of F.lots) if (l.kind === 'field') { g.beginPath(); tracePath(g, l.p, true); g.fill(); }
    g.fillStyle = '#00f'; g.strokeStyle = '#00f'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const w of F.water) { g.beginPath(); tracePath(g, w.p, true); g.fill(); }
    for (const s of F.streams) { g.lineWidth = s.w; g.beginPath(); tracePath(g, s.p); g.stroke(); }
    g.strokeStyle = '#fff';
    for (const r of F.roads) { g.lineWidth = r.w; g.beginPath(); tracePath(g, r.p); g.stroke(); }
    const src = g.getImageData(0, 0, S, S).data, cls = this.classes;
    for (let i = 0, p = 0; p < cls.length; i += 4, p++) {
      const r = src[i], gg = src[i + 1], b = src[i + 2];
      let best = 0, bd = Infinity;
      for (let k = 0; k < 6; k++) {
        const c = CLASS_RGB[k], d = (r - c[0]) ** 2 + (gg - c[1]) ** 2 + (b - c[2]) ** 2;
        if (d < bd) { bd = d; best = k; }
      }
      cls[p] = best;
    }

    // 2. paint pixels
    const out = document.createElement('canvas');
    out.width = out.height = CHUNK_PX;
    const o = out.getContext('2d');
    const img = o.createImageData(CHUNK_PX, CHUNK_PX), d = img.data;
    const gx0 = cx * CHUNK_PX, gy0 = cy * CHUNK_PX;
    const at = (x, y) => cls[(y + PAD) * S + x + PAD];
    for (let y = 0; y < CHUNK_PX; y++) {
      const gy = gy0 + y;
      for (let x = 0; x < CHUNK_PX; x++) {
        const c = at(x, y), gx = gx0 + x;
        const u = at(x, y - 1), dn = at(x, y + 1), l = at(x - 1, y), r = at(x + 1, y);
        const h = hash2(gx, gy, L);
        let col;
        if (c === PATH && (W.sample((gx + 0.5) / ppm, (gy + 0.5) / ppm) & 4)) {
          // wooden bridge over water: planks across, dark rails on the sides
          if (u !== PATH || dn !== PATH || l !== PATH || r !== PATH) col = P.pathEdge;
          else col = (gy >> L) % 4 === 0 ? PLANK[1] : h < 0.05 ? PLANK[2] : PLANK[0];
        } else if (c === PATH) {
          if (u !== PATH || dn !== PATH || l !== PATH || r !== PATH) col = P.pathEdge;
          else if (at(x, y - 2) !== PATH || (f === 1 && at(x, y - 3) !== PATH)) col = P.pathShade;
          else col = h < 0.025 ? P.path[1] : h < 0.04 ? P.path[2] : P.path[0];
        } else if (c === WATER) {
          if (u !== WATER || dn !== WATER || l !== WATER || r !== WATER) col = P.waterEdge;
          else col = h < 0.012 ? P.water[2] : h < 0.05 ? P.water[1] : P.water[0];
        } else if (c === SOIL) {
          if (u !== SOIL || dn !== SOIL || l !== SOIL || r !== SOIL) col = SOIL_C[3];
          else col = (gy >> L) % 5 === 0 ? SOIL_C[1] : (gy >> L) % 5 === 1 ? SOIL_C[2] : SOIL_C[0];
        } else if (c === FOREST) {
          if ((u === GRASS || dn === GRASS || l === GRASS || r === GRASS) && f === 1) col = P.townEdge;
          else col = h < 0.06 ? P.forest[1] : h < 0.08 ? P.forest[2] : P.forest[0];
        } else {
          const near = (k) => u === k || dn === k || l === k || r === k;
          if (near(PATH) || near(WATER)) col = P.grassEdge;
          else if (c === LOT) col = (gy >> L) % 6 === 0 ? P.lot[1] : h < 0.05 ? P.lot[2] : P.lot[0];
          else if (u === PATH || at(x, y - 2) === PATH) col = P.grassRim;
          else col = h < 0.03 ? P.grass[1] : h < 0.05 ? P.grass[2] : P.grass[0];
        }
        const q = (y * CHUNK_PX + x) * 4;
        d[q] = col[0]; d[q + 1] = col[1]; d[q + 2] = col[2]; d[q + 3] = 255;
      }
    }
    o.putImageData(img, 0, 0);
    o.imageSmoothingEnabled = false;
    const toPx = (wx, wy) => [Math.round((wx - x0) * ppm), Math.round((wy - y0) * ppm)];

    // 3. decor on grass and forest floor (full and half detail only)
    if (L <= 1) {
      const step = 2.2 * f, D = this.decor;
      for (let j = Math.floor(y0 / step); j < Math.ceil(y1 / step); j++)
        for (let i = Math.floor(x0 / step); i < Math.ceil(x1 / step); i++) {
          const hh = hash2(i, j, 30 + L);
          if (hh > 0.07) continue;
          const wx = (i + hash2(i, j, 4)) * step, wy = (j + hash2(i, j, 5)) * step;
          const [px, py] = toPx(wx, wy);
          if (px < 0 || py < 0 || px >= CHUNK_PX || py >= CHUNK_PX) continue;
          const c = at(px, py);
          let set;
          if (c === GRASS) set = D.grass; else if (c === FOREST && hh < 0.03) set = D.forest; else continue;
          const s = set[Math.floor(hash2(i, j, 6) * set.length)];
          o.drawImage(s, px - (s.width >> 1) / f, py - s.height / f, s.width / f, s.height / f);
        }
    }

    // 4. fences around lots: rails plus posts at corners and every few metres
    if (L <= 1) {
      const lots = [...F.lots];
      const postEvery = 2.6;
      o.fillStyle = '#8a5530';
      for (const lot of lots) {
        const p = lot.p;
        for (let i = 0; i < p.length - 2; i += 2) {
          const [ax, ay] = toPx(p[i], p[i + 1]), [bx, by] = toPx(p[i + 2], p[i + 3]);
          const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
          for (let s = 0; s <= n; s++) {
            const x = Math.round(ax + ((bx - ax) * s) / (n || 1)), y = Math.round(ay + ((by - ay) * s) / (n || 1));
            o.fillStyle = '#5e3a22'; o.fillRect(x, y - 2, 1, 1);
            o.fillStyle = '#c58a4f'; o.fillRect(x, y - 1, 1, 1);
          }
        }
      }
      const pw = f === 1 ? 3 : 2, ph = f === 1 ? 5 : 3;
      for (const lot of lots) {
        const p = lot.p;
        for (let i = 0; i < p.length - 2; i += 2) {
          const len = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
          const k = Math.max(1, Math.round(len / postEvery));
          for (let s = 0; s < k; s++) {
            const [x, y] = toPx(p[i] + ((p[i + 2] - p[i]) * s) / k, p[i + 1] + ((p[i + 3] - p[i + 1]) * s) / k);
            o.fillStyle = '#5e3a22'; o.fillRect(x - 2, y - ph - 1, pw + 2, ph + 2);
            o.fillStyle = '#c58a4f'; o.fillRect(x - 1, y - ph, pw, ph);
            o.fillStyle = '#e0a96a'; o.fillRect(x - 1, y - ph, pw, 1);
          }
        }
      }
    }

    // 5. forest trees, y-sorted; include neighbours whose canopy reaches in
    for (const t of W.treesIn(x0 - 4, y0 - 1, x1 + 4, y1 + 9)) {
      const s = this.trees[t.v];
      const [px, py] = toPx(t.x, t.y);
      o.drawImage(s, px - Math.round(s.width / 2 / f), py - Math.round((s.height - 2) / f), s.width / f, s.height / f);
    }
    return out;
  }
}
