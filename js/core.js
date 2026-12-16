// Donny's Life - shared helpers: materials, shapes, collision, ground heights,
// interactables, particles and canvas icons. Everything hangs off window.G.
window.G = window.G || {};
(function (G) {
  'use strict';

  G.TAU = Math.PI * 2;
  // Compact island (2026-12-02): areas sit close round the village, everything keeps its size.
  G.ISLAND_R = 217;   // island radius (sand reaches the edge)
  G.SEA_R = 203;      // shallow water starts here
  G.WALL_R = 211;     // soft invisible wall
  G.SAND_R = 179;     // the sandy beach ring starts here
  G.RING_R = 145;     // ring path radius
  G.TRACK_R = 169;    // train track radius
  G.SPAWN = { x: 0, z: 46, yaw: 0 };
  G.FOREST = { x: 0, z: -125, r: 70 }; // the dense forest disc (north)
  // where each area is (used by the map bubble)
  G.AREAS = {
    forest: { x: -22, z: -118 }, park: { x: -104, z: -2 }, fair: { x: -80, z: 84 },
    farm: { x: 110, z: -46 }, mill: { x: 82, z: 92 }, beach: { x: 0, z: 168 },
  };

  // polar helper: ang 0 = north (-z), PI/2 = east (+x)
  G.polar = (r, ang) => ({ x: Math.sin(ang) * r, z: -Math.cos(ang) * r });
  // move a whole area: keeps the old coordinates readable, shifts them by (dx, dz)
  G.mover = (dx, dz) => (x, z) => [x + dx, z + dz];
  // beach things keep their distance from the water's edge (the old shoreline was at 286)
  G.shore = function (x, z) {
    const r = Math.hypot(x, z), k = (r - (286 - G.SEA_R)) / r;
    return [x * k, z * k];
  };

  // deterministic random so the island is the same every time
  let seed = 20261201;
  G.rand = function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  G.rr = (a, b) => a + G.rand() * (b - a);
  G.pick = (arr) => arr[Math.floor(G.rand() * arr.length)];
  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.damp = (k, dt) => 1 - Math.exp(-k * dt);
  G.angDiff = (a, b) => { let d = (b - a) % G.TAU; if (d > Math.PI) d -= G.TAU; if (d < -Math.PI) d += G.TAU; return d; };

  // ---------- materials & shapes ----------
  const matCache = {};
  G.mat = function (color, opts) {
    const key = color + (opts ? JSON.stringify(opts) : '');
    if (!matCache[key]) matCache[key] = new THREE.MeshLambertMaterial(Object.assign({ color }, opts || {}));
    return matCache[key];
  };
  G.geo = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sphere: new THREE.SphereGeometry(1, 16, 12),
    lowSphere: new THREE.IcosahedronGeometry(1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
    cone: new THREE.ConeGeometry(1, 1, 12),
  };
  function finish(m, parent, shadow) {
    if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
    (parent || G.scene).add(m);
    return m;
  }
  // box with its BOTTOM at y
  G.box = function (w, h, d, color, x, y, z, parent, shadow) {
    const m = new THREE.Mesh(G.geo.box, typeof color === 'object' ? color : G.mat(color));
    m.scale.set(w, h, d); m.position.set(x || 0, (y || 0) + h / 2, z || 0);
    return finish(m, parent, shadow);
  };
  // cylinder with its BOTTOM at y
  G.cyl = function (rTop, rBot, h, color, x, y, z, parent, seg, shadow) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, seg || 14);
    const m = new THREE.Mesh(g, typeof color === 'object' ? color : G.mat(color));
    m.position.set(x || 0, (y || 0) + h / 2, z || 0);
    return finish(m, parent, shadow);
  };
  G.cone = function (r, h, color, x, y, z, parent, seg, shadow) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 12), typeof color === 'object' ? color : G.mat(color));
    m.position.set(x || 0, (y || 0) + h / 2, z || 0);
    return finish(m, parent, shadow);
  };
  // sphere centred at y
  G.ball = function (r, color, x, y, z, parent, low, shadow) {
    const m = new THREE.Mesh(low ? G.geo.lowSphere : G.geo.sphere, typeof color === 'object' ? color : G.mat(color, low ? { flatShading: true } : null));
    m.scale.setScalar(r); m.position.set(x || 0, y || 0, z || 0);
    return finish(m, parent, shadow);
  };
  G.group = function (x, z, rot, parent) {
    const g = new THREE.Group();
    g.position.set(x || 0, 0, z || 0); g.rotation.y = rot || 0;
    (parent || G.scene).add(g);
    return g;
  };
  // flat strip on the ground (paths, water) from (x1,z1) to (x2,z2)
  G.strip = function (x1, z1, x2, z2, width, color, y) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, len), typeof color === 'object' ? color : G.mat(color));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = Math.atan2(dx, dz) + Math.PI; // rotate plane's length axis onto the segment
    m.position.set((x1 + x2) / 2, y || 0.02, (z1 + z2) / 2);
    m.receiveShadow = true;
    G.scene.add(m);
    return m;
  };
  G.disc = function (x, z, r, color, y, seg) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, seg || 40), typeof color === 'object' ? color : G.mat(color));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y || 0.02, z); m.receiveShadow = true;
    G.scene.add(m);
    return m;
  };

  // Make every mesh in a group fade-able (own materials), returns setAlpha(a)
  G.makeFadeable = function (obj) {
    const mats = [];
    obj.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        mats.push(o.material);
      }
    });
    let cur = 1;
    return function setAlpha(a) {
      if (Math.abs(a - cur) < 0.002) return;
      cur = a;
      const t = a < 0.995;
      for (const m of mats) {
        m.opacity = a; m.transparent = t; m.depthWrite = !t;
      }
    };
  };

  // ---------- spatial grid ----------
  const CELL = 16;
  function Grid() { this.cells = new Map(); this.stamp = 0; }
  Grid.prototype.insert = function (item, x, z, r) {
    const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
    const z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const k = i * 100000 + j;
      let c = this.cells.get(k); if (!c) { c = []; this.cells.set(k, c); }
      c.push(item);
    }
  };
  Grid.prototype.query = function (x, z, r, out) {
    out.length = 0; this.stamp++;
    const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
    const z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const c = this.cells.get(i * 100000 + j); if (!c) continue;
      for (const it of c) { if (it._s !== this.stamp) { it._s = this.stamp; out.push(it); } }
    }
    return out;
  };

  // ---------- colliders (walls, trunks, posts) ----------
  // circle: {x,z,r}; box: {x,z,hw,hd,rot}; optional ymin/ymax (vertical extent)
  const colGrid = new Grid();
  G.colliders = [];
  G.addCircle = function (x, z, r, opts) {
    const c = Object.assign({ kind: 'c', x, z, r, ymin: -10, ymax: 1e9 }, opts || {});
    G.colliders.push(c); colGrid.insert(c, x, z, r); return c;
  };
  G.addBox = function (x, z, hw, hd, rot, opts) {
    const c = Object.assign({ kind: 'b', x, z, hw, hd, rot: rot || 0, cos: Math.cos(rot || 0), sin: Math.sin(rot || 0), ymin: -10, ymax: 1e9 }, opts || {});
    G.colliders.push(c); colGrid.insert(c, x, z, Math.hypot(hw, hd)); return c;
  };
  // static colliders whose bounds come within r of (x,z); fills and returns out (use your own array)
  G.collidersNear = (x, z, r, out) => colGrid.query(x, z, r, out);
  // moving things (train cars, parked vehicles, villagers): objects with x,z,r,active
  G.dynColliders = [];

  const tmpList = [];
  // pushes p ({x,z}) out of everything; returns number of hits. y = feet height, h = body height
  G.resolve = function (p, r, y, h, ignore) {
    y = y || 0; h = h || 1.5;
    let hits = 0;
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      colGrid.query(p.x, p.z, r + 2, tmpList);
      for (const c of tmpList) {
        if (y >= c.ymax - 0.05 || y + h <= c.ymin) continue;
        if (c.kind === 'c') {
          const dx = p.x - c.x, dz = p.z - c.z, rr = r + c.r, d2 = dx * dx + dz * dz;
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) || 1e-4;
            const push = rr - d;
            p.x += (dx / d) * push; p.z += (dz / d) * push;
            hits++; moved = true;
          }
        } else {
          // into box local space
          const dx = p.x - c.x, dz = p.z - c.z;
          const lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos;
          const cx = G.clamp(lx, -c.hw, c.hw), cz = G.clamp(lz, -c.hd, c.hd);
          let ox = lx - cx, oz = lz - cz, d2 = ox * ox + oz * oz;
          if (d2 < r * r) {
            let nx, nz;
            if (d2 > 1e-8) {
              const d = Math.sqrt(d2), push = r - d;
              nx = lx + (ox / d) * push; nz = lz + (oz / d) * push;
            } else {
              // centre inside the box: leave by the nearest side
              const px = c.hw - Math.abs(lx), pz = c.hd - Math.abs(lz);
              if (px < pz) { nx = (lx >= 0 ? 1 : -1) * (c.hw + r); nz = lz; }
              else { nz = (lz >= 0 ? 1 : -1) * (c.hd + r); nx = lx; }
            }
            // back to world
            p.x = c.x + nx * c.cos + nz * c.sin;
            p.z = c.z - nx * c.sin + nz * c.cos;
            hits++; moved = true;
          }
        }
      }
      for (const c of G.dynColliders) {
        if (!c.active || c === ignore) continue;
        const dx = p.x - c.x, dz = p.z - c.z, rr = r + c.r, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && y < (c.top || 3)) {
          const d = Math.sqrt(d2) || 1e-4, push = rr - d;
          p.x += (dx / d) * push; p.z += (dz / d) * push;
          hits++; moved = true;
        }
      }
      if (!moved) break;
    }
    return hits;
  };
  G.isFree = function (x, z, r, y) {
    const p = { x, z };
    return G.resolve(p, r, y || 0) === 0 && Math.hypot(x, z) < G.WALL_R - r;
  };
  // find the closest free spot around (x,z)
  G.findFree = function (x, z, r) {
    if (G.isFree(x, z, r)) return { x, z };
    for (let d = 1; d < 40; d += 1) {
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * G.TAU;
        const nx = x + Math.cos(ang) * d, nz = z + Math.sin(ang) * d;
        if (G.isFree(nx, nz, r)) return { x: nx, z: nz };
      }
    }
    return { x: G.SPAWN.x, z: G.SPAWN.z };
  };

  // ---------- walkable surfaces (platforms, ramps, bouncy things) ----------
  // {kind:'box',x,z,hw,hd,rot,h} | {kind:'ramp',...,h0,h1 (along local z from -hd to +hd)}
  // | {kind:'circle',x,z,r,h} | {kind:'mound',x,z,r,h}; optional bounce (jump speed)
  const surfGrid = new Grid();
  G.surfaces = [];
  G.addSurface = function (s) {
    if (s.rot === undefined) s.rot = 0;
    s.cos = Math.cos(s.rot); s.sin = Math.sin(s.rot);
    G.surfaces.push(s);
    surfGrid.insert(s, s.x, s.z, s.r || Math.hypot(s.hw, s.hd));
    return s;
  };
  // the one hump shape used by both mound physics and mound meshes (t = distance / radius)
  G.moundProfile = (t) => 0.5 + 0.5 * Math.cos(Math.min(1, t) * Math.PI);
  // unit-radius, unit-height mesh of that hump; scale (r, h, r) to match a mound surface exactly
  G.moundGeometry = function (radialSegs, rings) {
    const pts = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      pts.push(new THREE.Vector2(t * 1.0, G.moundProfile(t)));
    }
    pts[0].x = 0.0001; // closed top
    pts.reverse();     // outer edge first so faces point outwards/up
    const g = new THREE.LatheGeometry(pts, radialSegs);
    g.computeVertexNormals();
    return g;
  };
  const surfList = [];
  const groundRes = { h: 0, s: null };
  G.groundAt = function (x, z) {
    let best = 0, bs = null;
    surfGrid.query(x, z, 0.1, surfList);
    for (const s of surfList) {
      let h = -1;
      if (s.kind === 'circle' || s.kind === 'mound') {
        const d = Math.hypot(x - s.x, z - s.z);
        if (d < s.r) h = s.kind === 'circle' ? s.h : s.h * G.moundProfile(d / s.r);
      } else {
        const dx = x - s.x, dz = z - s.z;
        const lx = dx * s.cos - dz * s.sin, lz = dx * s.sin + dz * s.cos;
        if (Math.abs(lx) <= s.hw && Math.abs(lz) <= s.hd) {
          h = s.kind === 'box' ? s.h : s.h0 + (s.h1 - s.h0) * ((lz + s.hd) / (2 * s.hd));
        }
      }
      if (h > best) { best = h; bs = s; }
    }
    groundRes.h = best; groundRes.s = bs;
    return groundRes;
  };
  G.heightAt = (x, z) => G.groundAt(x, z).h;

  // shallow water zones (walk through and splash)
  G.waterZones = []; // {x,z,r} circles or {x1,z1,x2,z2,w} strips
  G.isWater = function (x, z) {
    if (Math.hypot(x, z) > G.SEA_R) return true;
    for (const w of G.waterZones) {
      if (w.r !== undefined) { if (Math.hypot(x - w.x, z - w.z) < w.r) return true; }
      else {
        const dx = w.x2 - w.x1, dz = w.z2 - w.z1, L2 = dx * dx + dz * dz;
        const t = G.clamp(((x - w.x1) * dx + (z - w.z1) * dz) / L2, 0, 1);
        if (Math.hypot(x - (w.x1 + dx * t), z - (w.z1 + dz * t)) < w.w / 2) return true;
      }
    }
    return false;
  };

  // areas where scattered trees/decor must not go
  G.keepOut = []; // {x,z,r}
  G.addKeepOut = (x, z, r) => G.keepOut.push({ x, z, r });

  // ---------- interaction registries ----------
  // Enter-key things: {x,z,r,y, enabled(), use()}
  G.interactables = [];
  // walk-into things: {x,z,r, h (max height above ground), cooldown, onTouch(player)}
  G.touchables = [];
  G.addTouch = (t) => { t._cd = 0; if (t.cooldown === undefined) t.cooldown = 1; G.touchables.push(t); return t; };
  // per-frame updates: {x,z,range, fn(dt,time)} (x undefined = always)
  G.updaters = [];
  G.onUpdate = (fn, x, z, range) => G.updaters.push({ fn, x, z, range: range || 90 });
  // camera see-through: {x,z,r,setAlpha(a)}
  G.occluders = [];
  G.addOccluder = (x, z, r, setAlpha) => { const o = { x, z, r, setAlpha, a: 1 }; G.occluders.push(o); return o; };

  // ---------- particles ----------
  G.fx = {
    pool: [], live: [],
    init() {
      const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      for (let i = 0; i < 400; i++) {
        const m = new THREE.Mesh(geo, G.mat(0xffffff));
        m.visible = false; G.scene.add(m);
        this.pool.push({ m, vx: 0, vy: 0, vz: 0, life: 0, max: 1, g: 9 });
      }
    },
    burst(x, y, z, color, count, speed, opts) {
      opts = opts || {};
      for (let i = 0; i < count; i++) {
        const p = this.pool.pop(); if (!p) return;
        const a = Math.random() * G.TAU, up = opts.up !== undefined ? opts.up : 0.6;
        const s = speed * (0.4 + Math.random() * 0.6);
        p.vx = Math.cos(a) * s * (opts.spread || 1);
        p.vz = Math.sin(a) * s * (opts.spread || 1);
        p.vy = (up + Math.random()) * s * (opts.lift || 1);
        if (opts.sphere) { // fireworks: all directions
          const u = Math.random() * 2 - 1, th = Math.random() * G.TAU, k = Math.sqrt(1 - u * u);
          p.vx = k * Math.cos(th) * s; p.vz = k * Math.sin(th) * s; p.vy = u * s;
        }
        p.g = opts.g !== undefined ? opts.g : 9;
        p.life = p.max = (opts.life || 0.9) * (0.6 + Math.random() * 0.6);
        const c = Array.isArray(color) ? color[Math.floor(Math.random() * color.length)] : color;
        p.m.material = G.mat(c, { emissive: opts.glow ? c : 0x000000 });
        p.m.position.set(x, y, z); p.m.visible = true;
        p.m.scale.setScalar(opts.size || 1);
        this.live.push(p);
      }
    },
    update(dt) {
      for (let i = this.live.length - 1; i >= 0; i--) {
        const p = this.live[i];
        p.life -= dt;
        if (p.life <= 0) { p.m.visible = false; this.live.splice(i, 1); this.pool.push(p); continue; }
        p.vy -= p.g * dt;
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
        if (p.m.position.y < 0.05) { p.m.position.y = 0.05; p.vy *= -0.3; p.vx *= 0.7; p.vz *= 0.7; }
        p.m.rotation.x += dt * 5; p.m.rotation.y += dt * 4;
        const k = Math.min(1, p.life / p.max * 2);
        p.m.scale.setScalar((p.m.userData.s || 1) * k);
      }
    },
  };

  // ---------- canvas icons (no text needed) ----------
  G.iconTexture = function (draw, size) {
    size = size || 128;
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d');
    draw(ctx, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  G.roundRect = function (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };
  G.drawHeart = function (ctx, cx, cy, s, color) {
    ctx.fillStyle = color || '#ff4d79';
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.35);
    ctx.bezierCurveTo(cx - s * 0.9, cy - s * 0.25, cx - s * 0.4, cy - s * 0.85, cx, cy - s * 0.35);
    ctx.bezierCurveTo(cx + s * 0.4, cy - s * 0.85, cx + s * 0.9, cy - s * 0.25, cx, cy + s * 0.35);
    ctx.fill();
  };
  G.drawStar = function (ctx, cx, cy, r, color) {
    ctx.fillStyle = color || '#ffd23f';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  };
  G.sprite = function (tex, size) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(size, size, 1);
    G.scene.add(s);
    return s;
  };
})(window.G);
