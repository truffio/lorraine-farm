// Procedurally generated art: ground patterns, trees, decor and the farmer sprite.
// Everything is drawn into small canvases at startup; no image files needed.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic hash of an integer cell -> [0,1)
export function hash2(i, j, s = 0) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Terrain palette (Cozy Lands-like: soft greens, warm tan dirt, teal water)
export const PAL_T = {
  forest: ['#5e9a45', '#548d3e', '#67a54b'],
  grass: ['#96c85a', '#8bbd52', '#a3d266'],
  grassEdge: '#4f8c3a', grassRim: '#b6df78', townEdge: '#4a8237',
  lot: ['#b4d36b', '#a6c65f', '#d6d07a'],
  path: ['#e5ab72', '#d4955c', '#f0c693'], pathEdge: '#a8633f', pathShade: '#cf9360',
  water: ['#7fcbd4', '#9adbe0', '#bcecef'], waterEdge: '#4f9bb3',
};

// Pixel-filled disc (crisp, no anti-aliasing).
function blob(g, cx, cy, rx, ry, color) {
  ry = ry ?? rx;
  g.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
  }
}

// Adds a 1px outline around every opaque pixel, like hand-made pixel art.
export function outline(c, color) {
  const g = c.getContext('2d');
  const { width: w, height: h } = c;
  const d = g.getImageData(0, 0, w, h).data;
  const a = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 40;
  g.fillStyle = color;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) g.fillRect(x, y, 1, 1);
  return c;
}

// ---- Trees --------------------------------------------------------------
// Each tree sprite has its foot (trunk base) at bottom-centre, 2px above the bottom edge.

const LEAF = {
  green: { o: '#2b4a2c', d: '#3e7a3a', m: '#5c9e45', l: '#86c255', h: '#b2de6e' },
  pine: { o: '#253f2c', d: '#2f6640', m: '#448a4c', l: '#68ad5a', h: '#97d07a' },
  orange: { o: '#6b3a22', d: '#c4652f', m: '#e58c3a', l: '#f5b356', h: '#fbd88a' },
  yellow: { o: '#6b5222', d: '#c9a13a', m: '#e6c24f', l: '#f5dc76', h: '#fdf0a8' },
};
const TRUNK = { o: '#4a2e1c', m: '#8a5a36', l: '#a8744a' };

function shadow(g, cx, y, rx) {
  blob(g, cx, y, rx, 2, 'rgba(38,70,30,0.35)');
}

function conifer(seed, P, tall) {
  const W = 30, H = tall ? 50 : 42;
  const c = canvas(W, H), g = c.getContext('2d'), r = rng(seed);
  const base = H - 3, cx = 15;
  const body = canvas(W, H), b = body.getContext('2d');
  b.fillStyle = TRUNK.m; b.fillRect(cx - 2, base - 6, 4, 6);
  b.fillStyle = TRUNK.l; b.fillRect(cx - 2, base - 6, 1, 6);
  const tiers = tall ? 4 : 3, top = 2, bottom = base - 5;
  const th = (bottom - top) / tiers;
  for (let t = 0; t < tiers; t++) {
    const y0 = Math.round(top + t * th * 0.82), y1 = Math.round(top + (t + 1) * th + 1);
    const maxHalf = 5 + (t + 1) * (tall ? 2.2 : 2.8);
    for (let y = y0; y <= y1; y++) {
      const k = (y - y0) / (y1 - y0);
      const half = Math.round(2 + (maxHalf - 2) * Math.sqrt(k) - (k > 0.85 ? (k - 0.85) * 12 : 0));
      b.fillStyle = P.m; b.fillRect(cx - half, y, half * 2 + 1, 1);
      b.fillStyle = P.d; b.fillRect(cx + Math.ceil(half * 0.25), y, Math.floor(half * 0.75) + 1, 1);
      b.fillStyle = P.l; b.fillRect(cx - half, y, Math.max(1, Math.round(half * 0.45)), 1);
      if (k > 0.85) { b.fillStyle = P.d; b.fillRect(cx - half, y, half * 2 + 1, 1); }
    }
    b.fillStyle = P.h;
    for (let i = 0; i < 3; i++) b.fillRect(cx - 3 - Math.floor(r() * 4), y0 + 3 + Math.floor(r() * (y1 - y0 - 4)), 2, 1);
  }
  outline(body, P.o);
  shadow(g, cx, base, 10);
  g.drawImage(body, 0, 0);
  return c;
}

