// Fetches OpenStreetMap data for Lorraine (QC) from Overpass and bakes it into
// data/lorraine.json in local metres, so the game never hits Overpass at runtime.
// Usage: node tools/fetch-osm.mjs
import { writeFileSync } from 'node:fs';

const REL_ID = 7703990; // Lorraine, Québec (admin_level 8)
const AREA_ID = 3600000000 + REL_ID;
const ENDPOINT = 'https://overpass-api.de/api/interpreter';

const query = `[out:json][timeout:120];
rel(${REL_ID});out geom;
area(${AREA_ID})->.a;
(
  way["highway"](area.a);
  way["building"](area.a);
  way["natural"="water"](area.a);
  way["waterway"](area.a);
  way["natural"="wood"](area.a);
  way["landuse"="forest"](area.a);
  way["leisure"~"park|golf_course|pitch"](area.a);
);
out geom;`;

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'farm-game-builder' },
  body: 'data=' + encodeURIComponent(query),
});
if (!res.ok) throw new Error('Overpass error ' + res.status + ' ' + (await res.text()).slice(0, 300));
const osm = await res.json();

const rel = osm.elements.find((e) => e.type === 'relation');
const lat0 = (rel.bounds.minlat + rel.bounds.maxlat) / 2;
const lon0 = (rel.bounds.minlon + rel.bounds.maxlon) / 2;
const R = 6378137;
const kx = (Math.PI / 180) * R * Math.cos((lat0 * Math.PI) / 180);
const ky = (Math.PI / 180) * R;
// x east, y south (screen coords), metres, rounded to 0.1 m
const P = (g) => [Math.round((g.lon - lon0) * kx * 10) / 10, Math.round((lat0 - g.lat) * ky * 10) / 10];
const flat = (geom) => geom.flatMap(P);

// Stitch the relation's outer member ways into closed rings.
function stitch(ways) {
  const segs = ways.map((w) => w.map(P));
  const rings = [];
  const key = (p) => p[0] + ',' + p[1];
  while (segs.length) {
    let ring = segs.shift();
    let grew = true;
    while (grew && key(ring[0]) !== key(ring[ring.length - 1])) {
      grew = false;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const end = key(ring[ring.length - 1]);
        if (key(s[0]) === end) ring = ring.concat(s.slice(1));
        else if (key(s[s.length - 1]) === end) ring = ring.concat(s.slice(0, -1).reverse());
        else continue;
        segs.splice(i, 1); grew = true; break;
      }
    }
    rings.push(ring.flat());
  }
  return rings;
}
const boundary = stitch(rel.members.filter((m) => m.type === 'way' && m.role !== 'inner').map((m) => m.geometry));

const ROAD_WIDTH = {
  motorway: 14, trunk: 12, primary: 10, secondary: 9, tertiary: 8,
  residential: 6.5, unclassified: 6, living_street: 5, service: 4,
  footway: 2.2, path: 2, cycleway: 2.5, pedestrian: 3, track: 3, steps: 2,
};
const out = { name: 'Lorraine, QC', origin: [lat0, lon0], boundary, roads: [], lots: [], water: [], streams: [], woods: [], parks: [] };
for (const e of osm.elements) {
  if (e.type !== 'way' || !e.geometry) continue;
  const t = e.tags || {};
  const pts = flat(e.geometry);
  if (t.highway) {
    const w = ROAD_WIDTH[t.highway.replace('_link', '')];
    if (!w) continue;
    out.roads.push({ k: t.highway, w, p: pts, ...(t.name ? { n: t.name } : {}) });
  } else if (t.building) out.lots.push(pts);
  else if (t.natural === 'water') out.water.push(pts);
  else if (t.waterway) out.streams.push(pts);
  else if (t.natural === 'wood' || t.landuse === 'forest') out.woods.push(pts);
  else if (t.leisure) out.parks.push(pts);
}
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
for (const r of boundary) for (let i = 0; i < r.length; i += 2) {
  minX = Math.min(minX, r[i]); maxX = Math.max(maxX, r[i]);
  minY = Math.min(minY, r[i + 1]); maxY = Math.max(maxY, r[i + 1]);
}
out.bounds = [minX, minY, maxX, maxY];
out.attribution = '© OpenStreetMap contributors (ODbL)';
writeFileSync(new URL('../data/lorraine.json', import.meta.url), JSON.stringify(out));
console.log(`roads ${out.roads.length}, lots ${out.lots.length}, water ${out.water.length}, streams ${out.streams.length}, woods ${out.woods.length}, parks ${out.parks.length}, rings ${boundary.length}`, out.bounds);
