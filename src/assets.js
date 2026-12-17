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

function noiseTile(size, base, specks, seed, extra) {
  const c = canvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const r = rng(seed);
  for (const [color, count, w, h] of specks) {
    g.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const x = Math.floor(r() * size), y = Math.floor(r() * size);
      g.fillRect(x, y, w, h);
      // wrap so the tile is seamless
      if (x + w > size) g.fillRect(x - size, y, w, h);
      if (y + h > size) g.fillRect(x, y - size, w, h);
    }
  }
  if (extra) extra(g, r, size);
  return c;
}

export function makeTiles() {
  const grass = noiseTile(128, '#6fae4a', [
    ['#66a444', 500, 2, 2], ['#78b752', 400, 2, 2], ['#5f9a3e', 180, 1, 3],
    ['#86c35c', 160, 1, 3], ['#5a943b', 60, 1, 2],
  ], 1);
  const forest = noiseTile(128, '#3d6630', [
    ['#365c2b', 500, 2, 2], ['#457337', 300, 2, 2], ['#2f5226', 120, 3, 2],
    ['#5b6b2e', 40, 2, 1],
  ], 2);
  const dirt = noiseTile(128, '#c09062', [
    ['#b5865a', 600, 2, 2], ['#ca9c6e', 400, 2, 2], ['#a87a4f', 160, 1, 1],
    ['#dcb68a', 70, 2, 1], ['#8f6845', 50, 1, 1],
  ], 3);
  const field = noiseTile(128, '#93bd52', [['#8ab44b', 400, 2, 2], ['#9fc85c', 300, 2, 2]], 4, (g, r, s) => {
    // rows of tall grass tufts with golden tips: "ready to harvest"
    for (let y = 2; y < s; y += 8) {
      for (let x = 0; x < s; x += 3) {
        const jx = x + Math.floor(r() * 2), h = 3 + Math.floor(r() * 3);
        g.fillStyle = '#6f9a3a'; g.fillRect(jx, y + 4 - h, 1, h + 1);
        g.fillStyle = r() < 0.5 ? '#e2cf6e' : '#cdbb55'; g.fillRect(jx, y + 4 - h, 1, 1);
      }
      g.fillStyle = 'rgba(70,100,30,0.25)'; g.fillRect(0, y + 5, s, 1);
    }
  });
  const water = noiseTile(128, '#4a8fc6', [['#4587bd', 300, 3, 2], ['#5299cf', 200, 3, 1]], 5, (g, r, s) => {
    g.fillStyle = '#8cc4ea';
    for (let i = 0; i < 40; i++) g.fillRect(Math.floor(r() * s), Math.floor(r() * s), 3 + Math.floor(r() * 4), 1);
  });
  return { grass, forest, dirt, field, water };
}

// ---- Trees --------------------------------------------------------------

function blob(g, cx, cy, rad, color) {
  g.fillStyle = color;
  for (let y = -rad; y <= rad; y++) {
    const w = Math.round(Math.sqrt(rad * rad - y * y));
    g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1);
  }
}

function maple(seed, palette) {
  const c = canvas(44, 58), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = 'rgba(0,0,0,0.22)'; blob(g, 22, 54, 3, 'rgba(0,0,0,0.22)');
  g.fillStyle = 'rgba(20,40,10,0.25)'; g.fillRect(9, 52, 26, 4);
  g.fillStyle = '#5a3b22'; g.fillRect(19, 36, 6, 18);
  g.fillStyle = '#74502f'; g.fillRect(19, 36, 2, 18);
  const [dark, mid, light] = palette;
  blob(g, 22, 24, 17, dark);
  blob(g, 14, 28, 10, dark); blob(g, 30, 28, 10, dark);
  blob(g, 20, 20, 13, mid); blob(g, 13, 25, 7, mid); blob(g, 28, 23, 9, mid);
  blob(g, 17, 15, 6, light); blob(g, 26, 16, 4, light);
  g.fillStyle = light;
  for (let i = 0; i < 25; i++) g.fillRect(8 + Math.floor(r() * 26), 8 + Math.floor(r() * 24), 2, 1);
  g.fillStyle = dark;
  for (let i = 0; i < 25; i++) g.fillRect(8 + Math.floor(r() * 28), 14 + Math.floor(r() * 24), 2, 2);
  return c;
}

