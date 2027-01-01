import * as THREE from 'three';
import { GAME, VEHICLES, WORLDS, TIMES, WEATHERS, QUALITY } from '../config.js';
import { World } from '../world/world.js';
import { Lighting } from '../systems/lighting.js';
import { Weather } from '../systems/weather.js';
import { Particles } from '../systems/particles.js';
import { ChaseCamera } from '../camera/camera.js';
import { buildVehicle, lampMats } from '../vehicles/vehicles.js';
import { Traffic } from './traffic.js';
import { rand, damp } from '../utils.js';
import { save } from '../core/storage.js';

export class Game {
  constructor({ renderer, settings, audio }) {
    this.renderer = renderer; this.s = settings; this.audio = audio;
    this.scene = new THREE.Scene();
    this.camera = new ChaseCamera();
    this.world = new World(this.scene);
    this.lighting = new Lighting(this.scene, renderer.gl);
    this.weather = new Weather(this.scene, audio);
    this.particles = new Particles(this.scene);
    this.traffic = new Traffic(this.scene);
    this.beams = [-1, 1].map(() => {
      const l = new THREE.SpotLight('#fff0cc', 0, 75, 0.42, 0.6, 1.1);
      this.scene.add(l, l.target);
      return l;
    });
    this.vehicles = {};
    this.state = 'menu';
    this.reset();
    this.apply();
  }

  /** Re-applies every selection (vehicle, world, time, weather, quality). */
  apply() {
    const { vehicle, world, time, weather, quality } = this.s;
    const snowy = weather === 'snow';
    this.world.build(world, snowy, quality);
    this.lighting.apply(world, time, weather, quality);
    this.weather.apply(weather, time, quality);
    const head = Math.max(TIMES[time].head, WEATHERS[weather].overcast > 0.5 ? 0.45 : 0);
    this.world.setSurface(WEATHERS[weather].wet, snowy, head);
    if (this.vehicleKey !== vehicle) {
      if (this.car) this.car.group.visible = false;
      if (!this.vehicles[vehicle]) { this.vehicles[vehicle] = buildVehicle(vehicle); this.scene.add(this.vehicles[vehicle].group); }
      this.car = this.vehicles[vehicle];
      this.car.group.visible = true;
      this.vehicleKey = vehicle;
      this.susY = 0; this.susV = 0;
    }
    this.headPower = head;
    lampMats.head.emissiveIntensity = 0.3 + head * 3;
    lampMats.tail.emissiveIntensity = 0.5 + head * 1.5;
    lampMats.amber.emissiveIntensity = 0.3 + head;
  }

  reset() {
    this.speed = 0; this.x = GAME.lanes[2]; this.vx = 0;
    this.distance = 0; this.overtakes = 0; this.health = 100; this.invuln = 0;
    this.susY = 0; this.susV = 0; this.clock = 0; this.emitAcc = 0;
    this.traffic.reset();
    this.particles.clear();
  }

  get score() { return Math.floor(this.distance) + this.overtakes * GAME.overtakeBonus; }

