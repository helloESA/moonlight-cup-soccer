// sound.js — every sound is synthesized live with WebAudio: the referee's
// whistle, boot thumps, tackle thuds, post clangs and the crowd's roar.
// No audio files, no network: oscillators and shaped noise only.

function createSoundEngine() {
  let audioContext = null;

  function ensureContext() {
    if (audioContext) {
      if (audioContext.state === 'suspended') audioContext.resume();
      return audioContext;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
    return audioContext;
  }

  function tone(freqStart, freqEnd, duration, type, gainPeak, when) {
    const ctx = ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(gainPeak, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noiseBurst(duration, gainPeak, filterFreq, when) {
    const ctx = ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + (when || 0);
    const frames = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t0);
  }

  return {
    unlockAudio() { ensureContext(); },
    whistle(times) {
      for (let i = 0; i < (times || 1); i++) {
        tone(2350, 2100, 0.16, 'square', 0.05, i * 0.22);
        tone(2450, 2200, 0.16, 'square', 0.03, i * 0.22);
      }
    },
    kickThump(strength) {
      tone(150, 55, 0.13, 'sine', 0.24 * (strength || 1), 0);
      noiseBurst(0.06, 0.08, 900, 0);
    },
    tackleThud() {
      tone(110, 45, 0.16, 'triangle', 0.22, 0);
      noiseBurst(0.09, 0.10, 500, 0);
    },
    postClang() {
      tone(1560, 1480, 0.35, 'triangle', 0.10, 0);
      tone(2090, 1980, 0.22, 'sine', 0.05, 0);
    },
    crowdCheer() {
      noiseBurst(1.4, 0.20, 700, 0);
      noiseBurst(1.1, 0.14, 1100, 0.15);
      tone(392, 392, 0.5, 'sawtooth', 0.015, 0.05);
      tone(494, 494, 0.5, 'sawtooth', 0.015, 0.2);
      tone(587, 587, 0.7, 'sawtooth', 0.015, 0.35);
    },
    crowdGroan() {
      noiseBurst(0.7, 0.10, 420, 0);
      tone(220, 160, 0.6, 'sawtooth', 0.02, 0);
    },
  };
}

MoonlightCup.sound = createSoundEngine();
