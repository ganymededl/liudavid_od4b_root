import * as THREE from '../vendor/three.module.min.js';
import { GLOBE_RADIUS, GLOBE_CENTER_Y, BASE_TOP_Y } from './globe.js';

const INTENSITY_PRESETS = {
  calm: { label: 'Calm', speed: 0.55, opacity: 0.68, accumRate: 0.012 },
  flurry: { label: 'Flurry', speed: 1.0, opacity: 0.92, accumRate: 0.025 },
  blizzard: { label: 'Blizzard', speed: 1.75, opacity: 1.0, accumRate: 0.045 },
};

/**
 * 3-layer custom GLSL snowfall system sealed cleanly inside the glass sphere:
 *  - Layer 1: Fine drifting crystal dust (1,500 particles)
 *  - Layer 2: Tumbling winter snowflakes (1,100 particles)
 *  - Layer 3: Soft foreground bokeh flakes (220 particles)
 *
 * Responds physically to globe rotation velocity AND manual Swirl/Shake gusts,
 * while tracking gentle snow accumulation (0.35 -> 1.0) on rooftops & terrain.
 */
export function createSnowSystem() {
  const root = new THREE.Group();
  root.name = 'SnowSystem';

  const maxR = GLOBE_RADIUS - 0.16;
  const minY = BASE_TOP_Y + 0.18;
  const maxY = GLOBE_CENTER_Y + maxR - 0.08;

  const layers = [];
  const layerConfigs = [
    { count: 1450, sizeMin: 4.5, sizeMax: 9.0, fallBase: 0.24, swirlWeight: 0.9, alpha: 0.62 },
    { count: 1050, sizeMin: 9.0, sizeMax: 16.0, fallBase: 0.42, swirlWeight: 1.25, alpha: 0.85 },
    { count: 210, sizeMin: 18.0, sizeMax: 29.0, fallBase: 0.54, swirlWeight: 1.5, alpha: 0.46 },
  ];

  function randomPointInGlobe() {
    while (true) {
      const x = (Math.random() * 2 - 1) * maxR;
      const y = (Math.random() * 2 - 1) * maxR;
      const z = (Math.random() * 2 - 1) * maxR;
      const r2 = x * x + y * y + z * z;
      const worldY = y + GLOBE_CENTER_Y;
      if (r2 < maxR * maxR * 0.94 && worldY > minY && worldY < maxY) {
        return [x, worldY, z];
      }
    }
  }

  const sharedUniforms = {
    uDusk: { value: 0.0 },
    uOpacityScale: { value: 0.92 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };

  for (const cfg of layerConfigs) {
    const positions = new Float32Array(cfg.count * 3);
    const velocities = new Float32Array(cfg.count * 3);
    const phases = new Float32Array(cfg.count);
    const sizes = new Float32Array(cfg.count);

    for (let i = 0; i < cfg.count; i++) {
      const [px, py, pz] = randomPointInGlobe();
      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;

      velocities[i * 3] = (Math.random() - 0.5) * 0.14;
      velocities[i * 3 + 1] = -(cfg.fallBase * (0.7 + Math.random() * 0.6));
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.14;

      phases[i] = Math.random() * Math.PI * 2;
      sizes[i] = cfg.sizeMin + Math.random() * (cfg.sizeMax - cfg.sizeMin);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uDusk: sharedUniforms.uDusk,
        uOpacityScale: sharedUniforms.uOpacityScale,
        uPixelRatio: sharedUniforms.uPixelRatio,
        uLayerAlpha: { value: cfg.alpha },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        uniform float uPixelRatio;
        varying float vPhase;
        varying float vDepthFade;
        void main() {
          vPhase = aPhase;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPos;
          float dist = max(2.2, -mvPos.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (5.2 / dist), 1.5, 42.0);
          vDepthFade = clamp(1.25 - dist * 0.055, 0.35, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uDusk;
        uniform float uOpacityScale;
        uniform float uLayerAlpha;
        varying float vPhase;
        varying float vDepthFade;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;

          // Soft circular bokeh falloff with crisp crystalline core
          float soft = smoothstep(0.5, 0.06, d);
          float core = smoothstep(0.22, 0.0, d) * 0.45;

          vec3 nightSnow = vec3(0.90, 0.94, 1.0);
          vec3 duskSnow = vec3(0.98, 0.91, 0.87);
          vec3 col = mix(nightSnow, duskSnow, uDusk * 0.65);

          // Subtle champagne-gold sparkle on some flakes
          if (fract(vPhase * 7.13) > 0.82) {
            col = mix(col, vec3(0.98, 0.86, 0.62), 0.55);
          }

          float alpha = (soft * 0.72 + core) * uLayerAlpha * uOpacityScale * vDepthFade;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    points.renderOrder = 8;
    root.add(points);

    layers.push({ cfg, geo, positions, velocities, phases });
  }

  let levelKey = 'flurry';
  let swirlEnergy = 0.0;
  let accumulation = 0.42; // 0.35..1.0

  function setIntensity(key) {
    if (!INTENSITY_PRESETS[key]) return;
    levelKey = key;
    sharedUniforms.uOpacityScale.value = INTENSITY_PRESETS[key].opacity;
  }

  function cycleIntensity() {
    const order = ['calm', 'flurry', 'blizzard'];
    const next = order[(order.indexOf(levelKey) + 1) % order.length];
    setIntensity(next);
    return INTENSITY_PRESETS[next].label;
  }

  function triggerSwirl(strength = 1.0) {
    swirlEnergy = Math.min(2.6, swirlEnergy + 1.45 * strength);
    // Lifting snow briefly reduces settled accumulation slightly before it resettles
    accumulation = Math.max(0.32, accumulation - 0.18 * strength);
    // Give particles an upward buoyant kick
    for (const layer of layers) {
      const { velocities, cfg } = layer;
      for (let i = 0; i < cfg.count; i++) {
        velocities[i * 3 + 1] += (0.45 + Math.random() * 0.9) * strength;
      }
    }
  }

  function update(dt, elapsed, duskMix, angularVelY = 0, reducedMotion = false) {
    const preset = INTENSITY_PRESETS[levelKey];
    sharedUniforms.uDusk.value = duskMix;

    const motionScale = reducedMotion ? 0.22 : 1.0;

    // Globe rotation physically stirs the snow!
    const rotStir = Math.min(1.8, Math.abs(angularVelY) * 1.4);
    swirlEnergy = Math.max(0, swirlEnergy * Math.exp(-dt * 0.58) + rotStir * dt * 1.1);

    // Gentle snow accumulation when calm/falling
    if (swirlEnergy < 0.45) {
      accumulation = Math.min(1.0, accumulation + dt * preset.accumRate * (reducedMotion ? 0.3 : 1.0));
    }

    const swirlDir = angularVelY >= 0 ? 1 : -1;

    for (const layer of layers) {
      const { cfg, geo, positions, velocities, phases } = layer;
      const posAttr = geo.attributes.position;

      for (let i = 0; i < cfg.count; i++) {
        const i3 = i * 3;
        let x = positions[i3];
        let y = positions[i3 + 1];
        let z = positions[i3 + 2];

        let vx = velocities[i3];
        let vy = velocities[i3 + 1];
        let vz = velocities[i3 + 2];

        const ph = phases[i];
        const targetFall = -cfg.fallBase * preset.speed;

        // Relax vertical velocity back toward gentle terminal fall speed
        vy += (targetFall - vy) * Math.min(1, dt * 1.8);

        // Helical turbulence + vortex swirl
        const driftX = Math.sin(elapsed * 0.7 + ph + y * 1.1) * 0.16 * preset.speed;
        const driftZ = Math.cos(elapsed * 0.65 + ph * 1.3 + x * 1.1) * 0.16 * preset.speed;

        // Tangential vortex around Y axis when swirled or orbited
        const swirlForce = swirlEnergy * cfg.swirlWeight;
        const tx = -z * swirlForce * 1.35 * swirlDir;
        const tz = x * swirlForce * 1.35 * swirlDir;
        const lift = swirlForce * 0.35 * Math.sin(ph + elapsed * 2.5);

        vx += ((driftX + tx) - vx) * Math.min(1, dt * 2.6);
        vz += ((driftZ + tz) - vz) * Math.min(1, dt * 2.6);

        x += vx * dt * motionScale;
        y += (vy + lift) * dt * motionScale;
        z += vz * dt * motionScale;

        // Keep strictly inside the spherical crystal dome
        const dy = y - GLOBE_CENTER_Y;
        const dist = Math.sqrt(x * x + dy * dy + z * z);
        if (dist > maxR) {
          const inv = (maxR * 0.97) / dist;
          x *= inv;
          y = GLOBE_CENTER_Y + dy * inv;
          z *= inv;
          vx *= -0.35;
          vz *= -0.35;
        }

        // Respawn gently near top of dome once a flake settles on Manhattan
        if (y < minY) {
          const theta = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * (maxR * 0.78);
          x = Math.cos(theta) * rad;
          z = Math.sin(theta) * rad;
          const domeTop = GLOBE_CENTER_Y + Math.sqrt(Math.max(0.05, maxR * maxR - rad * rad)) * 0.94;
          y = domeTop - Math.random() * 0.35;
          vy = targetFall;
        }

        positions[i3] = x;
        positions[i3 + 1] = y;
        positions[i3 + 2] = z;
        velocities[i3] = vx;
        velocities[i3 + 1] = vy;
        velocities[i3 + 2] = vz;
      }

      posAttr.needsUpdate = true;
    }
  }

  return {
    root,
    setIntensity,
    cycleIntensity,
    triggerSwirl,
    getAccumulation: () => accumulation,
    getLevel: () => levelKey,
    update,
  };
}
