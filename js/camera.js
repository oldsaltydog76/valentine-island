// Donny's Life - fixed third-person chase camera. Smoothly follows behind Donny,
// never controlled by the mouse, and fades anything that would block the view.
(function (G) {
  'use strict';
  const C = (G.cameraRig = {});
  let cam, yaw = 0, look = new THREE.Vector3(), ready = false, softT = 0;
  const want = new THREE.Vector3();

  C.init = function (camera) { cam = camera; };
  C.snap = function () { ready = false; };
  C.soft = function () { softT = 1; }; // ease after rides instead of snapping

  C.update = function (dt) {
    const t = G.player.camTarget();
    if (!ready) {
      yaw = t.yaw;
    } else {
      yaw += G.angDiff(yaw, t.yaw) * G.damp(3.2, dt);
    }
    want.set(t.x + Math.sin(yaw) * t.dist, t.y + t.height, t.z + Math.cos(yaw) * t.dist);
    // keep the camera above whatever is under it
    const gh = G.heightAt(want.x, want.z);
    if (want.y < gh + 1.5) want.y = gh + 1.5;
    const lx = t.x - Math.sin(yaw) * 2.5, lz = t.z - Math.cos(yaw) * 2.5;
    if (!ready) {
      cam.position.copy(want); look.set(lx, t.y + 1.3, lz); ready = true;
    } else {
      const k = G.damp(softT > 0 ? 3 : 7, dt);
      softT = Math.max(0, softT - dt);
      cam.position.lerp(want, k);
      look.x += (lx - look.x) * G.damp(9, dt);
      look.y += (t.y + 1.3 - look.y) * G.damp(9, dt);
      look.z += (lz - look.z) * G.damp(9, dt);
    }
    cam.lookAt(look);
    fadeBlockers(dt, t);
  };

  // anything near the line from camera to Donny turns see-through
  function fadeBlockers(dt, t) {
    const ax = cam.position.x, az = cam.position.z, bx = t.x, bz = t.z;
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    for (const o of G.occluders) {
      const ox = o.x - bx, oz = o.z - bz;
      let target = 1;
      if (ox * ox + oz * oz < 900) {
        const s = G.clamp(((o.x - ax) * dx + (o.z - az) * dz) / L2, 0, 1.05);
        const px = ax + dx * s, pz = az + dz * s;
        const d = Math.hypot(o.x - px, o.z - pz);
        if (d < o.r + 0.8 && s < 1.02) target = 0.25;
      }
      if (target === 1 && o.a === 1) continue;
      o.a += (target - o.a) * G.damp(8, dt);
      if (o.a > 0.985 && target === 1) o.a = 1;
      o.setAlpha(o.a);
    }
  }
})(window.G);
