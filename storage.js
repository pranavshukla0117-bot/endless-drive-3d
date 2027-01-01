import { VEHICLES, WORLDS, TIMES, WEATHERS, QUALITY } from '../config.js';

const KEY = 'endless-drive-3d';

export function detectQuality() {
  const mobile = isMobile();
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || (mobile ? 4 : 8);
  if (cores <= 4 || mem <= 3) return 'low';
  if (mobile) return 'medium';
  return cores >= 12 && mem >= 8 ? 'high' : 'medium';
}

export function isMobile() {
  return matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);
}

export function load() {
  const def = { vehicle: 'sedan', world: 'earth', time: 'day', weather: 'clear', quality: detectQuality(), volume: 0.6, muted: false, highScore: 0, record: 0 };
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* blocked or corrupt */ }
  const s = { ...def, ...saved };
  const valid = { vehicle: VEHICLES, world: WORLDS, time: TIMES, weather: WEATHERS, quality: QUALITY };
  for (const k in valid) if (!Object.hasOwn(valid[k], s[k])) s[k] = def[k];
  for (const k of ['volume', 'highScore', 'record']) if (!Number.isFinite(s[k])) s[k] = def[k];
  return s;
}

export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
}
