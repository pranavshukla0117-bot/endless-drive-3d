// Procedural vehicle models. Forward is -Z, ground is y = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Parts, mat } from '../utils.js';

const box = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const cyl = (r, h, n = 16, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n);

/** Extrudes a side profile [[z,y],...] across the vehicle width. */
function profile(points, width, bevel = 0.08) {
  const s = new THREE.Shape();
  points.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

const shared = {
  rubber: mat('#15161a', { roughness: 0.95 }),
  rim: mat('#cfd4da', { metalness: 0.9, roughness: 0.25 }),
  dark: mat('#23262c', { roughness: 0.6, metalness: 0.3 }),
  chrome: mat('#e8edf2', { metalness: 1, roughness: 0.15 }),
  glass: mat('#1b2a3a', { metalness: 0.9, roughness: 0.08 }),
  skin: mat('#3a4150', { roughness: 0.8 }),
};
export const lampMats = {
  head: mat('#fff7dc', { emissive: '#fff1c0', emissiveIntensity: 0.3 }),
  tail: mat('#8a0b0b', { emissive: '#ff1a1a', emissiveIntensity: 0.5 }),
  amber: mat('#ff9d1e', { emissive: '#ff8800', emissiveIntensity: 0.4 }),
};

function makeWheel(radius, width, spokes) {
  const p = new Parts();
  const half = width / 2;
  const tyre = [[radius * 0.62, -half], [radius * 0.9, -half], [radius, -half * 0.6], [radius, half * 0.6], [radius * 0.9, half], [radius * 0.62, half]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  p.add(shared.rubber, new THREE.LatheGeometry(tyre, 22), [0, 0, 0], [0, 0, Math.PI / 2]);
  p.add(shared.rim, new THREE.TorusGeometry(radius * 0.6, radius * 0.07, 6, 20), [half * 0.8, 0, 0], [0, Math.PI / 2, 0]);
  p.add(shared.rim, new THREE.TorusGeometry(radius * 0.6, radius * 0.07, 6, 20), [-half * 0.8, 0, 0], [0, Math.PI / 2, 0]);
  p.add(shared.dark, cyl(radius * 0.55, width * 0.4, 18), [0, 0, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI;
    p.add(shared.rim, box(width * 0.82, radius * 1.18, radius * 0.11, 0.01), [0, 0, 0], [a, 0, 0]);
  }
  p.add(shared.chrome, cyl(radius * 0.16, width * 1.04, 10), [0, 0, 0], [0, 0, Math.PI / 2]);
  return p.build();
}

function arches(p, paint, x, z, r) {
  for (const s of [-1, 1]) p.add(paint, new THREE.TorusGeometry(r * 1.14, 0.07, 6, 16, Math.PI), [s * x, r, z], [0, Math.PI / 2, 0]);
}

function lamps(p, x, y, front, rear) {
  for (const s of [-1, 1]) {
    p.add(lampMats.head, box(0.38, 0.14, 0.08), [s * x, y, front]);
    p.add(lampMats.tail, box(0.4, 0.14, 0.08), [s * x, y, rear]);
    p.add(lampMats.amber, box(0.1, 0.12, 0.1), [s * (x + 0.23), y, front + 0.03]);
  }
}

const builders = {
  sedan(p, paint, w) {
    p.add(paint, profile([[-2.25, 0.4], [-2.25, 0.82], [-1.95, 0.98], [-0.95, 1.05], [1.45, 1.08], [2.2, 1.0], [2.25, 0.4]], 1.9), [0, 0, 0]);
    p.add(shared.glass, profile([[-1.0, 1.03], [-0.35, 1.55], [0.85, 1.55], [1.55, 1.05]], 1.68, 0.04), [0, 0, 0]);
    p.add(paint, profile([[-0.45, 1.5], [-0.3, 1.61], [0.8, 1.61], [0.98, 1.49]], 1.74, 0.04), [0, 0, 0]);
    for (const s of [-1, 1]) {
      p.add(paint, box(0.06, 0.52, 0.12), [s * 0.845, 1.3, 0.25]);
      p.add(paint, box(0.28, 0.14, 0.18), [s * 1.06, 1.12, -0.85]);
      p.add(shared.chrome, box(0.03, 0.05, 0.22), [s * 0.96, 0.9, 0.0]);
      p.add(shared.chrome, cyl(0.07, 0.25, 10), [s * 0.6, 0.45, 2.22], [Math.PI / 2, 0, 0]);
    }
    p.add(shared.dark, box(1.86, 0.22, 4.52), [0, 0.42, 0]);
    p.add(shared.dark, box(0.8, 0.22, 0.08), [0, 0.65, -2.25]);
    p.add(paint, box(1.7, 0.06, 0.28), [0, 1.14, 2.05]);
    lamps(p, 0.62, 0.8, -2.27, 2.27);
    arches(w, shared.dark, 0.93, -1.45, 0.36); arches(w, shared.dark, 0.93, 1.45, 0.36);
    return { r: 0.36, ww: 0.3, axles: [-1.45, 1.45], track: 0.86, spokes: 5, head: [0.62, 0.8, -2.3], exhaust: [0.6, 0.45, 2.4] };
  },
  suv(p, paint, w) {
    p.add(paint, profile([[-2.3, 0.6], [-2.3, 1.15], [-1.9, 1.32], [-1.0, 1.4], [2.35, 1.42], [2.35, 0.6]], 2.05), [0, 0, 0]);
    p.add(shared.glass, profile([[-1.05, 1.38], [-0.62, 2.02], [1.95, 2.02], [2.28, 1.4]], 1.86, 0.04), [0, 0, 0]);
    p.add(paint, box(1.95, 0.14, 2.75), [0, 2.07, 0.68]);
    for (const s of [-1, 1]) {
      for (const z of [0.05, 1.05]) p.add(paint, box(0.07, 0.66, 0.13), [s * 0.93, 1.72, z]);
      p.add(shared.chrome, box(0.06, 0.06, 2.4), [s * 0.75, 2.25, 0.65]);
      for (const z of [-0.4, 1.7]) p.add(shared.dark, box(0.07, 0.12, 0.1), [s * 0.75, 2.18, z]);
      p.add(shared.dark, box(0.28, 0.08, 2.0), [s * 1.08, 0.55, 0]);
      p.add(paint, box(0.3, 0.2, 0.2), [s * 1.14, 1.5, -0.85]);
    }
    p.add(shared.dark, box(2.0, 0.34, 4.72), [0, 0.65, 0]);
    p.add(shared.chrome, box(0.9, 0.34, 0.06), [0, 1.02, -2.32]);
    p.add(shared.rubber, cyl(0.42, 0.28, 20), [0, 1.18, 2.46], [Math.PI / 2, 0, 0]);
    p.add(shared.rim, cyl(0.2, 0.3, 12), [0, 1.18, 2.47], [Math.PI / 2, 0, 0]);
    lamps(p, 0.72, 1.12, -2.32, 2.37);
    arches(w, shared.dark, 1.01, -1.5, 0.46); arches(w, shared.dark, 1.01, 1.55, 0.46);
    return { r: 0.46, ww: 0.38, axles: [-1.5, 1.55], track: 0.96, spokes: 6, head: [0.72, 1.12, -2.35], exhaust: [0.7, 0.55, 2.45] };
  },
  truck(p, paint) {
    const cargo = mat('#d9dde2', { roughness: 0.55, metalness: 0.35 });
    p.add(paint, profile([[-3.5, 0.95], [-3.5, 1.95], [-3.25, 2.85], [-2.9, 3.05], [-1.55, 3.05], [-1.55, 0.95]], 2.4, 0.12), [0, 0, 0]);
    p.add(shared.glass, box(2.1, 0.82, 0.06), [0, 2.42, -3.40], [0.27, 0, 0]);
    for (const s of [-1, 1]) {
      p.add(shared.glass, box(0.05, 0.7, 1.0), [s * 1.2, 2.4, -2.35]);
      p.add(shared.dark, box(0.08, 0.6, 0.18), [s * 1.42, 2.3, -3.15]);
      p.add(shared.dark, box(0.3, 0.05, 0.05), [s * 1.3, 2.5, -3.15]);
      p.add(shared.chrome, cyl(0.1, 2.2, 12), [s * 0.95, 2.4, -1.4]);
      p.add(shared.chrome, cyl(0.35, 1.1, 16), [s * 0.9, 0.85, -0.7], [Math.PI / 2, 0, 0]);
      for (let z = -1.0; z <= 3.4; z += 0.55) p.add(shared.rim, box(0.05, 1.9, 0.08), [s * 1.23, 2.3, z]);
      p.add(shared.rubber, box(0.55, 0.6, 0.05), [s * 0.9, 0.55, 3.5]);
      p.add(lampMats.amber, box(0.12, 0.08, 0.08), [s * 0.9, 3.12, -2.9]);
    }
    p.add(cargo, box(2.42, 2.15, 4.7, 0.08), [0, 2.3, 1.18]);
    p.add(shared.dark, box(0.04, 1.95, 0.03), [0, 2.3, 3.54]);
    p.add(shared.dark, box(1.5, 0.3, 6.9), [0, 0.95, 0]);
    p.add(shared.chrome, box(2.4, 0.35, 0.25), [0, 0.85, -3.5]);
    p.add(shared.dark, box(1.4, 0.55, 0.08), [0, 1.45, -3.52]);
    for (let i = 0; i < 4; i++) p.add(shared.chrome, box(1.3, 0.05, 0.05), [0, 1.25 + i * 0.13, -3.56]);
    lamps(p, 0.85, 1.12, -3.65, 3.52);
    return { r: 0.55, ww: 0.45, axles: [-2.5, 1.5, 2.75], track: 1.02, spokes: 4, head: [0.85, 1.12, -3.68], exhaust: [0.95, 3.6, -1.4] };
  },
  bike(p, paint) {
    const rod = (material, a, b, r) => {
      const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      const e = new THREE.Euler().setFromQuaternion(q);
      p.add(material, cyl(r, d.length(), 10), va.addScaledVector(d, 0.5).toArray(), [e.x, e.y, e.z]);
    };
    p.add(paint, new THREE.SphereGeometry(0.3, 16, 12), [0, 0.92, -0.18], [0, 0, 0], [0.85, 0.75, 1.5]);
    p.add(paint, profile([[-0.85, 0.85], [-0.75, 1.15], [-0.5, 1.05], [-0.4, 0.6], [-0.7, 0.6]], 0.42), [0, 0, 0]);
    p.add(paint, profile([[0.4, 0.82], [1.05, 1.08], [1.0, 0.9], [0.45, 0.7]], 0.3), [0, 0, 0]);
    p.add(shared.rubber, box(0.32, 0.12, 0.72), [0, 0.93, 0.33]);
    p.add(shared.dark, box(0.34, 0.36, 0.55), [0, 0.55, -0.05]);
    for (let i = 0; i < 4; i++) p.add(shared.chrome, box(0.4, 0.025, 0.4), [0, 0.47 + i * 0.08, -0.1]);
    for (const s of [-1, 1]) {
      rod(shared.chrome, [s * 0.13, 0.34, -0.8], [s * 0.13, 1.18, -0.53], 0.035);
      rod(shared.dark, [s * 0.14, 0.34, 0.75], [s * 0.14, 0.6, 0.1], 0.045);
      rod(shared.dark, [s * 0.05, 1.18, -0.55], [s * 0.38, 1.2, -0.45], 0.025);
      // rider
      rod(shared.skin, [s * 0.12, 1.02, 0.38], [s * 0.22, 0.92, -0.08], 0.09);
      rod(shared.skin, [s * 0.22, 0.92, -0.08], [s * 0.22, 0.46, 0.1], 0.07);
      rod(shared.skin, [s * 0.23, 1.55, -0.05], [s * 0.34, 1.23, -0.44], 0.065);
    }
    rod(shared.chrome, [0.2, 0.45, 0.0], [0.22, 0.55, 0.95], 0.06);
    p.add(shared.skin, box(0.42, 0.66, 0.28, 0.12), [0, 1.33, 0.12], [-0.6, 0, 0]);
    p.add(paint, box(0.34, 0.4, 0.06), [0, 1.38, 0.27], [-0.6, 0, 0]);
    p.add(paint, new THREE.SphereGeometry(0.2, 16, 12), [0, 1.8, -0.13]);
    p.add(shared.glass, box(0.3, 0.1, 0.1), [0, 1.8, -0.3]);
    p.add(lampMats.head, new THREE.SphereGeometry(0.11, 12, 8), [0, 1.02, -0.82]);
    p.add(lampMats.tail, box(0.18, 0.08, 0.08), [0, 1.03, 1.07]);
    return { r: 0.36, ww: 0.17, axles: [-0.8, 0.75], track: 0, spokes: 5, head: [0, 1.02, -0.95], exhaust: [0.22, 0.55, 1.0] };
  },
};

const DEFAULT_PAINT = { bike: '#f2a100', sedan: '#c3142d', suv: '#1663a8', truck: '#1f8a5b' };

/** Returns { group, body (suspended), wheels, info }. Geometry is merged per material. */
export function buildVehicle(type, color = DEFAULT_PAINT[type]) {
  const paint = mat(color, { metalness: 0.65, roughness: 0.28 });
  const bodyParts = new Parts(), wheelArches = new Parts();
  const info = builders[type](bodyParts, paint, wheelArches);
  const group = new THREE.Group();
  const body = bodyParts.build();
  wheelArches.build(body);
  group.add(body);
  const wheels = [];
  const template = makeWheel(info.r, info.ww, info.spokes);
  for (const z of info.axles) {
    for (const s of info.track ? [-1, 1] : [0]) {
      const wheel = template.clone();
      wheel.position.set(s * info.track, info.r, z);
      group.add(wheel);
      wheels.push(wheel);
    }
  }
  return { group, body, wheels, info };
}