  step(dt, input) {
    const V = VEHICLES[this.s.vehicle], W = WEATHERS[this.s.weather], P = WORLDS[this.s.world];
    const driving = this.state === 'driving', menu = this.state === 'menu';
    this.clock += dt;
    let scroll = 0, result = null;

    if (driving) {
      const max = GAME.maxKmh / 3.6;
      const offroad = Math.abs(this.x) > GAME.roadHalfWidth;
      const limit = offroad ? max * 0.6 : max;
      if (this.speed < limit) this.speed = Math.min(limit, this.speed + GAME.accel * V.accel * (input.boost ? GAME.boost : 1) * (1 - 0.5 * this.speed / max) * dt);
      else this.speed = damp(this.speed, limit, 1.5, dt);

      // grip from weather, floatiness from low gravity
      const grip = W.grip * (0.65 + 0.35 * P.gravity);
      const authority = Math.min(1, 0.35 + this.speed / 12);
      this.vx = damp(this.vx, input.steer * V.steer * authority, V.response * grip, dt);
      this.x += this.vx * dt;
      const edge = GAME.roadHalfWidth + 1.6 - V.width / 2;
      if (Math.abs(this.x) > edge) { this.x = Math.sign(this.x) * edge; this.vx = 0; }

      scroll = this.speed * dt;
      this.distance += scroll;
      this.invuln = Math.max(0, this.invuln - dt);
      const r = this.traffic.update(dt, this.speed, { x: this.x, w: V.width, l: V.length });
      this.overtakes += r.overtakes;
      if (r.hit && this.invuln <= 0) result = this.crash(r.hit, V);
    }

    this.world.scroll(scroll);
    this.animateVehicle(dt, V, P, input, driving);
    this.emitEffects(dt, V, P, W, driving);
    this.updateBeams(V);
    const flash = this.weather.update(dt, driving ? this.speed : 0, this.renderer.gl.getPixelRatio());
    this.lighting.setFlash(flash);
    this.particles.update(dt, scroll, innerHeight * this.renderer.gl.getPixelRatio());
    this.camera.update(dt, this.s.vehicle, this.x, this.speed, menu);
    this.audio.update(this.speed, this.s.vehicle, W, driving, this.s.world === 'moon');
    return result;
  }

  crash(entity, V) {
    const dmg = (entity.car ? GAME.damage.traffic : GAME.damage.obstacle) * V.armor;
    this.health = Math.max(0, this.health - dmg);
    this.invuln = 1.5;
    this.speed *= 0.35;
    this.susV += 2.5;
    this.camera.shake = 0.35;
    this.audio.crash();
    navigator.vibrate?.(120);
    for (let i = 0; i < 40; i++) {
      this.particles.emit(this.x + rand(-1, 1), rand(0.4, 1.4), -V.length / 2, rand(-6, 6), rand(1, 7), rand(-4, 8), { color: i % 2 ? '#ffb030' : '#666', size: rand(0.15, 0.6), ttl: rand(0.3, 0.9), alpha: 0.9, gravity: 12 * WORLDS[this.s.world].gravity });
    }
    entity.active = false; entity.mesh.visible = false;
    if (this.health > 0) return { crash: true };
    this.state = 'over';
    const newScore = this.score > this.s.highScore, newRecord = Math.floor(this.distance) > this.s.record;
    this.s.highScore = Math.max(this.s.highScore, this.score);
    this.s.record = Math.max(this.s.record, Math.floor(this.distance));
    this.speed = 0;
    save(this.s);
    return { over: true, newScore, newRecord };
  }

  animateVehicle(dt, V, P, input, driving) {
    const { group, body, wheels, info } = this.car;
    const moving = this.state === 'paused' ? 0 : this.speed;
    // road bumps kick a damped spring; weaker gravity = slower, bigger bounces
    const offroad = Math.abs(this.x) > GAME.roadHalfWidth;
    if (driving && Math.random() < dt * (offroad ? 30 : 5)) this.susV += rand(-1, 1) * (offroad ? 1 : 0.35) * (this.speed / 27);
    if (this.state === 'menu') this.susV += Math.sin(this.clock * 22) * 0.004;
    const k = V.spring * P.gravity;
    this.susV += (-k * this.susY - V.damp * Math.sqrt(P.gravity) * this.susV) * dt;
    this.susY = THREE.MathUtils.clamp(this.susY + this.susV * dt, -0.14, 0.24);
    const steer = this.vx / V.steer;
    const bike = this.s.vehicle === 'bike';
    group.position.set(this.x, 0, 0);
    group.rotation.y = -steer * (bike ? 0.08 : 0.12);
    group.rotation.z = bike ? -steer * V.roll : 0;
    body.position.y = this.susY;
    body.rotation.z = bike ? 0 : steer * V.roll;
    body.rotation.x = this.susY * 0.12;
    wheels.forEach((w) => {
      w.rotation.x -= (moving / info.r) * dt;
      w.rotation.y = w.position.z < 0 && driving ? -input.steer * 0.25 : 0;
      w.position.y = info.r + Math.max(0, this.susY) * 0.12;
    });
    group.visible = !(this.invuln > 0 && Math.floor(this.invuln * 12) % 2);
  }

