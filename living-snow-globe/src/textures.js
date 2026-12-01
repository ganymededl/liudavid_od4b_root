import * as THREE from '../vendor/three.module.min.js';

/**
 * Deterministic PRNG for consistent architectural window layouts.
 */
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

/**
 * Generates paired diffuse & emissive window-grid textures for Manhattan skyscrapers.
 * Styles: 'deco' (warm limestone Art Deco), 'glass' (midnight blue-silver curtain wall),
 * 'masonry' (warm pre-war brick/stone).
 */
export function createFacadeTextures(style = 'deco', seed = 101) {
  const rand = mulberry32(seed);
  const w = 256;
  const h = 512;

  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = w;
  diffCanvas.height = h;
  const dCtx = diffCanvas.getContext('2d');

  const emisCanvas = document.createElement('canvas');
  emisCanvas.width = w;
  emisCanvas.height = h;
  const eCtx = emisCanvas.getContext('2d');

  // Base wall color
  if (style === 'deco') {
    dCtx.fillStyle = '#363b4b';
  } else if (style === 'glass') {
    dCtx.fillStyle = '#1d273b';
  } else {
    dCtx.fillStyle = '#332f37';
  }
  dCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Subtle vertical architectural flutes / mullions
  const cols = style === 'glass' ? 12 : 10;
  const rows = style === 'glass' ? 32 : 28;
  const colW = w / cols;
  const rowH = h / rows;

  for (let c = 0; c < cols; c++) {
    dCtx.fillStyle = style === 'deco'
      ? 'rgba(180, 175, 190, 0.08)'
      : 'rgba(150, 180, 220, 0.07)';
    dCtx.fillRect(c * colW, 0, 2, h);
  }

  // Horizontal cornice / spandrel bands
  for (let r = 0; r < rows; r++) {
    if (r % 6 === 0) {
      dCtx.fillStyle = 'rgba(220, 200, 165, 0.09)';
      dCtx.fillRect(0, r * rowH, w, 2);
    }
  }

  // Window panes with warm amber, ivory, and occasional cool-silver office lights
  const warmPalette = ['#ffca7a', '#ffad52', '#ffe2ab', '#f5b562', '#ffd592'];
  const coolPalette = ['#a9c8ef', '#cfe2ff'];

  for (let r = 1; r < rows - 1; r++) {
    // Occasional mechanical/dark floor
    if (r % 11 === 0) continue;
    const floorBias = rand() * 0.35 + 0.35;

    for (let c = 0; c < cols; c++) {
      const padX = style === 'glass' ? 2.5 : 4.5;
      const padY = style === 'glass' ? 3.0 : 4.0;
      const wx = c * colW + padX;
      const wy = r * rowH + padY;
      const ww = colW - padX * 2;
      const wh = rowH - padY * 2;

      // Dark glass backing
      dCtx.fillStyle = '#0b101d';
      dCtx.fillRect(wx, wy, ww, wh);

      const litRoll = rand();
      if (litRoll < floorBias) {
        const isCool = style === 'glass' && rand() < 0.22;
        const color = isCool
          ? coolPalette[Math.floor(rand() * coolPalette.length)]
          : warmPalette[Math.floor(rand() * warmPalette.length)];
        const alpha = 0.55 + rand() * 0.45;

        dCtx.globalAlpha = alpha * 0.85;
        dCtx.fillStyle = color;
        dCtx.fillRect(wx, wy, ww, wh);
        dCtx.globalAlpha = 1;

        eCtx.globalAlpha = alpha;
        eCtx.fillStyle = color;
        eCtx.fillRect(wx, wy, ww, wh);
        eCtx.globalAlpha = 1;
      }
    }
  }

  // Warm lobby glow at street level
  const lobbyGrad = eCtx.createLinearGradient(0, h - rowH * 2.5, 0, h);
  lobbyGrad.addColorStop(0, 'rgba(255, 190, 100, 0)');
  lobbyGrad.addColorStop(1, 'rgba(255, 196, 112, 0.85)');
  eCtx.fillStyle = lobbyGrad;
  eCtx.fillRect(0, h - rowH * 2.5, w, rowH * 2.5);

  const map = new THREE.CanvasTexture(diffCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emisCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.anisotropy = 4;

  return { map, emissiveMap };
}

/**
 * Brushed champagne-gold / brass texture for pedestal rings and accents.
 */
export function createBrushedBrassTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, '#c7a461');
  grad.addColorStop(0.5, '#e8cb8e');
  grad.addColorStop(1, '#b18c4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  const rand = mulberry32(4242);
  for (let i = 0; i < 650; i++) {
    const y = rand() * c.height;
    const alpha = 0.04 + rand() * 0.08;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,248,228,${alpha})` : `rgba(60,42,14,${alpha})`;
    ctx.fillRect(0, y, c.width, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Engraved brass pedestal nameplate.
 */
export function createPlaqueTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 224;
  const ctx = c.getContext('2d');

  // Rich brushed brass background
  const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, '#b58d47');
  grad.addColorStop(0.35, '#e7cb8f');
  grad.addColorStop(0.65, '#cfa963');
  grad.addColorStop(1, '#9c7636');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle horizontal brush lines
  ctx.fillStyle = 'rgba(255, 248, 226, 0.08)';
  for (let y = 0; y < c.height; y += 3) {
    ctx.fillRect(0, y, c.width, 1);
  }

  // Double engraved hairline frame
  ctx.strokeStyle = 'rgba(42, 28, 10, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, c.width - 48, c.height - 48);

  // Engraved corner rivets
  const rivets = [
    [40, 40],
    [c.width - 40, 40],
    [40, c.height - 40],
    [c.width - 40, c.height - 40],
  ];
  for (const [rx, ry] of rivets) {
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#6f501f';
    ctx.fill();
  }

  // Engraved title text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#241808';
  ctx.font = '600 44px Georgia, "Palatino Linotype", serif';
  ctx.fillText('MANHATTAN \u00B7 WINTER', c.width / 2, 92);

  ctx.fillStyle = 'rgba(36, 24, 8, 0.78)';
  ctx.font = '600 22px "Segoe UI", sans-serif';
  ctx.fillText('THE LIVING SNOW GLOBE \u2014 2026', c.width / 2, 152);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a studio HDR-like reflection environment map via PMREMGenerator.
 * Gives the crystal glass dome realistic studio softbox highlights & warm champagne bounce.
 */
export function createStudioEnvironment(renderer, mode = 'midnight') {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const isDusk = mode === 'dusk';

  envScene.background = new THREE.Color(isDusk ? '#181e3a' : '#060a18');

  // Overhead curved cool-silver gallery softbox
  const topBox = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 6),
    new THREE.MeshBasicMaterial({ color: isDusk ? '#d8d0ec' : '#c6d8ff', side: THREE.DoubleSide })
  );
  topBox.position.set(0, 10, 2);
  topBox.rotation.x = Math.PI / 2;
  envScene.add(topBox);

  // Key left tall gallery strip light (crisp vertical glass specular streak!)
  const leftStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 15),
    new THREE.MeshBasicMaterial({ color: isDusk ? '#ffe0bc' : '#dce8ff', side: THREE.DoubleSide })
  );
  leftStrip.position.set(-10, 3, 6);
  leftStrip.lookAt(0, 0, 0);
  envScene.add(leftStrip);

  // Warm champagne-gold right accent strip
  const rightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 12),
    new THREE.MeshBasicMaterial({ color: isDusk ? '#ffb57a' : '#f0cf92', side: THREE.DoubleSide })
  );
  rightStrip.position.set(10, 2, 4);
  rightStrip.lookAt(0, 0, 0);
  envScene.add(rightStrip);

  // Subtle rim backlight
  const backStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 3.5),
    new THREE.MeshBasicMaterial({ color: isDusk ? '#8d6f9e' : '#5878b8', side: THREE.DoubleSide })
  );
  backStrip.position.set(0, 4, -11);
  backStrip.lookAt(0, 0, 0);
  envScene.add(backStrip);

  // Warm table bounce below
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 22),
    new THREE.MeshBasicMaterial({ color: '#241c18', side: THREE.DoubleSide })
  );
  floorBounce.position.set(0, -8, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Soft radial glow texture for lamp halos, starlight, and bokeh.
 */
export function createSoftGlowTexture(innerColor = 'rgba(255,232,175,1)', outerColor = 'rgba(255,190,100,0)') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.32, innerColor.replace(',1)', ',0.45)'));
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
