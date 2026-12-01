import * as THREE from "../../vendor/three.module.min.js";
import {
  createGearGeometry,
  createAuroraMaterial,
  createSnowflake3D,
  createParticleField,
  createLightShaftMaterial
} from "../materials.js";

function addBaseLights(root, skyColor, groundColor, keyColor, keyPos, rimColor) {
  root.add(new THREE.HemisphereLight(skyColor, groundColor, 0.88));
  const key = new THREE.DirectionalLight(keyColor, 2.1);
  key.position.set(...keyPos);
  root.add(key);
  const rim = new THREE.DirectionalLight(rimColor, 1.35);
  rim.position.set(-keyPos[0], keyPos[1] * 0.7, -keyPos[2]);
  root.add(rim);
  return { key, rim };
}

function animateParticles(points, time, dt, motion, speed = 0.6, rise = false) {
  const pos = points.geometry.attributes.position;
  const { speeds, phases, spreadY } = points.userData;
  const halfY = spreadY * 0.5;
  for (let i = 0; i < pos.count; i++) {
    let y = pos.getY(i) + (rise ? 1 : -1) * speed * speeds[i] * dt * motion;
    const x = pos.getX(i) + Math.sin(time * 0.8 + phases[i]) * 0.25 * dt * motion;
    if (!rise && y < -halfY) y = halfY;
    if (rise && y > halfY) y = -halfY;
    pos.setXY(i, x, y);
  }
  pos.needsUpdate = true;
}

export function buildWorld17to24(day, ctx) {
  switch (day) {
    case 17: return buildAirshipHarbor(ctx);
    case 18: return buildPorcelainVillage(ctx);
    case 19: return buildConstellationGarden(ctx);
    case 20: return buildSnowflakeBallroom(ctx);
    case 21: return buildClockmakerLab(ctx);
    case 22: return buildAuroraCathedral(ctx);
    case 23: return buildCelestialSleigh(ctx);
    case 24: return buildGrandFinale(ctx);
    default: return buildGrandFinale(ctx);
  }
}

/* =========================================================================
   WORLD 17: WINTER AIRSHIP HARBOR
   ========================================================================= */
