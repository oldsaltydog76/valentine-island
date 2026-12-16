// The petting zoo, friendly forest cupids, carnival rides and balloon tour.
(function (V) {
  'use strict';
  V.activities = {};

  function makeAnimal(name, x, z, bodyColor, headColor, kind) {
    const root = V.group(x, 0, z);
    const body = V.ball(kind === 'rabbit' ? 0.7 : 0.85, bodyColor, 0, 0.95, 0, root,
      kind === 'sheep' ? [1.25, 0.82, 0.9] : [1, 0.85, 0.9]);
    const head = V.ball(kind === 'rabbit' ? 0.47 : 0.43, headColor, 0, 1.55, -0.65, root);
    const legs = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = V.cylinder(0.11, 0.14, 0.48, kind === 'pig' ? '#e79b9d' : '#73533e', sx * 0.42, 0, sz * 0.3, root, 8);
      legs.push(leg);
    }
    if (kind === 'rabbit') {
      for (const sx of [-1, 1]) {
        const ear = V.ball(0.14, bodyColor, sx * 0.2, 2.15, -0.7, root, [0.7, 2.2, 0.55]);
        ear.rotation.z = sx * -0.16;
      }
    }
    if (kind === 'pig') V.ball(0.22, '#f4a8a6', 0, 1.43, -1.02, root, [1.2, 0.72, 0.45]);
    for (const sx of [-1, 1]) V.ball(0.055, '#332a32', sx * 0.16, 1.64, -1.04, root);

    let happy = 0;
    V.onUpdate((dt, time) => {
      happy = Math.max(0, happy - dt);
      const bounce = happy > 0 ? Math.abs(Math.sin(time * 13)) * 0.32 : Math.sin(time * 2 + x) * 0.035;
      root.position.y = bounce;
      body.rotation.z = happy > 0 ? Math.sin(time * 13) * 0.12 : 0;
      head.rotation.x = happy > 0 ? Math.sin(time * 13) * 0.12 : 0;
      legs.forEach((leg, i) => { leg.rotation.x = happy > 0 ? Math.sin(time * 13 + i) * 0.25 : 0; });
    });
    V.addInteractable({
      x, z, r: 3.2, label: `Pet the ${name}`,
      use() { happy = 1.8; V.message(`${name} is happy to see you!`); },
    });
  }

  function makeCupid(x, z, phase) {
    const root = V.group(x, 0, z);
    V.ball(0.27, '#ffe0c2', 0, 0, 0, root);
    V.ball(0.38, '#fff5e8', 0, -0.56, 0, root, [0.75, 1.2, 0.7]);
    V.ball(0.055, '#382b39', -0.1, 0.02, -0.23, root);
    V.ball(0.055, '#382b39', 0.1, 0.02, -0.23, root);
    const wings = [];
    for (const side of [-1, 1]) {
      const wing = V.ball(0.34, '#ffffff', side * 0.42, -0.42, 0.12, root, [1.5, 0.7, 0.3]);
      wing.rotation.z = side * 0.35;
      wings.push(wing);
    }
    const heart = V.heart('#f06b9c', 0, -0.52, -0.46, root, [0.28, 0.28, 0.28]);
    V.onUpdate((dt, time) => {
      root.position.set(x + Math.sin(time * 0.7 + phase) * 2, 4.2 + Math.sin(time * 2.2 + phase) * 0.55, z + Math.cos(time * 0.55 + phase) * 1.7);
      root.rotation.y = Math.sin(time * 0.45 + phase) * 0.35;
      heart.rotation.y = Math.sin(time * 2 + phase) * 0.2;
      wings[0].rotation.z = Math.sin(time * 8 + phase) * 0.55 - 0.2;
      wings[1].rotation.z = -Math.sin(time * 8 + phase) * 0.55 + 0.2;
    });
  }

  function makeFlyerRide(x, z) {
    const ride = V.group(x, 0, z);
    V.cylinder(0.38, 0.62, 7, '#c9859f', 0, 0, 0, ride);
    const cap = V.cylinder(0.45, 0.45, 0.45, '#f6cc50', 0, 6.7, 0, ride);
    const rotating = new THREE.Group();
    rotating.position.y = 6.4;
    ride.add(rotating);
    V.cylinder(5.3, 5.3, 0.35, '#f4a4c6', 0, 5.9, 0, ride, 24);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2;
      const arm = V.box(0.22, 0.18, 4.4, i % 2 ? '#f6d361' : '#8acb77', Math.sin(a) * 2.3, 0, Math.cos(a) * 2.3, rotating);
      arm.rotation.y = a;
      const seat = V.group(Math.sin(a) * 4.3, -2.6, Math.cos(a) * 4.3, rotating);
      V.box(1.05, 0.65, 0.85, i % 2 ? '#8acb77' : '#f6d361', 0, 0, 0, seat);
      V.heart(i % 2 ? '#fff1f6' : '#f06b9c', 0, 0.48, -0.48, seat, [0.28, 0.28, 0.28]);
    }
    V.onUpdate((dt, time) => { rotating.rotation.y = time * 0.38; });
    V.addInteractable({
      x, z, r: 7, label: 'Ride the butterfly flyers',
      use() {
        V.startRide({
          duration: 10,
          message: 'Up, up, and around!',
          positionAt(t) {
            const a = t * Math.PI * 4;
            return { x: x + Math.cos(a) * 4.3, y: 3.9 + Math.sin(a * 2) * 0.22, z: z + Math.sin(a) * 4.3 };
          },
          exit: { x: x + 8, z },
        });
      },
    });
    cap.material.color.set('#f6cc50');
  }

  function makeSwingBoat(x, z) {
    const frame = V.group(x, 0, z);
    for (const sx of [-1, 1]) V.cylinder(0.16, 0.22, 7.5, '#a97854', sx * 2.4, 0, 0, frame, 10);
    V.box(5.4, 0.3, 0.35, '#a97854', 0, 7.35, 0, frame);
    const pivot = new THREE.Group();
    pivot.position.set(0, 7.25, 0);
    frame.add(pivot);
    V.cylinder(0.08, 0.08, 3.8, '#d6a64f', 0, -3.2, 0, pivot, 8);
    const boat = V.group(0, -5.3, 0, pivot);
    V.box(3.2, 0.6, 1.7, '#e78c70', 0, 0, 0, boat);
    V.box(0.35, 0.85, 1.7, '#f4c65e', 0, 0.55, -0.12, boat);
    V.onUpdate((dt, time) => { pivot.rotation.x = Math.sin(time * 1.6) * 0.16; });
    V.addInteractable({
      x, z, r: 6, label: 'Ride the swinging boat',
      use() {
        V.startRide({
          duration: 9,
          message: 'A gentle boat swing!',
          positionAt(t) { return { x: x + Math.sin(t * Math.PI * 2) * 1.7, y: 2.7 + Math.sin(t * Math.PI * 4) * 0.18, z }; },
          exit: { x: x + 6, z },
        });
      },
    });
  }

  function makeHeartBalloon(x, z) {
    const group = V.group(x, 0, z);
    const balloon = V.heart('#ed5e89', 0, 8, 0, group, [3.4, 4.2, 1.6]);
    V.ball(0.2, '#fff7de', 0, 9.2, -0.25, group, [0.65, 0.4, 0.35]);
    V.box(2.2, 1.35, 1.8, '#b77b51', 0, 0.25, 0, group);
    for (const sx of [-0.75, 0.75]) for (const sz of [-0.55, 0.55]) {
      const rope = V.cylinder(0.035, 0.035, 5.4, '#a97854', sx, 1.5, sz, group, 6);
      rope.rotation.x = sx * 0.08;
    }
    const route = [
      { x, z }, { x: -67, z: 15 }, { x: -50, z: -45 }, { x: 0, z: -73 },
      { x: 48, z: -48 }, { x: 70, z: 0 }, { x: 48, z: 48 }, { x: 0, z: 72 },
      { x, z },
    ];
    let touring = false;
    V.onUpdate((dt, time) => {
      if (!touring) { group.position.y = Math.sin(time * 0.7) * 0.25; balloon.rotation.y = Math.sin(time * 0.4) * 0.12; }
    });
    V.addInteractable({
      x, z, r: 5.5, label: 'Take the heart balloon tour',
      use() {
        touring = true;
        V.startRide({
          duration: 24,
          message: 'Let’s see the whole island!',
          positionAt(t) {
            const scaled = t * (route.length - 1), i = Math.min(route.length - 2, Math.floor(scaled)), f = scaled - i;
            const a = route[i], b = route[i + 1];
            return { x: a.x + (b.x - a.x) * f, y: 2.1, z: a.z + (b.z - a.z) * f };
          },
          onProgress(t) {
            const scaled = t * (route.length - 1), i = Math.min(route.length - 2, Math.floor(scaled)), f = scaled - i;
            const a = route[i], b = route[i + 1];
            group.position.set(a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f);
            group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
            balloon.rotation.y = Math.sin(V.time * 2) * 0.08;
          },
          exit: { x, z: z + 6 },
          onEnd() { touring = false; group.position.set(x, 0, z); group.rotation.y = 0; },
        });
      },
    });
  }

  V.activities.build = function () {
    makeAnimal('bunny', -59, -3, '#fff3e5', '#d2a77e', 'rabbit');
    makeAnimal('sheep', -53, -9, '#fffdf8', '#51434b', 'sheep');
    makeAnimal('pig', -59, -10, '#f3a5a8', '#f3a5a8', 'pig');
    makeCupid(-7, -68, 0);
    makeCupid(5, -58, 2.2);
    makeCupid(7, -73, 4.5);
    makeFlyerRide(49, -7);
    makeSwingBoat(60, 7);
    makeHeartBalloon(-43, 52);
  };
})(window.V);
