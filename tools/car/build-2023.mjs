// Turns Juan Chavez's IGES model (60 MB of CAD surfaces) into a small coloured model for car.html.
// Run from this folder: npm install, then node build-2023.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import occtImport from 'occt-import-js';
import { save } from './save.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const source = path.join(root, 'src/Models/F1 2023 Model (by Juan Chavez IngenioJC)/F1 2023 Model (Juan Chavez).igs');
const target = path.join(root, 'car/car-2023.glb');
// How far (mm) each smaller surface may drift from the original
const ERROR_MM = { paint: 0.5, carbon: 0.8, tyre: 0.8, rim: 0.8 };

// Source axes (mm): x is length with the nose at low x, y is width, z is height
const WHEELS = [105, 3705];   // where the front and rear axles are along x
const AXLE_Z = 334;
const MID_LENGTH = 1611;
const GROUND = -30;

const MATERIALS = {
    paint: { colour: '#d96412', metal: 0.3, rough: 0.4 },
    carbon: { colour: '#1b1e22', metal: 0.4, rough: 0.45 },
    tyre: { colour: '#0d0d0e', metal: 0, rough: 0.92 },
    rim: { colour: '#3a3f45', metal: 0.85, rough: 0.35 },
};

// ---- read the surfaces as triangles ----
const occt = await occtImport();
const result = occt.ReadIgesFile(new Uint8Array(fs.readFileSync(source)), {
    linearUnit: 'millimeter', linearDeflectionType: 'absolute_value', linearDeflection: 1.5, angularDeflection: 0.35,
});
if (!result.success) throw new Error('The IGES file could not be read');

// ---- every CAD surface gets one material, from where it sits on the car ----
function materialFor(p) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 3) {
        for (let k = 0; k < 3; k++) {
            min[k] = Math.min(min[k], p[i + k]);
            max[k] = Math.max(max[k], p[i + k]);
        }
    }
    const [x, y] = min.map((value, k) => (value + max[k]) / 2);
    const outer = Math.max(Math.abs(min[1]), Math.abs(max[1]));
    const inner = min[1] * max[1] < 0 ? 0 : Math.min(Math.abs(min[1]), Math.abs(max[1]));
    for (const axle of WHEELS) {
        let near = Infinity, far = 0;
        for (let i = 0; i < p.length; i += 3) {
            const r = Math.hypot(p[i] - axle, p[i + 2] - AXLE_Z);
            near = Math.min(near, r);
            far = Math.max(far, r);
        }
        if (inner > 520 && far < 368) return far > 250 ? 'tyre' : 'rim';
        if (Math.abs(x - axle) < 550 && Math.abs(y) > 220) return 'carbon'; // suspension and brake ducts
    }
    if (max[2] < 160) return 'carbon';                        // floor and diffuser
    let height = 0;
    for (let i = 2; i < p.length; i += 3) height += p[i] / (p.length / 3);
    if (x > 300 && height < 230) return 'carbon';             // the rest of the underside
    if (x < -200 && outer > 260) return 'carbon';             // front wing
    if (x > 3650 && max[2] > 450) return 'carbon';            // rear wing
    if (x > 700 && x < 2000 && max[2] > 690) return 'carbon'; // halo
    return 'paint';
}

const points = [];
const corners = [];
const groups = Object.fromEntries(Object.keys(MATERIALS).map((name) => [name, []]));
const lookup = new Map();
for (const mesh of result.meshes) {
    const p = mesh.attributes.position.array;
    const ids = [];
    for (let i = 0; i < p.length; i += 3) {
        const point = [p[i], p[i + 1], p[i + 2]];
        const key = point.map((value) => Math.round(value * 100)).join('_'); // join shared corners
        let id = lookup.get(key);
        if (id === undefined) {
            id = points.length;
            lookup.set(key, id);
            points.push(point);
        }
        ids.push(id);
    }
    const group = groups[materialFor(p)];
    const index = mesh.index.array;
    for (let i = 0; i < index.length; i += 3) {
        group.push(corners.length / 3);
        corners.push(ids[index[i]], ids[index[i + 1]], ids[index[i + 2]]);
    }
}

// ---- reduce, turn upright (metres, nose towards +z) and write ----
await save({
    groups, points, corners, materials: MATERIALS, errors: ERROR_MM, target,
    upright: (x, y, z) => [-y / 1000, (z - GROUND) / 1000, -(x - MID_LENGTH) / 1000],
});
