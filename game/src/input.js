// Emberwild — keyboard and mouse input. One object owns every key and
// click, so the game loop only ever asks "is this pressed?" or "was this
// just tapped?", and the shot setups can drive the same state.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this.canvas = canvas;
    this.onFirstGesture = null;
    this._gestureFired = false;
    this._attach();
  }

  _attach() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      const key = this._normalize(event);
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
      this._gesture();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(this._normalize(event));
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressed.clear();
    });
    this.canvas.addEventListener('mousemove', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
    });
    this.canvas.addEventListener('mousedown', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
      this.mouse.down = true;
      this.mouse.clicked = true;
      this._gesture();
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  _normalize(event) {
    if (event.code === 'Space') return 'Space';
    if (event.code.startsWith('Arrow')) return event.code.slice(5).toLowerCase();
    if (event.code.startsWith('Key')) return event.code.slice(3).toLowerCase();
    if (event.code.startsWith('Digit')) return event.code.slice(5);
    return event.code.toLowerCase();
  }

  _gesture() {
    if (!this._gestureFired) {
      this._gestureFired = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  isDown(key) {
    return this.keys.has(key);
  }

  wasPressed(key) {
    return this.pressed.has(key);
  }

  // Movement vector from WASD or the arrow keys, normalised.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.isDown('a') || this.isDown('left')) x -= 1;
    if (this.isDown('d') || this.isDown('right')) x += 1;
    if (this.isDown('w') || this.isDown('up')) y -= 1;
    if (this.isDown('s') || this.isDown('down')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  // Call once per frame after the game has read the presses.
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
