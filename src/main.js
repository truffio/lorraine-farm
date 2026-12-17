import { makeTiles, makeTrees, makeDecor, makeFarmer } from './assets.js';
import { World } from './world.js';
import { ChunkRenderer, PXM, CHUNK_PX } from './chunks.js';
import { Input } from './input.js';

const WALK = 9, RUN = 17, PATH_BONUS = 1.2; // metres per second
const $ = (id) => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');

const data = await (await fetch('data/lorraine.json')).json();
const world = new World(data);
const tiles = makeTiles(), trees = makeTrees();
const chunks = new ChunkRenderer(world, tiles, trees, makeDecor());
const farmer = makeFarmer();
const input = new Input(canvas, $('stick'), $('knob'));

const [sx, sy] = world.spawnPoint();
const player = { x: sx, y: sy, dir: 'down', anim: 0, moving: false };
let zoom = matchMedia('(pointer: coarse)').matches ? 1.1 : 1.3;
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
  g.fillStyle = '#2f5226'; g.fillRect(0, 0, miniBase.width, miniBase.height);
  g.setTransform(s, 0, 0, s, (pad - bx0) * s, (pad - by0) * s);
  g.beginPath();
  for (const r of world.boundary) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); }
  g.fillStyle = '#6fae4a'; g.fill('evenodd');
  g.fillStyle = '#93bd52';
  for (const l of world.lots) { g.beginPath(); g.moveTo(l.p[0], l.p[1]); for (let i = 2; i < l.p.length; i += 2) g.lineTo(l.p[i], l.p[i + 1]); g.fill(); }
  g.strokeStyle = '#d9b27c'; g.lineCap = 'round';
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
  if (z) zoom = Math.max(0.35, Math.min(3, zoom * Math.exp(z)));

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
function render() {
  const scale = zoom * dpr;
  const camX = player.x * PXM - W / 2 / scale, camY = player.y * PXM - H / 2 / scale;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#3d6630'; ctx.fillRect(0, 0, W, H);

  const cx0 = Math.floor(camX / CHUNK_PX), cx1 = Math.floor((camX + W / scale) / CHUNK_PX);
  const cy0 = Math.floor(camY / CHUNK_PX), cy1 = Math.floor((camY + H / scale) / CHUNK_PX);
  // build at most a few new chunks per frame, nearest to the player first
  const todo = [];
  for (let cy = cy0; cy <= cy1; cy++)
    for (let cx = cx0; cx <= cx1; cx++) todo.push([cx, cy]);
  const pcx = player.x * PXM / CHUNK_PX, pcy = player.y * PXM / CHUNK_PX;
  todo.sort((a, b) => Math.hypot(a[0] + 0.5 - pcx, a[1] + 0.5 - pcy) - Math.hypot(b[0] + 0.5 - pcx, b[1] + 0.5 - pcy));
  let budget = render.first ? 99 : 3;
  render.first = false;
  for (const [cx, cy] of todo) {
    let c = chunks.get(cx, cy, false);
    if (!c && budget > 0) { c = chunks.get(cx, cy, true); budget--; }
    if (!c) continue;
    const x = Math.round((cx * CHUNK_PX - camX) * scale), y = Math.round((cy * CHUNK_PX - camY) * scale);
    const x2 = Math.round(((cx + 1) * CHUNK_PX - camX) * scale), y2 = Math.round(((cy + 1) * CHUNK_PX - camY) * scale);
    ctx.drawImage(c, x, y, x2 - x, y2 - y);
  }

  // farmer
  const frames = farmer[player.dir];
  const f = player.moving ? frames[Math.floor(player.anim / 1.6) % 4] : frames[0];
  const S = 1.5 * scale; // sprite pixel size
  const px = (player.x * PXM - camX) * scale, py = (player.y * PXM - camY) * scale;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(px, py, 6 * S, 2.2 * S, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(f, Math.round(px - 8 * S), Math.round(py - 23 * S), Math.round(16 * S), Math.round(24 * S));

  // trees in front of the farmer get redrawn on top
  const spriteTop = player.y - (23 * 1.5) / PXM;
  for (const t of world.treesIn(player.x - 6, player.y + 0.01, player.x + 6, spriteTop + 12)) {
    const img = trees[t.v];
    const tx = Math.round((t.x * PXM - img.width / 2 - camX) * scale), ty = Math.round((t.y * PXM - img.height + 4 - camY) * scale);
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
