// Donny's Life - on-screen bubbles: a top-down island map with Donny's pin,
// and Donny's face, which pulls a new (always friendly) expression every few seconds.
(function (G) {
  'use strict';
  const H = (G.hud = {});
  const css = (c) => '#' + c.toString(16).padStart(6, '0');

  // ---------- map ----------
  const MAP_PX = 400;            // canvas resolution (shown smaller, so it stays crisp)
  const VIEW_R = G.ISLAND_R + 12;           // world radius that fits inside the bubble
  const K = MAP_PX / 2 / VIEW_R; // pixels per world unit
  const mx = (x) => MAP_PX / 2 + x * K;
  const my = (z) => MAP_PX / 2 + z * K; // north (-z) is up
  let mapCtx, bg;

  function ring(ctx, r, w, color) {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(w * K, 1.5);
    ctx.beginPath(); ctx.arc(mx(0), my(0), r * K, 0, G.TAU); ctx.stroke();
  }
  function disc(ctx, x, z, r, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(mx(x), my(z), Math.max(r * K, 1), 0, G.TAU); ctx.fill();
  }

  function drawBackground() {
    bg = document.createElement('canvas'); bg.width = bg.height = MAP_PX;
    const ctx = bg.getContext('2d');
    ctx.lineCap = 'round';
    // sea, shallow water, sand, grass
    ctx.fillStyle = '#2fa3db'; ctx.fillRect(0, 0, MAP_PX, MAP_PX);
    disc(ctx, 0, 0, G.ISLAND_R + 2, '#7fd3ee');
    disc(ctx, 0, 0, G.SEA_R, '#f3e1a8');
    disc(ctx, 0, 0, G.SAND_R, '#86d45e');
    // the forest floor is a little darker
    ctx.save();
    ctx.beginPath(); ctx.arc(mx(0), my(0), G.SAND_R * K, 0, G.TAU); ctx.clip();
    disc(ctx, G.FOREST.x, G.FOREST.z, G.FOREST.r, '#6fbf4a');
    ctx.restore();
    // ring path, train track, plaza
    ring(ctx, G.RING_R, 6, '#e0d6c2');
    ring(ctx, G.TRACK_R, 4, '#9a8c76');
    disc(ctx, 0, 0, 25, '#e8dcc8');
    disc(ctx, 0, 0, 11, '#d6c3a5');
    // coloured paths
    for (const p of G.paths) {
      ctx.strokeStyle = p.color !== undefined ? css(p.color) : '#e0d6c2';
      ctx.lineWidth = Math.max(p.w * K, 2.5);
      ctx.beginPath(); ctx.moveTo(mx(p.x1), my(p.z1)); ctx.lineTo(mx(p.x2), my(p.z2)); ctx.stroke();
    }
    // ponds, stream, fountain
    ctx.fillStyle = '#5ec4f0'; ctx.strokeStyle = '#5ec4f0';
    for (const w of G.waterZones) {
      if (w.r !== undefined) disc(ctx, w.x, w.z, w.r, '#5ec4f0');
      else {
        ctx.lineWidth = Math.max(w.w * K, 2);
        ctx.beginPath(); ctx.moveTo(mx(w.x1), my(w.z1)); ctx.lineTo(mx(w.x2), my(w.z2)); ctx.stroke();
      }
    }
    // trees
    for (const t of G.world.trees) {
      disc(ctx, t.x, t.z, 1.9 * t.s, t.type === 'pine' ? '#2f8f5b' : '#3f9e45');
    }
    // houses and other big buildings (the larger solid boxes)
    ctx.fillStyle = '#fff6e6'; ctx.strokeStyle = '#b07a52'; ctx.lineWidth = 1.5;
    for (const c of G.colliders) {
      if (c.kind !== 'b' || Math.min(c.hw, c.hd) < 1.6 || c.ymin > 0.5) continue;
      ctx.save();
      ctx.translate(mx(c.x), my(c.z)); ctx.rotate(-c.rot);
      ctx.fillRect(-c.hw * K, -c.hd * K, c.hw * 2 * K, c.hd * 2 * K);
      ctx.strokeRect(-c.hw * K, -c.hd * K, c.hw * 2 * K, c.hd * 2 * K);
      ctx.restore();
    }
    // big picture icons for each area (the same pictures as the signposts)
    const icon = (name, x, z, size) => {
      const img = G.getIcon(name).image;
      const s = size || 50;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowOffsetY = 2; ctx.shadowBlur = 3;
      ctx.drawImage(img, mx(x) - s / 2, my(z) - s / 2, s, s);
      ctx.restore();
    };
    const A = G.AREAS;
    for (const [name, a] of [['forest', A.forest], ['farm', A.farm], ['park', A.park], ['park', A.fair], ['farm', A.mill], ['beach', A.beach]]) icon(name, a.x, a.z, 40);
    const b = G.village && G.village.balloon;
    icon('home', b ? b.position.x : 0, b ? b.position.z : 0, 40);
    // soft inner shading at the bubble's edge
    const g = ctx.createRadialGradient(MAP_PX / 2, MAP_PX / 2, MAP_PX * 0.38, MAP_PX / 2, MAP_PX / 2, MAP_PX * 0.5);
    g.addColorStop(0, 'rgba(0,30,60,0)'); g.addColorStop(1, 'rgba(0,30,60,.22)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, MAP_PX, MAP_PX);
  }

  function drawPin(ctx, x, z, yaw, t) {
    const px = mx(x), py = my(z);
    // pulsing ring on the ground
    const pr = 10 + ((t * 1.2) % 1) * 18;
    ctx.strokeStyle = 'rgba(255,75,62,' + (1 - ((t * 1.2) % 1)) * 0.8 + ')';
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, pr, 0, G.TAU); ctx.stroke();
    // which way Donny is facing: a soft cone
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), a = Math.atan2(fz, fx);
    const cone = ctx.createRadialGradient(px, py, 4, px, py, 34);
    cone.addColorStop(0, 'rgba(255,255,255,.85)'); cone.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cone;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 34, a - 0.5, a + 0.5); ctx.closePath(); ctx.fill();
    // ground dot + shadow
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(px, py + 1, 7, 3.5, 0, 0, G.TAU); ctx.fill();
    // the pin bobs gently
    const hop = Math.abs(Math.sin(t * 3)) * 5;
    const top = py - 30 - hop, R = 12;
    ctx.fillStyle = '#ff4b3e'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py - hop * 0.3);
    ctx.bezierCurveTo(px - 6, top + R * 1.7, px - R, top + R * 1.2, px - R, top);
    ctx.arc(px, top, R, Math.PI, 0);
    ctx.bezierCurveTo(px + R, top + R * 1.2, px + 6, top + R * 1.7, px, py - hop * 0.3);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // a little pink heart in the pin
    G.drawHeart(ctx, px, top, 7, '#ff4d79');
  }

  // ---------- face ----------
  const FACE_PX = 240;
  let faceCtx, faceEl;
  const EXPR = ['smile', 'grin', 'surprised', 'giggle', 'wink', 'tongue', 'cheeky', 'whistle', 'love'];
  let expr = 'smile', exprT = 3, blinkT = 2.5, blink = 0, lookX = 0, lookTo = 0, lookT = 1.5, lastDraw = '';

  function drawFace(t) {
    const ctx = faceCtx, S = FACE_PX, cx = S / 2, cy = S * 0.56, R = S * 0.33;
    const key = expr + '|' + (blink > 0) + '|' + lookX.toFixed(2) + '|' + (expr === 'whistle' || expr === 'love' ? Math.floor(t * 6) : '');
    if (key === lastDraw) return;
    lastDraw = key;
    ctx.clearRect(0, 0, S, S);
    // background
    const g = ctx.createRadialGradient(cx, S * 0.4, S * 0.1, cx, cx, S * 0.6);
    g.addColorStop(0, '#d9f2ff'); g.addColorStop(1, '#9fd8ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    // shirt collar
    ctx.fillStyle = '#ff4b3e';
    ctx.beginPath(); ctx.ellipse(cx, S * 1.02, S * 0.36, S * 0.2, 0, 0, G.TAU); ctx.fill();
    // ears + head
    ctx.fillStyle = '#ffd2a6';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + sx * R * 0.98, cy + R * 0.05, R * 0.2, 0, G.TAU); ctx.fill(); }
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, G.TAU); ctx.fill();
    // cap
    ctx.fillStyle = '#2fb5ff';
    ctx.beginPath(); ctx.arc(cx, cy - R * 0.22, R * 1.04, Math.PI * 1.03, Math.PI * 1.97); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1f9be0';
    ctx.beginPath(); ctx.ellipse(cx, cy - R * 0.24, R * 0.86, R * 0.17, 0, 0, G.TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy - R * 1.24, R * 0.09, 0, G.TAU); ctx.fill(); // button on top
    // cheeks
    const blush = expr === 'love' || expr === 'giggle' ? 'rgba(255,120,140,.75)' : 'rgba(255,154,162,.8)';
    ctx.fillStyle = blush;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sx * R * 0.58, cy + R * 0.3, R * 0.17, R * 0.11, 0, 0, G.TAU); ctx.fill(); }

    // eyes
    const ex = R * 0.34, ey = cy + R * 0.06, er = R * 0.13;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const closedEye = (x, happy) => {
      ctx.strokeStyle = '#222'; ctx.lineWidth = R * 0.07;
      ctx.beginPath();
      if (happy) ctx.arc(x, ey + er * 0.4, er, Math.PI * 1.15, Math.PI * 1.85);
      else { ctx.moveTo(x - er, ey); ctx.lineTo(x + er, ey); }
      ctx.stroke();
    };
    const openEye = (x, scale) => {
      const r = er * (scale || 1);
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(x + lookX * r * 0.35, ey, r * 0.85, r, 0, 0, G.TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + lookX * r * 0.35 + r * 0.3, ey - r * 0.35, r * 0.3, 0, G.TAU); ctx.fill();
    };
    const heartEye = (x) => {
      const p = 1 + Math.sin(t * 10) * 0.08;
      G.drawHeart(ctx, x, ey + er * 0.2, er * 2.4 * p, '#ff4d79');
    };
    for (const sx of [-1, 1]) {
      const x = cx + sx * ex;
      if (expr === 'giggle') closedEye(x, true);
      else if (expr === 'love') heartEye(x);
      else if (expr === 'wink' && sx === 1) closedEye(x, true);
      else if (blink > 0) closedEye(x, false);
      else openEye(x, expr === 'surprised' ? 1.25 : 1);
    }
    // eyebrows for a few faces
    if (expr === 'surprised' || expr === 'cheeky') {
      ctx.strokeStyle = '#7a4e32'; ctx.lineWidth = R * 0.06;
      for (const sx of [-1, 1]) {
        const lift = expr === 'surprised' ? R * 0.12 : (sx === 1 ? R * 0.1 : 0);
        ctx.beginPath(); ctx.arc(cx + sx * ex, ey - lift + R * 0.02, er * 1.5, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke();
      }
    }

    // mouth
    const my0 = cy + R * 0.42;
    ctx.strokeStyle = '#8a2a2a'; ctx.fillStyle = '#8a2a2a'; ctx.lineWidth = R * 0.07;
    if (expr === 'smile' || expr === 'wink') {
      ctx.beginPath(); ctx.arc(cx, my0 - R * 0.12, R * 0.26, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
    } else if (expr === 'grin' || expr === 'giggle' || expr === 'love') {
      // big open "D" smile with a tongue
      ctx.beginPath(); ctx.moveTo(cx - R * 0.3, my0 - R * 0.06);
      ctx.quadraticCurveTo(cx, my0 - R * 0.0, cx + R * 0.3, my0 - R * 0.06);
      ctx.quadraticCurveTo(cx + R * 0.26, my0 + R * 0.34, cx, my0 + R * 0.34);
      ctx.quadraticCurveTo(cx - R * 0.26, my0 + R * 0.34, cx - R * 0.3, my0 - R * 0.06);
      ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - R * 0.3, my0 - R * 0.08, R * 0.6, R * 0.09);
      ctx.fillStyle = '#ff7a8a'; ctx.beginPath(); ctx.ellipse(cx, my0 + R * 0.32, R * 0.16, R * 0.11, 0, 0, G.TAU); ctx.fill();
      ctx.restore();
    } else if (expr === 'surprised') {
      ctx.beginPath(); ctx.ellipse(cx, my0 + R * 0.06, R * 0.1, R * 0.14, 0, 0, G.TAU); ctx.fill();
    } else if (expr === 'tongue') {
      ctx.beginPath(); ctx.moveTo(cx - R * 0.24, my0); ctx.quadraticCurveTo(cx, my0 + R * 0.14, cx + R * 0.24, my0); ctx.stroke();
      ctx.fillStyle = '#ff6f86';
      ctx.beginPath(); ctx.moveTo(cx - R * 0.11, my0 + R * 0.06);
      ctx.lineTo(cx - R * 0.11, my0 + R * 0.2); ctx.arc(cx, my0 + R * 0.2, R * 0.11, Math.PI, 0, true);
      ctx.lineTo(cx + R * 0.11, my0 + R * 0.06); ctx.fill();
      ctx.strokeStyle = '#e0506a'; ctx.lineWidth = R * 0.025;
      ctx.beginPath(); ctx.moveTo(cx, my0 + R * 0.1); ctx.lineTo(cx, my0 + R * 0.22); ctx.stroke();
    } else if (expr === 'cheeky') {
      ctx.beginPath(); ctx.moveTo(cx - R * 0.2, my0 + R * 0.04); ctx.quadraticCurveTo(cx + R * 0.05, my0 + R * 0.12, cx + R * 0.26, my0 - R * 0.06); ctx.stroke();
    } else if (expr === 'whistle') {
      ctx.beginPath(); ctx.arc(cx + R * 0.05, my0 + R * 0.06, R * 0.07, 0, G.TAU); ctx.lineWidth = R * 0.05; ctx.stroke();
      // a little music note floating away
      const f = (t * 0.8) % 1, nx = cx + R * (0.45 + f * 0.4), ny = my0 - R * (0.1 + f * 0.7);
      ctx.globalAlpha = 1 - f;
      ctx.fillStyle = '#2f8fd8'; ctx.strokeStyle = '#2f8fd8'; ctx.lineWidth = R * 0.04;
      ctx.beginPath(); ctx.ellipse(nx, ny, R * 0.07, R * 0.055, -0.4, 0, G.TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(nx + R * 0.06, ny); ctx.lineTo(nx + R * 0.06, ny - R * 0.25); ctx.lineTo(nx + R * 0.16, ny - R * 0.2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function newExpression() {
    let n;
    do { n = EXPR[Math.floor(Math.random() * EXPR.length)]; } while (n === expr);
    // plain smile turns up a bit more often so the silly faces stay special
    if (Math.random() < 0.2 && expr !== 'smile') n = 'smile';
    expr = n;
    exprT = 2.5 + Math.random() * 3;
    faceEl.classList.remove('pop'); void faceEl.offsetWidth; faceEl.classList.add('pop');
  }

  // ---------- setup & update ----------
  H.init = function () {
    const mc = document.getElementById('map-canvas');
    mc.width = mc.height = MAP_PX; mapCtx = mc.getContext('2d');
    const fc = document.getElementById('face-canvas');
    fc.width = fc.height = FACE_PX; faceCtx = fc.getContext('2d');
    faceEl = document.getElementById('face');
    drawBackground();
  };

  let acc = 0;
  H.update = function (dt, t) {
    // face timing
    exprT -= dt; if (exprT <= 0) newExpression();
    blinkT -= dt; if (blinkT <= 0) { blink = 0.13; blinkT = 2 + Math.random() * 3.5; }
    if (blink > 0) blink -= dt;
    lookT -= dt; if (lookT <= 0) { lookTo = [-1, 0, 0, 1][Math.floor(Math.random() * 4)]; lookT = 1.5 + Math.random() * 3; }
    lookX += (lookTo - lookX) * G.damp(8, dt);
    if (Math.abs(lookX - lookTo) < 0.02) lookX = lookTo;

    // redraw about 30 times a second: plenty for a slow bobbing pin, and nearly free
    acc += dt;
    if (acc < 1 / 30) return;
    acc = 0;
    drawFace(t);
    const c = G.player.camTarget();
    mapCtx.drawImage(bg, 0, 0);
    drawPin(mapCtx, c.x, c.z, c.yaw, t);
  };
})(window.G);
