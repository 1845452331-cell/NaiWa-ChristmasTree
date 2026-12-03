// Crystalline Web Audio Music Box & Custom Audio Reactive Engine

const NOTE_FREQ = {
  G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00
};

// Gentle Music-Box arrangement of "Silent Night" + "We Wish You a Merry Christmas"
// Each entry: [melodyNote, bassNote, beats]
const MELODY_SCORE = [
  ['G4', 'C4', 1.5], ['A4', null, 0.5], ['G4', 'E4', 1.0], ['E4', 'C4', 3.0],
  ['G4', 'C4', 1.5], ['A4', null, 0.5], ['G4', 'E4', 1.0], ['E4', 'C4', 3.0],
  ['D5', 'G3', 2.0], ['D5', 'B3', 1.0], ['B4', 'G3', 3.0],
  ['C5', 'C4', 2.0], ['C5', 'E4', 1.0], ['G4', 'C4', 3.0],
  ['A4', 'F4', 2.0], ['A4', 'C4', 1.0], ['C5', 'F4', 1.5], ['B4', null, 0.5], ['A4', 'C4', 1.0],
  ['G4', 'C4', 1.5], ['A4', null, 0.5], ['G4', 'E4', 1.0], ['E4', 'C4', 3.0],
  ['D5', 'G3', 2.0], ['D5', 'B3', 1.0], ['F5', 'G3', 1.5], ['D5', null, 0.5], ['B4', 'G3', 1.0],
  ['C5', 'C4', 3.0], ['E5', 'G4', 3.0],
  ['C5', 'C4', 1.0], ['G4', 'E4', 1.0], ['E4', 'C4', 1.0], ['G4', 'G3', 1.5], ['F4', null, 0.5], ['D4', 'B3', 1.0],
  ['C4', 'C4', 4.5]
];

export function createMusicBox() {
  let ctx = null;
  let masterGain = null;
  let analyser = null;
  let freqData = null;
  let isPlaying = false;
  let timerId = null;
  let stepIndex = 0;
  let smoothedEnergy = 0;

  let customAudioEl = null;
  let customSourceNode = null;
  let usingCustomAudio = false;

  function ensureContext() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.42;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.86;
    freqData = new Uint8Array(analyser.frequencyBinCount);

    // Algorithmic soft winter-hall reverb
    const convolver = ctx.createConvolver();
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * 2.1);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const chData = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        chData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.8) * 0.35;
      }
    }
    convolver.buffer = impulse;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.72;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.45;

    masterGain.connect(dryGain);
    masterGain.connect(convolver);
    convolver.connect(wetGain);

    dryGain.connect(analyser);
    wetGain.connect(analyser);
    analyser.connect(ctx.destination);
  }

  function pluckTine(freq, volume = 0.22, duration = 2.1) {
    if (!ctx || !freq) return;
    const now = ctx.currentTime;

    // Fundamental sine + gentle celesta bell overtone
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    const env1 = ctx.createGain();
    env1.gain.setValueAtTime(0.0001, now);
    env1.gain.linearRampToValueAtTime(volume, now + 0.014);
    env1.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    const env2 = ctx.createGain();
    env2.gain.setValueAtTime(0.0001, now);
    env2.gain.linearRampToValueAtTime(volume * 0.16, now + 0.008);
    env2.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.45);

    osc1.connect(env1);
    osc2.connect(env2);
    env1.connect(masterGain);
    env2.connect(masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration * 0.5);
  }

  function scheduleNextStep() {
    if (!isPlaying || usingCustomAudio) return;
    const [mel, bass, beats] = MELODY_SCORE[stepIndex % MELODY_SCORE.length];
    stepIndex++;

    if (mel && NOTE_FREQ[mel]) {
      pluckTine(NOTE_FREQ[mel], 0.24, 2.3);
      // Soft high celesta shimmer octave
      pluckTine(NOTE_FREQ[mel] * 2, 0.05, 1.2);
    }
    if (bass && NOTE_FREQ[bass]) {
      pluckTine(NOTE_FREQ[bass], 0.14, 2.6);
    }

    const beatMs = 540; // ~111 eighth-ish gentle waltz pulse
    timerId = window.setTimeout(scheduleNextStep, beats * beatMs);
  }

  async function toggle() {
    ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    isPlaying = !isPlaying;

    if (isPlaying) {
      if (usingCustomAudio && customAudioEl) {
        await customAudioEl.play().catch(() => {});
      } else {
        clearTimeout(timerId);
        scheduleNextStep();
      }
    } else {
      clearTimeout(timerId);
      if (customAudioEl) customAudioEl.pause();
    }
    return isPlaying;
  }

  async function loadCustomFile(file) {
    ensureContext();
    if (ctx.state === 'suspended') await ctx.resume();
    clearTimeout(timerId);

    if (customAudioEl) {
      customAudioEl.pause();
      URL.revokeObjectURL(customAudioEl.src);
    }
    customAudioEl = new Audio(URL.createObjectURL(file));
    customAudioEl.loop = true;
    customSourceNode = ctx.createMediaElementSource(customAudioEl);
    customSourceNode.connect(masterGain);
    usingCustomAudio = true;
    isPlaying = true;
    await customAudioEl.play();
    return true;
  }

  function playWishChime() {
    ensureContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      setTimeout(() => pluckTine(f, 0.16, 1.8), i * 85);
    });
  }

  function playFlipTick() {
    ensureContext();
    if (ctx.state === 'suspended') return;
    pluckTine(659.25, 0.09, 0.65);
  }

  function playScatterShimmer(expanding = true) {
    ensureContext();
    if (ctx.state === 'suspended') return;
    const scale = expanding
      ? [392.0, 493.88, 587.33, 783.99, 987.77]
      : [783.99, 659.25, 523.25, 392.0];
    scale.forEach((f, idx) => {
      setTimeout(() => pluckTine(f, 0.08, 1.4), idx * 65);
    });
  }

  function getEnergy() {
    if (!analyser || !isPlaying) {
      smoothedEnergy *= 0.92;
      return smoothedEnergy;
    }
    analyser.getByteFrequencyData(freqData);
    let sum = 0;
    const bins = 24;
    for (let i = 1; i <= bins; i++) {
      sum += freqData[i];
    }
    const raw = Math.min(1.0, (sum / (bins * 255)) * 2.6);
    smoothedEnergy += (raw - smoothedEnergy) * 0.12;
    return smoothedEnergy;
  }

  function playTone(freq = 659.25, volume = 0.10, duration = 0.65) {
    ensureContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    pluckTine(freq, volume, duration);
  }

  return {
    toggle,
    loadCustomFile,
    playWishChime,
    playFlipTick,
    playScatterShimmer,
    playTone,
    getEnergy,
    getIsPlaying: () => isPlaying
  };
}
