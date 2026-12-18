import { makeTrees, makeDecor, makeFarmer } from './assets.js';
import { World } from './world.js';
import { ChunkRenderer, PXM, CHUNK_PX } from './chunks.js';
import { CHUNK_M } from './world.js';
import { Input } from './input.js';
import { loadKit, pick } from './kit.js';
import { makeWildSprites, spawnAnimals, updateAnimals } from './animals.js';

const WALK = 27, RUN = 51, PATH_BONUS = 1.2; // metres per second
const $ = (id) => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');

const [data, kit] = await Promise.all([fetch('data/lorraine.json').then((r) => r.json()), loadKit()]);
const world = new World(data, kit);
const wild = makeWildSprites();
const animals = spawnAnimals(world);
const trees = makeTrees();
const chunks = new ChunkRenderer(world, trees, makeDecor());
const farmer = makeFarmer();
const input = new Input(canvas, $('stick'), $('knob'));

const [sx, sy] = world.spawnPoint();
const player = { x: sx, y: sy, dir: 'down', anim: 0, moving: false };
let zoom = 2;
let W = 0, H = 0, dpr = 1;

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = canvas.width = Math.round(innerWidth * dpr);
  H = canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

$('zin').onclick = () => { input.zoomDelta += 0.25; };
$('zout').onclick = () => { input.zoomDelta -= 0.25; };

// ---- minimap ---------------------------------------------------------------
const mini = $('minimap'), mg = mini.getContext('2d');
const miniBase = document.createElement('canvas');
{
  const [bx0, by0, bx1, by1] = data.bounds;
  const pad = 60, s = 220 / Math.max(bx1 - bx0 + 2 * pad, by1 - by0 + 2 * pad);
  miniBase.width = mini.width = Math.round((bx1 - bx0 + 2 * pad) * s);
  miniBase.height = mini.height = Math.round((by1 - by0 + 2 * pad) * s);
  const g = miniBase.getContext('2d');
  g.fillStyle = '#5e9a45'; g.fillRect(0, 0, miniBase.width, miniBase.height);
  g.setTransform(s, 0, 0, s, (pad - bx0) * s, (pad - by0) * s);
  g.beginPath();
  for (const r of world.boundary) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); }
  g.fillStyle = '#96c85a'; g.fill('evenodd');
  g.fillStyle = '#b4d36b';
  for (const l of world.lots) { g.beginPath(); g.moveTo(l.p[0], l.p[1]); for (let i = 2; i < l.p.length; i += 2) g.lineTo(l.p[i], l.p[i + 1]); g.fill(); }
  g.strokeStyle = '#7fcbd4'; g.lineCap = 'round';
  for (const r of world.streams) { g.lineWidth = Math.max(r.w, 4); g.beginPath(); g.moveTo(r.p[0], r.p[1]); for (let i = 2; i < r.p.length; i += 2) g.lineTo(r.p[i], r.p[i + 1]); g.stroke(); }
  g.fillStyle = '#7fcbd4';
  for (const w of world.water) { g.beginPath(); g.moveTo(w.p[0], w.p[1]); for (let i = 2; i < w.p.length; i += 2) g.lineTo(w.p[i], w.p[i + 1]); g.fill(); }
  g.strokeStyle = '#e5ab72'; g.lineCap = 'round';
  for (const r of world.roads) { g.lineWidth = Math.max(r.w, 7); g.beginPath(); g.moveTo(r.p[0], r.p[1]); for (let i = 2; i < r.p.length; i += 2) g.lineTo(r.p[i], r.p[i + 1]); g.stroke(); }
  miniBase.toMini = (x, y) => [(x - bx0 + pad) * s, (y - by0 + pad) * s];
}

function drawMinimap() {
  mg.drawImage(miniBase, 0, 0);
  const [mx, my] = miniBase.toMini(player.x, player.y);
  mg.fillStyle = '#fff'; mg.beginPath(); mg.arc(mx, my, 4.5, 0, Math.PI * 2); mg.fill();
  mg.fillStyle = '#d9473f'; mg.beginPath(); mg.arc(mx, my, 3, 0, Math.PI * 2); mg.fill();
}

