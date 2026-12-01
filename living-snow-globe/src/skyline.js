import * as THREE from '../vendor/three.module.min.js';
import { createFacadeTextures, createSoftGlowTexture } from './textures.js';
import { BASE_TOP_Y } from './globe.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EMPIRE_THEMES = [
  { name: 'Champagne Gold', color: '#ffcf78', emissive: '#ffbe55' },
  { name: 'Winter Ice Silver', color: '#cce4ff', emissive: '#8cc4ff' },
  { name: 'Holiday Crimson & Gold', color: '#ff6b6b', emissive: '#e03e52' },
  { name: 'Emerald Starlight', color: '#6ee7b7', emissive: '#2fb886' },
];

/**
 * Builds the richly detailed miniature Manhattan winter skyline inside the snow globe:
 * - Sculpted snow-covered Manhattan island & frozen Hudson/East River harbor ring
 * - Empire State Building (clickable spire beacon), Chrysler Building, One WTC
 * - Rockefeller Plaza with sunken ice-skating rink, animated skaters & glowing Holiday Tree
 * - Central Park corner with Bow Bridge, frozen pond, frosted pines & Victorian lampposts
 * - Brooklyn Bridge miniature span & gliding Staten Island / Harbor Ferry
 * - 36+ varied Midtown/Downtown towers with dynamic accumulating rooftop snow caps
 * - Warm headlight & ruby taillight traffic streams along miniature Fifth Ave & Broadway
 */
