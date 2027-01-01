// Pooled traffic and obstacles. Meshes are built once and reused.
import * as THREE from 'three';
import { GAME, VEHICLES } from '../config.js';
import { buildVehicle } from '../vehicles/vehicles.js';
import { rockGeometry } from '../world/scenery.js';
import { Parts, mat, rand, pick, damp } from '../utils.js';

const SPAWN_Z = -230;

function obstacles() {
  const orange = mat('#ff6a00', { emissive: '#ff4400', emissiveIntensity: 0.35 });
  const white = mat('#f4f4f4', { emissive: '#ffffff', emissiveIntensity: 0.25 });
  const black = mat('#222');
  const cone = () => {
    const p = new Parts();
    for (const x of [-0.75, 0, 0.75]) {
      p.add(black, new THREE.BoxGeometry(0.6, 0.08, 0.6), [x, 0.04, 0]);
      p.add(orange, new THREE.CylinderGeometry(0.05, 0.25, 0.95, 12), [x, 0.55, 0]);
      p.add(white, new THREE.CylinderGeometry(0.12, 0.16, 0.18, 12), [x, 0.6, 0]);
    }
    return { mesh: p.build(), w: 2.1, l: 0.6 };
  };
  const barrier = () => {
    const p = new Parts();
    for (const x of [-1, 1]) p.add(black, new THREE.BoxGeometry(0.15, 1, 0.5), [x, 0.5, 0]);
    for (let i = 0; i < 6; i++) p.add(i % 2 ? white : orange, new THREE.BoxGeometry(0.42, 0.4, 0.14), [-1.05 + i * 0.42, 0.85, 0]);
    return { mesh: p.build(), w: 2.5, l: 0.5 };
  };
  const rock = () => {
    const geo = rockGeometry('#77706a');
    const m = new THREE.Mesh(geo, mat('#ffffff', { vertexColors: true, flatShading: true }));
    m.scale.set(1.15, 1.25, 1); m.castShadow = true;
    const g = new THREE.Group(); g.add(m);
    return { mesh: g, w: 2.2, l: 1.8 };
  };
  return [cone, barrier, rock, cone, barrier, rock];
}

export class Traffic {
  constructor(scene) {
    const colors = ['#e4e6ea', '#2a2d34', '#d98a13', '#6d35a8', '#0f8f8a', '#a81f3d', '#3567c9', '#8a8f99'];
    const cars = ['sedan', 'sedan', 'sedan', 'suv', 'suv', 'truck', 'bike', 'sedan'].map((type, i) => {
      const v = buildVehicle(type, colors[i]);
      return { mesh: v.group, wheels: v.wheels, radius: v.info.r, w: VEHICLES[type].width, l: VEHICLES[type].length, car: true };
    });
    this.pool = [...cars, ...obstacles().map((f) => ({ ...f(), car: false }))];
    this.pool.forEach((e) => { e.mesh.visible = false; e.active = false; scene.add(e.mesh); });
    this.gap = 0;
  }
  reset() {
    this.pool.forEach((e) => { e.active = false; e.mesh.visible = false; });
    this.gap = 20;
  }
  spawn(lane, car, z) {
    const free = this.pool.filter((e) => !e.active && e.car === car);
    if (!free.length) return;
    const e = pick(free);
    e.active = true; e.hit = false; e.passed = false; e.lane = lane;
    e.mesh.visible = true;
    e.mesh.position.set(GAME.lanes[lane], 0, z);
  }
  /** One row fills at most 2 of 4 lanes, with at most one static obstacle, so a way through exists. */
  spawnRow() {
    const lanes = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    const n = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < n; i++) this.spawn(lanes[i], i > 0 || Math.random() < 0.65, SPAWN_Z - rand(0, 3));
  }
  /** Returns { overtakes, hit } */
  update(dt, speed, player) {
    this.gap -= speed * dt;
    if (this.gap <= 0) { this.gap = rand(...GAME.rowGap); this.spawnRow(); }
    let overtakes = 0, hit = null;
    const trafficSpeed = GAME.trafficKmh / 3.6;
    for (const e of this.pool) {
      if (!e.active) continue;
      const p = e.mesh.position;
      p.z += (speed - (e.car ? trafficSpeed : 0)) * dt;
      if (e.car) {
        e.wheels.forEach((w) => (w.rotation.x -= (trafficSpeed / e.radius) * dt));
        // steer around obstacles ahead
        const blocked = (lane) => this.pool.some((o) => o !== e && o.active && o.lane === lane && (o.car ? Math.abs(o.mesh.position.z - p.z) < 12 : p.z - o.mesh.position.z > -6 && p.z - o.mesh.position.z < 30));
        if (blocked(e.lane)) {
          const next = [e.lane - 1, e.lane + 1].find((l) => l >= 0 && l < 4 && !blocked(l));
          if (next !== undefined) e.lane = next;
        }
        p.x = damp(p.x, GAME.lanes[e.lane], 2.5, dt);
      }
      const dx = Math.abs(p.x - player.x), dz = Math.abs(p.z);
      if (!e.hit && dx < (e.w + player.w) / 2 - 0.12 && dz < (e.l + player.l) / 2 - 0.15) { e.hit = true; hit = e; }
      if (e.car && !e.passed && !e.hit && p.z > (e.l + player.l) / 2) { e.passed = true; overtakes++; }
      if (p.z > 25 || p.z < SPAWN_Z - 30) { e.active = false; e.mesh.visible = false; }
    }
    return { overtakes, hit };
  }
}