function buildAirshipHarbor(ctx) {
  ctx.scene.background = new THREE.Color(0x071024);
  ctx.scene.fog = new THREE.FogExp2(0x09152e, 0.026);
  ctx.setCamera(12.2, 1.2, 0.45, 1.1);

  addBaseLights(ctx.root, 0x9ec8ff, 0x1a1512, 0xffd594, [7, 9, 8], 0x6ba8ff);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe0b765, metalness: 0.9, roughness: 0.24 });
  const silkMat = new THREE.MeshStandardMaterial({ color: 0xeae2d2, roughness: 0.42, metalness: 0.1 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x9c2434, roughness: 0.45 });
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xd0e2f8, roughness: 0.88, transparent: true, opacity: 0.85 });

  // Cloud-sea bed below
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r = 1.6 + (i % 3) * 1.9;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.15 + (i % 3) * 0.35, 14, 12), cloudMat);
    puff.scale.set(1.5, 0.55, 1.4);
    puff.position.set(Math.cos(a) * r, -1.6 + (i % 2) * 0.35, Math.sin(a) * r);
    ctx.root.add(puff);
  }

  // Brass sky-dock mooring tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 5.2, 12), brassMat);
  tower.position.set(-2.9, 0.8, 0);
  ctx.root.add(tower);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.2, 0.25, 16), brassMat);
  deck.position.set(-2.9, 2.2, 0);
  ctx.root.add(deck);
  const beacon = new THREE.PointLight(0xffcb70, 4.5, 14);
  beacon.position.set(-2.9, 3.6, 0);
  ctx.root.add(beacon);

  // Ornate Winter Dirigible Airship
  const ship = new THREE.Group();
  ship.position.set(1.1, 2.5, 0);
  ctx.root.add(ship);

  const hull = new THREE.Mesh(new THREE.SphereGeometry(1.25, 28, 20), silkMat);
  hull.scale.set(2.35, 1.0, 1.0);
  ship.add(hull);

  // Brass ribs & crimson stripes around envelope
  for (const x of [-1.4, 0, 1.4]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(x === 0 ? 1.26 : 1.08, 0.05, 8, 32), brassMat);
    band.rotation.y = Math.PI / 2;
    band.position.x = x;
    ship.add(band);
  }
  const tailFinV = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.08), crimsonMat);
  tailFinV.position.set(2.5, 0, 0);
  ship.add(tailFinV);
  const tailFinH = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 1.8), crimsonMat);
  tailFinH.position.set(2.5, 0, 0);
  ship.add(tailFinH);

  // Suspended wooden-and-brass gondola
  const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 0.68), crimsonMat);
  gondola.position.set(0, -1.65, 0);
  ship.add(gondola);
  const gWin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.72), new THREE.MeshBasicMaterial({ color: 0xffdc88 }));
  gWin.position.set(0, -1.62, 0);
  ship.add(gWin);

  // Twin spinning brass propellers
  const props = [];
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.14), brassMat);
    p.position.set(0.7, -1.65, side * 0.56);
    ship.add(p);
    props.push(p);
  }

  const snow = createParticleField({
    count: 340,
    spreadX: 18,
    spreadY: 14,
    spreadZ: 18,
    size: 0.17,
    color: 0xe6f2ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(snow);

  return {
    update(t, dt, spark, motion) {
      ship.position.y = 2.5 + Math.sin(t * 1.1) * 0.28 * motion;
      ship.rotation.z = Math.sin(t * 0.7) * 0.045 * motion;
      props.forEach((p) => {
        p.rotation.x += (9.0 + spark * 14.0) * dt * motion;
      });
      beacon.intensity = 4.2 + spark * 4.0 + Math.sin(t * 3.0) * 0.6;
      animateParticles(snow, t, dt, motion, 0.65, false);
    }
  };
}

/* =========================================================================
   WORLD 18: VILLAGE OF LIVING PORCELAIN HOUSES
   ========================================================================= */
function buildPorcelainVillage(ctx) {
  ctx.scene.background = new THREE.Color(0x071226);
  ctx.scene.fog = new THREE.FogExp2(0x0a1730, 0.03);
  ctx.setCamera(11.4, 1.15, 0.55, 0.8);

  addBaseLights(ctx.root, 0xb8dcff, 0x162440, 0xffe4b8, [6, 9, 8], 0x5c9eff);

  const porcelainMat = new THREE.MeshPhysicalMaterial({ color: 0xf7fbff, roughness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.1 });
  const cobaltMat = new THREE.MeshPhysicalMaterial({ color: 0x1e4ea8, roughness: 0.18, clearcoat: 0.9 });
  const hearthMat = new THREE.MeshBasicMaterial({ color: 0xffcc6e });

  // Glazed snow plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.5, 40), porcelainMat);
  base.position.y = -0.25;
  ctx.root.add(base);

  // Curved porcelain stream & arched footbridge
  const river = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 9.2), cobaltMat);
  river.position.y = 0.02;
  ctx.root.add(river);

  const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.14, 10, 24, Math.PI), porcelainMat);
  bridge.position.set(0, 0.05, 1.2);
  ctx.root.add(bridge);

  // Cluster of gabled white-and-cobalt porcelain cottages
  const houses = [
    [-2.2, -1.6, 1.15, 1.35, 0.2],
    [-2.4, 0.6, 0.95, 1.05, 0.5],
    [-1.8, 2.3, 0.85, 0.95, 0.9],
    [2.1, -1.5, 1.1, 1.5, -0.3],
    [2.5, 0.5, 1.0, 1.15, -0.6],
    [1.9, 2.2, 0.9, 1.0, -0.8]
  ];
  const hearthLights = [];
  houses.forEach(([x, z, w, h, rot]) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rot;

    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), porcelainMat);
    walls.position.y = h * 0.5;
    g.add(walls);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.84, h * 0.72, 4), cobaltMat);
    roof.position.y = h + h * 0.36;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);

    const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.32, h * 0.28, w + 0.04), hearthMat);
    win.position.y = h * 0.45;
    g.add(win);
    hearthLights.push(win);

    ctx.root.add(g);
  });

  // Porcelain Windmill at back hill
  const mill = new THREE.Group();
  mill.position.set(0, 0, -2.7);
  ctx.root.add(mill);
  const millBody = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 2.3, 12), porcelainMat);
  millBody.position.y = 1.15;
  mill.add(millBody);
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.75, 12), cobaltMat);
  millRoof.position.y = 2.65;
  mill.add(millRoof);

  const sails = new THREE.Group();
  sails.position.set(0, 2.0, 0.58);
  mill.add(sails);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.04), cobaltMat);
    blade.rotation.z = (i * Math.PI) / 2;
    blade.position.set(Math.sin((i * Math.PI) / 2) * -0.68, Math.cos((i * Math.PI) / 2) * 0.68, 0);
    sails.add(blade);
  }

  const villageGlow = new THREE.PointLight(0xffc970, 4.2, 14);
  villageGlow.position.set(0, 2.4, 0);
  ctx.root.add(villageGlow);

  const snow = createParticleField({
    count: 340,
    spreadX: 15,
    spreadY: 12,
    spreadZ: 15,
    size: 0.16,
    color: 0xeef7ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(snow);

  return {
    update(t, dt, spark, motion) {
      sails.rotation.z -= (0.9 + spark * 2.2) * dt * motion;
      villageGlow.intensity = 4.0 + spark * 4.2;
      animateParticles(snow, t, dt, motion, 0.62, false);
    }
  };
}

/* =========================================================================
   WORLD 19: CONSTELLATION GARDEN
   ========================================================================= */
function buildConstellationGarden(ctx) {
  ctx.scene.background = new THREE.Color(0x030714);
  ctx.scene.fog = new THREE.FogExp2(0x050b1f, 0.026);
  ctx.setCamera(11.6, 1.2, 0.4, 1.1);

  addBaseLights(ctx.root, 0x99bfff, 0x0a1326, 0xffe4a8, [6, 9, 8], 0x7098ff);

  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xc2d4eb, roughness: 0.35, metalness: 0.15 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x112b38, roughness: 0.85 });
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe69c });

  // Dark mirror reflection pool
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(4.8, 48),
    new THREE.MeshPhysicalMaterial({ color: 0x061024, metalness: 0.72, roughness: 0.06, clearcoat: 1.0 })
  );
  pool.rotation.x = -Math.PI / 2;
  ctx.root.add(pool);

  // Sculpted garden arches & hedges around perimeter
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 24, Math.PI), marbleMat);
    arch.position.set(Math.cos(a) * 4.1, 0.4, Math.sin(a) * 4.1);
    arch.rotation.y = -a + Math.PI / 2;
    ctx.root.add(arch);

    const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 0.48), hedgeMat);
    hedge.position.set(Math.cos(a + 0.52) * 4.2, 0.32, Math.sin(a + 0.52) * 4.2);
    hedge.rotation.y = -(a + 0.52) + Math.PI / 2;
    ctx.root.add(hedge);
  }

  // Hovering 3D Golden Star-Nodes connected by luminous constellation filaments
  const constellation = new THREE.Group();
  constellation.position.y = 2.4;
  ctx.root.add(constellation);

  const pts = [
    new THREE.Vector3(-2.1, 0.9, -0.6),
    new THREE.Vector3(-0.9, 1.5, 0.5),
    new THREE.Vector3(0.0, 0.6, 0.1),
    new THREE.Vector3(1.1, 1.4, -0.4),
    new THREE.Vector3(2.2, 0.7, 0.7),
    new THREE.Vector3(0.6, -0.5, 1.2),
    new THREE.Vector3(-1.3, -0.4, 0.9),
    new THREE.Vector3(0.1, 2.2, -0.9)
  ];

  const nodes = [];
  pts.forEach((p) => {
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), starMat);
    node.position.copy(p);
    constellation.add(node);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: ctx.warmSprite, color: 0xffe494, blending: THREE.AdditiveBlending, opacity: 0.75 })
    );
    halo.position.copy(p);
    halo.scale.set(0.95, 0.95, 1);
    constellation.add(halo);
    nodes.push({ node, halo });
  });

  const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 0], [1, 7], [7, 3]];
  const lineVerts = [];
  edges.forEach(([a, b]) => {
    lineVerts.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z);
  });
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(lineVerts, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffd782, transparent: true, opacity: 0.85 });
  constellation.add(new THREE.LineSegments(lineGeo, lineMat));

  const stars = createParticleField({
    count: 450,
    spreadX: 24,
    spreadY: 16,
    spreadZ: 24,
    size: 0.16,
    color: 0xdceaff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(stars);

  return {
    update(t, dt, spark, motion) {
      constellation.rotation.y += (0.28 + spark * 0.95) * dt * motion;
      constellation.position.y = 2.4 + Math.sin(t * 1.1) * 0.2 * motion;
      nodes.forEach((n, i) => {
        const s = 0.85 + Math.sin(t * 3.0 + i) * 0.2 + spark * 0.5;
        n.halo.scale.set(s, s, 1);
      });
    }
  };
}

/* =========================================================================
   WORLD 20: GRAND BALLROOM OF SNOWFLAKES
   ========================================================================= */
function buildSnowflakeBallroom(ctx) {
  ctx.scene.background = new THREE.Color(0x051024);
  ctx.scene.fog = new THREE.FogExp2(0x071630, 0.028);
  ctx.setCamera(11.8, 1.2, 0.35, 1.3);

  addBaseLights(ctx.root, 0xb8e6ff, 0x10203a, 0xfff0d4, [6, 10, 8], 0x70c4ff);
  const hallLight = new THREE.PointLight(0xa8e2ff, 5.2, 18);
  hallLight.position.set(0, 4.2, 0);
  ctx.root.add(hallLight);

  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2ecff,
    emissive: 0x1a568f,
    emissiveIntensity: 0.4,
    roughness: 0.1,
    metalness: 0.18,
    transmission: 0.6,
    transparent: true,
    opacity: 0.92
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebd082, metalness: 0.92, roughness: 0.2 });

  // Mirror-polished ice ballroom floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(5.2, 48),
    new THREE.MeshPhysicalMaterial({ color: 0x19385c, metalness: 0.5, roughness: 0.06, clearcoat: 1.0 })
  );
  floor.rotation.x = -Math.PI / 2;
  ctx.root.add(floor);

  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.08, 10, 64), goldMat);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = 0.04;
  ctx.root.add(floorRing);

  // 8 Gilded ballroom colonnade pillars
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.8, 12), iceMat);
    col.position.set(Math.cos(a) * 4.7, 2.4, Math.sin(a) * 4.7);
    ctx.root.add(col);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.24, 12), goldMat);
    cap.position.set(Math.cos(a) * 4.7, 4.8, Math.sin(a) * 4.7);
    ctx.root.add(cap);
  }

  // Giant architectural snowflakes waltzing in synchronized orbits
  const waltzGroup = new THREE.Group();
  ctx.root.add(waltzGroup);

  const heroFlake = createSnowflake3D(1.35, iceMat);
  heroFlake.position.y = 2.35;
  waltzGroup.add(heroFlake);

  const dancers = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const flake = createSnowflake3D(0.72, i % 2 === 0 ? iceMat : goldMat);
    flake.position.set(Math.cos(a) * 2.85, 1.55 + (i % 2) * 0.75, Math.sin(a) * 2.85);
    waltzGroup.add(flake);
    dancers.push({ flake, baseY: flake.position.y, phase: i * 1.05 });
  }

  const snow = createParticleField({
    count: 360,
    spreadX: 14,
    spreadY: 11,
    spreadZ: 14,
    size: 0.16,
    color: 0xe6f6ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(snow);

  return {
    update(t, dt, spark, motion) {
      const boost = 1 + spark * 2.2;
      waltzGroup.rotation.y += 0.45 * dt * motion * boost;
      heroFlake.rotation.z += 0.7 * dt * motion * boost;
      dancers.forEach((d) => {
        d.flake.rotation.y += 1.2 * dt * motion * boost;
        d.flake.position.y = d.baseY + Math.sin(t * 2.2 + d.phase) * 0.35 * motion;
      });
      animateParticles(snow, t, dt, motion, 0.45, false);
    }
  };
}

/* =========================================================================
   WORLD 21: CLOCKMAKER'S SECRET LABORATORY
   ========================================================================= */
function buildClockmakerLab(ctx) {
  ctx.scene.background = new THREE.Color(0x0d0906);
  ctx.scene.fog = new THREE.FogExp2(0x120c07, 0.03);
  ctx.setCamera(11.2, 1.18, 0.45, 1.1);

  addBaseLights(ctx.root, 0xffd596, 0x1a1008, 0xffc46b, [6, 9, 8], 0x5ce0ff);
  const coilLight = new THREE.PointLight(0x5ce6ff, 5.0, 16);
  coilLight.position.set(0, 2.6, 0);
  ctx.root.add(coilLight);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe3ba66, metalness: 0.92, roughness: 0.22 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x2e1a10, roughness: 0.58 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x8ceeff, emissive: 0x1a6880, emissiveIntensity: 0.65, transmission: 0.65, roughness: 0.12, transparent: true, opacity: 0.88 });

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.5, 36), darkWood);
  floor.position.y = -0.25;
  ctx.root.add(floor);

  // Central Arcane Chronometer Core & Floating Blueprint Rings
  const coreSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 1), glassMat);
  coreSphere.position.y = 2.4;
  ctx.root.add(coreSphere);

  const rings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.35 + i * 0.48, 0.038, 10, 48), brassMat);
    r.position.y = 2.4;
    r.rotation.set(i * 0.8, i * 0.5, 0);
    ctx.root.add(r);
    rings.push(r);
  }

  // Twin Swinging Brass Pendulums flanking the atelier
  const pendulums = [];
  for (const side of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(side * 3.1, 4.4, -0.6);
    ctx.root.add(piv);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 8), brassMat);
    rod.position.y = -1.6;
    piv.add(rod);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24), brassMat);
    bob.rotation.x = Math.PI / 2;
    bob.position.y = -3.2;
    piv.add(bob);
    pendulums.push({ piv, side });
  }

  // Glowing glass alembics on workbench perimeter
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const flask = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), glassMat);
    flask.position.set(Math.cos(a) * 3.2, 0.35, Math.sin(a) * 3.2);
    ctx.root.add(flask);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.55, 10), brassMat);
    neck.position.set(Math.cos(a) * 3.2, 0.78, Math.sin(a) * 3.2);
    ctx.root.add(neck);
  }

  const sparks = createParticleField({
    count: 280,
    spreadX: 12,
    spreadY: 10,
    spreadZ: 12,
    size: 0.18,
    color: 0x7ef2ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(sparks);

  return {
    update(t, dt, spark, motion) {
      const boost = 1 + spark * 2.5;
      coreSphere.rotation.y += 0.8 * dt * motion * boost;
      rings.forEach((r, i) => {
        r.rotation.x += (0.4 + i * 0.2) * dt * motion * boost;
        r.rotation.y += (0.5 - i * 0.15) * dt * motion * boost;
      });
      pendulums.forEach(({ piv, side }) => {
        piv.rotation.z = Math.sin(t * 2.2) * 0.34 * side * motion;
      });
      coilLight.intensity = 4.5 + spark * 5.5 + Math.sin(t * 4.0) * 0.5;
      animateParticles(sparks, t, dt, motion, 0.32, true);
    }
  };
}

/* =========================================================================
   WORLD 22: CATHEDRAL OF NORTHERN LIGHTS
   ========================================================================= */
function buildAuroraCathedral(ctx) {
  ctx.scene.background = new THREE.Color(0x020b16);
  ctx.scene.fog = new THREE.FogExp2(0x041224, 0.025);
  ctx.setCamera(12.2, 1.24, 0.25, 1.7);

  addBaseLights(ctx.root, 0x6ef7d2, 0x0a1c34, 0x99ffe6, [5, 10, 8], 0x966eff);

  const iceStone = new THREE.MeshPhysicalMaterial({
    color: 0x8ccfff,
    emissive: 0x103c5e,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    transmission: 0.55,
    transparent: true,
    opacity: 0.88
  });

  // Translucent cathedral nave floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 11.5), iceStone);
  floor.position.y = -0.18;
  ctx.root.add(floor);

  // 5 Soaring Gothic Ice Nave Arches opening into the sky
  for (let i = 0; i < 5; i++) {
    const z = -4.2 + i * 2.1;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.18, 10, 40, Math.PI), iceStone);
    arch.position.set(0, 1.6, z);
    ctx.root.add(arch);
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.8, 10), iceStone);
      col.position.set(side * 3.4, 0.8, z);
      ctx.root.add(col);
    }
  }

  // Rising Choir Light Pillars
  const choirMat = createLightShaftMaterial(0x66ffd8, 0.28);
  for (let i = -2; i <= 2; i++) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.65, 9.5, 14, 1, true), choirMat);
    pillar.position.set(i * 1.25, 4.5, -4.6);
    ctx.root.add(pillar);
  }

  // Twin Soaring Aurora Curtains crowning the cathedral
  const auroraA = createAuroraMaterial(0x45f7c2, 0x7c4dff, 0.82);
  const auroraB = createAuroraMaterial(0x52e0ff, 0xd452ff, 0.65);

  const curtainA = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.2, 48, 8), auroraA);
  curtainA.position.set(0, 5.8, -5.8);
  ctx.root.add(curtainA);

  const curtainB = new THREE.Mesh(new THREE.PlaneGeometry(16, 5.2, 48, 8), auroraB);
  curtainB.position.set(0, 6.4, -2.5);
  curtainB.rotation.y = 0.28;
  ctx.root.add(curtainB);

  const stars = createParticleField({
    count: 420,
    spreadX: 24,
    spreadY: 16,
    spreadZ: 22,
    size: 0.16,
    color: 0xd9fff4,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(stars);

  return {
    update(t, dt, spark, motion) {
      auroraA.uniforms.uTime.value = t * motion;
      auroraB.uniforms.uTime.value = t * 1.12 * motion + 1.8;
      auroraA.uniforms.uBoost.value = 1.0 + spark * 1.0;
      auroraB.uniforms.uBoost.value = 1.0 + spark * 1.0;
      choirMat.uniforms.uTime.value = t;
      choirMat.uniforms.uOpacity.value = 0.26 + spark * 0.22;
    }
  };
}

/* =========================================================================
   WORLD 23: CELESTIAL SLEIGH PROCESSION
   ========================================================================= */
function buildCelestialSleigh(ctx) {
  ctx.scene.background = new THREE.Color(0x04081a);
  ctx.scene.fog = new THREE.FogExp2(0x060c24, 0.022);
  ctx.setCamera(12.2, 1.18, 0.45, 1.1);

  addBaseLights(ctx.root, 0xa8ccff, 0x161224, 0xffe09c, [7, 9, 8], 0x7a9cff);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2cd74, metalness: 0.92, roughness: 0.18 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x9c1e34, roughness: 0.35, metalness: 0.25 });
  const stagMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2ecff,
    emissive: 0x3b86d6,
    emissiveIntensity: 0.7,
    roughness: 0.15,
    transmission: 0.55,
    transparent: true,
    opacity: 0.92
  });

  // Glowing star-bridge ring
  const bridge = new THREE.Mesh(
    new THREE.TorusGeometry(4.4, 0.14, 10, 72),
    new THREE.MeshBasicMaterial({ color: 0xffd780, transparent: true, opacity: 0.52 })
  );
  bridge.rotation.x = Math.PI / 2;
  bridge.position.y = 0.8;
  ctx.root.add(bridge);

  // Orbiting Procession Group (Ornate Sleigh + 4 Luminous Stags)
  const procession = new THREE.Group();
  ctx.root.add(procession);

  // Sleigh at angle 0
  const sleigh = new THREE.Group();
  sleigh.position.set(4.4, 1.35, 0);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 1.55), crimsonMat);
  sleigh.add(hull);
  for (const side of [-0.45, 0.45]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 1.85), goldMat);
    runner.position.set(side, -0.42, 0);
    sleigh.add(runner);
  }
  const lantern = new THREE.PointLight(0xffd275, 4.5, 10);
  lantern.position.set(0, 0.55, 0.7);
  sleigh.add(lantern);
  procession.add(sleigh);

  // 4 Crystalline Stags pulling ahead on the circular sky path
  const stags = [];
  for (let i = 0; i < 4; i++) {
    const a = -0.35 - i * 0.24;
    const stag = new THREE.Group();
    stag.position.set(Math.cos(a) * 4.4, 1.45, Math.sin(a) * 4.4);
    stag.rotation.y = -a;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.78), stagMat);
    stag.add(torso);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.46, 8), stagMat);
    neck.position.set(0, 0.3, 0.32);
    neck.rotation.x = 0.45;
    stag.add(neck);
    // Antlers
    for (const s of [-1, 1]) {
      const antler = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.42, 5), goldMat);
      antler.position.set(s * 0.14, 0.64, 0.42);
      antler.rotation.z = -s * 0.45;
      stag.add(antler);
    }
    procession.add(stag);
    stags.push({ stag, phase: i * 1.1 });
  }

  // Shimmering stardust field
  const stardust = createParticleField({
    count: 520,
    spreadX: 20,
    spreadY: 14,
    spreadZ: 20,
    size: 0.2,
    color: 0xffe296,
    spriteTexture: ctx.warmSprite
  });
  ctx.root.add(stardust);

  return {
    update(t, dt, spark, motion) {
      procession.rotation.y += (0.58 + spark * 0.9) * dt * motion;
      stags.forEach((s) => {
        s.stag.position.y = 1.45 + Math.sin(t * 5.2 + s.phase) * 0.22 * motion;
      });
      lantern.intensity = 4.2 + spark * 4.5;
      animateParticles(stardust, t, dt, motion, 0.32, false);
    }
  };
}

