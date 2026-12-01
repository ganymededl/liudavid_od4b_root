import * as THREE from "../../vendor/three.module.min.js";
import {
  createLightShaftMaterial,
  createParticleField
} from "../materials.js";

function addBaseLights(root, skyColor, groundColor, keyColor, keyPos, rimColor) {
  root.add(new THREE.HemisphereLight(skyColor, groundColor, 0.85));
  const key = new THREE.DirectionalLight(keyColor, 2.0);
  key.position.set(...keyPos);
  root.add(key);
  const rim = new THREE.DirectionalLight(rimColor, 1.3);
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

export function buildWorld9to16(day, ctx) {
  switch (day) {
    case 9: return buildConfectionery(ctx);
    case 10: return buildFloatingLibrary(ctx);
    case 11: return buildSnowLighthouse(ctx);
    case 12: return buildOperaHouse(ctx);
    case 13: return buildUnderwaterKingdom(ctx);
    case 14: return buildGoldenPlanetarium(ctx);
    case 15: return buildLanternFestival(ctx);
    case 16: return buildEnchantedGreenhouse(ctx);
    default: return buildConfectionery(ctx);
  }
}

/* =========================================================================
   WORLD 9: VICTORIAN CONFECTIONERY
   ========================================================================= */
function buildConfectionery(ctx) {
  ctx.scene.background = new THREE.Color(0x1b0b14);
  ctx.scene.fog = new THREE.FogExp2(0x1f0d18, 0.032);
  ctx.setCamera(10.8, 1.18, 0.4, 0.8);

  addBaseLights(ctx.root, 0xffd1e6, 0x2b121c, 0xffe4b8, [6, 9, 8], 0xff8bb8);
  const warmLamp = new THREE.PointLight(0xffb878, 5.0, 16);
  warmLamp.position.set(0, 4.2, 0);
  ctx.root.add(warmLamp);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xebd084, metalness: 0.9, roughness: 0.22 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff5e8, roughness: 0.35 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff8fb1, roughness: 0.28 });
  const mintMat = new THREE.MeshStandardMaterial({ color: 0x8ef0cf, roughness: 0.28 });
  const chocoMat = new THREE.MeshStandardMaterial({ color: 0x4f2414, roughness: 0.32 });

  // Gilded patisserie marble counter
  const counter = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, 0.6, 40), creamMat);
  counter.position.y = -0.3;
  ctx.root.add(counter);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.1, 10, 64), brassMat);
  rim.rotation.x = Math.PI / 2;
  ctx.root.add(rim);

  // Rotating tiered confectionery carousel
  const carousel = new THREE.Group();
  ctx.root.add(carousel);

  const tiers = [
    { r: 2.35, y: 0.45, mat: pinkMat },
    { r: 1.65, y: 1.55, mat: mintMat },
    { r: 1.0, y: 2.55, mat: chocoMat }
  ];
  tiers.forEach((tier, idx) => {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(tier.r, tier.r * 0.96, 0.22, 32), brassMat);
    plate.position.y = tier.y;
    carousel.add(plate);

    const cake = new THREE.Mesh(new THREE.CylinderGeometry(tier.r * 0.82, tier.r * 0.85, 0.72, 28), tier.mat);
    cake.position.y = tier.y + 0.45;
    carousel.add(cake);

    // Decorative macarons/bonbons around each tier
    const count = 10 - idx * 2;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const mac = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.16, 14),
        i % 2 === 0 ? creamMat : (idx % 2 === 0 ? mintMat : pinkMat)
      );
      mac.position.set(Math.cos(a) * (tier.r * 0.88), tier.y + 0.2, Math.sin(a) * (tier.r * 0.88));
      carousel.add(mac);
    }
  });

  // Top spun-sugar finial star
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), brassMat);
  finial.position.y = 3.75;
  carousel.add(finial);

  // 6 Candy-cane striped gazebo columns supporting a glass dome crown
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd92b4b, roughness: 0.25 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cx = Math.cos(a) * 3.75;
    const cz = Math.sin(a) * 3.75;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.1, 14), i % 2 === 0 ? redMat : creamMat);
    col.position.set(cx, 2.05, cz);
    ctx.root.add(col);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), brassMat);
    orb.position.set(cx, 4.15, cz);
    ctx.root.add(orb);
  }
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(3.75, 0.1, 10, 48), brassMat);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 4.15;
  ctx.root.add(crownRing);

  // Sugar snow dusting
  const sugar = createParticleField({
    count: 320,
    spreadX: 14,
    spreadY: 11,
    spreadZ: 14,
    size: 0.16,
    color: 0xfff0f7,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(sugar);

  return {
    update(t, dt, spark, motion) {
      carousel.rotation.y += (0.45 + spark * 1.8) * dt * motion;
      finial.rotation.y = t * 1.6;
      animateParticles(sugar, t, dt, motion, 0.55, false);
    }
  };
}

/* =========================================================================
   WORLD 10: FLOATING LIBRARY OF WINTER STORIES
   ========================================================================= */
function buildFloatingLibrary(ctx) {
  ctx.scene.background = new THREE.Color(0x0b0a18);
  ctx.scene.fog = new THREE.FogExp2(0x0f0d22, 0.03);
  ctx.setCamera(11.5, 1.2, 0.45, 1.3);

  addBaseLights(ctx.root, 0xffdba6, 0x1a1224, 0xffca7a, [6, 9, 8], 0x739bff);
  const readingLamp = new THREE.PointLight(0xffb857, 5.5, 16);
  readingLamp.position.set(0, 1.8, 0);
  ctx.root.add(readingLamp);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b1f14, roughness: 0.52 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe3bd6d, metalness: 0.88, roughness: 0.25 });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xfff4de, roughness: 0.7 });

  // Central floating reading dais + glowing open tome
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.8, 0.42, 24), woodMat);
  ctx.root.add(dais);
  const lectern = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 1.15, 12), goldMat);
  lectern.position.y = 0.72;
  ctx.root.add(lectern);

  const openBook = new THREE.Group();
  openBook.position.y = 1.42;
  ctx.root.add(openBook);
  const leftPg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.82), pageMat);
  leftPg.position.x = -0.32;
  leftPg.rotation.z = 0.28;
  openBook.add(leftPg);
  const rightPg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.82), pageMat);
  rightPg.position.x = 0.32;
  rightPg.rotation.z = -0.28;
  openBook.add(rightPg);

  // Spiraling curved bookshelves floating around the sanctuary
  const bookColors = [0x8c2334, 0x1d4b6e, 0x225c46, 0x6b3a75, 0x9c6b26];
  const bookMats = bookColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
  const shelves = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 3.85;
    const y = -0.6 + (i % 4) * 1.15;
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    shelfGroup.lookAt(0, y, 0);

    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.55), woodMat);
    shelfGroup.add(plank);
    for (let b = 0; b < 6; b++) {
      const bh = 0.42 + ((i + b) % 3) * 0.14;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.17, bh, 0.38),
        bookMats[(i + b) % bookMats.length]
      );
      book.position.set(-0.56 + b * 0.22, bh * 0.5 + 0.05, 0);
      shelfGroup.add(book);
    }
    ctx.root.add(shelfGroup);
    shelves.push({ group: shelfGroup, baseY: y, phase: i * 0.5 });
  }

  // Winged illuminated books fluttering in mid-air
  const flyers = [];
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.55), pageMat);
    lw.position.x = -0.21;
    const rw = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.55), pageMat);
    rw.position.x = 0.21;
    const lPivot = new THREE.Group();
    lPivot.add(lw);
    const rPivot = new THREE.Group();
    rPivot.add(rw);
    f.add(lPivot, rPivot);
    const r = 2.1 + (i % 3) * 0.75;
    const a = (i / 8) * Math.PI * 2;
    const y = 2.0 + (i % 3) * 0.95;
    f.userData = { r, a, y, lPivot, rPivot, speed: 0.38 + (i % 3) * 0.1 };
    ctx.root.add(f);
    flyers.push(f);
  }

  const dust = createParticleField({
    count: 280,
    spreadX: 13,
    spreadY: 11,
    spreadZ: 13,
    size: 0.17,
    color: 0xffd788,
    spriteTexture: ctx.warmSprite
  });
  ctx.root.add(dust);

  return {
    update(t, dt, spark, motion) {
      openBook.position.y = 1.45 + Math.sin(t * 2.0) * 0.1 * motion;
      shelves.forEach((s) => {
        s.group.position.y = s.baseY + Math.sin(t * 0.9 + s.phase) * 0.16 * motion;
      });
      flyers.forEach((f) => {
        const d = f.userData;
        const ang = d.a + t * d.speed * (1 + spark * 1.2) * motion;
        f.position.set(Math.cos(ang) * d.r, d.y + Math.sin(t * 2.2 + d.a) * 0.28, Math.sin(ang) * d.r);
        f.rotation.y = -ang;
        const flap = 0.35 + Math.sin(t * 6.5 + d.a) * 0.35 * motion;
        d.lPivot.rotation.z = flap;
        d.rPivot.rotation.z = -flap;
      });
      animateParticles(dust, t, dt, motion, 0.22, true);
    }
  };
}

