# 🚗 Endless Drive 3D

A browser-based 3D endless driving game built with **Three.js** and **Vite**. Pick a ride, pick a planet, pick the weather, and drive until you crash.

![Earth, day](docs/screenshots/earth-day.jpg)

## Features

- **4 vehicles:** bike, sedan, SUV, truck, each with its own handling, suspension and toughness
- **3 worlds:** Earth, Moon (low gravity), Mars
- **3 times of day** and **6 weather types** that change lighting, visibility and grip
- **Endless road** with recycled segments, traffic and obstacles
- **Desktop and mobile:** keyboard or touch controls, responsive menu
- **Low / Medium / High graphics**, auto-detected, with adaptive resolution
- **Synthesised sound**, no audio files
- High score and distance record saved locally

## Screenshots

| Menu | Mars, evening |
|---|---|
| ![Menu](docs/screenshots/menu.jpg) | ![Mars](docs/screenshots/mars-evening.jpg) |
| **Moon, night** | **Snow** |
| ![Moon](docs/screenshots/moon-night.jpg) | ![Snow](docs/screenshots/snow.jpg) |
| **Storm** | **Mobile** |
| ![Storm](docs/screenshots/storm.jpg) | <img src="docs/screenshots/mobile.jpg" alt="Mobile" width="240"> |

## Getting started

Needs Node.js 22.12 or newer.

```bash
git clone https://github.com/pranavshukla0117-bot/endless-drive-3d
cd endless-drive-3d
npm install
npm run dev
```

| Command | Result |
|---|---|
| `npm run build` | Static site in `dist/` |
| `npm run build:single` | Also creates a single-file `dist/endless-drive-3d.html` |
| `npm run preview` | Serves the production build |

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Steer | A / D or ← / → | On-screen arrows |
| Faster acceleration | W / ↑ | – |
| Pause | Esc | ⏸ button |

The car drives itself, up to 100 km/h. Avoid traffic and obstacles. Score = metres + 50 per overtake.

## Deploy to GitHub Pages

1. Push to the `main` branch.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Re-run the workflow from the **Actions** tab if the first run failed.

## Project structure

| Path | Contents |
|---|---|
| `src/config.js` | All tuning values |
| `src/core` | Renderer, input, storage |
| `src/vehicles`, `src/camera`, `src/world` | Models, chase camera, road and scenery |
| `src/systems` | Lighting, weather, particles, audio |
| `src/game`, `src/ui` | Game logic, traffic, menus and HUD |
