// Skyhold's sounds: every one is synthesised on the spot with oscillators and noise, so the game
// ships no audio files and loads nothing over the network. A short pop when a block breaks, a
// warmer knock when one is set, a falling chime when a ledge lets go, and so on.

export function createAudio() {
  let ctx = null;
  let noiseBuffer = null;
  let master = null;

  function wake() {
    try {
      return open();
    } catch {
      // A browser with no audio device still plays the game, silently.
      return null;
    }
  }

  function open() {
    if (ctx === null) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      ctx = new Audio();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      const length = Math.floor(ctx.sampleRate * 0.4);
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, o) {
    const { to = freq, dur = 0.16, type = 'sine', gain = 0.2, delay = 0, attack = 0.004 } = o ?? {};
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp);
    amp.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(o) {
    const { dur = 0.1, gain = 0.12, freq = 1200, q = 1, delay = 0, type = 'bandpass' } = o ?? {};
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  const sounds = {
    break() {
      noise({ dur: 0.09, gain: 0.16, freq: 1800, q: 0.8 });
      tone(520, { to: 190, dur: 0.12, type: 'square', gain: 0.09 });
    },
    place() {
      noise({ dur: 0.06, gain: 0.1, freq: 700, q: 1.4 });
      tone(190, { to: 110, dur: 0.11, type: 'triangle', gain: 0.16 });
    },
    detach() {
      tone(330, { to: 620, dur: 0.3, type: 'sine', gain: 0.1 });
      noise({ dur: 0.34, gain: 0.07, freq: 900, q: 0.7 });
    },
    crumble() {
      noise({ dur: 0.22, gain: 0.1, freq: 420, q: 0.5 });
      tone(240, { to: 120, dur: 0.3, type: 'triangle', gain: 0.08 });
    },
    deny() {
      tone(150, { to: 110, dur: 0.1, type: 'square', gain: 0.06 });
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => tone(f, { dur: 0.42, type: 'triangle', gain: 0.13, delay: i * 0.11 }));
      tone(1567.98, { dur: 0.9, type: 'sine', gain: 0.07, delay: 0.44 });
      noise({ dur: 0.5, gain: 0.05, freq: 3200, q: 0.6, delay: 0.3 });
    },
    lose() {
      [392, 311.13, 233.08, 155.56].forEach((f, i) => tone(f, { dur: 0.5, type: 'sine', gain: 0.1, delay: i * 0.13 }));
      noise({ dur: 0.7, gain: 0.05, freq: 500, q: 0.4 });
    },
  };

  return {
    wake,
    play(name) {
      if (wake() === null) return;
      const sound = sounds[name];
      if (sound) sound();
    },
  };
}
