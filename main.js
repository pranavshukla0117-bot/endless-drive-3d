import './style.css';
import { Renderer } from './core/renderer.js';
import { Input } from './core/input.js';
import { load } from './core/storage.js';
import { Audio } from './systems/audio.js';
import { Game } from './game/game.js';
import { UI } from './ui/ui.js';

function boot() {
  const settings = load();
  const renderer = new Renderer(document.getElementById('app'), settings.quality);
  const audio = new Audio(settings);
  const game = new Game({ renderer, settings, audio });
  let input, ui;

  const setState = (state) => { game.state = state; input?.reset(); ui.show(state); };
  const start = () => { audio.start(); audio.resume(); game.reset(); setState('driving'); };
  const pause = () => { if (game.state === 'driving') { setState('paused'); audio.suspend(); } };
  const resume = () => { if (game.state === 'paused') { audio.resume(); setState('driving'); } };

  ui = new UI(settings, {
    start, pause, resume, restart: start,
    menu: () => { audio.resume(); game.reset(); setState('menu'); },
    change: (key) => { if (key === 'quality') renderer.setQuality(settings.quality); game.apply(); },
    sound: () => audio.applyVolume(),
  });
  input = new Input(() => (game.state === 'paused' ? resume() : pause()));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  ui.show('menu');

  let last = performance.now();
  renderer.gl.setAnimationLoop((now) => {
    const real = Math.max(0, (now - last) / 1000);
    const dt = Math.min(0.05, real);
    last = now;
    if (game.state !== 'paused') {
      const r = game.step(dt, input);
      if (r?.crash) ui.hit();
      if (r?.over) { ui.hit(); input.reset(); ui.gameOver(game, r); }
      if (game.state === 'driving') ui.hud(game);
    }
    renderer.gl.render(game.scene, game.camera.cam);
    if (real < 0.25) renderer.adapt(real);
  });

  if (new URLSearchParams(location.search).has('debug')) window.__game = game;
}

try { boot(); } catch (err) {
  console.error(err);
  document.getElementById('error').hidden = false;
}
