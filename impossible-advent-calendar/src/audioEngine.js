/**
 * Generative Web Audio engine for The Impossible Advent Calendar.
 * Remains completely silent until explicitly enabled by user interaction.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.padGain = null;
    this.padOscs = [];
    this.enabled = false;
    this.mode = "clock"; // 'clock' | 'world'
    this.currentScale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    this.stepTimer = null;
    this.stepIndex = 0;
  }

  toggle() {
    if (this.enabled) {
      this.disable();
      return false;
    }
    this.enable();
    return true;
  }

  enable() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.master.connect(this.ctx.destination);
      this._buildCathedralPad();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    this.enabled = true;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.32, now, 0.35);
    this._startSequencer();
  }

  disable() {
    this.enabled = false;
    if (this.stepTimer) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.0001, now, 0.2);
    }
  }

  _buildCathedralPad() {
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 640;
    filter.Q.value = 1.2;

    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = 0.24;

    filter.connect(this.padGain);
    this.padGain.connect(this.master);

    const freqs = [130.81, 196.0, 261.63, 329.63]; // Warm C cathedral fifth/tenth
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? "triangle" : "sine";
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4.5;
      const g = this.ctx.createGain();
      g.gain.value = idx === 0 ? 0.32 : 0.18;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      this.padOscs.push(osc);
    });
  }

  setMode(mode, scale = null) {
    this.mode = mode;
    if (Array.isArray(scale) && scale.length > 0) {
      this.currentScale = scale;
      // Gently retune cathedral pad root to harmonize with world
      if (this.ctx && this.padOscs.length >= 4) {
        const now = this.ctx.currentTime;
        const base = scale[0] * 0.25;
        this.padOscs[0].frequency.setTargetAtTime(base, now, 0.6);
        this.padOscs[1].frequency.setTargetAtTime(base * 1.5, now, 0.6);
        this.padOscs[2].frequency.setTargetAtTime(base * 2.0, now, 0.6);
        this.padOscs[3].frequency.setTargetAtTime(scale[2] * 0.5, now, 0.6);
      }
    }
  }

  _startSequencer() {
    if (this.stepTimer) clearInterval(this.stepTimer);
    this.stepTimer = setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;
      this.stepIndex++;
      if (this.mode === "clock") {
        this._playClockTick(this.stepIndex % 2 === 0);
        if (this.stepIndex % 4 === 0) {
          const note = this.currentScale[this.stepIndex % this.currentScale.length];
          this._playCelesta(note, 0.08, 1.4);
        }
      } else {
        // Gentle world celesta arpeggio
        if (this.stepIndex % 2 === 0) {
          const idx = (this.stepIndex / 2 + Math.floor(Math.random() * 2)) % this.currentScale.length;
          this._playCelesta(this.currentScale[Math.floor(idx)], 0.1, 1.8);
        }
      }
    }, 680);
  }

  _playClockTick(accent) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(accent ? 1680 : 1320, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.025);
    gain.gain.setValueAtTime(accent ? 0.045 : 0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  _playCelesta(freq, peak = 0.12, duration = 1.6) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2.0, now);

    const ovGain = this.ctx.createGain();
    ovGain.gain.value = 0.22;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(ovGain);
    ovGain.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.05);
    overtone.stop(now + duration + 0.05);
  }

  playDoorOpen(isFinale = false) {
    if (!this.enabled || !this.ctx) return;
    const chord = isFinale
      ? [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5]
      : [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      setTimeout(() => {
        if (this.enabled && this.ctx) this._playCelesta(f, isFinale ? 0.14 : 0.11, isFinale ? 2.8 : 1.9);
      }, i * 75);
    });
  }

  playSpark(scale = this.currentScale) {
    if (!this.enabled || !this.ctx) return;
    scale.slice(0, 5).forEach((f, i) => {
      setTimeout(() => {
        if (this.enabled && this.ctx) this._playCelesta(f * (i > 2 ? 1.5 : 1), 0.12, 2.0);
      }, i * 65);
    });
  }
}