// ---- update ------------------------------------------------------------------
function update(dt) {
  const z = input.takeZoom();
  if (z) zoom = Math.max(0.15, Math.min(5, zoom * Math.exp(z)));

  updateAnimals(animals, world, player, dt);
  const { x, y, run } = input.read();
  player.moving = !!(x || y);
  if (!player.moving) { player.anim = 0; return; }
  if (Math.abs(x) > Math.abs(y)) player.dir = x < 0 ? 'left' : 'right';
  else player.dir = y < 0 ? 'up' : 'down';
  const speed = (run ? RUN : WALK) * (world.onPath(player.x, player.y) ? PATH_BONUS : 1);
  const nx = player.x + x * speed * dt, ny = player.y + y * speed * dt;
  // axis-separated collision so the farmer slides along edges
  if (world.walkable(nx, player.y)) player.x = nx;
  if (world.walkable(player.x, ny)) player.y = ny;
  player.anim += dt * (run ? 16 : 11);
}

// ---- render ------------------------------------------------------------------
// Level of detail: L0 full art pixels; L1/L2 cover 2x/4x more ground per chunk when zoomed out.
const lodFor = (scale) => (scale >= 0.9 ? 0 : scale >= 0.45 ? 1 : 2);
const BUILD_MS = 12;

function drawChunk(c, L, cx, cy, camX, camY, scale, sub) {
  const size = CHUNK_PX * (1 << L); // chunk size in base pixels
  let wx = cx * size, wy = cy * size, sx = 0, sy = 0, sw = CHUNK_PX, sh = CHUNK_PX, ws = size;
  if (sub) { // draw only the part of a coarser chunk that covers a finer one
    const { L: fl, cx: fx, cy: fy } = sub, k = 1 << (L - fl), part = CHUNK_PX / k;
    sx = (((fx % k) + k) % k) * part; sy = (((fy % k) + k) % k) * part; sw = sh = part;
    ws = size / k; wx = fx * ws; wy = fy * ws;
  }
  const x = Math.round((wx - camX) * scale), y = Math.round((wy - camY) * scale);
  const x2 = Math.round((wx + ws - camX) * scale), y2 = Math.round((wy + ws - camY) * scale);
  ctx.drawImage(c, sx, sy, sw, sh, x, y, x2 - x, y2 - y);
}

// Forest trees are baked into the ground chunks; redraw the ones standing in front of a sprite.
function drawTreesInFront(x, y, h, camX, camY, scale) {
  ctx.imageSmoothingEnabled = false;
  for (const t of world.treesIn(x - 6, y + 0.01, x + 6, y - h + 9)) {
    const img = trees[t.v];
    const tx = Math.round((t.x * PXM - Math.round(img.width / 2) - camX) * scale), ty = Math.round((t.y * PXM - (img.height - 2) - camY) * scale);
    ctx.drawImage(img, tx, ty, Math.round(img.width * scale), Math.round(img.height * scale));
  }
}

