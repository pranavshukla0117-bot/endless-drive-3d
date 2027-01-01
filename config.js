// ===== TUNING: edit values here =====
export const GAME = {
  maxKmh: 100,
  accel: 7.5,          // m/s^2 auto acceleration
  boost: 1.8,          // acceleration multiplier while holding W / Up (top speed unchanged)
  roadHalfWidth: 7,    // 4 lanes of 3.5 m
  lanes: [-5.25, -1.75, 1.75, 5.25],
  trafficKmh: 45,
  rowGap: [34, 52],    // metres between traffic/obstacle rows
  damage: { traffic: 40, obstacle: 34 },
  overtakeBonus: 50,
};

export const QUALITY = {
  low:    { pixelRatio: 1,    shadows: 512,  particles: 0.35, density: 0.45, segments: 8 },
  medium: { pixelRatio: 1.5,  shadows: 1024, particles: 0.65, density: 0.75, segments: 10 },
  high:   { pixelRatio: 2,    shadows: 2048, particles: 1,    density: 1,    segments: 13 },
};

// steer: lateral m/s, response: how fast steering reacts, spring/damp: suspension
export const VEHICLES = {
  bike:  { label: 'Bike',  icon: '🏍️', desc: 'Nimble and narrow',  steer: 9.5, response: 11,  spring: 90, damp: 9,  width: 0.8, length: 2.2, cam: [7, 3.1], roll: 0.38, armor: 1.3,  accel: 1.15 },
  sedan: { label: 'Sedan', icon: '🚗', desc: 'Balanced all-rounder', steer: 7.8, response: 8,   spring: 70, damp: 10, width: 1.9, length: 4.5, cam: [9, 3.7], roll: 0.05, armor: 1,    accel: 1 },
  suv:   { label: 'SUV',   icon: '🚙', desc: 'Tall, soft, tough',    steer: 6.8, response: 6.5, spring: 45, damp: 7,  width: 2.1, length: 4.7, cam: [10, 4.3], roll: 0.08, armor: 0.8, accel: 0.9 },
  truck: { label: 'Truck', icon: '🚚', desc: 'Heavy and very strong', steer: 5.4, response: 4.2, spring: 35, damp: 8, width: 2.4, length: 7.0, cam: [13, 5.6], roll: 0.06, armor: 0.55, accel: 0.75 },
};

export const WORLDS = {
  earth: { label: 'Earth', icon: '🌍', gravity: 1,    ground: '#4f7a34', ground2: '#6b8f3d', shoulder: '#8a7a5c', road: '#3a3c40', dust: '#b7a889' },
  moon:  { label: 'Moon',  icon: '🌕', gravity: 0.35, ground: '#7d7e83', ground2: '#a2a3a8', shoulder: '#8d8e92', road: '#4a4b50', dust: '#c9c9cf' },
  mars:  { label: 'Mars',  icon: '🔴', gravity: 0.6,  ground: '#a4481f', ground2: '#c96a2e', shoulder: '#b05a2c', road: '#4b3a36', dust: '#d98a55' },
};

// sky: [top, horizon]; sun: direction (x,y,z)
export const TIMES = {
  day:     { label: 'Day',     icon: '☀️', sun: [0.45, 0.85, 0.3],   color: '#fff3dc', power: 2.6,  amb: 1.15, stars: 0,    head: 0,
             sky: { earth: ['#2f7fd8', '#bfe0f5'], moon: ['#000004', '#0b0d16'], mars: ['#b98660', '#e6bd95'] } },
  evening: { label: 'Evening', icon: '🌇', sun: [-0.75, 0.2, -0.65], color: '#ff9a52', power: 2.3,  amb: 0.75, stars: 0.2,  head: 0.55,
             sky: { earth: ['#35407a', '#ff9a5c'], moon: ['#020108', '#2a1830'], mars: ['#5b3a52', '#e07a4a'] } },
  night:   { label: 'Night',   icon: '🌙', sun: [-0.35, 0.7, -0.4],  color: '#8fb0ff', power: 0.8,  amb: 0.6, stars: 1,    head: 1,
             sky: { earth: ['#030716', '#13213f'], moon: ['#000002', '#070914'], mars: ['#0d0714', '#2c1722'] } },
};

// rain/snow: particle amount, fog: [near, far], grip: steering response, dim: light factor
export const WEATHERS = {
  clear:     { label: 'Clear',      icon: '✨', rain: 0,    snow: 0, fog: [70, 420], grip: 1,    dim: 1,    wet: 0,   wind: 0.15, overcast: 0 },
  rain:      { label: 'Rain',       icon: '🌧️', rain: 0.45, snow: 0, fog: [45, 260], grip: 0.75, dim: 0.75, wet: 0.7, wind: 0.35, overcast: 0.55 },
  heavyrain: { label: 'Heavy Rain', icon: '⛈️', rain: 1,    snow: 0, fog: [25, 170], grip: 0.6,  dim: 0.58, wet: 1,   wind: 0.6,  overcast: 0.75 },
  fog:       { label: 'Fog',        icon: '🌫️', rain: 0,    snow: 0, fog: [8, 95],   grip: 0.95, dim: 0.8,  wet: 0.2, wind: 0.1,  overcast: 0.8 },
  snow:      { label: 'Snow',       icon: '❄️', rain: 0,    snow: 1, fog: [30, 190], grip: 0.5,  dim: 0.85, wet: 0.15, wind: 0.3, overcast: 0.6 },
  storm:     { label: 'Storm',      icon: '🌩️', rain: 1,    snow: 0, fog: [22, 160], grip: 0.55, dim: 0.42, wet: 1,   wind: 1,    overcast: 0.88 },
};