function roundTree(seed, P) {
  const W = 34, H = 44;
  const c = canvas(W, H), g = c.getContext('2d'), r = rng(seed);
  const base = H - 3, cx = 17;
  const body = canvas(W, H), b = body.getContext('2d');
  b.fillStyle = TRUNK.m; b.fillRect(cx - 2, base - 12, 5, 12);
  b.fillStyle = TRUNK.l; b.fillRect(cx - 2, base - 12, 1, 12);
  b.fillStyle = TRUNK.m; b.fillRect(cx - 4, base - 1, 9, 1);
  blob(b, cx, 17, 13, 12, P.d);
  blob(b, cx - 7, 22, 7, 6, P.d); blob(b, cx + 7, 22, 7, 6, P.d);
  blob(b, cx - 1, 15, 11, 10, P.m);
  blob(b, cx - 7, 20, 5, 4, P.m); blob(b, cx + 5, 20, 6, 4, P.m);
  blob(b, cx - 4, 11, 6, 5, P.l); blob(b, cx + 4, 13, 3, 3, P.l);
  blob(b, cx - 5, 9, 2, 2, P.h);
  b.fillStyle = P.d;
  for (let i = 0; i < 6; i++) b.fillRect(cx - 8 + Math.floor(r() * 16), 14 + Math.floor(r() * 10), 2, 1);
  b.fillStyle = P.h;
  for (let i = 0; i < 4; i++) b.fillRect(cx - 9 + Math.floor(r() * 12), 8 + Math.floor(r() * 8), 1, 1);
  outline(body, P.o);
  shadow(g, cx, base, 11);
  g.drawImage(body, 0, 0);
  return c;
}

// Variants are weighted by repetition: mostly green pines and round trees, some fall colours.
export function makeTrees() {
  return [
    conifer(11, LEAF.pine, true), conifer(12, LEAF.pine, false), conifer(13, LEAF.pine, true),
    conifer(14, LEAF.green, false), roundTree(21, LEAF.green), roundTree(22, LEAF.green),
    roundTree(23, LEAF.orange), conifer(15, LEAF.orange, false), roundTree(24, LEAF.yellow),
  ];
}

// ---- Decor --------------------------------------------------------------

export function makeDecor() {
  const tuft = (dark, light) => {
    const c = canvas(9, 8), g = c.getContext('2d');
    g.fillStyle = dark;
    g.fillRect(2, 3, 1, 4); g.fillRect(4, 1, 1, 6); g.fillRect(6, 3, 1, 4); g.fillRect(3, 5, 3, 2);
    g.fillStyle = light; g.fillRect(4, 1, 1, 2); g.fillRect(2, 3, 1, 1); g.fillRect(6, 3, 1, 1);
    return c;
  };
  const flower = (petal, center) => {
    const c = canvas(9, 9), g = c.getContext('2d');
    g.fillStyle = '#4f8c3a'; g.fillRect(4, 5, 1, 3);
    g.fillStyle = petal; g.fillRect(3, 2, 3, 3); g.fillRect(4, 1, 1, 5); g.fillRect(2, 3, 5, 1);
    g.fillStyle = center; g.fillRect(4, 3, 1, 1);
    return outline(c, '#3d5a2c');
  };
  const rock = (big) => {
    const c = canvas(big ? 16 : 11, big ? 12 : 9), g = c.getContext('2d');
    const cx = big ? 8 : 5.5, cy = big ? 6 : 5, rx = big ? 6 : 4, ry = big ? 4 : 3;
    blob(g, cx, cy, rx, ry, '#9aa1a3'); blob(g, cx - 1, cy - 1, rx - 2, ry - 1, '#b9c0c0');
    g.fillStyle = '#e1e5e3'; g.fillRect(Math.round(cx - rx / 2), cy - ry + 1, 2, 1);
    g.fillStyle = '#7d8486'; g.fillRect(Math.round(cx), cy + ry - 1, rx, 1);
    return outline(c, '#4b5354');
  };
  const bush = (berries) => {
    const c = canvas(18, 15), g = c.getContext('2d');
    blob(g, 9, 8, 7, 5, '#3e7a3a'); blob(g, 8, 7, 6, 4, '#5c9e45'); blob(g, 6, 5, 3, 2, '#86c255');
    if (berries) { g.fillStyle = '#e0484a'; g.fillRect(5, 8, 2, 2); g.fillRect(11, 6, 2, 2); g.fillRect(9, 10, 2, 2); }
    return outline(c, '#2b4a2c');
  };
  const mushroom = () => {
    const c = canvas(8, 8), g = c.getContext('2d');
    g.fillStyle = '#f1e6cf'; g.fillRect(3, 4, 2, 3);
    g.fillStyle = '#d9473f'; g.fillRect(1, 2, 6, 2); g.fillRect(2, 1, 4, 1);
    g.fillStyle = '#fff'; g.fillRect(2, 2, 1, 1); g.fillRect(5, 1, 1, 1);
    return outline(c, '#5a2a22');
  };
  return {
    grass: [tuft('#5f9a43', '#a8d870'), tuft('#5f9a43', '#a8d870'), tuft('#6aa64a', '#c0e486'),
      flower('#ffffff', '#f2c94c'), flower('#f28fb0', '#ffffff'), flower('#f2c94c', '#e07b39'), flower('#a99ae8', '#ffffff'),
      rock(false), rock(true), bush(false), bush(true)],
    forest: [tuft('#3f7a34', '#7fbf5a'), mushroom(), rock(false), bush(false)],
  };
}

