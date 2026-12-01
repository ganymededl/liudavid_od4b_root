import * as THREE from "../vendor/three.module.min.js";

/**
 * Generates a rich cathedral/studio PMREM environment texture so brass, gold,
 * crystal, and glass surfaces have realistic warm candlelight & cool midnight reflections.
 */
export function createCathedralEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x060d20);

  // Overhead sapphire stained-glass glow
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(28, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x0b1a3a, side: THREE.BackSide })
  );
  envScene.add(skyDome);

  // Warm golden candlelight bounce strips
  const stripGeo = new THREE.PlaneGeometry(10, 4);
  const warmMat = new THREE.MeshBasicMaterial({ color: 0xffd185, side: THREE.DoubleSide });
  const warm2Mat = new THREE.MeshBasicMaterial({ color: 0xff9b4a, side: THREE.DoubleSide });
  const coolMat = new THREE.MeshBasicMaterial({ color: 0x6ec3ff, side: THREE.DoubleSide });
  const jewelMat = new THREE.MeshBasicMaterial({ color: 0x9966ff, side: THREE.DoubleSide });

  const lights = [
    { pos: [12, 8, 10], rot: [0, -0.7, 0], mat: warmMat },
    { pos: [-12, 6, 9], rot: [0, 0.7, 0], mat: coolMat },
    { pos: [0, 14, -8], rot: [0.6, 0, 0], mat: warm2Mat },
    { pos: [0, -10, 10], rot: [-0.8, 0, 0], mat: warmMat },
    { pos: [-8, 12, -10], rot: [0.4, 0.5, 0], mat: jewelMat },
    { pos: [9, 10, -11], rot: [0.3, -0.6, 0], mat: coolMat }
  ];
  lights.forEach(({ pos, rot, mat }) => {
    const m = new THREE.Mesh(stripGeo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    envScene.add(m);
  });

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  stripGeo.dispose();
  skyDome.geometry.dispose();
  skyDome.material.dispose();
  warmMat.dispose();
  warm2Mat.dispose();
  coolMat.dispose();
  jewelMat.dispose();
  return envRT.texture;
}

/**
 * Brushed antique brass texture with subtle engraved concentric grain.
 */
