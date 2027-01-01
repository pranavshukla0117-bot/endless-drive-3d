import * as THREE from 'three';
import { QUALITY } from '../config.js';

export class Renderer {
  constructor(container, quality) {
    this.gl = new THREE.WebGLRenderer({ antialias: quality !== 'low', powerPreference: 'high-performance' });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.gl.domElement);
    this.scale = 1; this.frames = 0; this.time = 0;
    this.setQuality(quality);
    addEventListener('resize', () => this.resize());
  }
  setQuality(q) { this.quality = q; this.scale = 1; this.resize(); }
  resize() {
    this.gl.setPixelRatio(Math.min(devicePixelRatio, QUALITY[this.quality].pixelRatio) * this.scale);
    this.gl.setSize(innerWidth, innerHeight);
  }
  /** Lowers / restores render resolution to hold frame rate. */
  adapt(dt) {
    this.frames++; this.time += dt;
    if (this.time < 2.5) return;
    const fps = this.frames / this.time;
    this.frames = 0; this.time = 0;
    const next = fps < 40 ? Math.max(0.55, this.scale - 0.15) : fps > 57 ? Math.min(1, this.scale + 0.1) : this.scale;
    if (next !== this.scale) { this.scale = next; this.resize(); }
  }
}
