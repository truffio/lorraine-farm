import { makeTrees, makeDecor, makeFarmer } from './assets.js';
import { World } from './world.js';
import { ChunkRenderer, PXM, CHUNK_PX } from './chunks.js';
import { Input } from './input.js';

const WALK = 9, RUN = 17, PATH_BONUS = 1.2; // metres per second
const $ = (id) => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');

const data = await (await fetch('data/lorraine.json')).json();
const world = new World(data);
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
  player.anim += dt * speed * 0.9;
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

  // farmer (1 sprite pixel = 1 art pixel)
  const frames = farmer[player.dir];
  const f = player.moving ? frames[Math.floor(player.anim / 1.6) % 4] : frames[0];
  const S = scale;
  const px = (player.x * PXM - camX) * scale, py = (player.y * PXM - camY) * scale;
  ctx.fillStyle = 'rgba(38,70,30,0.35)';
  ctx.fillRect(Math.round(px - 5 * S), Math.round(py - S), Math.round(10 * S), Math.round(2 * S));
  ctx.fillRect(Math.round(px - 4 * S), Math.round(py - 2 * S), Math.round(8 * S), Math.round(4 * S));
  ctx.drawImage(f, Math.round(px - 8 * S), Math.round(py - 23 * S), Math.round(16 * S), Math.round(24 * S));

  // trees in front of the farmer get redrawn on top
  const spriteTop = player.y - 23 / PXM;
  for (const t of world.treesIn(player.x - 6, player.y + 0.01, player.x + 6, spriteTop + 9)) {
    const img = trees[t.v];
    const tx = Math.round((t.x * PXM - Math.round(img.width / 2) - camX) * scale), ty = Math.round((t.y * PXM - (img.height - 2) - camY) * scale);
    ctx.drawImage(img, tx, ty, Math.round(img.width * scale), Math.round(img.height * scale));
  }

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
