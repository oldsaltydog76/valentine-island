// Donny's Life - keyboard + touch input. Arrow keys (and WASD) or the on-screen stick to walk/turn, Shift to run, Space jump,
// Enter use, H home, M music, N day/night. Forgiving: keys are cleared if the window loses focus.
// Kid-proof: every other key is swallowed so it does nothing. Ctrl+Q is the grown-up quit.
(function (G) {
  'use strict';
  const down = new Set();
  const pressed = new Set(); // edge-triggered this frame
  const heldCodes = new Set();
  const touchActions = new Map();
  const map = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'jump',
    ShiftLeft: 'run', ShiftRight: 'run',
    Enter: 'use', NumpadEnter: 'use', KeyE: 'use',
    KeyH: 'home', KeyM: 'music', KeyN: 'night',
  };
  const I = (G.input = {
    up: false, down: false, left: false, right: false,
    isDown: (a) => down.has(a),
    wasPressed: (a) => pressed.has(a),
    consume: (a) => pressed.delete(a),
    endFrame() { pressed.clear(); },
    // analog steering, -1..1: keys give full values, the on-screen stick gives in-between ones
    stick: { x: 0, y: 0 }, // x: right +, y: forward +
    turnAxis() {
      const k = (down.has('left') ? 1 : 0) - (down.has('right') ? 1 : 0);
      return k || -I.stick.x;
    },
    fwdAxis() {
      const k = down.has('up') ? 1 : down.has('down') ? -1 : 0;
      if (k) return k;
      const { x, y } = I.stick;
      // pushing mostly sideways still walks forward a bit, so he goes the way he pushes
      // instead of spinning on the spot (cars need speed to turn, too)
      if (y > -0.35) return Math.max(y, 0.6 * Math.abs(x));
      return y;
    },
    anyKeyHandlers: [],
  });

  // Ctrl+Q: close the game window (works when started from play.sh / the desktop icon)
  function quit() {
    try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (err) { /* ignore */ }
    window.close();
  }
  I.quit = quit;

  function isHeld(action) {
    return [...touchActions.values()].includes(action) ||
      Object.keys(map).some((code) => map[code] === action && heldCodes.has(code));
  }
  function press(action) {
    if (!down.has(action)) pressed.add(action);
    down.add(action);
  }
  function release(action) {
    if (!isHeld(action)) down.delete(action);
  }

  window.addEventListener('keydown', (e) => {
    // swallow everything so mashed keys can't scroll, zoom, open menus or reach the browser
    e.preventDefault();
    e.stopPropagation();
    heldCodes.add(e.code);
    if (e.ctrlKey && e.code === 'KeyQ') { quit(); return; }
    if (e.ctrlKey || e.altKey || e.metaKey) return; // modifier combos never reach the game
    const a = map[e.code];
    I.anyKeyHandlers.forEach((h) => h(e));
    if (!a) return;
    press(a);
  }, { passive: false });
  window.addEventListener('keyup', (e) => {
    e.preventDefault();
    e.stopPropagation();
    heldCodes.delete(e.code);
    const a = map[e.code];
    if (a) release(a);
  });
  document.querySelectorAll('.touch-button').forEach((button) => {
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const action = button.dataset.action;
      if (!action) return;
      button.setPointerCapture(e.pointerId);
      touchActions.set(e.pointerId, action);
      press(action);
    });
    const endTouch = (e) => {
      const action = touchActions.get(e.pointerId);
      if (!action) return;
      touchActions.delete(e.pointerId);
      release(action);
    };
    button.addEventListener('pointerup', endTouch);
    button.addEventListener('pointercancel', endTouch);
    button.addEventListener('lostpointercapture', endTouch);
    button.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  // on-screen stick: drag the knob; how far you push sets how fast he goes
  const stickEl = document.getElementById('stick');
  if (stickEl) {
    const knob = stickEl.querySelector('.knob');
    let stickId = null;
    const DEAD = 0.18;
    const moveStick = (e) => {
      const r = stickEl.getBoundingClientRect();
      const R = r.width / 2;
      let dx = (e.clientX - (r.left + R)) / R, dy = (e.clientY - (r.top + R)) / R;
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
      const mm = Math.min(1, m);
      const k = mm < DEAD ? 0 : (mm - DEAD) / (1 - DEAD) / Math.max(mm, 1e-4);
      I.stick.x = dx * k; I.stick.y = -dy * k;
    };
    const endStick = (e) => {
      if (e.pointerId !== stickId) return;
      stickId = null; I.stick.x = 0; I.stick.y = 0;
      knob.style.transform = ''; stickEl.classList.remove('active');
    };
    stickEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (stickId !== null) return;
      stickId = e.pointerId; stickEl.setPointerCapture(e.pointerId);
      stickEl.classList.add('active'); moveStick(e);
    });
    stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) moveStick(e); });
    stickEl.addEventListener('pointerup', endStick);
    stickEl.addEventListener('pointercancel', endStick);
    stickEl.addEventListener('lostpointercapture', endStick);
  }
  // the small music / day-night circles are tappable too (no M / N keys on a phone)
  [['music', 'music'], ['daynight', 'night']].forEach(([id, action]) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('pointerdown', (e) => { e.preventDefault(); pressed.add(action); });
  });
  const clear = () => { down.clear(); pressed.clear(); heldCodes.clear(); touchActions.clear(); I.stick.x = 0; I.stick.y = 0; };
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keypress', (e) => { e.preventDefault(); e.stopPropagation(); });
  // Ctrl+scroll / pinch zoom would also break the view
  window.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('beforeunload', () => { try { navigator.keyboard && navigator.keyboard.unlock(); } catch (err) { /* ignore */ } });
})(window.G);
