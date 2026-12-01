import * as THREE from '../vendor/three.module.min.js';
import { createBrushedBrassTexture, createPlaqueTexture, createSoftGlowTexture } from './textures.js';

export const GLOBE_RADIUS = 3.55;
export const GLOBE_CENTER_Y = 0.85;
export const BASE_TOP_Y = -1.18; // Where Manhattan sits inside the glass

/**
 * Builds the snow globe pedestal, museum plinth, physically convincing crystal dome,
 * inner Fresnel frost shell, atmospheric sky dome, moon, and shooting-star comet.
 */
export function createGlobeVessel() {
  const root = new THREE.Group();
  root.name = 'GlobeVessel';

  const brassTex = createBrushedBrassTexture();
  const plaqueTex = createPlaqueTexture();

  // --- 1. Turned Mahogany / Obsidian Pedestal ---
  const pedestalPoints = [
    new THREE.Vector2(0.01, -2.55),
    new THREE.Vector2(3.15, -2.55),
    new THREE.Vector2(3.18, -2.42),
    new THREE.Vector2(3.04, -2.30),
    new THREE.Vector2(2.96, -2.05),
    new THREE.Vector2(2.84, -1.78),
    new THREE.Vector2(2.92, -1.58),
    new THREE.Vector2(2.96, -1.32),
    new THREE.Vector2(2.88, -1.18),
    new THREE.Vector2(2.65, -1.18),
    new THREE.Vector2(0.01, -1.18),
  ];
  const pedestalGeo = new THREE.LatheGeometry(pedestalPoints, 72);
  const pedestalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#141016'),
    roughness: 0.24,
    metalness: 0.18,
    envMapIntensity: 0.9,
  });
  const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
  pedestal.receiveShadow = true;
  pedestal.castShadow = true;
  root.add(pedestal);

  // Champagne-gold brass trim rings around the pedestal
  const brassMat = new THREE.MeshStandardMaterial({
    map: brassTex,
    color: new THREE.Color('#eed49c'),
    metalness: 0.88,
    roughness: 0.22,
    envMapIntensity: 1.35,
  });

  const ringSpecs = [
    { r: 2.91, tube: 0.055, y: -1.21 }, // Upper glass collar bezel
    { r: 2.95, tube: 0.032, y: -1.56 }, // Mid moulding ring
    { r: 3.13, tube: 0.045, y: -2.42 }, // Lower foot trim
  ];
  for (const spec of ringSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.r, spec.tube, 20, 96), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = spec.y;
    root.add(ring);
  }

  // Curved engraved brass nameplate mounted on the front of the pedestal
  const plaqueRadius = 2.94;
  const plaqueArc = 0.62;
  const plaqueGeo = new THREE.CylinderGeometry(
    plaqueRadius,
    plaqueRadius + 0.05,
    0.50,
    36,
    1,
    true,
    -plaqueArc / 2,
    plaqueArc
  );
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    metalness: 0.72,
    roughness: 0.28,
    envMapIntensity: 1.1,
  });
  const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaque.position.y = -1.94;
  root.add(plaque);

  // --- 2. Museum Plinth Surface & Soft Contact Shadow ---
  const tableGeo = new THREE.CircleGeometry(14, 64);
  const tableMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#070a14'),
    roughness: 0.38,
    metalness: 0.22,
    envMapIntensity: 0.65,
  });
  const table = new THREE.Mesh(tableGeo, tableMat);
  table.rotation.x = -Math.PI / 2;
  table.position.y = -2.56;
  table.receiveShadow = true;
  root.add(table);

  // Soft radial contact shadow under pedestal
  const shadowTex = createSoftGlowTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0)');
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(8.8, 8.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.9 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -2.553;
  root.add(shadowPlane);

  // --- 3. Inner Atmospheric Sky Dome (BackSide inside glass) ---
  const skyUniforms = {
    uDusk: { value: 0.0 },
    uTime: { value: 0.0 },
    uAurora: { value: 0.0 },
  };

  const skyGeo = new THREE.SphereGeometry(GLOBE_RADIUS - 0.08, 48, 36);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      void main() {
        vLocalPos = normalize(position);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uDusk;
      uniform float uTime;
      uniform float uAurora;
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        float h = clamp(vLocalPos.y * 0.5 + 0.5, 0.0, 1.0);
        // Hide below the Manhattan island deck
        if (vLocalPos.y < -0.56) discard;

        // Midnight palette: deep indigo zenith -> cool steel horizon
        vec3 midZenith = vec3(0.018, 0.032, 0.085);
        vec3 midMid = vec3(0.042, 0.072, 0.165);
        vec3 midHorizon = vec3(0.085, 0.120, 0.215);
        vec3 midnightSky = mix(midHorizon, midMid, smoothstep(0.18, 0.55, h));
        midnightSky = mix(midnightSky, midZenith, smoothstep(0.55, 0.95, h));

        // Dusk palette: cobalt-violet zenith -> luminous rose-amber twilight horizon
        vec3 duskZenith = vec3(0.085, 0.115, 0.285);
        vec3 duskMid = vec3(0.24, 0.17, 0.34);
        vec3 duskHorizon = vec3(0.76, 0.40, 0.31);
        vec3 duskSky = mix(duskHorizon, duskMid, smoothstep(0.16, 0.54, h));
        duskSky = mix(duskSky, duskZenith, smoothstep(0.54, 0.95, h));

        vec3 col = mix(midnightSky, duskSky, uDusk);

        // Subtle warm city-glow bounce near the horizon
        float cityBounce = exp(-abs(vLocalPos.y + 0.32) * 5.2);
        col += vec3(0.24, 0.15, 0.06) * cityBounce * mix(0.65, 0.9, uDusk);

        // Delicate pinpoint twinkling starfield in upper dome (circular sub-cell falloff)
        vec3 starGrid = vLocalPos * 46.0;
        vec3 starCell = floor(starGrid);
        vec3 starFrac = fract(starGrid) - 0.5;
        float sVal = hash(starCell);
        if (sVal > 0.968 && vLocalPos.y > -0.05) {
          float dist = length(starFrac);
          float dotStar = smoothstep(0.16, 0.02, dist);
          float twinkle = 0.55 + 0.45 * sin(uTime * (1.8 + sVal * 5.0) + sVal * 90.0);
          float starFade = smoothstep(-0.05, 0.30, vLocalPos.y) * mix(1.0, 0.38, uDusk);
          col += vec3(0.98, 0.94, 0.86) * dotStar * twinkle * starFade * 1.15;
        }

        // Secret winter aurora shimmer when awakened
        if (uAurora > 0.005 && vLocalPos.y > 0.05) {
          float wave = sin(vLocalPos.x * 5.5 + uTime * 0.9 + sin(vLocalPos.z * 4.0) * 1.4);
          float ribbon = smoothstep(0.15, 0.85, wave * 0.5 + 0.5) * smoothstep(0.05, 0.48, vLocalPos.y) * (1.0 - smoothstep(0.65, 0.95, vLocalPos.y));
          vec3 auroraCol = mix(vec3(0.32, 0.72, 0.88), vec3(0.92, 0.78, 0.48), 0.5 + 0.5 * sin(vLocalPos.z * 3.0 + uTime * 0.5));
          col += auroraCol * ribbon * uAurora * 0.48;
        }

        // Semi-transparent so outer studio background still integrates gracefully
        float alpha = smoothstep(-0.56, -0.35, vLocalPos.y) * 0.82;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.y = GLOBE_CENTER_Y;
  skyDome.name = 'SkyDome';
  skyDome.userData.secretKey = 'sky';
  root.add(skyDome);

  // --- 4. Luminous Moon inside upper sky dome ---
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-1.55, GLOBE_CENTER_Y + 2.05, -1.75);
  const moonCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 24, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff5dc') })
  );
  moonCore.userData.secretKey = 'sky';
  moonGroup.add(moonCore);

  const moonHaloTex = createSoftGlowTexture('rgba(235,240,255,1)', 'rgba(140,175,255,0)');
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: moonHaloTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  moonHalo.scale.set(1.65, 1.65, 1);
  moonGroup.add(moonHalo);
  root.add(moonGroup);

  // --- 5. Shooting Star / Golden Comet (Secret #4 animation) ---
  const cometGroup = new THREE.Group();
  cometGroup.visible = false;
  const cometHead = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSoftGlowTexture('rgba(255,244,205,1)', 'rgba(228,198,135,0)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  cometHead.scale.set(0.55, 0.55, 1);
  cometGroup.add(cometHead);

  const cometTrailPoints = [];
  for (let i = 0; i < 24; i++) {
    cometTrailPoints.push(new THREE.Vector3(0, 0, 0));
  }
  const cometTrailGeo = new THREE.BufferGeometry().setFromPoints(cometTrailPoints);
  const cometTrailMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#f7df9d'),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
  });
  const cometTrail = new THREE.Line(cometTrailGeo, cometTrailMat);
  root.add(cometTrail);
  root.add(cometGroup);

  // --- 6. Inner Fresnel Frost & Caustic Rim Shell ---
  const frostUniforms = {
    uDusk: { value: 0.0 },
    uAccumulation: { value: 0.45 },
    uTime: { value: 0.0 },
  };
  const frostGeo = new THREE.SphereGeometry(GLOBE_RADIUS - 0.025, 64, 48);
  const frostMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: frostUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uDusk;
      uniform float uAccumulation;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      float noise(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        // Clip below collar
        if (vLocalPos.y < -2.02) discard;

        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.2);

        // Delicate ice-crystal frost band near the brass collar
        float lowerBand = 1.0 - smoothstep(-2.0, -1.25, vLocalPos.y);
        float crystalNoise = 0.65 + 0.35 * sin(vLocalPos.x * 16.0 + vLocalPos.z * 14.0) * cos(vLocalPos.y * 18.0);
        float frost = lowerBand * (0.28 + 0.35 * uAccumulation) * crystalNoise;

        vec3 rimMidnight = vec3(0.55, 0.74, 1.0);
        vec3 rimDusk = vec3(0.95, 0.72, 0.56);
        vec3 rimColor = mix(rimMidnight, rimDusk, uDusk);

        // Champagne gold caustic highlight near upper rim
        float goldGlint = pow(1.0 - ndv, 5.0) * smoothstep(0.0, 2.2, vLocalPos.y) * 0.42;
        vec3 color = rimColor * fresnel * 0.44 + vec3(0.94, 0.82, 0.56) * goldGlint + vec3(0.82, 0.90, 1.0) * frost * 0.35;

        float alpha = clamp(fresnel * 0.45 + frost * 0.32 + goldGlint, 0.0, 0.65);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
  const frostShell = new THREE.Mesh(frostGeo, frostMat);
  frostShell.position.y = GLOBE_CENTER_Y;
  frostShell.renderOrder = 10;
  root.add(frostShell);

  // --- 7. Physically Convincing Outer Crystal Glass Sphere ---
  // Clipped cleanly at the brass collar so it never pokes through the pedestal.
  const glassGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 72, 56, 0, Math.PI * 2, 0, Math.PI * 0.72);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f2f6ff'),
    transparent: true,
    opacity: 0.24,
    roughness: 0.045,
    metalness: 0.04,
    reflectivity: 0.95,
    ior: 1.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.65,
    depthWrite: false,
  });
  const glassDome = new THREE.Mesh(glassGeo, glassMat);
  glassDome.position.y = GLOBE_CENTER_Y;
  glassDome.renderOrder = 12;
  glassDome.name = 'GlassDome';
  root.add(glassDome);

  // Comet & Aurora animation state
  let cometProgress = -1;
  let auroraTarget = 0;
  let auroraCurrent = 0;
  const cometHistory = Array.from({ length: 24 }, () => new THREE.Vector3());

  function triggerWinterWish() {
    cometProgress = 0;
    auroraTarget = 1.0;
    cometGroup.visible = true;
    cometTrail.visible = true;
    for (const p of cometHistory) {
      p.set(-2.3, GLOBE_CENTER_Y + 1.8, -1.5);
    }
  }

  function update(dt, elapsed, duskMix, snowAccumulation) {
    skyUniforms.uDusk.value = duskMix;
    skyUniforms.uTime.value = elapsed;
    frostUniforms.uDusk.value = duskMix;
    frostUniforms.uAccumulation.value = snowAccumulation;
    frostUniforms.uTime.value = elapsed;

    // Fade aurora gently after wish
    if (auroraTarget > 0) {
      auroraTarget = Math.max(0, auroraTarget - dt * 0.085);
    }
    auroraCurrent += (auroraTarget - auroraCurrent) * Math.min(1, dt * 2.4);
    skyUniforms.uAurora.value = auroraCurrent;

    // Moon dims slightly at dusk
    moonHalo.material.opacity = THREE.MathUtils.lerp(0.58, 0.26, duskMix);
    glassMat.color.set('#f2f6ff').lerp(new THREE.Color('#ffeedc'), duskMix * 0.35);

    // Shooting star arc across the upper dome
    if (cometProgress >= 0) {
      cometProgress += dt * 0.55;
      const t = Math.min(cometProgress, 1.0);
      const angle = THREE.MathUtils.lerp(-2.35, -0.45, t);
      const arcR = GLOBE_RADIUS - 0.38;
      const x = Math.cos(angle) * arcR * 0.85;
      const z = Math.sin(angle) * arcR * 0.85;
      const y = GLOBE_CENTER_Y + 1.15 + Math.sin(t * Math.PI) * 1.45;

      cometGroup.position.set(x, y, z);
      cometHistory.pop();
      cometHistory.unshift(new THREE.Vector3(x, y, z));

      const posAttr = cometTrailGeo.attributes.position;
      for (let i = 0; i < cometHistory.length; i++) {
        posAttr.setXYZ(i, cometHistory[i].x, cometHistory[i].y, cometHistory[i].z);
      }
      posAttr.needsUpdate = true;
      const fade = Math.sin(t * Math.PI);
      cometHead.material.opacity = fade;
      cometTrailMat.opacity = fade * 0.85;

      if (cometProgress >= 1.0) {
        cometProgress = -1;
        cometGroup.visible = false;
        cometTrail.visible = false;
      }
    }
  }

  return {
    root,
    skyDome,
    glassDome,
    triggerWinterWish,
    update,
  };
}
