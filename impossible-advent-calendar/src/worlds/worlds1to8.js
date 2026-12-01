import * as THREE from "../../vendor/three.module.min.js";
import {
  createGearGeometry,
  createAuroraMaterial,
  createParticleField,
  createLightShaftMaterial
} from "../materials.js";

function addBaseLights(root, skyColor, groundColor, keyColor, keyPos, rimColor) {
  root.add(new THREE.HemisphereLight(skyColor, groundColor, 0.85));
  const key = new THREE.DirectionalLight(keyColor, 2.1);
  key.position.set(...keyPos);
  root.add(key);
  const rim = new THREE.DirectionalLight(rimColor, 1.35);
  rim.position.set(-keyPos[0], keyPos[1] * 0.7, -keyPos[2]);
  root.add(rim);
  return { key, rim };
}

function animateSnow(points, time, dt, motion, fallSpeed = 0.8, rise = false) {
  const pos = points.geometry.attributes.position;
  const { speeds, phases, spreadY } = points.userData;
  const halfY = spreadY * 0.5;
  for (let i = 0; i < pos.count; i++) {
    let y = pos.getY(i) + (rise ? 1 : -1) * fallSpeed * speeds[i] * dt * motion;
    const x = pos.getX(i) + Math.sin(time * 0.8 + phases[i]) * 0.25 * dt * motion;
    if (!rise && y < -halfY) y = halfY;
    if (rise && y > halfY) y = -halfY;
    pos.setXY(i, x, y);
  }
  pos.needsUpdate = true;
}

export function buildWorld1to8(day, ctx) {
  switch (day) {
    case 1: return buildIcePalace(ctx);
    case 2: return buildToyWorkshop(ctx);
    case 3: return buildObservatory(ctx);
    case 4: return buildSnowyManhattan(ctx);
    case 5: return buildCrystalForest(ctx);
    case 6: return buildMidnightRailway(ctx);
    case 7: return buildMusicBox(ctx);
    case 8: return buildAuroraLake(ctx);
    default: return buildIcePalace(ctx);
  }
}

/* =========================================================================
   WORLD 1: FLOATING ICE PALACE
   ========================================================================= */
