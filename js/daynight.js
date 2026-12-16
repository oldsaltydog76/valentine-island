// Donny's Life - day and night. The grown-up key N swaps between a sunny day and a
// cosy moonlit night (deep blue, never black) with a warm sunset in between.
// Lamps, windows, the lighthouse and the stars glow at night; fireflies brighten.
(function (G) {
  'use strict';
  const D = (G.daynight = { k: 0, target: 0 });
  const FADE = 4; // seconds for a full change

  const C = (h) => new THREE.Color(h);
  const pal = {
    sky: [C(0xffd3e8), C(0x3a2a5e)],
    hemiSky: [C(0xffffff), C(0x9fb4ff)],
    hemiGround: [C(0x7fae5a), C(0x34465e)],
    sun: [C(0xfff4e0), C(0xbcd0ff)],
    sunset: C(0xffa77a),
  };
  const tmp = new THREE.Color();
  let hemi, sun, cloudMat, glows = [], windows = [], halos = [], sky, moon, starMat, beamMat, lastE = -1;

  D.toggle = function () {
    D.target = D.target > 0.5 ? 0 : 1;
    G.audio.play(D.target ? 'night' : 'day');
  };

  D.init = function () {
    hemi = G.lights.hemi; sun = G.lights.sun;
    const seenMat = new Set();
    // find the things that should glow, once
    G.scene.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = o.material;
      // street lamps and the train lamp get a soft halo (not the little headlights)
      if (m.emissive && m.emissive.getHex() === 0xffe27a && o.scale.x >= 0.3) addHalo(o);
      if (seenMat.has(m)) return;
      seenMat.add(m);
      if (m.emissive && m.emissive.getHex() === 0x666666 && m.fog === false) {
        cloudMat = { m, em: m.emissive.clone(), col: m.color.clone() };
      } else if (m.emissive && m.emissive.getHex() !== 0) glows.push({ m, base: m.emissiveIntensity });
      else if (m.emissive && m.color && m.color.getHex() === 0x9bdcff) windows.push(m);
      if (m.isMeshBasicMaterial && m.color.getHex() === 0xfff6c0) beamMat = { m, base: m.opacity };
    });
    // stars to collect glow a little more
    if (G.stars.list.length) { const m = G.stars.list[0].m.material; if (!glows.some((g) => g.m === m)) glows.push({ m, base: m.emissiveIntensity }); }
    buildSky();
    if (new URLSearchParams(location.search).has('night')) { D.k = D.target = 1; }
    apply(true);
    G.onUpdate((dt) => {
      if (D.k !== D.target) {
        const s = dt / FADE;
        D.k = D.target > D.k ? Math.min(D.target, D.k + s) : Math.max(D.target, D.k - s);
      }
      apply(false);
    });
  };

  let haloTex = null;
  function addHalo(bulb) {
    if (!haloTex) haloTex = G.iconTexture((ctx, s) => {
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,240,170,0.9)'); g.addColorStop(0.3, 'rgba(255,225,130,0.45)'); g.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    }, 64);
    if (halos.some((h) => h.bulb === bulb)) return;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    sp.position.copy(bulb.position);
    sp.scale.set(3.2, 3.2, 1);
    sp.visible = false;
    (bulb.parent || G.scene).add(sp);
    halos.push({ bulb, sp });
  }
  // shared halo material per sprite is fine: only ~60 lamps
  function buildSky() {
    sky = new THREE.Group();
    G.scene.add(sky);
    // star field on a big dome around Donny
    const n = 700, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 0.9 + 0.08, th = Math.random() * G.TAU, k = Math.sqrt(1 - u * u);
      p[i * 3] = Math.cos(th) * k * 600; p[i * 3 + 1] = u * 600 - 30; p[i * 3 + 2] = Math.sin(th) * k * 600;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    starMat = new THREE.PointsMaterial({ color: 0xfff8e0, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0, depthWrite: false });
    const st = new THREE.Points(g, starMat); st.frustumCulled = false; st.renderOrder = -1; sky.add(st);
    // a friendly moon high in the east
    moon = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false, transparent: true, opacity: 0 }));
    moon.position.set(330, 300, -220); sky.add(moon);
    sky.visible = false;
    G.onUpdate(() => { const P = G.player.pos; sky.position.set(P.x, 0, P.z); });
  }

  function lerp3(out, pair, e, sunsetAmt) {
    out.copy(pair[0]).lerp(pair[1], e);
    if (sunsetAmt) out.lerp(pal.sunset, sunsetAmt);
    return out;
  }

  function apply(force) {
    const k = D.k, e = k * k * (3 - 2 * k); // smooth in and out
    if (!force && Math.abs(e - lastE) < 1e-5) return;
    lastE = e;
    const sunset = Math.sin(e * Math.PI) * 0.55;
    lerp3(tmp, pal.sky, e, sunset);
    G.scene.background.copy(tmp); G.scene.fog.color.copy(tmp);
    document.body.style.background = '#' + tmp.getHexString();
    lerp3(hemi.color, pal.hemiSky, e, sunset * 0.5);
    lerp3(hemi.groundColor, pal.hemiGround, e, 0);
    hemi.intensity = 2.1 + (1.25 - 2.1) * e;
    lerp3(sun.color, pal.sun, e, sunset * 0.6);
    sun.intensity = 2.3 + (0.8 - 2.3) * e;
    for (const g of glows) g.m.emissiveIntensity = g.base * (1 + 1.6 * e);
    for (const m of windows) { m.emissive.setHex(0xffc861); m.emissiveIntensity = 0.75 * e; }
    for (const h of halos) { h.sp.visible = e > 0.02; h.sp.material.opacity = e * 0.85; }
    if (beamMat) beamMat.m.opacity = beamMat.base * (1 + 1.2 * e);
    if (cloudMat) {
      cloudMat.m.emissive.copy(cloudMat.em).multiplyScalar(1 - 0.85 * e);
      cloudMat.m.color.copy(cloudMat.col).multiply(tmp.setRGB(1 - 0.5 * e, 1 - 0.45 * e, 1 - 0.25 * e));
    }
    sky.visible = e > 0.02;
    starMat.opacity = G.clamp((e - 0.35) / 0.5, 0, 1);
    moon.material.opacity = G.clamp((e - 0.2) / 0.5, 0, 1);
    // butterflies and birds go to bed; fireflies take over
    const amb = G.world.ambientState;
    if (amb) {
      const day = 1 - G.clamp((e - 0.3) / 0.4, 0, 1);
      for (const f of amb.flies) { f.g.visible = day > 0.01; f.g.scale.setScalar(Math.max(0.01, day)); }
      for (const b of amb.birds) b.g.visible = e < 0.5;
    }
    const icon = document.getElementById('daynight');
    if (icon) icon.textContent = D.target ? '☾' : '☀';
  }
})(window.G);
