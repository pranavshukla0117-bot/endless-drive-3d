export class Input {
  constructor(onPause) {
    this.keys = new Set();
    this.touch = { left: new Set(), right: new Set() };
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !e.repeat) onPause();
      if (e.code.startsWith('Arrow') && e.target.tagName !== 'INPUT') e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.reset());
    for (const side of ['left', 'right']) {
      const el = document.getElementById('touch-' + side);
      const up = (e) => { this.touch[side].delete(e.pointerId); el.classList.toggle('on', this.touch[side].size > 0); };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); this.touch[side].add(e.pointerId); el.classList.add('on'); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, up);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }
  reset() {
    this.keys.clear();
    for (const s of ['left', 'right']) { this.touch[s].clear(); document.getElementById('touch-' + s).classList.remove('on'); }
  }
  get steer() {
    const l = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touch.left.size > 0;
    const r = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touch.right.size > 0;
    return (r ? 1 : 0) - (l ? 1 : 0);
  }
  get boost() { return this.keys.has('KeyW') || this.keys.has('ArrowUp'); }
}
