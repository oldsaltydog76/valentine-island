// Donny's Life - little vehicles. Enter to hop in, arrows to drive (slow and bouncy),
// Space to honk, Enter to hop out.
(function (G) {
  'use strict';
  const VH = (G.vehicles = { list: [] });
  const tmpV = new THREE.Vector3();

  function wheel(parent, x, y, z, r, w, color) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), G.mat(color || 0x333333));
    m.rotation.z = Math.PI / 2; m.castShadow = true;
    const pivot = new THREE.Group(); pivot.position.set(x, y, z); pivot.add(m); parent.add(pivot);
    G.cyl(r * 0.45, r * 0.45, w + 0.02, 0xdddddd, 0, -(w + 0.02) / 2, 0, m, 8);
    return pivot;
  }
  function makeModel(type) {
    const g = new THREE.Group(); G.scene.add(g);
    const body = new THREE.Group(); g.add(body);
    const wheels = [];
    let seatY = 0.9, seatZ = 0.4, light = null, lamps = null;
    const C = { car: [0xff5c8a, 0xffc2dc], car2: [0xc77dff, 0xffffff], buggy: [0xffc2dc, 0xff7eb6], jeep: [0xffa0c8, 0x3f9e45], fire: [0xe0457b, 0xffffff], tractor: [0x3f9e45, 0xffc2dc] }[type];
    if (type === 'tractor') {
      G.box(1.6, 1.0, 2.6, C[0], 0, 0.7, -0.6, body);
      G.box(1.3, 0.25, 1.6, 0x333333, 0, 1.7, -1.0, body);
      G.cyl(0.12, 0.12, 1.2, 0x333333, 0.5, 1.7, -1.5, body, 6);
      G.box(1.8, 0.2, 1.4, C[0], 0, 1.0, 0.9, body);
      G.box(0.9, 0.15, 0.7, 0x333333, 0, 1.2, 0.7, body);
      G.box(0.9, 0.6, 0.12, 0x333333, 0, 1.3, 1.1, body);
      for (const sx of [-1, 1]) {
        wheels.push(wheel(g, sx * 1.05, 0.95, 0.9, 0.95, 0.5, 0x333333));
        wheels.push(wheel(g, sx * 0.95, 0.5, -1.4, 0.5, 0.35, 0x333333));
      }
      wheels.forEach((w) => w.children[0].children[0].material = G.mat(C[1]));
      for (const sx of [-0.55, 0.55]) G.ball(0.18, G.mat(0xfff2a8, { emissive: 0xffe27a, emissiveIntensity: 0.4 }), sx, 1.3, -1.92, body);
      lamps = [[-0.55, 1.3, -1.92], [0.55, 1.3, -1.92]];
      seatY = 1.25; seatZ = 0.7;
    } else {
      const long = type === 'fire' ? 1.5 : 1;
      G.box(2.1, 0.7, 3.8 * long, C[0], 0, 0.45, 0, body);
      G.box(2.15, 0.12, 3.85 * long, C[1], 0, 0.9, 0, body);
      // bonnet + windscreen; open top so Donny can be seen
      G.box(1.9, 0.6, 0.12, 0x9bdcff, 0, 1.0, -0.6, body).rotation.x = -0.3;
      for (const sx of [-0.7, 0.7]) G.ball(0.18, G.mat(0xfff2a8, { emissive: 0xffe27a, emissiveIntensity: 0.4 }), sx, 0.8, -1.92 * long, body);
      lamps = [[-0.7, 0.8, -1.92 * long], [0.7, 0.8, -1.92 * long]];
      G.box(0.9, 0.12, 0.8, 0x333333, 0, 0.95, seatZ, body);
      G.box(0.9, 0.6, 0.12, 0x333333, 0, 1.05, seatZ + 0.45, body);
      G.cyl(0.25, 0.25, 0.06, 0x333333, 0, 1.2, -0.25, body, 12).rotation.x = -1.0;
      const wz = 1.25 * long;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheels.push(wheel(g, sx * 1.05, 0.45, sz * wz, 0.45, 0.35));
      if (type === 'fire') {
        const ladder = new THREE.Group(); ladder.position.set(0, 1.3, 1.5); ladder.rotation.x = 0.12; body.add(ladder);
        G.box(0.12, 0.12, 3.2, 0xdddddd, -0.4, 0, 0, ladder); G.box(0.12, 0.12, 3.2, 0xdddddd, 0.4, 0, 0, ladder);
        for (let i = 0; i < 6; i++) G.box(0.8, 0.08, 0.08, 0xdddddd, 0, 0.02, -1.4 + i * 0.55, ladder);
        G.box(2.1, 0.6, 2.4, C[0], 0, 0.9, 1.6, body);
        light = G.ball(0.2, G.mat(0xb56adb, { emissive: 0x8a4fd0 }), 0, 1.75, -0.95, body);
      }
      if (type === 'buggy') { G.box(0.1, 1.3, 0.1, 0xffffff, 0.8, 1, 1.2, body); G.box(0.8, 0.5, 0.03, 0xff7eb6, 0.4, 2.0, 1.2, body); }
      if (type === 'jeep') for (const sx of [-0.9, 0.9]) G.box(0.12, 1.1, 0.12, 0x333333, sx, 0.9, 1.0, body);
    }
    return { g, body, wheels, seatY, seatZ, light, lamps };
  }

  const spots = [
    { type: 'car', x: 6, z: 54, yaw: 0 },
    { type: 'fire', ang: (65 * Math.PI) / 180, r: 35 },
    { type: 'car2', x: -128, z: 14, yaw: Math.PI / 2 },
    { type: 'tractor', x: 87, z: -9, yaw: -Math.PI / 2 },
    { type: 'buggy', x: G.shore(15, 260)[0], z: G.shore(15, 260)[1], yaw: Math.PI },
    { type: 'jeep', x: 8, z: -94, yaw: 0 },
  ];
  VH.build = function () {
    buildHeadlights();
    for (const s of spots) {
      let x = s.x, z = s.z, yaw = s.yaw;
      if (s.ang !== undefined) { const p = G.polar(s.r, s.ang); x = p.x; z = p.z; yaw = Math.PI - s.ang; }
      const m = makeModel(s.type);
      const v = Object.assign(m, { type: s.type, x, z, y: 0, yaw, speed: 0, r: s.type === 'fire' ? 2.0 : 1.7,
        max: s.type === 'tractor' ? 6 : 8.5, wob: 0, tilt: 0, home: { x, z, yaw }, unstick: 0, stuckT: 0, chkX: x, chkZ: z, lastAvoid: 1 });
      v.col = { x, z, r: v.r, active: true, top: 2.2 };
      G.dynColliders.push(v.col);
      G.addKeepOut(x, z, 4);
      v.use = {
        x, z, r: v.r + 1.6, y: 3, enabled: () => G.player.state === 'walk' && !v.driver,
        use() { VH.enter(v); },
      };
      G.interactables.push(v.use);
      VH.list.push(v);
      place(v, 0);
    }
  };

  VH.enter = function (v) {
    const P = G.player;
    P.state = 'drive'; P.vehicle = v; P.pose = 'sit'; v.driver = true;
    G.audio.play('honk');
    G.cameraRig.soft();
  };
  VH.exit = function (silent) {
    const P = G.player, v = P.vehicle;
    if (!v) return;
    if (v.isHorse) return G.horse.dismount(silent);
    v.driver = false; v.speed = 0; v.unstick = 0; v.stuckT = 0;
    P.vehicle = null; P.state = 'walk'; P.pose = 'stand';
    const right = { x: Math.cos(v.yaw), z: -Math.sin(v.yaw) };
    const fwd = { x: -Math.sin(v.yaw), z: -Math.cos(v.yaw) };
    const d = v.r + 1.0;
    const tries = [[-right.x * d, -right.z * d], [right.x * d, right.z * d], [-fwd.x * (d + 1), -fwd.z * (d + 1)], [fwd.x * (d + 1), fwd.z * (d + 1)]];
    let spot = null;
    for (const [ox, oz] of tries) if (G.isFree(v.x + ox, v.z + oz, 0.55)) { spot = { x: v.x + ox, z: v.z + oz }; break; }
    if (!spot) spot = G.findFree(v.x - right.x * d, v.z - right.z * d, 0.55);
    P.teleport(spot.x, spot.z, v.yaw);
    G.cameraRig.soft();
    if (!silent) G.audio.play('pop');
  };

  // --- driving helpers: steer round trees, slide past them, and never stay stuck ---
  const near = [];
  // Looks ahead for round things in the car's path (trees, bushes, posts, people, parked cars)
  // and returns a steering nudge (+1 = left) that eases the car round them.
  function avoidSteer(v, fx, fz) {
    if (v.speed < 1) return 0;
    const rx = -fz, rz = fx; // car's right-hand side
    const look = v.r + 3 + v.speed * 0.45;
    let best = 0, side = 0;
    const consider = (cx, cz, cr) => {
      const dx = cx - v.x, dz = cz - v.z;
      const ahead = dx * fx + dz * fz;
      if (ahead <= 0 || ahead > look + cr) return;
      const lat = dx * rx + dz * rz, clear = v.r + cr + 0.4;
      if (Math.abs(lat) >= clear) return;
      const w = (1 - Math.abs(lat) / clear) * (1 - Math.max(0, ahead - cr) / look);
      if (w > best) { best = w; side = lat > 0.05 ? 1 : lat < -0.05 ? -1 : (v.lastAvoid || 1); }
    };
    G.collidersNear(v.x + fx * look * 0.5, v.z + fz * look * 0.5, look, near);
    for (const c of near) {
      if (c.kind !== 'c' || c.r > 3 || v.y >= c.ymax - 0.05 || v.y + 1.5 <= c.ymin) continue;
      consider(c.x, c.z, c.r);
    }
    for (const c of G.dynColliders) if (c.active && c !== v.col && v.y < (c.top || 3)) consider(c.x, c.z, c.r);
    if (side) v.lastAvoid = side;
    return side * Math.min(1, best * 2.2);
  }
  VH.avoidSteer = avoidSteer; // the horse steers round things the same way

  // --- headlights: at night the car Donny is driving lights the way ahead ---
  // One real spotlight (always in the scene, just dimmed to 0 by day so shaders never rebuild)
  // plus cheap glowing extras: a pool of light on the ground, soft beams and bulb glare.
  const HL = { fx: null, spot: null, on: null, mats: [] };
  function buildHeadlights() {
    const tex = (draw) => G.iconTexture(draw, 128);
    // a soft fan: narrow at the bumper (bottom of the texture), widening and fading down the road
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const poolTex = tex((ctx, s) => {
      const img = ctx.createImageData(s, s);
      for (let py = 0; py < s; py++) {
        const d = (s - 1 - py) / (s - 1); // 0 at the bumper, 1 far ahead
        const hw = 0.16 + 0.3 * d, along = Math.pow(1 - d, 1.4) * sm(0, 0.08, d);
        for (let px = 0; px < s; px++) {
          const u = Math.abs((px + 0.5) / s - 0.5);
          const a = along * (1 - sm(hw * 0.45, hw, u));
          const i = (py * s + px) * 4;
          img.data[i] = 255; img.data[i + 1] = 244; img.data[i + 2] = 214; img.data[i + 3] = Math.round(a * 255);
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    const beamTex = tex((ctx, s) => {
      const g = ctx.createLinearGradient(0, s, 0, 0);
      g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(0.5, 'rgba(255,235,180,0.35)'); g.addColorStop(1, 'rgba(255,230,170,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    });
    const glareTex = tex((ctx, s) => {
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.25, 'rgba(255,235,160,0.5)'); g.addColorStop(1, 'rgba(255,225,140,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    });
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const fx = new THREE.Group(); fx.visible = false;
    // pool of light on the ground (texture's bright edge sits at the car's nose)
    const POOL_L = 15, POOL_W = 9;
    const poolMat = new THREE.MeshBasicMaterial(Object.assign({ map: poolTex, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 }, add));
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(POOL_W, POOL_L), poolMat);
    pool.rotation.x = -Math.PI / 2; pool.renderOrder = 2; fx.add(pool);
    // a soft beam from each lamp, widening forward and dipping a little
    const beamGeo = new THREE.CylinderGeometry(1.5, 0.14, 9, 14, 1, true);
    beamGeo.translate(0, 4.5, 0); beamGeo.rotateX(-Math.PI / 2 - 0.1);
    const beamMat = new THREE.MeshBasicMaterial(Object.assign({ map: beamTex, opacity: 0, side: THREE.DoubleSide }, add));
    const glareMat = new THREE.SpriteMaterial(Object.assign({ map: glareTex, opacity: 0 }, add));
    const beams = [], glares = [];
    for (let i = 0; i < 2; i++) {
      const b = new THREE.Mesh(beamGeo, beamMat); b.renderOrder = 3; fx.add(b); beams.push(b);
      const gl = new THREE.Sprite(glareMat); gl.scale.set(1.1, 1.1, 1); gl.renderOrder = 4; fx.add(gl); glares.push(gl);
    }
    G.scene.add(fx);
    // the real light, kept in the scene root so it is always counted (no shader rebuilds)
    const spot = new THREE.SpotLight(0xffe7b0, 0, 34, 0.62, 0.65, 1.2);
    spot.castShadow = false;
    G.scene.add(spot); G.scene.add(spot.target);
    Object.assign(HL, { fx, spot, pool, beams, glares, poolMat, beamMat, glareMat, POOL_L });
  }
  // fit the effect to a vehicle's own lamps
  function fitHeadlights(v) {
    const L = v.lamps, frontZ = L[0][2], y = L[0][1];
    HL.fx.removeFromParent(); v.g.add(HL.fx);
    HL.pool.position.set(0, 0.07, frontZ - HL.POOL_L / 2 + 0.2);
    for (let i = 0; i < 2; i++) {
      HL.beams[i].position.set(L[i][0], L[i][1], L[i][2] - 0.05);
      HL.glares[i].position.set(L[i][0], L[i][1], L[i][2] - 0.12);
    }
    HL.lampY = y; HL.frontZ = frontZ; HL.on = v;
  }
  const hlA = new THREE.Vector3(), hlB = new THREE.Vector3();
  function updateHeadlights() {
    const v = G.player.vehicle, k = G.daynight.k, e = k * k * (3 - 2 * k);
    const lit = v && v.lamps && e > 0.02 ? e : 0;
    if (!lit) {
      if (HL.fx.visible) HL.fx.visible = false;
      HL.spot.intensity = 0;
      return;
    }
    if (HL.on !== v || HL.fx.parent !== v.g) fitHeadlights(v);
    HL.fx.visible = true;
    HL.poolMat.opacity = 0.4 * lit;
    HL.beamMat.opacity = 0.11 * lit;
    HL.glareMat.opacity = 0.9 * lit;
    // aim the real light from the nose, down the road ahead
    v.g.updateMatrixWorld();
    hlA.set(0, HL.lampY + 0.3, HL.frontZ); v.g.localToWorld(hlA);
    hlB.set(0, 0, HL.frontZ - 13); v.g.localToWorld(hlB);
    HL.spot.position.copy(hlA); HL.spot.target.position.copy(hlB);
    HL.spot.target.updateMatrixWorld();
    HL.spot.intensity = 140 * lit;
  }

  const next = { x: 0, z: 0 };
  VH.update = function (dt, time) {
    const P = G.player, I = G.input;
    for (const v of VH.list) {
      if (v.driver && P.vehicle === v) {
        let fwdIn = I.fwdAxis();
        let steer = I.turnAxis();
        // unstick: after pushing without getting anywhere, back up and turn away by itself
        if (v.unstick > 0) { v.unstick -= dt; fwdIn = v.unstickDir; steer = v.lastAvoid || 1; } // nose turns away from what we hit
        const target = fwdIn > 0 ? v.max * (I.isDown('run') ? 1.45 : 1) * fwdIn : fwdIn * 3; // run = faster
        const prev = v.speed;
        v.speed += (target - v.speed) * G.damp(fwdIn ? 1.4 : 2.5, dt);
        v.tilt += ((v.speed - prev) / Math.max(dt, 1e-3) * 0.02 - v.tilt) * G.damp(6, dt);
        const turnRate = 1.5 * Math.min(1, Math.abs(v.speed) / 3 + 0.4);
        let fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
        v.yaw += (steer * turnRate + avoidSteer(v, fx, fz) * 1.8) * dt;
        fx = -Math.sin(v.yaw); fz = -Math.cos(v.yaw);
        next.x = v.x + fx * v.speed * dt; next.z = v.z + fz * v.speed * dt;
        const hits = G.resolve(next, v.r, v.y, 1.5, v.col);
        const r = Math.hypot(next.x, next.z);
        const lim = G.SEA_R + 2;
        let bumped = hits > 0;
        if (r > lim) { next.x *= lim / r; next.z *= lim / r; bumped = true; }
        const gh = G.heightAt(next.x, next.z);
        if (gh - v.y > 0.9) { next.x = v.x; next.z = v.z; bumped = true; }
        // how much of the wanted move actually happened (1 = all of it, 0 or less = blocked)
        const want = v.speed * dt;
        const progress = Math.abs(want) > 1e-4 ? ((next.x - v.x) * fx + (next.z - v.z) * fz) / want : 1;
        if (bumped && Math.abs(v.speed) > 2.5) {
          if (progress < 0.35) { G.audio.play('boing'); v.wob = 1; v.speed *= -0.35; } // head-on: bounce
          else v.wob = Math.max(v.wob, 0.25); // glancing: slide round it with a little wobble
        }
        v.x = next.x; v.z = next.z;
        // stuck check: holding a pedal but the car hasn't really got anywhere for over a second
        // (pressed into a tree or wall, or bouncing off the same one again and again)
        if (fwdIn !== 0 && v.unstick <= 0) {
          if (v.stuckT === 0) { v.chkX = v.x; v.chkZ = v.z; }
          v.stuckT += dt;
          if (v.stuckT > 1.2) {
            if (Math.hypot(v.x - v.chkX, v.z - v.chkZ) < 2) { v.unstick = 1.1; v.unstickDir = -Math.sign(fwdIn); G.audio.play('giggle'); }
            v.stuckT = 0;
          }
        } else v.stuckT = 0;
        v.y += (G.heightAt(v.x, v.z) - v.y) * G.damp(10, dt);
        if (I.wasPressed('jump')) { I.consume('jump'); G.audio.play('honk'); v.wob = Math.max(v.wob, 0.4); if (v.light) v.siren = 3; }
        if (I.wasPressed('use')) { I.consume('use'); VH.exit(); continue; }
        if (Math.abs(v.speed) > 1) G.audio.play('engine');
        // put Donny in the seat
        tmpV.set(0, v.seatY, v.seatZ);
        v.g.localToWorld(tmpV);
        P.pos.set(tmpV.x, tmpV.y - 0.55, tmpV.z);
        P.yaw = v.yaw;
        if (G.isWater(v.x, v.z) && Math.abs(v.speed) > 2 && Math.random() < dt * 8) G.fx.burst(v.x, 0.3, v.z, [0xbfeaff, 0xffffff], 4, 3);
      }
      v.col.x = v.x; v.col.z = v.z;
      v.use.x = v.x; v.use.z = v.z;
      place(v, dt, time);
    }
    updateHeadlights();
  };
  function place(v, dt, time) {
    v.wob = Math.max(0, v.wob - (dt || 0) * 2);
    v.g.position.set(v.x, v.y, v.z);
    v.g.rotation.y = v.yaw;
    const t = time || 0;
    const rumble = Math.abs(v.speed) > 0.5 ? Math.sin(t * 25) * 0.02 : 0;
    v.body.position.y = rumble + Math.sin(v.wob * 12) * v.wob * 0.15;
    v.body.rotation.x = G.clamp(v.tilt || 0, -0.12, 0.12) + Math.sin(v.wob * 15) * v.wob * 0.08;
    for (const w of v.wheels) w.rotation.x -= (v.speed * (dt || 0)) / 0.45;
    if (v.light) {
      v.siren = Math.max(0, (v.siren || 0) - (dt || 0));
      v.light.material = G.mat(v.siren > 0 && Math.floor(t * 6) % 2 ? 0xff4f8b : 0xb56adb, { emissive: v.siren > 0 && Math.floor(t * 6) % 2 ? 0xff2222 : 0x8a4fd0 });
    }
  }
})(window.G);