export function createBrassTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#d8af62");
  grad.addColorStop(0.35, "#b38338");
  grad.addColorStop(0.65, "#e6c37a");
  grad.addColorStop(1, "#8f6324");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine brushed streaks
  for (let i = 0; i < 900; i++) {
    const y = Math.random() * 512;
    const alpha = 0.03 + Math.random() * 0.07;
    ctx.strokeStyle = Math.random() > 0.5 ? `rgba(255,240,200,${alpha})` : `rgba(40,22,5,${alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + (Math.random() - 0.5) * 4);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Procedural jewel-toned Gothic stained-glass rose window texture.
 */
export function createRoseWindowTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.48;

  ctx.fillStyle = "#030712";
  ctx.fillRect(0, 0, size, size);

  // Outer radial glow
  const bg = ctx.createRadialGradient(cx, cy, maxR * 0.05, cx, cy, maxR);
  bg.addColorStop(0, "#fff2c6");
  bg.addColorStop(0.22, "#4698ff");
  bg.addColorStop(0.5, "#1f3e8c");
  bg.addColorStop(0.75, "#4c1d5e");
  bg.addColorStop(1, "#091533");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fill();

  const jewelColors = ["#2d74e8", "#8f2c75", "#1c9c8e", "#d98f2b", "#4552c7", "#b52b4f"];
  const petals = 24;

  // Stained-glass concentric rings of lancet petals
  const rings = [
    { r0: maxR * 0.16, r1: maxR * 0.42, count: 12 },
    { r0: maxR * 0.44, r1: maxR * 0.72, count: 24 },
    { r0: maxR * 0.74, r1: maxR * 0.96, count: 24 }
  ];

  rings.forEach((ring, ri) => {
    for (let i = 0; i < ring.count; i++) {
      const a0 = (i / ring.count) * Math.PI * 2;
      const a1 = ((i + 1) / ring.count) * Math.PI * 2;
      const amid = (a0 + a1) * 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, ring.r1, a0 + 0.02, a1 - 0.02);
      ctx.arc(cx, cy, ring.r0, a1 - 0.02, a0 + 0.02, true);
      ctx.closePath();

      const col = jewelColors[(i + ri * 2) % jewelColors.length];
      const g = ctx.createRadialGradient(
        cx + Math.cos(amid) * ring.r0,
        cy + Math.sin(amid) * ring.r0,
        4,
        cx + Math.cos(amid) * ring.r1,
        cy + Math.sin(amid) * ring.r1,
        ring.r1 - ring.r0
      );
      g.addColorStop(0, "#fff2c2");
      g.addColorStop(0.35, col);
      g.addColorStop(1, "#0a1738");
      ctx.fillStyle = g;
      ctx.fill();

      ctx.strokeStyle = "#080c18";
      ctx.lineWidth = 6;
      ctx.stroke();

      // Jewel rosette dot
      const dotR = (ring.r0 + ring.r1) * 0.54;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(amid) * dotR, cy + Math.sin(amid) * dotR, (ring.r1 - ring.r0) * 0.17, 0, Math.PI * 2);
      ctx.fillStyle = ri === 1 ? "#ffd77a" : "#7ee0ff";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  });

  // Heavy gothic stone mullions
  ctx.strokeStyle = "#060b16";
  ctx.lineWidth = 10;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * maxR * 0.14, cy + Math.sin(a) * maxR * 0.14);
    ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
    ctx.stroke();
  }

  [0.16, 0.43, 0.73, 0.97].forEach((f) => {
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * f, 0, Math.PI * 2);
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#060b16";
    ctx.stroke();
  });

  // Central starburst glass
  const core = ctx.createRadialGradient(cx, cy, 2, cx, cy, maxR * 0.16);
  core.addColorStop(0, "#ffffff");
  core.addColorStop(0.5, "#ffd97d");
  core.addColorStop(1, "#4178d6");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.15, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an intricate brass filigree door plate texture with crisp day numeral,
 * architectural arch border, and subtle star engravings.
 */
export function createDoorFaceTexture(day, isFinale = false, isDiscovered = false) {
  const w = 256;
  const h = 340;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Background antique brass / midnight enamel panel
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (isFinale) {
    bg.addColorStop(0, "#5c3b10");
    bg.addColorStop(0.45, "#a67628");
    bg.addColorStop(1, "#3d2408");
  } else if (isDiscovered) {
    bg.addColorStop(0, "#1c3259");
    bg.addColorStop(0.5, "#2b4675");
    bg.addColorStop(1, "#12213d");
  } else {
    bg.addColorStop(0, "#18233a");
    bg.addColorStop(0.5, "#111b2e");
    bg.addColorStop(1, "#0b1222");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Outer brass double border
  ctx.strokeStyle = isFinale ? "#ffe596" : "#d9b066";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(245, 216, 150, 0.7)";
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Gothic pointed arch filigree inside the door
  ctx.beginPath();
  ctx.moveTo(32, h - 32);
  ctx.lineTo(32, 118);
  ctx.quadraticCurveTo(32, 42, w / 2, 30);
  ctx.quadraticCurveTo(w - 32, 42, w - 32, 118);
  ctx.lineTo(w - 32, h - 32);
  ctx.closePath();
  ctx.strokeStyle = isFinale ? "#fff1ba" : "#cfa255";
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Subtle radial sunburst lines behind numeral
  ctx.save();
  ctx.translate(w / 2, h * 0.52);
  const rays = isFinale ? 24 : 12;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    ctx.strokeStyle = isFinale ? "rgba(255, 232, 155, 0.35)" : "rgba(217, 176, 102, 0.2)";
    ctx.lineWidth = isFinale ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
    ctx.lineTo(Math.cos(a) * 80, Math.sin(a) * 80);
    ctx.stroke();
  }
  ctx.restore();

  // Central medallion circle
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.52, 54, 0, Math.PI * 2);
  const med = ctx.createRadialGradient(w / 2 - 10, h * 0.52 - 12, 4, w / 2, h * 0.52, 54);
  med.addColorStop(0, isFinale ? "#fff2c2" : "#30446b");
  med.addColorStop(1, isFinale ? "#a87320" : "#0e172a");
  ctx.fillStyle = med;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "#f2d28b";
  ctx.stroke();

  // Day Numeral
  ctx.fillStyle = isFinale ? "#1e1204" : "#fff4d6";
  ctx.font = `700 ${day >= 10 ? 54 : 60}px Georgia, "Palatino Linotype", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(day), w / 2, h * 0.53);

  // Corner star rivets
  const corners = [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]];
  ctx.fillStyle = "#f5d896";
  corners.forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Top miniature star/crown motif
  ctx.fillStyle = isFinale ? "#fff6cf" : "#e8c47a";
  ctx.beginPath();
  ctx.arc(w / 2, 58, isFinale ? 8 : 5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Soft glowing radial particle sprite (snowflakes, stardust, bokeh, embers).
 */
export function createGlowSpriteTexture(innerColor = "#ffffff", outerColor = "rgba(180,220,255,0)") {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.32, "rgba(255,255,255,0.65)");
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural 3D toothed brass clockwork gear geometry.
 */
export function createGearGeometry(outerRadius = 2.0, innerRadius = 1.45, teeth = 24, depth = 0.16) {
  const shape = new THREE.Shape();
  const toothDepth = outerRadius * 0.095;
  const baseR = outerRadius - toothDepth;
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const pts = [
      [Math.cos(a0) * baseR, Math.sin(a0) * baseR],
      [Math.cos(a1) * baseR, Math.sin(a1) * baseR],
      [Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius],
      [Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius],
      [Math.cos(a4) * baseR, Math.sin(a4) * baseR]
    ];
    if (i === 0) shape.moveTo(pts[0][0], pts[0][1]);
    else shape.lineTo(pts[0][0], pts[0][1]);
    for (let j = 1; j < pts.length; j++) {
      shape.lineTo(pts[j][0], pts[j][1]);
    }
  }
  shape.closePath();

  if (innerRadius > 0.05) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 16
  });
  geo.center();
  return geo;
}