function render() {
  const scale = zoom * dpr;
  const camX = player.x * PXM - W / 2 / scale, camY = player.y * PXM - H / 2 / scale;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#5e9a45'; ctx.fillRect(0, 0, W, H);
  chunks.beginFrame();

  const L = lodFor(scale), size = CHUNK_PX * (1 << L);
  const cx0 = Math.floor(camX / size), cx1 = Math.floor((camX + W / scale) / size);
  const cy0 = Math.floor(camY / size), cy1 = Math.floor((camY + H / scale) / size);
  const todo = [];
  for (let cy = cy0; cy <= cy1; cy++)
    for (let cx = cx0; cx <= cx1; cx++) todo.push([cx, cy]);
  const pcx = player.x * PXM / size, pcy = player.y * PXM / size;
  todo.sort((a, b) => Math.hypot(a[0] + 0.5 - pcx, a[1] + 0.5 - pcy) - Math.hypot(b[0] + 0.5 - pcx, b[1] + 0.5 - pcy));
  const t0 = performance.now(), limit = render.first ? 5000 : BUILD_MS;
  render.first = false;
  let built = 0;
  for (const [cx, cy] of todo) {
    let c = chunks.get(L, cx, cy, false);
    if (!c && (built === 0 || performance.now() - t0 < limit)) { c = chunks.get(L, cx, cy, true); built++; }
    if (c) { drawChunk(c, L, cx, cy, camX, camY, scale); continue; }
    // not built yet: show a coarser level if we have one, so nothing flashes
    for (let pl = L + 1; pl <= 2; pl++) {
      const k = 1 << (pl - L), pc = chunks.get(pl, Math.floor(cx / k), Math.floor(cy / k), false);
      if (pc) { drawChunk(pc, pl, Math.floor(cx / k), Math.floor(cy / k), camX, camY, scale, { L, cx, cy }); break; }
    }
  }

  // y-sorted objects: kit buildings/crops/trees, animals and the farmer
  const vx0 = camX / PXM, vy0 = camY / PXM, vx1 = vx0 + W / scale / PXM, vy1 = vy0 + H / scale / PXM;
  const items = [], seen = new Set();
  const showCrops = scale >= 0.4;
  for (let cy = Math.floor(vy0 / CHUNK_M); cy <= Math.floor((vy1 + 12) / CHUNK_M); cy++)
    for (let cx = Math.floor((vx0 - 8) / CHUNK_M); cx <= Math.floor((vx1 + 8) / CHUNK_M); cx++) {
      const cell = world.cell(cx, cy);
      if (!cell) continue;
      for (const p of cell.props) {
        if (seen.has(p) || (p.crop && !showCrops)) continue;
        seen.add(p);
        if (p.bb[2] < vx0 || p.bb[0] > vx1 || p.bb[3] < vy0 || p.bb[1] > vy1) continue;
        items.push({ y: p.y, p });
      }
    }
  for (const an of animals) if (an.x > vx0 - 5 && an.x < vx1 + 5 && an.y > vy0 - 2 && an.y < vy1 + 6) items.push({ y: an.y, a: an });
  items.push({ y: player.y, me: true });
  items.sort((a, b) => a.y - b.y);
  const toScreen = (x, y) => [(x * PXM - camX) * scale, (y * PXM - camY) * scale];
  for (const it of items) {
    if (it.p) {
      const k = kit[it.p.id], sw = k.wm * PXM * scale, sh = k.hm * PXM * scale;
      const [sx, sy] = toScreen(it.p.x, it.p.y);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(pick(k, sw), sx - sw / 2, sy - sh, sw, sh);
    } else if (it.a) {
      const an = it.a, [sx, sy] = toScreen(an.x, an.y);
      if (kit[an.kind]) {
        const k = kit[an.kind], sw = k.wm * PXM * scale, sh = k.hm * PXM * scale;
        ctx.imageSmoothingEnabled = true;
        const bob = (an.vx || an.vy) && Math.floor(an.anim) % 2 ? -1.5 * scale : 0;
        ctx.save(); ctx.translate(sx, sy + bob); if (an.dir === 'left') ctx.scale(-1, 1);
        ctx.drawImage(pick(k, sw), -sw / 2, -sh, sw, sh); ctx.restore();
      } else {
        const fr = wild[an.kind][an.dir][(an.vx || an.vy) ? Math.floor(an.anim) % 2 : 0];
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(fr, Math.round(sx - (fr.width / 2) * scale), Math.round(sy - (fr.height - 1) * scale), Math.round(fr.width * scale), Math.round(fr.height * scale));
        drawTreesInFront(an.x, an.y, fr.height / PXM, camX, camY, scale);
      }
    } else {
      ctx.imageSmoothingEnabled = false;
      const frames = farmer[player.dir];
      const f = player.moving ? frames[Math.floor(player.anim / 1.6) % 4] : frames[0];
      const S = scale, [px, py] = toScreen(player.x, player.y);
      ctx.fillStyle = 'rgba(38,70,30,0.35)';
      ctx.fillRect(Math.round(px - 5 * S), Math.round(py - S), Math.round(10 * S), Math.round(2 * S));
      ctx.fillRect(Math.round(px - 4 * S), Math.round(py - 2 * S), Math.round(8 * S), Math.round(4 * S));
      ctx.drawImage(f, Math.round(px - 8 * S), Math.round(py - 23 * S), Math.round(16 * S), Math.round(24 * S));
      drawTreesInFront(player.x, player.y, 23 / PXM, camX, camY, scale);
    }
  }
  ctx.imageSmoothingEnabled = false;

  drawMinimap();
}
render.first = true;

// ---- HUD ---------------------------------------------------------------------
let lastStreet;
setInterval(() => {
  const s = world.streetAt(player.x, player.y) || (world.onPath(player.x, player.y) ? 'Trail' : 'Pasture');
  if (s !== lastStreet) { $('street').textContent = s; lastStreet = s; }
}, 250);

$('loading').remove();
window.__game = { player, world, animals }; // handy for debugging in the console
setTimeout(() => $('help').classList.add('fade'), 7000);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
