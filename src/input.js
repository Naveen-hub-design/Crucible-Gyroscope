export class InputHandler {
  constructor(canvas = null) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.keysJustPressed = new Set();

    this.mouse = {
      screenX: 0,
      screenY: 0,
      worldX: 0,
      worldY: 0,
      leftClicked: false,
      rightClicked: false,
      isOverCanvas: false,
    };

    this._boundKeyDown = this._onKeyDown.bind(this);
    this._boundKeyUp = this._onKeyUp.bind(this);
    this._boundMouseMove = this._onMouseMove.bind(this);
    this._boundMouseDown = this._onMouseDown.bind(this);
    this._boundContextMenu = (e) => e.preventDefault();
    this._boundBlur = () => this.clearAll();

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._boundKeyDown);
      window.addEventListener('keyup', this._boundKeyUp);
      window.addEventListener('blur', this._boundBlur);
    }
    if (this.canvas) {
      this.canvas.addEventListener('mousemove', this._boundMouseMove);
      this.canvas.addEventListener('mousedown', this._boundMouseDown);
      this.canvas.addEventListener('contextmenu', this._boundContextMenu);
    }
  }

  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._boundKeyDown);
      window.removeEventListener('keyup', this._boundKeyUp);
      window.removeEventListener('blur', this._boundBlur);
    }
    if (this.canvas) {
      this.canvas.removeEventListener('mousemove', this._boundMouseMove);
      this.canvas.removeEventListener('mousedown', this._boundMouseDown);
      this.canvas.removeEventListener('contextmenu', this._boundContextMenu);
    }
  }

  _onKeyDown(e) {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!this.keysDown.has(code)) {
      this.keysJustPressed.add(code);
    }
    this.keysDown.add(code);
  }

  _onKeyUp(e) {
    this.keysDown.delete(e.code);
  }

  _onMouseMove(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.screenX = e.clientX - rect.left;
    this.mouse.screenY = e.clientY - rect.top;
    this.mouse.isOverCanvas = true;
  }

  _onMouseDown(e) {
    this._onMouseMove(e);
    if (e.button === 0) {
      this.mouse.leftClicked = true;
    } else if (e.button === 2) {
      this.mouse.rightClicked = true;
    }
  }

  /**
   * Convert screen coordinates into world coordinates given the viewport transform & camera.
   */
  updateWorldMouse(viewport, camera) {
    if (!viewport) return;
    const vx = (this.mouse.screenX - viewport.offsetX) / viewport.scale;
    const vy = (this.mouse.screenY - viewport.offsetY) / viewport.scale;
    this.mouse.worldX = vx + (camera ? camera.x : 0);
    this.mouse.worldY = vy + (camera ? camera.y : 0);
  }

  setKeyState(code, isDown) {
    if (isDown) {
      if (!this.keysDown.has(code)) {
        this.keysJustPressed.add(code);
      }
      this.keysDown.add(code);
    } else {
      this.keysDown.delete(code);
    }
  }

  triggerKeyPress(code) {
    this.keysJustPressed.add(code);
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  wasPressed(code) {
    return this.keysJustPressed.has(code);
  }

  isMovingLeft() {
    return this.isDown('KeyA') || this.isDown('ArrowLeft');
  }

  isMovingRight() {
    return this.isDown('KeyD') || this.isDown('ArrowRight');
  }

  isJumpHeld() {
    return this.isDown('Space') || this.isDown('KeyW') || this.isDown('ArrowUp');
  }

  wasJumpPressed() {
    return this.wasPressed('Space') || this.wasPressed('KeyW') || this.wasPressed('ArrowUp');
  }

  wasInteractPressed() {
    return this.wasPressed('KeyE') || this.wasPressed('KeyF');
  }

  wasReversePressed() {
    return this.wasPressed('KeyQ');
  }

  wasPausePressed() {
    return this.wasPressed('Escape') || this.wasPressed('KeyP');
  }

  wasRestartPressed() {
    return this.wasPressed('KeyR');
  }

  wasMutePressed() {
    return this.wasPressed('KeyM');
  }

  consumeFrameEvents() {
    this.keysJustPressed.clear();
    this.mouse.leftClicked = false;
    this.mouse.rightClicked = false;
  }

  clearAll() {
    this.keysDown.clear();
    this.keysJustPressed.clear();
    this.mouse.leftClicked = false;
    this.mouse.rightClicked = false;
  }
}
