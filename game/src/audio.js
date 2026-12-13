// Tiny synthesized sound: no audio files, just oscillators shaped into card snaps,
// bell tolls and tide-wash. Starts on the first user gesture, as browsers require.
window.TB = window.TB || {};
(function () {
  "use strict";
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain || 0.12, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, filterFreq, delay) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq || 900;
    const amp = ac.createGain();
    amp.gain.value = gain || 0.1;
    src.connect(filter).connect(amp).connect(ac.destination);
    src.start(t0);
  }

  const sfx = {
    card() { noise(0.12, 0.07, 2400); tone(660, 0.09, "triangle", 0.05, 880); },
    draw() { noise(0.09, 0.045, 1800); },
    hit() { noise(0.16, 0.16, 420); tone(150, 0.18, "sawtooth", 0.1, 60); },
    bigHit() { noise(0.3, 0.22, 300); tone(98, 0.4, "sawtooth", 0.14, 45); tone(196, 0.3, "square", 0.05, 70, 0.02); },
    block() { tone(320, 0.14, "triangle", 0.1, 240); noise(0.08, 0.05, 1100); },
    hurt() { tone(220, 0.22, "sawtooth", 0.11, 110); },
    heal() { tone(523, 0.25, "sine", 0.08); tone(784, 0.35, "sine", 0.08, null, 0.12); },
    coin() { tone(1320, 0.1, "square", 0.045); tone(1760, 0.16, "square", 0.045, null, 0.07); },
    bell() { tone(174, 1.6, "sine", 0.16); tone(261, 1.2, "sine", 0.08, null, 0.01); tone(349, 0.9, "sine", 0.05, null, 0.02); },
    resonance() { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.32, "triangle", 0.09, null, i * 0.07)); },
    turn() { noise(0.35, 0.05, 600); tone(392, 0.18, "sine", 0.05, 523); },
    victory() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, "triangle", 0.1, null, i * 0.13)); },
    defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.7, "sine", 0.1, null, i * 0.22)); },
    ui() { tone(740, 0.06, "triangle", 0.04, 920); },
  };

  TB.sfx = sfx;
  TB.setMuted = (value) => { muted = !!value; };
  TB.isMuted = () => muted;
})();
