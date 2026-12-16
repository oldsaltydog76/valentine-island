// Donny's Life - the village in the middle: houses, Donny's house, shop, bakery,
// fire station, fountain, bell, friendly villagers and the floating home balloon.
(function (G) {
  'use strict';
  const V = (G.village = {});

  // triangular prism roof
  function roofGeo(w, h, d) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    return g;
  }
  // generic house. Door faces local +z. Returns the group.
  G.house = function (x, z, rot, o) {
    o = Object.assign({ w: 8, d: 7, h: 4.5, wall: 0xfff1d6, roof: 0xf0568f, door: 0x8a5a3b, roofH: 2.6, windows: true }, o || {});
    const g = G.group(x, z, rot);
    G.box(o.w, o.h, o.d, o.wall, 0, 0, 0, g);
    // Roof overhangs the walls by 0.4 all round. Normally the ridge runs side to side (gable ends
    // left and right); gableFront turns it so the pointed end faces the door (barns).
    // roofGeo's triangle spans x and extrudes along z, so the rotated roof swaps w and d.
    const roof = o.gableFront
      ? new THREE.Mesh(roofGeo(o.w + 0.8, o.roofH, o.d + 0.8), G.mat(o.roof, { flatShading: true }))
      : new THREE.Mesh(roofGeo(o.d + 0.8, o.roofH, o.w + 0.8), G.mat(o.roof, { flatShading: true }));
    roof.position.y = o.h; roof.castShadow = true; g.add(roof);
    if (!o.gableFront) roof.rotation.y = Math.PI / 2;
    G.box(1.4, 2.4, 0.2, o.door, 0, 0, o.d / 2 + 0.05, g);
    G.ball(0.1, 0xffc2dc, 0.45, 1.2, o.d / 2 + 0.2, g);
    if (o.windows) {
      for (const sx of [-1, 1]) {
        G.box(1.3, 1.2, 0.15, 0x9bdcff, sx * o.w * 0.3, 1.6, o.d / 2 + 0.05, g);
        G.box(1.5, 0.15, 0.25, 0xffffff, sx * o.w * 0.3, 1.5, o.d / 2 + 0.1, g);
        G.box(0.15, 1.2, 0.15, o.wall, sx * o.w * 0.3, 1.6, o.d / 2 + 0.12, g);
        G.box(0.15, 1.2, 1.3, 0x9bdcff, sx * (o.w / 2 + 0.03), 1.6, 0, g);
      }
    }
    if (o.chimney !== false) G.box(0.8, 2, 0.8, 0xa8417a, o.w * 0.25, o.h + 0.8, -o.d * 0.15, g);
    G.addBox(x, z, o.w / 2 + 0.1, o.d / 2 + 0.1, rot);
    G.addOccluder(x, z, Math.max(o.w, o.d) * 0.6, G.makeFadeable(g));
    G.addCull(g, x, z, 240);
    G.addKeepOut(x, z, Math.max(o.w, o.d) * 0.8 + 2);
    return g;
  };

  V.build = function () {
    // --- village houses around the plaza ---
    const colors = [
      { wall: 0xfff1d6, roof: 0xff6f9c }, { wall: 0xffe4f2, roof: 0xc77dff }, { wall: 0xffe0f0, roof: 0xe0508a },
      { wall: 0xe5ffd6, roof: 0xb56adb }, { wall: 0xfff6f0, roof: 0xf06292 }, { wall: 0xf0e0ff, roof: 0x9d5fd8 },
    ];
    const spots = [65, 115, 145, 215, 245, 295];
    spots.forEach((deg, i) => {
      const a = (deg * Math.PI) / 180, p = G.polar(46, a);
      if (deg === 65) fireStation(p.x, p.z, -a);
      else G.house(p.x, p.z, -a, Object.assign({ w: G.rr(7, 9), d: G.rr(6, 7.5), h: G.rr(4, 5.5) }, colors[i % colors.length]));
    });
    shop(G.polar(46, (35 * Math.PI) / 180), (-35 * Math.PI) / 180);
    bakery(G.polar(46, (325 * Math.PI) / 180), (-325 * Math.PI) / 180);
    // an outer ring of houses to make it feel like a village
    [20, 50, 80, 100, 130, 160, 200, 230, 260, 280, 310, 340].forEach((deg, i) => {
      const a = (deg * Math.PI) / 180, p = G.polar(68 + (i % 2) * 6, a);
      if (G.distToPath(p.x, p.z) < 9) return;
      G.house(p.x, p.z, -a, Object.assign({ w: G.rr(6.5, 8.5), d: G.rr(6, 7), h: G.rr(3.8, 5) }, colors[(i + 3) % colors.length]));
    });

    donnysHouse();
    fountain();
    bell();
    villagers();
    // benches and lamps round the plaza
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * G.TAU + G.TAU / 16, p = G.polar(19, a);
      if (i % 2) { const g = G.group(p.x, p.z, -a + Math.PI); G.box(2.2, 0.15, 0.7, 0xb5713f, 0, 0.5, 0, g); G.box(2.2, 0.6, 0.12, 0xb5713f, 0, 0.75, -0.32, g); G.box(0.12, 0.5, 0.6, 0x555555, -0.9, 0, 0, g); G.box(0.12, 0.5, 0.6, 0x555555, 0.9, 0, 0, g); G.addBox(p.x, p.z, 1.15, 0.4, -a + Math.PI); }
      else { G.cyl(0.12, 0.15, 3.2, 0x44506a, p.x, 0, p.z, null, 8); G.ball(0.35, G.mat(0xfff2a8, { emissive: 0xffe27a, emissiveIntensity: 0.6 }), p.x, 3.4, p.z); G.addCircle(p.x, p.z, 0.25); }
    }
    G.makeBall(6, -9, 0.5, 0xff5c8a);
    G.makeBall(-8, 6, 0.5, 0xc77dff);
    G.addKeepOut(0, 0, 30);
  };

  function fireStation(x, z, rot) {
    const g = G.house(x, z, rot, { w: 11, d: 8, h: 5.5, wall: 0xe0457b, roof: 0x8a2a5c, windows: false, chimney: false });
    G.box(4.6, 3.6, 0.2, 0xf2f2f2, -2.4, 0, 4.06, g);
    for (let i = 0; i < 4; i++) G.box(4.6, 0.1, 0.25, 0xcccccc, -2.4, 0.8 + i * 0.8, 4.1, g);
    G.box(1.4, 1.2, 0.15, 0x9bdcff, 3.2, 2, 4.06, g);
    G.ball(0.55, 0xffc2dc, 0, 5.5 + 2.6 + 0.3, 0, g); // siren light sitting on the ridge
  }
  function shop(p, rot) {
    const g = G.house(p.x, p.z, rot, { w: 9, d: 7, h: 4.5, wall: 0xd7f0ff, roof: 0x9d6ad8 });
    // striped awning
    for (let i = 0; i < 6; i++) G.box(1.5, 0.15, 1.6, i % 2 ? 0xffffff : 0xc77dff, -3.75 + i * 1.5, 3.1, 4.3, g);
    // crates of fruit outside
    for (const sx of [-2.6, 2.6]) {
      G.box(1.4, 0.8, 1, 0xb5713f, sx, 0, 4.9, g);
      for (let k = 0; k < 4; k++) G.ball(0.22, sx < 0 ? 0xff5c8a : 0xff9ec4, sx - 0.45 + (k % 2) * 0.9, 0.95, 4.65 + Math.floor(k / 2) * 0.5, g);
    }
  }
  function bakery(p, rot) {
    const g = G.house(p.x, p.z, rot, { w: 9, d: 7, h: 4.5, wall: 0xffe0f0, roof: 0xff8fb8 });
    // giant heart-shaped cake on the roof: a pink sponge with a cream icing edge, turning slowly
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.62);
    shape.bezierCurveTo(-0.15, -0.42, -0.72, -0.04, -0.72, 0.34);
    shape.bezierCurveTo(-0.72, 0.84, -0.08, 0.88, 0, 0.42);
    shape.bezierCurveTo(0.08, 0.88, 0.72, 0.84, 0.72, 0.34);
    shape.bezierCurveTo(0.72, -0.04, 0.15, -0.42, 0, -0.62);
    const cakeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 3 });
    cakeGeo.center();
    const cake = new THREE.Mesh(cakeGeo, G.mat(0xff7eb6));
    cake.scale.setScalar(2.6); cake.position.set(0, 8.4, 0); g.add(cake);
    const icing = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.16, 8, 32), G.mat(0xfff4f8));
    icing.position.set(0, 8.4, 0); icing.rotation.x = Math.PI / 2; g.add(icing);
    G.onUpdate((dt, t) => { cake.rotation.y = icing.rotation.y = t * 0.6; }, p.x, p.z, 200);
  }

  function donnysHouse() {
    const x = -14, z = 50, rot = Math.PI / 2;
    G.house(x, z, rot, { w: 9, d: 8, h: 5, wall: 0xffd89a, roof: 0xc77dff, door: 0xff5c8a });
    // garden flowers and a mailbox
    for (let i = 0; i < 6; i++) G.world.boingFlower(-7.5, 44 + i * 2.2, [0xff5c8a, 0xffc2dc, 0xb57bff][i % 3]);
    const mb = G.group(-6.5, 57, 0);
    G.cyl(0.08, 0.08, 1.1, 0x8a5a3b, 0, 0, 0, mb, 6); G.box(0.6, 0.45, 0.8, 0xc77dff, 0, 1.1, 0, mb);
    G.addCircle(-6.5, 57, 0.4);
    // the big floating home balloon, visible from everywhere
    const bmat = new THREE.MeshLambertMaterial({ color: 0xff4f8b, fog: false, emissive: 0x551a33 });
    const balloon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 16), bmat);
    balloon.scale.set(1, 1.2, 1);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.9, 10), bmat);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 16, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
    const bg = G.group(x, z, 0);
    balloon.position.y = 30; knot.position.y = 26; knot.rotation.x = Math.PI; string.position.y = 18;
    bg.add(balloon); bg.add(knot); bg.add(string);
    const heart = G.iconTexture((ctx, s) => G.drawHeart(ctx, s / 2, s / 2, s * 0.6, '#ffffff'), 64);
    const hs = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: heart, transparent: true, fog: false }));
    hs.position.set(0, 30, 3.25); bg.add(hs);
    G.onUpdate((dt, t) => {
      bg.position.y = Math.sin(t * 0.8) * 0.6; bg.rotation.y = Math.sin(t * 0.3) * 0.4;
      // always show the heart side to the camera
      const c = G.camera.position; hs.parent.updateMatrixWorld();
      hs.lookAt(c.x, 30, c.z); hs.position.set(0, 30, 0); hs.translateZ(3.3);
    });
    V.balloon = bg;
  }

  function fountain() {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.35, 8, 40), G.mat(0xcfc6b8));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.4; rim.castShadow = rim.receiveShadow = true; G.scene.add(rim);
    const water = G.disc(0, 0, 4.5, G.mat(0x7fd3ee), 0.32, 32);
    G.cyl(0.8, 1.0, 2.2, 0xcfc6b8, 0, 0, 0);
    G.cyl(1.8, 0.6, 0.5, 0xcfc6b8, 0, 2.2, 0);
    G.ball(0.5, 0x9bdcff, 0, 2.9, 0);
    G.addCircle(0, 0, 1.1);
    G.addSurface({ kind: 'circle', x: 0, z: 0, r: 4.7, h: 0.3 });
    G.waterZones.push({ x: 0, z: 0, r: 4.5 });
    let sprayT = 0;
    G.onUpdate((dt, t) => {
      sprayT -= dt;
      if (sprayT <= 0) { sprayT = 0.12; G.fx.burst(0, 3.2, 0, [0xbfeaff, 0xffffff, 0x7fd3ee], 2, 2.2, { up: 1.2, spread: 0.6, life: 1.2 }); }
      water.material.color.setHSL(0.54, 0.75, 0.72 + Math.sin(t * 3) * 0.03);
    }, 0, 0, 60);
    G.addTouch({ x: 0, z: 0, r: 4.3, cooldown: 1.2, onTouch() {
      G.audio.play('splash');
      G.fx.burst(G.player.pos.x, 0.6, G.player.pos.z, [0xbfeaff, 0xffffff], 18, 4, { glow: true });
    } });
  }

  function bell() {
    const x = 13, z = -13;
    const g = G.group(x, z, Math.PI / 4);
    for (const sx of [-1.6, 1.6]) G.box(0.35, 4.2, 0.35, 0x8a5a3b, sx, 0, 0, g);
    G.box(3.7, 0.4, 0.5, 0x8a5a3b, 0, 4.2, 0, g);
    const pivot = new THREE.Group(); pivot.position.y = 4.1; g.add(pivot);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.95, 1.3, 16, 1, true), G.mat(0xffb3d1, { side: THREE.DoubleSide, emissive: 0x332200 }));
    b.position.y = -0.75; b.castShadow = true; pivot.add(b);
    G.ball(0.4, 0xffb3d1, 0, -0.15, 0, pivot);
    G.ball(0.2, 0x8a5a3b, 0, -1.35, 0, pivot);
    G.addCircle(x + Math.cos(Math.PI / 4) * 1.6, z - Math.sin(Math.PI / 4) * 1.6, 0.35);
    G.addCircle(x - Math.cos(Math.PI / 4) * 1.6, z + Math.sin(Math.PI / 4) * 1.6, 0.35);
    let swing = 0;
    G.interactables.push({ x, z, r: 3.2, y: 5.2, use() {
      swing = 1; G.audio.play('bell');
      for (let i = 0; i < 3; i++) setTimeout(() => G.fx.burst(x, 4, z, [0xffc2dc, 0xffffff, 0xff7eb6], 10, 4, { glow: true }), i * 250);
    } });
    G.onUpdate((dt, t) => {
      swing = Math.max(0, swing - dt * 0.35);
      pivot.rotation.x = Math.sin(t * 7) * 0.6 * swing;
    }, x, z, 80);
  }

  // ---------- villagers ----------
  G.makePerson = function (shirtC, hairC, skinC) {
    const g = new THREE.Group(); G.scene.add(g);
    const body = new THREE.Group(); g.add(body);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 0.4, 5, 10), G.mat(shirtC));
    torso.position.y = 0.95; torso.castShadow = true; body.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), G.mat(skinC));
    head.position.y = 1.7; head.castShadow = true; body.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 8, 0, G.TAU, 0, Math.PI / 2.2), G.mat(hairC));
    hair.position.y = 1.74; body.add(hair);
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), G.mat(0x222222));
      e.position.set(sx * 0.13, 1.74, -0.34); body.add(e);
    }
    const arms = [];
    for (const sx of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(sx * 0.48, 1.25, 0); body.add(p);
      const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.4, 4, 6), G.mat(shirtC));
      a.position.y = -0.35; p.add(a); arms.push(p);
    }
    const legs = [];
    for (const sx of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(sx * 0.18, 0.55, 0); body.add(p);
      const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.3, 4, 6), G.mat(0x3a3a5a));
      l.position.y = -0.3; p.add(l); legs.push(p);
    }
    return { g, body, arms, legs };
  };
  const heartTex = () => G.iconTexture((ctx, s) => {
    ctx.fillStyle = '#ffffff'; G.roundRect(ctx, 6, 6, s - 12, s - 26, 22); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * 0.4, s - 22); ctx.lineTo(s * 0.5, s - 6); ctx.lineTo(s * 0.6, s - 22); ctx.fill();
    G.drawHeart(ctx, s / 2, s * 0.45, s * 0.5);
  });
  function villagers() {
    const looks = [[0xc77dff, 0x3b2a1a, 0xf1c27d], [0xff6f9c, 0xffc2dc, 0xffdbac], [0xff9ec4, 0x222222, 0x8d5524], [0xe0508a, 0xa8417a, 0xe0ac69], [0xb56adb, 0x6b4423, 0xffdbac], [0xffb3d9, 0xdddddd, 0xc68642]];
    const tex = heartTex();
    looks.forEach((lk, i) => {
      const p = G.makePerson(lk[0], lk[1], lk[2]);
      const v = { p, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, wait: G.rr(0, 3), ph: G.rand() * 10, greeted: false, wave: 0 };
      const start = randomSpot(); v.x = start.x; v.z = start.z;
      const bubble = G.sprite(tex, 1.4); bubble.visible = false;
      const col = { x: 0, z: 0, r: 0.5, active: true, top: 2 };
      G.dynColliders.push(col);
      pickTarget(v);
      G.onUpdate((dt, t) => {
        const pl = G.player.pos;
        const dp = Math.hypot(pl.x - v.x, pl.z - v.z);
        let walking = false;
        if (dp < 5 && G.player.state === 'walk') {
          // stop, turn to Donny and wave
          const want = Math.atan2(-(pl.x - v.x), -(pl.z - v.z));
          v.yaw += G.angDiff(v.yaw, want) * G.damp(5, dt);
          if (!v.greeted) { v.greeted = true; G.audio.play('hi'); v.wave = 2.5; }
        } else {
          if (dp > 9) v.greeted = false;
          if (v.wait > 0) v.wait -= dt;
          else {
            const dx = v.tx - v.x, dz = v.tz - v.z, d = Math.hypot(dx, dz);
            if (d < 0.4) { v.wait = G.rr(1, 4); pickTarget(v); }
            else {
              v.x += (dx / d) * 1.4 * dt; v.z += (dz / d) * 1.4 * dt;
              v.yaw += G.angDiff(v.yaw, Math.atan2(-dx, -dz)) * G.damp(6, dt);
              walking = true;
            }
          }
        }
        v.wave = Math.max(0, v.wave - dt);
        const ph = t * 7 + v.ph, sw = walking ? Math.sin(ph) : 0;
        p.legs[0].rotation.x = sw * 0.6; p.legs[1].rotation.x = -sw * 0.6;
        p.arms[0].rotation.x = -sw * 0.5; p.arms[1].rotation.x = sw * 0.5;
        p.arms[0].rotation.z = -0.15;
        p.arms[1].rotation.z = 0.15;
        if (v.wave > 0) { p.arms[1].rotation.x = 2.8; p.arms[1].rotation.z = 0.3 + Math.sin(t * 12) * 0.35; }
        p.body.position.y = walking ? Math.abs(Math.sin(ph)) * 0.08 : 0;
        p.body.rotation.z = walking ? Math.sin(ph) * 0.06 : Math.sin(t * 1.3 + v.ph) * 0.03;
        p.g.position.set(v.x, 0, v.z); p.g.rotation.y = v.yaw;
        col.x = v.x; col.z = v.z;
        bubble.visible = v.wave > 0;
        bubble.position.set(v.x, 2.9 + Math.sin(t * 4) * 0.1, v.z);
      }, undefined, undefined, 0);
    });
  }
  function randomSpot() {
    for (let i = 0; i < 50; i++) {
      if (G.rand() < 0.6) {
        const a = G.rand() * G.TAU, r = G.rr(8, 22), p = G.polar(r, a);
        return p;
      }
      const s = G.pick(G.SPOKES), p = G.polar(G.rr(26, 60), s.ang);
      return p;
    }
    return { x: 10, z: 10 };
  }
  function pickTarget(v) {
    for (let i = 0; i < 20; i++) {
      const t = randomSpot();
      // straight line must not cross the fountain
      const dx = t.x - v.x, dz = t.z - v.z, L2 = dx * dx + dz * dz || 1;
      const s = G.clamp((-v.x * dx - v.z * dz) / L2, 0, 1);
      if (Math.hypot(v.x + dx * s, v.z + dz * s) < 6.5) continue;
      // and stay near the plaza/paths
      v.tx = t.x; v.tz = t.z; return;
    }
    v.tx = v.x; v.tz = v.z;
  }
})(window.G);
