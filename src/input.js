const MAP = {
  ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', KeyZ: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'fire', Enter: 'fire',
};

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, down: false };
    this.pointerActive = false;
    this.onPause = null;

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.onPause) this.onPause();
        return;
      }
      const key = MAP[e.code];
      if (!key) return;
      e.preventDefault();
      this.keys.add(key);
      if (key !== 'fire') this.pointerActive = false;
    });

    window.addEventListener('keyup', (e) => {
      const key = MAP[e.code];
      if (key) this.keys.delete(key);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointer.down = false;
    });

    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    canvas.addEventListener('pointermove', (e) => {
      const p = pos(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointerActive = true;
    });

    canvas.addEventListener('pointerdown', (e) => {
      const p = pos(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.down = true;
      this.pointerActive = true;
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
    });

    const release = () => { this.pointer.down = false; };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerleave', () => { this.pointerActive = false; });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  has(key) {
    return this.keys.has(key);
  }

  get firing() {
    return this.keys.has('fire') || this.pointer.down;
  }
}