function pine(seed) {
  const c = canvas(40, 62), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = 'rgba(20,40,10,0.28)'; g.fillRect(8, 56, 24, 4);
  g.fillStyle = '#4e331d'; g.fillRect(18, 48, 4, 10);
  const tiers = [[50, 17], [40, 14], [31, 11], [22, 8], [14, 5]];
  for (const [base, half] of tiers) {
    for (let y = 0; y < 14; y++) {
      const w = Math.round((half * (y + 1)) / 14);
      g.fillStyle = '#22503a'; g.fillRect(20 - w, base - 14 + y, w * 2, 1);
      g.fillStyle = '#2f6a49'; g.fillRect(20 - w, base - 14 + y, w, 1);
    }
  }
  g.fillStyle = '#4a8a5f';
  for (let i = 0; i < 18; i++) g.fillRect(12 + Math.floor(r() * 9), 10 + Math.floor(r() * 36), 2, 1);
  return c;
}

function birch(seed) {
  const c = canvas(36, 56), g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = 'rgba(20,40,10,0.22)'; g.fillRect(8, 51, 20, 4);
  g.fillStyle = '#ece7da'; g.fillRect(16, 26, 4, 27);
  g.fillStyle = '#2b2b2b';
  for (let y = 28; y < 52; y += 4) g.fillRect(16 + Math.floor(r() * 3), y, 2, 1);
  blob(g, 18, 20, 13, '#4f8d34'); blob(g, 16, 17, 10, '#67a541'); blob(g, 14, 13, 4, '#8cc45c');
  g.fillStyle = '#8cc45c';
  for (let i = 0; i < 15; i++) g.fillRect(7 + Math.floor(r() * 22), 9 + Math.floor(r() * 20), 2, 1);
  return c;
}

export function makeTrees() {
  const green = ['#2f6b2a', '#3f8a35', '#5aa845'];
  const deep = ['#295a25', '#36762f', '#4d9a3d'];
  return [
    pine(11), pine(12), pine(13), pine(14),
    maple(21, green), maple(22, deep), maple(23, green),
    birch(31), birch(32),
  ];
}

// ---- Decor --------------------------------------------------------------

export function makeDecor() {
  const flower = (colors, seed) => {
    const c = canvas(10, 8), g = c.getContext('2d'), r = rng(seed);
    for (let i = 0; i < 6; i++) {
      const x = Math.floor(r() * 8), y = 1 + Math.floor(r() * 6);
      g.fillStyle = '#4f8a35'; g.fillRect(x, y + 1, 1, 1);
      g.fillStyle = colors[i % colors.length]; g.fillRect(x, y, 2, 1);
    }
    return c;
  };
  const rock = () => {
    const c = canvas(10, 7), g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(1, 5, 9, 2);
    blob(g, 5, 3, 3, '#8b8f8c'); g.fillStyle = '#b5b9b4'; g.fillRect(3, 1, 3, 1);
    return c;
  };
  const bush = () => {
    const c = canvas(14, 11), g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(2, 9, 11, 2);
    blob(g, 7, 6, 5, '#3c7a30'); blob(g, 6, 5, 3, '#4f9a3c'); g.fillStyle = '#d9473f'; g.fillRect(4, 5, 1, 1); g.fillRect(9, 7, 1, 1);
    return c;
  };
  const tuft = () => {
    const c = canvas(7, 6), g = c.getContext('2d');
    g.fillStyle = '#4f8a35';
    g.fillRect(1, 2, 1, 4); g.fillRect(3, 0, 1, 6); g.fillRect(5, 2, 1, 4);
    g.fillStyle = '#88c35a'; g.fillRect(3, 0, 1, 1);
    return c;
  };
  return {
    flowers: [flower(['#f4e04d', '#ffffff'], 41), flower(['#e86aa6', '#f4e04d'], 42), flower(['#8a7ce0', '#ffffff'], 43)],
    rock: rock(), bush: bush(), tuft: tuft(),
  };
}

// ---- Farmer sprite (16x24 pixel art) -------------------------------------

const PAL = {
  k: '#2b1d14', h: '#e8c060', H: '#b88a30', n: '#6b4226', s: '#f2c29a', S: '#d39a72',
  e: '#2b1d14', r: '#c8423a', R: '#8e2a26', b: '#3e5ea8', B: '#2c437a', o: '#5a3a22',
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
