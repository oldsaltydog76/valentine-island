// Valentine Island - the Valentine attractions from the first prototype, rebuilt on Donny's engine:
// a petting zoo (bunny, sheep, pig), cupids flying over the forest, a carnival with butterfly
// flyers and a swinging boat, and the heart balloon tour around the whole island.
(function (G) {
  'use strict';
  const VAL = (G.valentine = {});
  const ROSE = 0xff4f8b, PINK = 0xff7eb6, LILAC = 0xc77dff, CREAM = 0xfff4f8;

  // a chunky 3D heart, shared by everything
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.62);
  heartShape.bezierCurveTo(-0.15, -0.42, -0.72, -0.04, -0.72, 0.34);
  heartShape.bezierCurveTo(-0.72, 0.84, -0.08, 0.88, 0, 0.42);
  heartShape.bezierCurveTo(0.08, 0.88, 0.72, 0.84, 0.72, 0.34);
  heartShape.bezierCurveTo(0.72, -0.04, 0.15, -0.42, 0, -0.62);
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2 });
  heartGeo.center();
  function heart(color, parent, x, y, z, s) {
    const m = new THREE.Mesh(heartGeo, G.mat(color));
    m.position.set(x, y, z); m.scale.setScalar(s || 1); m.castShadow = true;
    parent.add(m);
    return m;
  }

  // a free spot near the wanted place, and its ground height
  function spot(x, z, r) { return G.findFree(x, z, r || 1); }

  // a scripted ride that moves Donny with place(progress); it ends after `duration` seconds
  function timedRide(duration, place, exit, onEnd, cam) {
    const P = G.player;
    let t = 0;
    const ride = Object.assign({
      exit, onEnd,
      camDist: 10, camHeight: 4,
      update(dt) {
        t += dt;
        const k = Math.min(1, t / duration);
        P.pose = 'sit';
        place(k, P);
        return t < duration;
      },
      cancel() { t = duration; },
    }, cam || {});
    P.startRide(ride);
    return ride;
  }

  // ---------- petting zoo ----------
  function animal(name, x, z, body, headC, kind) {
    const r = kind === 'rabbit' ? 0.7 : 0.85;
    const root = G.group(x, z, 0);
    root.position.y = G.heightAt(x, z);
    const b = G.ball(r, body, 0, 0.95, 0, root);
    if (kind === 'sheep') b.scale.set(r * 1.25, r * 0.82, r * 0.9);
    else b.scale.set(r, r * 0.85, r * 0.9);
    const head = G.ball(kind === 'rabbit' ? 0.47 : 0.43, headC, 0, 1.55, -0.65, root);
    const legs = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      legs.push(G.cyl(0.11, 0.14, 0.48, kind === 'pig' ? 0xe79b9d : 0x73533e, sx * 0.42, 0, sz * 0.3, root, 8));
    }
    if (kind === 'rabbit') {
      for (const sx of [-1, 1]) {
        const ear = G.ball(0.14, body, sx * 0.2, 2.15, -0.7, root);
        ear.scale.set(0.1, 0.31, 0.077);
        ear.rotation.z = sx * -0.16;
      }
    }
    if (kind === 'pig') {
      const snout = G.ball(0.22, 0xf4a8a6, 0, 1.43, -1.02, root);
      snout.scale.set(0.26, 0.16, 0.1);
    }
    for (const sx of [-1, 1]) G.ball(0.055, 0x332a32, sx * 0.16, 1.64, -1.04, root);

    let happy = 0;
    G.onUpdate((dt, time) => {
      happy = Math.max(0, happy - dt);
      root.position.y = G.heightAt(x, z) + (happy > 0 ? Math.abs(Math.sin(time * 13)) * 0.32 : Math.sin(time * 2 + x) * 0.035);
      b.rotation.z = happy > 0 ? Math.sin(time * 13) * 0.12 : 0;
      head.rotation.x = happy > 0 ? Math.sin(time * 13) * 0.12 : 0;
      legs.forEach((leg, i) => { leg.rotation.x = happy > 0 ? Math.sin(time * 13 + i) * 0.25 : 0; });
    }, x, z, 90);
    G.addUsable({
      x, z, r: 3.2, label: `Pet the ${name}`,
      use() {
        happy = 1.8;
        G.fx.burst(x, 2.2, z, [PINK, 0xffffff], 10, 3, { glow: true });
        G.audio.play('giggle');
      },
    });
  }

  // ---------- cupids over the forest ----------
  function cupid(cx, cz, phase) {
    const root = G.group(0, 0, 0);
    G.ball(0.27, 0xffe0c2, 0, 4.2, 0, root);
    const body = G.ball(0.38, CREAM, 0, 3.64, 0, root);
    body.scale.set(0.29, 0.46, 0.27);
    for (const sx of [-1, 1]) G.ball(0.055, 0x382b39, sx * 0.1, 4.22, -0.23, root);
    const wings = [];
    for (const side of [-1, 1]) {
      const w = G.ball(0.34, 0xffffff, side * 0.42, 3.78, 0.12, root);
      w.scale.set(0.51, 0.24, 0.1);
      w.rotation.z = side * 0.35;
      wings.push(w);
    }
    heart(0xf06b9c, root, 0, 3.68, -0.46, 0.28);
    G.onUpdate((dt, time) => {
      root.position.set(cx + Math.sin(time * 0.7 + phase) * 2, Math.sin(time * 2.2 + phase) * 0.55, cz + Math.cos(time * 0.55 + phase) * 1.7);
      root.rotation.y = Math.sin(time * 0.45 + phase) * 0.35;
      wings[0].rotation.z = Math.sin(time * 8 + phase) * 0.55 - 0.2;
      wings[1].rotation.z = -Math.sin(time * 8 + phase) * 0.55 + 0.2;
    }, cx, cz, 90);
  }

  // ---------- carnival: butterfly flyers ----------
  function flyerRide(x, z) {
    const g = G.group(x, z, 0);
    G.cyl(0.38, 0.62, 7, 0xc9859f, 0, 0, 0, g, 12);
    G.cyl(0.45, 0.45, 0.45, 0xf6cc50, 0, 6.7, 0, g);
    const rotating = new THREE.Group();
    rotating.position.y = 6.4;
    g.add(rotating);
    G.cyl(5.3, 5.3, 0.35, 0xf4a4c6, 0, 5.9, 0, g, 24);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2;
      const arm = G.box(0.22, 0.18, 4.4, i % 2 ? 0xf6d361 : 0x8acb77, Math.sin(a) * 2.3, 0, Math.cos(a) * 2.3, rotating);
      arm.rotation.y = a;
      const seat = new THREE.Group();
      seat.position.set(Math.sin(a) * 4.3, -2.6, Math.cos(a) * 4.3);
      rotating.add(seat);
      G.box(1.05, 0.65, 0.85, i % 2 ? 0x8acb77 : 0xf6d361, 0, 0, 0, seat);
      heart(i % 2 ? CREAM : 0xf06b9c, seat, 0, 0.48, -0.48, 0.28);
    }
    G.onUpdate((dt, time) => { rotating.rotation.y = time * 0.38; }, x, z, 90);
    G.addUsable({
      x, z, r: 7, label: 'Ride the butterfly flyers',
      use() {
        timedRide(10, (k, P) => {
          const a = k * Math.PI * 4;
          P.pos.set(x + Math.cos(a) * 4.3, 3.9 + Math.sin(a * 2) * 0.22, z + Math.sin(a) * 4.3);
          P.yaw = a;
        }, { x: x + 8, z, yaw: 0 });
      },
    });
  }

  // ---------- carnival: swinging boat ----------
  function swingBoat(x, z) {
    const frame = G.group(x, z, 0);
    for (const sx of [-1, 1]) G.cyl(0.16, 0.22, 7.5, 0xa97854, sx * 2.4, 0, 0, frame, 10);
    G.box(5.4, 0.3, 0.35, 0xa97854, 0, 7.35, 0, frame);
    const pivot = new THREE.Group();
    pivot.position.set(0, 7.25, 0);
    frame.add(pivot);
    G.cyl(0.08, 0.08, 3.8, 0xd6a64f, 0, -3.2, 0, pivot, 8);
    const boat = new THREE.Group();
    boat.position.set(0, -5.3, 0);
    pivot.add(boat);
    G.box(3.2, 0.6, 1.7, 0xe78c70, 0, 0, 0, boat);
    G.box(0.35, 0.85, 1.7, 0xf4c65e, 0, 0.55, -0.12, boat);
    G.onUpdate((dt, time) => { pivot.rotation.x = Math.sin(time * 1.6) * 0.16; }, x, z, 90);
    G.addUsable({
      x, z, r: 6, label: 'Ride the swinging boat',
      use() {
        timedRide(9, (k, P) => {
          P.pos.set(x + Math.sin(k * Math.PI * 2) * 1.7, 2.7 + Math.sin(k * Math.PI * 4) * 0.18, z);
          P.yaw = Math.PI / 2;
        }, { x: x + 6, z, yaw: 0 });
      },
    });
  }

  // ---------- heart balloon tour ----------
  // The route is one smooth closed curve (Catmull-Rom) from the pad out to a loop round the island,
  // and back. Donny and the balloon move along it by distance, so the turns are gentle and the speed is even.
  function heartBalloon(x, z) {
    const groundY = G.heightAt(x, z);
    // landing pad: a cream disc with a rose ring and a little heart in the middle
    const pad = G.disc(x, z, 5, 0xfff4f8, groundY + 0.03, 48);
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.5, 5, 48), G.mat(ROSE));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, groundY + 0.05, z); ring.receiveShadow = true; G.scene.add(ring);
    const padHeart = new THREE.Mesh(heartGeo, G.mat(ROSE));
    padHeart.rotation.x = -Math.PI / 2; padHeart.scale.setScalar(1.6);
    padHeart.position.set(x, groundY + 0.06, z); G.scene.add(padHeart);

    const group = G.group(x, z, 0);
    const balloon = heart(ROSE, group, 0, 8, 0, 1);
    balloon.scale.set(3.4, 4.2, 1.6);
    G.ball(0.2, CREAM, 0, 9.2, -0.25, group).scale.set(0.13, 0.08, 0.07);
    G.box(2.2, 1.35, 1.8, 0xb77b51, 0, 0.25, 0, group);
    const launch = { x, z };

    // out from the pad, round the island at radius 150, and back to the pad
    const ang0 = Math.atan2(x, -z);
    const pts = [new THREE.Vector3(x, 0, z)];
    for (let i = 0; i < 12; i++) {
      const q = G.polar(150, ang0 + (i / 12) * G.TAU);
      pts.push(new THREE.Vector3(q.x, 0, q.z));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    const FLIGHT_Y = 12;
    const at = new THREE.Vector3(), tan = new THREE.Vector3();

    let touring = false;
    G.onUpdate((dt, time) => {
      if (!touring) {
        group.position.set(launch.x, groundY + Math.sin(time * 0.7) * 0.25, launch.z);
        balloon.rotation.y = Math.sin(time * 0.4) * 0.12;
      }
    }, x, z, 90);

    G.addUsable({
      x, z, r: 5.5, label: 'Take the heart balloon tour',
      use() {
        touring = true;
        timedRide(40, (k, P) => {
          curve.getPointAt(k, at);
          curve.getTangentAt(k, tan);
          const heading = Math.atan2(tan.x, tan.z);
          P.pos.set(at.x, FLIGHT_Y, at.z);
          P.yaw = heading;
          group.position.set(at.x, FLIGHT_Y - 0.25, at.z);
          group.rotation.y = heading;
          // outside-in view: the camera sits out past the balloon and looks back at the island
          P.ride.camYaw = Math.atan2(at.x, at.z);
        }, { x: launch.x, z: launch.z + 6, yaw: 0 }, () => {
          touring = false;
          group.position.set(launch.x, groundY, launch.z);
          group.rotation.y = 0;
        }, { camDist: 26, camHeight: 14 });
      },
    });
  }

  VAL.build = function () {
    // petting zoo, on the lawn west of the village
    const zoo = spot(-150, 60, 6);
    animal('bunny', zoo.x, zoo.z, 0xfff3e5, 0xd2a77e, 'rabbit');
    animal('sheep', zoo.x + 6, zoo.z - 5, 0xfffdf8, 0x51434b, 'sheep');
    animal('pig', zoo.x, zoo.z - 6, 0xf3a5a8, 0xf3a5a8, 'pig');

    // cupids over the forest
    const forest = G.AREAS.forest;
    cupid(forest.x - 8, forest.z + 8, 0);
    cupid(forest.x + 12, forest.z + 16, 2.2);
    cupid(forest.x + 4, forest.z - 14, 4.5);

    // carnival, east of the farm
    const fl = spot(170, -60, 9);
    flyerRide(fl.x, fl.z);
    // the swinging boat: same clear strip between the ring path and the train track, a little way round from the pad
    let sb = G.findFree(150, -20, 6);
    for (let d = 0; d < 1.0; d += 0.04) {
      let done = false;
      for (const sg of [1, -1]) {
        const q = G.polar(157, 1.7 + sg * d);
        if (G.distToPath(q.x, q.z) >= 8 && G.isFree(q.x, q.z, 5)) { sb = q; done = true; break; }
      }
      if (done) break;
    }
    swingBoat(sb.x, sb.z);

    // heart balloon launch, south-west of the town
    // the balloon pad: in the clear strip between the ring path and the train track, next to the flyers
    let hb = G.findFree(160, -40, 7);
    for (let d = 0; d < 1.2; d += 0.04) {
      let done = false;
      for (const sg of [1, -1]) {
        const q = G.polar(157, 1.19 + sg * d);
        if (G.distToPath(q.x, q.z) >= 9 && G.isFree(q.x, q.z, 6)) { hb = q; done = true; break; }
      }
      if (done) break;
    }
    heartBalloon(hb.x, hb.z);
    VAL.spots = { flyer: fl, boat: sb, balloon: hb };
  };
})(window.G);
