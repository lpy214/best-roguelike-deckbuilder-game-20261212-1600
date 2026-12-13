// Seeded randomness: every run is reproducible from its seed, shown on the title screen.
window.TB = window.TB || {};
(function () {
  "use strict";

  function hashSeed(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // mulberry32: tiny, fast, good enough for shuffling a deck.
  function makeRng(seedText) {
    let state = hashSeed(String(seedText)) || 1;
    function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next,
      range(min, max) { return min + Math.floor(next() * (max - min + 1)); },
      pick(list) { return list[Math.floor(next() * list.length)]; },
      chance(p) { return next() < p; },
      shuffle(list) {
        const out = list.slice();
        for (let i = out.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          [out[i], out[j]] = [out[j], out[i]];
        }
        return out;
      },
      sample(list, count) { return this.shuffle(list).slice(0, count); },
    };
  }

  function randomSeed() {
    const words = ["brine", "lantern", "undertow", "bell", "gull", "kelp", "harbour", "cinder", "squall", "mooring"];
    const pick = () => words[Math.floor(Math.random() * words.length)];
    return pick() + "-" + pick() + "-" + Math.floor(100 + Math.random() * 900);
  }

  TB.makeRng = makeRng;
  TB.randomSeed = randomSeed;
})();
