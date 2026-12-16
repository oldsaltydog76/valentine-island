// Donny's Life - the forest floor: rocks, sticks, grass tufts, daisies, tulips,
// bluebells and small climbable boulders, plus coloured forest fireflies that come and
// swirl round Donny for a little while, then drift home (they never leave the forest).
// Everything is instanced and split into tiles so far-off tiles cost nothing.
(function (G) {
  'use strict';
  const N = (G.nature = {});
  const TILE = 60;        // tile size for distance culling
  const CULL = 95;        // small things further than this (tile centre to Donny) are hidden

  // ---------- where things may go ----------
  const inForest = (x, z) => Math.hypot(x - G.FOREST.x, z - G.FOREST.z) < G.FOREST.r;
  let treeCells = null;
  function nearTree(x, z, within, minTrunk) {
    // returns false if inside a trunk; true if a tree is within `within`
    const cx = Math.floor(x / 10), cz = Math.floor(z / 10), reach = Math.ceil(within / 10);
    let near = false;
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
      const c = treeCells.get((cx + i) * 1000 + (cz + j)); if (!c) continue;
      for (const t of c) {
        const d = Math.hypot(t.x - x, t.z - z);
        if (d < 0.45 * t.s + minTrunk) return 'trunk';
        if (d < within) near = true;
      }
    }
    return near;
  }
  // clear: distance from paths/trunks; needTrees: outside the forest, only close to trees
  function okSpot(x, z, clear) {
    const r = Math.hypot(x, z);
    if (r > G.SAND_R || r < 70) return false;
    if (Math.abs(r - G.TRACK_R) < 4 + clear) return false;
    if (G.distToPath(x, z) < 1.2 + clear) return false;
    for (const k of G.keepOut) if (Math.hypot(x - k.x, z - k.z) < k.r) return false;
    if (G.isWater(x, z)) return false;
    if (G.heightAt(x, z) > 0) return false; // no decor on platforms, ramps or hills
    const nt = nearTree(x, z, 9, 0.6 + clear);
    if (nt === 'trunk') return false;
    if (!inForest(x, z) && !nt) return false;
    return true;
  }
  // random spot: 70% inside the forest disc, the rest anywhere on the island
  function randomSpot() {
    if (G.rand() < 0.7) {
      const a = G.rand() * G.TAU, r = Math.sqrt(G.rand()) * G.FOREST.r;
      return { x: G.FOREST.x + Math.cos(a) * r, z: G.FOREST.z + Math.sin(a) * r };
    }
    const a = G.rand() * G.TAU, r = 70 + Math.sqrt(G.rand()) * (G.SAND_R - 70);
    return { x: Math.sin(a) * r, z: -Math.cos(a) * r };
  }

  // ---------- geometry helpers ----------
  // merge parts [{geo, color, matrix}] into one non-indexed geometry with vertex colours
  function mergeGeoms(parts) {
    const pos = [], nor = [], col = [];
    const c = new THREE.Color();
    for (const p of parts) {
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      if (p.matrix) g.applyMatrix4(p.matrix);
      const P = g.attributes.position.array, Nn = g.attributes.normal.array;
      for (let i = 0; i < P.length; i += 3) {
        pos.push(P[i], P[i + 1], P[i + 2]); nor.push(Nn[i], Nn[i + 1], Nn[i + 2]);
        const y = P[i + 1];
        c.set(p.color);
        if (p.grad) c.lerp(new THREE.Color(p.grad[0]), G.clamp((y - p.grad[1]) / (p.grad[2] - p.grad[1]), 0, 1));
        col.push(c.r, c.g, c.b);
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  }
  const mtx = (x, y, z, rx, ry, rz, sx, sy, sz) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0);
    o.scale.set(sx || 1, sy === undefined ? (sx || 1) : sy, sz === undefined ? (sx || 1) : sz);
    o.updateMatrix(); return o.matrix;
  };
  function jitter(geo, amt) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    // move shared corners together so the rock stays closed
    const P = g.attributes.position.array, seen = new Map();
    for (let i = 0; i < P.length; i += 3) {
      const k = P[i].toFixed(3) + ',' + P[i + 1].toFixed(3) + ',' + P[i + 2].toFixed(3);
      if (!seen.has(k)) seen.set(k, 1 + G.rr(-amt, amt));
      const s = seen.get(k);
      P[i] *= s; P[i + 1] *= s; P[i + 2] *= s;
    }
    g.computeVertexNormals();
    return g;
  }

  // gentle wind sway in the vertex shader (free on the CPU)
  const sway = { value: 0 };
  function swayMaterial(amount) {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSway = sway;
      sh.vertexShader = 'uniform float uSway;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;
          float hy = max(position.y, 0.0);
          transformed.x += sin(uSway * 1.7 + ph) * ${amount.toFixed(3)} * hy;
          transformed.z += cos(uSway * 1.3 + ph) * ${(amount * 0.7).toFixed(3)} * hy;
        #endif`);
    };
    m.customProgramCacheKey = () => 'sway' + amount;
    return m;
  }

  // ---------- tiled instanced batches ----------
  function Batch(geo, mat, opts) {
    this.geo = geo; this.mat = mat; this.opts = opts || {}; this.tiles = new Map();
  }
  Batch.prototype.add = function (x, z, matrix, color) {
    const k = Math.floor(x / TILE) * 1000 + Math.floor(z / TILE);
    if (!this.tiles.has(k)) this.tiles.set(k, []);
    this.tiles.get(k).push({ matrix: matrix.clone(), color });
  };
  Batch.prototype.build = function () {
    let count = 0;
    for (const list of this.tiles.values()) {
      const im = new THREE.InstancedMesh(this.geo, this.mat, list.length);
      list.forEach((it, i) => {
        im.setMatrixAt(i, it.matrix);
        if (it.color !== undefined) im.setColorAt(i, new THREE.Color(it.color));
      });
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = !!this.opts.cast; im.receiveShadow = !!this.opts.receive;
      im.computeBoundingSphere();
      G.scene.add(im);
      // cull by the centre of the instances in this tile
      const c = im.boundingSphere.center;
      G.addCull(im, c.x, c.z, (this.opts.cull || CULL) + im.boundingSphere.radius * 0.5);
      count += list.length;
    }
    return count;
  };

  // ---------- the pieces ----------
  function makeGeometries() {
    const geos = {};
    // rock: a lumpy, flat-bottomed pebble
    geos.rock = jitter(new THREE.IcosahedronGeometry(1, 0), 0.22);
    // boulder: exactly the walk-on hump shape (G.moundGeometry), grey with a mossy top,
    // so Donny's feet sit right on the stone everywhere
    geos.boulder = mergeGeoms([{ geo: G.moundGeometry(9, 6), color: 0xc8c8c8, grad: [0x7fc25a, 0.5, 0.75] }]);
    // stick: lying along x, with a little fork twig
    {
      const c = new THREE.CylinderGeometry(0.055, 0.07, 1, 5, 1, true);
      const t = new THREE.CylinderGeometry(0.035, 0.045, 0.4, 4, 1, true);
      geos.stick = mergeGeoms([
        { geo: c, color: 0x8a5a3b, matrix: mtx(0, 0.06, 0, 0, 0, Math.PI / 2) },
        { geo: t, color: 0x7a4e32, matrix: mtx(0.12, 0.06, 0.13, Math.PI / 2, 0, 0.9) },
      ]);
    }
    // grass tuft: 6 blades fanning out, darker at the root
    {
      const parts = [];
      for (let i = 0; i < 6; i++) {
        const h = 0.45 + (i % 3) * 0.14, a = (i / 6) * G.TAU + 0.4;
        const blade = new THREE.ConeGeometry(0.06, h, 3, 1, true); blade.translate(0, h / 2, 0);
        parts.push({ geo: blade, color: 0x3f8f3a, grad: [0x9be36a, 0, 0.7],
          matrix: mtx(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35) });
      }
      geos.tuft = mergeGeoms(parts);
    }
    // little stem with leaves, used by all flowers
    const stem = (parts, x, z, h, lean) => {
      const s = new THREE.CylinderGeometry(0.022, 0.03, h, 3, 1, true); s.translate(0, h / 2, 0);
      parts.push({ geo: s, color: 0x3c9a3c, matrix: mtx(x, 0, z, lean, 0, 0) });
      const leaf = new THREE.ConeGeometry(0.06, 0.22, 3, 1, true); leaf.translate(0, 0.11, 0);
      parts.push({ geo: leaf, color: 0x4cae4c, matrix: mtx(x, 0, z, 0, 0, 0.6) });
    };
    // daisy patch: white petal discs with sunny middles
    {
      const parts = [];
      for (let i = 0; i < 5; i++) {
        const x = G.rr(-0.45, 0.45), z = G.rr(-0.45, 0.45), h = G.rr(0.3, 0.5);
        stem(parts, x, z, h, 0);
        const petals = new THREE.CircleGeometry(0.17, 7); petals.rotateX(-Math.PI / 2);
        parts.push({ geo: petals, color: 0xffffff, matrix: mtx(x, h, z, G.rr(-0.3, 0.3), 0, G.rr(-0.3, 0.3)) });
        parts.push({ geo: new THREE.OctahedronGeometry(0.07, 0), color: 0xffb3d1, matrix: mtx(x, h + 0.03, z) });
      }
      geos.daisy = mergeGeoms(parts);
    }
    // tulip patch: cups in bright mixed colours
    {
      const parts = [], cols = [0xff4b5c, 0xff7eb6, 0xffc2dc, 0xb57bff, 0xffa0c8];
      for (let i = 0; i < 4; i++) {
        const x = G.rr(-0.4, 0.4), z = G.rr(-0.4, 0.4), h = G.rr(0.45, 0.65);
        stem(parts, x, z, h, 0);
        const cup = new THREE.CylinderGeometry(0.12, 0.07, 0.22, 5, 1); cup.translate(0, 0.11, 0);
        parts.push({ geo: cup, color: cols[(i + Math.floor(G.rand() * 5)) % cols.length], matrix: mtx(x, h - 0.02, z) });
      }
      geos.tulip = mergeGeoms(parts);
    }
    // bluebell patch: bent stems with little hanging bells
    {
      const parts = [], blues = [0x6f8cff, 0x8a7bff, 0x5fa8ff];
      for (let i = 0; i < 4; i++) {
        const x = G.rr(-0.4, 0.4), z = G.rr(-0.4, 0.4), h = G.rr(0.4, 0.55), yaw = G.rand() * G.TAU;
        stem(parts, x, z, h, 0);
        const top = new THREE.CylinderGeometry(0.018, 0.022, 0.25, 3, 1, true); top.translate(0, 0.125, 0);
        parts.push({ geo: top, color: 0x3c9a3c, matrix: mtx(x, h, z, 0, yaw, 1.1) });
        for (let b = 0; b < 3; b++) {
          const bell = new THREE.ConeGeometry(0.06, 0.11, 5, 1, true);
          const d = 0.06 + b * 0.07;
          parts.push({ geo: bell, color: blues[(i + b) % 3],
            matrix: mtx(x + Math.cos(yaw) * d * 1.6, h + 0.02 - b * 0.07 + 0.02, z - Math.sin(yaw) * d * 1.6) });
        }
      }
      geos.bluebell = mergeGeoms(parts);
    }
    return geos;
  }

  N.build = function () {
    // trees into a quick grid for "near a tree" checks
    treeCells = new Map();
    for (const t of G.world.trees) {
      const k = Math.floor(t.x / 10) * 1000 + Math.floor(t.z / 10);
      if (!treeCells.has(k)) treeCells.set(k, []); treeCells.get(k).push(t);
    }
    const geos = makeGeometries();
    const plain = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    const colored = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, flatShading: true });
    const B = {
      rock: new Batch(geos.rock, plain, { receive: true }),
      boulder: new Batch(geos.boulder, colored, { cast: true, receive: true, cull: 150 }),
      stick: new Batch(geos.stick, colored),
      tuft: new Batch(geos.tuft, swayMaterial(0.12)),
      daisy: new Batch(geos.daisy, swayMaterial(0.08)),
      tulip: new Batch(geos.tulip, swayMaterial(0.08)),
      bluebell: new Batch(geos.bluebell, swayMaterial(0.08)),
    };
    const counts = {};
    // the island shrank to about half its area (2026-12-02): same density, half as many
    const place = (kind, n, clear, fn) => {
      n = Math.round(n * 0.5);
      let i = 0;
      for (let tries = 0; tries < n * 12 && i < n; tries++) {
        const p = randomSpot();
        if (!okSpot(p.x, p.z, clear)) continue;
        if (fn(p.x, p.z) !== false) i++;
      }
      counts[kind] = i;
    };

    // small boulders first: walk-up mounds, kept well apart from everything
    N.boulders = [];
    place('boulder', 45, 2.6, (x, z) => {
      for (const b of N.boulders) if (Math.hypot(b.x - x, b.z - z) < b.r + 6) return false;
      const R = G.rr(1.4, 1.9);
      const grey = G.pick([0x9a9ea0, 0x8f9499, 0xa8a49a, 0x8c968e]);
      const mr = R * 1.25, mh = R * 0.68;
      B.boulder.add(x, z, mtx(x, 0, z, 0, G.rand() * G.TAU, 0, mr, mh, mr), grey);
      const s = G.addSurface({ kind: 'mound', x, z, r: mr, h: mh });
      N.boulders.push({ x, z, r: R * 1.25, h: s.h });
      G.addKeepOut(x, z, R * 1.3);
    });
    const rocks = [0xa9a9a9, 0x8f9399, 0xc2beb6, 0x8fa37a];
    place('rock', 520, 0, (x, z) => {
      const s = G.rr(0.18, 0.55);
      B.rock.add(x, z, mtx(x, s * 0.2, z, G.rr(-0.3, 0.3), G.rand() * G.TAU, 0, s, s * G.rr(0.45, 0.7), s * G.rr(0.7, 1)), G.pick(rocks));
    });
    place('stick', 360, 0, (x, z) => {
      const L = G.rr(0.8, 1.9);
      B.stick.add(x, z, mtx(x, 0, z, 0, G.rand() * G.TAU, 0, L, 1, 1));
    });
    const tuftTints = [0xffffff, 0xe6f5c8, 0xd2ecb0, 0xf0ffd8];
    place('tuft', 1400, 0, (x, z) => {
      const s = G.rr(0.8, 1.5);
      B.tuft.add(x, z, mtx(x, 0, z, 0, G.rand() * G.TAU, 0, s, s * G.rr(0.8, 1.2), s), G.pick(tuftTints));
    });
    const flower = (kind, n) => place(kind, n, 0, (x, z) => {
      const s = G.rr(0.9, 1.3);
      B[kind].add(x, z, mtx(x, 0, z, 0, G.rand() * G.TAU, 0, s, s, s));
    });
    flower('daisy', 300); flower('tulip', 280); flower('bluebell', 240);

    for (const k in B) B[k].build();
    N.counts = counts;
    G.onUpdate((dt, t) => { sway.value = t; });

    fireflies();
  };

  // ---------- fireflies ----------
  function fireflies() {
    const homes = [];
    // fireflies live only in the forest
    const F = G.FOREST;
    for (let tries = 0; tries < 12000 && homes.length < 300; tries++) {
      const a = G.rand() * G.TAU, r = Math.sqrt(G.rand()) * F.r;
      const p = { x: F.x + Math.cos(a) * r, z: F.z + Math.sin(a) * r };
      if (!okSpot(p.x, p.z, 0)) continue;
      homes.push(p);
    }
    const n = homes.length;
    const palette = [0xd9ff5a, 0xff7ed2, 0x7ad8ff, 0xffb3d9, 0xc59bff, 0xfff27a];
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const flies = homes.map((h, i) => {
      const c = new THREE.Color(palette[i % palette.length]);
      const f = { hx: h.x, hz: h.z, x: h.x, y: 1, z: h.z, c, ph: G.rand() * 100, sp: G.rr(0.25, 0.6),
        rad: G.rr(0.8, 2.2), hy: G.rr(0.6, 2.4), mode: 0, tm: 0, w: 0, tw: G.rr(1.5, 3.5) };
      pos[i * 3] = h.x; pos[i * 3 + 1] = f.hy; pos[i * 3 + 2] = h.z;
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      return f;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    geo.boundingSphere.radius += 10;
    const tex = G.iconTexture((ctx, s) => {
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    }, 64);
    const mat = new THREE.PointsMaterial({ size: 0.45, map: tex, vertexColors: true, transparent: true, opacity: 0.4,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const points = new THREE.Points(geo, mat);
    points.renderOrder = 5;
    G.scene.add(points);
    N.fireflies = { points, mat, flies };

    let lastK = -1;
    G.onUpdate((dt, t) => {
      // brighter and bigger at night
      const k = G.daynight ? G.daynight.k : 0;
      if (k !== lastK) { mat.opacity = 0.45 + 0.55 * k; mat.size = 0.5 + 0.4 * k; lastK = k; }
      const P = G.player.pos;
      const px = P.x, pz = P.z, py = P.y;
      // fireflies never follow Donny further than just past the forest edge
      const donnyIn = Math.hypot(px - F.x, pz - F.z) < F.r + 5;
      for (let i = 0; i < n; i++) {
        const f = flies[i];
        // resting: keep counting down even while Donny is far away
        if (f.mode === 2 && (f.tm -= dt) <= 0) f.mode = 0;
        const dhx = f.hx - px, dhz = f.hz - pz;
        if (dhx * dhx + dhz * dhz > 4900 && f.w === 0 && f.mode === 0) continue; // far away: leave it be
        // modes: 0 idle at home, 1 swirling round Donny (6-10s), 2 resting at home (15-25s)
        const dx = f.x - px, dz = f.z - pz;
        if (f.mode === 0) {
          if (donnyIn && dx * dx + dz * dz < 25) { f.mode = 1; f.tm = G.rr(6, 10); }
        } else if (f.mode === 1) {
          f.tm -= dt;
          if (f.tm <= 0 || !donnyIn) { f.mode = 2; f.tm = G.rr(15, 25); }
        }
        const on = f.mode === 1;
        f.w += ((on ? 1 : 0) - f.w) * G.damp(on ? 1.6 : 0.6, dt);
        if (f.w < 0.002 && !on) f.w = 0;
        // home loop
        const a = t * f.sp + f.ph;
        const hx = f.hx + Math.cos(a) * f.rad + Math.sin(a * 2.3) * 0.4;
        const hz = f.hz + Math.sin(a * 0.8) * f.rad;
        const hy = G.heightAt(f.hx, f.hz) + f.hy + Math.sin(a * 3.1) * 0.35;
        // orbit round Donny
        const oa = t * 1.4 + f.ph, orad = 1.3 + Math.sin(t * 0.9 + f.ph) * 0.4;
        const ox = px + Math.cos(oa) * orad, oz = pz + Math.sin(oa) * orad;
        const oy = py + 1.0 + Math.sin(t * 2 + f.ph) * 0.5;
        const w = f.w;
        // ease the actual position so swaps never jump
        const e = G.damp(4, dt);
        f.x += (hx + (ox - hx) * w - f.x) * e;
        f.y += (hy + (oy - hy) * w - f.y) * e;
        f.z += (hz + (oz - hz) * w - f.z) * e;
        pos[i * 3] = f.x; pos[i * 3 + 1] = f.y; pos[i * 3 + 2] = f.z;
        // twinkle
        const b = 0.55 + 0.45 * Math.sin(t * f.tw + f.ph);
        col[i * 3] = f.c.r * b; col[i * 3 + 1] = f.c.g * b; col[i * 3 + 2] = f.c.b * b;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    });
  }
})(window.G);
