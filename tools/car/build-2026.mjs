// The 2026 car: "F1 2026 cad concept" by Qvist_designs (sketchfab.com/Qvist_Designs), CC BY 4.0.
// The download has one plain material, so the colours are chosen here by position. Run: npm run build
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from './load2026.mjs';
import { save } from './save.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const source = path.join(root, 'src/Models/f1-2026-cad-concept/f1_2026_cad_concept.glb');

// Source axes (mm): x is length with the nose at low x, y is height, z is width
const WHEELS = { x: [-55, 3345], height: 329 };
const GROUND = -30.8;
const MID_LENGTH = 1398;

const materials = {
    paint: { colour: '#165887', metal: 0.45, rough: 0.38 },
    carbon: { colour: '#1b1e22', metal: 0.4, rough: 0.45 },
    tyre: { colour: '#0d0d0e', metal: 0, rough: 0.92 },
    rim: { colour: '#3a3f45', metal: 0.85, rough: 0.35 },
};
const errors = { paint: 0.9, carbon: 1.2, tyre: 2.2, rim: 1.6 };

const { points, corners, pieces } = await load(source);
const groups = { paint: [], carbon: [], tyre: [], rim: [] };
const out = [];              // corner numbers of the finished triangles
const emit = (name, triangle) => { groups[name].push(out.length / 3); out.push(...triangle); };

// Cuts triangles along a straight line (axis: 0 = x, 1 = y, 2 = z), so colours can change cleanly there
const cuts = new Map();      // one shared point per cut edge, so no gaps open between neighbours
function cut(triangles, axis, value) {
    const result = [];
    for (const triangle of triangles) {
        const above = triangle.map((id) => points[id][axis] > value);
        const count = above.filter(Boolean).length;
        if (count === 0 || count === 3) { result.push(triangle); continue; }
        // turn the triangle (keeping its direction) so the corner alone on its side comes first
        const lone = above.indexOf(count === 1);
        const [a, b, c] = [0, 1, 2].map((k) => triangle[(lone + k) % 3]);
        const split = (i, j) => {
            const [low, high] = i < j ? [i, j] : [j, i];
            const key = `${axis},${value},${low},${high}`;
            let id = cuts.get(key);
            if (id === undefined) {
                const t = (value - points[low][axis]) / (points[high][axis] - points[low][axis]);
                id = points.push(points[low].map((v, k) => v + (points[high][k] - v) * t)) - 1;
                cuts.set(key, id);
            }
            return id;
        };
        const ab = split(a, b), ac = split(a, c);
        result.push([a, ab, ac], [ab, b, c], [ab, c, ac]);
    }
    return result;
}

const middle = (triangle) => [0, 1, 2].map((a) => (points[triangle[0]][a] + points[triangle[1]][a] + points[triangle[2]][a]) / 3);
const asTriangles = (piece) => piece.triangles.map((t) => [corners[t * 3], corners[t * 3 + 1], corners[t * 3 + 2]]);

for (const piece of pieces) {
    const size = piece.max.map((v, a) => v - piece.min[a]);
    const centre = piece.max.map((v, a) => (v + piece.min[a]) / 2);
    const wheel = size[0] > 600 && size[0] < 800 && Math.abs(size[0] - size[1]) < 60;
    const body = size[0] > 4000;

    if (wheel) {
        const hub = WHEELS.x.reduce((best, at) => (Math.abs(centre[0] - at) < Math.abs(centre[0] - best) ? at : best));
        for (const triangle of asTriangles(piece)) {
            const [x, y] = middle(triangle);
            emit(Math.hypot(x - hub, y - WHEELS.height) > 235 ? 'tyre' : 'rim', triangle);
        }
    } else if (!body) {
        for (const triangle of asTriangles(piece)) emit('carbon', triangle);
    } else {
        let triangles = asTriangles(piece);
        for (const [axis, value] of [[0, -720], [0, 3400], [1, 130], [1, 190], [1, 640], [2, -185], [2, 185]]) {
            triangles = cut(triangles, axis, value);
        }
        for (const triangle of triangles) {
            const [x, y, z] = middle(triangle);
            const floor = y < 130;
            const frontWing = x < -720 && (Math.abs(z) > 185 || y < 190); // everything ahead of the wheels but the nose
            const rearWing = x > 3400 && y > 640;
            emit(floor || frontWing || rearWing ? 'carbon' : 'paint', triangle);
        }
    }
}

await save({
    groups, points, corners: out, materials, errors,
    upright: (x, y, z) => [z / 1000, (y - GROUND) / 1000, -(x - MID_LENGTH) / 1000],
    target: path.join(root, 'car/car-2026.glb'),
    flags: ['LockBorder'], // where paint meets black, the edges must stay put or gaps open
});
