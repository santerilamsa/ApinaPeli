/**
 * Game controller support (PS5 DualSense, Xbox and other standard-mapping pads)
 * through the Gamepad API. Buttons become ordinary keyboard events, so the game
 * and the menus react exactly as they do to the keyboard:
 *
 *   Left stick / D-pad left-right -> ArrowLeft / ArrowRight (move)
 *   Cross (A on Xbox), D-pad up    -> Space (jump; start / next in menus)
 *   Options (Menu on Xbox)         -> Escape (pause / resume, close a panel)
 */
type Control = 'left' | 'right' | 'jump' | 'pause';

const KEY_CODE: Record<Control, { code: string; key: string }> = {
  left: { code: 'ArrowLeft', key: 'ArrowLeft' },
  right: { code: 'ArrowRight', key: 'ArrowRight' },
  jump: { code: 'Space', key: ' ' },
  pause: { code: 'Escape', key: 'Escape' },
};

const DEADZONE = 0.35;
// Standard mapping button indexes
const BTN_CROSS = 0;
const BTN_OPTIONS = 9;
const BTN_UP = 12;
const BTN_LEFT = 14;
const BTN_RIGHT = 15;

let started = false;
let rafId: number | null = null;
const held: Record<Control, boolean> = { left: false, right: false, jump: false, pause: false };

function send(control: Control, down: boolean): void {
  if (held[control] === down) return;
  held[control] = down;
  const { code, key } = KEY_CODE[control];
  window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key, bubbles: true }));
}

function pressed(pad: Gamepad, i: number): boolean {
  const b = pad.buttons[i];
  return Boolean(b && (b.pressed || b.value > 0.5));
}

function poll(): void {
  rafId = null;
  const pads = (navigator.getGamepads?.() ?? []).filter((p): p is Gamepad => Boolean(p && p.connected));
  if (pads.length === 0) {
    (Object.keys(held) as Control[]).forEach((c) => send(c, false));
    return; // wait for the next 'gamepadconnected'
  }
  // Any connected pad can play
  let left = false;
  let right = false;
  let jump = false;
  let pause = false;
  for (const pad of pads) {
    const x = pad.axes[0] ?? 0;
    left ||= x < -DEADZONE || pressed(pad, BTN_LEFT);
    right ||= x > DEADZONE || pressed(pad, BTN_RIGHT);
    jump ||= pressed(pad, BTN_CROSS) || pressed(pad, BTN_UP);
    pause ||= pressed(pad, BTN_OPTIONS);
  }
  send('left', left && !right);
  send('right', right && !left);
  send('jump', jump);
  send('pause', pause);
  rafId = window.requestAnimationFrame(poll);
}

function kick(): void {
  if (rafId === null) rafId = window.requestAnimationFrame(poll);
}

/** Starts listening for controllers (safe to call more than once). */
export function startGamepadSupport(): void {
  if (started || typeof window === 'undefined' || !('getGamepads' in navigator)) return;
  started = true;
  window.addEventListener('gamepadconnected', kick);
  // A pad already connected before the page loaded shows up on its first button press
  kick();
}
