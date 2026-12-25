// Shared by both build scripts: shrink each colour group, turn the car upright and write a small GLB
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { BufferAttribute, BufferGeometry } from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const toLinear = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));

// groups: { name: [triangle numbers] }. errors: how far (mm) each may drift from the original.
// upright: turns a source point (mm) into metres with y up and the nose towards +z.
export async function save({ groups, points, corners, materials, errors, upright, target, flags = [] }) {
    await MeshoptSimplifier.ready;
    await MeshoptEncoder.ready;
    const doc = new Document();
    const buffer = doc.createBuffer();
    const scene = doc.createScene();
    let before = 0, kept = 0;

    for (const [name, triangles] of Object.entries(groups)) {
        if (!triangles.length) continue;
        const local = new Map();
        const position = [];
        const index = new Uint32Array(triangles.length * 3);
        triangles.forEach((t, i) => {
            for (let v = 0; v < 3; v++) {
                const id = corners[t * 3 + v];
                let at = local.get(id);
                if (at === undefined) {
                    local.set(id, (at = position.length / 3));
                    position.push(...points[id]);
                }
                index[i * 3 + v] = at;
            }
        });
        const [reduced] = MeshoptSimplifier.simplify(index, new Float32Array(position), 3, 0, errors[name], ['ErrorAbsolute', ...flags]);
        before += triangles.length;
        kept += reduced.length / 3;

        const turned = new Float32Array(position.length);
        for (let i = 0; i < position.length; i += 3) turned.set(upright(position[i], position[i + 1], position[i + 2]), i);
        let geometry = new BufferGeometry();
        geometry.setAttribute('position', new BufferAttribute(turned, 3));
        geometry.setIndex(new BufferAttribute(reduced, 1));
        // smooth shading on curves, sharp edges where faces meet at more than 36 degrees
        geometry = mergeVertices(toCreasedNormals(geometry, Math.PI / 5), 1e-4);

        const look = materials[name];
        const material = doc.createMaterial(name)
            .setBaseColorFactor([...toLinear(look.colour), 1])
            .setMetallicFactor(look.metal)
            .setRoughnessFactor(look.rough)
            .setDoubleSided(true);
        const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
        const primitive = doc.createPrimitive()
            .setAttribute('POSITION', accessor('VEC3', new Float32Array(geometry.attributes.position.array)))
            .setAttribute('NORMAL', accessor('VEC3', new Float32Array(geometry.attributes.normal.array)))
            .setIndices(accessor('SCALAR', new Uint32Array(geometry.index.array)))
            .setMaterial(material);
        scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)));
        console.log(name, triangles.length, '->', reduced.length / 3, 'triangles');
    }

    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    const io = new NodeIO()
        .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
        .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
    fs.mkdirSync(path.dirname(target), { recursive: true });
    await io.write(target, doc);
    console.log('total', before, '->', kept, 'triangles,', Math.round(fs.statSync(target).size / 1024), 'KB');
}
