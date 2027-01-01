// Pooled soft particles (smoke, dust, splashes, sparks). Fixed size, no allocation at runtime.
import * as THREE from 'three';

export class Particles {
  constructor(scene, max = 500) {
    this.max = max; this.next = 0;
    this.data = Array.from({ length: max }, () => ({ life: 0, ttl: 1, v: new THREE.Vector3(), size: 1, grow: 0, alpha: 1, g: 0 }));
    const geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3);
    this.col = new THREE.BufferAttribute(new Float32Array(max * 3), 3);
    this.sa = new THREE.BufferAttribute(new Float32Array(max * 2), 2);
    geo.setAttribute('position', this.pos); geo.setAttribute('color', this.col); geo.setAttribute('sa', this.sa);
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { scale: { value: 500 } },
      vertexShader: `uniform float scale; attribute vec2 sa; attribute vec3 color; varying vec3 c; varying float a;
        void main(){ c = color; a = sa.y; vec4 mv = modelViewMatrix * vec4(position,1.0);
          gl_PointSize = min(sa.x * scale / -mv.z, 180.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 c; varying float a;
        void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
          gl_FragColor = vec4(c, a * (1.0 - d*d));
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.tmp = new THREE.Color();
  }
  emit(x, y, z, vx, vy, vz, { color = '#ccc', size = 0.5, grow = 1, ttl = 0.8, alpha = 0.5, gravity = 0, light = 1 } = {}) {
    const i = this.next; this.next = (i + 1) % this.max;
    const d = this.data[i];
    d.life = d.ttl = ttl; d.v.set(vx, vy, vz); d.size = size; d.grow = grow; d.alpha = alpha; d.g = gravity;
    this.pos.setXYZ(i, x, y, z);
    this.tmp.set(color).multiplyScalar(light);
    this.col.setXYZ(i, this.tmp.r, this.tmp.g, this.tmp.b);
  }
  update(dt, scroll, pixelHeight) {
    this.material.uniforms.scale.value = pixelHeight * 0.8;
    for (let i = 0; i < this.max; i++) {
      const d = this.data[i];
      if (d.life <= 0) { this.sa.setXY(i, 0, 0); continue; }
      d.life -= dt; d.v.y -= d.g * dt; d.size += d.grow * dt;
      this.pos.setXYZ(i, this.pos.getX(i) + d.v.x * dt, Math.max(0.03, this.pos.getY(i) + d.v.y * dt), this.pos.getZ(i) + d.v.z * dt + scroll);
      this.sa.setXY(i, d.size, d.alpha * Math.max(0, d.life / d.ttl));
    }
    this.pos.needsUpdate = this.col.needsUpdate = this.sa.needsUpdate = true;
  }
  clear() { this.data.forEach((d) => (d.life = 0)); }
}
