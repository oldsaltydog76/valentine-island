// Valentine Island - 50 floating hearts to collect. Every heart fills the heart jar;
// every 10 gets a cheer; all 50 starts a fireworks party, then the hearts come back.
(function (G) {
  'use strict';
  const S = (G.stars = { list: [], got: 0 });
  S.TOTAL = 50;

  function positions() {
    const out = [];
    const add = (x, z, y) => out.push({ x, z, y: y === undefined ? 1.2 : y, rel: y === undefined });
    // round the ring path
    for (let i = 0; i < 14; i++) { const p = G.polar(G.RING_R, ((i + 0.5) / 14) * G.TAU); add(p.x, p.z); }
    // along the spokes (between the village and the ring; the forest one floats over the bridge)
    for (const [ang, rs] of [[0, [60, 100, 126]], [Math.PI / 2, [60, 92, 122]], [Math.PI * 1.5, [60, 92, 122]], [Math.PI, [66, 100, 134, 176]]]) {
      for (const r of rs) { const p = G.polar(r, ang); add(p.x, p.z, ang === 0 && r === 126 ? 1.8 : 1.2); }
    }
    // village
    add(2.7, 0, 1.5); add(12, 20); add(-20, -12); add(-5, 40);
    // park & fun fair (each star sits at its landmark)
    const PK = G.park, F = G.farm, FR = G.forest;
    add(...PK.SLIDE, 4.2);                                   // top of the slide
    add(...PK.TRAMP, 4.6);                                   // above a trampoline
    add(...PK.POND);                                         // in the duck pond
    add(...PK.FAIR.wheel, 25.6);                             // top of the ferris wheel!
    add(...PK.FAIR.castle, 3.2);                             // bouncy castle
    add(...PK.SANDPIT);                                      // sandpit
    // farm
    add(F.MAZE[0], F.MAZE[1] + 3);                           // middle of the hay maze
    add(F.BARN[0], F.BARN[1] + 10);                          // in front of the barn
    add(...G.mover(-55, 0)(162, 30));                        // in the animal field
    add(F.VEG[0], F.VEG[1] + 10);                            // by the veggies
    add(F.MILL[0] - 6, F.MILL[1] + 10);                      // by the windmill
    // forest
    add(FR.TREEHOUSE[0] - 3.2, FR.TREEHOUSE[1] - 1.5, 4.7);  // treehouse, by the entrance
    add(FR.GIANT[0] + 5, FR.GIANT[1], 4.2);                  // by the giant tree on the hill
    add(8, -82, 3.4);                                        // above a bouncy mushroom
    add(FR.STONES_X, FR.streamZ(FR.STONES_X) + 5.7);          // stepping stones
    // beach
    add(...G.shore(56, 265)); add(...G.shore(-30, 284)); add(...G.shore(-16, 264)); add(...G.shore(18, 278));
    return out;
  }

  let geo, mat;
  function starGeo() {
    const sh = new THREE.Shape();
    sh.moveTo(0, -0.62);
    sh.bezierCurveTo(-0.15, -0.42, -0.72, -0.04, -0.72, 0.34);
    sh.bezierCurveTo(-0.72, 0.84, -0.08, 0.88, 0, 0.42);
    sh.bezierCurveTo(0.08, 0.88, 0.72, 0.84, 0.72, 0.34);
    sh.bezierCurveTo(0.72, -0.04, 0.15, -0.42, 0, -0.62);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1 });
    g.center();
    return g;
  }

  S.build = function () {
    geo = starGeo();
    mat = new THREE.MeshLambertMaterial({ color: 0xff4d79, emissive: 0xff7aa2, emissiveIntensity: 0.55 });
    const pos = positions().slice(0, S.TOTAL);
    S.TOTAL = pos.length;
    pos.forEach((p, i) => {
      // nudge any star that landed inside something to a free spot
      if (p.rel && !G.isFree(p.x, p.z, 0.4)) { const f = G.findFree(p.x, p.z, 0.4); p.x = f.x; p.z = f.z; }
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      const baseY = p.rel ? G.heightAt(p.x, p.z) + p.y : p.y;
      if (p.y > 20) m.scale.setScalar(1.4);
      G.scene.add(m);
      S.list.push({ m, x: p.x, z: p.z, y: baseY, got: false, ph: i * 0.7, pop: 0 });
    });
    updateHud();
  };

  const party = { t: 0, next: 0 };
  S.update = function (dt, time) {
    const P = G.player;
    let px = P.pos.x, py = P.pos.y, pz = P.pos.z;
    if (P.state === 'drive' && P.vehicle) { px = P.vehicle.x; pz = P.vehicle.z; py = P.vehicle.y; }
    for (const s of S.list) {
      if (s.got) {
        if (s.pop > 0) {
          s.pop -= dt * 2;
          s.m.scale.setScalar(Math.max(0.01, s.pop) * 1.8);
          s.m.position.y += dt * 4;
          if (s.pop <= 0) s.m.visible = false;
        }
        continue;
      }
      const dx = s.x - px, dz = s.z - pz;
      if (dx * dx + dz * dz > 6400) { s.m.visible = false; continue; }
      s.m.visible = true;
      s.m.position.set(s.x, s.y + Math.sin(time * 2 + s.ph) * 0.15, s.z);
      s.m.rotation.y = time * 2 + s.ph;
      const dy = s.y - py;
      const reach = P.state === 'drive' ? 2.4 : 1.8;
      if (dx * dx + dz * dz < reach * reach && dy > -0.8 && dy < 2.8) collect(s);
    }
    if (party.t > 0) runParty(dt);
  };

  function collect(s) {
    s.got = true; s.pop = 1;
    S.got++;
    G.audio.play('ding', S.got);
    G.fx.burst(s.x, s.y, s.z, [0xffc2dc, 0xffffff, 0xff7eb6, 0xd9a8ff], 18, 5, { glow: true, sphere: true, g: 2, life: 0.8 });
    updateHud(true);
    if (S.got === S.TOTAL) startParty();
    else if (S.got % 10 === 0) {
      G.audio.play('cheer');
      const p = G.player.pos;
      G.fx.burst(p.x, p.y + 2, p.z, [0xff5c8a, 0xffc2dc, 0xc77dff, 0x3f9e45, 0xff7eb6], 50, 7, { glow: true, sphere: true, g: 4, life: 1.6 });
    }
  }

  function startParty() {
    party.t = 14; party.next = 0;
    G.audio.play('cheer');
    const hud = document.getElementById('jar');
    if (hud) hud.classList.add('party');
  }
  function runParty(dt) {
    party.t -= dt; party.next -= dt;
    const p = G.player.pos;
    if (party.next <= 0 && party.t > 2) {
      party.next = 0.45;
      const a = Math.random() * G.TAU, r = 8 + Math.random() * 18;
      const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = 14 + Math.random() * 10;
      G.audio.play('rocket');
      G.fx.burst(x, 1, z, [0xffffff], 1, 0.01, { g: 0, life: 0.1 });
      setTimeout(() => {
        G.audio.play('bang');
        const cols = [[0xff5c8a, 0xffc2dc], [0xc77dff, 0xffffff], [0x3f9e45, 0xffc2dc], [0xff7eb6, 0xb57bff]][Math.floor(Math.random() * 4)];
        G.fx.burst(x, h, z, cols, 70, 9, { glow: true, sphere: true, g: 3, life: 1.8, size: 1.6 });
      }, 700);
      // rising sparkle trail
      for (let k = 0; k < 6; k++) setTimeout(() => G.fx.burst(x, 1 + (k / 6) * h, z, [0xfff2a8], 2, 0.5, { glow: true, g: 0, life: 0.5 }), k * 110);
    }
    if (party.t <= 0) {
      // everything comes back so the hunt can start again
      S.got = 0;
      for (const s of S.list) { s.got = false; s.pop = 0; s.m.scale.setScalar(s.y > 20 ? 1.4 : 1); }
      const hud = document.getElementById('jar');
      if (hud) hud.classList.remove('party');
      updateHud();
    }
  }

  function updateHud(bump) {
    const n = document.getElementById('jar-count'), f = document.getElementById('jar-fill'), j = document.getElementById('jar');
    if (n) n.textContent = S.got;
    if (f) f.style.height = (S.got / S.TOTAL) * 100 + '%';
    if (bump && j) { j.classList.remove('bump'); void j.offsetWidth; j.classList.add('bump'); }
  }
})(window.G);
