// input.js — keyboard and mouse, the only way the player talks to the
// game. Keys steer and fire; the mouse aims the guns and works the
// trade buttons. Every handler is attached once, from main.js.
export function createInput() {
  return {
    left: false,
    right: false,
    sailUp: false,
    sailDown: false,
    fire: false,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: null, // {x, y} of the last click, consumed by main.js
    pressed: new Set(), // keys pressed since the last tick
  };
}

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'sailUp',
  KeyW: 'sailUp',
  ArrowDown: 'sailDown',
  KeyS: 'sailDown',
  Space: 'fire',
};

export function attachInput(input, canvas, onKey) {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    const field = KEYMAP[e.code];
    if (field) input[field] = true;
    if (!e.repeat) {
      input.pressed.add(e.code);
      onKey(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    input.clicked = {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
