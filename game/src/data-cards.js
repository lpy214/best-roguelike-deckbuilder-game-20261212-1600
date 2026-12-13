// The card pool. Three suits — Salt (control), Ember (damage), Gale (tempo) — and a tide that
// turns every round: Flood favours attacks, Ebb favours guarding. Playing three cards of one
// suit in a single turn triggers that suit's Resonance (see engine.js).
window.TB = window.TB || {};
(function () {
  "use strict";

  // fx keys the engine understands: dmg, hits, block, draw, energy, brine (damage each turn,
  // then fades by 1), weak (foe attacks weaker), exposed (foe takes +50%), might (your attacks
  // hit harder), heal, aoe, exhaust, retainBlock, power.
  const CARDS = [
    // ---- starter deck ----
    { id: "saltlash", name: "Saltlash", suit: "salt", type: "attack", rarity: "starter", cost: 1, target: true,
      text: "Deal <b>6</b> damage.", fx: { dmg: 6 }, up: { text: "Deal <b>9</b> damage.", fx: { dmg: 9 } } },
    { id: "driftguard", name: "Driftguard", suit: "salt", type: "skill", rarity: "starter", cost: 1,
      text: "Gain <b>5</b> Block.", fx: { block: 5 }, up: { text: "Gain <b>8</b> Block.", fx: { block: 8 } } },
    { id: "emberjab", name: "Ember Jab", suit: "ember", type: "attack", rarity: "starter", cost: 1, target: true,
      text: "Deal <b>5</b> damage. <span class='kw'>Flood:</span> +3.", fx: { dmg: 5, floodDmg: 3 },
      up: { text: "Deal <b>7</b> damage. <span class='kw'>Flood:</span> +4.", fx: { dmg: 7, floodDmg: 4 } } },
    { id: "guststep", name: "Guststep", suit: "gale", type: "skill", rarity: "starter", cost: 1,
      text: "Gain <b>4</b> Block. Draw <b>1</b> card.", fx: { block: 4, draw: 1 },
      up: { text: "Gain <b>6</b> Block. Draw <b>1</b> card.", fx: { block: 6, draw: 1 } } },

    // ---- salt: brine, weakening, patience ----
    { id: "brine-needle", name: "Brine Needle", suit: "salt", type: "attack", rarity: "common", cost: 1, target: true,
      text: "Deal <b>4</b> damage. Apply <b>3</b> <span class='kw'>Brine</span>.", fx: { dmg: 4, brine: 3 },
      up: { text: "Deal <b>5</b> damage. Apply <b>5</b> <span class='kw'>Brine</span>.", fx: { dmg: 5, brine: 5 } } },
    { id: "low-tide-wall", name: "Low-Tide Wall", suit: "salt", type: "skill", rarity: "common", cost: 2,
      text: "Gain <b>11</b> Block. <span class='kw'>Ebb:</span> +5 Block.", fx: { block: 11, ebbBlock: 5 },
      up: { text: "Gain <b>14</b> Block. <span class='kw'>Ebb:</span> +6 Block.", fx: { block: 14, ebbBlock: 6 } } },
    { id: "undertow", name: "Undertow", suit: "salt", type: "skill", rarity: "common", cost: 1, target: true,
      text: "Apply <b>2</b> <span class='kw'>Weak</span>. Draw <b>1</b> card.", fx: { weak: 2, draw: 1 },
      up: { text: "Apply <b>3</b> <span class='kw'>Weak</span>. Draw <b>1</b> card.", fx: { weak: 3, draw: 1 } } },
    { id: "salt-in-wound", name: "Salt in the Wound", suit: "salt", type: "attack", rarity: "uncommon", cost: 1, target: true,
      text: "Deal damage equal to <b>twice</b> the foe's <span class='kw'>Brine</span>, then apply <b>2</b> Brine.",
      fx: { brineBurst: 2, brine: 2 },
      up: { text: "Deal damage equal to <b>three times</b> the foe's <span class='kw'>Brine</span>, then apply <b>2</b> Brine.",
        fx: { brineBurst: 3, brine: 2 } } },
    { id: "barnacle-shell", name: "Barnacle Shell", suit: "salt", type: "power", rarity: "uncommon", cost: 2,
      text: "<span class='kw'>Power.</span> At the start of your turn, gain <b>3</b> Block.", fx: { power: "shell", powerAmt: 3 },
      up: { text: "<span class='kw'>Power.</span> At the start of your turn, gain <b>5</b> Block.", fx: { power: "shell", powerAmt: 5 } } },
    { id: "drowning-psalm", name: "Drowning Psalm", suit: "salt", type: "skill", rarity: "rare", cost: 2,
      text: "Apply <b>6</b> <span class='kw'>Brine</span> to <b>ALL</b> foes. <span class='kw'>Exhaust.</span>",
      fx: { aoeBrine: 6, exhaust: true },
      up: { text: "Apply <b>9</b> <span class='kw'>Brine</span> to <b>ALL</b> foes. <span class='kw'>Exhaust.</span>",
        fx: { aoeBrine: 9, exhaust: true } } },
    { id: "still-water", name: "Still Water", suit: "salt", type: "skill", rarity: "uncommon", cost: 1,
      text: "Heal <b>4</b>. <span class='kw'>Ebb:</span> heal <b>4</b> more. <span class='kw'>Exhaust.</span>",
      fx: { heal: 4, ebbHeal: 4, exhaust: true },
      up: { text: "Heal <b>6</b>. <span class='kw'>Ebb:</span> heal <b>5</b> more. <span class='kw'>Exhaust.</span>",
        fx: { heal: 6, ebbHeal: 5, exhaust: true } } },
    { id: "anchor-drop", name: "Anchor Drop", suit: "salt", type: "attack", rarity: "uncommon", cost: 2, target: true,
      text: "Deal <b>13</b> damage. Apply <b>1</b> <span class='kw'>Weak</span>.", fx: { dmg: 13, weak: 1 },
      up: { text: "Deal <b>17</b> damage. Apply <b>2</b> <span class='kw'>Weak</span>.", fx: { dmg: 17, weak: 2 } } },

    // ---- ember: raw damage, might, finishing blows ----
    { id: "cinder-arc", name: "Cinder Arc", suit: "ember", type: "attack", rarity: "common", cost: 1, target: true,
      text: "Deal <b>8</b> damage.", fx: { dmg: 8 }, up: { text: "Deal <b>11</b> damage.", fx: { dmg: 11 } } },
    { id: "double-stoke", name: "Double Stoke", suit: "ember", type: "attack", rarity: "common", cost: 1, target: true,
      text: "Deal <b>4</b> damage <b>twice</b>.", fx: { dmg: 4, hits: 2 },
      up: { text: "Deal <b>5</b> damage <b>twice</b>.", fx: { dmg: 5, hits: 2 } } },
    { id: "flare-up", name: "Flare Up", suit: "ember", type: "skill", rarity: "common", cost: 1,
      text: "Gain <b>2</b> <span class='kw'>Might</span>. <span class='kw'>Exhaust.</span>", fx: { might: 2, exhaust: true },
      up: { text: "Gain <b>3</b> <span class='kw'>Might</span>. <span class='kw'>Exhaust.</span>", fx: { might: 3, exhaust: true } } },
    { id: "kiln-heart", name: "Kiln Heart", suit: "ember", type: "power", rarity: "rare", cost: 2,
      text: "<span class='kw'>Power.</span> At the start of your turn, gain <b>1</b> <span class='kw'>Might</span>.",
      fx: { power: "kiln", powerAmt: 1 },
      up: { cost: 1, text: "<span class='kw'>Power.</span> At the start of your turn, gain <b>1</b> <span class='kw'>Might</span>.",
        fx: { power: "kiln", powerAmt: 1 } } },
    { id: "harbour-fire", name: "Harbour Fire", suit: "ember", type: "attack", rarity: "uncommon", cost: 2,
      text: "Deal <b>9</b> damage to <b>ALL</b> foes.", fx: { dmg: 9, aoe: true },
      up: { text: "Deal <b>12</b> damage to <b>ALL</b> foes.", fx: { dmg: 12, aoe: true } } },
    { id: "reckless-tide", name: "Reckless Tide", suit: "ember", type: "attack", rarity: "uncommon", cost: 0, target: true,
      text: "Deal <b>7</b> damage. Take <b>2</b> damage.", fx: { dmg: 7, selfDmg: 2 },
      up: { text: "Deal <b>10</b> damage. Take <b>2</b> damage.", fx: { dmg: 10, selfDmg: 2 } } },
    { id: "bell-toll", name: "Bell Toll", suit: "ember", type: "attack", rarity: "rare", cost: 3, target: true,
      text: "Deal <b>24</b> damage. <span class='kw'>Flood:</span> draw <b>2</b> cards.", fx: { dmg: 24, floodDraw: 2 },
      up: { text: "Deal <b>30</b> damage. <span class='kw'>Flood:</span> draw <b>2</b> cards.", fx: { dmg: 30, floodDraw: 2 } } },
    { id: "expose-keel", name: "Expose the Keel", suit: "ember", type: "skill", rarity: "common", cost: 1, target: true,
      text: "Apply <b>2</b> <span class='kw'>Exposed</span> (takes +50% damage).", fx: { exposed: 2 },
      up: { text: "Apply <b>3</b> <span class='kw'>Exposed</span> (takes +50% damage).", fx: { exposed: 3 } } },
    { id: "ashen-ward", name: "Ashen Ward", suit: "ember", type: "skill", rarity: "common", cost: 1,
      text: "Gain <b>7</b> Block. <span class='kw'>Flood:</span> gain <b>1</b> Energy.", fx: { block: 7, floodEnergy: 1 },
      up: { text: "Gain <b>9</b> Block. <span class='kw'>Flood:</span> gain <b>1</b> Energy.", fx: { block: 9, floodEnergy: 1 } } },

    // ---- gale: draw, energy, cheap chains ----
    { id: "crosswind", name: "Crosswind", suit: "gale", type: "skill", rarity: "common", cost: 1,
      text: "Draw <b>2</b> cards.", fx: { draw: 2 }, up: { text: "Draw <b>3</b> cards.", fx: { draw: 3 } } },
    { id: "second-breath", name: "Second Breath", suit: "gale", type: "skill", rarity: "common", cost: 0,
      text: "Gain <b>1</b> Energy. <span class='kw'>Exhaust.</span>", fx: { energy: 1, exhaust: true },
      up: { text: "Gain <b>1</b> Energy. Draw <b>1</b> card. <span class='kw'>Exhaust.</span>", fx: { energy: 1, draw: 1, exhaust: true } } },
    { id: "squall-blades", name: "Squall Blades", suit: "gale", type: "attack", rarity: "common", cost: 1, target: true,
      text: "Deal <b>3</b> damage <b>3</b> times.", fx: { dmg: 3, hits: 3 },
      up: { text: "Deal <b>4</b> damage <b>3</b> times.", fx: { dmg: 4, hits: 3 } } },
    { id: "tailwind", name: "Tailwind", suit: "gale", type: "power", rarity: "uncommon", cost: 1,
      text: "<span class='kw'>Power.</span> Draw <b>1</b> extra card each turn.", fx: { power: "tailwind", powerAmt: 1 },
      up: { cost: 0, text: "<span class='kw'>Power.</span> Draw <b>1</b> extra card each turn.", fx: { power: "tailwind", powerAmt: 1 } } },
    { id: "gull-dive", name: "Gull Dive", suit: "gale", type: "attack", rarity: "uncommon", cost: 1, target: true,
      text: "Deal <b>9</b> damage. If this kills, gain <b>1</b> Energy and draw <b>1</b>.", fx: { dmg: 9, onKill: true },
      up: { text: "Deal <b>12</b> damage. If this kills, gain <b>1</b> Energy and draw <b>1</b>.", fx: { dmg: 12, onKill: true } } },
    { id: "storm-lantern", name: "Storm Lantern", suit: "gale", type: "skill", rarity: "rare", cost: 2,
      text: "Gain <b>2</b> Energy. Draw <b>2</b> cards. <span class='kw'>Exhaust.</span>", fx: { energy: 2, draw: 2, exhaust: true },
      up: { text: "Gain <b>2</b> Energy. Draw <b>3</b> cards. <span class='kw'>Exhaust.</span>", fx: { energy: 2, draw: 3, exhaust: true } } },
    { id: "riptide-dance", name: "Riptide Dance", suit: "gale", type: "attack", rarity: "uncommon", cost: 2, target: true,
      text: "Deal <b>6</b> damage <b>twice</b>. <span class='kw'>Ebb:</span> gain <b>6</b> Block.", fx: { dmg: 6, hits: 2, ebbBlock: 6 },
      up: { text: "Deal <b>8</b> damage <b>twice</b>. <span class='kw'>Ebb:</span> gain <b>8</b> Block.", fx: { dmg: 8, hits: 2, ebbBlock: 8 } } },
    { id: "weather-eye", name: "Weather Eye", suit: "gale", type: "skill", rarity: "common", cost: 0,
      text: "Draw <b>1</b> card. Gain <b>3</b> Block.", fx: { draw: 1, block: 3 },
      up: { text: "Draw <b>1</b> card. Gain <b>5</b> Block.", fx: { draw: 1, block: 5 } } },
    { id: "eye-of-storm", name: "Eye of the Storm", suit: "gale", type: "skill", rarity: "rare", cost: 1,
      text: "Your Block is <b>kept</b> next turn. Draw <b>1</b> card.", fx: { retainBlock: true, draw: 1 },
      up: { cost: 0, text: "Your Block is <b>kept</b> next turn. Draw <b>1</b> card.", fx: { retainBlock: true, draw: 1 } } },
  ];

  const byId = {};
  for (const card of CARDS) byId[card.id] = card;

  function cardDef(id) { return byId[id]; }

  // A deck entry is {id, up}; resolve it to the effective face values.
  function resolve(entry) {
    const base = byId[entry.id];
    if (!entry.up || !base.up) return { ...base, up: false };
    return { ...base, ...base.up, fx: base.up.fx || base.fx, up: true, name: base.name };
  }

  function starterDeck() {
    return [
      ...Array(4).fill("saltlash"), ...Array(4).fill("driftguard"),
      "emberjab", "guststep",
    ].map((id) => ({ id, up: false }));
  }

  function rewardPool() { return CARDS.filter((c) => c.rarity !== "starter"); }

  const CHARMS = [
    { id: "brass-compass", icon: "🧭", name: "Brass Compass", text: "Draw 1 extra card on the first turn of each fight." },
    { id: "tide-pearl", icon: "🦪", name: "Tide Pearl", text: "Start each fight with 8 Block." },
    { id: "ember-locket", icon: "🔥", name: "Ember Locket", text: "Start each fight with 1 Might." },
    { id: "gull-feather", icon: "🪶", name: "Gull Feather", text: "Gain 1 extra Energy on the first turn of each fight." },
    { id: "salt-pouch", icon: "🧂", name: "Salt Pouch", text: "Your Brine deals 1 extra damage each turn." },
    { id: "wreckers-coin", icon: "🪙", name: "Wrecker's Coin", text: "Foes drop 40% more gold." },
    { id: "kelp-bandage", icon: "🌿", name: "Kelp Bandage", text: "Heal 5 HP after each fight." },
    { id: "deep-lantern", icon: "🏮", name: "Deep Lantern", text: "Flood turns: your attacks deal +2 damage." },
    { id: "moon-shell", icon: "🐚", name: "Moon Shell", text: "Ebb turns: gain 4 Block at the start of your turn." },
    { id: "iron-keel", icon: "⚓", name: "Iron Keel", text: "Raise your max HP by 12 and heal 12." },
    { id: "resonant-fork", icon: "🎵", name: "Resonant Fork", text: "Resonance triggers after 2 cards of a suit instead of 3." },
    { id: "captains-key", icon: "🗝️", name: "Captain's Key", text: "Rest sites also let you upgrade a card for free." },
  ];

  const FLASKS = [
    { id: "healing-draught", icon: "🧪", name: "Healing Draught", text: "Heal 14 HP.", price: 42 },
    { id: "surge-tonic", icon: "⚡", name: "Surge Tonic", text: "Gain 2 Energy this turn.", price: 38 },
    { id: "fire-oil", icon: "🍾", name: "Fire Oil", text: "Deal 14 damage to ALL foes.", price: 44 },
    { id: "stone-skin", icon: "🫙", name: "Stone-Skin Salve", text: "Gain 16 Block.", price: 36 },
    { id: "clarity", icon: "💧", name: "Clarity Water", text: "Draw 3 cards.", price: 34 },
    { id: "might-elixir", icon: "🍶", name: "Might Elixir", text: "Gain 2 Might for this fight.", price: 46 },
  ];

  TB.CARDS = CARDS;
  TB.cardDef = cardDef;
  TB.resolveCard = resolve;
  TB.starterDeck = starterDeck;
  TB.rewardPool = rewardPool;
  TB.CHARMS = CHARMS;
  TB.FLASKS = FLASKS;
  TB.charmById = (id) => CHARMS.find((c) => c.id === id);
  TB.flaskById = (id) => FLASKS.find((f) => f.id === id);
})();
