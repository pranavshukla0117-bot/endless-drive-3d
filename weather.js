// Rain and snow animate entirely on the GPU; lightning is handled here.
import * as THREE from 'three';
import { WEATHERS, QUALITY } from '../config.js';
import { rand } from '../utils.js';

const BOX = { x: 60, y: 26, z: 80 };

function precipitation(count, isRain) {
  const verts = isRain ? 2 : 1;
  const pos = new Float32Array(count * verts * 3), end = new Float32Array(count * verts);
  for (let i = 0; i < count; i++) {
    const p = [rand(0, BOX.x), rand(0, BOX.y), rand(0, BOX.z)];
    for (let v = 0; v < verts; v++) { pos.set(p, (i * verts + v) * 3); end[i * verts + v] = v; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('tip', new THREE.BufferAttribute(end, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, drive: { value: 0 }, wind: { value: 0 }, fall: { value: isRain ? 24 : 2.2 }, opacity: { value: 1 }, color: { value: new THREE.Color() }, ratio: { value: 1 } },
    vertexShader: `uniform float t, drive, wind, fall, ratio; attribute float tip;
      void main(){ vec3 p = position;
        p.y = mod(p.y - t*fall, ${BOX.y}.0);
        p.x = mod(p.x + t*wind*9.0 ${isRain ? '' : '+ sin(t*1.3 + position.z)*0.9'}, ${BOX.x}.0) - ${BOX.x / 2}.0;
        p.z = mod(p.z + drive, ${BOX.z}.0) - ${BOX.z - 14}.0;
        ${isRain ? 'p += tip * vec3(-wind*0.35, 0.9, 0.0);' : ''}
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_PointSize = clamp(70.0 * ratio / -mv.z, 1.5, 9.0 * ratio);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 color; uniform float opacity;
      void main(){ ${isRain ? '' : 'if (length(gl_PointCoord-0.5) > 0.5) discard;'} gl_FragColor = vec4(color, opacity); }`,
  });
  const o = isRain ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
  o.frustumCulled = false;
  return o;
}

export class Weather {
  constructor(scene, audio) {
    this.scene = scene; this.audio = audio;
    this.objects = [];
    this.t = 0; this.drive = 0; this.flash = 0; this.nextBolt = 2;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(14 * 3), 3));
    this.bolt = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#e8eeff', fog: false }));
    this.bolt.frustumCulled = false; this.bolt.visible = false;
    scene.add(this.bolt);
  }
  apply(weather, time, quality) {
    this.cfg = WEATHERS[weather]; this.key = weather;
    this.objects.forEach((o) => { this.scene.remove(o); o.geometry.dispose(); o.material.dispose(); });
    this.objects = [];
    const q = QUALITY[quality].particles, shade = time === 'night' ? 0.55 : 1;
    const add = (n, isRain) => {
      if (n < 1) return;
      const o = precipitation(Math.round(n), isRain);
      o.material.uniforms.color.value.set(isRain ? '#b4c8e6' : '#ffffff').multiplyScalar(shade);
      o.material.uniforms.opacity.value = isRain ? 0.5 : 0.9;
      this.scene.add(o); this.objects.push(o);
    };
    add(this.cfg.rain * 6000 * q, true);
    add(this.cfg.snow * 5000 * q, false);
    this.flash = 0; this.bolt.visible = false;
  }
  update(dt, speed, ratio) {
    this.t += dt; this.drive = (this.drive + speed * dt) % BOX.z;
    for (const o of this.objects) {
      const u = o.material.uniforms;
      u.t.value = this.t; u.drive.value = this.drive; u.wind.value = this.cfg.wind; u.ratio.value = ratio;
    }
    this.flash = Math.max(0, this.flash - dt * 4);
    if (this.flash < 0.35) this.bolt.visible = false;
    if (this.key !== 'storm') return 0;
    this.nextBolt -= dt;
    if (this.nextBolt <= 0) {
      this.nextBolt = rand(3, 8);
      this.flash = 1;
      const p = this.bolt.geometry.attributes.position;
      let x = rand(-90, 90);
      for (let i = 0; i < 14; i++) { p.setXYZ(i, x, 120 - i * 9.3, -260); x += rand(-9, 9); }
      p.needsUpdate = true;
      this.bolt.visible = true;
      this.audio.thunder(rand(0.2, 1.2));
    }
    // double flicker
    return this.flash * (Math.sin(this.flash * 18) > -0.3 ? 1 : 0.2);
  }
}
