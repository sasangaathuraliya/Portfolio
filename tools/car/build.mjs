// Turns the downloaded STL (28 MB) into a small coloured model for car.html.
// Run from this folder: npm install, then npm run build
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { save } from './save.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const source = path.join(root, 'src/Models/ferrari-f1-2022-sf90-1.snapshot.2/ferrari_sf90.stl');
const target = path.join(root, 'car/car.glb');
// How far (mm) each smaller surface may drift from the original. Paint is tightest: the thin black
// panels lie right on top of it, and it shows through them if it moves.
const ERROR_MM = { paint: 0.08, carbon: 0.7, tyre: 0.7, rim: 0.7 };

// Source axes (mm): x is width, y is length with the nose at low y, z is height
const WHEELS = { front: -1628, rear: 1956, height: 362 };
const MID_LENGTH = -103;

const MATERIALS = {
    paint: { colour: '#a80f17', metal: 0.35, rough: 0.42 },
    carbon: { colour: '#1b1e22', metal: 0.4, rough: 0.45 },
    tyre: { colour: '#0d0d0e', metal: 0, rough: 0.92 },
    rim: { colour: '#3a3f45', metal: 0.85, rough: 0.35 },
};

// ---- read the STL and join shared corners ----
const data = fs.readFileSync(source);
const count = data.readUInt32LE(80);
const lookup = new Map();
const points = [];
const parent = [];
const corners = new Uint32Array(count * 3);
const find = (a) => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
};
for (let t = 0; t < count; t++) {
    for (let v = 0; v < 3; v++) {
        const at = 84 + t * 50 + 12 + v * 12;
        const p = [data.readFloatLE(at), data.readFloatLE(at + 4), data.readFloatLE(at + 8)];
        const key = p.map((value) => Math.round(value * 100)).join('_');
        let id = lookup.get(key);
        if (id === undefined) {
            id = points.length;
            lookup.set(key, id);
            points.push(p);
            parent.push(id);
        }
        corners[t * 3 + v] = id;
    }
    const a = find(corners[t * 3]);
    parent[find(corners[t * 3 + 1])] = a;
    parent[find(corners[t * 3 + 2])] = a;
}

// ---- measure each separate piece and give it a material ----
const pieces = new Map();
for (let t = 0; t < count; t++) {
    const key = find(corners[t * 3]);
    let piece = pieces.get(key);
    if (!piece) pieces.set(key, (piece = { triangles: [], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }));
    piece.triangles.push(t);
    for (let v = 0; v < 3; v++) {
        const p = points[corners[t * 3 + v]];
        for (let k = 0; k < 3; k++) {
            piece.min[k] = Math.min(piece.min[k], p[k]);
            piece.max[k] = Math.max(piece.max[k], p[k]);
        }
    }
}

function materialFor({ min, max }) {
    const centre = min.map((value, k) => (value + max[k]) / 2);
    const size = min.map((value, k) => max[k] - value);
    const atWheel = Math.abs(centre[0]) > 550 &&
        [WHEELS.front, WHEELS.rear].some((y) => Math.hypot(centre[1] - y, centre[2] - WHEELS.height) < 140);
    if (atWheel) return Math.max(size[1], size[2]) > 560 ? 'tyre' : 'rim';
    // the long body shell and the two sidepod pieces carry the paint
    return size[1] > 2500 ? 'paint' : 'carbon';
}

const groups = Object.fromEntries(Object.keys(MATERIALS).map((name) => [name, []]));
for (const piece of pieces.values()) groups[materialFor(piece)].push(...piece.triangles);

// ---- reduce, turn upright (metres, nose towards +z) and write ----
await save({
    groups, points, corners, materials: MATERIALS, errors: ERROR_MM, target,
    upright: (x, y, z) => [x / 1000, z / 1000, -(y - MID_LENGTH) / 1000],
});