  emitEffects(dt, V, P, W, driving) {
    if (this.state === 'paused' || this.state === 'over') return;
    const { info } = this.car;
    const q = QUALITY[this.s.quality].particles;
    const light = { day: 1, evening: 0.7, night: 0.25 }[this.s.time];
    const v = this.speed / 27.8, rear = info.axles[info.axles.length - 1];
    this.emitAcc += dt * 60 * q;
    while (this.emitAcc >= 1) {
      this.emitAcc -= 1;
      const side = info.track ? (Math.random() < 0.5 ? -1 : 1) * info.track : 0;
      const wx = this.x + side + rand(-0.15, 0.15);
      if (driving) {
        if (W.wet > 0.5) {
          // wheel spray and road splashes
          this.particles.emit(wx, 0.15, rear + 0.4, rand(-0.8, 0.8), rand(0.8, 2.5) * v, rand(1, 4), { color: '#cfe0f5', size: 0.25, grow: 1.6, ttl: 0.5, alpha: 0.35 * v, gravity: 6 * P.gravity, light });
          this.particles.emit(rand(-7, 7), 0.05, rand(-25, 6), 0, rand(0.5, 1.5), 0, { color: '#dcebff', size: 0.12, grow: 0.8, ttl: 0.22, alpha: 0.7, gravity: 8, light });
        }
        const offroad = Math.abs(this.x) > GAME.roadHalfWidth - 0.4;
        const slide = Math.abs(this.vx) > V.steer * 0.75;
        const dusty = this.s.world !== 'earth' || offroad || this.s.weather === 'snow';
        if (W.wet <= 0.5 && (offroad || slide || (dusty && Math.random() < 0.4))) {
          const color = this.s.weather === 'snow' ? '#f2f7ff' : slide && !offroad && !dusty ? '#c8c8c8' : P.dust;
          this.particles.emit(wx, 0.2, rear + 0.3, rand(-1, 1), rand(0.3, 1.6), rand(1, 5), { color, size: 0.4, grow: this.s.world === 'moon' ? 0.8 : 2.2, ttl: this.s.world === 'moon' ? 1.6 : 0.8, alpha: offroad || slide ? 0.55 : 0.3, gravity: this.s.world === 'moon' ? 0.5 : 0, light });
        }
      }
      // exhaust
      if (Math.random() < 0.25 && this.s.world !== 'moon') {
        const [ex, ey, ez] = info.exhaust;
        this.particles.emit(this.x + ex, ey + this.susY, ez, rand(-0.2, 0.2), rand(0.2, 0.7), 1 + v * 3, { color: '#9a9a9a', size: 0.15, grow: 0.9, ttl: 0.7, alpha: 0.25, light });
      }
      // Mars wind-blown dust
      if (this.s.world === 'mars' && Math.random() < 0.35) this.particles.emit(rand(-30, 30), rand(0.3, 6), rand(-60, 0), rand(3, 7), rand(-0.2, 0.4), 0, { color: P.dust, size: rand(0.15, 1.2), grow: 0.3, ttl: 2.5, alpha: 0.22, light });
    }
  }

  updateBeams(V) {
    const [hx, hy, hz] = this.car.info.head;
    this.beams.forEach((l, i) => {
      const side = i ? 1 : -1;
      l.intensity = this.headPower * (hx ? 260 : i ? 0 : 480);
      l.position.set(this.x + side * hx, hy + this.susY + 0.05, hz - 0.1);
      l.target.position.set(this.x + side * hx * 2.5 + this.vx * 0.5, 0, hz - 24);
    });
  }
}
