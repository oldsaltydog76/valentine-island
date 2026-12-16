// Donny's Life - Donny: wobbly model, simple tank controls, jump, never-get-stuck rules.
(function (G) {
  'use strict';
  const WALK = 4.0, RUN = 6.5, BACK = 2.2, TURN = 2.3, GRAV = 18, JUMP = 7.8, RADIUS = 0.5;
  // feet sit this far above the physics ground: plain grass has paths/plaza decals up to 0.085 high,
  // walkable surfaces (platforms, ramps, mounds) are drawn flush with their walk line
  const LIFT_GROUND = 0.09, LIFT_SURF = 0.01;
  const footLift = (x, z) => (G.groundAt(x, z).s ? LIFT_SURF : LIFT_GROUND);

  const P = (G.player = {
    pos: new THREE.Vector3(G.SPAWN.x, 0, G.SPAWN.z),
    yaw: G.SPAWN.yaw, vy: 0, speed: 0, turnVel: 0,
    grounded: true, coyote: 0, jumpBuf: 0,
    state: 'walk', vehicle: null, ride: null, pose: 'stand',
    seatPitch: 0, whee: false, // riding the horse: tilt with its bucks, arms up for a buck
    vx: 0, vz: 0, // horizontal velocity (for kicking balls)
    idle: 0, inWater: false,
    lands: 0, // counts landings from a jump (farm animals startle at a stomp)
  });

  // ---------- model ----------
  let root, body, head, armL, armR, legL, legR, visY = 0, squash = 0, walkPh = 0, armLag = 0, liftVis = LIFT_GROUND, visOff = 0;
  const shoes = [], shoeCorners = [];
  const skin = 0xffd2a6, shirt = 0xff6fa3, shorts = 0x9d5fd8, capC = 0xc77dff;
  function limb(r, len, color, parent, x, y) {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0); parent.add(pivot);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 8), G.mat(color));
    m.position.y = -(len / 2 + r * 0.6); m.castShadow = true; pivot.add(m);
    return pivot;
  }
  P.build = function () {
    root = new THREE.Group(); G.scene.add(root);
    root.rotation.order = 'YXZ'; // so a saddle tilt follows the horse's own body
    body = new THREE.Group(); root.add(body);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.35, 6, 12), G.mat(shirt));
    torso.position.y = 1.0; torso.castShadow = true; body.add(torso);
    const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.42, 0.28, 14), G.mat(shorts));
    belly.position.y = 0.68; belly.castShadow = true; body.add(belly);
    // a star on the shirt
    const star = G.iconTexture((ctx, s) => G.drawStar(ctx, s / 2, s / 2, s * 0.42, '#ffd23f'), 64);
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshLambertMaterial({ map: star, transparent: true }));
    badge.position.set(0, 1.05, -0.43); badge.rotation.y = Math.PI; body.add(badge);

    head = new THREE.Group(); head.position.y = 1.72; body.add(head);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.43, 18, 14), G.mat(skin));
    skull.castShadow = true; head.add(skull);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), G.mat(0x222222));
      eye.position.set(sx * 0.15, 0.06, -0.38); head.add(eye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), G.mat(0xffffff));
      glint.position.set(sx * 0.15 + 0.025, 0.09, -0.445); head.add(glint);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), G.mat(0xff9aa2));
      cheek.scale.set(1, 0.6, 0.4); cheek.position.set(sx * 0.27, -0.08, -0.33); head.add(cheek);
    }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 14, Math.PI), G.mat(0x8a2a2a));
    smile.position.set(0, -0.08, -0.4); smile.rotation.z = Math.PI; head.add(smile);
    // cap
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 10, 0, G.TAU, 0, Math.PI / 2), G.mat(capC));
    cap.position.y = 0.06; cap.castShadow = true; head.add(cap);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 14, 1, false, -Math.PI / 2, Math.PI), G.mat(capC));
    brim.position.set(0, 0.1, -0.3); brim.scale.set(1, 1, 0.9); head.add(brim);

    armL = limb(0.11, 0.38, shirt, body, -0.5, 1.28);
    armR = limb(0.11, 0.38, shirt, body, 0.5, 1.28);
    for (const a of [armL, armR]) {
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), G.mat(skin));
      hand.position.y = -0.68; a.add(hand);
    }
    legL = limb(0.14, 0.28, skin, body, -0.2, 0.58);
    legR = limb(0.14, 0.28, skin, body, 0.2, 0.58);
    for (const l of [legL, legR]) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.38), G.mat(0xffffff));
      shoe.position.set(0, -0.5, -0.06); shoe.castShadow = true; l.add(shoe); // sole at Donny's origin
      shoes.push(shoe);
    }
    for (const sx of [-0.13, 0.13]) for (const sy of [-0.08, 0.08]) for (const sz of [-0.19, 0.19]) shoeCorners.push(new THREE.Vector3(sx, sy, sz));
    // soft round shadow so he's easy to see when jumping
    // (drawn just above every ground decal and pulled towards the camera, so it never flickers)
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
    blob.rotation.x = -Math.PI / 2; blob.renderOrder = 1; G.scene.add(blob); P.blob = blob;
    P.root = root;
  };

  // ---------- helpers ----------
  P.forward = () => ({ x: -Math.sin(P.yaw), z: -Math.cos(P.yaw) });
  P.teleport = function (x, z, yaw) {
    const f = G.findFree(x, z, RADIUS);
    P.pos.set(f.x, G.heightAt(f.x, f.z), f.z);
    if (yaw !== undefined) P.yaw = yaw;
    P.vy = 0; P.speed = 0; P.grounded = true; visY = P.pos.y; visOff = 0; liftVis = footLift(P.pos.x, P.pos.z);
    if (G.cameraRig) G.cameraRig.snap();
  };
  P.goHome = function () {
    if (P.state === 'drive' && P.vehicle) G.vehicles.exit(true);
    if (P.state === 'ride' && P.ride && P.ride.cancel) P.ride.cancel();
    P.state = 'walk'; P.ride = null; P.vehicle = null; P.pose = 'stand';
    root.visible = true;
    P.teleport(G.SPAWN.x, G.SPAWN.z, G.SPAWN.yaw);
    G.audio.play('pop');
  };
  // scripted rides (slide, swing, ferris wheel, train...). ride.update(dt) returns false when finished.
  P.startRide = function (ride) {
    P.state = 'ride'; P.ride = ride; P.speed = 0; P.vy = 0;
  };
  P.endRide = function (x, z, yaw) {
    P.state = 'walk'; P.ride = null; P.pose = 'stand';
    P.teleport(x, z, yaw);
    if (G.cameraRig) G.cameraRig.soft();
  };

  // what the camera should follow
  const camT = { x: 0, y: 0, z: 0, yaw: 0, dist: 7, height: 3.6 };
  P.camTarget = function () {
    if (P.state === 'drive' && P.vehicle) {
      const v = P.vehicle;
      camT.x = v.x; camT.y = v.y; camT.z = v.z; camT.yaw = v.yaw; camT.dist = 9.5; camT.height = 4.6;
    } else {
      camT.x = P.pos.x; camT.y = visY; camT.z = P.pos.z; camT.yaw = P.yaw;
      camT.dist = (P.ride && P.ride.camDist) || 7; camT.height = (P.ride && P.ride.camHeight) || 3.6;
      if (P.ride && P.ride.camYaw !== undefined) camT.yaw = P.ride.camYaw;
    }
    return camT;
  };

  // ---------- update ----------
  let pushTime = 0, autoTurn = 0, stepT = 0;
  const next = { x: 0, z: 0 };
  P.update = function (dt) {
    const I = G.input;
    if (P.state === 'ride') {
      const going = P.ride.update(dt);
      if (going === false && P.state === 'ride') {
        const e = P.ride.exit || { x: P.pos.x, z: P.pos.z, yaw: P.yaw };
        if (P.ride.onEnd) P.ride.onEnd();
        P.endRide(e.x, e.z, e.yaw);
      }
      visY = P.pos.y;
      animate(dt, 0);
      place();
      return;
    }
    if (P.state === 'drive') {
      // the vehicle module moves us; we just sit in the seat
      visY = P.pos.y;
      animate(dt, 0);
      place();
      return;
    }

    // --- turning (smooth start/stop) ---
    let turnIn = I.turnAxis();
    if (autoTurn > 0) { turnIn = 1.4; autoTurn -= dt; }
    P.turnVel += (turnIn * TURN - P.turnVel) * G.damp(10, dt);
    P.yaw += P.turnVel * dt;

    // --- walking ---
    const fwdIn = I.fwdAxis(); // -1..1 (the stick can push part way)
    const target = fwdIn > 0 ? (I.isDown('run') ? RUN : WALK) * fwdIn : fwdIn * BACK; // Shift / run button (still slower than the horse)
    P.speed += (target * (P.inWater ? 0.8 : 1) - P.speed) * G.damp(8, dt);
    const f = P.forward();
    next.x = P.pos.x + f.x * P.speed * dt;
    next.z = P.pos.z + f.z * P.speed * dt;
    G.resolve(next, RADIUS, P.pos.y);
    // soft invisible wall at the island edge
    const r = Math.hypot(next.x, next.z);
    if (r > G.WALL_R) { next.x *= G.WALL_R / r; next.z *= G.WALL_R / r; }
    // don't pop up onto tall platforms from the side (use the ramps)
    let gh = G.groundAt(next.x, next.z).h;
    if (gh - P.pos.y > 1.0) {
      const gx = G.heightAt(next.x, P.pos.z), gz = G.heightAt(P.pos.x, next.z);
      if (gx - P.pos.y <= 1.0) next.z = P.pos.z;
      else if (gz - P.pos.y <= 1.0) next.x = P.pos.x;
      else { next.x = P.pos.x; next.z = P.pos.z; }
    }
    const moved = Math.hypot(next.x - P.pos.x, next.z - P.pos.z);
    P.vx = (next.x - P.pos.x) / Math.max(dt, 1e-4);
    P.vz = (next.z - P.pos.z) / Math.max(dt, 1e-4);
    P.pos.x = next.x; P.pos.z = next.z;

    // --- stuck helper: pushing into something without getting anywhere for ~2.5s
    //     -> Donny turns round by himself so he can walk away ---
    if (fwdIn !== 0 && autoTurn <= 0 && moved < Math.abs(P.speed) * dt * 0.3) {
      pushTime += dt;
      if (pushTime > 2.5) { autoTurn = (Math.PI / (TURN * 1.4)) * 0.9; pushTime = 0; G.audio.play('giggle'); }
    } else pushTime = Math.max(0, pushTime - dt * 2);

    // --- jumping & gravity (floaty, forgiving) ---
    const prevY = P.pos.y, wasGrounded = P.grounded;
    if (I.wasPressed('jump')) P.jumpBuf = 0.18;
    P.jumpBuf -= dt; P.coyote -= dt;
    const g = G.groundAt(P.pos.x, P.pos.z);
    if (P.jumpBuf > 0 && (P.grounded || P.coyote > 0)) {
      P.vy = JUMP; P.grounded = false; P.jumpBuf = 0; P.coyote = 0;
      G.audio.play('jump'); squash = -0.6;
    }
    if (!P.grounded) P.vy -= GRAV * dt;
    P.pos.y += P.vy * dt;
    if (P.pos.y <= g.h) {
      if (g.s && g.s.bounce && P.vy <= 0.01) {
        // trampolines, mushrooms, bouncy castle
        P.pos.y = g.h; P.vy = g.s.bounce; P.grounded = false;
        G.audio.play(g.s.bounce > 10 ? 'bigBoing' : 'boing'); squash = 1;
        if (g.s.onBounce) g.s.onBounce();
      } else {
        if (!P.grounded && P.vy < -4) { G.audio.play('land'); squash = Math.min(1, -P.vy / 12); P.lands++; }
        P.pos.y = g.h; P.vy = 0; P.grounded = true; P.coyote = 0.15;
      }
    } else if (P.grounded) {
      if (P.pos.y - g.h < 0.7 && !(g.s && g.s.bounce)) { P.pos.y = g.h; } // stepping down
      else { P.grounded = false; P.vy = 0; P.coyote = 0.15; }
    }

    // --- safety nets ---
    if (!isFinite(P.pos.x) || !isFinite(P.pos.z) || !isFinite(P.pos.y) || P.pos.y < -5) P.goHome();

    // --- water splashes ---
    P.inWater = G.isWater(P.pos.x, P.pos.z) && P.pos.y < 0.6;
    const moving = Math.abs(P.speed) > 0.5 && P.grounded;
    stepT -= dt * Math.abs(P.speed);
    if (moving && stepT <= 0) {
      stepT = 1.3;
      if (P.inWater) { G.audio.play('splash'); G.fx.burst(P.pos.x, 0.3, P.pos.z, [0xbfeaff, 0xffffff], 6, 2.5); }
      else G.audio.play('step');
    }

    P.idle = (fwdIn === 0 && turnIn === 0 && P.grounded) ? P.idle + dt : 0;
    // visY follows the ground exactly on slopes; only a sudden drop (stepping off a platform)
    // is eased, and he is never drawn below the ground
    const dy = P.pos.y - prevY;
    if (P.grounded && wasGrounded && dy < -0.15) visOff -= dy;
    visOff *= 1 - G.damp(18, dt);
    if (visOff < 0.001 || visOff > 2) visOff = 0;
    visY = P.pos.y + visOff;
    liftVis += (footLift(P.pos.x, P.pos.z) - liftVis) * G.damp(12, dt);
    animate(dt, P.speed);
    place(true);
  };

  const cw = new THREE.Vector3();
  function place(walking) {
    root.position.set(P.pos.x, visY + (walking ? liftVis : 0), P.pos.z);
    root.rotation.y = P.yaw;
    root.rotation.x = P.state === 'drive' ? P.seatPitch : 0;
    if (walking && P.grounded) plantFeet();
    const gh = G.heightAt(P.pos.x, P.pos.z);
    P.blob.position.set(P.pos.x, gh + Math.max(0.02, liftVis - 0.005), P.pos.z);
    const k = G.clamp(1 - (visY - gh) / 6, 0.3, 1);
    P.blob.scale.setScalar(k); P.blob.visible = root.visible && P.state !== 'drive';
  }

  // Feet on the ground without jitter:
  // 1) the body is lifted just enough that no shoe corner goes below the ground level under
  //    Donny's middle (covers mid-stride toe dip, lean, roll, squash and the idle dance);
  // 2) each leg then slides up (or a little down on downhill slopes) to meet the ground
  //    under its own foot, like bending a knee - so slopes and edges never swallow a foot.
  const LEG_Y = 0.58, low = [0, 0], lowX = [0, 0], lowZ = [0, 0];
  function lowestCorners() {
    root.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) {
      let ly = 1e9;
      for (const c of shoeCorners) {
        cw.copy(c).applyMatrix4(shoes[i].matrixWorld);
        if (cw.y < ly) { ly = cw.y; lowX[i] = cw.x; lowZ[i] = cw.z; }
      }
      low[i] = ly;
    }
  }
  function plantFeet() {
    lowestCorners();
    const centre = G.heightAt(P.pos.x, P.pos.z);
    const base = centre + liftVis;
    const need = Math.max(0, base - low[0], base - low[1]);
    root.position.y += need;
    const legs = [legL, legR], sy = body.scale.y || 1;
    for (let i = 0; i < 2; i++) {
      const fg = G.heightAt(lowX[i], lowZ[i]);
      const target = fg + footLift(lowX[i], lowZ[i]);
      const drop = Math.max(0, centre - fg); // ground falls away under this foot
      const adj = G.clamp(target - (low[i] + need), -Math.min(0.12, drop), 0.4);
      legs[i].position.y = LEG_Y + adj / sy;
    }
    root.updateMatrixWorld(true);
  }

  // procedural wobble animation
  let time = 0;
  function animate(dt, speed) {
    time += dt;
    const sp = Math.abs(speed);
    walkPh += dt * (2.2 + sp * 2.1) * (sp > 0.2 ? 1 : 0);
    squash += (0 - squash) * G.damp(7, dt);
    const sq = squash > 0 ? squash * 0.35 : squash * 0.2;
    body.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
    const pose = P.state === 'walk' ? (P.grounded ? 'stand' : 'air') : P.pose;
    let swing = Math.sin(walkPh) * Math.min(1, sp / 3);
    let armA = -swing * 0.9, armB = swing * 0.9, legA = swing * 0.8, legB = -swing * 0.8;
    let bob = Math.abs(Math.sin(walkPh)) * 0.1 * Math.min(1, sp / 2);
    let roll = Math.sin(walkPh) * 0.08 * Math.min(1, sp / 2);
    let lean = -speed * 0.025;
    let armOut = 0.12;
    if (pose === 'air') { armOut = 1.6 + Math.sin(time * 14) * 0.2; legA = 0.4; legB = -0.3; }
    if (pose === 'sit') { legA = legB = 1.4; armA = armB = 0.6; armOut = 0.2; bob = 0; roll = Math.sin(time * 3) * 0.04; lean = 0; }
    if (pose === 'saddle') { legA = legB = 0.35; armA = armB = P.whee ? 2.7 + Math.sin(time * 10) * 0.3 : 0.9; armOut = P.whee ? 0.5 : 0.15; bob = 0; roll = 0; lean = 0; }
    if (pose === 'slide') { legA = legB = 1.3; armA = armB = 0; armOut = 2.4; bob = 0; lean = 0.15; }
    if (pose === 'swing') { legA = legB = 1.2 + Math.sin(time * 2.4) * 0.4; armA = armB = 2.8; armOut = 0.1; bob = 0; lean = 0; }
    if (pose === 'wave') { armB = 2.8 + Math.sin(time * 10) * 0.3; armOut = 0.2; }
    if (pose === 'stand' && P.idle > 6) {
      // wiggle dance when left alone
      const d = time * 6;
      roll = Math.sin(d) * 0.18; bob = Math.abs(Math.sin(d)) * 0.12;
      armA = 2.4 + Math.sin(d) * 0.5; armB = 2.4 - Math.sin(d) * 0.5; armOut = 0.5;
    }
    // floppy arms lag a little behind
    armLag += (P.turnVel * 0.15 - armLag) * G.damp(6, dt);
    body.position.y = bob;
    body.rotation.z = roll + armLag * 0.3;
    body.rotation.x = lean;
    head.rotation.z = -roll * 0.6 + Math.sin(time * 1.7) * 0.04;
    head.rotation.x = 0;
    armL.rotation.x = armA; armR.rotation.x = armB;
    armL.rotation.z = -armOut - armLag; armR.rotation.z = armOut - armLag;
    legL.rotation.x = legA; legR.rotation.x = legB;
    legL.rotation.z = pose === 'saddle' ? -0.7 : 0; legR.rotation.z = -legL.rotation.z; // astride the horse
    legL.position.y = legR.position.y = LEG_Y;
  }
})(window.G);
