// Tiny WebAudio sound kit: whistle, kick thump, goal cheer chord and a soft
// click for passes. Everything is synthesised, so the game needs no audio
// files and stays silent until the first user gesture unlocks the context.

export function createAudio() {
  let ctx = null;
  function ensure() {
    if (ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type, gain) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime + start);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + dur + 0.02);
  }
  function noise(start, dur, gain) {
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const amp = ac.createGain();
    amp.gain.value = gain;
    src.connect(amp).connect(ac.destination);
    src.start(ac.currentTime + start);
  }
  return {
    unlock() { ensure(); },
    kick() { noise(0, 0.08, 0.25); tone(120, 0, 0.08, 'sine', 0.2); },
    pass() { tone(340, 0, 0.06, 'triangle', 0.08); },
    whistle(times) {
      for (let i = 0; i < times; i += 1) tone(2350, i * 0.22, 0.16, 'square', 0.05);
    },
    goal() {
      tone(523, 0, 0.16, 'triangle', 0.16);
      tone(659, 0.12, 0.16, 'triangle', 0.16);
      tone(784, 0.24, 0.3, 'triangle', 0.18);
      noise(0, 0.5, 0.06);
    },
    bounce() { tone(180, 0, 0.05, 'sine', 0.1); },
  };
}
