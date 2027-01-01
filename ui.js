import { VEHICLES, WORLDS, TIMES, WEATHERS, QUALITY, GAME } from '../config.js';
import { save, isMobile } from '../core/storage.js';

const $ = (id) => document.getElementById(id);
const GROUPS = [
  ['vehicle', 'Vehicle', VEHICLES], ['world', 'World', WORLDS], ['time', 'Time', TIMES], ['weather', 'Weather', WEATHERS],
];
const km = (m) => (m < 1000 ? `${Math.floor(m)} m` : `${(m / 1000).toFixed(2)} km`);

export class UI {
  constructor(settings, on) {
    this.s = settings; this.on = on;
    document.body.classList.toggle('mobile', isMobile());
    const root = $('options');
    for (const [key, title, items] of GROUPS) {
      const sec = document.createElement('section');
      sec.innerHTML = `<h2>${title}</h2><div class="chips ${key}" role="radiogroup" aria-label="${title}"></div>`;
      for (const [id, item] of Object.entries(items)) sec.lastChild.append(this.chip(key, id, `<span>${item.icon}</span>${item.label}`));
      if (key === 'vehicle') sec.insertAdjacentHTML('beforeend', '<p id="vdesc"></p>');
      root.append(sec);
    }
    const g = document.createElement('section');
    g.innerHTML = '<h2>Graphics</h2><div class="chips quality" role="radiogroup" aria-label="Graphics"></div>';
    for (const id of Object.keys(QUALITY)) g.lastChild.append(this.chip('quality', id, id[0].toUpperCase() + id.slice(1)));
    root.append(g);

    $('start').onclick = () => on.start();
    $('pause-btn').onclick = () => on.pause();
    $('resume').onclick = () => on.resume();
    for (const b of document.querySelectorAll('[data-act]')) b.onclick = () => on[b.dataset.act]();
    $('drawer-toggle').onclick = () => this.drawer($('menu').classList.contains('closed'));
    for (const el of document.querySelectorAll('.volume')) el.oninput = () => { this.s.volume = el.value / 100; this.s.muted = false; this.sound(); };
    for (const el of document.querySelectorAll('.mute')) el.onclick = () => { this.s.muted = !this.s.muted; this.sound(); };
    this.sound(); this.refresh();
  }
  chip(key, id, html) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.innerHTML = html;
    b.dataset.key = key; b.dataset.id = id; b.setAttribute('role', 'radio');
    b.onclick = () => { this.s[key] = id; save(this.s); this.refresh(); this.on.change(key); };
    return b;
  }
  refresh() {
    for (const b of document.querySelectorAll('.chip')) {
      const sel = this.s[b.dataset.key] === b.dataset.id;
      b.classList.toggle('sel', sel); b.setAttribute('aria-checked', sel);
    }
    $('vdesc').textContent = VEHICLES[this.s.vehicle].desc;
    $('summary').textContent = GROUPS.map(([k, , items]) => items[this.s[k]].label).join(' · ');
    for (const el of document.querySelectorAll('.best')) el.textContent = `Best score ${this.s.highScore} · Record ${km(this.s.record)}`;
  }
  sound() {
    for (const el of document.querySelectorAll('.volume')) el.value = Math.round(this.s.volume * 100);
    for (const el of document.querySelectorAll('.mute')) { el.textContent = this.s.muted ? '🔇' : '🔊'; el.setAttribute('aria-label', this.s.muted ? 'Unmute' : 'Mute'); }
    save(this.s); this.on.sound();
  }
  drawer(open) {
    $('menu').classList.toggle('closed', !open);
    $('drawer-toggle').textContent = open ? 'Hide ▾' : 'Customize ▴';
  }
  show(state) {
    $('menu').hidden = state !== 'menu';
    $('hud').hidden = state === 'menu';
    $('pause').hidden = state !== 'paused';
    $('over').hidden = state !== 'over';
    $('touch').hidden = state !== 'driving';
    if (state === 'menu') { this.drawer(true); this.refresh(); }
    $('h-info').textContent = GROUPS.map(([k, , items]) => `${items[this.s[k]].icon} ${items[this.s[k]].label}`).join('  ');
    document.activeElement?.blur();
  }
  hud(game) {
    $('h-speed').textContent = Math.round(game.speed * 3.6);
    $('h-dist').textContent = km(game.distance);
    $('h-score').textContent = game.score;
    $('h-health').style.width = game.health + '%';
    $('h-health').style.background = game.health > 60 ? '#4ade80' : game.health > 30 ? '#fbbf24' : '#f87171';
    $('h-gauge').style.width = (game.speed * 3.6 / GAME.maxKmh) * 100 + '%';
  }
  hit() { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  gameOver(game, r) {
    $('o-dist').textContent = km(game.distance);
    $('o-score').textContent = game.score;
    $('o-pass').textContent = game.overtakes;
    $('o-new').textContent = r.newScore ? '🏆 New high score!' : r.newRecord ? '🏁 New distance record!' : '';
    this.refresh(); this.show('over');
  }
}