export function createManhattanSkyline() {
  const root = new THREE.Group();
  root.position.y = BASE_TOP_Y;
  root.name = 'ManhattanSkyline';

  const rand = mulberry32(202612);
  const snowCaps = []; // Meshes that thicken gently as snow accumulates
  const emissiveMaterials = []; // Building window materials for subtle dusk/midnight modulation
  const interactables = []; // Raycast targets for hidden secrets
  const glowTex = createSoftGlowTexture('rgba(255,224,158,1)', 'rgba(255,180,85,0)');

  // Shared materials
  const snowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6eef8'),
    roughness: 0.72,
    metalness: 0.05,
    emissive: new THREE.Color('#1a2642'),
    emissiveIntensity: 0.25,
  });

  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#282e3d'),
    roughness: 0.65,
    metalness: 0.15,
  });

  const silverMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d2dce9'),
    roughness: 0.22,
    metalness: 0.85,
  });

  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ebc980'),
    roughness: 0.24,
    metalness: 0.86,
    emissive: new THREE.Color('#6b4d1b'),
    emissiveIntensity: 0.3,
  });

  // Procedural facade textures (3 architectural styles)
  const decoTex1 = createFacadeTextures('deco', 101);
  const decoTex2 = createFacadeTextures('deco', 202);
  const glassTex1 = createFacadeTextures('glass', 303);
  const masonryTex1 = createFacadeTextures('masonry', 404);

  function makeTowerMat(texPair, tint = '#ffffff', metalness = 0.25, roughness = 0.55) {
    const mat = new THREE.MeshStandardMaterial({
      map: texPair.map,
      emissiveMap: texPair.emissiveMap,
      emissive: new THREE.Color('#ffcb7d'),
      emissiveIntensity: 1.05,
      color: new THREE.Color(tint),
      metalness,
      roughness,
    });
    emissiveMaterials.push(mat);
    return mat;
  }

  const matDecoA = makeTowerMat(decoTex1, '#d9d8e0', 0.2, 0.52);
  const matDecoB = makeTowerMat(decoTex2, '#c8ccd8', 0.25, 0.48);
  const matGlass = makeTowerMat(glassTex1, '#b8cde6', 0.68, 0.22);
  const matMasonry = makeTowerMat(masonryTex1, '#cfbfc0', 0.12, 0.68);
  const towerMats = [matDecoA, matDecoB, matGlass, matMasonry];

  // --- 1. Iced-over Harbor Ring & Animated Shimmering Water Shader ---
  const harborUniforms = {
    uTime: { value: 0 },
    uDusk: { value: 0 },
    uRipple: { value: 0 },
  };
  const harborGeo = new THREE.CylinderGeometry(2.74, 2.74, 0.08, 72);
  const harborMat = new THREE.ShaderMaterial({
    uniforms: harborUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uDusk;
      uniform float uRipple;
      varying vec3 vPos;
      void main() {
        float r = length(vPos.xz);
        float wave = sin(vPos.x * 14.0 + uTime * 1.1) * cos(vPos.z * 14.0 - uTime * 0.9) * 0.5 + 0.5;
        vec3 deepNight = vec3(0.035, 0.068, 0.145);
        vec3 deepDusk = vec3(0.11, 0.11, 0.22);
        vec3 base = mix(deepNight, deepDusk, uDusk);

        // Warm amber skyline reflections shimmering on dark winter harbor
        float shimmer = pow(wave, 3.0) * smoothstep(2.75, 1.85, r);
        base += vec3(0.88, 0.62, 0.28) * shimmer * 0.36;

        // Subtle icy frost rim near edge of glass
        float iceRim = smoothstep(2.42, 2.74, r);
        base = mix(base, vec3(0.68, 0.78, 0.90), iceRim * 0.42);

        // Golden wake ripple when Harbor secret is triggered
        if (uRipple > 0.01) {
          float ring = sin(r * 18.0 - uTime * 7.5) * 0.5 + 0.5;
          base += vec3(0.95, 0.78, 0.45) * pow(ring, 4.0) * uRipple * 0.55;
        }

        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });
  const harbor = new THREE.Mesh(harborGeo, harborMat);
  harbor.position.y = 0.02;
  root.add(harbor);

  // --- 2. Sculpted Snow-Covered Manhattan Island ---
  const islandShape = new THREE.Shape();
  // Elongated organic Manhattan peninsula silhouette fitting inside r=2.35
  const pts = [
    [-1.45, -1.75],
    [0.0, -2.18],
    [1.35, -1.72],
    [1.92, -0.75],
    [2.05, 0.45],
    [1.65, 1.55],
    [0.55, 2.08],
    [-0.78, 2.02],
    [-1.78, 1.38],
    [-2.02, 0.22],
    [-1.88, -0.92],
  ];
  islandShape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const mx = (prev[0] + curr[0]) * 0.5;
    const my = (prev[1] + curr[1]) * 0.5;
    islandShape.quadraticCurveTo(prev[0], prev[1], mx, my);
  }
  islandShape.closePath();

  const islandGeo = new THREE.ExtrudeGeometry(islandShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.07,
  });
  islandGeo.rotateX(Math.PI / 2);
  const island = new THREE.Mesh(islandGeo, snowMat);
  island.position.y = 0.22;
  island.receiveShadow = true;
  root.add(island);

  // Subtle snowy avenue streets (dark slate with frost borders)
  const streetMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d2434'),
    roughness: 0.55,
    metalness: 0.2,
  });
  const ave1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 3.25), streetMat);
  ave1.position.set(-0.22, 0.295, 0.0);
  root.add(ave1);
  const ave2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 2.95), streetMat);
  ave2.position.set(0.62, 0.295, -0.08);
  root.add(ave2);
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.02, 0.12), streetMat);
  cross1.position.set(0.05, 0.295, 0.35);
  root.add(cross1);

  // Helper to attach an accumulating snow cap to any flat roof
  function addSnowCap(parent, w, d, y, baseThickness = 0.035, x = 0, z = 0) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.015, baseThickness, d + 0.015), snowMat);
    cap.position.set(x, y + baseThickness * 0.5, z);
    cap.userData.baseY = y;
    cap.userData.baseThickness = baseThickness;
    parent.add(cap);
    snowCaps.push(cap);
    return cap;
  }

  // --- 3. HERO LANDMARK: EMPIRE STATE BUILDING ---
  const empireGroup = new THREE.Group();
  empireGroup.position.set(-0.08, 0.28, -0.15);
  empireGroup.name = 'EmpireStateBuilding';

  const esbTiers = [
    { w: 0.56, h: 0.42, d: 0.48, y: 0.21 },
    { w: 0.44, h: 0.95, d: 0.38, y: 0.89 },
    { w: 0.34, h: 0.62, d: 0.30, y: 1.67 },
    { w: 0.24, h: 0.36, d: 0.22, y: 2.16 },
    { w: 0.16, h: 0.22, d: 0.16, y: 2.45 },
  ];
  for (const tier of esbTiers) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.d), matDecoA);
    m.position.y = tier.y;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.secretKey = 'empire';
    empireGroup.add(m);
    interactables.push(m);
    addSnowCap(empireGroup, tier.w, tier.d, tier.y + tier.h / 2, 0.026);
  }

  // Empire State illuminated Art Deco crown mast & spire
  const esbCrownMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(EMPIRE_THEMES[0].color),
    emissive: new THREE.Color(EMPIRE_THEMES[0].emissive),
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.6,
  });
  const esbCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 0.32, 16), esbCrownMat);
  esbCrown.position.y = 2.71;
  esbCrown.userData.secretKey = 'empire';
  empireGroup.add(esbCrown);
  interactables.push(esbCrown);

  const esbSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.032, 0.58, 12), silverMetalMat);
  esbSpire.position.y = 3.15;
  esbSpire.userData.secretKey = 'empire';
  empireGroup.add(esbSpire);
  interactables.push(esbSpire);

  const esbBeacon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(EMPIRE_THEMES[0].color),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  esbBeacon.position.y = 2.88;
  esbBeacon.scale.set(0.85, 0.85, 1);
  empireGroup.add(esbBeacon);

  const esbLight = new THREE.PointLight(EMPIRE_THEMES[0].color, 1.4, 3.2, 1.8);
  esbLight.position.y = 2.85;
  empireGroup.add(esbLight);
  root.add(empireGroup);

  // --- 4. HERO LANDMARK: CHRYSLER BUILDING ---
  const chryslerGroup = new THREE.Group();
  chryslerGroup.position.set(0.88, 0.28, -0.32);

  const chBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.38), matDecoB);
  chBase.position.y = 0.26;
  chryslerGroup.add(chBase);
  addSnowCap(chryslerGroup, 0.38, 0.38, 0.52, 0.024);

  const chShaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.32, 0.28), matDecoB);
  chShaft.position.y = 1.18;
  chryslerGroup.add(chShaft);

  // Terraced Art Deco sunburst dome (5 graduated silvery-champagne tiers)
  const crownRadii = [
    { rTop: 0.145, rBot: 0.165, h: 0.14, y: 1.91 },
    { rTop: 0.12, rBot: 0.142, h: 0.14, y: 2.04 },
    { rTop: 0.092, rBot: 0.116, h: 0.14, y: 2.17 },
    { rTop: 0.06, rBot: 0.088, h: 0.13, y: 2.30 },
    { rTop: 0.025, rBot: 0.056, h: 0.12, y: 2.42 },
  ];
  const chCrownMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e2e8f2'),
    metalness: 0.88,
    roughness: 0.18,
    emissive: new THREE.Color('#ffcf86'),
    emissiveIntensity: 0.45,
  });
  for (const cr of crownRadii) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(cr.rTop, cr.rBot, cr.h, 8), chCrownMat);
    seg.rotation.y = Math.PI / 8;
    seg.position.y = cr.y;
    chryslerGroup.add(seg);
  }
  const chNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.46, 8), silverMetalMat);
  chNeedle.position.y = 2.71;
  chryslerGroup.add(chNeedle);
  root.add(chryslerGroup);

  // --- 5. HERO LANDMARK: ONE WORLD TRADE CENTER ---
  const wtcGroup = new THREE.Group();
  wtcGroup.position.set(-0.92, 0.28, -1.08);
  const wtcBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.36), matGlass);
  wtcBase.position.y = 0.13;
  wtcGroup.add(wtcBase);

  // Chamfered tapered octagonal prism
  const wtcShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.23, 1.92, 8), matGlass);
  wtcShaft.rotation.y = Math.PI / 8;
  wtcShaft.position.y = 1.22;
  wtcGroup.add(wtcShaft);

  const wtcRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 10, 24), goldAccentMat);
  wtcRing.rotation.x = Math.PI / 2;
  wtcRing.position.y = 2.22;
  wtcGroup.add(wtcRing);

  const wtcSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.022, 0.56, 10), silverMetalMat);
  wtcSpire.position.y = 2.48;
  wtcGroup.add(wtcSpire);

  const wtcBeacon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowTexture('rgba(205,230,255,1)', 'rgba(130,185,255,0)'),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  wtcBeacon.position.y = 2.76;
  wtcBeacon.scale.set(0.36, 0.36, 1);
  wtcGroup.add(wtcBeacon);
  root.add(wtcGroup);

  // --- 6. HERO LANDMARK: ROCKEFELLER CENTER, ICE RINK & HOLIDAY TREE ---
  const rockGroup = new THREE.Group();
  rockGroup.position.set(0.46, 0.28, 1.06);

  // 30 Rock stepped Art Deco slab behind the rink
  const rock30 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.38, 0.42), matDecoA);
  rock30.position.set(-0.34, 0.69, -0.38);
  rockGroup.add(rock30);
  addSnowCap(rockGroup, 0.24, 0.42, 1.38, 0.022, -0.34, -0.38);

  // Sunken glossy ice skating rink
  const rinkRim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.56), goldAccentMat);
  rinkRim.position.set(0.14, 0.02, 0.06);
  rockGroup.add(rinkRim);

  const rinkIce = new THREE.Mesh(
    new THREE.BoxGeometry(0.70, 0.055, 0.50),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#c4def7'),
      roughness: 0.08,
      metalness: 0.35,
      emissive: new THREE.Color('#3b5a8a'),
      emissiveIntensity: 0.48,
    })
  );
  rinkIce.position.set(0.14, 0.025, 0.06);
  rinkIce.userData.secretKey = 'tree';
  rockGroup.add(rinkIce);
  interactables.push(rinkIce);

  // Animated miniature skaters gliding on the ice rink
  const skaters = [];
  const skaterColors = ['#e05a6d', '#e5c88c', '#8ab8f0', '#f4f4f6', '#72c9a0', '#d88cb8'];
  for (let i = 0; i < 6; i++) {
    const skater = new THREE.Group();
    const coat = new THREE.Mesh(
      new THREE.ConeGeometry(0.024, 0.075, 8),
      new THREE.MeshStandardMaterial({ color: skaterColors[i], roughness: 0.5 })
    );
    coat.position.y = 0.04;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 8, 8),
      new THREE.MeshStandardMaterial({ color: '#f3dcc4', roughness: 0.6 })
    );
    head.position.y = 0.088;
    skater.add(coat, head);
    skater.userData = {
      phase: (i / 6) * Math.PI * 2,
      rx: 0.16 + (i % 3) * 0.045,
      rz: 0.11 + (i % 2) * 0.04,
      speed: 0.55 + (i % 3) * 0.16,
    };
    rockGroup.add(skater);
    skaters.push(skater);
  }

  // Multi-tiered Rockefeller Holiday Tree with glowing star & twinkling fairy lights
  const treeGroup = new THREE.Group();
  treeGroup.position.set(-0.24, 0.04, 0.04);
  treeGroup.scale.setScalar(1.28);

  const treePineMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#143528'),
    roughness: 0.78,
    metalness: 0.05,
  });
  const treeTiers = [
    { r: 0.17, h: 0.24, y: 0.14 },
    { r: 0.135, h: 0.22, y: 0.30 },
    { r: 0.10, h: 0.20, y: 0.45 },
    { r: 0.065, h: 0.18, y: 0.58 },
  ];
  for (const t of treeTiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 12), treePineMat);
    cone.position.y = t.y;
    cone.userData.secretKey = 'tree';
    treeGroup.add(cone);
    interactables.push(cone);
  }

  // Twinkling fairy light points spiraled around the tree
  const fairyCount = 54;
  const fairyPositions = new Float32Array(fairyCount * 3);
  const fairyColors = new Float32Array(fairyCount * 3);
  const fairyPalette = [
    new THREE.Color('#ffe094'),
    new THREE.Color('#ffae52'),
    new THREE.Color('#fff5dc'),
    new THREE.Color('#e86b7a'),
  ];
  for (let i = 0; i < fairyCount; i++) {
    const u = i / fairyCount;
    const angle = u * Math.PI * 10;
    const radius = (1 - u) * 0.16 + 0.025;
    fairyPositions[i * 3] = Math.cos(angle) * radius;
    fairyPositions[i * 3 + 1] = 0.08 + u * 0.56;
    fairyPositions[i * 3 + 2] = Math.sin(angle) * radius;
    const c = fairyPalette[i % fairyPalette.length];
    fairyColors[i * 3] = c.r;
    fairyColors[i * 3 + 1] = c.g;
    fairyColors[i * 3 + 2] = c.b;
  }
  const fairyGeo = new THREE.BufferGeometry();
  fairyGeo.setAttribute('position', new THREE.BufferAttribute(fairyPositions, 3));
  fairyGeo.setAttribute('color', new THREE.BufferAttribute(fairyColors, 3));
  const fairyMat = new THREE.PointsMaterial({
    size: 0.075,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fairyLights = new THREE.Points(fairyGeo, fairyMat);
  treeGroup.add(fairyLights);

  // Radiant champagne-gold tree topper star
  const treeStar = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color('#ffe5a3'),
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  treeStar.position.y = 0.71;
  treeStar.scale.set(0.32, 0.32, 1);
  treeStar.userData.secretKey = 'tree';
  treeGroup.add(treeStar);
  interactables.push(treeStar);

  const treeLight = new THREE.PointLight('#ffca72', 1.6, 2.5, 1.8);
  treeLight.position.set(0, 0.42, 0.12);
  treeGroup.add(treeLight);

  rockGroup.add(treeGroup);
  root.add(rockGroup);

  // --- 7. CENTRAL PARK WINTER CORNER (North-West quadrant) ---
  const parkGroup = new THREE.Group();
  parkGroup.position.set(-0.98, 0.28, 0.96);

  // Soft snow hillock
  const hill = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    snowMat
  );
  hill.scale.set(1.2, 0.24, 1.0);
  hill.position.set(-0.1, -0.02, 0.08);
  parkGroup.add(hill);

  // Frozen Central Park pond
  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 24),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8cb4de'),
      roughness: 0.12,
      metalness: 0.45,
      emissive: new THREE.Color('#20385e'),
      emissiveIntensity: 0.35,
    })
  );
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(0.18, 0.02, -0.06);
  parkGroup.add(pond);

  // Miniature Bow Bridge arch across the pond
  const bridgeArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.022, 8, 18, Math.PI),
    darkStoneMat
  );
  bridgeArch.position.set(0.18, 0.01, -0.06);
  bridgeArch.rotation.y = 0.5;
  parkGroup.add(bridgeArch);

  // Frosted winter pines
  const pinePositions = [
    [-0.45, 0.28, 1.05], [-0.28, 0.42, 0.9], [-0.52, -0.08, 0.85],
    [-0.12, 0.52, 0.78], [0.15, 0.44, 0.92], [0.42, 0.28, 0.82],
    [-0.36, -0.34, 0.95], [0.02, -0.42, 0.75], [-0.62, 0.12, 0.72],
    [0.52, -0.18, 0.8], [-0.18, 0.16, 0.88], [0.32, 0.52, 0.7],
  ];
  for (const [px, pz, sc] of pinePositions) {
    const pine = new THREE.Group();
    pine.position.set(px, 0.02, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.09, 6), darkStoneMat);
    trunk.position.y = 0.045;
    pine.add(trunk);

    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.085 * sc, 0.18 * sc, 8), treePineMat);
    c1.position.y = 0.14 * sc;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.062 * sc, 0.15 * sc, 8), snowMat);
    c2.position.y = 0.22 * sc;
    pine.add(c1, c2);
    parkGroup.add(pine);
  }

  // Warm Victorian Park Lampposts
  const lampPositions = [
    [-0.08, -0.12],
    [0.36, 0.12],
    [-0.32, 0.18],
  ];
  for (const [lx, lz] of lampPositions) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.22, 6), darkStoneMat);
    post.position.set(lx, 0.11, lz);
    parkGroup.add(post);

    const lampGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: new THREE.Color('#ffd38a'),
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    lampGlow.position.set(lx, 0.23, lz);
    lampGlow.scale.set(0.22, 0.22, 1);
    parkGroup.add(lampGlow);
  }
  root.add(parkGroup);

  // --- 8. BROOKLYN BRIDGE MINIATURE SPAN (South-East harbor edge) ---
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(1.22, 0.12, -1.62);
  bridgeGroup.rotation.y = -0.68;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.032, 0.14), darkStoneMat);
  deck.position.y = 0.24;
  deck.userData.secretKey = 'ferry';
  bridgeGroup.add(deck);
  interactables.push(deck);

  for (const tx of [-0.36, 0.36]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.18), darkStoneMat);
    tower.position.set(tx, 0.28, 0);
    tower.userData.secretKey = 'ferry';
    bridgeGroup.add(tower);
    interactables.push(tower);
    addSnowCap(bridgeGroup, 0.11, 0.18, 0.56, 0.018, tx, 0);
  }

  // Parabolic suspension cables & warm string lights
  const cablePts = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const x = THREE.MathUtils.lerp(-0.68, 0.68, u);
    const d1 = Math.abs(x + 0.36);
    const d2 = Math.abs(x - 0.36);
    const y = Math.abs(x) < 0.36
      ? 0.34 + 0.22 * Math.pow(x / 0.36, 2)
      : 0.56 - Math.min(d1, d2) * 0.92;
    cablePts.push(new THREE.Vector3(x, Math.max(0.26, y), 0.065));
  }
  const cableGeo = new THREE.BufferGeometry().setFromPoints(cablePts);
  const cableMat = new THREE.LineBasicMaterial({ color: '#e6ca8e', transparent: true, opacity: 0.85 });
  bridgeGroup.add(new THREE.Line(cableGeo, cableMat));
  const cableBack = new THREE.Line(cableGeo.clone(), cableMat);
  cableBack.position.z = -0.13;
  bridgeGroup.add(cableBack);
  root.add(bridgeGroup);

  // --- 9. MINIATURE HARBOR FERRY (glides gently along outer river channel) ---
  const ferryGroup = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.055, 0.10),
    new THREE.MeshStandardMaterial({ color: '#c45a3a', roughness: 0.45, metalness: 0.2 })
  );
  hull.position.y = 0.04;
  hull.userData.secretKey = 'ferry';
  ferryGroup.add(hull);
  interactables.push(hull);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.05, 0.075),
    new THREE.MeshStandardMaterial({
      color: '#f5e7c8',
      emissive: '#ffbd59',
      emissiveIntensity: 1.2,
      roughness: 0.3,
    })
  );
  cabin.position.y = 0.088;
  cabin.userData.secretKey = 'ferry';
  ferryGroup.add(cabin);
  interactables.push(cabin);

  const ferryGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ffcf80',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ferryGlow.position.y = 0.11;
  ferryGlow.scale.set(0.32, 0.32, 1);
  ferryGroup.add(ferryGlow);
  root.add(ferryGroup);

  // --- 10. SUPPORTING MIDTOWN & DOWNTOWN SKYLINE (38 varied towers) ---
  // Carefully positioned to frame hero landmarks without blocking them or clipping the glass
  const skylineSpecs = [
    // Midtown core around Empire State & Chrysler (keeps front Rockefeller Plaza & Central Park open!)
    [-0.65, -0.25, 0.30, 1.38, 0.28, 0],
    [-0.58, 0.18, 0.28, 1.15, 0.26, 2],
    [0.36, -0.58, 0.32, 1.48, 0.30, 2],
    [0.42, -0.02, 0.26, 1.24, 0.28, 1],
    [0.98, 0.22, 0.28, 1.32, 0.26, 0],
    [1.32, -0.18, 0.26, 1.05, 0.26, 3],
    [1.24, 0.64, 0.26, 0.92, 0.26, 1],
    [-0.18, 0.44, 0.24, 0.88, 0.24, 3],
    [0.82, 0.52, 0.22, 0.78, 0.22, 2],
    // West side & Hudson Yards silhouettes
    [-1.18, -0.06, 0.30, 1.38, 0.28, 2],
    [-1.46, 0.34, 0.26, 1.02, 0.24, 2],
    [-1.38, -0.52, 0.28, 1.15, 0.26, 1],
    [-0.86, -0.64, 0.26, 0.96, 0.26, 3],
    [-1.12, 0.42, 0.24, 0.84, 0.24, 0],
    // Downtown / Financial District cluster around One WTC
    [-0.42, -1.24, 0.28, 1.32, 0.26, 1],
    [-0.12, -1.58, 0.26, 1.06, 0.26, 0],
    [-0.58, -1.62, 0.24, 0.92, 0.24, 2],
    [0.28, -1.36, 0.28, 1.18, 0.26, 2],
    [0.64, -1.16, 0.26, 1.08, 0.26, 3],
    [0.98, -0.82, 0.26, 0.94, 0.24, 1],
    [-1.32, -1.04, 0.24, 0.82, 0.24, 3],
    [-0.08, -0.92, 0.28, 1.16, 0.26, 0],
    // Lower pre-war / brownstone framing on flanks & back
    [1.48, 0.26, 0.22, 0.64, 0.22, 3],
    [1.42, -0.66, 0.22, 0.68, 0.22, 3],
    [-0.46, 0.56, 0.22, 0.68, 0.20, 3],
    [-1.58, -0.18, 0.22, 0.62, 0.22, 3],
    [0.54, -1.64, 0.22, 0.74, 0.22, 1],
    [-0.86, -1.46, 0.22, 0.78, 0.22, 0],
    [1.22, 1.08, 0.20, 0.56, 0.20, 3],
    [-0.36, -0.62, 0.22, 0.82, 0.22, 1],
  ];

  for (let i = 0; i < skylineSpecs.length; i++) {
    const [bx, bz, bw, bh, bd, matIdx] = skylineSpecs[i];
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, 0.28, bz);

    const mat = towerMats[matIdx % towerMats.length];
    const mainMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    mainMesh.position.y = bh / 2;
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;
    bGroup.add(mainMesh);
    addSnowCap(bGroup, bw, bd, bh, 0.025);

    // Architectural setback crown on taller buildings
    if (bh > 1.05) {
      const topH = bh * 0.22;
      const topW = bw * 0.68;
      const topD = bd * 0.68;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(topW, topH, topD), mat);
      crown.position.y = bh + topH / 2;
      bGroup.add(crown);
      addSnowCap(bGroup, topW, topD, bh + topH, 0.022);
    } else if (rand() > 0.55) {
      // Classic NYC rooftop wooden water tower!
      const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.07, 8), darkStoneMat);
      wt.position.set(bw * 0.2, bh + 0.055, bd * 0.15);
      const wtRoof = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.03, 8), snowMat);
      wtRoof.position.set(bw * 0.2, bh + 0.10, bd * 0.15);
      bGroup.add(wt, wtRoof);
    }

    root.add(bGroup);
  }

  // --- 11. ANIMATED MINIATURE TRAFFIC LIGHT STREAMS (Fifth Ave & Broadway) ---
  const carCount = 24;
  const carPositions = new Float32Array(carCount * 3);
  const carColors = new Float32Array(carCount * 3);
  const carMeta = [];
  for (let i = 0; i < carCount; i++) {
    const lane = i % 3; // 0: ave1 north, 1: ave1 south, 2: ave2 north
    const isTail = lane === 1;
    const col = isTail ? new THREE.Color('#ff5544') : new THREE.Color('#ffe2a8');
    carColors[i * 3] = col.r;
    carColors[i * 3 + 1] = col.g;
    carColors[i * 3 + 2] = col.b;
    carMeta.push({
      lane,
      u: rand(),
      speed: (0.06 + rand() * 0.05) * (isTail ? -1 : 1),
    });
  }
  const carGeo = new THREE.BufferGeometry();
  carGeo.setAttribute('position', new THREE.BufferAttribute(carPositions, 3));
  carGeo.setAttribute('color', new THREE.BufferAttribute(carColors, 3));
  const carMat = new THREE.PointsMaterial({
    size: 0.06,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trafficPoints = new THREE.Points(carGeo, carMat);
  root.add(trafficPoints);

  // Interactive secret state
  let empireThemeIndex = 0;
  let treeSparkleBoost = 0;
  let harborRipple = 0;

  function cycleEmpireTheme() {
    empireThemeIndex = (empireThemeIndex + 1) % EMPIRE_THEMES.length;
    const theme = EMPIRE_THEMES[empireThemeIndex];
    esbCrownMat.color.set(theme.color);
    esbCrownMat.emissive.set(theme.emissive);
    esbBeacon.material.color.set(theme.color);
    esbLight.color.set(theme.color);
    return theme.name;
  }

  function triggerTreeShimmer() {
    treeSparkleBoost = 1.0;
  }

  function triggerHarborCrossing() {
    harborRipple = 1.0;
  }

  function update(dt, elapsed, duskMix, snowAccumulation, reducedMotion) {
    const motionScale = reducedMotion ? 0.15 : 1.0;

    harborUniforms.uTime.value = elapsed;
    harborUniforms.uDusk.value = duskMix;
    if (harborRipple > 0) {
      harborRipple = Math.max(0, harborRipple - dt * 0.28);
    }
    harborUniforms.uRipple.value = harborRipple;

    // Gentle window warmth modulation (slightly richer amber at midnight, softer at dusk)
    const targetEmissive = THREE.MathUtils.lerp(1.12, 0.88, duskMix);
    for (const mat of emissiveMaterials) {
      mat.emissiveIntensity = targetEmissive;
    }

    // Gently accumulating snow caps on rooftops
    const capScale = 0.55 + snowAccumulation * 1.15;
    for (const cap of snowCaps) {
      cap.scale.y = capScale;
      cap.position.y = cap.userData.baseY + (cap.userData.baseThickness * capScale) * 0.5;
    }

    // Empire State gentle crown pulse
    const pulse = 1.0 + Math.sin(elapsed * 1.6) * 0.12 * motionScale;
    esbBeacon.scale.setScalar(0.84 * pulse);
    esbLight.intensity = 1.35 * pulse;

    // Rockefeller skaters gliding in smooth figure-eights
    if (treeSparkleBoost > 0) {
      treeSparkleBoost = Math.max(0, treeSparkleBoost - dt * 0.32);
    }
    const skaterBoost = 1.0 + treeSparkleBoost * 1.8;
    for (const skater of skaters) {
      const d = skater.userData;
      d.phase += dt * d.speed * motionScale * skaterBoost;
      skater.position.set(
        0.12 + Math.cos(d.phase) * d.rx,
        0.055,
        0.02 + Math.sin(d.phase * 2) * d.rz * 0.65
      );
      skater.rotation.y = -d.phase;
    }

    // Holiday tree star & fairy twinkle
    const starScale = 0.30 + Math.sin(elapsed * 2.8) * 0.04 * motionScale + treeSparkleBoost * 0.18;
    treeStar.scale.set(starScale, starScale, 1);
    treeLight.intensity = 1.55 + treeSparkleBoost * 1.9;
    fairyMat.size = 0.072 + treeSparkleBoost * 0.045;

    // Gliding Harbor Ferry along outer river ring (r = 2.38)
    const ferryAngle = -1.9 + Math.sin(elapsed * 0.14 * motionScale) * 0.62;
    const ferryR = 2.38;
    ferryGroup.position.set(Math.cos(ferryAngle) * ferryR, 0.06, Math.sin(ferryAngle) * ferryR);
    ferryGroup.rotation.y = -ferryAngle;

    // Miniature traffic streams on Fifth Ave & Broadway
    const cPos = carGeo.attributes.position;
    for (let i = 0; i < carCount; i++) {
      const m = carMeta[i];
      m.u = (m.u + dt * m.speed * motionScale + 1) % 1;
      const x = m.lane === 2 ? 0.62 : (m.lane === 0 ? -0.19 : -0.25);
      const z = THREE.MathUtils.lerp(-1.45, 1.45, m.u);
      cPos.setXYZ(i, x, 0.33, z);
    }
    cPos.needsUpdate = true;
  }

  return {
    root,
    interactables,
    cycleEmpireTheme,
    triggerTreeShimmer,
    triggerHarborCrossing,
    update,
  };
}