function buildIcePalace(ctx) {
  ctx.scene.background = new THREE.Color(0x041024);
  ctx.scene.fog = new THREE.FogExp2(0x061630, 0.032);
  ctx.setCamera(11.8, 1.24, 0.35, 0.6);

  addBaseLights(ctx.root, 0x99dcff, 0x0b1f40, 0xd9f2ff, [7, 10, 8], 0x4ca8ff);
  const coreLight = new THREE.PointLight(0x70d6ff, 5.0, 18);
  coreLight.position.set(0, 1.2, 0);
  ctx.root.add(coreLight);

  const palace = new THREE.Group();
  ctx.root.add(palace);

  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xa8e2ff,
    emissive: 0x164a84,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.08,
    transmission: 0.65,
    thickness: 1.6,
    transparent: true,
    opacity: 0.9
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe6f4ff,
    metalness: 0.85,
    roughness: 0.2
  });

  // Floating glacial island (inverted crystalline rock cone)
  const island = new THREE.Mesh(new THREE.ConeGeometry(4.2, 4.4, 7), iceMat);
  island.rotation.x = Math.PI;
  island.position.y = -2.2;
  palace.add(island);

  // Terraced snowy courtyard deck
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(4.1, 3.6, 0.45, 7),
    new THREE.MeshStandardMaterial({ color: 0xeaf6ff, roughness: 0.35, metalness: 0.1 })
  );
  deck.position.y = 0.05;
  palace.add(deck);

  // Central monumental glacial keep & tall spire
  const keep = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 3.2, 8), iceMat);
  keep.position.y = 1.8;
  palace.add(keep);

  const centralSpire = new THREE.Mesh(new THREE.ConeGeometry(1.18, 3.8, 8), iceMat);
  centralSpire.position.y = 5.2;
  palace.add(centralSpire);

  // 6 flanking palace turrets connected by crystal bridges
  const turrets = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tx = Math.cos(a) * 2.75;
    const tz = Math.sin(a) * 2.75;
    const h = 1.8 + (i % 2) * 0.7;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, h, 6), iceMat);
    tower.position.set(tx, h * 0.5 + 0.2, tz);
    palace.add(tower);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.8, 6), iceMat);
    roof.position.set(tx, h + 1.1, tz);
    palace.add(roof);

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), silverMat);
    finial.position.set(tx, h + 2.15, tz);
    palace.add(finial);
    turrets.push(finial);

    // Bridge arch to keep
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.34), silverMat);
    bridge.position.set(Math.cos(a) * 1.75, 1.25, Math.sin(a) * 1.75);
    bridge.rotation.y = -a;
    palace.add(bridge);
  }

  // Orbiting floating ice shards
  const shards = [];
  const shardGeo = new THREE.OctahedronGeometry(0.28, 0);
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Mesh(shardGeo, iceMat);
    const r = 4.6 + (i % 3) * 0.9;
    const a = (i / 18) * Math.PI * 2;
    const y = -1.2 + (i % 5) * 1.2;
    s.scale.set(0.7, 1.8 + (i % 3) * 0.4, 0.7);
    s.userData = { r, a, y, speed: 0.22 + (i % 4) * 0.08 };
    ctx.root.add(s);
    shards.push(s);
  }

  const snow = createParticleField({
    count: 420,
    spreadX: 18,
    spreadY: 14,
    spreadZ: 18,
    size: 0.19,
    color: 0xd9f4ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(snow);

  return {
    update(t, dt, spark, motion) {
      palace.position.y = Math.sin(t * 0.8) * 0.24 * motion;
      coreLight.intensity = 4.8 + spark * 4.5 + Math.sin(t * 2.2) * 0.6;
      shards.forEach((s) => {
        const d = s.userData;
        const ang = d.a + t * d.speed * motion + spark * 0.4;
        s.position.set(Math.cos(ang) * d.r, d.y + Math.sin(t * 1.3 + d.a) * 0.35, Math.sin(ang) * d.r);
        s.rotation.y = t * 0.8;
      });
      turrets.forEach((f, i) => {
        f.rotation.y = t * 1.4 + i;
      });
      animateSnow(snow, t, dt, motion, 0.65);
    }
  };
}

/* =========================================================================
   WORLD 2: CLOCKWORK TOY WORKSHOP
   ========================================================================= */
function buildToyWorkshop(ctx) {
  ctx.scene.background = new THREE.Color(0x140b05);
  ctx.scene.fog = new THREE.FogExp2(0x180d06, 0.032);
  ctx.setCamera(10.8, 1.18, 0.42, 0.7);

  addBaseLights(ctx.root, 0xffd79e, 0x261408, 0xffc670, [6, 9, 8], 0x7098ff);
  const lampLight = new THREE.PointLight(0xffaa44, 6.0, 16);
  lampLight.position.set(0, 4.4, 1.5);
  ctx.root.add(lampLight);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4d2814, roughness: 0.55, metalness: 0.12 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe3b65d, metalness: 0.9, roughness: 0.24 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xc96f3b, metalness: 0.85, roughness: 0.3 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb8293d, roughness: 0.32, metalness: 0.25 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x1e7d5a, roughness: 0.32, metalness: 0.2 });

  // Mahogany circular workbench plinth
  const bench = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.2, 0.7, 36), woodMat);
  bench.position.y = -0.35;
  ctx.root.add(bench);

  const brassRim = new THREE.Mesh(new THREE.TorusGeometry(4.85, 0.12, 12, 64), brassMat);
  brassRim.rotation.x = Math.PI / 2;
  ctx.root.add(brassRim);

  // Interlocking vertical gear wall behind the workbench
  const gears = [];
  const wallGears = [
    { r: 2.3, inR: 1.5, teeth: 28, x: 0, y: 2.4, z: -2.8, speed: 0.45, mat: brassMat },
    { r: 1.45, inR: 0.8, teeth: 18, x: -2.7, y: 1.8, z: -2.4, speed: -0.7, mat: copperMat },
    { r: 1.55, inR: 0.85, teeth: 20, x: 2.8, y: 2.0, z: -2.4, speed: -0.65, mat: brassMat },
    { r: 0.95, inR: 0.4, teeth: 14, x: -1.6, y: 3.6, z: -2.2, speed: 1.1, mat: copperMat },
    { r: 0.95, inR: 0.4, teeth: 14, x: 1.8, y: 3.7, z: -2.2, speed: 1.0, mat: brassMat }
  ];
  wallGears.forEach((g) => {
    const m = new THREE.Mesh(createGearGeometry(g.r, g.inR, g.teeth, 0.22), g.mat);
    m.position.set(g.x, g.y, g.z);
    ctx.root.add(m);
    gears.push({ mesh: m, speed: g.speed });
  });

  // Central spinning mechanical toy carousel / top
  const carousel = new THREE.Group();
  ctx.root.add(carousel);

  const baseGear = new THREE.Mesh(createGearGeometry(2.2, 0.4, 24, 0.18), brassMat);
  baseGear.rotation.x = Math.PI / 2;
  baseGear.position.y = 0.15;
  carousel.add(baseGear);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.2, 16), brassMat);
  pole.position.y = 1.75;
  carousel.add(pole);

  const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.15, 12), crimsonMat);
  canopy.position.y = 3.55;
  carousel.add(canopy);

  // 4 miniature clockwork tin soldiers / toy horses on the carousel
  const toys = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const toy = new THREE.Group();
    toy.position.set(Math.cos(a) * 1.45, 0.9, Math.sin(a) * 1.45);

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.72, 12),
      i % 2 === 0 ? crimsonMat : emeraldMat
    );
    toy.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), brassMat);
    head.position.y = 0.52;
    toy.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.34, 12), woodMat);
    hat.position.y = 0.8;
    toy.add(hat);

    // Wind-up key on back
    const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 16), brassMat);
    keyRing.position.set(0, 0.1, -0.32);
    toy.add(keyRing);

    carousel.add(toy);
    toys.push({ toy, phase: i * 1.57 });
  }

  // Spinning miniature brass top on the foreground table
  const top = new THREE.Group();
  top.position.set(2.8, 0.55, 2.2);
  const topCone = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.9, 16), copperMat);
  topCone.rotation.x = Math.PI;
  top.add(topCone);
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 10, 24), brassMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 0.35;
  top.add(topRing);
  ctx.root.add(top);

  // Golden workshop dust motes
  const dust = createParticleField({
    count: 240,
    spreadX: 12,
    spreadY: 8,
    spreadZ: 12,
    size: 0.16,
    color: 0xffd584,
    opacity: 0.75,
    spriteTexture: ctx.warmSprite
  });
  ctx.root.add(dust);

  return {
    update(t, dt, spark, motion) {
      const boost = 1 + spark * 2.8;
      gears.forEach((g) => {
        g.mesh.rotation.z += g.speed * dt * motion * boost;
      });
      carousel.rotation.y += 0.55 * dt * motion * boost;
      toys.forEach(({ toy, phase }) => {
        toy.position.y = 0.95 + Math.sin(t * 2.6 * boost + phase) * 0.24 * motion;
      });
      top.rotation.y += 4.5 * dt * motion * boost;
      top.rotation.z = Math.sin(t * 2.2) * 0.14 * motion;
      animateSnow(dust, t, dt, motion, 0.18, true);
    }
  };
}