/* =========================================================================
   WORLD 11: SNOW-COVERED LIGHTHOUSE
   ========================================================================= */
function buildSnowLighthouse(ctx) {
  ctx.scene.background = new THREE.Color(0x040b18);
  ctx.scene.fog = new THREE.FogExp2(0x061224, 0.03);
  ctx.setCamera(12.2, 1.22, 0.45, 1.5);

  addBaseLights(ctx.root, 0x8cc2ff, 0x091628, 0xffe4b3, [7, 8, 8], 0x4c8fff);

  // Dark winter sea disc
  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 48),
    new THREE.MeshPhysicalMaterial({ color: 0x0b223d, roughness: 0.18, metalness: 0.5, clearcoat: 0.8 })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.35;
  ctx.root.add(sea);

  // Craggy snow-topped sea stack
  const rock = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x263144, roughness: 0.88 })
  );
  rock.position.y = 0.65;
  ctx.root.add(rock);

  const snowCap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.9, 0.25, 10),
    new THREE.MeshStandardMaterial({ color: 0xeaf4ff, roughness: 0.6 })
  );
  snowCap.position.y = 1.4;
  ctx.root.add(snowCap);

  // Striped stone lighthouse tower
  const whiteStone = new THREE.MeshStandardMaterial({ color: 0xebeff7, roughness: 0.5 });
  const crimsonBand = new THREE.MeshStandardMaterial({ color: 0xa62639, roughness: 0.45 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b066, metalness: 0.88, roughness: 0.24 });

  for (let i = 0; i < 4; i++) {
    const rBot = 0.92 - i * 0.1;
    const rTop = 0.82 - i * 0.1;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 1.05, 20),
      i % 2 === 0 ? whiteStone : crimsonBand
    );
    seg.position.y = 1.95 + i * 1.02;
    ctx.root.add(seg);
  }

  // Lantern room & brass dome
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.65, 0.18, 20), brassMat);
  gallery.position.y = 5.55;
  ctx.root.add(gallery);

  const glassRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 0.78, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff0b8 })
  );
  glassRoom.position.y = 6.0;
  ctx.root.add(glassRoom);

  const dome = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.75, 16), crimsonBand);
  dome.position.y = 6.72;
  ctx.root.add(dome);

  // Sweeping twin volumetric golden beacon beams
  const beaconPivot = new THREE.Group();
  beaconPivot.position.set(0, 6.0, 0);
  ctx.root.add(beaconPivot);

  const beamMat = createLightShaftMaterial(0xffe18a, 0.42);
  for (const dir of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.75, 10.5, 20, 1, true), beamMat);
    beam.rotation.z = dir * (Math.PI / 2);
    beam.position.x = dir * 5.25;
    beaconPivot.add(beam);
  }
  const beaconLight = new THREE.PointLight(0xffda7a, 6.0, 22);
  beaconPivot.add(beaconLight);

  // Coastal keeper's cottage beside base
  const cottage = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.85), whiteStone);
  cottage.position.set(1.25, 1.68, 0.45);
  ctx.root.add(cottage);
  const cWin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.88), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  cWin.position.set(1.25, 1.72, 0.45);
  ctx.root.add(cWin);

  const snow = createParticleField({
    count: 460,
    spreadX: 18,
    spreadY: 14,
    spreadZ: 18,
    size: 0.18,
    color: 0xe6f2ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(snow);

  return {
    update(t, dt, spark, motion) {
      beaconPivot.rotation.y += (0.85 + spark * 1.4) * dt * motion;
      beaconLight.intensity = 5.5 + spark * 5.5;
      beamMat.uniforms.uTime.value = t;
      beamMat.uniforms.uOpacity.value = 0.38 + spark * 0.25;
      animateParticles(snow, t, dt, motion, 1.15, false);
    }
  };
}

/* =========================================================================
   WORLD 12: MINIATURE OPERA HOUSE
   ========================================================================= */
function buildOperaHouse(ctx) {
  ctx.scene.background = new THREE.Color(0x14060a);
  ctx.scene.fog = new THREE.FogExp2(0x19080d, 0.032);
  ctx.setCamera(10.8, 1.24, 0.22, 1.3);

  addBaseLights(ctx.root, 0xffd2a8, 0x240a10, 0xffd48c, [4, 8, 9], 0xff6e8e);
  const stageLight = new THREE.PointLight(0xffe0a3, 6.0, 16);
  stageLight.position.set(0, 3.8, 1.4);
  ctx.root.add(stageLight);

  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x8f152a, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebd07d, metalness: 0.92, roughness: 0.2 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b1e16, roughness: 0.42 });
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xc8ecff, roughness: 0.12, transmission: 0.65, transparent: true, opacity: 0.92 });

  // Polished stage floor & curved apron
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.55, 36), woodMat);
  stage.position.y = -0.28;
  ctx.root.add(stage);

  // Gilded proscenium arch & crimson curtains
  const proscenium = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.24, 12, 48, Math.PI), goldMat);
  proscenium.position.set(0, 1.8, -1.2);
  ctx.root.add(proscenium);

  const leftCurtain = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 4.4, 14), velvetMat);
  leftCurtain.position.set(-2.95, 2.2, -1.1);
  ctx.root.add(leftCurtain);

  const rightCurtain = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 4.4, 14), velvetMat);
  rightCurtain.position.set(2.95, 2.2, -1.1);
  ctx.root.add(rightCurtain);

  // Tiered horseshoe opera balconies curving around sides
  for (let tier = 0; tier < 2; tier++) {
    const balc = new THREE.Mesh(
      new THREE.TorusGeometry(4.45, 0.26, 10, 48, Math.PI * 1.15),
      velvetMat
    );
    balc.rotation.x = Math.PI / 2;
    balc.rotation.z = -Math.PI * 0.08;
    balc.position.y = 1.2 + tier * 1.45;
    ctx.root.add(balc);

    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(4.25, 0.06, 8, 48, Math.PI * 1.15),
      goldMat
    );
    rail.rotation.x = Math.PI / 2;
    rail.rotation.z = -Math.PI * 0.08;
    rail.position.y = 1.4 + tier * 1.45;
    ctx.root.add(rail);
  }

  // Blazing overhead Crystal Chandelier
  const chandelier = new THREE.Group();
  chandelier.position.set(0, 4.35, 0.4);
  ctx.root.add(chandelier);
  for (let r = 0; r < 3; r++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1 - r * 0.3, 0.04, 8, 32), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -r * 0.34;
    chandelier.add(ring);
    for (let k = 0; k < 10 - r * 2; k++) {
      const a = (k / (10 - r * 2)) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), iceMat);
      drop.position.set(Math.cos(a) * (1.1 - r * 0.3), -r * 0.34 - 0.16, Math.sin(a) * (1.1 - r * 0.3));
      chandelier.add(drop);
    }
  }

  // Miniature winter ballet performers orbiting on stage
  const ballet = new THREE.Group();
  ctx.root.add(ballet);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const dancer = new THREE.Group();
    dancer.position.set(Math.cos(a) * 1.2, 0.05, Math.sin(a) * 1.2);
    const dress = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.72, 16), i === 0 ? iceMat : goldMat);
    dress.position.y = 0.42;
    dancer.add(dress);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfff0e0 }));
    head.position.y = 1.05;
    dancer.add(head);
    ballet.add(dancer);
  }

  const sparkles = createParticleField({
    count: 220,
    spreadX: 11,
    spreadY: 9,
    spreadZ: 11,
    size: 0.16,
    color: 0xffe4a0,
    spriteTexture: ctx.warmSprite
  });
  ctx.root.add(sparkles);

  return {
    update(t, dt, spark, motion) {
      ballet.rotation.y += (0.75 + spark * 1.4) * dt * motion;
      chandelier.rotation.y -= 0.25 * dt * motion;
      stageLight.intensity = 5.5 + spark * 4.5 + Math.sin(t * 2.4) * 0.4;
      const curtainShift = spark * 0.45;
      leftCurtain.position.x = -2.95 - curtainShift;
      rightCurtain.position.x = 2.95 + curtainShift;
      animateParticles(sparkles, t, dt, motion, 0.25, false);
    }
  };
}

