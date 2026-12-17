// Keyboard + touch/pointer input. Produces a movement vector, a run flag and zoom requests.

export class Input {
  constructor(canvas, stickEl, knobEl) {
    this.keys = new Set();
    this.stick = null;          // { id, sx, sy, dx, dy }
    this.pointers = new Map();  // for pinch zoom
    this.pinchD = 0;
    this.zoomDelta = 0;         // multiplicative zoom requests, consumed each frame
    this.stickEl = stickEl; this.knobEl = knobEl;

    addEventListener('keydown', (e) => {
      if (e.key === '+' || e.key === '=') this.zoomDelta += 0.15;
      else if (e.key === '-' || e.key === '_') this.zoomDelta -= 0.15;
      this.keys.add(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomDelta -= Math.sign(e.deltaY) * 0.1; }, { passive: false });

    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.pointers.size === 2) { this.endStick(); this.pinchD = this.pinchDist(); return; }
      if (!this.stick) {
        this.stick = { id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0 };
        stickEl.style.display = 'block';
        stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px';
        knobEl.style.transform = 'translate(-50%,-50%)';
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.pointers.size === 2) {
        const d = this.pinchDist();
        if (this.pinchD) this.zoomDelta += Math.log(d / this.pinchD);
        this.pinchD = d;
        return;
      }
      const s = this.stick;
      if (s && s.id === e.pointerId) {
        const R = 55;
        let dx = e.clientX - s.sx, dy = e.clientY - s.sy;
        const len = Math.hypot(dx, dy);
        if (len > R) { dx *= R / len; dy *= R / len; }
        s.dx = dx / R; s.dy = dy / R;
        knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      }
    });
    const up = (e) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinchD = 0;
      if (this.stick && this.stick.id === e.pointerId) this.endStick();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }

  pinchDist() {
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  }

  endStick() {
    this.stick = null;
    this.stickEl.style.display = 'none';
  }

  // { x, y, run } with |(x,y)| <= 1
  read() {
    const k = this.keys;
    let x = 0, y = 0;
    if (k.has('ArrowLeft') || k.has('KeyA')) x -= 1;
    if (k.has('ArrowRight') || k.has('KeyD')) x += 1;
    if (k.has('ArrowUp') || k.has('KeyW')) y -= 1;
    if (k.has('ArrowDown') || k.has('KeyS')) y += 1;
    let run = k.has('ShiftLeft') || k.has('ShiftRight');
    if (x || y) { const l = Math.hypot(x, y); x /= l; y /= l; }
    else if (this.stick) {
      x = this.stick.dx; y = this.stick.dy;
      const m = Math.hypot(x, y);
      if (m < 0.15) { x = 0; y = 0; }
      run = m > 0.92;
    }
    return { x, y, run };
  }

  takeZoom() {
    const z = this.zoomDelta;
    this.zoomDelta = 0;
    return z;
  }
}