/* =========================================================================
   WORLD 3: CELESTIAL OBSERVATORY
   ========================================================================= */
function buildObservatory(ctx) {
  ctx.scene.background = new THREE.Color(0x030616);
  ctx.scene.fog = new THREE.FogExp2(0x050922, 0.022);
  ctx.setCamera(11.6, 1.18, 0.5, 1.1);

  addBaseLights(ctx.root, 0x8fb5ff, 0x0a1026, 0xffd89c, [7, 8, 9], 0x6c8cff);
  const starLight = new THREE.PointLight(0x88b4ff, 4.5, 20);
  starLight.position.set(0, 4.5, -2);
  ctx.root.add(starLight);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe2bc6b, metalness: 0.92, roughness: 0.22 });
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x162547,
    metalness: 0.7,
    roughness: 0.35,
    side: THREE.DoubleSide
  });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0x1a2642, roughness: 0.35, metalness: 0.2 });

  // Circular observatory floor with brass meridian inlay
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.1, 0.45, 48), marbleMat);
  floor.position.y = -0.22;
  ctx.root.add(floor);

  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.07, 10, 64), brassMat);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = 0.03;
  ctx.root.add(floorRing);

  // Open-slit observatory dome ribs (two partial hemispheres leaving an open viewing slit)
  const leftDome = new THREE.Mesh(
    new THREE.SphereGeometry(4.8, 32, 20, Math.PI * 0.18, Math.PI * 0.82, 0, Math.PI * 0.52),
    domeMat
  );
  ctx.root.add(leftDome);

  const rightDome = new THREE.Mesh(
    new THREE.SphereGeometry(4.8, 32, 20, -Math.PI * 0.98, Math.PI * 0.82, 0, Math.PI * 0.52),
    domeMat
  );
  ctx.root.add(rightDome);

  // Brass meridian arch framing the open sky slit
  const slitArch = new THREE.Mesh(new THREE.TorusGeometry(4.86, 0.11, 12, 64, Math.PI), brassMat);
  ctx.root.add(slitArch);

  // Articulated Grand Brass Refractor Telescope
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 2.2, 16), brassMat);
  mount.position.y = 1.1;
  ctx.root.add(mount);

  const scopePivot = new THREE.Group();
  scopePivot.position.set(0, 2.2, 0);
  ctx.root.add(scopePivot);

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 5.4, 24), brassMat);
  tube.rotation.z = -0.78;
  tube.position.set(0.8, 0.8, 0);
  scopePivot.add(tube);

  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.3, 24),
    new THREE.MeshBasicMaterial({ color: 0x99e0ff, side: THREE.DoubleSide })
  );
  lens.position.set(2.7, 2.75, 0);
  lens.rotation.y = Math.PI / 2;
  lens.rotation.x = -0.78;
  scopePivot.add(lens);

  // Orbiting giant celestial armillary sphere overhead
  const armillary = new THREE.Group();
  armillary.position.set(0, 5.8, -3.5);
  ctx.root.add(armillary);
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.7 + i * 0.38, 0.035, 10, 48), brassMat);
    r.rotation.set(i * 0.7, i * 0.9, 0);
    armillary.add(r);
  }

  // Streaking comet
  const comet = new THREE.Group();
  const cometHead = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: ctx.glowSprite,
      color: 0xc2ecff,
      blending: THREE.AdditiveBlending
    })
  );
  cometHead.scale.set(1.2, 1.2, 1);
  comet.add(cometHead);
  const tailMat = createLightShaftMaterial(0x88ccff, 0.55);
  const cometTail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 3.6, 12, 1, true), tailMat);
  cometTail.rotation.z = Math.PI / 2;
  cometTail.position.x = -1.8;
  comet.add(cometTail);
  comet.position.set(-10, 7.5, -7);
  ctx.root.add(comet);

  // Deep-space starfield
  const stars = createParticleField({
    count: 680,
    spreadX: 34,
    spreadY: 22,
    spreadZ: 28,
    size: 0.18,
    color: 0xd6e6ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(stars);

  let cometT = 0;
  return {
    update(t, dt, spark, motion) {
      scopePivot.rotation.y = Math.sin(t * 0.35) * 0.45 * motion;
      scopePivot.rotation.z = Math.sin(t * 0.25) * 0.12 * motion;
      armillary.rotation.y += 0.32 * dt * motion;
      armillary.rotation.x += 0.18 * dt * motion;
      cometT = (cometT + dt * (0.28 + spark * 0.9) * motion) % 1;
      const cx = -11 + cometT * 22;
      const cy = 8.5 - cometT * 3.2;
      comet.position.set(cx, cy, -7.5);
      tailMat.uniforms.uTime.value = t;
    }
  };
}

/* =========================================================================
   WORLD 4: MINIATURE SNOWY MANHATTAN
   ========================================================================= */
function buildSnowyManhattan(ctx) {
  ctx.scene.background = new THREE.Color(0x060d1f);
  ctx.scene.fog = new THREE.FogExp2(0x081329, 0.032);
  ctx.setCamera(12.2, 1.15, 0.65, 1.1);

  addBaseLights(ctx.root, 0x89b8f5, 0x1a1512, 0xffd596, [8, 9, 8], 0x5c9eff);
  const cityGlow = new THREE.PointLight(0xffb85c, 4.5, 16);
  cityGlow.position.set(0, 2.2, 0);
  ctx.root.add(cityGlow);

  // Snow-dusted Manhattan island base
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(4.9, 5.2, 0.55, 32),
    new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.7 })
  );
  island.position.y = -0.28;
  ctx.root.add(island);

  const snowCap = new THREE.Mesh(
    new THREE.CylinderGeometry(4.75, 4.82, 0.14, 32),
    new THREE.MeshStandardMaterial({ color: 0xdceaff, roughness: 0.65 })
  );
  snowCap.position.y = 0.04;
  ctx.root.add(snowCap);

  // Building material with warm Art Deco limestone/steel sheen
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x24334f, metalness: 0.45, roughness: 0.42 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xffd27d, emissive: 0xffa630, emissiveIntensity: 0.9, roughness: 0.25 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffdc8a });

  // Iconic Empire State terraced tower at center
  const esbTiers = [
    [1.35, 2.2, 1.15, 1.1],
    [0.98, 2.1, 0.85, 3.0],
    [0.62, 1.1, 0.58, 4.5],
    [0.24, 0.75, 0.24, 5.35]
  ];
  esbTiers.forEach(([w, h, d, y]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
    m.position.set(0, y, 0);
    ctx.root.add(m);
  });
  const esbSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, 1.5, 8), goldTrimMat);
  esbSpire.position.set(0, 6.4, 0);
  ctx.root.add(esbSpire);

  // Chrysler-inspired terraced crown skyscraper
  const chrysler = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 0.95), towerMat);
  chrysler.position.set(1.9, 1.9, -0.7);
  ctx.root.add(chrysler);
  for (let i = 0; i < 4; i++) {
    const arch = new THREE.Mesh(new THREE.ConeGeometry(0.5 - i * 0.1, 0.55, 4), goldTrimMat);
    arch.position.set(1.9, 4.0 + i * 0.36, -0.7);
    arch.rotation.y = Math.PI / 4;
    ctx.root.add(arch);
  }

  // Surrounding Midtown & Lower Manhattan skyline towers
  const buildings = [
    [-1.8, 2.9, -0.6, 0.95, 0.95], [-2.7, 2.1, 0.7, 0.8, 0.85], [-1.3, 3.3, 1.5, 0.85, 0.85],
    [1.5, 2.5, 1.6, 0.9, 0.9], [2.7, 2.2, 0.8, 0.8, 0.8], [0.4, 2.6, -2.1, 1.0, 0.85],
    [-1.4, 2.3, -2.2, 0.85, 0.85], [2.4, 1.8, -2.0, 0.8, 0.75], [-2.8, 1.6, -1.6, 0.75, 0.75],
    [0.2, 2.0, 2.4, 0.95, 0.8], [-2.2, 1.8, 2.3, 0.75, 0.75], [2.6, 1.5, 2.1, 0.72, 0.72]
  ];
  const winInstGeo = new THREE.BoxGeometry(0.09, 0.12, 0.03);
  const winCoords = [];
  buildings.forEach(([x, h, z, w, d]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
    b.position.set(x, h * 0.5, z);
    ctx.root.add(b);
    // Roof snow cap
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.08, d + 0.04), snowCap.material);
    cap.position.set(x, h + 0.04, z);
    ctx.root.add(cap);

    // Collect warm glowing windows
    const rows = Math.floor(h * 3);
    for (let r = 1; r < rows; r++) {
      for (let c = -1; c <= 1; c++) {
        if ((r + c + Math.round(x * 3)) % 3 !== 0) {
          winCoords.push([x + c * (w * 0.26), r * 0.3, z + d * 0.5 + 0.015]);
          winCoords.push([x + c * (w * 0.26), r * 0.3, z - d * 0.5 - 0.015]);
        }
      }
    }
  });

  const winMesh = new THREE.InstancedMesh(winInstGeo, winMat, winCoords.length);
  const dummy = new THREE.Object3D();
  winCoords.forEach((p, idx) => {
    dummy.position.set(...p);
    dummy.updateMatrix();
    winMesh.setMatrixAt(idx, dummy.matrix);
  });
  ctx.root.add(winMesh);

  // Brooklyn Bridge silhouette spanning edge
  const bridgeTowerGeo = new THREE.BoxGeometry(0.24, 1.4, 0.48);
  for (const bx of [-3.9, -2.6]) {
    const bt = new THREE.Mesh(bridgeTowerGeo, towerMat);
    bt.position.set(bx, 0.7, 3.2);
    ctx.root.add(bt);
  }
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.34), goldTrimMat);
  bridgeDeck.position.set(-3.25, 0.45, 3.2);
  ctx.root.add(bridgeDeck);

  // Central Park snowy evergreens
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x1d4d3e, roughness: 0.7 });
  for (let i = 0; i < 8; i++) {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 6), treeMat);
    t.position.set(-0.6 + (i % 4) * 0.38, 0.36, 3.1 + Math.floor(i / 4) * 0.42);
    ctx.root.add(t);
  }

  const snow = createParticleField({
    count: 460,
    spreadX: 16,
    spreadY: 13,
    spreadZ: 16,
    size: 0.18,
    color: 0xf0f7ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(snow);

  return {
    update(t, dt, spark, motion) {
      cityGlow.intensity = 4.2 + spark * 4.5 + Math.sin(t * 2.5) * 0.4;
      goldTrimMat.emissiveIntensity = 0.85 + spark * 1.4;
      animateSnow(snow, t, dt, motion, 0.85);
    }
  };
}

/* =========================================================================
   WORLD 5: GLOWING CRYSTAL FOREST
   ========================================================================= */
function buildCrystalForest(ctx) {
  ctx.scene.background = new THREE.Color(0x030c18);
  ctx.scene.fog = new THREE.FogExp2(0x051426, 0.034);
  ctx.setCamera(11.4, 1.24, 0.3, 1.0);

  addBaseLights(ctx.root, 0x5ff5d0, 0x15082e, 0x99ffea, [6, 9, 7], 0xb873ff);
  const forestLight = new THREE.PointLight(0x4cf7c5, 5.5, 18);
  forestLight.position.set(0, 2.0, 0);
  ctx.root.add(forestLight);

  // Obsidian glade floor
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.6, 0.5, 32),
    new THREE.MeshStandardMaterial({ color: 0x0b1222, metalness: 0.65, roughness: 0.22 })
  );
  floor.position.y = -0.25;
  ctx.root.add(floor);

  const palette = [0x4cf7c5, 0x9e63ff, 0x45c8ff, 0xff66cc];
  const crystalMats = palette.map((hex) =>
    new THREE.MeshPhysicalMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.15,
      transmission: 0.5,
      transparent: true,
      opacity: 0.9
    })
  );

  // Faceted crystal trees & spire clusters
  const crystals = [];
  for (let i = 0; i < 28; i++) {
    const ring = i < 6 ? 1.4 : i < 16 ? 2.85 : 4.15;
    const a = (i * 2.39996) % (Math.PI * 2);
    const h = (i < 6 ? 3.8 : 2.4) + (i % 4) * 0.65;
    const r = 0.28 + (i % 3) * 0.12;
    const mat = crystalMats[i % crystalMats.length];
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat);
    mesh.position.set(Math.cos(a) * ring, h * 0.48, Math.sin(a) * ring);
    mesh.rotation.z = Math.cos(a) * 0.16;
    mesh.rotation.x = Math.sin(a) * 0.16;
    ctx.root.add(mesh);
    crystals.push({ mesh, mat, phase: i * 0.6 });
  }

  // Floating luminous forest spores
  const spores = createParticleField({
    count: 340,
    spreadX: 14,
    spreadY: 10,
    spreadZ: 14,
    size: 0.22,
    color: 0x7effe0,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(spores);

  return {
    update(t, dt, spark, motion) {
      forestLight.intensity = 5.0 + spark * 5.0;
      crystalMats.forEach((m, idx) => {
        m.emissiveIntensity = 0.4 + Math.sin(t * 1.8 + idx * 1.4) * 0.18 + spark * 0.9;
      });
      animateSnow(spores, t, dt, motion, 0.35, true);
    }
  };
}

/* =========================================================================
   WORLD 6: MIDNIGHT RAILWAY THROUGH WINTER MOUNTAINS
   ========================================================================= */
function buildMidnightRailway(ctx) {
  ctx.scene.background = new THREE.Color(0x040a1a);
  ctx.scene.fog = new THREE.FogExp2(0x061026, 0.028);
  ctx.setCamera(12.6, 1.15, 0.45, 0.9);

  addBaseLights(ctx.root, 0x89b8ff, 0x12182b, 0xffe2b0, [8, 10, 8], 0x5c94ff);

  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6f2ff, roughness: 0.62 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x1d2a44, roughness: 0.82 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b4459, roughness: 0.78 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xd9b066, metalness: 0.85, roughness: 0.25 });

  // Alpine mountain peaks in center & perimeter
  const peaks = [
    [0, 3.2, 0, 2.2, 6.4],
    [-1.4, 2.3, -1.1, 1.5, 4.6],
    [1.6, 2.5, 0.9, 1.6, 5.0],
    [0.5, 1.9, -1.8, 1.3, 3.8]
  ];
  peaks.forEach(([x, y, z, r, h]) => {
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
    mtn.position.set(x, y - 1.2, z);
    ctx.root.add(mtn);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.46, h * 0.46, 7), snowMat);
    cap.position.set(x, y + h * 0.27 - 1.2, z);
    ctx.root.add(cap);
  });

  // Circular stone viaduct ring & pillars
  const trackR = 4.15;
  const viaduct = new THREE.Mesh(new THREE.TorusGeometry(trackR, 0.26, 10, 64), stoneMat);
  viaduct.rotation.x = Math.PI / 2;
  viaduct.position.y = 1.05;
  ctx.root.add(viaduct);

  const rail = new THREE.Mesh(new THREE.TorusGeometry(trackR, 0.05, 8, 64), railMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 1.32;
  ctx.root.add(rail);

  const pillarGeo = new THREE.CylinderGeometry(0.22, 0.3, 2.8, 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = new THREE.Mesh(pillarGeo, stoneMat);
    p.position.set(Math.cos(a) * trackR, -0.3, Math.sin(a) * trackR);
    ctx.root.add(p);
  }

  // Animated Midnight Steam Express (Locomotive + 3 warm-lit carriages)
  const trainGroup = new THREE.Group();
  ctx.root.add(trainGroup);

  const locoMat = new THREE.MeshStandardMaterial({ color: 0x8f1d2c, metalness: 0.55, roughness: 0.3 });
  const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd782 });
  const cars = [];

  for (let c = 0; c < 4; c++) {
    const car = new THREE.Group();
    const isLoco = c === 0;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, isLoco ? 0.62 : 0.54, isLoco ? 1.15 : 1.05),
      locoMat
    );
    body.position.y = 0.34;
    car.add(body);

    if (isLoco) {
      const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.45, 10), railMat);
      funnel.position.set(0, 0.78, 0.32);
      car.add(funnel);
      const headlamp = new THREE.PointLight(0xffd780, 3.8, 7);
      headlamp.position.set(0, 0.45, 0.75);
      car.add(headlamp);
    } else {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.76), winGlowMat);
      win.position.y = 0.38;
      car.add(win);
    }

    trainGroup.add(car);
    cars.push({ car, offset: -c * 0.31 });
  }

  // Rising steam puffs trailing behind locomotive
  const puffs = [];
  const puffMat = new THREE.MeshBasicMaterial({ color: 0xdceaff, transparent: true, opacity: 0.45 });
  for (let i = 0; i < 12; i++) {
    const pf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), puffMat);
    ctx.root.add(pf);
    puffs.push({ mesh: pf, phase: i / 12 });
  }

  const snow = createParticleField({
    count: 380,
    spreadX: 18,
    spreadY: 14,
    spreadZ: 18,
    size: 0.17,
    color: 0xeaf4ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(snow);

  let trainAngle = 0;
  return {
    update(t, dt, spark, motion) {
      trainAngle += dt * (0.48 + spark * 0.55) * motion;
      cars.forEach(({ car, offset }) => {
        const a = trainAngle + offset;
        car.position.set(Math.cos(a) * trackR, 1.32, Math.sin(a) * trackR);
        car.rotation.y = -a;
      });
      puffs.forEach((p) => {
        const age = (t * 0.75 + p.phase) % 1;
        const a = trainAngle - age * 0.45;
        p.mesh.position.set(Math.cos(a) * trackR, 2.25 + age * 1.9, Math.sin(a) * trackR);
        const s = 0.6 + age * (1.8 + spark * 1.2);
        p.mesh.scale.setScalar(s);
      });
      animateSnow(snow, t, dt, motion, 0.75);
    }
  };
}

/* =========================================================================
   WORLD 7: MECHANICAL MUSIC BOX
   ========================================================================= */
function buildMusicBox(ctx) {
  ctx.scene.background = new THREE.Color(0x130a0b);
  ctx.scene.fog = new THREE.FogExp2(0x180d10, 0.032);
  ctx.setCamera(10.6, 1.12, 0.52, 0.8);

  addBaseLights(ctx.root, 0xffdfc2, 0x261214, 0xffd188, [6, 9, 8], 0xff9ec2);

  const rosewoodMat = new THREE.MeshStandardMaterial({ color: 0x3d141c, roughness: 0.35, metalness: 0.15 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xebd084, metalness: 0.94, roughness: 0.18 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd8e4f0, metalness: 0.92, roughness: 0.2 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.22, metalness: 0.08 });

  // Open gilded rosewood box base & hinged lid
  const boxBase = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.1, 4.8), rosewoodMat);
  boxBase.position.y = -0.55;
  ctx.root.add(boxBase);

  const boxLid = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 4.8), rosewoodMat);
  boxLid.position.set(0, 2.35, -2.6);
  boxLid.rotation.x = 1.28;
  ctx.root.add(boxLid);

  const mirror = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 4.2),
    new THREE.MeshStandardMaterial({ color: 0xc2d8f0, metalness: 0.96, roughness: 0.08 })
  );
  mirror.position.set(0, 2.32, -2.47);
  mirror.rotation.x = -0.29;
  ctx.root.add(mirror);

  // Rotating pinned brass music cylinder
  const drum = new THREE.Group();
  drum.position.set(-1.35, 0.72, 0.4);
  ctx.root.add(drum);
  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 2.8, 28), brassMat);
  cylinder.rotation.z = Math.PI / 2;
  drum.add(cylinder);

  // Tiny brass pins studded around the drum
  const pinGeo = new THREE.BoxGeometry(0.04, 0.08, 0.04);
  const pinInst = new THREE.InstancedMesh(pinGeo, steelMat, 96);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 96; i++) {
    const a = (i * 1.17) % (Math.PI * 2);
    const x = -1.2 + (i / 96) * 2.4;
    dummy.position.set(x, Math.cos(a) * 0.65, Math.sin(a) * 0.65);
    dummy.rotation.set(a, 0, 0);
    dummy.updateMatrix();
    pinInst.setMatrixAt(i, dummy.matrix);
  }
  drum.add(pinInst);

  // Tuned steel comb teeth plucking beside the drum
  const teeth = [];
  for (let i = 0; i < 18; i++) {
    const len = 0.7 + i * 0.038;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, len), steelMat);
    tooth.position.set(-2.55 + i * 0.145, 0.72, 1.45);
    ctx.root.add(tooth);
    teeth.push({ mesh: tooth, phase: i * 0.7 });
  }

  // Mirrored gear turntable + pirouetting porcelain ballerina
  const dancerGroup = new THREE.Group();
  dancerGroup.position.set(1.85, 0.12, 0.2);
  ctx.root.add(dancerGroup);

  const turnGear = new THREE.Mesh(createGearGeometry(1.15, 0.35, 20, 0.12), brassMat);
  turnGear.rotation.x = Math.PI / 2;
  dancerGroup.add(turnGear);

  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.75, 18), porcelainMat);
  skirt.position.y = 0.95;
  dancerGroup.add(skirt);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.85, 12), porcelainMat);
  torso.position.y = 1.55;
  dancerGroup.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), porcelainMat);
  head.position.y = 2.15;
  dancerGroup.add(head);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 18), brassMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 2.32;
  dancerGroup.add(crown);

  const sparkles = createParticleField({
    count: 200,
    spreadX: 10,
    spreadY: 7,
    spreadZ: 8,
    size: 0.18,
    color: 0xffe4a8,
    spriteTexture: ctx.warmSprite
  });
  ctx.root.add(sparkles);

  return {
    update(t, dt, spark, motion) {
      const speed = 1 + spark * 2.2;
      drum.rotation.x += 0.95 * dt * motion * speed;
      dancerGroup.rotation.y += 1.35 * dt * motion * speed;
      teeth.forEach(({ mesh, phase }) => {
        mesh.position.y = 0.72 + Math.sin(t * 14 + phase) * (0.015 + spark * 0.03) * motion;
      });
      animateSnow(sparkles, t, dt, motion, 0.22, true);
    }
  };
}

