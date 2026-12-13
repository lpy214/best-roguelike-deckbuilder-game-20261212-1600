// The things that live in the drowned bell-tower. Each foe telegraphs its next move — the
// intent above its head is always honest, so every turn is a planning puzzle.
window.TB = window.TB || {};
(function () {
  "use strict";

  // move kinds: hit {dmg, hits}, guard {block}, buff {might}, hex {weak|exposed on you},
  // brineYou {brine on you}, drain {dmg, heal}
  const FOES = [
    { id: "barnacle-husk", name: "Barnacle Husk", art: "husk", hp: [26, 32], tier: 1,
      moves: [{ kind: "hit", dmg: 7, label: "Claw Snap" }, { kind: "guard", block: 8, label: "Shell Up" },
              { kind: "hit", dmg: 9, label: "Heavy Claw" }] },
    { id: "lantern-eel", name: "Lantern Eel", art: "eel", hp: [22, 27], tier: 1,
      moves: [{ kind: "hit", dmg: 5, hits: 2, label: "Twin Bite" }, { kind: "hex", weak: 1, label: "Dazzle" },
              { kind: "hit", dmg: 8, label: "Lunge" }] },
    { id: "gull-warden", name: "Gull Warden", art: "gull", hp: [24, 30], tier: 1,
      moves: [{ kind: "hit", dmg: 8, label: "Beak Jab" }, { kind: "buff", might: 2, label: "Shriek" },
              { kind: "hit", dmg: 6, hits: 2, label: "Wing Buffet" }] },
    { id: "kelp-wraith", name: "Kelp Wraith", art: "wraith", hp: [30, 37], tier: 2,
      moves: [{ kind: "brineYou", brine: 3, label: "Salt Curse" }, { kind: "hit", dmg: 10, label: "Strangle" },
              { kind: "guard", block: 10, label: "Veil of Kelp" }, { kind: "hit", dmg: 7, hits: 2, label: "Twin Fronds" }] },
    { id: "rust-corsair", name: "Rust Corsair", art: "corsair", hp: [38, 46], tier: 2,
      moves: [{ kind: "hit", dmg: 11, label: "Cutlass" }, { kind: "hit", dmg: 6, hits: 2, label: "Flurry" },
              { kind: "buff", might: 2, label: "Rum Courage" }, { kind: "hit", dmg: 14, label: "Boarding Axe" }] },
    { id: "tide-acolyte", name: "Tide Acolyte", art: "acolyte", hp: [32, 39], tier: 2,
      moves: [{ kind: "hex", exposed: 1, label: "Mark of the Deep" }, { kind: "hit", dmg: 9, label: "Psalm of Teeth" },
              { kind: "drain", dmg: 8, heal: 6, label: "Siphon" }] },
    { id: "anchor-golem", name: "Anchor Golem", art: "golem", hp: [52, 62], tier: 3,
      moves: [{ kind: "guard", block: 14, label: "Iron Stance" }, { kind: "hit", dmg: 16, label: "Anchor Slam" },
              { kind: "hit", dmg: 9, hits: 2, label: "Chain Sweep" }] },
    { id: "squall-hag", name: "Squall Hag", art: "hag", hp: [44, 52], tier: 3,
      moves: [{ kind: "hex", weak: 2, label: "Headwind" }, { kind: "hit", dmg: 7, hits: 3, label: "Hail of Shells" },
              { kind: "buff", might: 3, label: "Call the Storm" }, { kind: "hit", dmg: 15, label: "Lightning Rod" }] },
    // elites
    { id: "harbourmaster", name: "The Harbourmaster", art: "harbourmaster", hp: [78, 86], tier: 9, elite: true,
      moves: [{ kind: "hit", dmg: 12, label: "Ledger Slam" }, { kind: "buff", might: 2, label: "Collect Dues" },
              { kind: "hit", dmg: 8, hits: 2, label: "Twin Hooks" }, { kind: "guard", block: 16, label: "Customs Wall" }] },
    { id: "bell-diver", name: "Bell Diver", art: "diver", hp: [70, 80], tier: 9, elite: true,
      moves: [{ kind: "brineYou", brine: 4, label: "Flood the Suit" }, { kind: "hit", dmg: 15, label: "Harpoon" },
              { kind: "drain", dmg: 10, heal: 8, label: "Air Theft" }, { kind: "hit", dmg: 7, hits: 3, label: "Rivet Gun" }] },
    // the boss at the bottom of the descent
    { id: "drowned-bell", name: "The Drowned Bell", art: "bell", hp: [150, 150], tier: 10, boss: true,
      moves: [{ kind: "hit", dmg: 14, label: "First Toll" }, { kind: "guard", block: 20, label: "Bronze Skin" },
              { kind: "hex", weak: 2, label: "Deafening Peal" }, { kind: "hit", dmg: 9, hits: 3, label: "Clapper Storm" },
              { kind: "buff", might: 3, label: "Gather the Tide" }, { kind: "hit", dmg: 22, label: "The Last Toll" }] },
  ];

  const byId = {};
  for (const foe of FOES) byId[foe.id] = foe;

  // Encounter tables by depth: [foe ids] groups; depth 0 is the shallows.
  const ENCOUNTERS = {
    shallow: [["barnacle-husk"], ["lantern-eel", "lantern-eel"], ["gull-warden"], ["barnacle-husk", "lantern-eel"]],
    mid: [["kelp-wraith"], ["rust-corsair"], ["tide-acolyte", "lantern-eel"], ["gull-warden", "gull-warden"],
          ["kelp-wraith", "barnacle-husk"]],
    deep: [["anchor-golem"], ["squall-hag"], ["rust-corsair", "tide-acolyte"], ["kelp-wraith", "kelp-wraith"],
           ["squall-hag", "lantern-eel"]],
    elite: [["harbourmaster"], ["bell-diver"]],
  };

  const EVENTS = [
    { id: "singing-shell", icon: "🐚", title: "The Singing Shell",
      body: "A shell the size of a rowboat hums a note you almost remember. Press your ear to it and the tide shows you a card you have never owned — or pry it open for the pearl inside.",
      options: [
        { label: "Listen", detail: "Add a random rare card to your deck.", effect: "rareCard" },
        { label: "Pry it open", detail: "Gain 85 gold. Take 6 damage from the snap.", effect: "shellGold" },
        { label: "Walk on", detail: "Nothing happens. The humming fades.", effect: "nothing" },
      ] },
    { id: "drowned-shrine", icon: "🕯️", title: "Shrine of the Ninth Wave",
      body: "Candles burn underwater here, patient as creditors. The shrine accepts blood, gold, or a memory of a card you would rather forget.",
      options: [
        { label: "Offer blood", detail: "Lose 10 HP. Gain a random charm.", effect: "bloodCharm" },
        { label: "Offer gold", detail: "Pay 60 gold. Heal to full.", effect: "goldHeal", needsGold: 60 },
        { label: "Offer a memory", detail: "Remove a random card from your deck.", effect: "forgetCard" },
      ] },
    { id: "wrecked-cart", icon: "🛒", title: "The Wrecker's Cart",
      body: "A cart of salvaged flasks, miraculously unbroken, creaks in the current. Its owner is nowhere — or is that shape behind the kelp watching?",
      options: [
        { label: "Take two flasks", detail: "Gain 2 random flasks.", effect: "twoFlasks" },
        { label: "Take the strongbox", detail: "Gain 55 gold and a random common card.", effect: "strongbox" },
        { label: "Leave it be", detail: "Heal 8 HP in the quiet.", effect: "restHeal" },
      ] },
    { id: "mirror-pool", icon: "🪞", title: "The Mirror Pool",
      body: "Still water in a drowned chapel. Your reflection holds your deck fanned out, and one card in it glows brighter than the rest.",
      options: [
        { label: "Reach in", detail: "Upgrade a random card in your deck.", effect: "upgradeRandom" },
        { label: "Drink deep", detail: "Raise max HP by 8 and heal 8.", effect: "maxHp" },
        { label: "Smash the surface", detail: "Gain 40 gold. The reflection smiles last.", effect: "smashGold" },
      ] },
  ];

  TB.FOES = FOES;
  TB.foeById = (id) => byId[id];
  TB.ENCOUNTERS = ENCOUNTERS;
  TB.EVENTS = EVENTS;
})();
