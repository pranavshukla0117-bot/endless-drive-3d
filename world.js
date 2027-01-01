// Endless road: a ring of segments that scroll toward the player and are recycled.
// All segments share geometry, and terrain height is periodic in z, so there are no seams.
import * as THREE from 'three';
import { GAME, QUALITY } from '../config.js';
import { mat, rand } from '../utils.js';
import { makeTextures } from './textures.js';
import { sceneryKinds, randomIn } from './scenery.js';

export const SEG = 40;

const heightAt = (x, z) => {
  const d = Math.max(0, Math.abs(x) - 14);
  const w = (Math.PI * 2 * z) / SEG;
  return Math.min(1, d / 30) * (1.6 + Math.sin(x * 0.11 + w) * 1.1 + Math.sin(x * 0.047 - w * 2) * 0.9);
};

export class World {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.segments = [];
    this.key = '';
  }

  build(world, snowy, quality) {
    const key = [world, snowy, quality].join('|');
    if (key === this.key) return;
    this.dispose();
    this.key = key;
    const Q = QUALITY[quality];
    const tex = (this.tex = makeTextures(world, snowy));
    this.roadMat = mat('#ffffff', { map: tex.road, roughness: 0.9 });
    const groundMat = mat('#ffffff', { map: tex.ground, roughness: 1 });
    const shoulderMat = mat('#ffffff', { map: tex.shoulder, roughness: 1 });

    const plane = (w, segX, segZ, x, y, terrain) => {
      const g = new THREE.PlaneGeometry(w, SEG, segX, segZ).rotateX(-Math.PI / 2);
      g.translate(x, y, 0);
      if (terrain) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, y + heightAt(p.getX(i), p.getZ(i)));
        g.computeVertexNormals();
      }
      return g;
    };
    const roadGeo = plane(GAME.roadHalfWidth * 2, 1, 1, 0, 0.012);
    const shoulderGeo = plane(2.2, 1, 1, 0, 0.008);
    const groundL = plane(150, 30, 10, -(GAME.roadHalfWidth + 77), 0, true);
    const groundR = plane(150, 30, 10, GAME.roadHalfWidth + 77, 0, true);
    const baseGeo = plane(GAME.roadHalfWidth * 2 + 4.6, 1, 1, 0, -0.01);

    const { kinds, glow } = sceneryKinds(world, snowy);
    this.kinds = kinds; this.glow = glow;
    this.shared = { geos: [roadGeo, shoulderGeo, groundL, groundR, baseGeo, ...kinds.map((k) => k.geo)], mats: [this.roadMat, groundMat, shoulderMat, glow, ...new Set(kinds.map((k) => k.material))] };

    const surface = (geo, m, x = 0) => { const o = new THREE.Mesh(geo, m); o.position.x = x; o.receiveShadow = true; return o; };
    for (let i = 0; i < Q.segments; i++) {
      const g = new THREE.Group();
      g.add(surface(roadGeo, this.roadMat), surface(shoulderGeo, shoulderMat, -8.1), surface(shoulderGeo, shoulderMat, 8.1),
        surface(groundL, groundMat), surface(groundR, groundMat), surface(baseGeo, shoulderMat));
      g.userData.inst = kinds.map((k) => {
        const total = k.fixed ? (SEG / k.fixed.every) * (k.right ? 1 : 2) : Math.max(1, Math.round(k.count * Q.density * 2));
        const im = new THREE.InstancedMesh(k.geo, k.material, total);
        im.castShadow = k.shadow && quality !== 'low';
        im.receiveShadow = false;
        g.add(im);
        return im;
      });
      g.position.z = SEG - i * SEG;
      this.populate(g);
      this.root.add(g);
      this.segments.push(g);
    }
  }

  populate(seg) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    this.kinds.forEach((k, ki) => {
      const im = seg.userData.inst[ki];
      let n = im.count = im.instanceMatrix.count;
      if (!k.fixed && k.count < 1 && Math.random() > k.count) im.count = n = 0;
      for (let i = 0; i < n; i++) {
        if (k.fixed) {
          const per = SEG / k.fixed.every;
          const side = k.right ? 1 : i < per ? -1 : 1;
          p.set(side * k.fixed.x, k.fixed.y || 0, -SEG / 2 + (i % per) * k.fixed.every);
          q.identity(); s.setScalar(1);
        } else {
          const size = randomIn(k.scale);
          const side = Math.random() < 0.5 ? -1 : 1;
          // keep large objects clear of the road
          const x = side * Math.max(randomIn(k.x), GAME.roadHalfWidth + 2.6 + size * 1.5);
          const z = rand(-SEG / 2, SEG / 2);
          p.set(x, heightAt(x, z) - 0.06 * size, z);
          q.setFromAxisAngle(up, rand(0, Math.PI * 2));
          s.set(size, size * (k.squash || 1) * rand(0.85, 1.15), size);
        }
        im.setMatrixAt(i, m.compose(p, q, s));
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    });
  }

  setSurface(wet, snowy, lampPower) {
    const r = this.roadMat, isWet = wet > 0.3 && !snowy;
    r.roughness = isWet ? 0.75 - wet * 0.35 : 0.9;
    r.metalness = isWet ? wet * 0.35 : 0.02;
    r.roughnessMap = isWet ? this.tex.puddles : null;
    r.color.setScalar(1 - (isWet ? wet * 0.35 : 0));
    r.envMapIntensity = isWet ? 1.6 : 0.5;
    r.needsUpdate = true;
    this.glow.emissiveIntensity = lampPower * 3;
  }

  scroll(dz) {
    const len = this.segments.length * SEG;
    for (const s of this.segments) {
      s.position.z += dz;
      if (s.position.z > SEG * 1.5) { s.position.z -= len; this.populate(s); }
    }
  }

  dispose() {
    for (const s of this.segments) { s.userData.inst.forEach((i) => i.dispose()); this.root.remove(s); }
    this.segments = [];
    if (!this.shared) return;
    this.shared.geos.forEach((g) => g.dispose());
    this.shared.mats.forEach((m) => m.dispose());
    Object.values(this.tex).forEach((t) => t.dispose());
    this.shared = null;
  }
}
