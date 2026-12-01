import * as THREE from '../vendor/three.module.min.js';
import { createStudioEnvironment } from './textures.js';
import { createGlobeVessel, GLOBE_CENTER_Y } from './globe.js';
import { createManhattanSkyline } from './skyline.js';
import { createSnowSystem } from './snow.js';
import { createHolidayAudio } from './audio.js';

const CAMERA_PRESETS = {
  overview: { yaw: 0.14, pitch: 0.16, dist: 13.8, targetY: 0.25 },
  midtown: { yaw: 0.18, pitch: 0.24, dist: 6.4, targetY: 0.68 },
  rink: { yaw: 0.36, pitch: 0.34, dist: 5.1, targetY: -0.35 },
  harbor: { yaw: -2.42, pitch: 0.22, dist: 6.9, targetY: -0.15 },
};

const BG_MIDNIGHT = new THREE.Color('#050916');
const BG_DUSK = new THREE.Color('#14172b');

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function init() {
  const canvas = document.getElementById('globe-canvas');
  const fallback = document.getElementById('webgl-fallback');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Enables crisp still-image PNG export
    });
  } catch (err) {
    console.error('WebGL initialization failed:', err);
    fallback.hidden = false;
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = BG_MIDNIGHT.clone();
  scene.fog = new THREE.FogExp2('#060b1b', 0.022);

  // Studio environment maps for physically convincing crystal glass reflections
  const envMidnight = createStudioEnvironment(renderer, 'midnight');
  const envDusk = createStudioEnvironment(renderer, 'dusk');
  scene.environment = envMidnight;

  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 60);

  // --- Studio & Atmospheric Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight('#8cb4eb', '#2b1e1a', 0.75);
  scene.add(hemiLight);

  // Primary moonlit / twilight key light
  const keyLight = new THREE.DirectionalLight('#d8e6ff', 1.75);
  keyLight.position.set(-5.5, 8.5, 6.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.bias = -0.0012;
  scene.add(keyLight);

  // Champagne-gold rim light for luxury silhouette on glass & brass pedestal
  const rimLight = new THREE.DirectionalLight('#f2cd8a', 1.15);
  rimLight.position.set(6.5, 4.2, -5.5);
  scene.add(rimLight);

  // Subtle warm uplight from Manhattan streets onto the lower glass dome
  const cityGlowLight = new THREE.PointLight('#ffbe6b', 1.45, 7.5, 1.6);
  cityGlowLight.position.set(0, 0.15, 0.25);
  scene.add(cityGlowLight);

  // --- Build Scene Components ---
  const vessel = createGlobeVessel();
  scene.add(vessel.root);

  const skyline = createManhattanSkyline();
  scene.add(skyline.root);

  const snow = createSnowSystem();
  scene.add(snow.root);

  const audio = createHolidayAudio();

  // --- State ---
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let reducedMotion = prefersReduced;
  let lightingMode = 'midnight'; // 'midnight' | 'dusk'
  let targetDusk = 0.0;
  let duskMix = 0.0;

  // Camera spherical orbit state (responsive base distance for portrait vs landscape)
  function getResponsiveDist(baseDist) {
    const aspect = window.innerWidth / window.innerHeight;
    if (aspect < 0.75) return baseDist * 1.56;
    if (aspect < 1.0) return baseDist * 1.26;
    return baseDist;
  }

  const camState = {
    yaw: reducedMotion ? CAMERA_PRESETS.overview.yaw : -0.65,
    pitch: reducedMotion ? CAMERA_PRESETS.overview.pitch : 0.08,
    dist: reducedMotion ? getResponsiveDist(CAMERA_PRESETS.overview.dist) : getResponsiveDist(6.4),
    targetY: reducedMotion ? CAMERA_PRESETS.overview.targetY : 0.85,
    targetYaw: CAMERA_PRESETS.overview.yaw,
    targetPitch: CAMERA_PRESETS.overview.pitch,
    targetDist: getResponsiveDist(CAMERA_PRESETS.overview.dist),
    targetFocusY: CAMERA_PRESETS.overview.targetY,
    prevYaw: 0,
    angularVelY: 0,
  };

  // Cinematic opening camera sweep (4.2 seconds, immediately yields on user input)
  let introActive = !reducedMotion;
  let introTime = 0;
  const INTRO_DURATION = 4.2;
  const introStart = {
    yaw: -0.68,
    pitch: 0.08,
    dist: getResponsiveDist(6.5),
    targetY: 0.88,
  };

  let activePreset = 'overview';
  let userInteracted = false;

  // --- UI References ---
  const btnMidnight = document.getElementById('btn-midnight');
  const btnDusk = document.getElementById('btn-dusk');
  const btnSwirl = document.getElementById('btn-swirl');
  const btnSnowLevel = document.getElementById('btn-snow-level');
  const snowLevelLabel = document.getElementById('snow-level-label');
  const btnAudio = document.getElementById('btn-audio');
  const icoAudioOff = document.getElementById('ico-audio-off');
  const icoAudioOn = document.getElementById('ico-audio-on');
  const audioLabel = document.getElementById('audio-label');
  const btnMotion = document.getElementById('btn-motion');
  const btnNotes = document.getElementById('btn-notes');
  const btnNotesClose = document.getElementById('btn-notes-close');
  const notesDrawer = document.getElementById('notes-drawer');
  const btnSnapshot = document.getElementById('btn-snapshot');
  const whisperEl = document.getElementById('whisper');
  const orbitHintEl = document.getElementById('orbit-hint');
  const secretsBadge = document.getElementById('secrets-badge');
  const secretsCountEl = document.getElementById('secrets-count');
  const viewButtons = Array.from(document.querySelectorAll('.view-btn'));

  // Whisper toast helper
  let whisperTimer = null;
  function showWhisper(msg) {
    whisperEl.textContent = msg;
    whisperEl.classList.add('visible');
    if (whisperTimer) clearTimeout(whisperTimer);
    whisperTimer = window.setTimeout(() => {
      whisperEl.classList.remove('visible');
    }, 3400);
  }

  // Hidden secrets tracker
  const foundSecrets = new Set();
  function markSecret(key, message) {
    if (!foundSecrets.has(key)) {
      foundSecrets.add(key);
      const li = document.querySelector(`#secrets-list li[data-secret="${key}"]`);
      if (li) li.classList.add('found');
      secretsBadge.textContent = `${foundSecrets.size}/4`;
      secretsCountEl.textContent = String(foundSecrets.size);
    }
    showWhisper(message);
  }

  // --- Lighting Mode Switch ---
  function setLightingMode(mode) {
    lightingMode = mode;
    targetDusk = mode === 'dusk' ? 1.0 : 0.0;
    scene.environment = mode === 'dusk' ? envDusk : envMidnight;

    btnMidnight.classList.toggle('active', mode === 'midnight');
    btnMidnight.setAttribute('aria-pressed', String(mode === 'midnight'));
    btnDusk.classList.toggle('active', mode === 'dusk');
    btnDusk.setAttribute('aria-pressed', String(mode === 'dusk'));
  }

  // --- Camera Preset Transition ---
  function selectCameraPreset(presetName) {
    const p = CAMERA_PRESETS[presetName];
    if (!p) return;
    introActive = false;
    activePreset = presetName;
    camState.targetYaw = p.yaw;
    camState.targetPitch = p.pitch;
    camState.targetDist = getResponsiveDist(p.dist);
    camState.targetFocusY = p.targetY;

    viewButtons.forEach((b) => {
      const isMatch = b.dataset.view === presetName;
      b.classList.toggle('active', isMatch);
      b.setAttribute('aria-pressed', String(isMatch));
    });
  }

  // --- Reduced Motion Mode ---
  function setReducedMotion(enabled) {
    reducedMotion = enabled;
    btnMotion.classList.toggle('active', enabled);
    btnMotion.setAttribute('aria-pressed', String(enabled));
    if (enabled && introActive) {
      introActive = false;
      selectCameraPreset('overview');
    }
  }
  if (prefersReduced) {
    setReducedMotion(true);
  }

  // --- Pointer / Touch Orbit, Pinch Zoom & Raycast Interaction ---
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const activePointers = new Map();
  let isDragging = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;
  let lastPinchDist = 0;
  let lastTapTime = 0;

  function dismissHint() {
    if (!userInteracted) {
      userInteracted = true;
      orbitHintEl.classList.add('hidden');
    }
  }

  function updateNDC(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function handleCanvasClick(clientX, clientY) {
    updateNDC(clientX, clientY);
    raycaster.setFromCamera(pointerNDC, camera);

    // First check interactive Manhattan landmarks
    const hits = raycaster.intersectObjects(skyline.interactables, false);
    if (hits.length > 0) {
      const key = hits[0].object.userData.secretKey;
      if (key === 'empire') {
        const themeName = skyline.cycleEmpireTheme();
        audio.playEmpireChime();
        markSecret('empire', `Empire State Crown illuminated: ${themeName}`);
        return;
      }
      if (key === 'tree') {
        skyline.triggerTreeShimmer();
        snow.triggerSwirl(0.55);
        audio.playTreeSparkle();
        markSecret('tree', 'Rockefeller Tree shimmers — skaters twirl across the ice');
        return;
      }
      if (key === 'ferry') {
        skyline.triggerHarborCrossing();
        audio.playHarborBell();
        markSecret('ferry', 'Harbor Ferry bell echoes across the frozen river');
        return;
      }
    }

    // Otherwise check if user clicked upper moonlit sky dome
    const skyHits = raycaster.intersectObject(vessel.skyDome, false);
    if (skyHits.length > 0 && skyHits[0].point.y > GLOBE_CENTER_Y + 0.85) {
      vessel.triggerWinterWish();
      audio.playWishGlissando();
      markSecret('sky', 'Winter Wish — a shooting star crosses the Manhattan sky');
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dismissHint();
    introActive = false;

    if (activePointers.size === 1) {
      isDragging = true;
      dragMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.classList.add('dragging');
    } else if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist > 0) {
        const delta = (lastPinchDist - dist) * 0.015;
        camState.targetDist = THREE.MathUtils.clamp(camState.targetDist + delta, 4.8, 16.5);
      }
      lastPinchDist = dist;
      dragMoved = true;
      return;
    }

    if (isDragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
      lastX = e.clientX;
      lastY = e.clientY;

      camState.targetYaw -= dx * 0.0068;
      camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch + dy * 0.0052, -0.04, 0.88);
      return;
    }

    // Hover feedback over interactive landmarks
    updateNDC(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, camera);
    const hoverHits = raycaster.intersectObjects(skyline.interactables, false);
    canvas.classList.toggle('clickable', hoverHits.length > 0);
  });

  function onPointerEnd(e) {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) lastPinchDist = 0;
    if (activePointers.size === 0) {
      const wasClick = isDragging && !dragMoved;
      isDragging = false;
      canvas.classList.remove('dragging');
      if (wasClick) {
        const now = performance.now();
        if (now - lastTapTime < 320) {
          // Double-click / double-tap triggers Winter Wish + gentle snow swirl
          vessel.triggerWinterWish();
          snow.triggerSwirl(0.95);
          audio.playWishGlissando();
          markSecret('sky', 'Winter Wish — a shooting star crosses the Manhattan sky');
          lastTapTime = 0;
        } else {
          lastTapTime = now;
          handleCanvasClick(e.clientX, e.clientY);
        }
      }
    }
  }

  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      dismissHint();
      introActive = false;
      camState.targetDist = THREE.MathUtils.clamp(camState.targetDist + e.deltaY * 0.0045, 4.8, 16.5);
    },
    { passive: false }
  );

  // --- Button Wiring ---
  btnMidnight.addEventListener('click', () => {
    setLightingMode('midnight');
    showWhisper('Midnight lighting — moonlit winter sky');
  });

  btnDusk.addEventListener('click', () => {
    setLightingMode('dusk');
    showWhisper('Blue-hour dusk — warm Manhattan twilight');
  });

  btnSwirl.addEventListener('click', () => {
    dismissHint();
    snow.triggerSwirl(1.15);
    audio.playSwirlEffect();
    showWhisper('Snow swirled inside the dome');
  });

  btnSnowLevel.addEventListener('click', () => {
    const label = snow.cycleIntensity();
    snowLevelLabel.textContent = label;
    showWhisper(`Snowfall set to ${label}`);
  });

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      dismissHint();
      selectCameraPreset(btn.dataset.view);
    });
  });

  btnAudio.addEventListener('click', async () => {
    const playing = await audio.toggle();
    btnAudio.classList.toggle('active', playing);
    btnAudio.setAttribute('aria-pressed', String(playing));
    icoAudioOff.hidden = playing;
    icoAudioOn.hidden = !playing;
    audioLabel.textContent = playing ? 'Sound On' : 'Sound';
    showWhisper(playing ? 'Holiday chamber nocturne playing' : 'Sound muted');
  });

  btnMotion.addEventListener('click', () => {
    setReducedMotion(!reducedMotion);
    showWhisper(reducedMotion ? 'Reduced motion enabled' : 'Standard motion restored');
  });

  function setNotesOpen(open) {
    notesDrawer.hidden = !open;
    btnNotes.setAttribute('aria-expanded', String(open));
  }
  btnNotes.addEventListener('click', () => setNotesOpen(notesDrawer.hidden));
  btnNotesClose.addEventListener('click', () => setNotesOpen(false));

  btnSnapshot.addEventListener('click', () => {
    renderer.render(scene, camera);
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `the-living-snow-globe-${lightingMode}.png`;
    a.click();
    showWhisper('Still-image PNG saved');
  });

  // --- Accessible Keyboard Controls ---
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'Escape' && !notesDrawer.hidden) {
      setNotesOpen(false);
      return;
    }
    if (e.key === 'ArrowLeft') {
      introActive = false;
      camState.targetYaw -= 0.14;
    } else if (e.key === 'ArrowRight') {
      introActive = false;
      camState.targetYaw += 0.14;
    } else if (e.key === 'ArrowUp') {
      introActive = false;
      camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch + 0.08, -0.04, 0.88);
    } else if (e.key === 'ArrowDown') {
      introActive = false;
      camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch - 0.08, -0.04, 0.88);
    } else if (e.code === 'Space') {
      e.preventDefault();
      snow.triggerSwirl(1.15);
      audio.playSwirlEffect();
      showWhisper('Snow swirled inside the dome');
    } else if (e.key === 'l' || e.key === 'L') {
      setLightingMode(lightingMode === 'midnight' ? 'dusk' : 'midnight');
    } else if (e.key === 'm' || e.key === 'M') {
      btnAudio.click();
    } else if (e.key === 'r' || e.key === 'R') {
      selectCameraPreset('overview');
    }
  });

  // --- Resize Handler ---
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    if (activePreset && CAMERA_PRESETS[activePreset]) {
      camState.targetDist = getResponsiveDist(CAMERA_PRESETS[activePreset].dist);
    }
  });

  // Expose lightweight QA/inspection handle (read/control helpers for automated visual testing)
  window.__SNOW_GLOBE__ = {
    setLightingMode,
    selectCameraPreset,
    setReducedMotion,
    swirl: () => snow.triggerSwirl(1.2),
    triggerEmpire: () => skyline.cycleEmpireTheme(),
    triggerTree: () => skyline.triggerTreeShimmer(),
    triggerWish: () => vessel.triggerWinterWish(),
    skipIntro: () => {
      introActive = false;
      const p = CAMERA_PRESETS.overview;
      camState.yaw = camState.targetYaw = p.yaw;
      camState.pitch = camState.targetPitch = p.pitch;
      camState.dist = camState.targetDist = getResponsiveDist(p.dist);
      camState.targetY = camState.targetFocusY = p.targetY;
    },
    getState: () => ({
      lightingMode,
      reducedMotion,
      snowLevel: snow.getLevel(),
      snowAccumulation: Number(snow.getAccumulation().toFixed(3)),
      secretsFound: foundSecrets.size,
      audioPlaying: audio.isPlaying(),
      introActive,
    }),
  };

  // --- Main Render Loop ---
  const clock = new THREE.Clock();
  const tmpColor = new THREE.Color();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // Smooth Dusk <-> Midnight transition
    duskMix += (targetDusk - duskMix) * Math.min(1, dt * 2.2);

    tmpColor.copy(BG_MIDNIGHT).lerp(BG_DUSK, duskMix);
    scene.background.copy(tmpColor);
    scene.fog.color.copy(tmpColor);

    // Modulate studio lights between Midnight and Dusk
    keyLight.color.set('#d8e6ff').lerp(new THREE.Color('#ffcca0'), duskMix);
    keyLight.intensity = THREE.MathUtils.lerp(1.75, 2.05, duskMix);
    rimLight.color.set('#f2cd8a').lerp(new THREE.Color('#ff9a76'), duskMix);
    hemiLight.color.set('#8cb4eb').lerp(new THREE.Color('#b598cf'), duskMix);
    hemiLight.intensity = THREE.MathUtils.lerp(0.75, 0.92, duskMix);

    // Camera motion: cinematic intro sweep -> gentle ambient drift / damped user orbit
    if (introActive) {
      introTime += dt;
      const u = Math.min(introTime / INTRO_DURATION, 1);
      const e = easeOutCubic(u);
      const end = CAMERA_PRESETS.overview;
      camState.yaw = THREE.MathUtils.lerp(introStart.yaw, end.yaw, e);
      camState.pitch = THREE.MathUtils.lerp(introStart.pitch, end.pitch, e);
      camState.dist = THREE.MathUtils.lerp(introStart.dist, getResponsiveDist(end.dist), e);
      camState.targetY = THREE.MathUtils.lerp(introStart.targetY, end.targetY, e);
      if (u >= 1) {
        introActive = false;
      }
    } else {
      // Very subtle museum turntable drift when idle and motion allowed
      if (!isDragging && !reducedMotion && activePreset === 'overview') {
        camState.targetYaw += dt * 0.045;
      }
      const damp = reducedMotion ? 1.0 : Math.min(1, dt * 5.2);
      camState.yaw += (camState.targetYaw - camState.yaw) * damp;
      camState.pitch += (camState.targetPitch - camState.pitch) * damp;
      camState.dist += (camState.targetDist - camState.dist) * damp;
      camState.targetY += (camState.targetFocusY - camState.targetY) * damp;
    }

    camState.angularVelY = dt > 0 ? (camState.yaw - camState.prevYaw) / dt : 0;
    camState.prevYaw = camState.yaw;

    // Update camera Cartesian coordinates from spherical orbit
    const cosP = Math.cos(camState.pitch);
    camera.position.set(
      Math.sin(camState.yaw) * cosP * camState.dist,
      camState.targetY + Math.sin(camState.pitch) * camState.dist,
      Math.cos(camState.yaw) * cosP * camState.dist
    );
    camera.lookAt(0, camState.targetY, 0);

    // Update snow, skyline, and globe shaders
    snow.update(dt, elapsed, duskMix, camState.angularVelY, reducedMotion);
    const accum = snow.getAccumulation();
    skyline.update(dt, elapsed, duskMix, accum, reducedMotion);
    vessel.update(dt, elapsed, duskMix, accum);

    renderer.render(scene, camera);
  }

  animate();
}

init();
