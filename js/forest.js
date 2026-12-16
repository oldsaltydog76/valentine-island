// Donny's Life - the forest (north): stream + log bridge, giant tree on a gentle
// mound, treehouse with a ramp, bouncy mushrooms and hopping bunnies.
(function (G) {
  'use strict';
  const FR = (G.forest = {});

  FR.build = function () {
    stream();
    bridge(0, STREAM_Z);
    giantTree(...FR.GIANT);
    treehouse(...FR.TREEHOUSE);
    const mush = [[-8, -62], [9, -68], [-9, -78], [8, -82], [-8, -90], [-8, -110], [9, -110], [-16, -116]];
    mush.forEach(([x, z], i) => mushroom(x, z, [0xff5c8a, 0xffa0c8, 0xb57bff][i % 3]));
    for (let i = 0; i < 5; i++) bunny(G.rr(-25, 25), G.rr(-150, -105));
    // a couple of logs to jump over
    log(-20, -112, 0.3); log(22, -110, -0.4);
  };
  // compact forest (2026-12-02): giant tree and treehouse either side of the path, stream behind them
  const STREAM_Z = -126, STREAM_X = 50;
  FR.GIANT = [-45, -98];
  FR.TREEHOUSE = [32, -100];
  FR.STONES_X = -34;

  function streamZ(x) { return STREAM_Z + Math.sin(x / 20) * 6; }
  FR.streamZ = streamZ;
  function stream() {
    const mat = G.mat(0x5ec4e8);
    for (let x = -STREAM_X; x < STREAM_X; x += 5) {
      const z1 = streamZ(x), z2 = streamZ(x + 5);
      if (Math.abs(x + 2.5) < 5) continue; // under the bridge we draw it separately
      G.strip(x, z1, x + 5.2, z2, 4.2, mat, 0.04);
      G.waterZones.push({ x1: x, z1, x2: x + 5, z2, w: 4 });
      G.addKeepOut(x, z1, 4.5);
    }
    G.strip(-5, streamZ(-5), 5, streamZ(5), 4.2, mat, 0.04);
    G.waterZones.push({ x1: -5, z1: streamZ(-5), x2: 5, z2: streamZ(5), w: 4 });
    for (const ex of [-STREAM_X, STREAM_X]) { G.disc(ex, streamZ(ex), 5, mat, 0.045, 20); G.waterZones.push({ x: ex, z: streamZ(ex), r: 5 }); G.addKeepOut(ex, streamZ(ex), 7); }
    // stepping stones
    for (const [x, k] of [[-36, 0], [-34, 1], [-32, 2], [40, 0], [42, 1], [44, 2]]) G.cyl(0.8, 0.9, 0.25, 0xa0a0a0, x, 0, streamZ(x) - 1.6 + k * 1.6, null, 8);
  }

  function bridge(x, z) {
    // deck from z-4 to z+4, ramps either side, railings so it feels safe
    const H = 0.6;
    for (let i = 0; i < 8; i++) G.box(6, 0.25, 0.95, 0xa66b3c, x, H - 0.25, z - 3.5 + i, null);
    for (const sz of [-1, 1]) {
      const ramp = G.box(6, 0.2, 4.2, 0x9a6236, x, 0, z + sz * 6);
      ramp.rotation.x = sz * 0.145; ramp.position.y = H / 2 - 0.1; // top face on the walk line
    }
    G.addSurface({ kind: 'box', x, z, hw: 3, hd: 4, h: H });
    G.addSurface({ kind: 'ramp', x, z: z - 6, hw: 3, hd: 2, h0: 0, h1: H });
    G.addSurface({ kind: 'ramp', x, z: z + 6, hw: 3, hd: 2, h0: H, h1: 0 });
    for (const sx of [-3.1, 3.1]) {
      for (let i = 0; i <= 4; i++) G.cyl(0.1, 0.1, 1.1, 0x7a4e32, x + sx, H, z - 4 + i * 2, null, 6);
      G.box(0.15, 0.15, 8.2, 0x7a4e32, x + sx, H + 1.0, z);
      G.addBox(x + sx, z, 0.15, 4, 0, { ymax: H + 1.2 });
    }
  }

  function giantTree(x, z) {
    const HR = 22, HH = 3;
    G.addSurface({ kind: 'mound', x, z, r: HR, h: HH });
    G.addKeepOut(x, z, 24);
    G.addPath(-3, z, x + HR, z, 3.5, 0xc49a6c); // stops at the foot of the hill
    // the grassy hill itself, exactly the walkable mound shape
    const hill = new THREE.Mesh(G.moundGeometry(28, 10), G.mat(0x7fcb57, { flatShading: true }));
    hill.scale.set(HR, HH, HR); hill.position.set(x, 0.005, z); hill.receiveShadow = true;
    G.scene.add(hill);
    // a few little flowers on the slopes
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, d = 5 + ((i * 7.3) % 13), fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d;
      const fy = G.heightAt(fx, fz);
      G.cyl(0.03, 0.03, 0.45, 0x3c9a3c, fx, fy, fz, null, 4, false);
      G.ball(0.15, [0xff6b8a, 0xffc2dc, 0xffffff, 0xb57bff][i % 4], fx, fy + 0.5, fz, null, true, false);
    }
    const base = 2.9;
    const lm = (c) => G.mat(c, { fog: false, flatShading: true });
    const g = G.group(x, z, 0);
    G.cyl(1.5, 2.4, 17, lm(0x7a4e32), 0, base - 0.5, 0, g, 10);
    for (const [a, l] of [[0.5, 6], [2.6, 5], [4.4, 5.5]]) {
      const root = G.box(1.2, 0.8, l, lm(0x7a4e32), Math.sin(a) * l * 0.4, base - 0.6, Math.cos(a) * l * 0.4, g);
      root.rotation.y = a;
    }
    const greens = [0x3f9e45, 0x4cae4c, 0x5cbf50, 0x2f8f5b];
    for (const [ox, oy, oz, r] of [[0, 21, 0, 7.5], [5, 19, 2, 5], [-5, 19.5, -2, 5.5], [2, 24, -3, 5], [-2, 23, 4, 5], [0, 17, -5, 4.5]]) {
      G.ball(r, lm(greens[Math.floor(G.rand() * 4)]), ox, base + oy, oz, g, true);
    }
    // apples
    for (let i = 0; i < 10; i++) { const a = G.rand() * G.TAU; G.ball(0.45, lm(0xff4f8b), Math.cos(a) * 6.5, base + G.rr(16, 22), Math.sin(a) * 6.5, g); }
    G.addCircle(x, z, 2.5);
    G.addOccluder(x, z, 3, G.makeFadeable(g));
    // swing hanging from a branch
    G.box(7, 0.6, 0.6, lm(0x7a4e32), 4, base + 9, 0, g);
  }

  function treehouse(x, z) {
    const H = 3.5, S = 3.5;
    G.addKeepOut(x, z, 9);
    G.addKeepOut(x - 12, z, 6);
    G.addPath(2.5, z, x - 16, z, 3.5, 0xc49a6c);
    // trunk + canopy
    G.cyl(1.0, 1.4, 11, 0x7a4e32, x, 0, z, null, 10);
    G.ball(5, G.mat(0x4cae4c, { flatShading: true }), x, 11.5, z, null, true);
    G.ball(3.5, G.mat(0x3f9e45, { flatShading: true }), x + 3, 10, z + 2, null, true);
    G.addCircle(x, z, 1.4);
    // platform and supports
    G.box(S * 2, 0.35, S * 2, 0xb5713f, x, H - 0.35, z);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      G.cyl(0.2, 0.2, H, 0x8a5a3b, x + sx * (S - 0.3), 0, z + sz * (S - 0.3), null, 6);
      G.cyl(0.12, 0.12, 2.6, 0x8a5a3b, x + sx * (S - 0.3), H, z + sz * (S - 0.3), null, 6);
    }
    G.addSurface({ kind: 'box', x, z, hw: S, hd: S, h: H });
    // little roof
    const roof = G.cone(5.2, 2.2, G.mat(0xf0568f, { flatShading: true }), x, H + 2.6, z, null, 4);
    roof.rotation.y = Math.PI / 4;
    // railings on 3 sides (+ half of the west side), entrance from the ramp on the west
    const rail = (cx, cz, hw, hd) => {
      G.box(hw * 2, 0.15, hd * 2, 0xffc2dc, cx, H + 0.9, cz);
      G.addBox(cx, cz, hw, hd, 0, { ymin: H - 0.2, ymax: H + 1.2 });
    };
    rail(x, z - S, S, 0.1); rail(x, z + S, S, 0.1); rail(x + S, z, 0.1, S);
    rail(x - S, z - S * 0.7, 0.1, S * 0.3); rail(x - S, z + S * 0.7, 0.1, S * 0.3);
    // gentle ramp up from the west
    const L = 12, rx = x - S - L / 2;
    const ramp = G.box(L + 0.6, 0.2, 2.8, 0xa66b3c, rx, 0, z);
    ramp.rotation.z = Math.atan2(H, L); ramp.position.y = H / 2 - 0.1; // top face on the walk line
    G.addSurface({ kind: 'ramp', x: rx, z, hw: 1.4, hd: L / 2, rot: Math.PI / 2, h0: 0, h1: H });
    for (const sz of [-1.45, 1.45]) {
      const hand = G.box(L, 0.12, 0.12, 0xffc2dc, rx, 0, z + sz);
      hand.rotation.z = Math.atan2(H, L); hand.position.y = H / 2 + 0.9;
    }
    G.addOccluder(x, z, 5, G.makeFadeable(roof));
    G.ball(0.9, 0xc77dff, x + 1.5, H + 0.9, z + 1.5).scale.set(0.9, 0.9, 0.9);
  }

  function mushroom(x, z, color) {
    const g = G.group(x, z, G.rand() * 6);
    G.cyl(0.45, 0.6, 0.6, 0xfff1d6, 0, 0, 0, g, 10);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 8, 0, G.TAU, 0, Math.PI / 2), G.mat(color));
    cap.scale.y = 0.4; cap.position.y = 0.45; cap.castShadow = true; g.add(cap);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * G.TAU;
      const d = G.ball(0.2, 0xffffff, Math.cos(a) * 0.9, 0.85, Math.sin(a) * 0.9, g);
      d.scale.set(0.22, 0.08, 0.22);
    }
    let wob = 0;
    G.addSurface({ kind: 'circle', x, z, r: 1.5, h: 1.0, bounce: 9, onBounce() { wob = 1; G.fx.burst(x, 1.2, z, [color, 0xffffff], 6, 2.5); } });
    G.onUpdate((dt) => { wob = Math.max(0, wob - dt * 3); g.scale.set(1 + wob * 0.15, 1 - wob * 0.3, 1 + wob * 0.15); }, x, z, 60);
    G.addKeepOut(x, z, 3);
  }

  function log(x, z, rot) {
    const l = G.cyl(0.6, 0.6, 6, 0x8a5a3b, x, 0, z, null, 10);
    l.rotation.set(0, rot, Math.PI / 2); l.position.y = 0.6;
    G.addBox(x, z, 3, 0.6, rot, { ymax: 1.2 });
    G.addKeepOut(x, z, 4);
  }

  function bunny(x, z) {
    const g = G.group(x, z, 0);
    const white = G.mat(0xf4f4f4);
    G.ball(0.35, white, 0, 0.35, 0, g).scale.set(0.3, 0.3, 0.4);
    G.ball(0.22, white, 0, 0.65, -0.3, g);
    for (const sx of [-0.08, 0.08]) { const e = G.box(0.07, 0.4, 0.04, 0xf4f4f4, sx, 0.75, -0.28, g); e.rotation.x = 0.2; }
    G.ball(0.1, 0xffffff, 0, 0.42, 0.38, g);
    for (const sx of [-0.09, 0.09]) G.ball(0.035, 0x222222, sx, 0.7, -0.5, g);
    const b = { x, z, hx: x, hz: z, hop: 0, yaw: 0, wait: G.rr(0, 3), tx: x, tz: z };
    G.onUpdate((dt, t) => {
      const pl = G.player.pos, dp = Math.hypot(pl.x - b.x, pl.z - b.z);
      if (dp < 2.2 && b.hop <= 0) {
        G.audio.play('squeak');
        const a = Math.atan2(b.z - pl.z, b.x - pl.x);
        b.tx = b.x + Math.cos(a) * 5; b.tz = b.z + Math.sin(a) * 5; b.wait = 0;
      }
      if (b.wait > 0) { b.wait -= dt; }
      else if (b.hop <= 0) {
        const dx = b.tx - b.x, dz = b.tz - b.z;
        if (Math.hypot(dx, dz) < 0.5) { b.wait = G.rr(1, 4); b.tx = b.hx + G.rr(-10, 10); b.tz = b.hz + G.rr(-10, 10); }
        else { b.hop = 1; b.yaw = Math.atan2(-dx, -dz); }
      }
      if (b.hop > 0) {
        b.hop -= dt * 2.5;
        const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz) || 1;
        const st = Math.min(d, 3 * dt);
        const p = { x: b.x + (dx / d) * st, z: b.z + (dz / d) * st };
        G.resolve(p, 0.3, 0);
        b.x = p.x; b.z = p.z;
      }
      g.position.set(b.x, G.heightAt(b.x, b.z) + Math.max(0, Math.sin(Math.max(0, b.hop) * Math.PI)) * 0.6, b.z);
      g.rotation.y = b.yaw;
    }, x, z, 90);
  }
})(window.G);