/* =========================================================================
   WORLD 13: CRYSTALLINE UNDERWATER KINGDOM
   ========================================================================= */
function buildUnderwaterKingdom(ctx) {
  ctx.scene.background = new THREE.Color(0x021324);
  ctx.scene.fog = new THREE.FogExp2(0x031a30, 0.032);
  ctx.setCamera(11.8, 1.22, 0.4, 1.1);

  addBaseLights(ctx.root, 0x5ee6ff, 0x04182e, 0x80f2ff, [5, 11, 6], 0x5068ff);
  const pearlLight = new THREE.PointLight(0x70f5ff, 5.5, 18);
  pearlLight.position.set(0, 3.2, 0);
  ctx.root.add(pearlLight);

  const coralMatA = new THREE.MeshStandardMaterial({ color: 0xff6e9c, emissive: 0x5c1430, emissiveIntensity: 0.45, roughness: 0.4 });
  const coralMatB = new THREE.MeshStandardMaterial({ color: 0x45f2d2, emissive: 0x105c4d, emissiveIntensity: 0.5, roughness: 0.35 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0x89c4e6, roughness: 0.32, metalness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x99f2ff, roughness: 0.1, transmission: 0.72, transparent: true, opacity: 0.9 });

  // Seabed floor
  const seabed = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.55, 36), new THREE.MeshStandardMaterial({ color: 0x0a2540, roughness: 0.8 }));
  seabed.position.y = -0.28;
  ctx.root.add(seabed);

  // Central Pearl Spire & Sunken Marble Colonnade
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.4, 8), glassMat);
  spire.position.y = 1.7;
  ctx.root.add(spire);

  const pearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x6ef2ff, emissiveIntensity: 0.85, roughness: 0.12, metalness: 0.3 })
  );
  pearl.position.y = 3.65;
  ctx.root.add(pearl);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const h = i % 2 === 0 ? 3.2 : 2.1;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, h, 12), marbleMat);
    col.position.set(Math.cos(a) * 2.8, h * 0.5, Math.sin(a) * 2.8);
    ctx.root.add(col);
  }

  // Bioluminescent coral arches & branches
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 3.7 + (i % 2) * 0.5;
    const branch = new THREE.Mesh(
      new THREE.TorusGeometry(0.55 + (i % 3) * 0.2, 0.12, 8, 20, Math.PI),
      i % 2 === 0 ? coralMatA : coralMatB
    );
    branch.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
    branch.rotation.y = a;
    ctx.root.add(branch);
  }

  // Caustic underwater light shafts from above
  const shaftMat = createLightShaftMaterial(0x66e8ff, 0.22);
  for (let i = -1; i <= 1; i++) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.2, 12, 16, 1, true), shaftMat);
    shaft.position.set(i * 2.4, 5.2, -1.2);
    shaft.rotation.z = i * 0.16;
    ctx.root.add(shaft);
  }

  // Orbiting shoal of luminous glass fish
  const shoal = [];
  const fishGeo = new THREE.OctahedronGeometry(0.18, 0);
  fishGeo.scale(0.6, 0.8, 2.1);
  for (let i = 0; i < 16; i++) {
    const fish = new THREE.Mesh(fishGeo, i % 2 === 0 ? coralMatB : glassMat);
    fish.userData = {
      r: 2.1 + (i % 4) * 0.65,
      a: (i / 16) * Math.PI * 2,
      y: 1.4 + (i % 5) * 0.55,
      speed: 0.55 + (i % 3) * 0.18
    };
    ctx.root.add(fish);
    shoal.push(fish);
  }

  // Rising bubbles
  const bubbles = createParticleField({
    count: 300,
    spreadX: 13,
    spreadY: 11,
    spreadZ: 13,
    size: 0.2,
    color: 0xa8f5ff,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(bubbles);

  return {
    update(t, dt, spark, motion) {
      pearl.position.y = 3.65 + Math.sin(t * 2.0) * 0.18 * motion;
      pearlLight.intensity = 5.0 + spark * 4.5;
      shaftMat.uniforms.uTime.value = t * motion;
      shoal.forEach((f) => {
        const d = f.userData;
        const ang = d.a + t * d.speed * (1 + spark * 1.3) * motion;
        f.position.set(Math.cos(ang) * d.r, d.y + Math.sin(t * 2.5 + d.a) * 0.22, Math.sin(ang) * d.r);
        f.rotation.y = -ang;
      });
      animateParticles(bubbles, t, dt, motion, 0.72, true);
    }
  };
}

/* =========================================================================
   WORLD 14: GOLDEN PLANETARIUM
   ========================================================================= */
function buildGoldenPlanetarium(ctx) {
  ctx.scene.background = new THREE.Color(0x060814);
  ctx.scene.fog = new THREE.FogExp2(0x080b1c, 0.02);
  ctx.setCamera(12.4, 1.15, 0.45, 0.8);

  addBaseLights(ctx.root, 0xffe2a6, 0x16120c, 0xffd27a, [7, 8, 8], 0x739dff);
  const sunLight = new THREE.PointLight(0xffb84d, 7.0, 24);
  sunLight.position.set(0, 1.4, 0);
  ctx.root.add(sunLight);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe8c474, metalness: 0.94, roughness: 0.18 });

  // Central molten Sun
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 32, 32),
    new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xff9b26, emissiveIntensity: 1.5, roughness: 0.25 })
  );
  sun.position.y = 1.4;
  ctx.root.add(sun);

  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: ctx.warmSprite, color: 0xffc866, blending: THREE.AdditiveBlending, opacity: 0.85 })
  );
  sunHalo.position.y = 1.4;
  sunHalo.scale.set(4.5, 4.5, 1);
  ctx.root.add(sunHalo);

  // Grand outer brass meridian cage
  const cage = new THREE.Group();
  cage.position.y = 1.4;
  ctx.root.add(cage);
  for (let i = 0; i < 3; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.055, 10, 72), brassMat);
    arc.rotation.y = (i * Math.PI) / 3;
    cage.add(arc);
  }
  const ecliptic = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.08, 10, 72), brassMat);
  ecliptic.rotation.x = Math.PI / 2;
  cage.add(ecliptic);

  // Orbiting mechanical planets on brass tracks
  const planetSpecs = [
    { r: 1.75, size: 0.22, col: 0xd9a87e, speed: 1.2 },
    { r: 2.55, size: 0.34, col: 0x4ca8ff, speed: 0.82 },
    { r: 3.45, size: 0.48, col: 0xf0c27d, speed: 0.54, rings: true },
    { r: 4.35, size: 0.32, col: 0x7be0ff, speed: 0.36 }
  ];
  const planets = [];
  planetSpecs.forEach((p, idx) => {
    const track = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.025, 8, 64), brassMat);
    track.rotation.x = Math.PI / 2;
    track.position.y = 1.4;
    ctx.root.add(track);

    const pivot = new THREE.Group();
    pivot.position.y = 1.4;
    pivot.rotation.y = idx * 1.4;
    ctx.root.add(pivot);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.size, 24, 24),
      new THREE.MeshStandardMaterial({ color: p.col, metalness: 0.35, roughness: 0.35 })
    );
    mesh.position.x = p.r;
    pivot.add(mesh);

    if (p.rings) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(p.size * 1.75, 0.06, 8, 36), brassMat);
      ring.rotation.x = Math.PI / 2 + 0.35;
      ring.position.x = p.r;
      pivot.add(ring);
    }
    planets.push({ pivot, speed: p.speed });
  });

  const stars = createParticleField({
    count: 550,
    spreadX: 30,
    spreadY: 22,
    spreadZ: 28,
    size: 0.16,
    color: 0xffe8c2,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(stars);

  return {
    update(t, dt, spark, motion) {
      const boost = 1 + spark * 3.0;
      planets.forEach((p) => {
        p.pivot.rotation.y += p.speed * dt * motion * boost;
      });
      cage.rotation.y += 0.08 * dt * motion;
      sunLight.intensity = 6.5 + spark * 4.5 + Math.sin(t * 2.5) * 0.5;
    }
  };
}

/* =========================================================================
   WORLD 15: WOODLAND LANTERN FESTIVAL
   ========================================================================= */
function buildLanternFestival(ctx) {
  ctx.scene.background = new THREE.Color(0x060c18);
  ctx.scene.fog = new THREE.FogExp2(0x081020, 0.03);
  ctx.setCamera(11.8, 1.24, 0.3, 1.4);

  addBaseLights(ctx.root, 0x8bb6f2, 0x1a120a, 0xffc67a, [5, 8, 8], 0x628eff);
  const festivalLight = new THREE.PointLight(0xff9c42, 5.5, 18);
  festivalLight.position.set(0, 3.2, 0);
  ctx.root.add(festivalLight);

  // Snowy woodland clearing
  const ground = new THREE.Mesh(
    new THREE.CylinderGeometry(5.4, 5.8, 0.5, 36),
    new THREE.MeshStandardMaterial({ color: 0xdceaff, roughness: 0.65 })
  );
  ground.position.y = -0.25;
  ctx.root.add(ground);

  // Ring of snow-laden woodland pines
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x13382c, roughness: 0.78 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xeef6ff, roughness: 0.58 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 4.2 + (i % 2) * 0.55;
    const h = 2.6 + (i % 3) * 0.65;
    const tree = new THREE.Mesh(new THREE.ConeGeometry(0.68, h, 7), pineMat);
    tree.position.set(Math.cos(a) * r, h * 0.48, Math.sin(a) * r);
    ctx.root.add(tree);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, h * 0.44, 7), snowMat);
    cap.position.set(Math.cos(a) * r, h * 0.75, Math.sin(a) * r);
    ctx.root.add(cap);
  }

  // Rising glowing paper sky lanterns
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffb35c,
    emissive: 0xff7b24,
    emissiveIntensity: 1.4,
    roughness: 0.45
  });
  const lanterns = [];
  const lanternGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.46, 12);
  for (let i = 0; i < 28; i++) {
    const l = new THREE.Mesh(lanternGeo, lanternMat);
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 3.6;
    const y = Math.random() * 8.0;
    l.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    l.userData = { speed: 0.45 + Math.random() * 0.55, phase: Math.random() * Math.PI * 2, baseX: l.position.x, baseZ: l.position.z };
    ctx.root.add(l);
    lanterns.push(l);
  }

  const embers = createParticleField({
    count: 260,
    spreadX: 13,
    spreadY: 11,
    spreadZ: 13,
    size: 0.18,
    color: 0xffc266,
    spriteTexture: ctx.warmSprite
  });
  ctx.root.add(embers);

  return {
    update(t, dt, spark, motion) {
      festivalLight.intensity = 5.2 + spark * 4.5 + Math.sin(t * 2.2) * 0.5;
      lanterns.forEach((l) => {
        const d = l.userData;
        l.position.y += d.speed * (1 + spark * 1.4) * dt * motion;
        l.position.x = d.baseX + Math.sin(t * 0.9 + d.phase) * 0.35;
        l.position.z = d.baseZ + Math.cos(t * 0.8 + d.phase) * 0.35;
        if (l.position.y > 8.6) l.position.y = 0.2;
      });
      animateParticles(embers, t, dt, motion, 0.45, true);
    }
  };
}