/* =========================================================================
   WORLD 24: GRAND FINALE — CONVERGENCE OF THE TWENTY-FOUR
   Unites iconic visual motifs from all 23 preceding worlds into one
   monumental celestial winter cathedral-orrery.
   ========================================================================= */
function buildGrandFinale(ctx) {
  ctx.scene.background = new THREE.Color(0x030716);
  ctx.scene.fog = new THREE.FogExp2(0x050b20, 0.018);
  ctx.setCamera(14.6, 1.16, 0.38, 1.6);

  addBaseLights(ctx.root, 0x99dcff, 0x1a1208, 0xffe29c, [9, 12, 10], 0x70c4ff);
  const coreLight = new THREE.PointLight(0xffd27a, 8.5, 28);
  coreLight.position.set(0, 2.8, 0);
  ctx.root.add(coreLight);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5d484,
    metalness: 0.94,
    roughness: 0.16,
    emissive: 0x5c3906,
    emissiveIntensity: 0.35
  });
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xb0e8ff,
    emissive: 0x1a5b99,
    emissiveIntensity: 0.55,
    roughness: 0.1,
    metalness: 0.12,
    transmission: 0.65,
    transparent: true,
    opacity: 0.92
  });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x66f7d2,
    emissive: 0x146e5a,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    transmission: 0.55,
    transparent: true,
    opacity: 0.9
  });

  // 1. Monumental Clockwork Gear Plinth (Worlds 2, 7, 21)
  const baseGear = new THREE.Mesh(createGearGeometry(5.6, 4.3, 44, 0.22), goldMat);
  baseGear.rotation.x = Math.PI / 2;
  baseGear.position.y = -0.35;
  ctx.root.add(baseGear);

  const innerGear = new THREE.Mesh(createGearGeometry(3.8, 2.5, 32, 0.18), goldMat);
  innerGear.rotation.x = Math.PI / 2;
  innerGear.position.y = -0.15;
  ctx.root.add(innerGear);

  // 2. Central Glacial Cathedral Spire & Glowing Heart (Worlds 1, 5, 13, 22)
  const centralKeep = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.65, 3.2, 8), iceMat);
  centralKeep.position.y = 1.6;
  ctx.root.add(centralKeep);

  const grandSpire = new THREE.Mesh(new THREE.ConeGeometry(1.22, 4.6, 8), iceMat);
  grandSpire.position.y = 5.45;
  ctx.root.add(grandSpire);

  const starCrown = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: ctx.warmSprite, color: 0xffe9a6, blending: THREE.AdditiveBlending, opacity: 0.95 })
  );
  starCrown.position.y = 7.9;
  starCrown.scale.set(3.2, 3.2, 1);
  ctx.root.add(starCrown);

  // 6 Gothic Cathedral Ribs arcing over the palace (World 22 + Main Cathedral)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.1, 10, 48, Math.PI), goldMat);
    arch.rotation.y = a;
    arch.position.y = 0.0;
    ctx.root.add(arch);
  }

  // 3. Miniature Skyline & Crystal Forest Ring around base (Worlds 4, 5, 11, 18)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 3.15;
    if (i % 2 === 0) {
      const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.85 + (i % 3) * 0.4, 6), crystalMat);
      crystal.position.set(Math.cos(a) * r, 0.95, Math.sin(a) * r);
      ctx.root.add(crystal);
    } else {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 1.65 + (i % 3) * 0.55, 0.46),
        new THREE.MeshStandardMaterial({ color: 0x263a5e, metalness: 0.5, roughness: 0.35 })
      );
      tower.position.set(Math.cos(a) * r, 0.95, Math.sin(a) * r);
      ctx.root.add(tower);
    }
  }

  // 4. Orbiting Midnight Express on a Gilded Viaduct Ring (World 6)
  const trainTrack = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.09, 8, 64), goldMat);
  trainTrack.rotation.x = Math.PI / 2;
  trainTrack.position.y = 1.05;
  ctx.root.add(trainTrack);

  const trainGroup = new THREE.Group();
  ctx.root.add(trainGroup);
  const carMat = new THREE.MeshStandardMaterial({ color: 0xa62034, metalness: 0.5, roughness: 0.3 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe291 });
  const cars = [];
  for (let c = 0; c < 4; c++) {
    const car = new THREE.Group();
    car.add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.74), carMat));
    car.add(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.54), winMat));
    trainGroup.add(car);
    cars.push({ car, offset: -c * 0.21 });
  }

  // 5. Orbiting Golden Planetarium & Armillary Rings (Worlds 3, 14, 19)
  const orrery = new THREE.Group();
  orrery.position.y = 4.2;
  ctx.root.add(orrery);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2 + i * 0.72, 0.04, 10, 64), goldMat);
    ring.rotation.set(0.55 + i * 0.45, i * 0.8, 0);
    orrery.add(ring);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 16),
      new THREE.MeshStandardMaterial({ color: i === 0 ? 0x6ec8ff : i === 1 ? 0xffc86b : 0x70f7cb, emissive: 0x224466, emissiveIntensity: 0.6 })
    );
    orb.position.set(3.2 + i * 0.72, 0, 0);
    ring.add(orb);
  }

  // 6. Waltzing Giant Architectural Snowflakes + Sky Lanterns (Worlds 15, 20, 23)
  const snowflakes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const f = createSnowflake3D(0.62, i % 2 === 0 ? iceMat : goldMat);
    f.userData = { a, r: 5.8, y: 3.1 + (i % 3) * 1.05 };
    ctx.root.add(f);
    snowflakes.push(f);
  }

  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffb85c, emissive: 0xff8c2b, emissiveIntensity: 1.4 });
  const lanterns = [];
  for (let i = 0; i < 16; i++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.34, 10), lanternMat);
    const a = (i / 16) * Math.PI * 2;
    const r = 2.6 + (i % 4) * 1.1;
    l.position.set(Math.cos(a) * r, (i / 16) * 8.5, Math.sin(a) * r);
    l.userData = { speed: 0.45 + (i % 3) * 0.2 };
    ctx.root.add(l);
    lanterns.push(l);
  }

  // 7. Twin Grand Aurora Ribbons & Volumetric Cathedral Beams (Worlds 8, 11, 22)
  const auroraA = createAuroraMaterial(0x45f7c2, 0x8f52ff, 0.78);
  const auroraB = createAuroraMaterial(0xffc966, 0x4de6ff, 0.56);
  const ribA = new THREE.Mesh(new THREE.PlaneGeometry(22, 6.2, 48, 8), auroraA);
  ribA.position.set(0, 6.8, -7.2);
  ctx.root.add(ribA);
  const ribB = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.4, 48, 8), auroraB);
  ribB.position.set(0, 7.2, -5.2);
  ribB.rotation.y = 0.42;
  ctx.root.add(ribB);

  const shaftMat = createLightShaftMaterial(0xffe194, 0.18);
  const centerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 3.6, 14, 20, 1, true), shaftMat);
  centerShaft.position.y = 5.5;
  ctx.root.add(centerShaft);

  // Dual snow + golden stardust particle fields
  const stardust = createParticleField({
    count: 640,
    spreadX: 24,
    spreadY: 18,
    spreadZ: 24,
    size: 0.2,
    color: 0xffe49e,
    spriteTexture: ctx.warmSprite
  });
  ctx.root.add(stardust);

  let trainAngle = 0;
  return {
    update(t, dt, spark, motion) {
      const boost = 1 + spark * 1.9;
      baseGear.rotation.z += 0.14 * dt * motion * boost;
      innerGear.rotation.z -= 0.24 * dt * motion * boost;
      orrery.rotation.y += 0.35 * dt * motion * boost;
      orrery.rotation.x += 0.12 * dt * motion;

      trainAngle += 0.55 * dt * motion * boost;
      cars.forEach(({ car, offset }) => {
        const a = trainAngle + offset;
        car.position.set(Math.cos(a) * 4.45, 1.28, Math.sin(a) * 4.45);
        car.rotation.y = -a;
      });

      snowflakes.forEach((f) => {
        const d = f.userData;
        const a = d.a + t * 0.32 * motion * boost;
        f.position.set(Math.cos(a) * d.r, d.y + Math.sin(t * 1.6 + d.a) * 0.35, Math.sin(a) * d.r);
        f.rotation.z += 0.8 * dt * motion;
      });

      lanterns.forEach((l) => {
        l.position.y += l.userData.speed * dt * motion * boost;
        if (l.position.y > 9.2) l.position.y = 0.2;
      });

      auroraA.uniforms.uTime.value = t * motion;
      auroraB.uniforms.uTime.value = t * 1.15 * motion + 2.1;
      auroraA.uniforms.uBoost.value = 1.0 + spark * 0.9;
      auroraB.uniforms.uBoost.value = 1.0 + spark * 0.9;
      shaftMat.uniforms.uTime.value = t;
      coreLight.intensity = 7.8 + spark * 6.5 + Math.sin(t * 2.4) * 0.8;
      const crownScale = 3.2 + Math.sin(t * 2.8) * 0.35 + spark * 1.4;
      starCrown.scale.set(crownScale, crownScale, 1);

      animateParticles(stardust, t, dt, motion, 0.35, true);
    }
  };
}
