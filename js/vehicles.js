// Two simple driveable vehicles that stay on the island paths.
(function (V) {
  'use strict';
  function makeVehicle(name, x, z, color, tractor) {
    const group = V.group(x, 0, z);
    V.box(2.1, 0.65, 3.2, color, 0, 0.7, 0, group);
    V.box(1.65, 0.9, 1.45, tractor ? '#e7f2ef' : '#a9ddff', 0, 1.3, -0.12, group);
    V.box(1.95, 0.18, 0.5, tractor ? '#e2b83f' : '#fff3c6', 0, 0.62, -1.54, group);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const wheel = V.cylinder(0.48, 0.48, 0.28, '#35343c', sx * 1.04, 0.12, sz * 1.03, group, 12);
      wheel.rotation.z = Math.PI / 2;
    }
    if (tractor) {
      V.box(0.18, 1.7, 0.18, '#e2b83f', 0, 1.8, 1.05, group);
      V.cylinder(0.72, 0.72, 0.35, '#35343c', 0, 0.12, 1.25, group, 12);
    } else {
      V.box(1.5, 0.12, 0.15, '#453b4b', 0, 1.72, -0.9, group);
    }
    const vehicle = { name, x, z, yaw: 0, speed: tractor ? 3.3 : 4.3, group, radius: 1.6 };
    V.vehicles.push(vehicle);
    V.addInteractable({
      x, z, r: 3.6, label: `Drive the ${name}`,
      enabled: () => !V.activeVehicle && !V.ride,
      use() { V.enterVehicle(vehicle); },
    });
    return vehicle;
  }

  V.enterVehicle = function (vehicle) {
    if (V.ride || V.activeVehicle) return;
    V.activeVehicle = vehicle;
    V.player.root.visible = false;
    V.player.pos.set(vehicle.x, 0, vehicle.z);
    V.player.yaw = vehicle.yaw;
    V.message(`Let’s drive the ${vehicle.name}!`);
  };
  V.exitVehicle = function () {
    const vehicle = V.activeVehicle;
    if (!vehicle) return;
    V.activeVehicle = null;
    const x = vehicle.x + Math.sin(vehicle.yaw + Math.PI / 2) * 4.5;
    const z = vehicle.z + Math.cos(vehicle.yaw + Math.PI / 2) * 4.5;
    const free = V.resolve(x, z, 0.55);
    V.player.pos.set(free.x, 0, free.z);
    V.player.yaw = vehicle.yaw;
    V.player.root.visible = true;
    V.message('Back on foot!');
  };

  V.vehiclesBuild = function () {
    makeVehicle('little car', 7, 21, '#e85e87', false);
    makeVehicle('tractor', -19, 20, '#67ae58', true);
  };
})(window.V);
