// Scenery "kinds": merged geometry + material, drawn with InstancedMesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, place, rand } from '../utils.js';

function colored(geo, color) {
  const c = new THREE.Color(color), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
const part = (geo, color, p, r, s) => colored(place(geo, p, r, s), color);
const merge = (list) => { const g = mergeGeometries(list, false); list.forEach((l) => l.dispose()); return g; };
const cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);

export function rockGeometry(color) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + Math.sin(v.x * 5.1 + v.y * 3.3) * 0.18 + Math.cos(v.z * 4.7 - v.y * 2.1) * 0.16;
    v.multiplyScalar(k); v.y *= 0.65;
    p.setXYZ(i, v.x, v.y + 0.3, v.z);
  }
  g.computeVertexNormals();
  return colored(g, color);
}

function crater() {
  const pts = [[0.0, 0.02], [0.6, 0.04], [0.82, 0.22], [1.0, 0.3], [1.18, 0.12], [1.5, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 22);
  const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    c.set(r < 0.7 ? '#4a4b50' : r < 1.1 ? '#b5b6bc' : '#85868b').toArray(a, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.toNonIndexed();
}

const strip = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };

/** count = per 40 m segment at High; x = distance from road centre; y sinks into ground. */
export function sceneryKinds(world, snowy) {
  const m = (o = {}) => mat('#ffffff', { vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide, ...o });
  const solid = m(), glow = mat('#fff3c4', { emissive: '#ffd27a', emissiveIntensity: 0 });
  const leaf = (c) => (snowy ? '#cfdbe4' : c);
  const kinds = [];
  const add = (geo, o) => kinds.push({ geo: strip(geo), material: solid, scale: [0.8, 1.3], shadow: true, ...o });

  if (world === 'earth') {
    add(merge([part(cyl(0.2, 0.3, 2), '#6b4a2f', [0, 1, 0]), part(cone(1.6, 2.4), leaf('#2f6b35'), [0, 2.7, 0]), part(cone(1.25, 2.1), leaf('#3a7d3f'), [0, 3.9, 0]), part(cone(0.8, 1.6), leaf('#48914a'), [0, 5, 0])]), { count: 14, x: [11, 34] });
    add(merge([part(cyl(0.18, 0.28, 2.6), '#7a5636', [0, 1.3, 0]), part(new THREE.IcosahedronGeometry(1.5, 0), leaf('#4f8f36'), [0, 3.4, 0]), part(new THREE.IcosahedronGeometry(1.1, 0), leaf('#62a23f'), [0.9, 2.9, 0.3]), part(new THREE.IcosahedronGeometry(1, 0), leaf('#5b9a3a'), [-0.8, 3, -0.4])]), { count: 7, x: [11, 30] });
    add(merge([part(new THREE.IcosahedronGeometry(0.6, 0), leaf('#477f33'), [0, 0.35, 0]), part(new THREE.IcosahedronGeometry(0.45, 0), leaf('#5c9440'), [0.55, 0.25, 0.1])]), { count: 16, x: [9.6, 24], shadow: false });
    add(rockGeometry('#8d8a82'), { count: 4, x: [10, 30], scale: [0.25, 0.8] });
    add(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), { count: 2, x: [60, 120], scale: [14, 30], squash: 0.5, shadow: false, material: mat(snowy ? '#dbe4ee' : '#54813a', { roughness: 1 }) });
    // Roadside fence posts and lamp posts at fixed spacing
    add(merge([part(new THREE.BoxGeometry(0.14, 0.9, 0.14), '#d8d2c4', [0, 0.45, 0]), part(new THREE.BoxGeometry(0.08, 0.1, 5), '#d8d2c4', [0, 0.7, 2.5])]), { count: 8, fixed: { x: 9.3, every: 5 }, scale: [1, 1] });
    add(merge([part(cyl(0.09, 0.14, 6), '#555b66', [0, 3, 0]), part(new THREE.BoxGeometry(1.5, 0.1, 0.12), '#555b66', [-0.7, 6, 0])]), { count: 1, fixed: { x: 8.6, every: 40 }, scale: [1, 1], right: true });
    add(new THREE.BoxGeometry(0.55, 0.16, 0.3), { count: 1, fixed: { x: 7.25, every: 40, y: 5.95 }, scale: [1, 1], right: true, material: glow, shadow: false });
  } else if (world === 'moon') {
    add(crater(), { count: 7, x: [12, 45], scale: [1.2, 3.8], squash: 0.8, shadow: false, material: m({ flatShading: false }) });
    add(rockGeometry('#8a8b90'), { count: 22, x: [9.5, 36], scale: [0.2, 1.1] });
    add(rockGeometry('#6d6e74'), { count: 4, x: [16, 48], scale: [1.5, 3.5] });
    add(colored(cone(1, 1, 7).toNonIndexed().translate(0, 0.5, 0), '#6f7077'), { count: 2, x: [70, 130], scale: [16, 34], squash: 0.6, shadow: false });
    add(merge([part(cyl(0.06, 0.06, 3), '#cfd3da', [0, 1.5, 0]), part(new THREE.BoxGeometry(1.6, 0.08, 0.9), '#27407a', [0, 2.9, 0], [0.5, 0, 0]), part(new THREE.SphereGeometry(0.12, 8, 6), '#ff5a3a', [0, 3.15, 0])]), { count: 1, x: [10, 14], scale: [0.9, 1.1] });
    add(merge([part(new THREE.SphereGeometry(2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#d7dbe2', [0, 0, 0]), part(new THREE.BoxGeometry(1, 0.9, 1.4), '#9aa2ae', [1.9, 0.45, 0])]), { count: 0.3, x: [20, 34], scale: [1, 1.6] });
  } else {
    add(rockGeometry('#8a3517'), { count: 20, x: [9.5, 36], scale: [0.2, 1.2] });
    add(rockGeometry('#a8491f'), { count: 3, x: [18, 45], scale: [2, 4] });
    add(colored(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(), snowy ? '#e6d8d2' : '#c8662c'), { count: 5, x: [22, 55], scale: [5, 12], squash: 0.22, shadow: false, material: m({ flatShading: false }) });
    add(merge([part(cyl(0.6, 1, 0.55, 9), '#9c3f1c', [0, 0.27, 0]), part(cyl(0.48, 0.6, 0.25, 9), '#c9713c', [0, 0.65, 0]), part(cyl(0.4, 0.5, 0.25, 9), '#8e3a1a', [0, 0.9, 0])]), { count: 2, x: [65, 130], scale: [12, 30], shadow: false });
    add(merge([part(cyl(0.3, 0.7, 4, 6), '#99401d', [0, 2, 0]), part(cyl(0.55, 0.3, 0.9, 6), '#b9572a', [0, 4.3, 0])]), { count: 2, x: [14, 40] });
  }
  return { kinds, glow };
}

export const randomIn = ([a, b]) => rand(a, b);
