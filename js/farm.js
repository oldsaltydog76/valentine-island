// Donny's Life - the farm (east): barn, silo, windmill, animals, veggie patch, hay maze.
(function (G) {
  'use strict';
  const F = (G.farm = {});

  F.build = function () {
    // the farm keeps its old layout, moved 55 closer to the village (old coordinates kept readable)
    const at = G.mover(-55, 0);
    G.addKeepOut(...at(165, 8), 46);
    barn(...at(165, -30));
    veggies(...at(136, -26));
    field(...at(138, 10), ...at(186, 50));
    // round hay bales by the barn
    for (const [x, z] of [at(150, -12), at(153, -14.5), at(182, -14)]) {
      const b = G.cyl(1.1, 1.1, 1.4, 0xe6c35c, x, 1.1, z, null, 14);
      b.rotation.x = Math.PI / 2; b.position.y = 1.1;
      G.addCircle(x, z, 1.1);
    }
    G.makeBall(...at(160, -6), 0.55, 0xff5c8a);
    G.makeBall(...at(178, -4), 0.55, 0xc77dff);
    // windmill and hay maze, south of the field, reached by a yellow path from the beach path
    G.addKeepOut(82, 88, 30);
    windmill(...F.MILL);
    hayMaze(...F.MAZE);
    G.addPath(2.5, F.MAZE_PATH_Z, F.MAZE[0], F.MAZE_PATH_Z, 4.5, 0xffd1e6);
    G.addPath(F.MAZE[0], F.MAZE_PATH_Z, F.MAZE[0], F.MAZE[1] - 12, 4.5, 0xffd1e6); // down to the maze opening
  };
  F.MILL = [100, 70];
  F.MAZE = [62, 98];
  F.MAZE_PATH_Z = 80;
  F.BARN = G.mover(-55, 0)(165, -30);
  F.VEG = G.mover(-55, 0)(136, -26);

  function barn(x, z) {
    const g = G.house(x, z, 0, { w: 14, d: 11, h: 7, wall: 0xc2366e, roof: 0x5a3a2a, door: 0xffffff, windows: false, chimney: false, roofH: 4, gableFront: true });
    // big white barn doors with X
    G.box(5, 5, 0.2, 0xa8281f, 0, 0, 5.62, g);
    for (const r of [0.8, -0.8]) { const b = G.box(0.3, 6.4, 0.1, 0xffffff, 0, -0.7, 5.74, g); b.rotation.z = r; b.position.y = 2.5; }
    G.box(5.4, 0.3, 0.12, 0xffffff, 0, 5, 5.74, g);
    G.box(2.2, 2, 0.15, 0xffffff, 0, 7.2, 5.98, g); // loft window on the front gable
    // silo
    G.cyl(2.6, 2.6, 11, 0xd9d9d9, x + 10, 0, z - 2, null, 18);
    const dome = G.ball(2.6, 0x8f9aa8, x + 10, 11, z - 2);
    dome.scale.y = 0.6;
    G.addCircle(x + 10, z - 2, 2.7);
    G.addOccluder(x + 10, z - 2, 3, () => {});
  }

  function windmill(x, z) {
    const lm = (c) => G.mat(c, { fog: false });
    const g = G.group(x, z, 0);
    G.cyl(2.3, 3.6, 15, lm(0xfff6e0), 0, 0, 0, g, 12);
    G.cone(3.0, 3.2, lm(0xc2366e), 0, 15, 0, g, 12);
    G.box(1.4, 2.4, 0.2, lm(0x8a5a3b), 0, 0, 0, g).position.set(-3.45, 1.2, 0);
    g.children[g.children.length - 1].rotation.y = Math.PI / 2;
    for (const y of [5, 9.5]) { const w = G.box(0.2, 1.2, 1, lm(0x9bdcff), -2.9 + y * 0.06, y, 0, g); w.rotation.z = 0.08; }
    // blades face the village (-x)
    const hub = new THREE.Group(); hub.position.set(-3.1, 13.5, 0); g.add(hub);
    G.ball(0.7, lm(0x8a5a3b), 0, 0, 0, hub);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.x = (i / 4) * G.TAU; hub.add(arm);
      G.box(0.2, 8.5, 0.35, lm(0x8a5a3b), -0.3, 0, 0, arm);
      G.box(0.1, 6.5, 1.8, lm(0xffffff), -0.35, 2, 1.0, arm);
    }
    G.addCircle(x, z, 3.7);
    G.addOccluder(x, z, 3.8, G.makeFadeable(g));
    G.onUpdate((dt) => { hub.rotation.x += dt * 0.8; });
  }

  function veggies(x, z) {
    const g = G.group(x, z, 0);
    G.box(14, 0.1, 10, 0x8a5a3b, 0, 0, 0, g, false).receiveShadow = true;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
      const px = x - 5.5 + i * 2.2, pz = z - 3.2 + row * 3.2;
      const plant = G.group(px, pz, G.rand() * 6);
      const carrot = row !== 1;
      if (carrot) {
        const c = G.cone(0.28, 0.9, 0xff7eb6, 0, -0.5, 0, plant, 8); c.rotation.x = Math.PI; c.position.y = -0.1;
        for (let k = 0; k < 3; k++) { const l = G.box(0.08, 0.6, 0.18, 0x3f9e45, 0, 0.35, 0, plant); l.rotation.z = (k - 1) * 0.4; }
      } else {
        G.ball(0.55, G.mat(0x7fcf5a, { flatShading: true }), 0, 0.45, 0, plant, true);
        G.ball(0.4, G.mat(0xa8e08a, { flatShading: true }), 0, 0.6, 0, plant, true);
      }
      let pop = 0;
      G.addTouch({ x: px, z: pz, r: 0.9, cooldown: 1.5, onTouch() {
        pop = 1; G.audio.play('pop');
        G.fx.burst(px, 0.5, pz, [0x8a5a3b, 0x3f9e45], 6, 2);
      } });
      G.onUpdate((dt) => {
        pop = Math.max(0, pop - dt * 1.2);
        const k = Math.sin(pop * Math.PI);
        plant.position.y = k * (carrot ? 2.2 : 1.4);
        plant.rotation.y += dt * pop * 12;
      }, px, pz, 60);
    }
    G.addKeepOut(x, z, 9);
  }

  function hayMaze(cx, cz) {
    // two square rings of hay bales; outer opening north, inner opening south.
    // corridors are ~5 wide and there are no dead ends.
    const bale = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1), alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
      const n = Math.max(1, Math.round(len / 2.1));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
        const b = G.box(alongX ? len / n - 0.05 : 1.2, 1.4, alongX ? 1.2 : len / n - 0.05, 0xe6c35c, x, 0, z);
        b.rotation.y = G.rr(-0.04, 0.04);
      }
      G.addBox((x1 + x2) / 2, (z1 + z2) / 2, alongX ? len / 2 : 0.6, alongX ? 0.6 : len / 2, 0, { ymax: 1.4 });
    };
    const ring = (h, gapSide, gap) => {
      const L = cx - h, R = cx + h, T = cz - h, B = cz + h;
      // north side (T)
      if (gapSide === 'n') { bale(L, T, cx - gap / 2, T); bale(cx + gap / 2, T, R, T); } else bale(L, T, R, T);
      if (gapSide === 's') { bale(L, B, cx - gap / 2, B); bale(cx + gap / 2, B, R, B); } else bale(L, B, R, B);
      bale(L, T + 0.6, L, B - 0.6);
      bale(R, T + 0.6, R, B - 0.6);
    };
    ring(12, 'n', 5.5);
    ring(6, 's', 5.5);
    // prize in the middle
    G.cyl(1.3, 1.1, 1.4, 0xff7eb6, cx, 0, cz, null, 12).scale.set(1, 0.8, 1);
    G.cyl(0.15, 0.15, 0.5, 0x3f9e45, cx, 1.1, cz, null, 6);
    G.addCircle(cx, cz, 1.3);
  }

  // ---------- animals ----------
  function cow() {
    const g = new THREE.Group(); G.scene.add(g);
    G.box(1.2, 1.1, 2.2, 0xffffff, 0, 0.8, 0, g);
    for (const [x, y, z] of [[0.61, 1.3, 0.3], [-0.61, 1.0, -0.4], [0.3, 1.91, -0.5]]) G.box(0.05, 0.5, 0.6, 0x222222, x, y - 0.25, z, g);
    const head = new THREE.Group(); head.position.set(0, 1.6, -1.25); g.add(head);
    G.box(0.8, 0.8, 0.8, 0xffffff, 0, -0.4, 0, head);
    G.box(0.7, 0.35, 0.3, 0xffb3c1, 0, -0.55, -0.45, head);
    const eyes = [-0.25, 0.25].map((sx) => G.ball(0.07, 0x222222, sx, 0.15, -0.41, head));
    for (const sx of [-0.35, 0.35]) G.cone(0.08, 0.3, 0xf3e1a8, sx, 0.4, 0, head, 6);
    const tail = new THREE.Group(); tail.position.set(0, 1.8, 1.12); g.add(tail);
    G.box(0.08, 0.8, 0.08, 0xffffff, 0, -0.8, 0, tail); G.ball(0.13, 0x222222, 0, -0.85, 0, tail);
    const legs = [];
    for (const [x, z] of [[-0.4, -0.8], [0.4, -0.8], [-0.4, 0.8], [0.4, 0.8]]) {
      const l = new THREE.Group(); l.position.set(x, 0.8, z); g.add(l);
      G.box(0.25, 0.8, 0.25, 0xffffff, 0, -0.8, 0, l); legs.push(l);
    }
    return { g, head, legs, eyes, tail, kind: 'cow', r: 1.2, sound: 'moo', speed: 0.8 };
  }
  function sheep() {
    const g = new THREE.Group(); G.scene.add(g);
    const wool = G.mat(0xf4f4f4, { flatShading: true });
    G.ball(0.75, wool, 0, 0.95, 0, g, true).scale.set(0.75, 0.65, 0.95);
    for (let i = 0; i < 4; i++) G.ball(0.35, wool, G.rr(-0.4, 0.4), 1.3, G.rr(-0.5, 0.5), g, true);
    const head = new THREE.Group(); head.position.set(0, 1.15, -0.85); g.add(head);
    G.box(0.4, 0.45, 0.5, 0x333333, 0, -0.2, 0, head);
    for (const sx of [-0.12, 0.12]) G.ball(0.05, 0xffffff, sx, 0.1, -0.26, head);
    const legs = [];
    for (const [x, z] of [[-0.3, -0.4], [0.3, -0.4], [-0.3, 0.4], [0.3, 0.4]]) {
      const l = new THREE.Group(); l.position.set(x, 0.5, z); g.add(l);
      G.box(0.15, 0.5, 0.15, 0x333333, 0, -0.5, 0, l); legs.push(l);
    }
    return { g, head, legs, kind: 'sheep', r: 0.9, sound: 'baa', speed: 0.7 };
  }
  function pig() {
    const g = new THREE.Group(); G.scene.add(g);
    G.ball(0.7, 0xffa8c0, 0, 0.7, 0, g).scale.set(0.65, 0.6, 0.9);
    const head = new THREE.Group(); head.position.set(0, 0.85, -0.75); g.add(head);
    G.ball(0.42, 0xffa8c0, 0, 0, 0, head);
    G.cyl(0.18, 0.18, 0.15, 0xff8fb0, 0, -0.12, -0.42, head, 10).rotation.x = Math.PI / 2;
    for (const sx of [-0.15, 0.15]) G.ball(0.05, 0x222222, sx, 0.15, -0.36, head);
    for (const sx of [-0.25, 0.25]) G.cone(0.12, 0.25, 0xff8fb0, sx, 0.3, 0, head, 4);
    const tail = new THREE.Group(); tail.position.set(0, 0.85, 0.66); g.add(tail);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.03, 4, 8), G.mat(0xff8fb0)); curl.position.set(0.07, 0, 0.02); tail.add(curl);
    const legs = [];
    for (const [x, z] of [[-0.25, -0.4], [0.25, -0.4], [-0.25, 0.4], [0.25, 0.4]]) {
      const l = new THREE.Group(); l.position.set(x, 0.4, z); g.add(l);
      G.box(0.15, 0.4, 0.15, 0xffa8c0, 0, -0.4, 0, l); legs.push(l);
    }
    return { g, head, legs, tail, kind: 'pig', r: 0.8, sound: 'oink', speed: 0.9 };
  }
  function goat() {
    const g = new THREE.Group(); G.scene.add(g);
    const fur = 0xe3cfa4, dark = 0x8a6a45;
    G.box(0.75, 0.7, 1.35, fur, 0, 0.75, 0, g);
    const head = new THREE.Group(); head.position.set(0, 1.4, -0.7); g.add(head);
    G.box(0.42, 0.45, 0.55, fur, 0, -0.1, -0.15, head);
    G.box(0.32, 0.25, 0.2, dark, 0, -0.1, -0.48, head);                       // snout
    for (const sx of [-0.13, 0.13]) G.ball(0.05, 0x222222, sx, 0.2, -0.43, head);
    for (const sx of [-0.12, 0.12]) G.cone(0.06, 0.4, 0x6b5a48, sx, 0.3, 0.05, head, 6).rotation.x = 0.6; // horns sweep back
    for (const sx of [-1, 1]) G.box(0.3, 0.08, 0.14, fur, sx * 0.3, 0.12, -0.1, head).rotation.z = sx * -0.5; // floppy ears
    G.cone(0.08, 0.25, dark, 0, -0.32, -0.38, head, 5).rotation.x = Math.PI; // chin beard
    const tail = new THREE.Group(); tail.position.set(0, 1.35, 0.67); g.add(tail);
    G.box(0.1, 0.25, 0.1, fur, 0, 0, 0, tail).rotation.x = -0.4;
    const legs = [];
    for (const [x, z] of [[-0.25, -0.5], [0.25, -0.5], [-0.25, 0.5], [0.25, 0.5]]) {
      const l = new THREE.Group(); l.position.set(x, 0.75, z); g.add(l);
      G.box(0.13, 0.75, 0.13, fur, 0, -0.75, 0, l); G.box(0.14, 0.12, 0.14, dark, 0, -0.75, 0, l); legs.push(l);
    }
    return { g, head, legs, tail, kind: 'goat', r: 0.8, sound: 'baa', speed: 0.85 };
  }
  function chicken() {
    const g = new THREE.Group(); G.scene.add(g);
    G.ball(0.3, 0xffffff, 0, 0.45, 0, g).scale.set(0.3, 0.3, 0.38);
    const head = new THREE.Group(); head.position.set(0, 0.75, -0.25); g.add(head);
    G.ball(0.17, 0xffffff, 0, 0, 0, head);
    G.box(0.05, 0.12, 0.15, 0xff4f8b, 0, 0.12, 0, head);
    G.cone(0.06, 0.14, 0xff9ec4, 0, -0.05, -0.18, head, 6).rotation.x = -Math.PI / 2;
    // wings hang folded at the sides; the pivot's z rotation flaps them
    const wings = [-1, 1].map((sx) => {
      const w = new THREE.Group(); w.position.set(sx * 0.26, 0.55, 0.02); g.add(w);
      G.box(0.32, 0.05, 0.28, 0xffffff, sx * 0.16, -0.025, 0, w); return w;
    });
    const legs = [];
    for (const x of [-0.1, 0.1]) {
      const l = new THREE.Group(); l.position.set(x, 0.25, 0); g.add(l);
      G.box(0.04, 0.25, 0.04, 0xff9ec4, 0, -0.25, 0, l); legs.push(l);
    }
    return { g, head, legs, wings, kind: 'chicken', r: 0.45, sound: 'cluck', speed: 1.3 };
  }

  function field(x1, z1, x2, z2) {
    // fence with wide openings in the middle of every side
    const post = (x, z) => { G.cyl(0.1, 0.12, 1.1, 0xb5713f, x, 0, z, null, 6); };
    const fence = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 3);
      for (let i = 0; i <= n; i++) post(ax + (bx - ax) * (i / n), az + (bz - az) * (i / n));
      for (const y of [0.45, 0.85]) {
        const r = G.box(len, 0.1, 0.08, 0xd9a066, (ax + bx) / 2, y, (az + bz) / 2);
        r.rotation.y = -Math.atan2(bz - az, bx - ax);
      }
      const alongX = Math.abs(bx - ax) > Math.abs(bz - az);
      G.addBox((ax + bx) / 2, (az + bz) / 2, alongX ? len / 2 : 0.15, alongX ? 0.15 : len / 2, 0);
    };
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, gap = 4;
    fence(x1, z1, mx - gap, z1); fence(mx + gap, z1, x2, z1);
    fence(x1, z2, mx - gap, z2); fence(mx + gap, z2, x2, z2);
    fence(x1, z1, x1, mz - gap); fence(x1, mz + gap, x1, z2);
    fence(x2, z1, x2, mz - gap); fence(x2, mz + gap, x2, z2);
    // water trough
    G.box(3, 0.7, 1, 0x8a5a3b, mx + 8, 0, z2 - 4); G.box(2.7, 0.1, 0.7, 0x7fd3ee, mx + 8, 0.62, z2 - 4);
    G.addBox(mx + 8, z2 - 4, 1.5, 0.5, 0);

    const makers = [cow, cow, cow, sheep, sheep, sheep, sheep, pig, pig, chicken, chicken, chicken, chicken, chicken];
    const bx1 = x1 + 3, bx2 = x2 - 3, bz1 = z1 + 3, bz2 = z2 - 3;
    const herd = (F.herd = []); // F.herd is handy for testing in the console
    const spawn = (mk, rand) => {
      const rr = (lo, hi) => lo + rand() * (hi - lo);
      const a = mk();
      a.x = rr(bx1, bx2); a.z = rr(bz1, bz2); a.yaw = rand() * G.TAU;
      a.tx = a.x; a.tz = a.z; a.wait = rr(0, 4); a.ph = rand() * 10;
      a.g.rotation.order = 'YXZ'; // yaw last, so roll/rock stay along the animal's own body
      Object.assign(a, { mode: 'calm', gagT: 0, fleeT: 0, jump: 0, steer: 0, rebump: 0, pending: 0, shake: 0, big: rr(0.6, 1.4), bigH: 0, hopPh: 0, lands: G.player.lands });
      a.col = { x: a.x, z: a.z, r: a.r * 0.8, active: true, top: 2 };
      G.dynColliders.push(a.col);
      herd.push(a);
      G.onUpdate((dt, t) => tick(a, dt, t), a.x, a.z, 120);
    };
    makers.forEach((mk) => spawn(mk, G.rand));
    // goats were added later: they get their own private dice so the rest of the
    // island (built after the farm from the shared G.rand sequence) doesn't move
    let gs = 4242;
    const goatRand = () => {
      gs |= 0; gs = (gs + 0x6D2B79F5) | 0;
      let t = Math.imul(gs ^ (gs >>> 15), 1 | gs);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < 3; i++) spawn(goat, goatRand);

    // ---------- silly panics: bump an animal and it does its gag, then runs away while Donny chases ----------
    const GAG = { chicken: 0.6, pig: 1.5, sheep: 0.5, cow: 0.8, goat: 0.9 };        // how long the bump gag lasts
    const RUN = { chicken: 3.5, pig: 2.5, sheep: 3, cow: 2.5, goat: 3 };            // run at least this long after it
    const SPEED = { chicken: 4.5, pig: 4, sheep: 3.5, cow: 3, goat: 4 };            // all slower than Donny
    const JITTER = { chicken: 1.0, pig: 0.5, sheep: 0.4, cow: 0.3, goat: 0.7 };     // zig-zag
    const JUMP = { chicken: 1.1, pig: 0.5, sheep: 1.3, cow: 1.2, goat: 0.8 };
    const SOUND = { chicken: 'squawk', pig: 'squeal', sheep: 'baaBoing', cow: 'bigMoo', goat: 'goatMeh' };
    const FEATHER = [0xffffff, 0xfff2a8], MUD = [0x8a5a3b, 0x6b4423], WOOL = [0xf4f4f4, 0xffffff], HAY = [0xe8d9b5, 0xffffff, 0xe6c35c];

    function startle(a) {
      a.mode = 'gag'; a.gagT = GAG[a.kind]; a.fleeT = RUN[a.kind]; a.jump = 1; a.steer = 0; a.rebump = 1;
      G.audio.play(SOUND[a.kind]);
      if (a.kind === 'chicken') {
        G.fx.burst(a.x, 0.6, a.z, FEATHER, 8, 2.5, { g: 3, life: 1.2 });
        // the whole flock goes silly
        for (const o of herd) if (o !== a && o.kind === 'chicken' && o.mode === 'calm' && !o.pending && Math.hypot(o.x - a.x, o.z - a.z) < 5) o.pending = G.rr(0.1, 0.3);
      } else if (a.kind === 'pig') G.fx.burst(a.x, 0.3, a.z, MUD, 6, 2.5);
      else if (a.kind === 'sheep') G.fx.burst(a.x, 1, a.z, WOOL, 6, 2);
      else if (a.kind === 'goat') G.fx.burst(a.x, 0.8, a.z, HAY, 7, 2.5);
    }

    // pick a spot away from Donny; if the fence is in the way, run along it instead
    function pickFlee(a, pl) {
      let ax = a.x - pl.x, az = a.z - pl.z; const d = Math.hypot(ax, az) || 1; ax /= d; az /= d;
      const ang = Math.atan2(az, ax) + G.rr(-JITTER[a.kind], JITTER[a.kind]);
      const aim = (dx, dz) => ({ x: G.clamp(a.x + dx * 6, bx1, bx2), z: G.clamp(a.z + dz * 6, bz1, bz2) });
      let p = aim(Math.cos(ang), Math.sin(ang));
      if (Math.hypot(p.x - a.x, p.z - a.z) < 2) {
        // cornered: slip sideways along the fence, whichever way goes further
        const p1 = aim(-az, ax), p2 = aim(az, -ax);
        const s1 = Math.hypot(p1.x - a.x, p1.z - a.z) + Math.hypot(p1.x - pl.x, p1.z - pl.z) * 0.5;
        const s2 = Math.hypot(p2.x - a.x, p2.z - a.z) + Math.hypot(p2.x - pl.x, p2.z - pl.z) * 0.5;
        p = s1 > s2 ? p1 : p2;
      }
      a.tx = p.x; a.tz = p.z;
    }

    function tick(a, dt, t) {
      const P = G.player, pl = P.pos, walking = P.state === 'walk';
      const dpx = a.x - pl.x, dpz = a.z - pl.z, dp = Math.hypot(dpx, dpz);
      const bump = walking && dp < a.r + 0.9;
      const stomp = P.lands !== a.lands; a.lands = P.lands;

      if (a.pending > 0) { a.pending -= dt; if (a.pending <= 0) { a.pending = 0; if (a.mode === 'calm') startle(a); } }
      if (a.mode === 'calm' && (bump || (stomp && walking && dp < 3.5))) startle(a);
      else if (a.mode === 'flee' && bump && a.rebump <= 0) {
        // bumped again mid-chase: a little extra hop and squeak
        a.jump = 0.6; a.rebump = 1; a.fleeT = Math.max(a.fleeT, 2); G.audio.play(SOUND[a.kind]);
        if (a.kind === 'chicken') G.fx.burst(a.x, 0.6, a.z, FEATHER, 4, 2, { g: 3, life: 1 });
      }
      a.rebump = Math.max(0, a.rebump - dt);
      a.jump = Math.max(0, a.jump - dt * 2);
      a.shake = Math.max(0, a.shake - dt * 1.5);

      let moving = false, sp = a.speed, y = Math.sin(a.jump * Math.PI) * JUMP[a.kind] * (a.jump > 0 ? 1 : 0);
      let roll = 0, pitch = 0;
      if (a.mode === 'gag') {
        a.gagT -= dt;
        if (a.kind === 'pig') {
          // flop over on its back, legs wiggling, then pop back up
          const f = G.clamp(Math.min((GAG.pig - a.gagT) / 0.25, a.gagT / 0.3), 0, 1);
          roll = f * Math.PI; y += (1 - Math.cos(f * Math.PI)) * 0.6;
          if (a.gagT <= 0) G.fx.burst(a.x, 0.3, a.z, MUD, 6, 2.5);
        } else if (a.kind === 'goat') {
          // big twisting leap: a whole sideways spin in the air, then land in a puff of hay
          const f = G.clamp(1 - a.gagT / GAG.goat, 0, 1);
          roll = f * G.TAU; y += Math.sin(f * Math.PI) * 1.2;
          if (a.gagT <= 0) G.fx.burst(a.x, 0.3, a.z, HAY, 6, 2.5);
        }
        if (a.gagT <= 0) { a.mode = 'flee'; a.steer = 0; }
      }
      if (a.mode === 'flee') {
        if (walking && dp < 4.5) a.fleeT = Math.max(a.fleeT, 2);
        a.fleeT -= dt;
        if (a.fleeT <= 0) {
          a.mode = 'calm'; a.shake = 1; a.wait = G.rr(1, 3); a.tx = a.x; a.tz = a.z; a.hopPh = 0;
          if (dp < 25) G.audio.play('phew');
        } else {
          a.steer -= dt;
          if (a.steer <= 0 || Math.hypot(a.tx - a.x, a.tz - a.z) < 0.6) { pickFlee(a, pl); a.steer = a.kind === 'chicken' ? 0.3 : G.rr(0.4, 0.6); }
          sp = SPEED[a.kind];
          moving = true;
        }
      }
      if (a.mode !== 'gag') {
        if (a.mode === 'calm' && a.wait > 0) a.wait -= dt;
        else {
          const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
          if (d < 0.3) { if (a.mode === 'calm') { a.wait = G.rr(2, 6); a.tx = G.rr(bx1, bx2); a.tz = G.rr(bz1, bz2); } }
          else {
            const step = Math.min(d, sp * dt);
            a.x += (dx / d) * step; a.z += (dz / d) * step;
            a.yaw += G.angDiff(a.yaw, Math.atan2(-dx, -dz)) * G.damp(a.mode === 'flee' ? 10 : 4, dt);
            moving = true;
          }
        }
        a.x = G.clamp(a.x, bx1, bx2); a.z = G.clamp(a.z, bz1, bz2);
      }

      // ---- per-animal silliness ----
      const panic = a.mode !== 'calm';
      const legFreq = panic ? 18 : 8 * a.speed;
      let sw = moving ? Math.sin(t * legFreq + a.ph) * (panic ? 0.8 : 0.5) : 0;
      if (a.kind === 'chicken') {
        const flap = panic ? 0.6 + Math.sin(t * 40 + a.ph) * 0.9 : 0;
        a.wings[0].rotation.z = 1.3 - flap; a.wings[1].rotation.z = -1.3 + flap;
        if (a.mode === 'flee') {
          y += Math.abs(Math.sin(t * 12.6 + a.ph)) * 0.25;  // fast little hops
          a.big -= dt;
          if (a.big <= 0) { a.big = G.rr(0.8, 1.6); a.bigH = 1; G.fx.burst(a.x, 0.6, a.z, FEATHER, 3, 1.5, { g: 3, life: 1 }); }
        }
        a.bigH = Math.max(0, a.bigH - dt * 1.7);
        y += Math.sin(a.bigH * Math.PI) * 1.0;
        a.head.rotation.x = panic ? Math.sin(t * 20) * 0.35 : (moving ? 0 : Math.max(0, Math.sin(t * 0.7 + a.ph)) * 0.5);
      } else if (a.kind === 'pig') {
        if (a.mode === 'gag') sw = Math.sin(t * 30) * 0.9; // legs wiggle in the air
        if (a.mode === 'flee') { y += Math.abs(Math.sin(t * 14)) * 0.12; roll = Math.sin(t * 14) * 0.15; }
        a.tail.rotation.z += dt * (panic ? 15 : 0);
      } else if (a.kind === 'sheep') {
        if (a.mode === 'flee') {
          // pogo-stick pronking, legs held stiff
          const prev = Math.floor(a.hopPh);
          a.hopPh += dt * 2.2;
          y += Math.abs(Math.sin(a.hopPh * Math.PI)) * 1.0;
          if (Math.floor(a.hopPh) !== prev) { G.audio.play('spring'); G.fx.burst(a.x, 0.9, a.z, WOOL, 3, 1.5); }
          sw = 0;
        }
      } else if (a.kind === 'cow') {
        const pop = a.mode === 'gag' ? 1 : a.mode === 'flee' ? 0.4 : 0;
        for (const e of a.eyes) e.scale.setScalar(0.07 * (1 + pop));
        if (a.mode === 'flee') { y += Math.abs(Math.sin(t * 7)) * 0.25; pitch = Math.sin(t * 7) * 0.08; }
        a.tail.rotation.z += dt * (panic ? 20 : 0);
        if (!panic) a.tail.rotation.z = Math.sin(t * 1.5 + a.ph) * 0.2;
      } else if (a.kind === 'goat') {
        if (a.mode === 'gag') sw = 0.6; // legs splayed stiff mid-leap
        if (a.mode === 'flee') {
          // springy zig-zag side-hops with a silly head toss
          const s = Math.sin(t * 10 + a.ph);
          y += Math.abs(s) * 0.45; roll = s * 0.2;
        }
        a.tail.rotation.z = panic ? Math.sin(t * 30) * 0.7 : Math.sin(t * 2 + a.ph) * 0.3;
      }
      if (a.kind !== 'chicken') a.head.rotation.x = panic ? -0.3 : (moving ? 0 : Math.max(0, Math.sin(t * 0.7 + a.ph)) * 0.5);
      a.head.rotation.y = Math.sin(a.shake * 20) * 0.4 * a.shake; // "phew" head shake
      if (a.kind === 'goat') a.head.rotation.z = a.mode === 'flee' ? Math.sin(t * 16 + a.ph) * 0.4 : 0;
      a.legs.forEach((l, k) => (l.rotation.x = k % 2 ? sw : -sw));
      a.g.position.set(a.x, y, a.z);
      a.g.rotation.set(pitch, a.yaw, roll);
      a.col.x = a.x; a.col.z = a.z;
      a.col.r = a.r * (a.mode === 'flee' ? 0.6 : 0.8);
    }
  }
})(window.G);