/**
 * Volumetric light-shaft shader material (soft Fresnel edges + subtle dust shimmer).
 */
export function createLightShaftMaterial(colorHex = 0x8cc9ff, opacity = 0.18) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.6);
        float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float shimmer = 0.85 + 0.15 * sin(vUv.y * 14.0 - uTime * 0.8 + vUv.x * 6.2831);
        float alpha = fresnel * verticalFade * shimmer * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
}

/**
 * Real-time undulating Aurora Borealis curtain shader material.
 */
export function createAuroraMaterial(colorA = 0x2ef7b5, colorB = 0x7b4dff, opacity = 0.72) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 1.0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin(p.x * 0.55 + uTime * 0.7) * 0.65 + cos(p.x * 1.15 - uTime * 0.45) * 0.32;
        p.z += wave * (0.4 + uv.y * 0.8);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uBoost;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float streaks = 0.55 + 0.45 * sin(vUv.x * 26.0 + uTime * 0.9) * cos(vUv.x * 11.0 - uTime * 0.5);
        float vertical = smoothstep(0.0, 0.28, vUv.y) * pow(1.0 - vUv.y, 1.45);
        float edges = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        vec3 col = mix(uColorA, uColorB, smoothstep(0.18, 0.85, vUv.y));
        float alpha = vertical * edges * streaks * uOpacity * uBoost;
        gl_FragColor = vec4(col * (1.0 + 0.4 * uBoost), clamp(alpha, 0.0, 0.95));
      }
    `
  });
}

/**
 * Helper to create a procedural 3D architectural 6-pointed crystal snowflake mesh group.
 */
export function createSnowflake3D(radius = 0.9, material) {
  const group = new THREE.Group();
  const armGeo = new THREE.BoxGeometry(radius * 0.075, radius * 2.0, radius * 0.055);
  const twigGeo = new THREE.BoxGeometry(radius * 0.055, radius * 0.65, radius * 0.05);

  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Mesh(armGeo, material);
    arm.rotation.z = (i * Math.PI) / 3;
    group.add(arm);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    for (const side of [-1, 1]) {
      const twig = new THREE.Mesh(twigGeo, material);
      const dist = radius * 0.58;
      twig.position.set(Math.cos(a) * dist, Math.sin(a) * dist, 0);
      twig.rotation.z = a + side * (Math.PI / 3);
      group.add(twig);
    }
  }
  const hub = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.22, 0), material);
  group.add(hub);
  return group;
}

/**
 * Creates a reusable particle cloud (snow, stardust, fireflies, bubbles, embers).
 */
export function createParticleField({
  count = 400,
  spreadX = 14,
  spreadY = 10,
  spreadZ = 14,
  size = 0.18,
  color = 0xffffff,
  opacity = 0.85,
  spriteTexture = null
}) {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spreadX;
    positions[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
    speeds[i] = 0.35 + Math.random() * 0.9;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    size,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: spriteTexture || undefined
  });

  const points = new THREE.Points(geo, mat);
  points.userData = { speeds, phases, spreadX, spreadY, spreadZ };
  return points;
}