/* =========================================================================
   WORLD 8: AURORA-LIT FROZEN LAKE
   ========================================================================= */
function buildAuroraLake(ctx) {
  ctx.scene.background = new THREE.Color(0x020914);
  ctx.scene.fog = new THREE.FogExp2(0x041224, 0.024);
  ctx.setCamera(12.2, 1.28, 0.25, 1.3);

  addBaseLights(ctx.root, 0x5ff7c4, 0x0a1c30, 0x99ffe6, [4, 9, 6], 0x8b6eff);
  const auroraLight = new THREE.PointLight(0x4bf7be, 5.2, 22);
  auroraLight.position.set(0, 6, -4);
  ctx.root.add(auroraLight);

  // Mirror-like frozen lake disc
  const lake = new THREE.Mesh(
    new THREE.CircleGeometry(6.2, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0x16385c,
      metalness: 0.55,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06
    })
  );
  lake.rotation.x = -Math.PI / 2;
  ctx.root.add(lake);

  // Glowing ice fracture lines
  const crackMat = new THREE.MeshBasicMaterial({ color: 0x76e8ff, transparent: true, opacity: 0.45 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.035), crackMat);
    crack.rotation.x = -Math.PI / 2;
    crack.rotation.z = a;
    crack.position.y = 0.015;
    ctx.root.add(crack);
  }

  // Snow-covered pine shoreline around back rim
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x113630, roughness: 0.78 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xdff2ff, roughness: 0.55 });
  for (let i = 0; i < 20; i++) {
    const a = Math.PI * 0.75 + (i / 19) * Math.PI * 1.5;
    const r = 4.9 + (i % 3) * 0.45;
    const h = 1.4 + (i % 4) * 0.4;
    const tree = new THREE.Mesh(new THREE.ConeGeometry(0.45, h, 7), pineMat);
    tree.position.set(Math.cos(a) * r, h * 0.45, Math.sin(a) * r);
    ctx.root.add(tree);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, h * 0.45, 7), snowMat);
    cap.position.set(Math.cos(a) * r, h * 0.72, Math.sin(a) * r);
    ctx.root.add(cap);
  }

  // Lantern-lit wooden pier jutting into lake
  const pier = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.14, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x422a1a, roughness: 0.8 })
  );
  pier.position.set(0, 0.14, 3.8);
  ctx.root.add(pier);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.3, 8), pier.material);
  post.position.set(0.36, 0.78, 2.6);
  ctx.root.add(post);

  const lanternLight = new THREE.PointLight(0xffb852, 3.6, 8);
  lanternLight.position.set(0.36, 1.45, 2.6);
  ctx.root.add(lanternLight);

  const lanternOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe094 })
  );
  lanternOrb.position.copy(lanternLight.position);
  ctx.root.add(lanternOrb);

  // Twin undulating Aurora Borealis ribbons
  const auroraMat1 = createAuroraMaterial(0x38f7b8, 0x7a4dff, 0.78);
  const auroraMat2 = createAuroraMaterial(0x4de6ff, 0xc24dff, 0.56);

  const ribbon1 = new THREE.Mesh(new THREE.PlaneGeometry(18, 5.2, 48, 8), auroraMat1);
  ribbon1.position.set(0, 4.6, -5.0);
  ctx.root.add(ribbon1);

  const ribbon2 = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.4, 48, 8), auroraMat2);
  ribbon2.position.set(1.2, 5.2, -3.2);
  ribbon2.rotation.y = -0.35;
  ctx.root.add(ribbon2);

  const stars = createParticleField({
    count: 420,
    spreadX: 26,
    spreadY: 16,
    spreadZ: 22,
    size: 0.16,
    color: 0xdff7ff,
    spriteTexture: ctx.glowSprite
  });
  stars.position.y = 4;
  ctx.root.add(stars);

  return {
    update(t, dt, spark, motion) {
      auroraMat1.uniforms.uTime.value = t * motion;
      auroraMat2.uniforms.uTime.value = t * 1.15 * motion + 2.0;
      auroraMat1.uniforms.uBoost.value = 1.0 + spark * 0.9;
      auroraMat2.uniforms.uBoost.value = 1.0 + spark * 0.9;
      auroraLight.intensity = 4.8 + spark * 4.0 + Math.sin(t * 1.7) * 0.7;
    }
  };
}
