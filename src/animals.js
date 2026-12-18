// Wild animals (pixel art, drawn here) roam forests, pastures and water; farm animals
// from the Cloverbrook kit stay inside their lot. Wild ones flee when the farmer comes close.
import { rng, outline } from './assets.js';
import { pointInPoly } from './world.js';

function sprite(w, h, draw, edge = '#3b2a22') {
  const frames = [0, 1].map((f) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const r = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
    draw(r, f);
    return outline(c, edge);
  });
  const flip = frames.map((c) => {
    const o = document.createElement('canvas');
    o.width = c.width; o.height = c.height;
    const g = o.getContext('2d');
    g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
    return o;
  });
  return { right: frames, left: flip };
}

export function makeWildSprites() {
  return {
    deer: sprite(25, 21, (r, f) => {
      const B = '#a8703f', D = '#7a4f2c', L = '#d9b083';
      const legs = f ? [[6, 15], [10, 15], [14, 15], [18, 15]] : [[7, 15], [9, 15], [15, 15], [17, 15]];
      for (const [x, y] of legs) { r(x, y, 2, 4, D); r(x, y + 4, 2, 1, '#3b2a22'); }
      r(5, 9, 14, 6, B); r(7, 13, 10, 2, L); r(3, 9, 2, 3, '#f4ecdc');
      r(16, 4, 4, 7, B); r(17, 2, 6, 5, B); r(22, 4, 2, 3, D); r(23, 5, 1, 1, '#2b1d14');
      r(20, 3, 1, 1, '#2b1d14'); r(16, 0, 2, 3, D); r(19, 0, 2, 2, D);
      r(6, 10, 1, 1, L); r(9, 11, 1, 1, L); r(12, 10, 1, 1, L);
    }),
    fox: sprite(21, 13, (r, f) => {
      const O = '#e07a2f', W = '#f7ecd9', K = '#3b2a22';
      const legs = f ? [[7, 9], [10, 9], [13, 9], [15, 9]] : [[8, 9], [9, 9], [14, 9], [15, 9]];
      for (const [x, y] of legs) r(x, y, 1, 3, K);
      r(1, 4, 6, 3, O); r(0, 5, 2, 2, W);
      r(6, 4, 10, 5, O); r(8, 8, 7, 1, W);
      r(15, 2, 5, 5, O); r(18, 5, 2, 2, W); r(20, 5, 1, 1, K); r(17, 3, 1, 1, K);
      r(15, 0, 2, 2, O); r(18, 0, 2, 2, O);
    }),
    rabbit: sprite(13, 11, (r, f) => {
      const B = '#b49a7a', D = '#8f765a';
      const y = f ? 3 : 4;
      r(3, y, 6, 4, B); r(8, y - 2, 3, 3, B); r(8, y - 5, 1, 3, D); r(10, y - 5, 1, 3, D);
      r(2, y, 2, 2, '#f4ecdc'); r(10, y - 1, 1, 1, '#2b1d14');
      if (f) { r(3, y + 4, 2, 2, D); r(7, y + 4, 2, 1, D); } else { r(4, y + 4, 4, 1, D); }
    }),
    duck: sprite(13, 10, (r, f) => {
      const y = f ? 4 : 5;
      r(1, y, 9, 4, '#9a7a56'); r(3, y + 1, 5, 2, '#c9ab84'); r(0, y, 2, 2, '#6b5238');
      r(7, y - 4, 4, 4, '#3f8a4c'); r(11, y - 2, 2, 1, '#e8a03a'); r(9, y - 3, 1, 1, '#1d1d1d');
      r(7, y, 4, 1, '#f4ecdc');
    }, '#2b3a2a'),
  };
}

const KINDS = {
  deer: { speed: 3, flee: 13, scare: 14, swims: false },
  fox: { speed: 3.5, flee: 12, scare: 11, swims: false },
  rabbit: { speed: 2.5, flee: 11, scare: 8, swims: false, hops: true },
  duck: { speed: 1.4, flee: 5, scare: 7, swims: true },
  cow: { speed: 0.9 }, horse: { speed: 1.6 }, hen_white: { speed: 1.2 }, hen_brown: { speed: 1.2 },
};

export function spawnAnimals(world) {
  const r = rng(2026), list = [];
  const [bx0, by0, bx1, by1] = world.data.bounds;
  const place = (kind, n, ok) => {
    for (let k = 0, tries = 0; k < n && tries < n * 400; tries++) {
      const x = bx0 - 120 + r() * (bx1 - bx0 + 240), y = by0 - 120 + r() * (by1 - by0 + 240);
      if (!ok(x, y)) continue;
      list.push({ kind, x, y, dir: r() < 0.5 ? 'left' : 'right', vx: 0, vy: 0, t: r() * 3, anim: 0, wild: true });
      k++;
    }
  };
  place('deer', 45, (x, y) => world.isForest(x, y));
  place('fox', 22, (x, y) => world.isForest(x, y) || (world.sample(x, y) & 1 && r() < 0.2));
  place('rabbit', 90, (x, y) => (world.sample(x, y) & 15) === 1);
  place('duck', 40, (x, y) => world.animalOk(x, y, true));
  for (const fa of world.farmAnimals) {
    const rr = rng(fa.seed), bb = fa.lot.bb;
    for (let tries = 0; tries < 60; tries++) {
      const x = bb[0] + rr() * (bb[2] - bb[0]), y = bb[1] + rr() * (bb[3] - bb[1]);
      if (pointInPoly(x, y, fa.lot.p) && world.animalOk(x, y)) {
        list.push({ kind: fa.id, x, y, dir: 'right', vx: 0, vy: 0, t: rr() * 3, anim: 0, home: fa.lot.p });
        break;
      }
    }
  }
  return list;
}

export function updateAnimals(list, world, player, dt) {
  for (const a of list) {
    const K = KINDS[a.kind];
    if (Math.abs(a.x - player.x) > 400 || Math.abs(a.y - player.y) > 400) continue; // sleep far away
    a.t -= dt;
    const dx = a.x - player.x, dy = a.y - player.y, d = Math.hypot(dx, dy);
    if (a.wild && d < K.scare) {
      a.vx = (dx / (d || 1)) * K.flee; a.vy = (dy / (d || 1)) * K.flee; a.t = 0.6 + Math.random() * 0.6;
    } else if (a.t <= 0) {
      if (Math.random() < 0.45) { a.vx = a.vy = 0; } else {
        const ang = Math.random() * Math.PI * 2, s = K.speed * (0.6 + Math.random() * 0.6);
        a.vx = Math.cos(ang) * s; a.vy = Math.sin(ang) * s;
      }
      a.t = 1 + Math.random() * 3.5;
    }
    if (a.vx || a.vy) {
      const nx = a.x + a.vx * dt, ny = a.y + a.vy * dt;
      const ok = (x, y) => world.animalOk(x, y, K.swims) && (!a.home || pointInPoly(x, y, a.home));
      let moved = false;
      if (ok(nx, a.y)) { a.x = nx; moved = true; } else a.vx = -a.vx;
      if (ok(a.x, ny)) { a.y = ny; moved = true; } else a.vy = -a.vy;
      if (Math.abs(a.vx) > 0.05) a.dir = a.vx < 0 ? 'left' : 'right';
      if (moved) a.anim += dt * (K.hops ? 6 : 4 + Math.hypot(a.vx, a.vy));
    }
  }
}
