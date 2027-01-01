// Inlines the built JS and CSS into one HTML file: dist/endless-drive-3d.html
import { readFileSync, writeFileSync } from 'node:fs';
let html = readFileSync('dist/index.html', 'utf8');
const read = (p) => readFileSync('dist/' + p.replace(/^\.\//, ''), 'utf8');
let js = '', css = '';
html = html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g, (_, p) => { js += read(p); return ''; });
html = html.replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/g, (_, p) => { css += read(p); return ''; });
html = html.replace('</head>', () => `<style>${css}</style>\n</head>`);
html = html.replace('</body>', () => `<script type="module">${js.replace(/<\/script/g, '<\\/script')}</script>\n</body>`);
writeFileSync('dist/endless-drive-3d.html', html);
console.log('dist/endless-drive-3d.html', (html.length / 1024).toFixed(0), 'KB');
