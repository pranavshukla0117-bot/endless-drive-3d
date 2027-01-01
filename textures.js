import { WORLDS } from '../config.js';
import { canvasTexture, speckle, rand } from '../utils.js';

export function makeTextures(worldKey, snowy) {
  const W = WORLDS[worldKey];
  const ground = canvasTexture(256, (c, s) => speckle(c, s, snowy ? '#dfe6ee' : W.ground, snowy ? ['#fff', '#c3cedc'] : [W.ground2, '#00000055', '#ffffff33'], 2200, [1, 5]), [14, 5]);
  const shoulder = canvasTexture(128, (c, s) => speckle(c, s, snowy ? '#cdd6e0' : W.shoulder, ['#fff6', '#0006'], 900), [1, 12]);
  // Road covers 14 m x 40 m.
  const road = canvasTexture(512, (c, s) => {
    speckle(c, s, W.road, ['#000', '#888', '#555'], 9000, [0.5, 1.6]);
    if (snowy) for (let i = 0; i < 900; i++) { c.fillStyle = '#eef4fb55'; c.beginPath(); c.arc(rand(0, s), rand(0, s), rand(1, 7), 0, 7); c.fill(); }
    const line = (x, color, dash) => {
      c.fillStyle = color;
      if (!dash) c.fillRect(x - 3, 0, 6, s);
      else for (let y = 0; y < s; y += s / 4) c.fillRect(x - 2.5, y, 5, s / 8);
    };
    line(16, '#e8e8e8'); line(s - 16, '#e8e8e8');
    line(s * 0.25, '#dddddd', true); line(s * 0.75, '#dddddd', true);
    line(s * 0.5 - 6, '#f0b92b'); line(s * 0.5 + 6, '#f0b92b');
  });
  // Dark spots are smooth puddles, light areas rough asphalt (used when wet).
  const puddles = canvasTexture(256, (c, s) => {
    c.fillStyle = '#999'; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) {
      c.fillStyle = '#1a1a1a';
      c.beginPath(); c.ellipse(rand(20, s - 20), rand(20, s - 20), rand(4, 18), rand(6, 28), 0, 0, 7); c.fill();
    }
  });
  puddles.colorSpace = '';
  return { ground, shoulder, road, puddles };
}
