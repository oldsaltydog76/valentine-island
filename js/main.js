// App setup, forgiving controls and the frame loop.
(function (V) {
  'use strict';
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('game').appendChild(renderer.domElement);

  V.scene = new THREE.Scene();
  V.scene.background = new THREE.Color('#a9ddff');
  V.scene.fog = new THREE.Fog('#a9ddff', 95, 190);
  V.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 400);
  V.scene.add(new THREE.HemisphereLight('#ffffff', '#74a65d', 2.2));
  const sun = new THREE.DirectionalLight('#fff0d4', 2.3);
  sun.position.set(-35, 65, 36);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -80;
  sun.shadow.camera.right = 80;
  sun.shadow.camera.top = 80;
  sun.shadow.camera.bottom = -80;
  sun.shadow.camera.updateProjectionMatrix();
  V.scene.add(sun);

  function buildPlayer() {
    const root = V.group(0, 0, 0);
    const model = V.group(0, 0, 0, root);
    V.ball(0.52, '#fff0d6', 0, 1.15, 0, model, [0.85, 1.15, 0.65]);
    V.ball(0.43, '#f3c28d', 0, 2.1, -0.02, model);
    V.ball(0.47, '#e95c86', 0, 1.05, 0.08, model, [0.96, 0.65, 0.8]);
    const cap = V.ball(0.49, '#55aee0', 0, 2.37, 0, model, [1.1, 0.38, 1.05]);
    cap.position.z = 0.03;
    V.box(0.76, 0.12, 0.48, '#55aee0', 0, 2.18, -0.28, model);
    V.heart('#fff6de', 0, 1.03, -0.39, model, [0.3, 0.3, 0.3]);
    for (const sx of [-1, 1]) {
      V.ball(0.06, '#382b39', sx * 0.15, 2.13, -0.39, model);
      V.cylinder(0.11, 0.13, 0.62, '#f3c28d', sx * 0.57, 0.72, 0, model, 8);
      V.cylinder(0.14, 0.14, 0.58, '#5577a6', sx * 0.22, 0.12, 0, model, 8);
    }
    return {
      root,
      pos: new THREE.Vector3(0, 0, 22),
      yaw: 0,
      jumpVelocity: 0,
      riding: false,
    };
  }

  V.world.build();
  V.player = buildPlayer();
  V.activities.build();
  V.vehiclesBuild();

  const keys = new Set(), pressed = new Set();
  const allowedCodes = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'Enter', 'KeyE']);
  function press(code) {
    if (!keys.has(code)) pressed.add(code);
    keys.add(code);
  }
  function release(code) { keys.delete(code); }
  function isDown(...codes) { return codes.some((code) => keys.has(code)); }
  function wasPressed(...codes) { return codes.some((code) => pressed.has(code)); }

  let started = false;
  const startScreen = document.getElementById('start');
  function start() {
    if (started) return;
    started = true;
    document.body.classList.add('started');
    startScreen.classList.add('hide');
    V.message('Let’s explore!');
  }
  startScreen.addEventListener('click', start);
  window.addEventListener('keydown', (event) => {
    if (!started) { start(); return; }
    if (!allowedCodes.has(event.code)) return;
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    press(event.code);
  }, { passive: false });
  window.addEventListener('keyup', (event) => release(event.code));
  window.addEventListener('blur', () => { keys.clear(); pressed.clear(); });
  document.querySelectorAll('[data-key]').forEach((button) => {
    const code = button.dataset.key;
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      press(code);
    });
    const up = () => release(code);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('lostpointercapture', up);
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  });

  function moveOnFoot(dt) {
    const P = V.player;
    const turn = (isDown('ArrowLeft', 'KeyA') ? 1 : 0) - (isDown('ArrowRight', 'KeyD') ? 1 : 0);
    P.yaw += turn * dt * 2.4;
    const forward = (isDown('ArrowUp', 'KeyW') ? 1 : 0) - (isDown('ArrowDown', 'KeyS') ? 1 : 0);
    const speed = isDown('ShiftLeft', 'ShiftRight') ? 8 : 5.8;
    const next = V.resolve(
      P.pos.x - Math.sin(P.yaw) * forward * speed * dt,
      P.pos.z - Math.cos(P.yaw) * forward * speed * dt,
      0.52,
    );
    P.pos.x = next.x;
    P.pos.z = next.z;
    if (wasPressed('Space') && P.pos.y <= 0.01) P.jumpVelocity = 5.2;
    P.jumpVelocity -= 12 * dt;
    P.pos.y = Math.max(0, P.pos.y + P.jumpVelocity * dt);
    if (P.pos.y === 0) P.jumpVelocity = 0;
  }
  function drive(dt) {
    const vehicle = V.activeVehicle, P = V.player;
    if (wasPressed('Enter', 'KeyE')) { V.exitVehicle(); return; }
    const turn = (isDown('ArrowLeft', 'KeyA') ? 1 : 0) - (isDown('ArrowRight', 'KeyD') ? 1 : 0);
    const forward = (isDown('ArrowUp', 'KeyW') ? 1 : 0) - (isDown('ArrowDown', 'KeyS') ? 1 : 0);
    vehicle.yaw += turn * dt * 1.7 * (forward < 0 ? -1 : 1);
    const next = V.resolve(
      vehicle.x - Math.sin(vehicle.yaw) * forward * vehicle.speed * dt,
      vehicle.z - Math.cos(vehicle.yaw) * forward * vehicle.speed * dt,
      vehicle.radius,
    );
    vehicle.x = next.x;
    vehicle.z = next.z;
    vehicle.group.position.set(vehicle.x, 0, vehicle.z);
    vehicle.group.rotation.y = vehicle.yaw;
    P.pos.set(vehicle.x, 0, vehicle.z);
    P.yaw = vehicle.yaw;
  }
  function nearestInteractable() {
    if (V.ride || V.activeVehicle) return null;
    const P = V.player;
    let best = null, bestDistance = Infinity;
    for (const item of V.interactables) {
      if (item.enabled && !item.enabled()) continue;
      const d = Math.hypot(P.pos.x - item.x, P.pos.z - item.z);
      if (d < item.r && d < bestDistance) { best = item; bestDistance = d; }
    }
    return best;
  }
  function updatePrompt() {
    const prompt = document.getElementById('prompt');
    if (V.ride) { prompt.textContent = ''; return; }
    if (V.activeVehicle) { prompt.textContent = '↵  Get out'; return; }
    const item = nearestInteractable();
    prompt.textContent = item ? `↵  ${item.label}` : '';
    if (item && wasPressed('Enter', 'KeyE')) item.use();
  }
  function updateCamera(dt) {
    const P = V.player;
    const distance = V.activeVehicle ? 10 : 8.5;
    const target = new THREE.Vector3(P.pos.x, P.pos.y + 1.25, P.pos.z);
    const desired = new THREE.Vector3(
      P.pos.x + Math.sin(P.yaw) * distance,
      P.pos.y + 5.2,
      P.pos.z + Math.cos(P.yaw) * distance,
    );
    V.camera.position.lerp(desired, 1 - Math.exp(-4 * dt));
    V.camera.lookAt(target);
  }

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 1 / 30);
    V.time += dt;
    if (started) {
      if (V.ride) V.updateRide(dt);
      else if (V.activeVehicle) drive(dt);
      else moveOnFoot(dt);
      if (!V.ride && !V.activeVehicle) {
        V.player.root.position.copy(V.player.pos);
        V.player.root.rotation.y = V.player.yaw;
      }
      V.updaters.forEach((update) => update(dt, V.time));
      updatePrompt();
      updateCamera(dt);
    } else {
      V.camera.position.set(0, 47, 84);
      V.camera.lookAt(0, 0, 0);
    }
    pressed.clear();
    renderer.render(V.scene, V.camera);
  }
  frame();
  window.addEventListener('resize', () => {
    V.camera.aspect = window.innerWidth / window.innerHeight;
    V.camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})(window.V);
