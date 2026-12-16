// Donny's Life - the island: ground, sea, sky, paths, trees, path-side fillers,
// signposts, clouds, birds and butterflies.
(function (G) {
  'use strict';
  const W = (G.world = {});

  // things far from the player get hidden (checked a few times per second)
  G.cullList = [];
  G.addCull = (obj, x, z, dist) => G.cullList.push({ obj, x, z, dist: dist || 200 });

  G.paths = [];   // segments {x1,z1,x2,z2,w,color}
  G.SPOKES = [
    { ang: 0, color: 0xc9a7ff, end: G.RING_R, icon: 'forest' },
    { ang: Math.PI / 2, color: 0xffb88c, end: G.RING_R, icon: 'park' },
    { ang: Math.PI, color: 0x8fd3f4, end: G.SAND_R - 4, icon: 'beach' },
    { ang: Math.PI * 1.5, color: 0xf49ac1, end: G.RING_R, icon: 'farm' },
  ];
  G.distToPath = function (x, z) {
    let best = Math.abs(Math.hypot(x, z) - G.RING_R) - 3;
    best = Math.min(best, Math.hypot(x, z) - 25); // plaza
    for (const s of G.paths) {
      const dx = s.x2 - s.x1, dz = s.z2 - s.z1, L2 = dx * dx + dz * dz;
      const t = G.clamp(((x - s.x1) * dx + (z - s.z1) * dz) / L2, 0, 1);
      best = Math.min(best, Math.hypot(x - (s.x1 + dx * t), z - (s.z1 + dz * t)) - s.w / 2);
    }
    return best;
  };
  G.addPath = function (x1, z1, x2, z2, w, color) {
    G.paths.push({ x1, z1, x2, z2, w, color });
    return G.strip(x1, z1, x2, z2, w, color, 0.06);
  };

  W.buildBase = function () {
    const scene = G.scene;
    // grass
    const grass = new THREE.Mesh(new THREE.CircleGeometry(G.ISLAND_R, 96), G.mat(0x9be38f));
    grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
    // sandy edge all the way round
    const sand = new THREE.Mesh(new THREE.RingGeometry(G.SAND_R, G.ISLAND_R, 96), G.mat(0xf3e1a8));
    sand.rotation.x = -Math.PI / 2; sand.position.y = 0.02; sand.receiveShadow = true; scene.add(sand);
    // shallow water over the sand edge, deep sea beyond
    const shallow = new THREE.Mesh(new THREE.RingGeometry(G.SEA_R, G.ISLAND_R + 2, 96), G.mat(0x9ff0f5));
    shallow.rotation.x = -Math.PI / 2; shallow.position.y = 0.14; shallow.receiveShadow = true; scene.add(shallow);
    const sea = new THREE.Mesh(new THREE.RingGeometry(G.ISLAND_R + 1, 2200, 96), G.mat(0x3cc0e6));
    sea.rotation.x = -Math.PI / 2; sea.position.y = 0.12; scene.add(sea);
    const foam = new THREE.Mesh(new THREE.RingGeometry(G.SEA_R - 0.6, G.SEA_R + 0.8, 128), G.mat(0xffffff));
    foam.rotation.x = -Math.PI / 2; foam.position.y = 0.16; scene.add(foam);
    G.onUpdate((dt, t) => {
      const s = 1 + Math.sin(t * 0.8) * 0.004;
      foam.scale.set(s, s, 1);
      shallow.material.color.setHSL(0.54, 0.75, 0.7 + Math.sin(t * 0.6) * 0.02);
    });

    // ring path + plaza
    const ring = new THREE.Mesh(new THREE.RingGeometry(G.RING_R - 3, G.RING_R + 3, 200), G.mat(0xf7d6e6));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.receiveShadow = true; scene.add(ring);
    G.disc(0, 0, 25, 0xe8dcc8, 0.075, 48);
    G.disc(0, 0, 11, 0xd6c3a5, 0.085, 40);

    // colour-coded spoke paths from the plaza to each area
    for (const s of G.SPOKES) {
      const a = G.polar(23, s.ang), b = G.polar(s.end, s.ang);
      G.addPath(a.x, a.z, b.x, b.z, 5, s.color);
    }
  };

  // ---------- trees (instanced, with see-through ghosts for the camera) ----------
  const trees = [];
  W.trees = trees;
  W.addTree = function (x, z, type, s, opts) {
    const t = { x, z, type, s, rot: G.rand() * G.TAU, ph: G.rand() * 10, hue: G.rand(), idx: -1 };
    trees.push(t);
    G.addCircle(x, z, 0.45 * s);
    if (!(opts && opts.noFade)) {
      G.addOccluder(x, z, 2.3 * s, (a) => setTreeAlpha(t, a));
    }
    return t;
  };
  // try to place a tree at a random spot; returns true on success
  const treeGrid = new Map();
  function tooClose(x, z, d) {
    const cx = Math.floor(x / 8), cz = Math.floor(z / 8);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const c = treeGrid.get((cx + i) * 1000 + (cz + j)); if (!c) continue;
      for (const t of c) if (Math.hypot(t.x - x, t.z - z) < d) return true;
    }
    return false;
  }
  function gridAdd(t) {
    const k = Math.floor(t.x / 8) * 1000 + Math.floor(t.z / 8);
    if (!treeGrid.has(k)) treeGrid.set(k, []); treeGrid.get(k).push(t);
  }
  W.canPlace = function (x, z, clearPath, clearR) {
    const r = Math.hypot(x, z);
    if (r > G.SAND_R + 6) return false;
    if (Math.abs(r - G.TRACK_R) < 7) return false;
    if (G.distToPath(x, z) < clearPath) return false;
    for (const k of G.keepOut) if (Math.hypot(x - k.x, z - k.z) < k.r + (clearR || 0)) return false;
    if (!G.isFree(x, z, (clearR || 1) + 0.5)) return false;
    return true;
  };
  W.scatterTrees = function () {
    // forest in the north: dense, but never closer than 4.5 (room to walk between);
    // clearR 3.2 keeps every trunk at least 3 from anything solid
    let n = 0;
    const F = G.FOREST;
    for (let i = 0; i < 6000 && n < 130; i++) {
      const p = { x: F.x + G.rr(-F.r, F.r), z: F.z + G.rr(-F.r, F.r) };
      if (Math.hypot(p.x - F.x, p.z - F.z) > F.r) continue;
      if (!W.canPlace(p.x, p.z, 6, 3.2) || tooClose(p.x, p.z, 5)) continue;
      gridAdd(W.addTree(p.x, p.z, G.rand() < 0.65 ? 'pine' : 'round', G.rr(0.9, 1.5)));
      n++;
    }
    // the rest of the island: lighter scattering of round trees
    n = 0;
    for (let i = 0; i < 8000 && n < 160; i++) {
      const a = G.rand() * G.TAU, r = Math.sqrt(G.rand()) * G.SAND_R;
      const x = Math.sin(a) * r, z = -Math.cos(a) * r;
      if (r < 70) continue; // keep the village airy
      if (!W.canPlace(x, z, 7, 3.2) || tooClose(x, z, 9)) continue;
      gridAdd(W.addTree(x, z, G.rand() < 0.25 ? 'pine' : 'round', G.rr(0.8, 1.3)));
      n++;
    }
    buildTreeMeshes();
  };

  const parts = {}; // type -> [{mesh, y, sy, matrix stuff}]
  const dummy = new THREE.Object3D();
  const geoms = {
    trunk: new THREE.CylinderGeometry(0.32, 0.45, 2.6, 7),
    canopy: new THREE.IcosahedronGeometry(2.2, 1),
    pine1: new THREE.ConeGeometry(2.1, 3.4, 8),
    pine2: new THREE.ConeGeometry(1.5, 2.8, 8),
  };
  const partDefs = {
    round: [{ g: 'trunk', y: 1.3, c: 0x8a5a3b }, { g: 'canopy', y: 4.0, c: 0x4cae4c, tint: true }],
    pine: [{ g: 'trunk', y: 1.0, c: 0x7a4e32 }, { g: 'pine1', y: 3.2, c: 0x2f8f5b, tint: true }, { g: 'pine2', y: 5.1, c: 0x3aa36a, tint: true }],
  };
  const col = new THREE.Color();
  function treeMatrix(t, k, tilt) {
    const s = t.s;
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(tilt ? tilt.x : 0, t.rot, tilt ? tilt.z : 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    // offset part along local up
    const m = dummy.matrix.clone();
    const off = new THREE.Matrix4().makeTranslation(0, k.y, 0);
    return m.multiply(off);
  }
  function buildTreeMeshes() {
    for (const type of ['round', 'pine']) {
      const list = trees.filter((t) => t.type === type);
      list.forEach((t, i) => (t.idx = i));
      parts[type] = partDefs[type].map((k) => {
        const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: k.g !== 'trunk' });
        const im = new THREE.InstancedMesh(geoms[k.g], mat, list.length);
        im.castShadow = true; im.receiveShadow = true;
        list.forEach((t, i) => {
          im.setMatrixAt(i, treeMatrix(t, k));
          col.set(k.c);
          if (k.tint) col.offsetHSL((t.hue - 0.5) * 0.06, 0, (t.hue - 0.5) * 0.12);
          im.setColorAt(i, col);
        });
        im.instanceMatrix.needsUpdate = true;
        G.scene.add(im);
        return { im, k, list };
      });
    }
    // gentle swaying for nearby trees
    const tilt = { x: 0, z: 0 };
    let dirty = false;
    G.onUpdate((dt, time) => {
      const p = G.player.pos;
      dirty = false;
      for (const type in parts) {
        for (const part of parts[type]) {
          if (part.k.g === 'trunk') continue;
          for (const t of part.list) {
            if (t.ghost) continue;
            const dx = t.x - p.x, dz = t.z - p.z;
            if (dx * dx + dz * dz > 3600) continue;
            tilt.x = Math.sin(time * 1.1 + t.ph) * 0.025;
            tilt.z = Math.cos(time * 0.9 + t.ph) * 0.025;
            part.im.setMatrixAt(t.idx, treeMatrix(t, part.k, tilt));
            dirty = true;
          }
          if (dirty) part.im.instanceMatrix.needsUpdate = true;
        }
      }
    });
    // ghost pool
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group(); g.visible = false; G.scene.add(g);
      const meshes = {};
      for (const type in partDefs) {
        meshes[type] = partDefs[type].map((k) => {
          const m = new THREE.Mesh(geoms[k.g], new THREE.MeshLambertMaterial({ color: k.c, transparent: true, opacity: 0.3, depthWrite: false, flatShading: k.g !== 'trunk' }));
          m.position.y = k.y; g.add(m); return m;
        });
      }
      ghosts.push({ g, meshes, tree: null });
    }
  }
  const ghosts = [];
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  function setTreeAlpha(t, a) {
    if (a > 0.99) {
      if (t.ghost) {
        // restore the real tree
        for (const part of parts[t.type]) { part.im.setMatrixAt(t.idx, treeMatrix(t, part.k)); part.im.instanceMatrix.needsUpdate = true; }
        t.ghost.g.visible = false; t.ghost.tree = null; t.ghost = null;
      }
      return;
    }
    if (!t.ghost) {
      const gh = ghosts.find((g) => !g.tree);
      if (!gh) return; // pool busy: just leave it
      gh.tree = t; t.ghost = gh;
      gh.g.position.set(t.x, 0, t.z); gh.g.rotation.y = t.rot; gh.g.scale.setScalar(t.s);
      for (const type in gh.meshes) gh.meshes[type].forEach((m) => (m.visible = type === t.type));
      gh.g.visible = true;
      for (const part of parts[t.type]) { part.im.setMatrixAt(t.idx, zero); part.im.instanceMatrix.needsUpdate = true; }
    }
    for (const m of t.ghost.meshes[t.type]) m.material.opacity = Math.max(0.18, a);
  }

  // ---------- decorative flowers (instanced, no interaction) ----------
  W.scatterFlowers = function () {
    const n = 450;
    const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 4), G.mat(0x3c9a3c), n);
    const head = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), n);
    const colors = [0xff6b8a, 0xffc2dc, 0xffffff, 0xb57bff, 0xffa0c8, 0x6bc5ff];
    let i = 0;
    for (let tries = 0; tries < 20000 && i < n; tries++) {
      const a = G.rand() * G.TAU, r = Math.sqrt(G.rand()) * (G.SAND_R - 4);
      const x = Math.sin(a) * r, z = -Math.cos(a) * r;
      if (G.distToPath(x, z) < 0.5 || Math.abs(r - G.TRACK_R) < 3) continue;
      dummy.position.set(x, 0.25, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      stem.setMatrixAt(i, dummy.matrix);
      dummy.position.y = 0.52; dummy.updateMatrix();
      head.setMatrixAt(i, dummy.matrix);
      head.setColorAt(i, col.set(colors[i % colors.length]));
      i++;
    }
    stem.count = head.count = i;
    G.scene.add(stem); G.scene.add(head);
  };

  // ---------- path-side fillers: lamps, benches, boing flowers, bushes ----------
  function lamp(x, z) {
    const g = G.group(x, z, 0);
    G.cyl(0.12, 0.15, 3.2, 0x44506a, 0, 0, 0, g, 8);
    const bulb = G.ball(0.35, G.mat(0xfff2a8, { emissive: 0xffe27a, emissiveIntensity: 0.6 }), 0, 3.4, 0, g);
    G.cone(0.45, 0.35, 0x44506a, 0, 3.55, 0, g, 8);
    G.addCircle(x, z, 0.25);
    G.addCull(g, x, z, 170);
    return bulb;
  }
  function bench(x, z, rot) {
    const g = G.group(x, z, rot);
    G.box(2.2, 0.15, 0.7, 0xb5713f, 0, 0.5, 0, g);
    G.box(2.2, 0.6, 0.12, 0xb5713f, 0, 0.75, -0.32, g);
    G.box(0.12, 0.5, 0.6, 0x555555, -0.9, 0, 0, g);
    G.box(0.12, 0.5, 0.6, 0x555555, 0.9, 0, 0, g);
    G.addBox(x, z, 1.15, 0.4, rot);
    G.addCull(g, x, z, 150);
  }
  W.boingFlower = function (x, z, color) {
    const g = G.group(x, z, G.rand() * G.TAU);
    G.cyl(0.07, 0.09, 1.1, 0x3c9a3c, 0, 0, 0, g, 6);
    const head = new THREE.Group(); head.position.y = 1.15; g.add(head);
    for (let i = 0; i < 6; i++) {
      const p = G.ball(0.28, color, Math.cos((i / 6) * G.TAU) * 0.35, 0, Math.sin((i / 6) * G.TAU) * 0.35, head, true);
      p.scale.set(0.28, 0.12, 0.28);
    }
    G.ball(0.22, 0xffc2dc, 0, 0.05, 0, head, true);
    head.rotation.x = -0.4;
    let bounce = 0;
    G.addTouch({ x, z, r: 1.0, cooldown: 0.8, onTouch() {
      bounce = 1; G.audio.play('boing');
      G.fx.burst(x, 1.3, z, [color, 0xffffff], 8, 3);
    } });
    G.onUpdate((dt, t) => {
      if (bounce > 0) bounce = Math.max(0, bounce - dt * 1.6);
      const k = Math.sin(bounce * 18) * bounce;
      g.scale.set(1 - k * 0.25, 1 + k * 0.5, 1 - k * 0.25);
      head.rotation.z = Math.sin(t * 1.5 + x) * 0.15;
    }, x, z, 60);
    G.addCull(g, x, z, 140);
  };
  function bush(x, z, s) {
    const g = G.group(x, z, G.rand() * 6);
    G.ball(1.0 * s, G.mat(0x3f9e45, { flatShading: true }), 0, 0.7 * s, 0, g, true);
    G.ball(0.75 * s, G.mat(0x4cae4c, { flatShading: true }), 0.8 * s, 0.5 * s, 0.2, g, true);
    G.addCircle(x, z, 1.0 * s);
    G.addCull(g, x, z, 150);
  }
  const flowerColors = [0xff5c8a, 0xff9ec4, 0xb57bff, 0xff4d4d, 0x4dc3ff, 0xffffff];
  W.fillPaths = function () {
    // along every spoke and round the ring: something every ~20 units
    const spots = [];
    for (const s of G.SPOKES) {
      for (let r = 34; r < s.end - 8; r += 20) spots.push({ r, ang: s.ang, side: (r / 20) % 2 < 1 ? 1 : -1, off: 4.6, spoke: true });
    }
    for (let a = 0; a < G.TAU; a += 20 / G.RING_R) spots.push({ r: G.RING_R, ang: a, ring: true });
    let i = 0;
    for (const sp of spots) {
      i++;
      let x, z, rot;
      if (sp.spoke) {
        const c = G.polar(sp.r, sp.ang);
        const nx = Math.cos(sp.ang), nz = Math.sin(sp.ang); // perpendicular to the spoke
        x = c.x + nx * sp.off * sp.side; z = c.z + nz * sp.off * sp.side;
        rot = -sp.ang + (sp.side > 0 ? Math.PI / 2 : -Math.PI / 2);
      } else {
        const side = i % 2 ? 1 : -1;
        const c = G.polar(G.RING_R + side * 5.2, sp.ang);
        x = c.x; z = c.z; rot = -sp.ang + (side > 0 ? Math.PI : 0);
        // skip near junctions with spokes
        if (G.SPOKES.some((s) => Math.abs(G.angDiff(s.ang, sp.ang)) * G.RING_R < 9)) continue;
      }
      if (!W.canPlace(x, z, 1.5, 0.5)) continue;
      const kind = i % 4;
      if (kind === 0) lamp(x, z);
      else if (kind === 1) {
        // cluster of boing flowers
        const col2 = flowerColors[i % flowerColors.length];
        for (let k = 0; k < 3; k++) W.boingFlower(x + G.rr(-1.2, 1.2), z + G.rr(-1.2, 1.2), col2);
      } else if (kind === 2) bench(x, z, rot);
      else bush(x, z, G.rr(0.8, 1.2));
    }
  };

  // ---------- signposts with picture icons ----------
  const iconDraw = {
    park(ctx, s) { // ferris wheel
      ctx.strokeStyle = '#e8467c'; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.arc(s / 2, s * 0.45, s * 0.3, 0, G.TAU); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * G.TAU; ctx.beginPath(); ctx.moveTo(s / 2, s * 0.45); ctx.lineTo(s / 2 + Math.cos(a) * s * 0.3, s * 0.45 + Math.sin(a) * s * 0.3); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(s * 0.35, s * 0.9); ctx.lineTo(s / 2, s * 0.45); ctx.lineTo(s * 0.65, s * 0.9); ctx.stroke();
    },
    farm(ctx, s) { // red barn
      ctx.fillStyle = '#d63c2f'; ctx.fillRect(s * 0.2, s * 0.45, s * 0.6, s * 0.4);
      ctx.beginPath(); ctx.moveTo(s * 0.12, s * 0.48); ctx.lineTo(s / 2, s * 0.15); ctx.lineTo(s * 0.88, s * 0.48); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(s * 0.4, s * 0.58, s * 0.2, s * 0.27);
    },
    forest(ctx, s) {
      ctx.fillStyle = '#7a4e32'; ctx.fillRect(s * 0.45, s * 0.7, s * 0.1, s * 0.18);
      ctx.fillStyle = '#2f8f5b';
      ctx.beginPath(); ctx.moveTo(s / 2, s * 0.1); ctx.lineTo(s * 0.2, s * 0.72); ctx.lineTo(s * 0.8, s * 0.72); ctx.fill();
    },
    beach(ctx, s) {
      ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(s * 0.5, s * 0.38, s * 0.18, 0, G.TAU); ctx.fill();
      ctx.strokeStyle = '#2f9fd8'; ctx.lineWidth = s * 0.07;
      for (let k = 0; k < 2; k++) { ctx.beginPath(); for (let i = 0; i <= 20; i++) { const x = s * 0.12 + (i / 20) * s * 0.76; ctx.lineTo(x, s * (0.7 + k * 0.14) + Math.sin(i * 0.9) * s * 0.03); } ctx.stroke(); }
    },
    home(ctx, s) {
      ctx.fillStyle = '#ffb347'; ctx.fillRect(s * 0.25, s * 0.45, s * 0.5, s * 0.4);
      ctx.fillStyle = '#e8467c'; ctx.beginPath(); ctx.moveTo(s * 0.15, s * 0.48); ctx.lineTo(s / 2, s * 0.15); ctx.lineTo(s * 0.85, s * 0.48); ctx.fill();
      ctx.fillStyle = '#8a5a3b'; ctx.fillRect(s * 0.43, s * 0.62, s * 0.14, s * 0.23);
    },
  };
  // the name printed under each picture (signposts and train stations)
  G.AREA_NAMES = { forest: 'Cupid Forest', park: 'Carnival', beach: 'Heart Beach', farm: 'Petting Zoo', home: 'Home' };
  const iconTex = {};
  G.getIcon = function (name) {
    if (!iconTex[name]) iconTex[name] = G.iconTexture((ctx, s) => {
      ctx.fillStyle = '#fffaf0'; G.roundRect(ctx, 4, 4, s - 8, s - 8, s * 0.15); ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = '#8a5a3b'; ctx.stroke();
      // picture in the top part of the board, name underneath
      ctx.save(); ctx.translate(s * 0.15, s * 0.03); ctx.scale(0.7, 0.7); iconDraw[name](ctx, s); ctx.restore();
      ctx.fillStyle = '#7a3b5e';
      ctx.font = `bold ${Math.round(s * 0.13)}px "Comic Sans MS", "Chalkboard SE", system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(G.AREA_NAMES[name] || name, s / 2, s * 0.84);
    }, 256);
    return iconTex[name];
  };
  // a post with a picture board; faceAng = direction the board faces (yaw)
  W.sign = function (x, z, icon, yaw, color) {
    const g = G.group(x, z, yaw);
    G.cyl(0.12, 0.12, 2.6, 0x8a5a3b, 0, 0, 0, g, 6);
    G.box(1.7, 1.7, 0.16, color || 0x8a5a3b, 0, 2.1, 0, g);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshLambertMaterial({ map: G.getIcon(icon) }));
    face.position.set(0, 2.95, 0.09); g.add(face);
    const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -0.09; g.add(back);
    G.addCircle(x, z, 0.2);
    G.addCull(g, x, z, 160);
  };
  W.signs = function () {
    for (const s of G.SPOKES) {
      // at the plaza: where this path goes
      const a = G.polar(28, s.ang + 0.13);
      W.sign(a.x, a.z, s.icon, -s.ang, s.color);
      // at the ring: the way home
      const b = G.polar(G.RING_R - 6, s.ang - 0.025);
      W.sign(b.x, b.z, 'home', -s.ang + Math.PI, 0xffb3d9);
    }
  };

  // ---------- clouds, birds, butterflies ----------
  W.ambient = function () {
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, fog: false, emissive: 0x666666 });
    const clouds = [];
    for (let i = 0; i < 26; i++) {
      const g = new THREE.Group();
      const n = 3 + Math.floor(G.rand() * 3);
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(G.geo.lowSphere, cloudMat);
        m.scale.set(G.rr(6, 10), G.rr(4, 6), G.rr(5, 8));
        m.position.set(k * 7 - n * 3.5, G.rr(-1, 2), G.rr(-3, 3));
        g.add(m);
      }
      g.position.set(G.rr(-450, 450), G.rr(75, 110), G.rr(-450, 450));
      G.scene.add(g); clouds.push(g);
    }
    // birds circling high up
    const birds = [];
    const wingGeo = new THREE.BoxGeometry(1.2, 0.08, 0.5);
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.8), G.mat(0x334455)); g.add(body);
      const lw = new THREE.Mesh(wingGeo, G.mat(0x334455)); lw.position.x = -0.65; g.add(lw);
      const rw = new THREE.Mesh(wingGeo, G.mat(0x334455)); rw.position.x = 0.65; g.add(rw);
      G.scene.add(g);
      const c = G.polar(G.rr(0, G.SAND_R), G.rand() * G.TAU);
      birds.push({ g, lw, rw, cx: c.x, cz: c.z, r: G.rr(15, 40), y: G.rr(22, 38), sp: G.rr(0.15, 0.3), ph: G.rand() * 10 });
    }
    // butterflies that hang around near Donny so there is always something to see
    const flies = [];
    const fwing = new THREE.PlaneGeometry(0.35, 0.3);
    const fcols = [0xffc2dc, 0xff7eb6, 0xd9a8ff, 0xffffff, 0xffa0c8];
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      const m = new THREE.MeshLambertMaterial({ color: fcols[i % fcols.length], side: THREE.DoubleSide });
      const l = new THREE.Mesh(fwing, m); l.position.x = -0.17; const lp = new THREE.Group(); lp.add(l); g.add(lp);
      const r = new THREE.Mesh(fwing, m); r.position.x = 0.17; const rp = new THREE.Group(); rp.add(r); g.add(rp);
      G.scene.add(g);
      flies.push({ g, lp, rp, x: 0, z: 0, y: 1, tx: 0, tz: 0, ph: G.rand() * 10, placed: false });
    }
    W.ambientState = { cloudMat, clouds, birds, flies };
    G.onUpdate((dt, t) => {
      for (const c of clouds) { c.position.x += dt * 1.5; if (c.position.x > 500) c.position.x = -500; }
      for (const b of birds) {
        const a = t * b.sp + b.ph;
        b.g.position.set(b.cx + Math.cos(a) * b.r, b.y + Math.sin(t + b.ph) * 1.5, b.cz + Math.sin(a) * b.r);
        b.g.rotation.y = -a;
        const f = Math.sin(t * 8 + b.ph) * 0.5;
        b.lw.rotation.z = f; b.rw.rotation.z = -f;
      }
      const p = G.player.pos;
      for (const f of flies) {
        const d = Math.hypot(f.x - p.x, f.z - p.z);
        if (!f.placed || d > 45) {
          const a = G.player.yaw + G.rr(-1.2, 1.2), r = G.rr(12, 30);
          f.x = p.x - Math.sin(a) * r; f.z = p.z - Math.cos(a) * r; f.placed = true;
          f.tx = f.x; f.tz = f.z;
        }
        if (Math.hypot(f.tx - f.x, f.tz - f.z) < 0.5) { f.tx = f.x + G.rr(-6, 6); f.tz = f.z + G.rr(-6, 6); }
        const dx = f.tx - f.x, dz = f.tz - f.z, dl = Math.hypot(dx, dz) || 1;
        f.x += (dx / dl) * dt * 1.6; f.z += (dz / dl) * dt * 1.6;
        f.y = 1.2 + Math.sin(t * 2 + f.ph) * 0.5;
        f.g.position.set(f.x, f.y, f.z);
        f.g.rotation.y = Math.atan2(dx, dz);
        const flap = Math.sin(t * 16 + f.ph) * 0.9;
        f.lp.rotation.z = flap; f.rp.rotation.z = -flap;
      }
    });
  };
})(window.G);
