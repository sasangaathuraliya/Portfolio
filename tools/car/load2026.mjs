// Reads the 2026 GLB into one welded triangle list (millimetres) and finds its separate pieces
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

export async function load(file) {
    const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
    const lookup = new Map(), points = [], parent = [], corners = [];
    const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    for (const node of doc.getRoot().listNodes()) {
        const mesh = node.getMesh();
        if (!mesh) continue;
        const m = node.getWorldMatrix();
        for (const primitive of mesh.listPrimitives()) {
            const position = primitive.getAttribute('POSITION');
            const indices = primitive.getIndices();
            const count = indices ? indices.getCount() : position.getCount();
            const p = [0, 0, 0];
            for (let i = 0; i < count; i++) {
                position.getElement(indices ? indices.getScalar(i) : i, p);
                const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
                const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
                const z = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14];
                const key = `${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(z * 100)}`;
                let id = lookup.get(key);
                if (id === undefined) { id = points.length; lookup.set(key, id); points.push([x, y, z]); parent.push(id); }
                corners.push(id);
            }
        }
    }
    for (let t = 0; t < corners.length; t += 3) {
        parent[find(corners[t + 1])] = find(corners[t]);
        parent[find(corners[t + 2])] = find(corners[t]);
    }
    const pieces = new Map();
    for (let t = 0; t < corners.length / 3; t++) {
        const root = find(corners[t * 3]);
        let piece = pieces.get(root);
        if (!piece) pieces.set(root, (piece = { triangles: [], min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }));
        piece.triangles.push(t);
        for (let v = 0; v < 3; v++) for (let a = 0; a < 3; a++) {
            const value = points[corners[t * 3 + v]][a];
            piece.min[a] = Math.min(piece.min[a], value);
            piece.max[a] = Math.max(piece.max[a], value);
        }
    }
    return { points, corners, pieces: [...pieces.values()] };
}