/* =========================================================================
   WORLD 16: ENCHANTED GREENHOUSE
   ========================================================================= */
function buildEnchantedGreenhouse(ctx) {
  ctx.scene.background = new THREE.Color(0x041214);
  ctx.scene.fog = new THREE.FogExp2(0x061a1c, 0.032);
  ctx.setCamera(11.4, 1.2, 0.42, 1.2);

  addBaseLights(ctx.root, 0x8effc8, 0x0b2218, 0xd4ffe6, [6, 9, 8], 0x5ce6ff);
  const floraLight = new THREE.PointLight(0x66f7b5, 5.2, 16);
  floraLight.position.set(0, 2.2, 0);
  ctx.root.add(floraLight);

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c3533, metalness: 0.82, roughness: 0.32 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb5f5ff,
    roughness: 0.12,
    transmission: 0.72,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide
  });

  // Stone conservatory plinth
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.7, 0.6, 12),
    new THREE.MeshStandardMaterial({ color: 0x223638, roughness: 0.7 })
  );
  base.position.y = -0.3;
  ctx.root.add(base);

  // Victorian wrought-iron glasshouse ribs & glazed dome
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.065, 8, 36, Math.PI), ironMat);
    rib.rotation.y = a;
    rib.position.y = 0.2;
    ctx.root.add(rib);
  }
  const glassDome = new THREE.Mesh(new THREE.SphereGeometry(4.15, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), glassMat);
  glassDome.position.y = 0.2;
  ctx.root.add(glassDome);

  // Glowing winter orchids & crystal ferns blooming inside
  const petalColors = [0x66ffba, 0xff80c8, 0x70e4ff, 0xffe484];
  const blooms = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = i === 0 ? 0 : 1.7 + (i % 2) * 0.9;
    const h = i === 0 ? 2.5 : 1.2 + (i % 3) * 0.45;
    const flower = new THREE.Group();
    flower.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, h, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e6b4f, roughness: 0.5 })
    );
    stem.position.y = h * 0.5;
    flower.add(stem);

    const petalMat = new THREE.MeshStandardMaterial({
      color: petalColors[i % petalColors.length],
      emissive: petalColors[i % petalColors.length],
      emissiveIntensity: 0.65,
      roughness: 0.25
    });
    const head = new THREE.Group();
    head.position.y = h;
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.7, 5), petalMat);
      petal.position.set(Math.cos(pa) * 0.28, 0.15, Math.sin(pa) * 0.28);
      petal.rotation.z = -Math.cos(pa) * 0.7;
      petal.rotation.x = Math.sin(pa) * 0.7;
      head.add(petal);
    }
    flower.add(head);
    ctx.root.add(flower);
    blooms.push({ head, petalMat, phase: i * 0.8 });
  }

  const mist = createParticleField({
    count: 280,
    spreadX: 10,
    spreadY: 8,
    spreadZ: 10,
    size: 0.22,
    color: 0x8effd0,
    spriteTexture: ctx.glowSprite
  });
  ctx.root.add(mist);

  return {
    update(t, dt, spark, motion) {
      floraLight.intensity = 4.8 + spark * 4.5;
      blooms.forEach((b) => {
        const s = 1 + Math.sin(t * 1.6 + b.phase) * 0.08 * motion + spark * 0.22;
        b.head.scale.setScalar(s);
        b.petalMat.emissiveIntensity = 0.55 + spark * 0.95;
      });
      animateParticles(mist, t, dt, motion, 0.24, true);
    }
  };
}
