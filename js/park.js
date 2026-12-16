// Donny's Life - the park (west): kickable balls, swings, slide, trampolines, seesaw,
// sandpit, duck pond, and the fun fair (ferris wheel, carousel, bouncy castle).
(function (G) {
  'use strict';
  const PK = (G.park = {});
  const tmpV = new THREE.Vector3();

  // ---------- kickable balls (used all over the island) ----------
  G.balls = [];
  G.makeBall = function (x, z, r, color, color2) {
    const m = new THREE.Group(); G.scene.add(m);
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), G.mat(color)); s.castShadow = true; m.add(s);
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.98, r * 0.18, 6, 20), G.mat(color2 || 0xffffff)); m.add(band);
    const band2 = band.clone(); band2.rotation.y = Math.PI / 2; m.add(band2);
    const b = { m, x, y: r, z, vx: 0, vy: 0, vz: 0, r, hx: x, hz: z };
    G.balls.push(b);
    return b;
  };
  const before = { x: 0, z: 0 }, axis = new THREE.Vector3();
  function updateBalls(dt) {
    const P = G.player;
    let px, pz, pr, pvx, pvz;
    if (P.state === 'drive' && P.vehicle) {
      const v = P.vehicle; px = v.x; pz = v.z; pr = v.r; pvx = -Math.sin(v.yaw) * v.speed; pvz = -Math.cos(v.yaw) * v.speed;
    } else { px = P.pos.x; pz = P.pos.z; pr = 0.55; pvx = P.vx; pvz = P.vz; }
    for (const b of G.balls) {
      const dxp = b.x - px, dzp = b.z - pz, dp = Math.hypot(dxp, dzp);
      if (dp > 90) continue;
      // kick!
      if (dp < b.r + pr && (P.state !== 'ride') && Math.abs(b.y - b.r - (P.state === 'drive' ? P.vehicle.y : P.pos.y)) < 1.6) {
        const nx = dxp / (dp || 1), nz = dzp / (dp || 1);
        const sp = Math.max(Math.hypot(pvx, pvz) * 1.5, 2.5) * (b.r > 0.8 ? 0.7 : 1);
        b.vx = nx * sp + pvx * 0.3; b.vz = nz * sp + pvz * 0.3; b.vy = 2.5 + sp * 0.35;
        b.x = px + nx * (b.r + pr + 0.02); b.z = pz + nz * (b.r + pr + 0.02);
        G.audio.play('kick');
      }
      b.vy -= 14 * dt;
      b.y += b.vy * dt;
      const gh = G.heightAt(b.x, b.z);
      if (b.y - b.r < gh) {
        b.y = gh + b.r;
        if (Math.abs(b.vy) > 1.5) b.vy = -b.vy * 0.55; else b.vy = 0;
        const f = Math.max(0, 1 - 0.9 * dt);
        b.vx *= f; b.vz *= f;
      }
      before.x = b.x + b.vx * dt; before.z = b.z + b.vz * dt;
      const nx0 = before.x, nz0 = before.z;
      if (G.resolve(before, b.r, b.y - b.r, b.r * 2)) {
        let nx = before.x - nx0, nz = before.z - nz0; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
        const dot = b.vx * nx + b.vz * nz;
        if (dot < 0) { b.vx -= 1.7 * dot * nx; b.vz -= 1.7 * dot * nz; }
      }
      const rr = Math.hypot(before.x, before.z);
      if (rr > G.WALL_R) { before.x *= G.WALL_R / rr; before.z *= G.WALL_R / rr; b.vx *= -0.5; b.vz *= -0.5; }
      const mx = before.x - b.x, mz = before.z - b.z, md = Math.hypot(mx, mz);
      b.x = before.x; b.z = before.z;
      if (md > 1e-4) { axis.set(mz, 0, -mx).normalize(); b.m.rotateOnWorldAxis(axis, md / b.r); }
      if (Math.hypot(b.vx, b.vz) < 0.05) { b.vx = b.vz = 0; }
      if (!isFinite(b.x) || !isFinite(b.z)) { b.x = b.hx; b.z = b.hz; b.vx = b.vz = b.vy = 0; b.y = b.r; }
      b.m.position.set(b.x, b.y, b.z);
    }
  }

  // ---------- generic ride helper ----------
  // seq: list of {t: seconds, fn(k, dt)} run one after another; exit: {x,z,yaw}
  G.runRide = function (seq, exit, cam) {
    let i = 0, t = 0;
    const ride = Object.assign({
      exit,
      update(dt) {
        if (i >= seq.length) return false;
        t += dt;
        const s = seq[i];
        s.fn(Math.min(1, t / s.t), dt);
        if (t >= s.t) { i++; t = 0; }
        return i < seq.length;
      },
    }, cam || {});
    G.player.startRide(ride);
    return ride;
  };
  G.addUsable = (o) => { G.interactables.push(o); return o; };

  PK.build = function () {
    G.onUpdate(updateBalls);
    // the park keeps its old layout, moved 55 closer to the village (old coordinates kept readable)
    const at = G.mover(55, 0);
    G.addKeepOut(...at(-162, 0), 42);
    swings(...at(-150, -16));
    slide(...at(-170, -18));
    trampoline(...at(-138, -20), 2.6);
    trampoline(...at(-186, -17), 2.2);
    seesaw(...at(-162, 15));
    sandpit(...at(-143, 18));
    pond(...PK.POND);
    [[-150, 6, 0xff5c8a], [-166, -5, 0xffc2dc], [-176, 8, 0xc77dff], [-192, -6, 0x3f9e45], [-134, 5, 0xff7eb6]].forEach((b) => G.makeBall(...at(b[0], b[1]), 0.55, b[2]));
    G.makeBall(...at(-150, 26), 1.0, 0xffa0c8, 0xc77dff);
    // fun fair just south of the park, reached by a pink path from the park path
    const F = PK.FAIR;
    G.addKeepOut(-80, 84, 30);
    G.addPath(PK.FAIR_PATH_X, 0, PK.FAIR_PATH_X, 80, 4.5, 0xf49ac1); // into the middle of the fair
    ferrisWheel(...F.wheel);
    carousel(...F.carousel);
    bouncyCastle(...F.castle);
    // bunting poles along the fun fair path
    for (let z = 34; z <= 58; z += 8) for (const sx of [-3.6, 3.6]) {
      const x = PK.FAIR_PATH_X + sx;
      G.cyl(0.1, 0.1, 3.5, 0xffffff, x, 0, z, null, 6); G.addCircle(x, z, 0.2);
      G.ball(0.3, [0xff5c8a, 0xffc2dc, 0xc77dff, 0x3f9e45][Math.floor(z / 8) % 4], x, 3.7, z);
    }
  };
  // landmark spots other modules (stars) need too
  PK.SLIDE = G.mover(55, 0)(-170, -18);
  PK.TRAMP = G.mover(55, 0)(-138, -20);
  PK.SANDPIT = G.mover(55, 0)(-143, 18);
  PK.POND = [-120, 32];
  PK.FAIR = { wheel: [-95, 70], carousel: [-72, 100], castle: [-60, 74] };
  PK.FAIR_PATH_X = -78;

  function swings(x, z) {
    const g = G.group(x, z, 0);
    for (const sx of [-4.2, 4.2]) {
      for (const sz of [-1.2, 1.2]) {
        const leg = G.box(0.25, 4.6, 0.25, 0xe0457b, sx, 0, sz, g);
        leg.rotation.x = sz > 0 ? -0.26 : 0.26; leg.position.z = sz * 0.55;
      }
      G.addCircle(x + sx, z, 0.5);
    }
    G.box(8.8, 0.3, 0.3, 0xe0457b, 0, 4.4, 0, g);
    const seats = [];
    for (const sx of [-2, 2]) {
      const pivot = new THREE.Group(); pivot.position.set(sx, 4.4, 0); g.add(pivot);
      for (const rx of [-0.45, 0.45]) { const rope = G.box(0.05, 3.6, 0.05, 0x666666, rx, -3.6, 0, pivot); rope.castShadow = false; }
      const seat = G.box(1.1, 0.12, 0.5, 0xc77dff, 0, -3.75, 0, pivot);
      seats.push({ pivot, seat, sx, swing: 0, riding: false });
    }
    G.addKeepOut(x, z, 8);
    for (const s of seats) {
      const sxw = x + s.sx;
      G.addUsable({ x: sxw, z: z + 1.5, r: 2.4, y: 2.2, enabled: () => !s.riding, use() {
        s.riding = true; G.player.pose = 'swing';
        G.audio.play('whee');
        let tt = 0;
        G.runRide([{ t: 8, fn(k, dt) {
          tt += dt;
          const amp = Math.min(1, tt / 2.5) * (k > 0.8 ? (1 - k) * 5 : 1);
          s.pivot.rotation.x = Math.sin(tt * 2.2) * 0.75 * amp;
          s.seat.getWorldPosition(tmpV);
          G.player.pos.set(tmpV.x, tmpV.y - 0.55, tmpV.z);
          G.player.yaw = Math.PI;
          if (Math.random() < dt * 0.5) G.audio.play('giggle');
        } }], { x: sxw, z: z + 3, yaw: Math.PI }, { camYaw: Math.PI, camDist: 8, camHeight: 3 });
        G.player.ride.cancel = () => { s.riding = false; s.pivot.rotation.x = 0; };
        const origEnd = G.player.ride;
        const check = setInterval(() => { if (G.player.ride !== origEnd) { s.riding = false; s.pivot.rotation.x = 0; clearInterval(check); } }, 200);
      } });
    }
  }

  function slide(x, z) {
    // ladder faces the path (+z), chute goes back (-z)
    const g = G.group(x, z, 0);
    const H = 3;
    for (const sx of [-0.9, 0.9]) for (const sz of [-0.9, 0.9]) G.box(0.2, H + 1, 0.2, 0xffc2dc, sx, 0, sz, g);
    G.box(2, 0.25, 2, 0xc77dff, 0, H, 0, g);
    // rails on top
    G.box(0.1, 0.8, 2, 0xffc2dc, -0.95, H + 0.25, 0, g); G.box(0.1, 0.8, 2, 0xffc2dc, 0.95, H + 0.25, 0, g);
    // ladder
    for (let i = 0; i < 5; i++) G.box(1.6, 0.12, 0.12, 0xe0457b, 0, 0.5 + i * 0.6, 1.3, g);
    G.box(0.12, H + 0.3, 0.12, 0xe0457b, -0.8, 0, 1.3, g); G.box(0.12, H + 0.3, 0.12, 0xe0457b, 0.8, 0, 1.3, g);
    // chute
    const L = 7.5, ang = Math.atan2(H, L - 1);
    const chute = new THREE.Group(); chute.position.set(0, H, -1); chute.rotation.x = -ang; g.add(chute);
    G.box(1.3, 0.12, L, 0xff5c8a, 0, 0, -L / 2, chute);
    G.box(0.12, 0.45, L, 0xff5c8a, -0.68, 0, -L / 2, chute); G.box(0.12, 0.45, L, 0xff5c8a, 0.68, 0, -L / 2, chute);
    G.addBox(x, z - 3, 1.2, 4.6, 0, { ymax: H + 1.5 });
    G.addKeepOut(x, z - 3, 7);
    let busy = false;
    G.addTouch({ x, z: z + 2.2, r: 1.6, cooldown: 1, onTouch() {
      if (busy || G.player.state !== 'walk') return;
      busy = true;
      const P = G.player;
      const sx = P.pos.x, sz = P.pos.z;
      G.runRide([
        { t: 0.4, fn(k) { P.pose = 'stand'; P.pos.set(sx + (x - sx) * k, 0, sz + (z + 1.6 - sz) * k); P.yaw = 0; } },
        { t: 1.2, fn(k) { P.pose = 'swing'; P.pos.set(x, k * H, z + 1.6 - k * 1.6); P.yaw = 0; } },
        { t: 0.3, fn(k) { P.pose = 'sit'; if (k >= 1) G.audio.play('whee'); } },
        { t: 1.3, fn(k) {
          P.pose = 'slide';
          const e = k * k * (3 - 2 * k), d = e * (L - 1);
          P.pos.set(x, Math.max(0, H - 0.1 - d * Math.tan(ang)), z - 1 - d);
        } },
        { t: 0.2, fn(k) { P.pos.z = z - L - k * 1.5; P.pos.y = 0; } },
      ], { x, z: z - L - 2, yaw: 0 }, { camDist: 8, camHeight: 4 });
      P.ride.cancel = () => { busy = false; };
      setTimeout(() => (busy = false), 4200);
    } });
  }

  function trampoline(x, z, r) {
    G.cyl(r + 0.25, r + 0.25, 0.35, 0x9d5fd8, x, 0.2, z, null, 24);
    const mat = G.cyl(r, r, 0.1, 0x222244, x, 0.5, z, null, 24);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * G.TAU; G.cyl(0.08, 0.08, 0.3, 0x888888, x + Math.cos(a) * r, 0, z + Math.sin(a) * r, null, 5); }
    let wob = 0;
    G.addSurface({ kind: 'circle', x, z, r: r + 0.2, h: 0.6, bounce: 11, onBounce() { wob = 1; G.fx.burst(x, 0.7, z, [0xffc2dc, 0xff7eb6, 0xd9a8ff], 6, 3, { glow: true }); } });
    G.onUpdate((dt) => { wob = Math.max(0, wob - dt * 3); mat.scale.y = 1 - wob * 0.8; mat.position.y = 0.55 - wob * 0.2; }, x, z, 60);
    G.addKeepOut(x, z, r + 3);
  }

  function seesaw(x, z) {
    G.cyl(0.3, 0.6, 0.8, 0x888888, x, 0, z, null, 8);
    const pivot = G.group(x, z, 0); pivot.position.y = 0.8;
    G.box(6, 0.18, 0.6, 0xffa0c8, 0, -0.09, 0, pivot);
    for (const sx of [-2.6, 2.6]) {
      G.box(0.6, 0.5, 0.15, 0xe0457b, sx, 0.09, 0, pivot);
      G.box(0.1, 0.5, 0.1, 0x888888, sx * 0.85, 0.09, 0, pivot);
    }
    G.addBox(x, z, 3.1, 0.35, 0, { ymax: 1.2 });
    let ang = 0, vel = 0;
    for (const side of [-1, 1]) {
      G.addTouch({ x: x + side * 3, z, r: 1.3, cooldown: 0.8, onTouch() { vel = side * -2.2; G.audio.play('boing'); } });
    }
    G.onUpdate((dt) => {
      vel += (-ang * 6 - vel * 1.2) * dt;
      ang = G.clamp(ang + vel * dt, -0.3, 0.3);
      pivot.rotation.z = ang;
    }, x, z, 60);
    G.addKeepOut(x, z, 5);
  }

  G.makeSandcastle = function (x, z, s) {
    const g = G.group(x, z, G.rand() * G.TAU);
    const parts = [];
    parts.push(G.box(1.6 * s, 0.8 * s, 1.6 * s, 0xe6c27a, 0, 0, 0, g));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      parts.push(G.cyl(0.35 * s, 0.4 * s, 1.2 * s, 0xe6c27a, sx * 0.8 * s, 0, sz * 0.8 * s, g, 8));
      parts.push(G.cone(0.42 * s, 0.4 * s, 0xd9b265, sx * 0.8 * s, 1.2 * s, sz * 0.8 * s, g, 8));
    }
    parts.push(G.cyl(0.45 * s, 0.5 * s, 1.6 * s, 0xe6c27a, 0, 0.8 * s, 0, g, 8));
    const flag = G.box(0.4 * s, 0.25 * s, 0.03, 0xff5c8a, 0.2 * s, 2.6 * s, 0, g); parts.push(flag);
    parts.push(G.box(0.04, 0.6 * s, 0.04, 0x8a5a3b, 0, 2.3 * s, 0, g));
    let down = 0, timer = 0;
    G.addTouch({ x, z, r: 1.4 * s, cooldown: 2, onTouch() {
      if (down > 0) return;
      down = 1; timer = 12;
      G.audio.play('crumble');
      G.fx.burst(x, 1, z, [0xe6c27a, 0xd9b265, 0xf3e1a8], 22, 4);
    } });
    G.onUpdate((dt) => {
      if (timer > 0) { timer -= dt; if (timer <= 0) { down = 0; G.fx.burst(x, 0.8, z, [0xffc2dc, 0xffffff], 10, 2, { glow: true }); } }
      const target = down ? 0.08 : 1;
      const cur = g.scale.y + (target - g.scale.y) * G.damp(down ? 10 : 3, dt);
      g.scale.set(down ? 1.3 - cur * 0.3 : 1, cur, down ? 1.3 - cur * 0.3 : 1);
    }, x, z, 70);
  };

  function sandpit(x, z) {
    const g = G.group(x, z, 0);
    G.box(9, 0.12, 9, 0xf3e1a8, 0, 0, 0, g, false).receiveShadow = true;
    for (const [w, d, ox, oz] of [[9.6, 0.4, 0, 4.7], [9.6, 0.4, 0, -4.7], [0.4, 9, 4.7, 0], [0.4, 9, -4.7, 0]]) G.box(w, 0.35, d, 0xb5713f, ox, 0, oz, g);
    G.makeSandcastle(x + 2, z - 1.5, 0.8);
    // bucket and spade
    G.cyl(0.35, 0.25, 0.5, 0xff5c8a, x - 2.5, 0.1, z + 2, null, 10);
    const sp = G.box(0.1, 1, 0.3, 0xc77dff, x - 1.8, 0.1, z + 2.2); sp.rotation.z = 0.6;
    G.addTouch({ x, z, r: 4.5, cooldown: 0.25, onTouch() {
      const P = G.player;
      if (Math.abs(P.speed) > 0.5) G.fx.burst(P.pos.x, 0.2, P.pos.z, [0xf3e1a8, 0xe6c27a], 4, 2);
    } });
    G.addKeepOut(x, z, 7);
  }

  function pond(x, z) {
    const R = 11;
    const water = G.disc(x, z, R, G.mat(0x5ec4e8), 0.05, 40);
    const edge = new THREE.Mesh(new THREE.RingGeometry(R, R + 1.2, 40), G.mat(0xb59b6a));
    edge.rotation.x = -Math.PI / 2; edge.position.set(x, 0.045, z); G.scene.add(edge);
    G.waterZones.push({ x, z, r: R });
    for (let i = 0; i < 8; i++) {
      const a = G.rand() * G.TAU, r = G.rr(3, R - 1.5);
      const lp = G.disc(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.7, 0x3f9e45, 0.08, 10);
      lp.scale.set(1, 1, 1);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * G.TAU + G.rr(-0.1, 0.1);
      if (Math.abs(G.angDiff(a, -Math.PI / 2)) < 0.6) continue; // open side towards the path
      G.cyl(0.05, 0.07, G.rr(1, 1.8), 0x5c8a3a, x + Math.cos(a) * (R + 0.4), 0, z + Math.sin(a) * (R + 0.4), null, 4);
    }
    // ducks
    for (let i = 0; i < 5; i++) {
      const d = G.group(x, z, 0);
      G.ball(0.45, 0xffd6ea, 0, 0.35, 0, d).scale.set(0.45, 0.35, 0.6);
      G.ball(0.25, 0xffd6ea, 0, 0.75, -0.35, d);
      G.box(0.18, 0.08, 0.22, 0xffa0c8, 0, 0.7, -0.62, d);
      for (const sx of [-0.1, 0.1]) G.ball(0.04, 0x222222, sx, 0.8, -0.55, d);
      const duck = { d, a: G.rand() * G.TAU, r: G.rr(3, R - 2), sp: G.rr(0.12, 0.25) * (i % 2 ? 1 : -1), hop: 0, flee: 0 };
      G.onUpdate((dt, t) => {
        duck.a += duck.sp * dt * (duck.flee > 0 ? 4 : 1);
        duck.flee = Math.max(0, duck.flee - dt);
        const px = x + Math.cos(duck.a) * duck.r, pz = z + Math.sin(duck.a) * duck.r;
        duck.hop = Math.max(0, duck.hop - dt * 2);
        d.position.set(px, Math.sin(t * 2 + i) * 0.04 + Math.sin(duck.hop * Math.PI) * 0.8, pz);
        d.rotation.y = -duck.a + (duck.sp > 0 ? Math.PI : 0);
        const pl = G.player.pos;
        if (Math.hypot(pl.x - px, pl.z - pz) < 1.3 && duck.hop <= 0) {
          duck.hop = 1; duck.flee = 1.5;
          G.audio.play(i % 2 ? 'quack' : 'squeak');
          G.fx.burst(px, 0.4, pz, [0xbfeaff, 0xffffff], 8, 2.5);
        }
      }, x, z, 80);
    }
    G.addKeepOut(x, z, R + 3);
  }

  function ferrisWheel(x, z) {
    // wheel stands in the y-z plane, viewed face-on from the plaza side (+x)
    const CY = 15, R = 12;
    const g = G.group(x, z, 0);
    for (const sx of [-1.8, 1.8]) for (const sz of [-1, 1]) {
      const leg = G.box(0.5, CY / Math.cos(0.42) + 0.5, 0.5, 0xdddddd, sx, 0, sz * 3.2, g);
      leg.rotation.x = -sz * 0.42; leg.position.z = sz * 3.2;
    }
    G.cyl(0.6, 0.6, 4.4, 0x888888, 0, CY - 2.2, 0, g).rotation.z = Math.PI / 2;
    g.children[g.children.length - 1].position.y = CY;
    const wheel = new THREE.Group(); wheel.position.y = CY; g.add(wheel);
    const lm = (c) => G.mat(c, { fog: false });
    for (const sx of [-1.1, 1.1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.25, 6, 48), lm(0xe8467c));
      rim.rotation.y = Math.PI / 2; rim.position.x = sx; wheel.add(rim);
      for (let i = 0; i < 8; i++) {
        const sp = new THREE.Mesh(G.geo.box, lm(0xffffff));
        sp.scale.set(0.15, R * 2, 0.15); sp.position.x = sx; sp.rotation.x = (i / 8) * Math.PI; wheel.add(sp);
      }
    }
    const gondolas = [];
    const cols = [0xff5c8a, 0xffc2dc, 0xc77dff, 0x3f9e45, 0xff7eb6, 0xffa0c8, 0x7a4fc9, 0x2fd8c0];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * G.TAU;
      const hang = new THREE.Group(); hang.position.set(0, Math.sin(a) * R, Math.cos(a) * R); wheel.add(hang);
      const cab = new THREE.Group(); hang.add(cab);
      G.box(1.8, 0.2, 1.8, lm(cols[i]), 0, -2.0, 0, cab);
      G.box(1.8, 0.8, 0.15, lm(cols[i]), 0, -1.9, 0.85, cab); G.box(1.8, 0.8, 0.15, lm(cols[i]), 0, -1.9, -0.85, cab);
      G.box(0.1, 2, 0.1, lm(0xdddddd), 0, -2, 0, cab);
      const roof = G.cone(1.3, 0.6, lm(cols[i]), 0, -0.2, 0, cab, 4);
      roof.rotation.y = Math.PI / 4;
      const seat = new THREE.Object3D(); seat.position.y = -1.8; cab.add(seat);
      gondolas.push({ hang, cab, seat, a });
    }
    G.addBox(x, z, 2.6, 6, 0);
    G.addOccluder(x, z, 4, G.makeFadeable(g));
    let speed = 0.12, riding = null;
    G.onUpdate((dt) => {
      speed += ((riding ? 0.42 : 0.12) - speed) * G.damp(2, dt);
      wheel.rotation.x += speed * dt;
      for (const gd of gondolas) gd.cab.rotation.x = -wheel.rotation.x; // stay upright
    });
    // boarding platform on the plaza side
    G.box(4, 0.3, 5, 0xdddddd, x + 4, 0, z);
    G.addSurface({ kind: 'box', x: x + 4, z, hw: 2, hd: 2.5, h: 0.3 });
    G.addUsable({ x: x + 4.5, z, r: 4, y: 3, enabled: () => !riding, use() {
      // board the gondola nearest the bottom
      let best = null, bestY = 1e9;
      for (const gd of gondolas) { gd.seat.getWorldPosition(tmpV); if (tmpV.y < bestY) { bestY = tmpV.y; best = gd; } }
      riding = best;
      const P = G.player;
      G.audio.play('whee');
      let turned = 0, last = wheel.rotation.x;
      const ride = G.runRide([{ t: 60, fn(k, dt) {
        P.pose = 'sit';
        best.seat.getWorldPosition(tmpV);
        P.pos.set(tmpV.x, tmpV.y - 0.55, tmpV.z);
        P.yaw = -Math.PI / 2;
        turned += wheel.rotation.x - last; last = wheel.rotation.x;
        if (turned > G.TAU) ride.done = true;
      } }], { x: x + 5, z, yaw: -Math.PI / 2 }, { camYaw: -Math.PI / 2, camDist: 13, camHeight: 2.5 });
      const up = ride.update;
      ride.update = (dt) => (ride.done ? false : up(dt));
      ride.cancel = () => (riding = null);
      const chk = setInterval(() => { if (G.player.ride !== ride) { riding = null; clearInterval(chk); } }, 200);
    } });
  }

  function carousel(x, z) {
    const g = G.group(x, z, 0);
    G.cyl(6.2, 6.4, 0.5, 0xffc2dc, 0, 0, 0, g, 28);
    const spin = new THREE.Group(); spin.position.y = 0.5; g.add(spin);
    G.cyl(0.5, 0.5, 4.5, 0xff7eb6, 0, 0, 0, spin, 10);
    const roof = G.cone(7, 2.5, G.mat(0xff5c8a), 0, 4.5, 0, spin, 16);
    G.cyl(7, 7, 0.4, 0xffffff, 0, 4.3, 0, spin, 16);
    G.ball(0.5, 0xffc2dc, 0, 7.2, 0, spin);
    const horses = [];
    const hc = [0xffffff, 0xffb3d9, 0xb3e0ff, 0xfff0b3, 0xd9b3ff, 0xb3ffc6];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * G.TAU;
      const hp = new THREE.Group(); hp.position.set(Math.cos(a) * 4.5, 0, Math.sin(a) * 4.5); hp.rotation.y = -a + Math.PI; spin.add(hp);
      G.cyl(0.07, 0.07, 4.3, 0xdddddd, 0, 0, 0, hp, 6);
      const horse = new THREE.Group(); hp.add(horse);
      G.box(0.5, 0.7, 1.6, hc[i], 0, 1.1, 0, horse);
      G.box(0.4, 0.9, 0.5, hc[i], 0, 1.6, 0.85, horse).rotation.x = -0.4;
      for (const lz of [-0.6, 0.6]) G.box(0.15, 0.7, 0.15, hc[i], 0, 0.5, lz, horse);
      G.box(0.1, 0.5, 0.9, 0xff7eb6, 0, 1.8, 0.3, horse);
      const seat = new THREE.Object3D(); seat.position.set(0, 1.5, 0); horse.add(seat);
      horses.push({ horse, seat, ph: i });
    }
    G.addCircle(x, z, 6.5);
    G.addOccluder(x, z, 7, G.makeFadeable(g));
    let riding = false;
    G.onUpdate((dt, t) => {
      spin.rotation.y += dt * (riding ? 0.8 : 0.35);
      for (const h of horses) h.horse.position.y = Math.sin(t * 2.5 + h.ph * 1.7) * 0.35;
    }, x, z, 200);
    G.addUsable({ x, z, r: 9, y: 8, enabled: () => !riding, use() {
      riding = true;
      const P = G.player;
      const h = horses[0];
      G.audio.play('cheer');
      const ride = G.runRide([{ t: 12, fn() {
        P.pose = 'sit';
        h.seat.getWorldPosition(tmpV);
        const ox = tmpV.x, oz = tmpV.z;
        P.pos.set(ox, tmpV.y - 0.55, oz);
        // face the way we're going (tangent)
        const a = Math.atan2(oz - z, ox - x);
        P.yaw = -a;
        ride.camYaw = P.yaw;
      } }], { x: x + 9, z, yaw: -Math.PI / 2 }, { camDist: 8, camHeight: 2.5, camYaw: 0 });
      ride.cancel = () => (riding = false);
      const chk = setInterval(() => { if (G.player.ride !== ride) { riding = false; clearInterval(chk); } }, 200);
    } });
  }

  function bouncyCastle(x, z) {
    const g = G.group(x, z, 0);
    const W = 4.5;
    G.box(W * 2, 0.8, W * 2, 0xff7eb6, 0, 0, 0, g);
    const walls = [[W * 2, 2.6, 0.6, 0, -W], [0.6, 2.6, W * 2, -W, 0]];
    // open on the +x side (towards the path) and the +z side
    for (const [w, h, d, ox, oz] of walls) G.box(w, h, d, 0xc77dff, ox, 0.8, oz, g);
    for (const [cx, cz] of [[-W, -W], [W, -W], [-W, W], [W, W]]) {
      G.cyl(0.9, 0.9, 4.6, 0xffc2dc, cx, 0, cz, g, 12);
      G.cone(1.1, 1.5, 0xff5c8a, cx, 4.6, cz, g, 12);
      G.addCircle(x + cx, z + cz, 0.95);
    }
    G.addBox(x, z - W, W, 0.3, 0, { ymax: 3.4 });
    G.addBox(x - W, z, 0.3, W, 0, { ymax: 3.4 });
    let wob = 0;
    G.addSurface({ kind: 'box', x, z, hw: W, hd: W, h: 0.8, bounce: 9.5, onBounce() { wob = 1; } });
    G.onUpdate((dt) => { wob = Math.max(0, wob - dt * 2.5); g.scale.y = 1 - Math.sin(wob * Math.PI) * 0.08; }, x, z, 80);
    G.addOccluder(x, z, 5, G.makeFadeable(g));
  }
})(window.G);
