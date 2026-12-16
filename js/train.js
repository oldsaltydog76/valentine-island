// Donny's Life - a little train round the island with a station at every area.
// Stand on a platform and the train hurries over; press Enter to ride to the next stop.
(function (G) {
  'use strict';
  const T = (G.train = {});
  const R = G.TRACK_R, CIRC = G.TAU * R;
  const STATIONS = [0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a, i) => ({ a, s: a * R, i, icon: ['forest', 'park', 'beach', 'farm'][i] }));
  const PLAT_R = R - 9.5;
  const tmpV = new THREE.Vector3();
  const mod = (a, n) => ((a % n) + n) % n;
  const yawAt = (a) => Math.atan2(-Math.cos(a), -Math.sin(a));

  let cars = [], s = R * Math.PI * 1.5 + 40, speed = 0, state = 'run', timer = 0, atStation = 3, riding = false, rideFrom = -1, tootCd = 0, chugT = 0, stopTime = 0;

  T.build = function () {
    // ballast, rails and sleepers
    const bal = new THREE.Mesh(new THREE.RingGeometry(R - 2, R + 2, 240), G.mat(0xb3a58f));
    bal.rotation.x = -Math.PI / 2; bal.position.y = 0.03; bal.receiveShadow = true; G.scene.add(bal);
    for (const rr of [R - 0.75, R + 0.75]) {
      const rail = new THREE.Mesh(new THREE.RingGeometry(rr - 0.08, rr + 0.08, 360), G.mat(0x666a75));
      rail.rotation.x = -Math.PI / 2; rail.position.y = 0.14; G.scene.add(rail);
    }
    const n = Math.floor(CIRC / 2.2);
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.12, 0.5), G.mat(0x7a4e32), n);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * G.TAU, p = G.polar(R, a);
      d.position.set(p.x, 0.07, p.z); d.rotation.set(0, -a + Math.PI / 2, 0); d.updateMatrix();
      sl.setMatrixAt(i, d.matrix);
    }
    sl.receiveShadow = true; G.scene.add(sl);

    for (const st of STATIONS) station(st);

    // engine + 2 open coaches
    cars.push(engine());
    cars.push(coach(0xc77dff));
    cars.push(coach(0x3f9e45));
    cars.forEach((c, i) => {
      c.off = i * 6.2;
      c.cols = [0, 1].map(() => { const col = { x: 0, z: 0, r: 1.35, active: true, top: 3 }; G.dynColliders.push(col); return col; });
    });
    placeCars(0);
    // Enter on the platform when the train is waiting there
    T.use = { x: 0, z: 0, r: 12, y: 4.2, enabled: () => state === 'stop' && !riding && onPlatform() === atStation, use: board };
    G.interactables.push(T.use);
  };

  function station(st) {
    const p = G.polar(PLAT_R, st.a), rot = -st.a;
    const g = G.group(p.x, p.z, rot);
    G.box(13, 0.4, 5, 0xd9d2c3, 0, 0, 0, g);
    G.box(13, 0.06, 0.5, 0xffc2dc, 0, 0.4, -2.2, g, false);
    G.addSurface({ kind: 'box', x: p.x, z: p.z, hw: 6.5, hd: 2.5, rot, h: 0.4 });
    // roof on posts at the back corners (towards the ring path)
    for (const sx of [-5.8, 5.8]) {
      G.cyl(0.15, 0.15, 3.6, 0x2f5f8a, sx, 0.4, 2.1, g, 6); // reaches up to the sloped roof
      const w = new THREE.Vector3(sx, 0, 2.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      G.addCircle(p.x + w.x, p.z + w.z, 0.25);
    }
    const roof = G.box(13.4, 0.3, 4, 0xe0457b, 0, 3.8, 0.8, g);
    roof.rotation.x = -0.12;
    // icon board hanging from the roof
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshLambertMaterial({ map: G.getIcon(st.icon), side: THREE.DoubleSide }));
    board.position.set(0, 2.9, 1.4); g.add(board);
    // short path from the ring path to the platform
    if (st.icon !== 'beach') { // the beach spoke already runs past the platform
      const a = G.polar(G.RING_R + 2.5, st.a), b = G.polar(PLAT_R - 2, st.a);
      G.addPath(a.x, a.z, b.x, b.z, 4.5, 0xc49a6c);
    }
    st.g = g;
    G.addKeepOut(p.x, p.z, 9);
    G.addOccluder(p.x + Math.sin(st.a) * 0.8, p.z - Math.cos(st.a) * 0.8, 5, G.makeFadeable(g));
  }

  function wheels(g, z, color) {
    const ws = [];
    for (const sx of [-1.15, 1.15]) for (const sz of [-1.6, 1.6]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 14), G.mat(color || 0x333333));
      w.rotation.z = Math.PI / 2; w.position.set(sx, 0.55, z + sz); g.add(w); ws.push(w);
    }
    return ws;
  }
  function engine() {
    const g = new THREE.Group(); G.scene.add(g);
    G.box(2.4, 0.4, 5.6, 0x333333, 0, 0.5, 0, g);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 3.4, 16), G.mat(0xe0457b));
    boiler.rotation.x = Math.PI / 2; boiler.position.set(0, 1.9, -0.9); boiler.castShadow = true; g.add(boiler);
    G.cyl(1.07, 1.07, 0.25, 0xffc2dc, 0, 1.9, -2.6, g, 16).rotation.x = Math.PI / 2;
    g.children[g.children.length - 1].position.set(0, 1.9, -2.6);
    G.cyl(0.3, 0.45, 1.3, 0x333333, 0, 2.8, -1.9, g, 10);
    G.cyl(0.6, 0.35, 0.4, 0x333333, 0, 4.1, -1.9, g, 10);
    G.box(2.4, 2.6, 2.0, 0xc77dff, 0, 0.9, 1.6, g);
    G.box(2.7, 0.3, 2.4, 0xffc2dc, 0, 3.5, 1.6, g);
    for (const sx of [-1.21, 1.21]) G.box(0.05, 0.9, 1.0, 0x9bdcff, sx, 2.2, 1.6, g);
    G.ball(0.3, G.mat(0xfff2a8, { emissive: 0xffe27a, emissiveIntensity: 0.6 }), 0, 1.9, -2.8, g);
    return { g, wheels: wheels(g, 0), smoke: true };
  }
  function coach(color) {
    const g = new THREE.Group(); G.scene.add(g);
    G.box(2.4, 0.4, 5.2, 0x333333, 0, 0.5, 0, g);
    G.box(2.4, 1.0, 5.0, color, 0, 0.9, 0, g);
    G.box(2.5, 0.15, 5.1, 0xffffff, 0, 1.9, 0, g);
    for (const sz of [-1.2, 1.2]) G.box(2.0, 0.5, 0.4, 0xb5713f, 0, 1.9, sz + 0.3, g);
    // open-top so Donny can always be seen
    for (const sx of [-1.1, 1.1]) for (const sz of [-2.3, 2.3]) G.ball(0.18, 0xffc2dc, sx, 2.05, sz, g);
    const seat = new THREE.Object3D(); seat.position.set(0, 2.4, -1.0); g.add(seat);
    return { g, wheels: wheels(g, 0), seat };
  }

  function placeCars(dt) {
    for (const c of cars) {
      const cs = s - c.off, a = cs / R, p = G.polar(R, a);
      c.g.position.set(p.x, 0.1, p.z);
      c.g.rotation.y = yawAt(a);
      for (const w of c.wheels) w.rotation.x -= (speed * dt) / 0.5;
      // two collision circles per car
      for (let k = 0; k < 2; k++) {
        const q = G.polar(R, (cs + (k ? -1.6 : 1.6)) / R);
        c.cols[k].x = q.x; c.cols[k].z = q.z;
      }
    }
  }

  function onPlatform() {
    const P = G.player;
    if (P.state !== 'walk' || P.pos.y > 1.5) return -1;
    const x = P.pos.x, z = P.pos.z;
    for (const st of STATIONS) {
      const p = G.polar(PLAT_R, st.a);
      const dx = x - p.x, dz = z - p.z, c = Math.cos(-st.a), sn = Math.sin(-st.a);
      const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
      if (Math.abs(lx) < 7.5 && Math.abs(lz) < 4) return st.i;
    }
    return -1;
  }

  function board() {
    riding = true; rideFrom = atStation; timer = Math.min(timer, 1.8);
    G.audio.play('toot');
    const P = G.player, coachC = cars[1];
    const ride = {
      camDist: 10, camHeight: 4.5,
      update() {
        P.pose = 'sit';
        coachC.seat.getWorldPosition(tmpV);
        P.pos.set(tmpV.x, tmpV.y - 0.55, tmpV.z);
        P.yaw = coachC.g.rotation.y;
        ride.camYaw = P.yaw;
        return riding;
      },
      cancel() { riding = false; },
    };
    P.startRide(ride);
    T.ride = ride;
  }
  function alight(st) {
    riding = false;
    const p = G.polar(PLAT_R - 0.5, st.a);
    T.ride.exit = { x: p.x, z: p.z, yaw: Math.PI - st.a };
    G.audio.play('cheer');
  }

  T.update = function (dt) {
    tootCd -= dt;
    // who is near the track? (Donny on foot or in a car)
    const P = G.player;
    let px = P.pos.x, pz = P.pos.z;
    if (P.state === 'drive' && P.vehicle) { px = P.vehicle.x; pz = P.vehicle.z; }
    const pr = Math.hypot(px, pz);
    let blocked = false;
    if (!riding && Math.abs(pr - R) < 3.6) {
      const pa = mod(Math.atan2(px, -pz), G.TAU) * R;
      const ahead = mod(pa - s, CIRC);
      if (ahead < 16 || ahead > CIRC - 3) blocked = true;
    }
    const waiting = onPlatform();
    if (state === 'stop') {
      timer -= dt; stopTime += dt;
      speed = 0;
      if (riding && atStation !== rideFrom) { alight(STATIONS[atStation]); timer = 3; }
      if (!riding && waiting === atStation && stopTime < 30) timer = Math.max(timer, 2);
      if (timer <= 0 && !blocked) { state = 'run'; G.audio.play('toot'); }
    } else {
      // when Donny waits on a platform, hurry straight there without stopping on the way
      const summoned = !riding && waiting >= 0 && waiting !== atStation;
      let nextI = (atStation + 1) % 4;
      if (summoned) nextI = waiting;
      const next = STATIONS[nextI];
      let dist = mod(next.s - s, CIRC);
      if (dist > CIRC - 1) dist = 0;
      const cruise = riding ? 16 : summoned ? 42 : 11;
      let target = Math.min(cruise, Math.sqrt(2 * 3.5 * dist) + 0.6);
      if (blocked) {
        target = 0;
        if (tootCd <= 0) { G.audio.play('toot'); tootCd = 3; }
      }
      speed += (target - speed) * G.damp(blocked ? 4 : 1.5, dt);
      const step = Math.min(speed * dt, dist);
      s = mod(s + step, CIRC);
      if (dist - step < 0.05 && !blocked) {
        s = next.s; state = 'stop'; atStation = next.i; timer = summoned || riding ? 5 : 4; stopTime = 0; speed = 0;
        if (Math.hypot(px, pz) < 400) G.audio.play('toot');
      }
    }
    // the Enter bubble sits over the waiting coach
    cars[1].g.getWorldPosition(tmpV);
    T.use.x = tmpV.x; T.use.z = tmpV.z;
    // puffs of smoke and chugging near Donny
    chugT -= dt * Math.max(0.3, speed / 6);
    if (chugT <= 0) {
      chugT = 0.5;
      const e = cars[0].g.position;
      if (speed > 0.5) {
        G.fx.burst(e.x, 4.6, e.z, [0xffffff, 0xdddddd], 2, 1.2, { up: 2, g: -1, life: 1.5, size: 2.2 });
        if (Math.hypot(e.x - px, e.z - pz) < 60) G.audio.play('chug');
      }
    }
    placeCars(dt);
  };
  // the train is "on a platform" check for the interactable above uses the station the player stands on
  T.stations = STATIONS;
})(window.G);
