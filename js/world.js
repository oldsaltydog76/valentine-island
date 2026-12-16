// The small island, its town hub and the paths between its places.
(function (V) {
  'use strict';
  const areas = {
    zoo: { x: -55, z: -6 },
    forest: { x: 0, z: -64 },
    carnival: { x: 54, z: -4 },
    balloon: { x: -43, z: 52 },
    town: { x: 0, z: 0 },
  };
  V.areas = areas;
  V.world = {};

  function house(x, z, wall, roof) {
    const g = V.group(x, 0, z);
    V.box(5.2, 3.4, 4.5, wall, 0, 0, 0, g);
    const top = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2.6, 4), V.mat(roof));
    top.position.set(0, 4.7, 0);
    top.rotation.y = Math.PI / 4;
    top.castShadow = true;
    g.add(top);
    V.box(1, 2, 0.16, '#a35f48', 0, 0, 2.34, g);
    V.box(1, 0.9, 0.12, '#a9ddff', -1.5, 1.55, 2.36, g);
    V.box(1, 0.9, 0.12, '#a9ddff', 1.5, 1.55, 2.36, g);
    V.addObstacle(x, z, 3.4);
  }
  function tree(x, z, size) {
    const g = V.group(x, 0, z);
    V.cylinder(0.28 * size, 0.42 * size, 2.7 * size, '#8a5a3b', 0, 0, 0, g, 8);
    V.ball(2.1 * size, '#54a95b', 0, 3.6 * size, 0, g);
    V.ball(1.45 * size, '#69bd67', -0.8 * size, 4.2 * size, 0.2 * size, g);
    V.addObstacle(x, z, 0.7 * size);
  }
  function sign(x, z, titleColor) {
    V.cylinder(0.12, 0.15, 2.5, '#8a5a3b', x, 0, z, null, 8);
    V.box(2.3, 1, 0.2, titleColor, x, 2.45, z);
    V.heart('#fff2f7', x, 3.05, z + 0.13, null, [0.48, 0.48, 0.48]);
  }

  V.world.build = function () {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), V.mat('#55bce4'));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.35;
    V.scene.add(sea);
    V.groundDisc(0, 0, 98, '#f4d5a5', 0);
    V.groundDisc(0, 0, 91, '#87d366', 0.03);
    V.groundDisc(0, 0, 18, '#e8d9bd', 0.08);

    // Four broad paths join the town to each small area.
    V.addPath(0, 0, -55, -6, 5, '#f3a5c5');
    V.addPath(0, 0, 0, -64, 5, '#b68a62');
    V.addPath(0, 0, 54, -4, 5, '#f3a5c5');
    V.addPath(0, 0, -43, 52, 5, '#f3a5c5');
    V.addPath(-55, -6, -43, 52, 3.5, '#e6c696');
    V.addPath(-43, 52, 54, -4, 3.5, '#e6c696');
    V.addPath(54, -4, 0, -64, 3.5, '#e6c696');

    // Town hub and fountain.
    for (const [x, z, wall, roof] of [
      [-10, -9, '#fff0d6', '#e96d7e'], [10, -9, '#e2f4ff', '#58a8d7'],
      [-10, 10, '#ffe4f0', '#ce6c9a'], [10, 10, '#f3f5d4', '#78ad55'],
    ]) house(x, z, wall, roof);
    V.cylinder(4.5, 4.5, 0.55, '#c6b8a5', 0, 0, 0, null, 32);
    const water = new THREE.Mesh(new THREE.CircleGeometry(3.9, 32), V.mat('#70cce8'));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.6, 0);
    V.scene.add(water);
    V.cylinder(0.9, 1.2, 1.7, '#c6b8a5', 0, 0.55, 0, null, 20);
    V.cylinder(1.7, 0.7, 0.4, '#c6b8a5', 0, 2.2, 0, null, 20);
    V.ball(0.48, '#9de7f5', 0, 3.25, 0);
    V.addObstacle(0, 0, 4.8);

    // Petting zoo, forest, carnival and balloon clearing are deliberately compact.
    V.groundDisc(areas.zoo.x, areas.zoo.z, 15, '#b7e58a', 0.07);
    V.groundDisc(areas.forest.x, areas.forest.z, 26, '#68ae62', 0.07);
    V.groundDisc(areas.carnival.x, areas.carnival.z, 22, '#f2c5dc', 0.07);
    V.groundDisc(areas.balloon.x, areas.balloon.z, 13, '#ffe8b7', 0.07);
    for (let i = 0; i < 13; i++) {
      const a = i / 13 * Math.PI * 2, r = 18 + (i % 3) * 2.4;
      tree(Math.cos(a) * r, -64 + Math.sin(a) * r, 0.8 + (i % 4) * 0.08);
    }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      V.ball(0.22, i % 2 ? '#f27ca9' : '#ffe271', Math.cos(a) * 12, 0.2, Math.sin(a) * 12);
    }
    sign(-55, -18, '#81c75c');
    sign(0, -88, '#598a56');
    sign(54, -20, '#e46d9c');
    sign(-43, 39, '#e46d9c');
    V.message('Welcome to the island!');
  };
})(window.V);
