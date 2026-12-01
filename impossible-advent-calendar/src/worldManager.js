import * as THREE from "../vendor/three.module.min.js";
import { createGlowSpriteTexture } from "./materials.js";
import { buildWorld1to8 } from "./worlds/worlds1to8.js";
import { buildWorld9to16 } from "./worlds/worlds9to16.js";
import { buildWorld17to24 } from "./worlds/worlds17to24.js";

export class WorldManager {
  constructor(envMap) {
    this.envMap = envMap;
    this.scene = new THREE.Scene();
    this.scene.environment = envMap;

    this.worldRoot = null;
    this.activeDay = null;
    this.updater = null;
    this.sparkEnergy = 0;
    this.sharedGlowSprite = createGlowSpriteTexture("#ffffff", "rgba(180,220,255,0)");
    this.sharedWarmSprite = createGlowSpriteTexture("#fff2cc", "rgba(255,175,80,0)");

    // Orbit camera state for world inspection
    this.orbit = {
      theta: 0.25,
      phi: 1.24,
      radius: 11.5,
      targetTheta: 0.25,
      targetPhi: 1.24,
      targetRadius: 11.5,
      lookAt: new THREE.Vector3(0, 0.4, 0)
    };
  }

  loadWorld(day) {
    this.disposeCurrentWorld();
    this.activeDay = day;
    this.sparkEnergy = 0.65; // Gentle arrival flourish

    this.worldRoot = new THREE.Group();
    this.scene.add(this.worldRoot);
    this.scene.background = new THREE.Color(0x050b1a);
    this.scene.fog = new THREE.FogExp2(0x050b1a, 0.028);

    const ctx = {
      scene: this.scene,
      root: this.worldRoot,
      envMap: this.envMap,
      glowSprite: this.sharedGlowSprite,
      warmSprite: this.sharedWarmSprite,
      setCamera: (radius = 11.5, phi = 1.22, theta = 0.25, lookY = 0.4) => {
        this.orbit.radius = this.orbit.targetRadius = radius;
        this.orbit.phi = this.orbit.targetPhi = phi;
        this.orbit.theta = this.orbit.targetTheta = theta;
        this.orbit.lookAt.set(0, lookY, 0);
      }
    };

    let result = null;
    if (day >= 1 && day <= 8) {
      result = buildWorld1to8(day, ctx);
    } else if (day >= 9 && day <= 16) {
      result = buildWorld9to16(day, ctx);
    } else {
      result = buildWorld17to24(day, ctx);
    }

    this.updater = result && typeof result.update === "function" ? result.update : null;
  }

  triggerSpark() {
    this.sparkEnergy = 1.65;
  }

  nudgeOrbit(dx, dy) {
    this.orbit.targetTheta -= dx * 0.0065;
    this.orbit.targetPhi = Math.max(0.42, Math.min(1.68, this.orbit.targetPhi - dy * 0.0055));
  }

  zoom(deltaY) {
    const minR = this.activeDay === 24 ? 7.5 : 5.5;
    const maxR = this.activeDay === 24 ? 22 : 18;
    this.orbit.targetRadius = Math.max(minR, Math.min(maxR, this.orbit.targetRadius + deltaY * 0.008));
  }

  update(time, dt, camera, parallaxX, parallaxY, reducedMotion = false) {
    const motion = reducedMotion ? 0.14 : 1.0;

    // Gentle auto-orbit drift when not reduced motion
    if (!reducedMotion) {
      this.orbit.targetTheta += dt * (this.activeDay === 24 ? 0.095 : 0.075);
    }

    this.orbit.theta += (this.orbit.targetTheta - this.orbit.theta) * Math.min(1, dt * 6);
    this.orbit.phi += (this.orbit.targetPhi - this.orbit.phi) * Math.min(1, dt * 6);
    this.orbit.radius += (this.orbit.targetRadius - this.orbit.radius) * Math.min(1, dt * 6);

    const theta = this.orbit.theta + parallaxX * 0.14;
    const phi = Math.max(0.35, Math.min(1.75, this.orbit.phi + parallaxY * 0.08));
    const r = this.orbit.radius;

    camera.position.set(
      this.orbit.lookAt.x + r * Math.sin(phi) * Math.sin(theta),
      this.orbit.lookAt.y + r * Math.cos(phi),
      this.orbit.lookAt.z + r * Math.sin(phi) * Math.cos(theta)
    );
    camera.lookAt(this.orbit.lookAt);

    this.sparkEnergy = Math.max(0, this.sparkEnergy - dt * 0.85);

    if (this.updater) {
      this.updater(time, dt, this.sparkEnergy, motion);
    }
  }

  disposeCurrentWorld() {
    if (!this.worldRoot) return;
    this.worldRoot.traverse((obj) => {
      if (obj.geometry) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map && m.map !== this.sharedGlowSprite && m.map !== this.sharedWarmSprite) {
            m.map.dispose();
          }
          m.dispose();
        });
      }
    });
    this.scene.remove(this.worldRoot);
    this.worldRoot = null;
    this.updater = null;
  }
}
