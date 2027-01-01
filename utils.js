import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, ...o });
}

/** Geometry placed by position / rotation / scale, ready for merging. */
export function place(geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
    new THREE.Vector3(...s));
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  geo.dispose();
  return g.applyMatrix4(m);
}

/** Collects [geometry, material] parts and merges them to one mesh per material. */
export class Parts {
  constructor() { this.map = new Map(); }
  add(material, geo, p, r, s) {
    if (!this.map.has(material)) this.map.set(material, []);
    this.map.get(material).push(place(geo, p, r, s));
    return this;
  }
  build(parent = new THREE.Group(), shadows = true) {
    for (const [material, list] of this.map) {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = shadows && !material.transparent;
      mesh.receiveShadow = shadows;
      parent.add(mesh);
    }
    return parent;
  }
}

export function canvasTexture(size, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function speckle(ctx, size, base, colors, n, r = [0.5, 2]) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = pick(colors);
    ctx.globalAlpha = rand(0.15, 0.55);
    ctx.beginPath(); ctx.arc(rand(0, size), rand(0, size), rand(...r), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
