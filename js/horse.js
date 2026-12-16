// Donny's Life - the horse, tied to the farm fence. Enter to climb on, arrows to ride like the cars
// (hold Shift to gallop), Space to neigh, Enter to climb off. Every so often it bucks for fun, but Donny
// always stays on. Climb off and it neighs, bucks about (never near Donny), then gallops back to its
// post along the way it came - always faster than Donny can run. No headlights: it's a horse.
(function (G) {
  'use strict';
  const H = (G.horse = {});
  const HOME = { x: 80.6, z: 18, yaw: 0 };          // just outside the pen's west fence, facing north along it
  const POST = { x: 83, y: 0.85, z: 15.33 };         // the fence post its rope is tied to
  const TROT = 7.5, GALLOP = 10.5, HOMEWARD = 12;    // Donny walks 4 and runs 6.5: the horse always wins
  const LEG = 1.05, BACK = LEG + 0.95, SADDLE = BACK + 0.14;
  const BUCK = 1.4, TANTRUM = 2.2, OFF = 3.4;        // buck length, after-dismount fuss, how far Donny hops off
  const BROWN = 0x9b5e34, DARK = 0x3b2416, LEATHER = 0x7a3b1c, RED = 0xe0457b;
  let h = null, rope = null;
  const tmp = new THREE.Vector3(), next = { x: 0, z: 0 };

  function model() {
    const g = new THREE.Group(); G.scene.add(g);
    const body = new THREE.Group(); g.add(body);
    G.box(0.95, 0.95, 2.5, BROWN, 0, LEG, 0, body);
    // neck rises up and forward from the chest; the head hangs off its top, nose a little down
    const neck = new THREE.Group(); neck.position.set(0, BACK - 0.3, -1.0); neck.rotation.x = -0.55; body.add(neck);
    G.box(0.5, 1.25, 0.7, BROWN, 0, 0, 0, neck);
    G.box(0.14, 1.3, 0.3, DARK, 0, 0.05, 0.3, neck); // mane
    const head = new THREE.Group(); head.position.set(0, 1.2, -0.05); head.rotation.x = 0.3; neck.add(head);
    G.box(0.46, 0.5, 0.55, BROWN, 0, -0.25, -0.1, head);
    G.box(0.4, 0.4, 0.6, BROWN, 0, -0.3, -0.6, head);
    G.box(0.42, 0.42, 0.14, 0x6b3f22, 0, -0.31, -0.85, head);   // nose
    G.box(0.14, 0.02, 0.5, 0xffffff, 0, 0.1, -0.6, head);       // white blaze
    G.box(0.44, 0.07, 0.1, RED, 0, -0.05, -0.6, head);          // bridle
    G.box(0.2, 0.12, 0.16, DARK, 0, 0.2, -0.3, head);           // forelock
    for (const sx of [-0.24, 0.24]) G.ball(0.06, 0x222222, sx, 0.08, -0.15, head);
    for (const sx of [-0.14, 0.14]) G.cone(0.08, 0.25, BROWN, sx, 0.25, 0.05, head, 4);
    const tail = new THREE.Group(); tail.position.set(0, BACK - 0.1, 1.25); tail.rotation.x = -0.35; body.add(tail);
    G.box(0.2, 1.1, 0.22, DARK, 0, -1.1, 0, tail);
    // red blanket and a brown saddle with stirrups
    G.box(1.02, 0.5, 1.05, RED, 0, BACK - 0.45, 0.05, body);
    G.box(0.85, 0.12, 0.85, LEATHER, 0, BACK + 0.02, 0.05, body);
    G.box(0.3, 0.2, 0.12, LEATHER, 0, SADDLE - 0.04, -0.38, body);
    G.box(0.6, 0.22, 0.12, LEATHER, 0, SADDLE - 0.04, 0.45, body);
    for (const sx of [-1, 1]) {
      G.box(0.04, 0.4, 0.06, DARK, sx * 0.53, BACK - 0.4, 0.05, body);
      G.box(0.07, 0.06, 0.26, 0xcccccc, sx * 0.55, BACK - 0.43, 0.05, body);
    }
    // legs: front-left, front-right, back-left, back-right
    const legs = [];
    for (const [x, z] of [[-0.28, -0.95], [0.28, -0.95], [-0.28, 0.95], [0.28, 0.95]]) {
      const l = new THREE.Group(); l.position.set(x, LEG + 0.1, z); body.add(l);
      G.box(0.22, LEG - 0.04, 0.24, BROWN, 0, -LEG + 0.04, 0, l);
      if (z < 0) G.box(0.235, 0.28, 0.255, 0xffffff, 0, -LEG + 0.04, 0, l); // white socks
      G.box(0.26, 0.14, 0.28, 0x2b2b2b, 0, -LEG - 0.1, 0, l);
      legs.push(l);
    }
    // where Donny's feet go so he sits right on the saddle (moves with every bounce and buck)
    const rider = new THREE.Object3D(); rider.position.set(0, SADDLE - 0.56, 0.05); body.add(rider);
    return { g, body, neck, head, tail, legs, rider };
  }

  // a sagging rope from the bridle to the fence post (only shown while tied)
  function makeRope() {
    const grp = new THREE.Group(); G.scene.add(grp);
    h.g.updateMatrixWorld(true);
    const a = new THREE.Vector3(0, -0.12, -0.6); h.head.localToWorld(a);
    const b = new THREE.Vector3(POST.x, G.heightAt(POST.x, POST.z) + POST.y, POST.z);
    const mid = a.clone().lerp(b, 0.5); mid.y -= 0.35;
    const seg = (p, q) => {
      const len = p.distanceTo(q);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 5), G.mat(0xd9b47a));
      m.position.copy(p).lerp(q, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
      grp.add(m);
    };
    seg(a, mid); seg(mid, b);
    G.ball(0.07, 0xd9b47a, b.x, b.y, b.z, grp); // the knot
    return grp;
  }

  H.build = function () {
    h = Object.assign(model(), {
      isHorse: true, x: HOME.x, z: HOME.z, y: G.heightAt(HOME.x, HOME.z), yaw: HOME.yaw, wig: 0, speed: 0, r: 1.3,
      state: 'tied', stateT: 0, driver: false, ph: 0, buckT: 0, nextBuck: 12, trail: [], ti: 0,
      unstick: 0, unstickDir: 0, stuckT: 0, chkX: 0, chkZ: 0, lastAvoid: 1, stepSign: 1,
    });
    h.col = { x: h.x, z: h.z, r: 1.2, active: true, top: 2.4 };
    G.dynColliders.push(h.col);
    // extra bumpers for the long head and rump while it stands still (off while ridden, so they never block it)
    h.ends = [{ off: -1.75, x: 0, z: 0, r: 0.6, active: true, top: 3 }, { off: 1.1, x: 0, z: 0, r: 0.8, active: true, top: 2.4 }];
    h.ends.forEach((c) => G.dynColliders.push(c));
    h.use = { x: h.x, z: h.z, r: 3.4, y: 3.4, enabled: () => G.player.state === 'walk' && (h.state === 'tied' || h.state === 'wait'), use: mount };
    G.interactables.push(h.use);
    pose(0, 0);
    rope = makeRope();
    H.h = h; // handy for testing in the console
  };

  function mount() {
    const P = G.player;
    P.state = 'drive'; P.vehicle = h; P.pose = 'saddle'; P.speed = 0;
    h.driver = true; h.state = 'ridden'; h.speed = 0; h.wig = 0; h.unstick = 0; h.stuckT = 0;
    h.nextBuck = 8 + Math.random() * 6;
    // remember the way, so it can find its way back to the post afterwards
    h.trail = [{ x: HOME.x, z: HOME.z }];
    if (Math.hypot(h.x - HOME.x, h.z - HOME.z) > 1) h.trail.push({ x: h.x, z: h.z });
    rope.visible = false;
    G.audio.play('neigh');
    G.cameraRig.soft();
  }

  H.dismount = function (silent) {
    const P = G.player;
    h.driver = false; h.speed = 0; h.buckT = 0;
    P.vehicle = null; P.state = 'walk'; P.pose = 'stand'; P.seatPitch = 0; P.whee = false;
    // hop off well to the side, clear of hooves, head and tail
    const right = { x: Math.cos(h.yaw), z: -Math.sin(h.yaw) }, fwd = { x: -Math.sin(h.yaw), z: -Math.cos(h.yaw) };
    const tries = [[-right.x * OFF, -right.z * OFF], [right.x * OFF, right.z * OFF], [-fwd.x * (OFF + 1), -fwd.z * (OFF + 1)], [fwd.x * (OFF + 1), fwd.z * (OFF + 1)]];
    let spot = null;
    for (const [ox, oz] of tries) if (G.isFree(h.x + ox, h.z + oz, 0.55)) { spot = { x: h.x + ox, z: h.z + oz }; break; }
    if (!spot) spot = G.findFree(h.x - right.x * OFF, h.z - right.z * OFF, 0.55);
    P.teleport(spot.x, spot.z, h.yaw);
    G.cameraRig.soft();
    if (!silent) G.audio.play('pop');
    h.state = 'tantrum'; h.stateT = 0;
    G.audio.play('neigh');
  };

  // pitch for one buck: rear up on the back legs, then kick the back legs up
  const buckPitch = (f) => (f < 0.45 ? 0.6 * Math.sin((f / 0.45) * Math.PI) : -0.38 * Math.sin(((f - 0.45) / 0.55) * Math.PI));

  function ride(dt) {
    const P = G.player, I = G.input;
    let fwdIn = I.fwdAxis();
    let steer = I.turnAxis();
    // a buck every so often: it stops for a moment, rears and kicks, and Donny laughs and holds on
    if (h.buckT > 0) {
      h.buckT -= dt; fwdIn = 0; steer = 0;
      if (h.buckT <= 0) { P.whee = false; G.audio.play('giggle'); }
    } else {
      h.nextBuck -= dt;
      if (h.nextBuck <= 0) { h.buckT = BUCK; h.nextBuck = 10 + Math.random() * 10; P.whee = true; G.audio.play('neigh'); }
    }
    if (h.unstick > 0) { h.unstick -= dt; fwdIn = h.unstickDir; steer = h.lastAvoid || 1; }
    const target = fwdIn > 0 ? (I.isDown('run') ? GALLOP : TROT) * fwdIn : fwdIn * 2.5;
    h.speed += (target - h.speed) * G.damp(fwdIn ? 1.8 : 3, dt);
    const turnRate = 1.7 * Math.min(1, Math.abs(h.speed) / 3 + 0.4);
    let fx = -Math.sin(h.yaw), fz = -Math.cos(h.yaw);
    h.yaw += (steer * turnRate + G.vehicles.avoidSteer(h, fx, fz) * 1.8) * dt;
    fx = -Math.sin(h.yaw); fz = -Math.cos(h.yaw);
    next.x = h.x + fx * h.speed * dt; next.z = h.z + fz * h.speed * dt;
    let bumped = G.resolve(next, h.r, h.y, 1.5, h.col) > 0;
    const r = Math.hypot(next.x, next.z), lim = G.SEA_R + 2;
    if (r > lim) { next.x *= lim / r; next.z *= lim / r; bumped = true; }
    if (G.heightAt(next.x, next.z) - h.y > 0.9) { next.x = h.x; next.z = h.z; bumped = true; }
    const want = h.speed * dt;
    const progress = Math.abs(want) > 1e-4 ? ((next.x - h.x) * fx + (next.z - h.z) * fz) / want : 1;
    if (bumped && Math.abs(h.speed) > 2.5 && progress < 0.35) { G.audio.play('boing'); h.speed *= -0.35; }
    h.x = next.x; h.z = next.z;
    // never stuck: pushing without getting anywhere backs up and turns away by itself
    if (fwdIn !== 0 && h.unstick <= 0) {
      if (h.stuckT === 0) { h.chkX = h.x; h.chkZ = h.z; }
      h.stuckT += dt;
      if (h.stuckT > 1.2) {
        if (Math.hypot(h.x - h.chkX, h.z - h.chkZ) < 2) { h.unstick = 1.1; h.unstickDir = -Math.sign(fwdIn); G.audio.play('giggle'); }
        h.stuckT = 0;
      }
    } else h.stuckT = 0;
    // breadcrumbs for the way home (loops are snipped off so the way back is short)
    const last = h.trail[h.trail.length - 1];
    if (Math.hypot(h.x - last.x, h.z - last.z) > 1.5) {
      for (let i = 0; i < h.trail.length - 4; i++) {
        if (Math.hypot(h.x - h.trail[i].x, h.z - h.trail[i].z) < 2) { h.trail.length = i + 1; break; }
      }
      h.trail.push({ x: h.x, z: h.z });
    }
    if (G.isWater(h.x, h.z) && Math.abs(h.speed) > 2 && Math.random() < dt * 8) G.fx.burst(h.x, 0.3, h.z, [0xbfeaff, 0xffffff], 4, 3);
    if (I.wasPressed('jump')) { I.consume('jump'); G.audio.play('neigh'); }
    if (I.wasPressed('use')) { I.consume('use'); H.dismount(); }
  }

  // gallop back along the breadcrumbs, swerving well around Donny
  function goHome(dt) {
    const P = G.player;
    const fromDonny = (p) => Math.hypot(p.x - P.pos.x, p.z - P.pos.z);
    let tgt = h.trail[h.ti];
    // skip crumbs already reached, and any Donny is standing on
    while (h.ti > 0 && (Math.hypot(tgt.x - h.x, tgt.z - h.z) < 1.5 || fromDonny(tgt) < 3)) tgt = h.trail[--h.ti];
    const dx = tgt.x - h.x, dz = tgt.z - h.z, d = Math.hypot(dx, dz);
    // Donny standing at the post: wait nearby (still rideable) until he steps away
    if (h.ti === 0 && fromDonny(HOME) < 4 && d < 8) { h.state = 'wait'; h.speed = 0; h.col.active = true; return; }
    if (h.ti === 0 && d < 0.3) {
      h.x = HOME.x; h.z = HOME.z; h.speed = 0; h.state = 'tied'; h.col.active = true; rope.visible = true;
      G.audio.play('snort');
      return;
    }
    let ux = dx / (d || 1), uz = dz / (d || 1);
    // Donny close by and not behind: swerve sideways round him, always still moving on along the way home
    const px = P.pos.x - h.x, pz = P.pos.z - h.z, pd = Math.hypot(px, pz) || 1;
    if (pd < 6.5 && px * ux + pz * uz > -1.5) {
      const lx = -uz, lz = ux; // the horse's left
      const away = px * lx + pz * lz > 0 ? -1 : 1, k = ((6.5 - pd) / 6.5) * 3;
      ux += lx * away * k; uz += lz * away * k;
      const n = Math.hypot(ux, uz); ux /= n; uz /= n;
    }
    const want = h.ti === 0 ? Math.min(HOMEWARD, 1.5 + d * 1.5) : HOMEWARD;
    h.speed += (want - h.speed) * G.damp(4, dt);
    const step = h.ti === 0 ? Math.min(h.speed * dt, d) : h.speed * dt;
    h.x += ux * step; h.z += uz * step;
    h.yaw += G.angDiff(h.yaw, Math.atan2(-ux, -uz)) * G.damp(14, dt);
  }

  function pose(dt, t) {
    let pitch = 0, lift = 0, roll = 0;
    const sp = Math.abs(h.speed), gallop = sp > 9;
    h.ph += dt * sp * 2.4;
    const amp = Math.min(1, sp / 3) * (gallop ? 0.8 : 0.55);
    const s = Math.sin(h.ph);
    const legA = [s, -s, -s, s].map((v) => v * amp);
    if (gallop) { const s2 = Math.sin(h.ph + 1.6); legA[0] = legA[1] = s * amp; legA[2] = legA[3] = s2 * amp; pitch = s * 0.06; }
    lift = Math.abs(s) * 0.08 * Math.min(1, sp / 3);
    if (sp > 1 && Math.sign(s) !== h.stepSign) { h.stepSign = Math.sign(s); G.audio.play('clop'); }
    // bucks (while ridden) and the after-dismount fuss
    let f = -1;
    if (h.state === 'ridden' && h.buckT > 0) f = 1 - h.buckT / BUCK;
    if (h.state === 'tantrum') f = (h.stateT % 1.1) / 1.1;
    if (f >= 0) {
      pitch = buckPitch(f);
      if (pitch > 0.15) { legA[0] = 0.8 + Math.sin(t * 18) * 0.5; legA[1] = 0.8 - Math.sin(t * 18) * 0.5; } // front hooves paw the air
      if (pitch < -0.05) legA[2] = legA[3] = -1.1 * (-pitch / 0.38);                               // back legs kick out
    }
    lift += 1.05 * Math.abs(Math.sin(pitch));
    if (h.state === 'tantrum') lift += Math.abs(Math.sin(h.stateT * 6)) * 0.25;
    h.legs.forEach((l, i) => (l.rotation.x = legA[i]));
    h.neck.rotation.x = -0.55 + (sp > 1 ? Math.sin(h.ph * 2) * 0.06 : Math.sin(t * 0.8) * 0.03) + (pitch > 0.15 ? 0.3 : 0);
    h.tail.rotation.z = Math.sin(t * (sp > 1 || f >= 0 ? 9 : 2.3)) * 0.3;
    h.tail.rotation.x = -0.35 - Math.min(0.6, sp * 0.05);
    h.g.position.set(h.x, h.y, h.z);
    h.g.rotation.y = h.yaw + h.wig;
    h.body.position.y = lift;
    h.body.rotation.x = pitch;
    h.body.rotation.z = roll;
    return pitch;
  }

  H.update = function (dt, t) {
    if (!h) return;
    const P = G.player;
    h.stateT += dt;
    if (h.state === 'ridden' && P.vehicle === h) ride(dt);
    else if (h.state === 'tantrum') {
      h.speed = 0;
      h.wig = Math.sin(h.stateT * 7) * 0.45; // bucks about on the spot, swinging side to side
      if (h.stateT > 1.1 && h.stateT - dt <= 1.1) G.audio.play('snort');
      const close = Math.hypot(P.pos.x - h.x, P.pos.z - h.z) < 6 && h.stateT > 0.3; // Donny comes over: bolt now
      if (h.stateT > TANTRUM || close) { h.wig = 0; h.state = 'home'; h.ti = h.trail.length - 1; h.col.active = false; h.speed = HOMEWARD; G.audio.play('neigh'); }
    } else if (h.state === 'home') goHome(dt);
    else if (h.state === 'wait') {
      if (Math.hypot(P.pos.x - HOME.x, P.pos.z - HOME.z) > 5) { h.state = 'home'; h.col.active = false; }
    } else if (h.state === 'tied') {
      h.yaw += G.angDiff(h.yaw, HOME.yaw) * G.damp(4, dt);
    }
    if (h.state !== 'ridden' && h.state !== 'home') h.speed *= 1 - G.damp(4, dt);
    if (!isFinite(h.x) || !isFinite(h.z)) { h.x = HOME.x; h.z = HOME.z; h.state = 'tied'; h.col.active = true; rope.visible = true; }
    h.y += (G.heightAt(h.x, h.z) - h.y) * G.damp(10, dt);
    const pitch = pose(dt, t);
    h.col.x = h.x; h.col.z = h.z;
    const still = h.state === 'tied' || h.state === 'wait' || h.state === 'tantrum';
    for (const c of h.ends) { c.active = still; c.x = h.x + Math.sin(h.yaw) * c.off; c.z = h.z + Math.cos(h.yaw) * c.off; }
    h.use.x = h.x; h.use.z = h.z;
    // Donny rides in the saddle: placed after the horse moves, before Donny draws, so no lag or jitter
    if (h.state === 'ridden' && P.vehicle === h) {
      h.g.updateMatrixWorld(true);
      h.rider.getWorldPosition(tmp);
      P.pos.copy(tmp); P.yaw = h.yaw; P.seatPitch = pitch;
    }
  };
})(window.G);
