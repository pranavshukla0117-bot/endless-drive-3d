// Lights, sky dome, stars, celestial bodies and reflection environment.
import * as THREE from 'three';
import { TIMES, WEATHERS, QUALITY } from '../config.js';
import { canvasTexture, rand } from '../utils.js';

const skyMaterial = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color() }, sunPower: { value: 1 }, flash: { value: 0 } },
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 top, bottom, sunDir, sunColor; uniform float sunPower, flash; varying vec3 d;
    void main(){ vec3 n = normalize(d); vec3 c = mix(bottom, top, pow(clamp(n.y,0.0,1.0), 0.55));
      float s = max(dot(n, sunDir), 0.0); c += sunColor * (pow(s, 900.0)*3.0 + pow(s, 12.0)*0.25) * sunPower;
      c += vec3(0.6,0.65,0.8) * flash;
      gl_FragColor = vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

export class Lighting {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer;
    this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true;
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -32; c.right = c.top = 32; c.near = 1; c.far = 160;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.04;
    this.sun.target.position.set(0, 0, -14);
    this.hemi = new THREE.HemisphereLight();
    scene.add(this.sun, this.sun.target, this.hemi);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMaterial());
    this.sky.renderOrder = -10;
    scene.add(this.sky);

    const pos = new Float32Array(1400 * 3);
    for (let i = 0; i < 1400; i++) {
      const a = rand(0, 6.283), y = rand(0.03, 1), r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * 850, y * 850, Math.sin(a) * r * 850], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    scene.add(this.stars);

    // Earth as seen from the Moon
    const earthTex = canvasTexture(256, (g, s) => {
      g.fillStyle = '#1e5fc4'; g.fillRect(0, 0, s, s);
      for (const [color, n, r] of [['#3f9a4a', 60, 16], ['#b59a5e', 20, 9], ['#ffffffb0', 90, 11]]) {
        g.fillStyle = color;
        for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(rand(0, s), rand(20, s - 20), rand(3, r * 1.6), rand(2, r * 0.6), rand(-0.5, 0.5), 0, 7); g.fill(); }
      }
    });
    this.planet = new THREE.Mesh(new THREE.SphereGeometry(32, 40, 24), new THREE.MeshBasicMaterial({ map: earthTex, fog: false }));
    this.planet.position.set(-150, 170, -600);
    this.moonBody = new THREE.Mesh(new THREE.SphereGeometry(13, 24, 16), new THREE.MeshBasicMaterial({ color: '#dfe6f5', fog: false }));
    this.moonBody.position.set(-220, 260, -620);
    scene.add(this.planet, this.moonBody);

    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene();
    this.envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial());
    const floor = new THREE.Mesh(new THREE.CircleGeometry(49, 24).rotateX(-Math.PI / 2), (this.floorMat = new THREE.MeshBasicMaterial()));
    floor.position.y = -3;
    // bright strips give paint and wet asphalt something to reflect
    const stripMat = (this.stripMat = new THREE.MeshBasicMaterial());
    for (const x of [-25, 25]) { const s = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 30), stripMat); s.position.set(x, 12, 0); this.envScene.add(s); }
    this.envScene.add(this.envSky, floor);
  }

  apply(world, time, weather, quality) {
    const T = TIMES[time], W = WEATHERS[weather];
    const [top, bottom] = T.sky[world].map((h) => new THREE.Color(h));
    const airless = world === 'moon';
    const grey = new THREE.Color(world === 'mars' ? '#8d6a5a' : '#7d8794').multiplyScalar(time === 'night' ? 0.12 : time === 'evening' ? 0.5 : 1);
    const overcast = W.overcast * (airless ? 0.65 : 1);
    top.lerp(grey, overcast); bottom.lerp(grey, overcast);
    if (weather === 'storm') { top.multiplyScalar(0.4); bottom.multiplyScalar(0.55); }
    if (weather === 'fog' || weather === 'snow') bottom.lerp(new THREE.Color('#ffffff'), time === 'night' ? 0.02 : 0.25);
    const dir = new THREE.Vector3(...T.sun).normalize();
    for (const m of [this.sky.material, this.envSky.material]) {
      const u = m.uniforms;
      u.top.value.copy(top); u.bottom.value.copy(bottom); u.sunDir.value.copy(dir);
      u.sunColor.value.set(T.color); u.sunPower.value = (1 - overcast) * (time === 'night' ? 0 : 1);
    }
    this.sun.position.copy(dir).multiplyScalar(60).add(this.sun.target.position);
    this.sun.color.set(T.color);
    this.sunBase = T.power * W.dim;
    this.sun.intensity = this.sunBase;
    this.hemi.color.copy(top).lerp(new THREE.Color('#ffffff'), 0.55);
    this.hemi.groundColor.set({ earth: '#4a5a35', moon: '#45464c', mars: '#7a3a20' }[world]);
    this.hemiBase = T.amb * (0.55 + W.dim * 0.45) * (airless && time === 'day' ? 0.8 : 1);
    this.hemi.intensity = this.hemiBase;

    this.scene.fog = new THREE.Fog(bottom.clone(), W.fog[0], airless && weather === 'clear' ? 700 : W.fog[1]);
    this.scene.background = bottom.clone();

    this.stars.material.opacity = Math.max(airless ? 0.9 : T.stars, 0) * (1 - overcast);
    this.stars.visible = this.stars.material.opacity > 0.05;
    this.planet.visible = airless && overcast < 0.7;
    this.moonBody.visible = !airless && time === 'night' && overcast < 0.3;

    this.floorMat.color.set({ earth: '#33402a', moon: '#3a3a40', mars: '#5a2a16' }[world]).multiplyScalar(time === 'night' ? 0.25 : 1);
    this.stripMat.color.set(T.color).multiplyScalar(time === 'night' ? 1.2 : 2.5);
    this.envTarget?.dispose();
    this.envTarget = this.pmrem.fromScene(this.envScene);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = time === 'night' ? 0.5 : 0.65;

    const size = QUALITY[quality].shadows;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  setFlash(f) {
    this.sky.material.uniforms.flash.value = f;
    this.hemi.intensity = this.hemiBase + f * 5;
  }
}
