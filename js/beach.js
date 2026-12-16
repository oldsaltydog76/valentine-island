// Donny's Life - the beach (south): lighthouse, rocking boat, sandcastles,
// umbrellas, palm trees, crabs and beach balls.
(function (G) {
  'use strict';
  const B = (G.beach = {});
  const tmpV = new THREE.Vector3();

  B.build = function () {
    // everything is written in the old (big island) coordinates and moved to the new shore
    const S = G.shore;
    lighthouse(...S(62, 272));
    boat(...S(-34, 288.5));
    [[-16, 268], [12, 274], [27, 266], [-30, 276]].forEach(([x, z]) => G.makeSandcastle(...S(x, z), 1));
    [[-10, 281, 0xff5c8a], [20, 281, 0xc77dff], [42, 277, 0xffc2dc]].forEach(([x, z, c]) => umbrella(...S(x, z), c));
    // palm trees round the whole edge of the island
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * G.TAU + G.rr(-0.05, 0.05), r = G.rr(271, 279) - (286 - G.SEA_R), p = G.polar(r, a);
      if (G.distToPath(p.x, p.z) < 4) continue;
      if (!G.isFree(p.x, p.z, 1.5)) continue;
      palm(p.x, p.z, G.rr(0.9, 1.2));
    }
    for (let i = 0; i < 4; i++) crab(...S(G.rr(-60, 60), G.rr(278, 284)));
    G.makeBall(...S(4, 266), 0.9, 0xff5c8a, 0xffffff);
    G.makeBall(...S(-6, 272), 0.55, 0xffc2dc, 0xc77dff);
    // shells
    for (let i = 0; i < 40; i++) {
      const a = Math.PI + G.rr(-0.5, 0.5), p = G.polar(G.rr(264, 285) - (286 - G.SEA_R), a);
      const s = G.cone(0.18, 0.15, [0xffc0cb, 0xffffff, 0xffe4b5][i % 3], p.x, 0.02, p.z, null, 6, false);
      s.rotation.x = 0.3;
    }
  };

  function lighthouse(x, z) {
    const lm = (c, o) => G.mat(c, Object.assign({ fog: false }, o || {}));
    const g = G.group(x, z, 0);
    const n = 6, H = 22;
    for (let i = 0; i < n; i++) {
      const r0 = 3.8 - (i / n) * 1.3, r1 = 3.8 - ((i + 1) / n) * 1.3;
      G.cyl(r1, r0, H / n, lm(i % 2 ? 0xffffff : 0xe0457b), 0, (i * H) / n, 0, g, 16);
    }
    G.cyl(3.4, 3.4, 0.4, lm(0x333333), 0, H, 0, g, 16);
    G.cyl(1.9, 1.9, 2.4, lm(0xfff2a8, { emissive: 0xffc2dc, emissiveIntensity: 0.8 }), 0, H + 0.4, 0, g, 12);
    G.cone(2.4, 2.2, lm(0xe0457b), 0, H + 2.8, 0, g, 12);
    G.ball(0.4, lm(0xffc2dc), 0, H + 5.2, 0, g);
    G.box(1.4, 2.4, 0.2, lm(0x2f5f8a), 0, 0, -3.8, g);
    // sweeping light beams
    const beam = new THREE.Group(); beam.position.y = H + 1.6; g.add(beam);
    const bmat = new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.25, depthWrite: false, fog: false, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 26, 16, 1, true), bmat);
      c.rotation.z = (s * Math.PI) / 2; c.position.x = s * 13; beam.add(c);
    }
    G.addCircle(x, z, 4);
    G.addOccluder(x, z, 4.2, G.makeFadeable(g));
    G.onUpdate((dt) => { beam.rotation.y += dt * 0.7; });
  }

  function boat(x, z) {
    const g = G.group(x, z, 0.3);
    const rock = new THREE.Group(); g.add(rock);
    G.box(2.4, 1, 5, 0xffffff, 0, 0, 0, rock);
    G.box(2.5, 0.25, 5.1, 0xc77dff, 0, 0.75, 0, rock);
    const bow = G.cone(1.2, 1.6, G.mat(0xffffff), 0, 0, -3.1, rock, 4);
    bow.rotation.set(-Math.PI / 2, 0, Math.PI / 4); bow.position.y = 0.5; bow.scale.set(1, 1, 0.83);
    G.box(1.8, 0.15, 0.6, 0xb5713f, 0, 0.6, 0.8, rock);
    G.cyl(0.08, 0.08, 4, 0x8a5a3b, 0, 1, -0.6, rock, 6);
    const sail = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 3.2, 0), new THREE.Vector3(0, 0, 2.2)]), G.mat(0xff5c8a, { side: THREE.DoubleSide }));
    sail.geometry.computeVertexNormals(); sail.position.set(0.05, 1.5, -0.5); rock.add(sail);
    const seat = new THREE.Object3D(); seat.position.set(0, 0.75, 0.8); rock.add(seat);
    G.addBox(x, z, 1.25, 2.6, 0.3);
    let rocking = 0;
    G.onUpdate((dt, t) => {
      rocking = Math.max(0, rocking - dt * 0.3);
      rock.rotation.z = Math.sin(t * 1.4) * (0.05 + rocking * 0.15);
      rock.rotation.x = Math.sin(t * 1.1) * (0.03 + rocking * 0.06);
      rock.position.y = Math.sin(t * 1.7) * 0.08;
    }, x, z, 120);
    G.addTouch({ x, z, r: 3.2, cooldown: 2, onTouch() { rocking = 0.6; G.audio.play('splash'); } });
    G.interactables.push({ x, z, r: 4.2, y: 3.5, use() {
      rocking = 1; G.audio.play('toot');
      const P = G.player;
      G.runRide([{ t: 9, fn() {
        P.pose = 'sit';
        seat.getWorldPosition(tmpV);
        P.pos.set(tmpV.x, tmpV.y - 0.45, tmpV.z);
        P.yaw = 0.3 + Math.PI;
        rocking = Math.max(rocking, 0.7);
      } }], { x: x + 1, z: z - 5, yaw: 0 }, { camYaw: 0.3 + Math.PI, camDist: 9, camHeight: 4 });
    } });
  }

  function umbrella(x, z, c) {
    G.cyl(0.08, 0.08, 3, 0xffffff, x, 0, z, null, 6);
    const top = new THREE.Mesh(new THREE.ConeGeometry(2.4, 0.9, 8, 1, true), G.mat(c, { side: THREE.DoubleSide }));
    top.position.set(x, 3.0, z); top.castShadow = true; G.scene.add(top);
    G.box(1.4, 0.04, 2.4, c === 0xffc2dc ? 0xc77dff : 0xffc2dc, x + 1.4, 0.02, z + 0.6, null, false);
    G.addCircle(x, z, 0.2);
  }

  function palm(x, z, s) {
    const g = G.group(x, z, G.rand() * G.TAU);
    let px = 0, py = 0;
    for (let i = 0; i < 6; i++) {
      const seg = G.cyl(0.3 * s, 0.38 * s, 1.3 * s, 0xa8794a, px, py, 0, g, 7);
      seg.rotation.z = -i * 0.06; px += i * 0.08 * s; py += 1.25 * s;
    }
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Group(); leaf.position.set(px, py, 0); leaf.rotation.y = (i / 7) * G.TAU; g.add(leaf);
      const l = G.box(0.9 * s, 0.08, 3.4 * s, 0x3f9e45, 0, 0, 1.6 * s, leaf);
      l.rotation.x = 0.45;
    }
    for (let i = 0; i < 3; i++) G.ball(0.3 * s, 0x7a4e32, px + Math.cos(i * 2) * 0.35, py - 0.3, Math.sin(i * 2) * 0.35, g);
    G.addCircle(x, z, 0.4 * s);
    G.addCull(g, x, z, 230);
  }

  function crab(x, z) {
    const g = G.group(x, z, 0);
    G.ball(0.4, 0xff6f9c, 0, 0.3, 0, g).scale.set(0.45, 0.22, 0.35);
    for (const sx of [-1, 1]) {
      G.ball(0.13, 0xff6f9c, sx * 0.5, 0.35, -0.25, g);
      G.ball(0.06, 0x222222, sx * 0.12, 0.5, -0.25, g);
      for (let k = 0; k < 3; k++) { const l = G.box(0.35, 0.05, 0.05, 0xd94a30, sx * 0.45, 0.15, -0.1 + k * 0.15, g); l.rotation.z = sx * -0.5; }
    }
    const c = { x, z, hx: x, dir: 1, run: 0 };
    G.onUpdate((dt, t) => {
      const pl = G.player.pos;
      if (Math.hypot(pl.x - c.x, pl.z - c.z) < 1.8 && c.run <= 0) { c.run = 1.5; c.dir = pl.x < c.x ? 1 : -1; G.audio.play('squeak'); }
      c.run -= dt;
      c.x += c.dir * dt * (c.run > 0 ? 3 : 0.6);
      if (Math.abs(c.x - c.hx) > 8) c.dir = -Math.sign(c.x - c.hx);
      const r = Math.hypot(c.x, c.z); const lim = G.SEA_R + 2; if (r > lim) { c.x *= lim / r; c.z *= lim / r; }
      g.position.set(c.x, Math.abs(Math.sin(t * 12)) * 0.05, c.z);
      g.rotation.y = Math.sin(t * 3) * 0.1;
    }, x, z, 80);
  }
})(window.G);
