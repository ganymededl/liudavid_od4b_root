/**
 * Procedural Web Audio API Holiday Chamber Soundscape
 * Strictly user-initiated and smoothly muteable.
 * Generates:
 *  - Original winter celesta / music-box nocturne in D major / B minor
 *  - Warm low-passed chamber string pad
 *  - Soft filtered winter wind ambience
 *  - Tactile SFX for snow swirl, Empire State crown, Rockefeller tree, Harbor ferry, and Winter Wish
 */
export function createHolidayAudio() {
  let ctx = null;
  let masterGain = null;
  let delayNode = null;
  let delayFeedback = null;
  let windGain = null;
  let padGain = null;
  let padOscs = [];
  let isPlaying = false;
  let stepTimer = null;
  let stepIndex = 0;

  // Original gentle winter nocturne motif (MIDI note numbers, D major / B minor / G maj7 / A9)
  const MELODY_SEQ = [
    74, 78, 81, 86, 85, 81, 78, 74, // D5 F#5 A5 D6 C#6 A5 F#5 D5
    71, 74, 78, 83, 81, 78, 74, 71, // B4 D5 F#5 B5 A5 F#5 D5 B4
    67, 71, 74, 78, 81, 78, 74, 71, // G4 B4 D5 F#5 A5 F#5 D5 B4
    69, 73, 76, 81, 79, 76, 73, 69, // A4 C#5 E5 A5 G5 E5 C#5 A4
  ];

  const BASS_CHORDS = [
    [50, 57, 62], // D
    [47, 54, 59], // Bm
    [43, 50, 55], // G
    [45, 52, 57], // A
  ];

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    // Subtle stereo-like warm cathedral echo
    delayNode = ctx.createDelay(1.2);
    delayNode.delayTime.value = 0.36;
    delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.34;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2400;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(masterGain);

    // Soft winter wind ambience (filtered pink-ish noise)
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.4;
    }
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 460;
    windFilter.Q.value = 1.6;

    windGain = ctx.createGain();
    windGain.gain.value = 0.05;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    windSrc.start();

    // Lush warm chamber string pad (3 detuned triangles through lowpass)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 680;
    padGain = ctx.createGain();
    padGain.gain.value = 0.065;
    padFilter.connect(padGain);
    padGain.connect(masterGain);

    padOscs = [50, 57, 62].map((midi, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(midi);
      osc.detune.value = (idx - 1) * 4.5;
      osc.connect(padFilter);
      osc.start();
      return osc;
    });

    return true;
  }

  /**
   * Plays a delicate celesta / crystal music-box note.
   */
  function playCelestaNote(midi, velocity = 0.12, duration = 2.4, when = 0) {
    if (!ctx || !isPlaying) return;
    const now = ctx.currentTime + when;
    const freq = midiToFreq(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    // Soft bell overtone (2x + tiny crystal detune)
    osc2.frequency.setValueAtTime(freq * 2.002, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(velocity * 0.24, now);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.42);

    osc1.connect(env);
    osc2.connect(overGain);
    overGain.connect(env);

    env.connect(masterGain);
    env.connect(delayNode);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  function scheduleNextStep() {
    if (!isPlaying || !ctx) return;

    const note = MELODY_SEQ[stepIndex % MELODY_SEQ.length];
    const bar = Math.floor((stepIndex % MELODY_SEQ.length) / 8);

    // Update warm string pad chord smoothly every 8 notes
    if (stepIndex % 8 === 0) {
      const chord = BASS_CHORDS[bar];
      const now = ctx.currentTime;
      padOscs.forEach((osc, i) => {
        osc.frequency.setTargetAtTime(midiToFreq(chord[i]), now, 0.35);
      });
    }

    // Slight human rubato velocity
    const vel = (stepIndex % 4 === 0 ? 0.115 : 0.082) + Math.random() * 0.015;
    playCelestaNote(note, vel, 2.5);

    stepIndex++;
    stepTimer = window.setTimeout(scheduleNextStep, 640);
  }

  async function toggle() {
    if (!ensureContext()) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const now = ctx.currentTime;
    if (!isPlaying) {
      isPlaying = true;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(0.62, now + 0.9);
      scheduleNextStep();
    } else {
      isPlaying = false;
      if (stepTimer) {
        clearTimeout(stepTimer);
        stepTimer = null;
      }
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
    }
    return isPlaying;
  }

  function playSwirlEffect() {
    if (!isPlaying || !ctx) return;
    // Sparkling ascending crystal dust chimes + gentle wind swell
    const notes = [81, 86, 88, 90, 93];
    notes.forEach((n, idx) => {
      playCelestaNote(n, 0.06, 1.4, idx * 0.075);
    });
    const now = ctx.currentTime;
    windGain.gain.cancelScheduledValues(now);
    windGain.gain.setValueAtTime(windGain.gain.value, now);
    windGain.gain.linearRampToValueAtTime(0.14, now + 0.35);
    windGain.gain.linearRampToValueAtTime(0.05, now + 2.4);
  }

  function playEmpireChime() {
    if (!isPlaying || !ctx) return;
    [74, 78, 81, 86].forEach((n, i) => playCelestaNote(n, 0.085, 2.6, i * 0.06));
  }

  function playTreeSparkle() {
    if (!isPlaying || !ctx) return;
    [78, 81, 83, 86, 90, 93].forEach((n, i) => playCelestaNote(n, 0.075, 1.8, i * 0.055));
  }

  function playHarborBell() {
    if (!isPlaying || !ctx) return;
    // Soft warm distant brass horn + ship bell
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(146.83, now); // D3
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 340;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
    osc.connect(filt);
    filt.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 2.2);
    playCelestaNote(86, 0.07, 1.8, 0.22);
  }

  function playWishGlissando() {
    if (!isPlaying || !ctx) return;
    const harp = [74, 76, 78, 81, 83, 86, 88, 90, 93];
    harp.forEach((n, i) => playCelestaNote(n, 0.065, 2.1, i * 0.05));
  }

  return {
    toggle,
    isPlaying: () => isPlaying,
    playSwirlEffect,
    playEmpireChime,
    playTreeSparkle,
    playHarborBell,
    playWishGlissando,
  };
}
