import * as THREE from "../vendor/three.module.min.js";
import { WORLDS_META, MODEL_CREDIT } from "./data/worldsMeta.js";
import { createCathedralEnvMap } from "./materials.js";
import { ClockScene } from "./clockScene.js";
import { WorldManager } from "./worldManager.js";
import { AudioEngine } from "./audioEngine.js";

const STORAGE_KEY = "impossible-advent-calendar-state-v1";

function getUnlockedMaxDay() {
  const now = new Date();
  if (now.getMonth() === 11) {
    return Math.min(24, Math.max(1, now.getDate()));
  }
  return 1;
}

class ImpossibleAdventApp {
  constructor() {
    this.canvas = document.getElementById("stage-canvas");
    this.appEl = document.getElementById("app");
    this.portalVeil = document.getElementById("portal-veil");
    this.tooltip = document.getElementById("door-tooltip");
    this.tooltipNum = document.getElementById("door-tooltip-num");
    this.tooltipTitle = document.getElementById("door-tooltip-title");
    this.tooltipState = document.getElementById("door-tooltip-state");
    this.srStatus = document.getElementById("sr-status");

    this.clockPlacard = document.getElementById("clock-placard");
    this.worldBackWrap = document.getElementById("world-back-wrap");
    this.clockHint = document.getElementById("clock-hint");
    this.worldHud = document.getElementById("world-hud");
    this.progressText = document.getElementById("progress-text");

    this.btnExplore = document.getElementById("btn-explore");
    this.btnDoors = document.getElementById("btn-doors");
    this.btnSound = document.getElementById("btn-sound");
    this.soundLabel = document.getElementById("sound-label");
    this.btnInfo = document.getElementById("btn-info");
    this.btnSnapshot = document.getElementById("btn-snapshot");
    this.btnReturnClock = document.getElementById("btn-return-clock");
    this.btnWorldSpark = document.getElementById("btn-world-spark");
    this.worldSparkLabel = document.getElementById("world-spark-label");
    this.btnPrevWorld = document.getElementById("btn-prev-world");
    this.btnNextWorld = document.getElementById("btn-next-world");

    this.doorsDrawer = document.getElementById("doors-drawer");
    this.doorsList = document.getElementById("doors-list");
    this.drawerModeNote = document.getElementById("drawer-mode-note");
    this.infoPanel = document.getElementById("info-panel");
    this.lockToast = document.getElementById("lock-toast");
    this.lockToastTitle = document.getElementById("lock-toast-title");
    this.lockToastDesc = document.getElementById("lock-toast-desc");

    this.worldRoman = document.getElementById("world-roman");
    this.worldDayLabel = document.getElementById("world-day-label");
    this.worldFinaleBadge = document.getElementById("world-finale-badge");
    this.worldTitle = document.getElementById("world-title");
    this.worldDesc = document.getElementById("world-desc");

    // Persistent state
    this.state = this._loadState();
    this.calendarMaxDay = getUnlockedMaxDay();
    this.view = "clock"; // 'clock' | 'transitioning' | 'world'
    this.activeDay = null;
    this.pendingLockedDay = null;
    this.hoveredDay = null;

    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
      this.reducedMotion = e.matches;
    });

    this.audio = new AudioEngine();
    this.pointer = { x: 0, y: 0, down: false, moved: false, lastX: 0, lastY: 0 };
    this.clockCameraOffset = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 };
    this.transition = null;

    if (!this._initWebGL()) return;

    this._bindEvents();
    this._syncUI();
    this._checkUrlDeepLink();

    this.clock = new THREE.Clock();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          discovered: Array.isArray(parsed.discovered) ? parsed.discovered : [],
          exploreAll: Boolean(parsed.exploreAll)
        };
      }
    } catch {
      // ignore storage failure
    }
    return { discovered: [], exploreAll: false };
  }

  _saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage failure
    }
  }

  _initWebGL() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance"
      });
    } catch {
      document.getElementById("webgl-fallback").hidden = false;
      return false;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 120);
    this._positionClockCamera(0, 0);

    this.envMap = createCathedralEnvMap(this.renderer);
    this.clockScene = new ClockScene(this.envMap);
    this.worldManager = new WorldManager(this.envMap);

    // Restore discovered state visually on clock doors
    this.state.discovered.forEach((day) => this.clockScene.markDiscovered(day));

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    return true;
  }

  _getClockCameraDistance() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (aspect < 0.78) return 24.5;
    if (aspect < 1.05) return 20.5;
    return 17.6;
  }

  _positionClockCamera(yaw, pitch) {
    const dist = this._getClockCameraDistance();
    this.camera.position.set(
      Math.sin(yaw) * dist,
      0.2 + Math.sin(pitch) * dist * 0.45,
      Math.cos(yaw) * dist
    );
    this.camera.lookAt(0, 0.1, 0);
  }

  isDoorUnlocked(day) {
    return this.state.exploreAll || day <= this.calendarMaxDay;
  }

  _bindEvents() {
    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    });

    // Pointer interactions on 3D canvas
    this.canvas.addEventListener("pointerdown", (e) => {
      this.pointer.down = true;
      this.pointer.moved = false;
      this.pointer.lastX = e.clientX;
      this.pointer.lastY = e.clientY;
    });

    window.addEventListener("pointermove", (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      this.pointer.x = nx;
      this.pointer.y = ny;

      if (this.pointer.down) {
        const dx = e.clientX - this.pointer.lastX;
        const dy = e.clientY - this.pointer.lastY;
        if (Math.hypot(dx, dy) > 3) this.pointer.moved = true;
        this.pointer.lastX = e.clientX;
        this.pointer.lastY = e.clientY;

        if (this.view === "world") {
          this.worldManager.nudgeOrbit(dx, dy);
        } else if (this.view === "clock") {
          this.clockCameraOffset.targetYaw = Math.max(-0.48, Math.min(0.48, this.clockCameraOffset.targetYaw - dx * 0.0022));
          this.clockCameraOffset.targetPitch = Math.max(-0.32, Math.min(0.32, this.clockCameraOffset.targetPitch + dy * 0.002));
        }
      } else if (this.view === "clock") {
        this._updateDoorHover(e.clientX, e.clientY);
      }
    });

    window.addEventListener("pointerup", (e) => {
      const wasClick = this.pointer.down && !this.pointer.moved;
      this.pointer.down = false;
      if (wasClick && this.view === "clock" && e.target === this.canvas) {
        const hitDay = this._pickDoor(e.clientX, e.clientY);
        if (hitDay) {
          this.requestEnterWorld(hitDay);
        }
      }
    });

    this.canvas.addEventListener("wheel", (e) => {
      if (this.view === "world") {
        e.preventDefault();
        this.worldManager.zoom(e.deltaY);
      }
    }, { passive: false });

    // HUD buttons
    this.btnExplore.addEventListener("click", () => {
      this.state.exploreAll = !this.state.exploreAll;
      this._saveState();
      this._syncUI();
      this._announce(this.state.exploreAll ? "Exploration Mode enabled. All 24 doors unlocked." : "Calendar date lock restored.");
    });

    this.btnSound.addEventListener("click", () => {
      const on = this.audio.toggle();
      this.btnSound.setAttribute("aria-pressed", String(on));
      this.soundLabel.textContent = on ? "Sound: On" : "Sound: Off";
      if (on && this.view === "world" && this.activeDay) {
        this.audio.setMode("world", WORLDS_META[this.activeDay - 1].scale);
      }
      this._announce(on ? "Generative ambient audio enabled." : "Audio muted.");
    });

    this.btnDoors.addEventListener("click", () => this._toggleDrawer("doors"));
    document.getElementById("btn-doors-close").addEventListener("click", () => this._closeDrawers());

    this.btnInfo.addEventListener("click", () => this._toggleDrawer("info"));
    document.getElementById("btn-info-close").addEventListener("click", () => this._closeDrawers());

    this.btnReturnClock.addEventListener("click", () => this.returnToClock());

    this.btnWorldSpark.addEventListener("click", () => {
      if (this.view === "world" && this.activeDay) {
        this.worldManager.triggerSpark();
        this.audio.playSpark(WORLDS_META[this.activeDay - 1].scale);
      }
    });

    this.btnPrevWorld.addEventListener("click", () => {
      if (!this.activeDay) return;
      const prev = this.activeDay === 1 ? 24 : this.activeDay - 1;
      this.requestEnterWorld(prev, true);
    });

    this.btnNextWorld.addEventListener("click", () => {
      if (!this.activeDay) return;
      const next = this.activeDay === 24 ? 1 : this.activeDay + 1;
      this.requestEnterWorld(next, true);
    });

    document.getElementById("btn-unlock-now").addEventListener("click", () => {
      const targetDay = this.pendingLockedDay;
      this.lockToast.hidden = true;
      this.pendingLockedDay = null;
      this.state.exploreAll = true;
      this._saveState();
      this._syncUI();
      if (targetDay) this.enterWorld(targetDay);
    });

    document.getElementById("btn-lock-dismiss").addEventListener("click", () => {
      this.lockToast.hidden = true;
      this.pendingLockedDay = null;
    });

    this.btnSnapshot.addEventListener("click", () => this._exportStillImage());

    // Keyboard accessibility
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!this.lockToast.hidden) {
          this.lockToast.hidden = true;
        } else if (!this.doorsDrawer.hidden || !this.infoPanel.hidden) {
          this._closeDrawers();
        } else if (this.view === "world") {
          this.returnToClock();
        }
      } else if (e.key === " " && this.view === "world" && document.activeElement === document.body) {
        e.preventDefault();
        this.worldManager.triggerSpark();
        if (this.activeDay) this.audio.playSpark(WORLDS_META[this.activeDay - 1].scale);
      } else if (this.view === "world" && e.key === "ArrowRight") {
        const next = this.activeDay === 24 ? 1 : this.activeDay + 1;
        this.requestEnterWorld(next, true);
      } else if (this.view === "world" && e.key === "ArrowLeft") {
        const prev = this.activeDay === 1 ? 24 : this.activeDay - 1;
        this.requestEnterWorld(prev, true);
      }
    });
  }

  _pickDoor(clientX, clientY) {
    this.ndc.x = (clientX / window.innerWidth) * 2 - 1;
    this.ndc.y = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.clockScene.doorHitTargets, false);
    if (hits.length > 0) {
      return hits[0].object.userData.doorDay || null;
    }
    return null;
  }

  _updateDoorHover(clientX, clientY) {
    const day = this._pickDoor(clientX, clientY);
    this.hoveredDay = day;
    this.clockScene.setHoveredDoor(day);
    this.canvas.classList.toggle("door-hover", Boolean(day));

    if (day) {
      const meta = WORLDS_META[day - 1];
      const unlocked = this.isDoorUnlocked(day);
      this.tooltipNum.textContent = meta.roman;
      this.tooltipTitle.textContent = meta.title;
      this.tooltipState.textContent = unlocked
        ? (this.state.discovered.includes(day) ? "Re-enter world" : "Click to open")
        : `Dec ${day} (Locked)`;
      this.tooltip.style.left = `${Math.max(140, Math.min(window.innerWidth - 140, clientX))}px`;
      this.tooltip.style.top = `${Math.max(90, clientY)}px`;
      this.tooltip.hidden = false;
    } else {
      this.tooltip.hidden = true;
    }
  }

  requestEnterWorld(day, fromWorld = false) {
    this._closeDrawers();
    if (!this.isDoorUnlocked(day)) {
      this.pendingLockedDay = day;
      const meta = WORLDS_META[day - 1];
      this.lockToastTitle.textContent = `Door ${day}: ${meta.title}`;
      this.lockToastDesc.textContent = `Door ${day} unlocks on December ${day}. Enable Exploration Mode to open all 24 worlds immediately and enter now.`;
      this.lockToast.hidden = false;
      return;
    }
    this.enterWorld(day, fromWorld);
  }

  enterWorld(day, fromWorld = false) {
    const meta = WORLDS_META[day - 1];
    this.tooltip.hidden = true;
    this.activeDay = day;

    if (!this.state.discovered.includes(day)) {
      this.state.discovered.push(day);
      this._saveState();
      this.clockScene.markDiscovered(day);
    }

    this.audio.playDoorOpen(Boolean(meta.isFinale));
    this.audio.setMode("world", meta.scale);

    const finishEnter = () => {
      this.view = "world";
      this.appEl.dataset.view = "world";
      this.worldManager.loadWorld(day);
      this.clockScene.resetAllDoorsClosed();

      this.clockPlacard.hidden = true;
      this.worldBackWrap.hidden = false;
      this.clockHint.hidden = true;
      this.worldHud.hidden = false;

      this.worldRoman.textContent = meta.roman;
      this.worldDayLabel.textContent = `December ${meta.day}`;
      this.worldFinaleBadge.hidden = !meta.isFinale;
      this.worldTitle.textContent = meta.title;
      this.worldDesc.textContent = meta.description;
      this.worldSparkLabel.textContent = meta.sparkLabel;

      this._syncUI();
      this._announce(`Entered Door ${meta.day}: ${meta.title}`);
      requestAnimationFrame(() => {
        this.portalVeil.classList.remove("active");
      });
    };

    if (this.reducedMotion || fromWorld) {
      this.portalVeil.classList.add("active");
      setTimeout(finishEnter, this.reducedMotion ? 80 : 280);
      return;
    }

    // Cinematic camera plunge into the swinging brass door
    this.view = "transitioning";
    this.clockScene.triggerDoorOpen(day);
    const doorPos = this.clockScene.getDoorWorldPosition(day, new THREE.Vector3());
    this.transition = {
      startTime: performance.now(),
      duration: 680,
      fromPos: this.camera.position.clone(),
      toPos: new THREE.Vector3(doorPos.x, doorPos.y, doorPos.z + 1.15),
      lookTarget: doorPos.clone(),
      done: false,
      onComplete: finishEnter
    };
    setTimeout(() => {
      this.portalVeil.classList.add("active");
    }, 340);
  }

  returnToClock() {
    this._closeDrawers();
    this.portalVeil.classList.add("active");
    setTimeout(() => {
      this.worldManager.disposeCurrentWorld();
      this.view = "clock";
      this.appEl.dataset.view = "clock";
      this.activeDay = null;
      this.clockCameraOffset.targetYaw = 0;
      this.clockCameraOffset.targetPitch = 0;
      this._positionClockCamera(0, 0);

      this.clockPlacard.hidden = false;
      this.worldBackWrap.hidden = true;
      this.clockHint.hidden = false;
      this.worldHud.hidden = true;

      this.audio.setMode("clock", [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]);
      this._announce("Returned to the Astronomical Cathedral Clock.");
      requestAnimationFrame(() => {
        this.portalVeil.classList.remove("active");
      });
    }, this.reducedMotion ? 60 : 260);
  }

  _toggleDrawer(which) {
    const openingDoors = which === "doors" && this.doorsDrawer.hidden;
    const openingInfo = which === "info" && this.infoPanel.hidden;
    this._closeDrawers();
    if (openingDoors) {
      this.doorsDrawer.hidden = false;
      this.btnDoors.setAttribute("aria-expanded", "true");
    } else if (openingInfo) {
      this.infoPanel.hidden = false;
      this.btnInfo.setAttribute("aria-expanded", "true");
    }
  }

  _closeDrawers() {
    this.doorsDrawer.hidden = true;
    this.infoPanel.hidden = true;
    this.btnDoors.setAttribute("aria-expanded", "false");
    this.btnInfo.setAttribute("aria-expanded", "false");
  }

  _syncUI() {
    this.progressText.textContent = `${this.state.discovered.length} / 24`;
    this.btnExplore.setAttribute("aria-pressed", String(this.state.exploreAll));
    this.drawerModeNote.textContent = this.state.exploreAll
      ? "Exploration Mode active — all 24 miniature worlds are unlocked."
      : `Calendar lock active (Dec ${this.calendarMaxDay}). Toggle Explore All to unlock every door.`;

    // Rebuild accessible 24 Doors directory
    this.doorsList.innerHTML = "";
    WORLDS_META.forEach((meta) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "door-item-btn" + (meta.isFinale ? " is-finale" : "");
      const unlocked = this.isDoorUnlocked(meta.day);
      const discovered = this.state.discovered.includes(meta.day);

      btn.setAttribute("aria-label", `Door ${meta.day}: ${meta.title} — ${discovered ? "Discovered" : unlocked ? "Unlocked" : "Sealed"}`);

      const num = document.createElement("span");
      num.className = "door-item-num";
      num.textContent = meta.day;

      const metaBox = document.createElement("span");
      metaBox.className = "door-item-meta";
      const t = document.createElement("span");
      t.className = "door-item-title";
      t.textContent = meta.title;
      const sub = document.createElement("span");
      sub.className = "door-item-sub";
      sub.textContent = meta.subtitle;
      metaBox.append(t, sub);

      const badge = document.createElement("span");
      badge.className = "door-item-badge " + (discovered ? "discovered" : unlocked ? "open" : "sealed");
      badge.textContent = discovered ? "Visited" : unlocked ? "Open" : `Dec ${meta.day}`;

      btn.append(num, metaBox, badge);
      btn.addEventListener("click", () => this.requestEnterWorld(meta.day, this.view === "world"));
      li.appendChild(btn);
      this.doorsList.appendChild(li);
    });
  }

  _checkUrlDeepLink() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("explore") === "1") {
      this.state.exploreAll = true;
      this._syncUI();
    }
    const worldParam = parseInt(params.get("world") || "", 10);
    if (worldParam >= 1 && worldParam <= 24) {
      this.state.exploreAll = true;
      this._syncUI();
      this.enterWorld(worldParam, true);
    }
  }

  _exportStillImage() {
    const url = this.canvas.toDataURL("image/png");
    const a = document.createElement("a");
    const suffix = this.activeDay ? `world-${String(this.activeDay).padStart(2, "0")}` : "cathedral-clock";
    a.download = `impossible-advent-calendar-${suffix}.png`;
    a.href = url;
    a.click();
    this._announce("Saved still-image PNG.");
  }

  _announce(msg) {
    this.srStatus.textContent = "";
    requestAnimationFrame(() => {
      this.srStatus.textContent = msg;
    });
  }

  _animate() {
    requestAnimationFrame(this._animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (this.view === "clock") {
      this.clockScene.update(elapsed, dt, this.reducedMotion);
      this.clockCameraOffset.yaw += (this.clockCameraOffset.targetYaw - this.clockCameraOffset.yaw) * Math.min(1, dt * 6);
      this.clockCameraOffset.pitch += (this.clockCameraOffset.targetPitch - this.clockCameraOffset.pitch) * Math.min(1, dt * 6);
      const px = this.reducedMotion ? 0 : this.pointer.x * 0.1;
      const py = this.reducedMotion ? 0 : this.pointer.y * 0.07;
      this._positionClockCamera(this.clockCameraOffset.yaw + px, this.clockCameraOffset.pitch + py);
      this.renderer.render(this.clockScene.scene, this.camera);
    } else if (this.view === "transitioning" && this.transition) {
      this.clockScene.update(elapsed, dt, this.reducedMotion);
      const p = Math.min(1, (performance.now() - this.transition.startTime) / this.transition.duration);
      const ease = 1 - Math.pow(1 - p, 3);
      this.camera.position.lerpVectors(this.transition.fromPos, this.transition.toPos, ease);
      this.camera.lookAt(this.transition.lookTarget);
      this.renderer.render(this.clockScene.scene, this.camera);
      if (p >= 1 && !this.transition.done) {
        this.transition.done = true;
        const cb = this.transition.onComplete;
        this.transition = null;
        cb();
      }
    } else if (this.view === "world") {
      this.worldManager.update(
        elapsed,
        dt,
        this.camera,
        this.reducedMotion ? 0 : this.pointer.x,
        this.reducedMotion ? 0 : this.pointer.y,
        this.reducedMotion
      );
      this.renderer.render(this.worldManager.scene, this.camera);
    }
  }
}

window.__IMPOSSIBLE_ADVENT__ = {
  credit: MODEL_CREDIT,
  app: new ImpossibleAdventApp()
};
