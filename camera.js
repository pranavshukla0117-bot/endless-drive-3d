import * as THREE from 'three';
import { VEHICLES } from '../config.js';
import { damp } from '../utils.js';

export class ChaseCamera {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 1500);
    this.cam.position.set(6, 3, 6);
    this.look = new THREE.Vector3(0, 1, 0);
    this.goal = new THREE.Vector3();
    this.t = 0; this.shake = 0;
  }
  update(dt, vehicle, x, speed, menu) {
    this.t += dt;
    const [dist, height] = VEHICLES[vehicle].cam;
    const aspect = innerWidth / innerHeight;
    const portrait = aspect < 1;
    const fov = (portrait ? 72 : 58) + speed * 0.22;
    let lx, ly, lz;
    if (menu) {
      const a = Math.sin(this.t * 0.25) * 0.5 + 2.45;
      const r = dist * (portrait ? 1.75 : 1.05);
      this.goal.set(x + Math.sin(a) * r, height * 0.75, Math.cos(a) * r);
      lx = x; ly = 1.1; lz = 0;
    } else {
      const d = dist * (portrait ? 1.12 : 1);
      this.goal.set(x * 0.85, height + (portrait ? 1 : 0), d);
      lx = x * 0.95; ly = 1.2; lz = -8;
    }
    const k = menu ? 2.5 : 6;
    const p = this.cam.position;
    p.x = damp(p.x, this.goal.x, k, dt);
    p.y = damp(p.y, this.goal.y, k, dt);
    p.z = damp(p.z, this.goal.z, k, dt);
    this.shake = damp(this.shake, 0, 5, dt);
    const rumble = menu ? 0 : speed / 28 * 0.012 + this.shake;
    p.x += Math.sin(this.t * 31) * rumble;
    p.y = Math.max(1.2, p.y + Math.sin(this.t * 43) * rumble);
    this.look.set(damp(this.look.x, lx, 7, dt), damp(this.look.y, ly, 7, dt), damp(this.look.z, lz, 4, dt));
    this.cam.lookAt(this.look);
    this.cam.fov = damp(this.cam.fov, fov, 4, dt);
    this.cam.aspect = aspect;
    // In the menu, shift the view so the side / bottom panel does not cover the vehicle.
    if (menu) {
      const w = innerWidth, h = innerHeight;
      if (portrait) this.cam.setViewOffset(w, h, 0, h * 0.24, w, h);
      else this.cam.setViewOffset(w, h, -Math.min(190, w * 0.2), 0, w, h);
    } else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
  }
}
