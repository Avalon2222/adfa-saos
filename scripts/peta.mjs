/**
 * Membuat garis pantai untuk peta rute ekspor dari data Natural Earth (lewat paket world-atlas).
 * Jalankan: npm i --no-save world-atlas topojson-client && node scripts/peta.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";

const WEST = 28;
const EAST = 128;
const SOUTH = -14;
const NORTH = 36;
const SCALE = 10;

const world = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/land-50m.json", import.meta.url), "utf8"));
const land = feature(world, world.objects.land);

const inside = (point, edge) => (edge === 0 ? point[0] >= WEST : edge === 1 ? point[0] <= EAST : edge === 2 ? point[1] >= SOUTH : point[1] <= NORTH);
function cross(a, b, edge) {
  const t = edge < 2 ? ((edge === 0 ? WEST : EAST) - a[0]) / (b[0] - a[0]) : ((edge === 2 ? SOUTH : NORTH) - a[1]) / (b[1] - a[1]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
function clip(ring) {
  let points = ring;
  for (let edge = 0; edge < 4 && points.length; edge += 1) {
    const next = [];
    for (let index = 0; index < points.length; index += 1) {
      const a = points[index];
      const b = points[(index + 1) % points.length];
      if (inside(a, edge)) {
        next.push(a);
        if (!inside(b, edge)) next.push(cross(a, b, edge));
      } else if (inside(b, edge)) next.push(cross(a, b, edge));
    }
    points = next;
  }
  return points;
}

const parts = [];
const polygons = land.features.flatMap((item) => (item.geometry.type === "Polygon" ? [item.geometry.coordinates] : item.geometry.coordinates));
for (const polygon of polygons) {
  const ring = clip(polygon[0]);
  if (ring.length < 3) continue;
  const points = [];
  for (const [lon, lat] of ring) {
    const x = Math.round((lon - WEST) * SCALE);
    const y = Math.round((NORTH - lat) * SCALE);
    const last = points.at(-1);
    if (!last || Math.abs(last[0] - x) + Math.abs(last[1] - y) >= 3) points.push([x, y]);
  }
  if (points.length < 3) continue;
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  if (Math.max(...xs) - Math.min(...xs) < 4 && Math.max(...ys) - Math.min(...ys) < 4) continue;
  parts.push(`M${points.map((point) => point.join(" ")).join("L")}Z`);
}

const body = `/** Garis pantai dari Laut Merah sampai Indonesia. Dibuat scripts/peta.mjs dari data Natural Earth (domain publik). */
export const mapBox = { west: ${WEST}, east: ${EAST}, south: ${SOUTH}, north: ${NORTH}, scale: ${SCALE} } as const;

export const landPath =
  "${parts.join("")}";
`;
writeFileSync(new URL("../src/data/land.ts", import.meta.url), body);
console.log(parts.length, "pulau/benua,", body.length, "karakter");
