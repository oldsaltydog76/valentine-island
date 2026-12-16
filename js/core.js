// Shared, small building blocks for Valentine Island.
window.V = {
  interactables: [],
  updaters: [],
  obstacles: [],
  vehicles: [],
  player: null,
  activeVehicle: null,
  ride: null,
  time: 0,
};

(function (V) {
  'use strict';
  const materials = new Map();
  const colorKey = (color) => typeof color === 'number' ? color : Number(color.replace('#', '0x'));

  V.mat = function (color, options) {
    const key = colorKey(color) + JSON.stringify(options || {});
    if (!materials.has(key)) materials.set(key, new THREE.MeshLambertMaterial(Object.assign({ color: colorKey(color) }, options || {})));
    return materials.get(key);
  };
  V.group = function (x, y, z, parent) {
    const group = new THREE.Group();
    group.position.set(x || 0, y || 0, z || 0);
    (parent || V.scene).add(group);
    return group;
  };
  V.box = function (w, h, d, color, x, y, z, parent, options) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), V.mat(color, options));
    mesh.position.set(x || 0, (y || 0) + h / 2, z || 0);
    if (!options || options.shadow !== false) mesh.castShadow = mesh.receiveShadow = true;
    (parent || V.scene).add(mesh);
    return mesh;
  };
  V.ball = function (r, color, x, y, z, parent, scale) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), V.mat(color));
    mesh.position.set(x || 0, y || 0, z || 0);
    if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.castShadow = mesh.receiveShadow = true;
    (parent || V.scene).add(mesh);
    return mesh;
  };
  V.cylinder = function (top, bottom, height, color, x, y, z, parent, segments) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, segments || 16), V.mat(color));
    mesh.position.set(x || 0, (y || 0) + height / 2, z || 0);
    mesh.castShadow = mesh.receiveShadow = true;
    (parent || V.scene).add(mesh);
    return mesh;
  };
  V.groundDisc = function (x, z, radius, color, y) {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), V.mat(color));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y || 0.02, z);
    mesh.receiveShadow = true;
    V.scene.add(mesh);
    return mesh;
  };
  V.addPath = function (x1, z1, x2, z2, width, color) {
    const dx = x2 - x1, dz = z2 - z1, length = Math.hypot(dx, dz);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, length), V.mat(color));
    mesh.position.set((x1 + x2) / 2, 0.06, (z1 + z2) / 2);
    mesh.rotation.y = Math.atan2(dx, dz);
    mesh.receiveShadow = true;
    V.scene.add(mesh);
    return mesh;
  };
  V.heartGeometry = function () {
    if (V._heartGeometry) return V._heartGeometry;
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.62);
    shape.bezierCurveTo(-0.15, -0.42, -0.72, -0.04, -0.72, 0.34);
    shape.bezierCurveTo(-0.72, 0.84, -0.08, 0.88, 0, 0.42);
    shape.bezierCurveTo(0.08, 0.88, 0.72, 0.84, 0.72, 0.34);
    shape.bezierCurveTo(0.72, -0.04, 0.15, -0.42, 0, -0.62);
    V._heartGeometry = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 2 });
    V._heartGeometry.center();
    return V._heartGeometry;
  };
  V.heart = function (color, x, y, z, parent, scale) {
    const mesh = new THREE.Mesh(V.heartGeometry(), V.mat(color));
    mesh.position.set(x || 0, y || 0, z || 0);
    if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.castShadow = true;
    (parent || V.scene).add(mesh);
    return mesh;
  };
  V.addInteractable = (item) => V.interactables.push(item);
  V.onUpdate = (fn) => V.updaters.push(fn);
  V.addObstacle = (x, z, radius) => V.obstacles.push({ x, z, radius });
  V.resolve = function (x, z, radius) {
    const p = { x, z };
    for (let pass = 0; pass < 3; pass++) {
      for (const o of V.obstacles) {
        let dx = p.x - o.x, dz = p.z - o.z;
        const d = Math.hypot(dx, dz), min = radius + o.radius;
        if (d >= min) continue;
        if (d < 0.001) { dx = 1; dz = 0; }
        const len = Math.hypot(dx, dz) || 1;
        p.x = o.x + dx / len * min;
        p.z = o.z + dz / len * min;
      }
    }
    const edge = Math.hypot(p.x, p.z), limit = 94 - radius;
    if (edge > limit) { p.x *= limit / edge; p.z *= limit / edge; }
    return p;
  };
  V.message = function (text) {
    const el = document.getElementById('message');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(V._messageTimer);
    V._messageTimer = setTimeout(() => el.classList.remove('show'), 2400);
  };
  V.startRide = function (config) {
    if (V.ride || V.activeVehicle) return;
    V.ride = Object.assign({ elapsed: 0, duration: 10, exit: null, onProgress: null, onEnd: null }, config);
    V.player.riding = true;
    V.player.root.visible = false;
    V.message(config.message || 'Here we go!');
  };
  V.updateRide = function (dt) {
    if (!V.ride) return;
    const ride = V.ride;
    ride.elapsed += dt;
    const progress = Math.min(1, ride.elapsed / ride.duration);
    if (ride.positionAt) {
      const p = ride.positionAt(progress);
      V.player.pos.set(p.x, p.y, p.z);
      if (p.yaw !== undefined) V.player.yaw = p.yaw;
    }
    if (ride.onProgress) ride.onProgress(progress);
    if (progress >= 1) {
      V.ride = null;
      V.player.riding = false;
      V.player.root.visible = true;
      if (ride.exit) V.player.pos.set(ride.exit.x, 0, ride.exit.z);
      if (ride.onEnd) ride.onEnd();
      V.message('Back at the start!');
    }
  };
})(window.V);
