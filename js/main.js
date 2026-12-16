// Donny's Life - setup and the main loop.
(function (G) {
  'use strict';
  const params = new URLSearchParams(location.search);

  // ---------- renderer, scene, camera, lights ----------
  const renderer = new THREE.WebGLRenderer({ antialias: window.innerWidth * (window.devicePixelRatio || 1) <= 1400, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.getElementById('game').appendChild(renderer.domElement);

  const scene = (G.scene = new THREE.Scene());
  const sky = 0xffd3e8; // soft pink sky
  scene.background = new THREE.Color(sky);
  scene.fog = new THREE.Fog(sky, 60, 260);
  const camera = (G.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 900));

  const hemi = new THREE.HemisphereLight(0xffffff, 0x7fae5a, 2.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 200;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target);
  const SUN_OFF = new THREE.Vector3(40, 70, 25);
  G.lights = { hemi, sun };
  // the shadow box follows Donny in whole shadow-map texels, so shadows never crawl or shimmer
  const SH_TEXEL = (sc.right - sc.left) / sun.shadow.mapSize.x;
  const lDir = SUN_OFF.clone().normalize();
  const lRight = new THREE.Vector3(0, 1, 0).cross(lDir).normalize();
  const lUp = new THREE.Vector3().crossVectors(lDir, lRight).normalize();
  const shT = new THREE.Vector3(), shP = new THREE.Vector3();
  function snapShadow(px, pz) {
    shP.set(px, 0, pz);
    const u = Math.round(shP.dot(lRight) / SH_TEXEL) * SH_TEXEL;
    const v = Math.round(shP.dot(lUp) / SH_TEXEL) * SH_TEXEL;
    const w = shP.dot(lDir);
    shT.copy(lRight).multiplyScalar(u).addScaledVector(lUp, v).addScaledVector(lDir, w);
    sun.target.position.copy(shT);
    sun.position.copy(shT).add(SUN_OFF);
  }

  // ---------- build the island ----------
  G.fx.init();
  G.world.buildBase();
  G.player.build();
  G.village.build();
  G.park.build();
  G.farm.build();
  G.forest.build();
  G.beach.build();
  G.vehicles.build();
  G.horse.build();
  G.train.build();
  G.valentine.build();
  G.world.signs();
  G.world.fillPaths();
  G.world.scatterTrees();
  G.world.scatterFlowers();
  G.nature.build();
  G.world.ambient();
  G.stars.build();
  G.cameraRig.init(camera);

  // automatic distance culling for everything small enough, so far-off areas cost nothing.
  // Landmarks (fog-free materials), big ground pieces, instanced meshes and self-managed things are kept.
  const autoCull = [];
  (function buildAutoCull() {
    const managed = new Set(G.cullList.map((c) => c.obj));
    G.stars.list.forEach((s) => managed.add(s.m));
    G.fx.pool.forEach((p) => managed.add(p.m));
    const box = new THREE.Box3(), sph = new THREE.Sphere();
    for (const o of scene.children) {
      if (managed.has(o) || o.isLight || o.isSprite || o.isInstancedMesh || o === G.player.root || o === G.player.blob) continue;
      if (!o.isMesh && !o.isGroup) continue;
      if (!o.visible) continue; // ghost trees etc. manage themselves
      let landmark = false;
      o.traverse((c) => { if (c.material && c.material.fog === false) landmark = true; });
      if (landmark) continue;
      box.setFromObject(o); box.getBoundingSphere(sph);
      if (sph.radius > 40) continue;
      autoCull.push({ o, ox: sph.center.x - o.position.x, oz: sph.center.z - o.position.z, r: sph.radius });
    }
  })();
  G.autoCull = autoCull;
  G.daynight.init();
  G.hud.init();

  // optional start position for testing: ?x=..&z=..&yaw=..
  if (params.has('x')) G.player.teleport(+params.get('x'), +params.get('z'), +(params.get('yaw') || 0));
  else G.player.teleport(G.SPAWN.x, G.SPAWN.z, G.SPAWN.yaw);

  // ---------- "press Enter" bubble ----------
  const bubbleTex = G.iconTexture((ctx, s) => {
    ctx.fillStyle = '#ffffff'; G.roundRect(ctx, 8, 8, s - 16, s - 16, 26); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#2f8fd8'; ctx.stroke();
    // big "enter" arrow
    ctx.strokeStyle = '#2f8fd8'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(s * 0.72, s * 0.28); ctx.lineTo(s * 0.72, s * 0.58); ctx.lineTo(s * 0.32, s * 0.58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.44, s * 0.44); ctx.lineTo(s * 0.3, s * 0.58); ctx.lineTo(s * 0.44, s * 0.72); ctx.stroke();
  });
  const bubble = G.sprite(bubbleTex, 1.5);
  bubble.visible = false;
  bubble.renderOrder = 10;
  bubble.material.depthTest = false;

  // ---------- start screen ----------
  const overlay = document.getElementById('start');
  let started = false;
  function goFullscreen() {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().then(lockKeys).catch(() => {});
    } else lockKeys();
  }
  // Keyboard lock (Chrome, full screen only): browser shortcuts like Ctrl+W / Ctrl+N and a quick
  // tap of Esc come to the game instead, where they are swallowed. Ctrl+Q still quits.
  function lockKeys() {
    if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock().catch(() => {});
  }
  function start() {
    if (started) return;
    started = true;
    document.body.classList.add('started');
    overlay.classList.add('hide');
    G.audio.start();
    if (!params.has('nofs')) goFullscreen();
  }
  G.input.anyKeyHandlers.push((e) => {
    if (!started) { start(); return; }
    // little hands sometimes hit Escape: jump back into fullscreen on the next key
    if (e.key !== 'Escape' && !params.has('nofs') && !document.fullscreenElement) goFullscreen();
    G.audio.start();
  });
  overlay.addEventListener('click', start);
  if (params.has('auto')) start();

  // ---------- HUD buttons ----------
  const musicEl = document.getElementById('music');
  function syncMusic() { musicEl.classList.toggle('off', !G.audio.musicOn); }

  // ---------- main loop ----------
  const clock = new THREE.Clock();
  let time = 0, cullT = 0;
  const tmp = { x: 0, z: 0 };
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 1 / 20);
    time += dt;
    const P = G.player, I = G.input;

    if (started) {
      if (I.wasPressed('home')) P.goHome();
      if (I.wasPressed('music')) { G.audio.toggleMusic(); syncMusic(); }
      if (I.wasPressed('night')) G.daynight.toggle();
    } else {
      I.endFrame(); // ignore input until the game starts
    }

    G.vehicles.update(dt, time);
    G.horse.update(dt, time); // before Donny, so he sits in the saddle with no lag
    P.update(dt);
    G.train.update(dt);

    // walk-into things
    if (P.state === 'walk') {
      for (const t of G.touchables) {
        t._cd -= dt;
        if (t._cd > 0) continue;
        const dx = P.pos.x - t.x, dz = P.pos.z - t.z, rr = t.r + 0.5;
        if (dx * dx + dz * dz < rr * rr && P.pos.y - G.heightAt(t.x, t.z) < (t.h || 2.5)) {
          t._cd = t.cooldown;
          t.onTouch(P);
        }
      }
    }
    // Enter things: show a bubble over the nearest one
    let best = null, bestD = 1e9;
    if (P.state === 'walk') {
      for (const it of G.interactables) {
        if (it.enabled && !it.enabled()) continue;
        const d = Math.hypot(P.pos.x - it.x, P.pos.z - it.z);
        if (d < it.r && d < bestD) { best = it; bestD = d; }
      }
    }
    if (best) {
      bubble.visible = true;
      bubble.position.set(best.x, (best.y || 3) + G.heightAt(best.x, best.z) + Math.abs(Math.sin(time * 4)) * 0.35, best.z);
      if (started && I.wasPressed('use')) { I.consume('use'); best.use(); bubble.visible = false; }
    } else bubble.visible = false;

    // everything else that moves
    const px = P.pos.x, pz = P.pos.z;
    for (const u of G.updaters) {
      if (u.x !== undefined) { const dx = u.x - px, dz = u.z - pz; if (dx * dx + dz * dz > u.range * u.range) continue; }
      u.fn(dt, time);
    }
    G.stars.update(dt, time);
    G.fx.update(dt);
    G.hud.update(dt, time);

    // hide far away small things a few times a second
    cullT -= dt;
    if (cullT <= 0) {
      cullT = 0.3;
      for (const c of G.cullList) {
        const dx = c.x - px, dz = c.z - pz;
        c.obj.visible = dx * dx + dz * dz < c.dist * c.dist;
      }
      for (const c of autoCull) {
        const dx = c.o.position.x + c.ox - px, dz = c.o.position.z + c.oz - pz;
        const lim = 165 + c.r; // the compact island puts nearly everything within 200, so cull a bit closer
        c.o.visible = dx * dx + dz * dz < lim * lim;
      }
    }

    G.cameraRig.update(dt);
    // the sun's shadow box follows Donny
    snapShadow(px, pz);

    if (started) I.endFrame();
    renderer.render(scene, camera);
  }
  // Compile every material before the first frame, including the far-off things the culling hides
  // (they would otherwise compile the first time you walk into their area, which hitches the game).
  (function warmUp() {
    const hidden = [];
    scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    renderer.compile(scene, camera);
    for (const o of hidden) o.visible = false;
  })();
  frame();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  G.renderer = renderer;
  G.started = () => started;
})(window.G);