// ---- Farmer sprite (16x24 pixel art) -------------------------------------

const PAL = {
  k: '#3b2a22', h: '#e8c060', H: '#b88a30', n: '#6b4226', s: '#f2c29a', S: '#d39a72',
  e: '#2b1d14', r: '#e0605a', R: '#b04440', b: '#5b7fc4', B: '#41609e', o: '#5a3a22',
};

const HAT = ['....kkkkkkkk....', '...khhhhhhhhk...', '..khhhhhhhhhhk..', '.kHHHHHHHHHHHHk.', 'kHhhhhhhhhhhhhHk'];
const FRONT = [...HAT,
  '.kkknnnnnnnnkkk.', '..knssssssssnk..', '..kssessssessk..', '..kssssssssssk..', '...kSssSSssSk...',
  '....kkSSSSkk....', '..krrRrrrrRrrk..', '.krrbrrrrrrbrrk.', '.krrbbbbbbbbrrk.', '.kskbbbbbbbbksk.',
  '.kskbbBbbBbbksk.', '..kkbbbbbbbbkk..', '...kbbbbbbbbk...', '...kbbbkkbbbk...', '...kBBBkkBBBk...'];
const BACK = [...HAT,
  '.kkknnnnnnnnkkk.', '..knnnnnnnnnnk..', '..knnnnnnnnnnk..', '..knnnnnnnnnnk..', '...knnnnnnnnk...',
  '....kkSSSSkk....', '..krrRrrrrRrrk..', '.krrbrrrrrrbrrk.', '.krrrbrrrrbrrrk.', '.kskrrbbbbrrksk.',
  '.kskbbbbbbbbksk.', '..kkbbbbbbbbkk..', '...kbbbbbbbbk...', '...kbbbkkbbbk...', '...kBBBkkBBBk...'];
const SIDE = ['....kkkkkkk.....', '...khhhhhhhk....', '..khhhhhhhhhk...', '..kHHHHHHHHHHk..', '.kHhhhhhhhhhhhHk',
  '..kknnnnkkkkkk..', '...knnnssssssk..', '...knnssssssesk.', '...knsssssssssk.', '...kSsssssSSk...',
  '.....kkSSSkk....', '....krrRrrrrk...', '....krrrrbrrk...', '....krrrbbbbk...', '....krsskbbbk...',
  '....kbsskbBbk...', '....kbbbbbbbk...', '....kbbbbbbbk...', '....kbbbbbbbk...', '....kBBBBBBBk...'];

const LEGS_FB = {
  stand: ['...kbbk..kbbk...', '...kbbk..kbbk...', '...kook..kook...', '...kkkk..kkkk...'],
  a: ['...kbbk..kbbk...', '...kook..kbbk...', '...kkkk..kook...', '.........kkkk...'],
  b: ['...kbbk..kbbk...', '...kbbk..kook...', '...kook..kkkk...', '...kkkk.........'],
};
const LEGS_SIDE = {
  stand: ['.....kbbbbbk....', '.....kbbkbbk....', '.....kook.kook..', '.....kkkk.kkkk..'],
  a: ['....kbbk.kbbk...', '...kbbk...kbbk..', '..kook.....kook.', '..kkkk.....kkkk.'],
  b: ['.....kbbbbbk....', '......kbbbk.....', '......kooook....', '......kkkkkk....'],
};

function paint(rows, flip) {
  const c = canvas(16, 24), g = c.getContext('2d');
  rows.forEach((row, y) => {
    row = row.padEnd(16, '.').slice(0, 16);
    for (let x = 0; x < 16; x++) {
      const col = PAL[row[x]];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(flip ? 15 - x : x, y, 1, 1);
    }
  });
  return c;
}

// Returns { down:[f0..f3], up:[...], left:[...], right:[...] }, frame 0 = standing.
export function makeFarmer() {
  const cycle = ['stand', 'a', 'stand', 'b'];
  const build = (body, legs, flip) => cycle.map((k) => paint([...body, ...legs[k]], flip));
  return {
    down: build(FRONT, LEGS_FB, false),
    up: build(BACK, LEGS_FB, false),
    right: build(SIDE, LEGS_SIDE, false),
    left: build(SIDE, LEGS_SIDE, true),
  };
}
