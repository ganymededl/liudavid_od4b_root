import * as THREE from "../vendor/three.module.min.js";
import {
  createBrassTexture,
  createRoseWindowTexture,
  createDoorFaceTexture,
  createGlowSpriteTexture,
  createGearGeometry,
  createLightShaftMaterial,
  createParticleField
} from "./materials.js";
import { WORLDS_META } from "./data/worldsMeta.js";

export class ClockScene {
  constructor(envMap) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040917);
    this.scene.fog = new THREE.FogExp2(0x050c1e, 0.014);
    this.scene.environment = envMap;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.clockAssembly = new THREE.Group();
    this.root.add(this.clockAssembly);

    this.doors = []; // { day, meta, group, hinge, leafMesh, glowMat, frameMat, worldPos, isHovered, openAmount, targetOpen }
    this.doorHitTargets = [];
    this.gears = [];
    this.shaftMats = [];
    this.snowLayers = [];
    this.orreryGroup = null;
    this.hourHand = null;
    this.minuteHand = null;
    this.finaleHalo = null;

    this.brassTex = createBrassTexture();
    this.glowSprite = createGlowSpriteTexture("#fff8e8", "rgba(150,205,255,0)");
    this.snowSprite = createGlowSpriteTexture("#ffffff", "rgba(180,225,255,0)");

    this._buildLighting();
    this._buildCathedralBackdrop();
    this._buildClockChassis();
    this._buildCentralOrrery();
    this._buildDoors();
    this._buildAtmosphere();
  }

  _buildLighting() {
    const hemi = new THREE.HemisphereLight(0x7ab4ff, 0x1a120a, 0.85);
    this.scene.add(hemi);

    // Warm key candlelight from lower front-right
    const keyLight = new THREE.DirectionalLight(0xffcf87, 2.35);
    keyLight.position.set(7, 5, 11);
    this.scene.add(keyLight);

    // Cool sapphire cathedral rim light from behind-left
    const rimLight = new THREE.DirectionalLight(0x63adff, 1.85);
    rimLight.position.set(-9, 9, -7);
    this.scene.add(rimLight);

    // Central warm glow emanating from the orrery core
    const coreLight = new THREE.PointLight(0xffb857, 4.2, 18, 1.4);
    coreLight.position.set(0, 0, 2.4);
    this.scene.add(coreLight);

    // Backlight from the stained-glass rose window
    const roseLight = new THREE.PointLight(0x5294ff, 5.5, 28, 1.3);
    roseLight.position.set(0, 1.5, -8.5);
    this.scene.add(roseLight);

    // Candle accent near apex Door 24
    const crownLight = new THREE.PointLight(0xffe194, 2.8, 10, 1.5);
    crownLight.position.set(0, 5.8, 2.2);
    this.scene.add(crownLight);
  }

  _buildCathedralBackdrop() {
    const cathedral = new THREE.Group();
    this.root.add(cathedral);

    // Giant Luminous Stained-Glass Rose Window
    const roseTex = createRoseWindowTexture();
    const roseMat = new THREE.MeshBasicMaterial({
      map: roseTex,
      transparent: true,
      opacity: 0.96,
      fog: false
    });
    const roseWindow = new THREE.Mesh(new THREE.CircleGeometry(10.4, 64), roseMat);
    roseWindow.position.set(0, 1.0, -11.2);
    cathedral.add(roseWindow);

    // Stone tracery ring framing the rose window
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x131d33,
      roughness: 0.82,
      metalness: 0.18
    });
    const roseFrame = new THREE.Mesh(new THREE.TorusGeometry(9.35, 0.42, 14, 64), stoneMat);
    roseFrame.position.copy(roseWindow.position);
    roseFrame.position.z += 0.15;
    cathedral.add(roseFrame);

    // Flanking Gothic Clustered Columns & Pointed Nave Arches
    const colPositions = [
      [-10.5, -5.5], [10.5, -5.5],
      [-12.8, -1.5], [12.8, -1.5],
      [-9.2, -9.8], [9.2, -9.8]
    ];
    const colGeo = new THREE.CylinderGeometry(0.58, 0.72, 24, 12);
    const ribGeo = new THREE.CylinderGeometry(0.18, 0.22, 24, 8);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x263452,
      roughness: 0.65,
      metalness: 0.3
    });

    colPositions.forEach(([x, z]) => {
      const col = new THREE.Mesh(colGeo, stoneMat);
      col.position.set(x, 0, z);
      cathedral.add(col);
      // Clustered vertical stone ribs
      for (let r = 0; r < 4; r++) {
        const a = (r / 4) * Math.PI * 2 + 0.4;
        const rib = new THREE.Mesh(ribGeo, capMat);
        rib.position.set(x + Math.cos(a) * 0.56, 0, z + Math.sin(a) * 0.56);
        cathedral.add(rib);
      }
      // Warm candle sconce bracket on inner columns
      if (Math.abs(x) < 11.5) {
        const sconce = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xffd27a })
        );
        sconce.position.set(x - Math.sign(x) * 0.85, -1.2, z + 0.7);
        cathedral.add(sconce);
      }
    });

    // Overhead Gothic Ribbed Vault Arches
    const archDepths = [-9.5, -5.5, -1.8];
    archDepths.forEach((z, idx) => {
      const span = 10.2 + idx * 1.4;
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(span, 0.32, 10, 48, Math.PI),
        stoneMat
      );
      arch.position.set(0, 2.2, z);
      cathedral.add(arch);
    });

    // Crystalline Ice Spires rising at the lower cathedral nave flanks
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0x7cc8ff,
      emissive: 0x103566,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.05,
      transmission: 0.55,
      thickness: 1.5,
      transparent: true,
      opacity: 0.86
    });

    const spireSpecs = [
      [-8.8, -6.2, -3.5, 0.7, 4.2, 0.14],
      [-7.4, -6.8, -2.5, 0.52, 3.1, -0.08],
      [-9.8, -5.8, -5.5, 0.9, 5.4, 0.18],
      [8.8, -6.2, -3.5, 0.7, 4.4, -0.15],
      [7.4, -6.8, -2.5, 0.5, 3.0, 0.1],
      [9.9, -5.8, -5.5, 0.88, 5.2, -0.18],
      [-5.6, -7.8, -6.5, 0.6, 2.6, 0.06],
      [5.6, -7.8, -6.5, 0.6, 2.7, -0.06]
    ];
    spireSpecs.forEach(([x, y, z, r, h, tilt]) => {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), iceMat);
      spire.position.set(x, y, z);
      spire.rotation.z = tilt;
      cathedral.add(spire);
    });

    // Volumetric Light Shafts angling through the cathedral
    const shaftSpecs = [
      { pos: [-5.5, 4.5, -5.0], rotZ: -0.36, rotX: 0.12, rTop: 0.9, rBot: 3.4, h: 18, col: 0x76b8ff, op: 0.13 },
      { pos: [5.5, 4.5, -5.0], rotZ: 0.36, rotX: 0.12, rTop: 0.9, rBot: 3.4, h: 18, col: 0x76b8ff, op: 0.13 },
      { pos: [0, 3.2, -6.5], rotZ: 0.0, rotX: 0.24, rTop: 1.8, rBot: 5.5, h: 16, col: 0xffd584, op: 0.1 }
    ];
    shaftSpecs.forEach((s) => {
      const mat = createLightShaftMaterial(s.col, s.op);
      this.shaftMats.push(mat);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(s.rTop, s.rBot, s.h, 24, 1, true), mat);
      cone.position.set(...s.pos);
      cone.rotation.z = s.rotZ;
      cone.rotation.x = s.rotX;
      cathedral.add(cone);
    });
  }

  _buildClockChassis() {
    const brassMat = new THREE.MeshStandardMaterial({
      map: this.brassTex,
      color: 0xe6be70,
      metalness: 0.88,
      roughness: 0.28
    });
    const darkBrassMat = new THREE.MeshStandardMaterial({
      map: this.brassTex,
      color: 0x7d5a24,
      metalness: 0.84,
      roughness: 0.42
    });
    const goldBrightMat = new THREE.MeshStandardMaterial({
      color: 0xffdfa0,
      metalness: 0.92,
      roughness: 0.18,
      emissive: 0x422904,
      emissiveIntensity: 0.25
    });

    // Outer monumental astrolabe frame rings
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.22, 18, 96), brassMat);
    this.clockAssembly.add(outerRing);

    const outerBevel = new THREE.Mesh(new THREE.TorusGeometry(6.62, 0.08, 12, 96), goldBrightMat);
    outerBevel.position.z = 0.14;
    this.clockAssembly.add(outerBevel);

    // Mid divider ring between inner 8 doors and outer 16 doors
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(3.98, 0.14, 14, 80), brassMat);
    midRing.position.z = -0.06;
    this.clockAssembly.add(midRing);

    // Inner orrery bezel ring
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.12, 14, 64), goldBrightMat);
    innerRing.position.z = 0.08;
    this.clockAssembly.add(innerRing);

    // 72 engraved degree ticks around outer bezel
    const tickGeo = new THREE.BoxGeometry(0.055, 0.24, 0.08);
    const tickInst = new THREE.InstancedMesh(tickGeo, goldBrightMat, 72);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      dummy.position.set(Math.cos(a) * 6.35, Math.sin(a) * 6.35, 0.2);
      dummy.rotation.set(0, 0, a - Math.PI / 2);
      dummy.scale.set(major ? 1.5 : 0.85, major ? 1.45 : 0.8, 1);
      dummy.updateMatrix();
      tickInst.setMatrixAt(i, dummy.matrix);
    }
    this.clockAssembly.add(tickInst);

    // 12 Gothic spires/finials radiating from the outer bezel
    const finialGeo = new THREE.ConeGeometry(0.14, 0.72, 4);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const finial = new THREE.Mesh(finialGeo, goldBrightMat);
      const r = 6.95;
      finial.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      finial.rotation.z = a - Math.PI / 2;
      this.clockAssembly.add(finial);
    }

    // 8 Structural radial brass spokes linking rings
    const spokeGeo = new THREE.BoxGeometry(0.1, 4.7, 0.12);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, darkBrassMat);
      spoke.position.set(Math.cos(a) * 4.0, Math.sin(a) * 4.0, -0.22);
      spoke.rotation.z = a - Math.PI / 2;
      this.clockAssembly.add(spoke);
    }

    // Counter-rotating filigree toothed clockwork gears behind the dial
    const gearSpecs = [
      { outR: 5.95, inR: 5.25, teeth: 48, depth: 0.14, z: -0.45, speed: 0.055, mat: darkBrassMat },
      { outR: 3.72, inR: 2.95, teeth: 32, depth: 0.14, z: -0.36, speed: -0.095, mat: brassMat },
      { outR: 2.15, inR: 1.55, teeth: 22, depth: 0.14, z: -0.26, speed: 0.14, mat: goldBrightMat },
      { outR: 1.18, inR: 0.65, teeth: 16, depth: 0.12, x: -3.2, y: 2.1, z: -0.52, speed: 0.22, mat: brassMat },
      { outR: 1.18, inR: 0.65, teeth: 16, depth: 0.12, x: 3.2, y: -2.1, z: -0.52, speed: -0.22, mat: brassMat },
      { outR: 0.95, inR: 0.45, teeth: 14, depth: 0.12, x: 3.3, y: 2.2, z: -0.52, speed: 0.28, mat: darkBrassMat },
      { outR: 0.95, inR: 0.45, teeth: 14, depth: 0.12, x: -3.3, y: -2.2, z: -0.52, speed: -0.28, mat: darkBrassMat }
    ];

    gearSpecs.forEach((g) => {
      const geo = createGearGeometry(g.outR, g.inR, g.teeth, g.depth);
      const mesh = new THREE.Mesh(geo, g.mat);
      mesh.position.set(g.x || 0, g.y || 0, g.z);
      this.clockAssembly.add(mesh);
      this.gears.push({ mesh, speed: g.speed });
    });

    // Deep midnight-blue enamel backing disc behind the orrery
    const backDisc = new THREE.Mesh(
      new THREE.CircleGeometry(6.25, 64),
      new THREE.MeshStandardMaterial({
        color: 0x071127,
        metalness: 0.35,
        roughness: 0.72,
        transparent: true,
        opacity: 0.74
      })
    );
    backDisc.position.z = -0.68;
    this.clockAssembly.add(backDisc);
  }

  _buildCentralOrrery() {
    this.orreryGroup = new THREE.Group();
    this.orreryGroup.position.z = 0.12;
    this.clockAssembly.add(this.orreryGroup);

    // Radiant Sun core
    const sunMat = new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffa73b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.4
    });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 28), sunMat);
    this.orreryGroup.add(sun);

    // Sun halo sprite
    const sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowSprite,
        color: 0xffc86b,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    sunGlow.scale.set(2.5, 2.5, 1);
    this.orreryGroup.add(sunGlow);

    // Tilted Armillary Brass Rings
    const armMat = new THREE.MeshStandardMaterial({
      color: 0xf0ca78,
      metalness: 0.92,
      roughness: 0.2
    });
    const arm1 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.03, 10, 48), armMat);
    arm1.rotation.set(0.6, 0.3, 0);
    this.orreryGroup.add(arm1);

    const arm2 = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.025, 10, 48), armMat);
    arm2.rotation.set(-0.5, 0.7, 0.2);
    this.orreryGroup.add(arm2);

    // Orbiting silver moon & sapphire planet
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xd8e8ff, metalness: 0.5, roughness: 0.35 })
    );
    moon.position.set(0.92, 0, 0);
    arm1.add(moon);

    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0x5fb4ff, emissive: 0x164488, emissiveIntensity: 0.6, roughness: 0.25 })
    );
    planet.position.set(-1.22, 0, 0);
    arm2.add(planet);

    this.orreryGroup.userData = { arm1, arm2 };

    // Sweeping Sculpted Cathedral Clock Hands
    const handMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      metalness: 0.94,
      roughness: 0.16,
      emissive: 0x5c3906,
      emissiveIntensity: 0.3
    });

    this.hourHand = new THREE.Group();
    this.hourHand.position.z = 0.52;
    const hBlade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.55, 4), handMat);
    hBlade.position.y = 0.72;
    this.hourHand.add(hBlade);
    this.clockAssembly.add(this.hourHand);

    this.minuteHand = new THREE.Group();
    this.minuteHand.position.z = 0.58;
    const mBlade = new THREE.Mesh(new THREE.ConeGeometry(0.055, 2.25, 4), handMat);
    mBlade.position.y = 1.05;
    this.minuteHand.add(mBlade);
    this.clockAssembly.add(this.minuteHand);
  }

  _buildDoors() {
    // Inner Ring: Doors 1..8 at radius 2.86
    // Outer Ring: Door 24 at apex (12 o'clock), Doors 9..23 clockwise around radius 5.18
    const placements = [];

    for (let i = 0; i < 8; i++) {
      const day = i + 1;
      const angle = Math.PI / 2 - ((i + 0.5) / 8) * Math.PI * 2;
      placements.push({
        day,
        x: Math.cos(angle) * 2.86,
        y: Math.sin(angle) * 2.86,
        z: 0.18,
        scale: 0.92,
        isFinale: false
      });
    }

    // Outer 16 slots: slot 0 is 12 o'clock (Door 24), slots 1..15 are Doors 9..23
    for (let s = 0; s < 16; s++) {
      const day = s === 0 ? 24 : 8 + s;
      const angle = Math.PI / 2 - (s / 16) * Math.PI * 2;
      const isFinale = day === 24;
      placements.push({
        day,
        x: Math.cos(angle) * (isFinale ? 5.28 : 5.16),
        y: Math.sin(angle) * (isFinale ? 5.28 : 5.16),
        z: isFinale ? 0.34 : 0.2,
        scale: isFinale ? 1.24 : 0.96,
        isFinale
      });
    }

    placements.sort((a, b) => a.day - b.day);

    const frameBrassMatBase = new THREE.MeshStandardMaterial({
      map: this.brassTex,
      color: 0xe3ba68,
      metalness: 0.88,
      roughness: 0.26
    });

    const w = 0.84;
    const h = 1.12;
    const frameGeo = new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.14);
    const leafGeo = new THREE.BoxGeometry(w, h, 0.06);
    const portalGeo = new THREE.PlaneGeometry(w - 0.04, h - 0.04);

    placements.forEach((p) => {
      const meta = WORLDS_META[p.day - 1];
      const doorGroup = new THREE.Group();
      doorGroup.position.set(p.x, p.y, p.z);
      doorGroup.scale.setScalar(p.scale);
      this.clockAssembly.add(doorGroup);

      const frameMat = frameBrassMatBase.clone();
      if (p.isFinale) {
        frameMat.color.setHex(0xffe191);
        frameMat.emissive.setHex(0x6e4707);
        frameMat.emissiveIntensity = 0.55;
      }

      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.z = -0.04;
      doorGroup.add(frame);

      // Warm interior portal light behind the hinged door leaf
      const glowMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(meta.accent),
        transparent: true,
        opacity: 0.95
      });
      const portalBack = new THREE.Mesh(portalGeo, glowMat);
      portalBack.position.z = 0.015;
      doorGroup.add(portalBack);

      // Hinged door leaf (pivots around left edge)
      const hinge = new THREE.Group();
      hinge.position.set(-w / 2, 0, 0.055);
      doorGroup.add(hinge);

      const faceTex = createDoorFaceTexture(p.day, p.isFinale, false);
      const leafMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        metalness: 0.55,
        roughness: 0.34,
        emissive: new THREE.Color(p.isFinale ? 0x6b4506 : 0x1a1206),
        emissiveIntensity: p.isFinale ? 0.5 : 0.12
      });
      const leafMesh = new THREE.Mesh(leafGeo, leafMat);
      leafMesh.position.x = w / 2;
      leafMesh.userData.doorDay = p.day;
      hinge.add(leafMesh);

      // Tiny brass doorknob on right side of leaf
      const knob = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 10, 10),
        frameMat
      );
      knob.position.set(w - 0.11, 0, 0.05);
      hinge.add(knob);

      // Miniature candle-glow bead below each door
      const lantern = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowSprite,
          color: p.isFinale ? 0xffe49c : 0xffbe66,
          transparent: true,
          opacity: p.isFinale ? 0.72 : 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      lantern.position.set(0, -h * 0.58, 0.12);
      lantern.scale.set(p.isFinale ? 1.15 : 0.58, p.isFinale ? 1.15 : 0.58, 1);
      doorGroup.add(lantern);

      // Crown sunburst halo for Door 24
      if (p.isFinale) {
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.84, 0.032, 12, 48),
          new THREE.MeshBasicMaterial({
            color: 0xffe596,
            transparent: true,
            opacity: 0.85
          })
        );
        halo.position.z = -0.02;
        doorGroup.add(halo);
        this.finaleHalo = halo;
      }

      this.doorHitTargets.push(leafMesh);
      this.doors.push({
        day: p.day,
        meta,
        group: doorGroup,
        hinge,
        leafMesh,
        leafMat,
        frameMat,
        lantern,
        isFinale: p.isFinale,
        isHovered: false,
        isDiscovered: false,
        openAmount: 0,
        targetOpen: 0
      });
    });
  }

  _buildAtmosphere() {
    // Distant cathedral starfield dome
    const stars = createParticleField({
      count: 650,
      spreadX: 52,
      spreadY: 36,
      spreadZ: 24,
      size: 0.16,
      color: 0xdcebff,
      opacity: 0.78,
      spriteTexture: this.glowSprite
    });
    stars.position.z = -14;
    this.root.add(stars);

    // Mid-depth snow
    const midSnow = createParticleField({
      count: 420,
      spreadX: 28,
      spreadY: 20,
      spreadZ: 18,
      size: 0.18,
      color: 0xeaf5ff,
      opacity: 0.72,
      spriteTexture: this.snowSprite
    });
    midSnow.position.z = -2;
    this.root.add(midSnow);
    this.snowLayers.push({ points: midSnow, fallSpeed: 0.72, drift: 0.35 });

    // Foreground warm-lit bokeh snow & golden dust
    const nearSnow = createParticleField({
      count: 160,
      spreadX: 18,
      spreadY: 14,
      spreadZ: 10,
      size: 0.28,
      color: 0xffe8bd,
      opacity: 0.55,
      spriteTexture: this.glowSprite
    });
    nearSnow.position.z = 4.5;
    this.root.add(nearSnow);
    this.snowLayers.push({ points: nearSnow, fallSpeed: 0.42, drift: 0.22 });
  }

  markDiscovered(day) {
    const d = this.doors[day - 1];
    if (!d || d.isDiscovered) return;
    d.isDiscovered = true;
    if (d.leafMat.map) d.leafMat.map.dispose();
    d.leafMat.map = createDoorFaceTexture(day, d.isFinale, true);
    d.leafMat.needsUpdate = true;
    d.lantern.material.opacity = d.isFinale ? 0.9 : 0.62;
  }

  setHoveredDoor(day) {
    this.doors.forEach((d) => {
      d.isHovered = d.day === day;
      if (d.targetOpen < 1.2) {
        d.targetOpen = d.isHovered ? 0.34 : 0;
      }
    });
  }

  triggerDoorOpen(day) {
    const d = this.doors[day - 1];
    if (d) {
      d.targetOpen = 1.92;
    }
  }

  resetAllDoorsClosed() {
    this.doors.forEach((d) => {
      d.targetOpen = 0;
      d.isHovered = false;
    });
  }

  getDoorWorldPosition(day, target = new THREE.Vector3()) {
    const d = this.doors[day - 1];
    if (!d) return target.set(0, 0, 0);
    return d.group.getWorldPosition(target);
  }

  update(time, dt, reducedMotion = false) {
    const motion = reducedMotion ? 0.12 : 1.0;

    // Counter-rotating gears
    this.gears.forEach((g) => {
      g.mesh.rotation.z += g.speed * dt * motion;
    });

    // Central orrery gentle orbital sweep
    if (this.orreryGroup) {
      const { arm1, arm2 } = this.orreryGroup.userData;
      arm1.rotation.z += 0.28 * dt * motion;
      arm2.rotation.y += 0.22 * dt * motion;
    }

    // Real-time cathedral clock hands
    const now = new Date();
    const secs = now.getSeconds() + now.getMilliseconds() / 1000;
    const mins = now.getMinutes() + secs / 60;
    const hrs = (now.getHours() % 12) + mins / 60;
    if (this.hourHand) this.hourHand.rotation.z = -(hrs / 12) * Math.PI * 2;
    if (this.minuteHand) this.minuteHand.rotation.z = -(mins / 60) * Math.PI * 2;

    // Door 24 subtle radiant pulse
    if (this.finaleHalo) {
      const pulse = 1 + Math.sin(time * 2.1) * 0.045 * motion;
      this.finaleHalo.scale.setScalar(pulse);
    }

    // Smooth door leaf hinge animations & hover candle bloom
    this.doors.forEach((d) => {
      d.openAmount += (d.targetOpen - d.openAmount) * Math.min(1, dt * 7.5);
      d.hinge.rotation.y = -d.openAmount;
      const targetEmissive = d.isHovered ? 0.72 : d.isFinale ? 0.48 : d.isDiscovered ? 0.26 : 0.12;
      d.leafMat.emissiveIntensity += (targetEmissive - d.leafMat.emissiveIntensity) * Math.min(1, dt * 8);
      const targetScale = d.isHovered ? 0.92 : d.isFinale ? 1.15 : d.isDiscovered ? 0.72 : 0.56;
      const cur = d.lantern.scale.x;
      const next = cur + (targetScale - cur) * Math.min(1, dt * 8);
      d.lantern.scale.set(next, next, 1);
    });

    // Volumetric light shaft shimmer
    this.shaftMats.forEach((m) => {
      m.uniforms.uTime.value = time * motion;
    });

    // Snowfall drift
    this.snowLayers.forEach(({ points, fallSpeed, drift }) => {
      const pos = points.geometry.attributes.position;
      const { speeds, phases, spreadY } = points.userData;
      const halfY = spreadY * 0.5;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - fallSpeed * speeds[i] * dt * motion;
        let x = pos.getX(i) + Math.sin(time * 0.6 + phases[i]) * drift * dt * motion;
        if (y < -halfY) y = halfY;
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    });
  }
}
