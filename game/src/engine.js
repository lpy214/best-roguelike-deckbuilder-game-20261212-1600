// Game rules: the descent map, turn-based card combat, rewards, shops, rests and events.
// Rendering lives in render.js; this file only mutates state and asks for a repaint.
window.TB = window.TB || {};
(function () {
  "use strict";

  const ROWS = 13; // row 0 at the top (the shallows), row 12 the Drowned Bell at the bottom
  let S = null;    // the whole run state

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const hasCharm = (id) => S.charms.includes(id);

  function toast(text) { if (TB.showToast) TB.showToast(text); }
  function float(key, text, cls) { if (TB.floatNumber) TB.floatNumber(key, text, cls); }
  function log(text) {
    if (!S.combat) return;
    S.combat.log.unshift(text);
    S.combat.log = S.combat.log.slice(0, 3);
  }

  // ---------------- map ----------------
  function nodeType(rng, row) {
    if (row === 0) return "battle";
    if (row === ROWS - 2) return "rest";
    const roll = rng.next();
    if (row >= 4 && roll < 0.13) return "elite";
    if (roll < 0.52) return "battle";
    if (roll < 0.66) return "event";
    if (roll < 0.78) return "rest";
    if (roll < 0.90) return "shop";
    return "treasure";
  }

  function generateMap(rng) {
    const rows = [];
    for (let row = 0; row < ROWS; row++) {
      if (row === ROWS - 1) {
        rows.push([{ row, col: 0, type: "boss", x: 0.5, next: [], done: false }]);
        continue;
      }
      const count = row === 0 ? 3 : row === ROWS - 2 ? 3 : rng.range(2, 4);
      const nodes = [];
      for (let col = 0; col < count; col++) {
        const spread = count === 1 ? 0.5 : 0.11 + (0.78 * col) / (count - 1);
        nodes.push({ row, col, type: nodeType(rng, row),
          x: clamp(spread + (rng.next() - 0.5) * 0.13, 0.06, 0.94), next: [], done: false });
      }
      nodes.sort((a, b) => a.x - b.x);
      nodes.forEach((node, i) => { node.col = i; });
      rows.push(nodes);
    }
    // Wire each row to the next: every node leads down to its nearest neighbours,
    // and every node below can be reached from somewhere above.
    for (let row = 0; row < ROWS - 1; row++) {
      const here = rows[row], below = rows[row + 1];
      for (const node of here) {
        const sorted = below.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
        node.next = [sorted[0].col];
        if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].col);
      }
      for (const target of below) {
        if (!here.some((n) => n.next.includes(target.col))) {
          const nearest = here.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
          nearest.next.push(target.col);
        }
      }
      for (const node of here) node.next = [...new Set(node.next)].sort((a, b) => a - b);
    }
    return rows;
  }

  function reachableNodes() {
    if (!S.pos) return S.map[0];
    const current = S.map[S.pos.row][S.pos.col];
    if (S.pos.row >= ROWS - 1) return [];
    return current.next.map((col) => S.map[S.pos.row + 1][col]);
  }

  // ---------------- run lifecycle ----------------
  function newRun(seed) {
    const rng = TB.makeRng(seed);
    S = {
      seed, rng, screen: "map", hp: 72, maxHp: 72, gold: 99,
      deck: TB.starterDeck(), charms: [], flasks: ["healing-draught", null, null],
      map: generateMap(rng), pos: null, depth: 0, combat: null,
      reward: null, shop: null, event: null, message: "",
      stats: { kills: 0, cardsPlayed: 0, turns: 0, goldEarned: 0, elites: 0 },
    };
    TB.state = S;
    return S;
  }

  function gainGold(amount) {
    S.gold += amount;
    S.stats.goldEarned += amount;
  }

  function heal(amount) {
    const before = S.hp;
    S.hp = clamp(S.hp + amount, 0, S.maxHp);
    return S.hp - before;
  }

  function randomCardChoices(count, eliteBonus) {
    const pool = TB.rewardPool();
    const choices = [];
    let guard = 0;
    while (choices.length < count && guard++ < 80) {
      const roll = S.rng.next() - (eliteBonus || 0);
      const rarity = roll < 0.08 ? "rare" : roll < 0.38 ? "uncommon" : "common";
      const card = S.rng.pick(pool.filter((c) => c.rarity === rarity));
      if (!choices.some((c) => c.id === card.id)) choices.push({ id: card.id, up: false });
    }
    return choices;
  }

  function randomCharm() {
    const missing = TB.CHARMS.filter((c) => !S.charms.includes(c.id));
    return missing.length ? S.rng.pick(missing) : null;
  }

  function grantCharm(charm) {
    if (!charm) { gainGold(60); return "60 gold (no charms left to find)"; }
    S.charms.push(charm.id);
    if (charm.id === "iron-keel") { S.maxHp += 12; heal(12); }
    return `${charm.icon} ${charm.name}`;
  }

  function gainFlask(id) {
    const slot = S.flasks.indexOf(null);
    if (slot === -1) return false;
    S.flasks[slot] = id || S.rng.pick(TB.FLASKS).id;
    return true;
  }

  // ---------------- combat setup ----------------
  function encounterFor(node) {
    if (node.type === "boss") return ["drowned-bell"];
    if (node.type === "elite") return S.rng.pick(TB.ENCOUNTERS.elite);
    const band = node.row <= 3 ? "shallow" : node.row <= 7 ? "mid" : "deep";
    return S.rng.pick(TB.ENCOUNTERS[band]);
  }

  function makeFoe(id, row) {
    const def = TB.foeById(id);
    const hpScale = def.boss ? 1 : 1 + row * 0.045;
    const hp = Math.round(S.rng.range(def.hp[0], def.hp[1]) * hpScale);
    return {
      defId: id, name: def.name, art: def.art, boss: !!def.boss, elite: !!def.elite,
      hp, maxHp: hp, block: 0, might: 0, weak: 0, exposed: 0, brine: 0,
      moveIdx: S.rng.range(0, def.moves.length - 1), dmgBonus: def.boss ? 0 : Math.floor(row / 4),
      key: "foe-" + Math.random().toString(36).slice(2, 8),
    };
  }

  function foeIntent(foe) {
    const def = TB.foeById(foe.defId);
    return def.moves[foe.moveIdx % def.moves.length];
  }

  function intentDamage(foe) {
    const move = foeIntent(foe);
    if (move.kind !== "hit" && move.kind !== "drain") return 0;
    let dmg = move.dmg + foe.dmgBonus + foe.might;
    if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
    return Math.max(0, dmg);
  }

  function startCombat(node) {
    const foes = encounterFor(node).map((id) => makeFoe(id, node.row));
    S.combat = {
      foes, nodeType: node.type, turn: 0, tide: "flood",
      drawPile: S.rng.shuffle(S.deck.map((c) => ({ ...c }))),
      hand: [], discard: [], exhausted: [],
      energy: 0, maxEnergy: 3, block: 0, might: 0, weak: 0, exposed: 0, brine: 0,
      powers: { shell: 0, kiln: 0, tailwind: 0 }, retainBlock: false,
      suitCounts: { salt: 0, ember: 0, gale: 0 }, resonanceDone: {},
      log: [], busy: false, over: false,
    };
    if (hasCharm("tide-pearl")) S.combat.block += 8;
    if (hasCharm("ember-locket")) S.combat.might += 1;
    if (foes.some((f) => f.boss)) { TB.sfx.bell(); log("The bell tolls beneath the water. <b>Silence it.</b>"); }
    else if (node.type === "elite") log(`<b>${foes[0].name}</b> bars the way down.`);
    else log("The tide brings company. <b>Flood</b> turns favour your attacks.");
    S.screen = "combat";
    beginPlayerTurn(true);
  }

  function drawCards(count) {
    const c = S.combat;
    for (let i = 0; i < count; i++) {
      if (c.hand.length >= 10) return;
      if (c.drawPile.length === 0) {
        if (c.discard.length === 0) return;
        c.drawPile = S.rng.shuffle(c.discard);
        c.discard = [];
        log("Discard shuffled back into your deck.");
      }
      c.hand.push(c.drawPile.pop());
    }
    TB.sfx.draw();
  }

  function beginPlayerTurn(first) {
    const c = S.combat;
    c.turn += 1;
    S.stats.turns += 1;
    c.tide = c.turn % 2 === 1 ? "flood" : "ebb";
    if (!first && !c.retainBlock) c.block = 0;
    c.retainBlock = false;
    c.energy = c.maxEnergy + (first && hasCharm("gull-feather") ? 1 : 0);
    c.suitCounts = { salt: 0, ember: 0, gale: 0 };
    c.resonanceDone = {};
    if (c.powers.shell) c.block += c.powers.shell;
    if (c.powers.kiln) { c.might += c.powers.kiln; log(`Kiln Heart: +${c.powers.kiln} Might.`); }
    if (c.tide === "ebb" && hasCharm("moon-shell")) c.block += 4;
    if (c.brine > 0) {
      hurtPlayer(c.brine, true);
      log(`Brine stings for <b>${c.brine}</b>.`);
      c.brine = Math.max(0, c.brine - 1);
      if (checkDefeat()) return;
    }
    drawCards(5 + c.powers.tailwind + (first && hasCharm("brass-compass") ? 1 : 0));
    TB.render();
  }

  // ---------------- damage ----------------
  function hurtPlayer(amount, ignoresBlock) {
    const c = S.combat;
    let remaining = amount;
    if (!ignoresBlock && c && c.block > 0) {
      const absorbed = Math.min(c.block, remaining);
      c.block -= absorbed;
      remaining -= absorbed;
      if (absorbed > 0) float("hero", `🛡 ${absorbed}`, "blocked");
    }
    if (remaining > 0) {
      S.hp = Math.max(0, S.hp - remaining);
      float("hero", `-${remaining}`, "dmg");
      TB.sfx.hurt();
      if (TB.shakeFighter) TB.shakeFighter("hero");
    } else if (amount > 0) {
      TB.sfx.block();
    }
    return remaining;
  }

  function hurtFoe(foe, rawAmount, opts) {
    const c = S.combat;
    let amount = rawAmount;
    if (opts && opts.fromCard) {
      amount += c.might;
      if (c.tide === "flood" && hasCharm("deep-lantern")) amount += 2;
      if (c.weak > 0) amount = Math.floor(amount * 0.75);
    }
    if (foe.exposed > 0 && !(opts && opts.brine)) amount = Math.floor(amount * 1.5);
    amount = Math.max(0, amount);
    let remaining = amount;
    if (foe.block > 0) {
      const absorbed = Math.min(foe.block, remaining);
      foe.block -= absorbed;
      remaining -= absorbed;
      if (absorbed > 0) float(foe.key, `🛡 ${absorbed}`, "blocked");
    }
    if (remaining > 0) {
      foe.hp = Math.max(0, foe.hp - remaining);
      float(foe.key, `-${remaining}`, opts && opts.brine ? "brine-num" : "dmg");
      if (TB.shakeFighter) TB.shakeFighter(foe.key);
    }
    if (foe.hp <= 0 && !foe.counted) {
      foe.counted = true;
      S.stats.kills += 1;
      log(`<b>${foe.name}</b> sinks beneath the tide.`);
    }
    return remaining;
  }

  function livingFoes() { return S.combat.foes.filter((f) => f.hp > 0); }

  function checkDefeat() {
    if (S.hp > 0) return false;
    S.combat.over = true;
    S.screen = "defeat";
    TB.sfx.defeat();
    TB.render();
    return true;
  }

  function checkVictory() {
    const c = S.combat;
    if (livingFoes().length > 0) return false;
    c.over = true;
    const wasBoss = c.foes.some((f) => f.boss);
    if (hasCharm("kelp-bandage")) heal(5);
    if (wasBoss) {
      S.screen = "victory";
      TB.sfx.victory();
      TB.render();
      return true;
    }
    const elite = c.nodeType === "elite";
    if (elite) S.stats.elites += 1;
    let gold = elite ? S.rng.range(55, 80) : S.rng.range(16, 30) + S.pos.row * 2;
    if (hasCharm("wreckers-coin")) gold = Math.round(gold * 1.4);
    gainGold(gold);
    const chips = [`🪙 +${gold} gold`];
    if (elite) {
      const charm = randomCharm();
      chips.push(`Charm: ${grantCharm(charm)}`);
    } else if (S.rng.chance(0.35) && gainFlask()) {
      chips.push("🧪 A flask washes up");
    }
    S.reward = { choices: randomCardChoices(3, elite ? 0.12 : 0), chips, elite };
    S.screen = "reward";
    TB.sfx.coin();
    TB.render();
    return true;
  }

  // ---------------- playing cards ----------------
  function resonance(suit) {
    const c = S.combat;
    TB.sfx.resonance();
    if (suit === "salt") {
      c.block += 8;
      toast("🌊 SALT RESONANCE — +8 Block");
      log("<b>Salt Resonance:</b> the tide walls you in. +8 Block.");
    } else if (suit === "ember") {
      toast("🔥 EMBER RESONANCE — 6 damage to ALL foes");
      log("<b>Ember Resonance:</b> cinders everywhere. 6 damage to all foes.");
      for (const foe of livingFoes()) hurtFoe(foe, 6, {});
    } else {
      c.energy += 1;
      drawCards(2);
      toast("🌬️ GALE RESONANCE — +1 Energy, draw 2");
      log("<b>Gale Resonance:</b> the wind carries you. +1 Energy, draw 2.");
    }
  }

  function playCard(handIndex, targetFoe) {
    const c = S.combat;
    if (!c || c.busy || c.over) return false;
    const entry = c.hand[handIndex];
    if (!entry) return false;
    const card = TB.resolveCard(entry);
    if (card.cost > c.energy) { toast("Not enough Energy"); return false; }
    if (card.target && (!targetFoe || targetFoe.hp <= 0)) return false;

    c.energy -= card.cost;
    c.hand.splice(handIndex, 1);
    S.stats.cardsPlayed += 1;
    TB.sfx.card();
    const fx = card.fx;
    const flood = c.tide === "flood", ebb = c.tide === "ebb";
    let killedTarget = false;

    const strike = (foe, base) => {
      const hits = fx.hits || 1;
      for (let h = 0; h < hits; h++) {
        if (foe.hp <= 0) break;
        hurtFoe(foe, base, { fromCard: true });
      }
      if (fx.dmg >= 13 || hits >= 3) TB.sfx.bigHit(); else TB.sfx.hit();
    };

    if (fx.dmg) {
      const base = fx.dmg + (flood && fx.floodDmg ? fx.floodDmg : 0);
      if (fx.aoe) for (const foe of livingFoes()) strike(foe, base);
      else strike(targetFoe, base);
    }
    if (fx.brineBurst && targetFoe) {
      const burst = targetFoe.brine * fx.brineBurst;
      if (burst > 0) hurtFoe(targetFoe, burst, { brine: true });
      TB.sfx.hit();
    }
    if (targetFoe && targetFoe.hp <= 0) killedTarget = true;
    if (fx.brine && targetFoe && targetFoe.hp > 0) targetFoe.brine += fx.brine;
    if (fx.aoeBrine) for (const foe of livingFoes()) foe.brine += fx.aoeBrine;
    if (fx.weak && targetFoe && targetFoe.hp > 0) targetFoe.weak += fx.weak;
    if (fx.exposed && targetFoe && targetFoe.hp > 0) targetFoe.exposed += fx.exposed;
    if (fx.block) { c.block += fx.block; TB.sfx.block(); }
    if (ebb && fx.ebbBlock) c.block += fx.ebbBlock;
    if (fx.might) c.might += fx.might;
    if (fx.heal) { const healed = heal(fx.heal + (ebb && fx.ebbHeal ? fx.ebbHeal : 0)); float("hero", `+${healed}`, "heal"); TB.sfx.heal(); }
    if (fx.energy) c.energy += fx.energy;
    if (flood && fx.floodEnergy) c.energy += fx.floodEnergy;
    if (fx.retainBlock) c.retainBlock = true;
    if (fx.power) {
      c.powers[fx.power] += fx.powerAmt;
      log(`<b>${card.name}</b> takes hold for the rest of the fight.`);
    }
    if (fx.selfDmg) hurtPlayer(fx.selfDmg, true);
    let draws = (fx.draw || 0) + (flood && fx.floodDraw ? fx.floodDraw : 0);
    if (fx.onKill && killedTarget) { c.energy += 1; draws += 1; log("Gull Dive finds its mark: +1 Energy, draw 1."); }
    if (draws) drawCards(draws);

    if (fx.exhaust || card.type === "power") c.exhausted.push(entry);
    else c.discard.push(entry);

    c.suitCounts[card.suit] += 1;
    const threshold = hasCharm("resonant-fork") ? 2 : 3;
    if (c.suitCounts[card.suit] >= threshold && !c.resonanceDone[card.suit]) {
      c.resonanceDone[card.suit] = true;
      resonance(card.suit);
    }

    if (checkDefeat()) return true;
    if (checkVictory()) return true;
    TB.render();
    return true;
  }

  function useFlask(slot) {
    const c = S.combat;
    if (!c || c.busy || c.over) return;
    const id = S.flasks[slot];
    if (!id) return;
    S.flasks[slot] = null;
    if (id === "healing-draught") { const h = heal(14); float("hero", `+${h}`, "heal"); TB.sfx.heal(); }
    else if (id === "surge-tonic") { c.energy += 2; toast("⚡ +2 Energy"); }
    else if (id === "fire-oil") { for (const foe of livingFoes()) hurtFoe(foe, 14, {}); TB.sfx.bigHit(); }
    else if (id === "stone-skin") { c.block += 16; TB.sfx.block(); }
    else if (id === "clarity") drawCards(3);
    else if (id === "might-elixir") { c.might += 2; toast("💪 +2 Might"); }
    log(`You use <b>${TB.flaskById(id).name}</b>.`);
    if (!checkVictory()) TB.render();
  }

  // ---------------- enemy phase ----------------
  function endTurn() {
    const c = S.combat;
    if (!c || c.busy || c.over) return;
    c.busy = true;
    TB.ui.selected = -1;
    c.discard.push(...c.hand);
    c.hand = [];
    for (const foe of livingFoes()) if (foe.exposed > 0) foe.exposed -= 1;
    TB.sfx.turn();
    TB.render();

    const steps = [];
    // Brine ticks before the foes move.
    steps.push(() => {
      for (const foe of livingFoes()) {
        if (foe.brine > 0) {
          hurtFoe(foe, foe.brine + (hasCharm("salt-pouch") ? 1 : 0), { brine: true });
          foe.brine = Math.max(0, foe.brine - 1);
        }
      }
    });
    for (const foe of c.foes) {
      steps.push(() => {
        if (foe.hp <= 0 || S.hp <= 0) return;
        foe.block = 0;
        const move = foeIntent(foe);
        foe.moveIdx += 1;
        if (move.kind === "hit" || move.kind === "drain") {
          const hits = move.hits || 1;
          for (let h = 0; h < hits; h++) {
            let dmg = intentDamage({ ...foe, moveIdx: foe.moveIdx - 1 });
            if (S.combat.exposed > 0) dmg = Math.floor(dmg * 1.5);
            hurtPlayer(dmg, false);
            if (S.hp <= 0) break;
          }
          log(`<b>${foe.name}</b>: ${move.label}.`);
          if (move.kind === "drain" && foe.hp > 0) foe.hp = Math.min(foe.maxHp, foe.hp + move.heal);
        } else if (move.kind === "guard") {
          foe.block += move.block;
          log(`<b>${foe.name}</b> guards (+${move.block} Block).`);
          TB.sfx.block();
        } else if (move.kind === "buff") {
          foe.might += move.might;
          log(`<b>${foe.name}</b> grows stronger (+${move.might} Might).`);
          toast(`⬆ ${foe.name}: +${move.might} Might`);
        } else if (move.kind === "hex") {
          if (move.weak) { c.weak += move.weak; toast(`🌀 You are Weak (${move.weak})`); }
          if (move.exposed) { c.exposed += move.exposed; toast(`🎯 You are Exposed (${move.exposed})`); }
          log(`<b>${foe.name}</b>: ${move.label}.`);
        } else if (move.kind === "brineYou") {
          c.brine += move.brine;
          toast(`🧂 Brine ${move.brine} on you`);
          log(`<b>${foe.name}</b> salts your wounds.`);
        }
        if (foe.weak > 0) foe.weak -= 1;
      });
    }
    steps.push(() => {
      if (c.weak > 0) c.weak -= 1;
      if (c.exposed > 0) c.exposed -= 1;
      c.busy = false;
      if (checkDefeat()) return;
      if (checkVictory()) return;
      beginPlayerTurn(false);
    });

    let i = 0;
    const runStep = () => {
      if (i >= steps.length) return;
      steps[i++]();
      if (S.screen === "combat") TB.render();
      if (S.hp <= 0) { c.busy = false; checkDefeat(); return; }
      setTimeout(runStep, 620);
    };
    setTimeout(runStep, 420);
  }

  // ---------------- rooms ----------------
  function enterNode(node) {
    S.pos = { row: node.row, col: node.col };
    S.depth = node.row + 1;
    node.done = true;
    TB.ui.selected = -1;
    if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
      startCombat(node);
    } else if (node.type === "shop") {
      openShop();
    } else if (node.type === "rest") {
      S.screen = "rest";
      TB.render();
    } else if (node.type === "event") {
      S.event = S.rng.pick(TB.EVENTS);
      S.screen = "event";
      TB.render();
    } else if (node.type === "treasure") {
      const charm = randomCharm();
      const gold = S.rng.range(30, 55);
      gainGold(gold);
      S.reward = { choices: [], chips: [`🪙 +${gold} gold`, `Charm: ${grantCharm(charm)}`], treasure: true };
      S.screen = "reward";
      TB.sfx.coin();
      TB.render();
    }
  }

  function backToMap(message) {
    S.screen = "map";
    S.message = message || "";
    S.combat = null;
    S.reward = null;
    S.shop = null;
    S.event = null;
    TB.render();
  }

  function takeRewardCard(index) {
    const choice = S.reward.choices[index];
    if (choice) {
      S.deck.push({ ...choice });
      toast(`🃏 ${TB.cardDef(choice.id).name} added to your deck`);
      TB.sfx.card();
    }
    backToMap(choice ? `Your deck grows: ${TB.cardDef(choice.id).name}. Choose the way down.` : "You leave the spoils and descend.");
  }

  function openShop() {
    const cards = randomCardChoices(4, 0.05).map((entry) => {
      const def = TB.cardDef(entry.id);
      const base = def.rarity === "rare" ? 145 : def.rarity === "uncommon" ? 82 : 48;
      return { entry, price: base + S.rng.range(-6, 10), sold: false };
    });
    const charm = randomCharm();
    S.shop = {
      cards,
      charm: charm ? { id: charm.id, price: 150, sold: false } : null,
      flasks: S.rng.sample(TB.FLASKS, 2).map((f) => ({ id: f.id, price: f.price, sold: false })),
      removePrice: 75, removed: false,
    };
    S.screen = "shop";
    TB.render();
  }

  function buyShopItem(kind, index) {
    const shop = S.shop;
    if (kind === "card") {
      const item = shop.cards[index];
      if (item.sold || S.gold < item.price) return;
      S.gold -= item.price; item.sold = true;
      S.deck.push({ ...item.entry });
      toast(`🃏 ${TB.cardDef(item.entry.id).name} added to your deck`);
    } else if (kind === "charm" && shop.charm) {
      if (shop.charm.sold || S.gold < shop.charm.price) return;
      S.gold -= shop.charm.price; shop.charm.sold = true;
      toast(`Charm gained: ${grantCharm(TB.charmById(shop.charm.id))}`);
    } else if (kind === "flask") {
      const item = shop.flasks[index];
      if (item.sold || S.gold < item.price) return;
      if (!gainFlask(item.id)) { toast("Your flask belt is full (3)"); return; }
      S.gold -= item.price; item.sold = true;
      toast(`🧪 ${TB.flaskById(item.id).name} on your belt`);
    }
    TB.sfx.coin();
    TB.render();
  }

  function restHeal() {
    const healed = heal(Math.round(S.maxHp * 0.3));
    TB.sfx.heal();
    if (hasCharm("captains-key")) {
      S.screen = "upgrade";
      S.message = `You rest (+${healed} HP). The Captain's Key turns: upgrade a card too.`;
      TB.render();
    } else {
      backToMap(`You rest by a brazier of driftwood. +${healed} HP.`);
    }
  }

  function upgradeCard(deckIndex) {
    const entry = S.deck[deckIndex];
    if (!entry || entry.up) return;
    entry.up = true;
    toast(`⬆ ${TB.cardDef(entry.id).name}+ — upgraded`);
    TB.sfx.resonance();
    backToMap(`${TB.cardDef(entry.id).name} is honed sharper. The way down waits.`);
  }

  function removeCard(deckIndex) {
    const shop = S.shop;
    if (!shop || shop.removed || S.gold < shop.removePrice) return;
    const [gone] = S.deck.splice(deckIndex, 1);
    S.gold -= shop.removePrice;
    shop.removed = true;
    toast(`✂️ ${TB.cardDef(gone.id).name} removed from your deck`);
    TB.sfx.coin();
    S.screen = "shop";
    TB.render();
  }

  function applyEvent(option) {
    const effect = option.effect;
    let message = "";
    if (effect === "rareCard") {
      const rare = S.rng.pick(TB.rewardPool().filter((c) => c.rarity === "rare"));
      S.deck.push({ id: rare.id, up: false });
      message = `The shell teaches you ${rare.name}. It joins your deck.`;
    } else if (effect === "shellGold") {
      gainGold(85); S.hp = Math.max(1, S.hp - 6);
      message = "A fat pearl, and a snapped finger. +85 gold, -6 HP.";
    } else if (effect === "bloodCharm") {
      S.hp = Math.max(1, S.hp - 10);
      message = `The candles flare. Charm gained: ${grantCharm(randomCharm())}. -10 HP.`;
    } else if (effect === "goldHeal") {
      if (S.gold < 60) { toast("Not enough gold"); return; }
      S.gold -= 60; heal(S.maxHp);
      message = "Warm water closes every wound. Fully healed.";
    } else if (effect === "forgetCard") {
      const idx = S.rng.range(0, S.deck.length - 1);
      const [gone] = S.deck.splice(idx, 1);
      message = `You forget ${TB.cardDef(gone.id).name}. The deck breathes easier.`;
    } else if (effect === "twoFlasks") {
      gainFlask(); gainFlask();
      message = "Two flasks, still sealed. Nobody stops you.";
    } else if (effect === "strongbox") {
      gainGold(55);
      const card = S.rng.pick(TB.rewardPool().filter((c) => c.rarity === "common"));
      S.deck.push({ id: card.id, up: false });
      message = `+55 gold, and ${card.name} tucked in the lid.`;
    } else if (effect === "restHeal") {
      message = `Quiet water, quiet mind. +${heal(8)} HP.`;
    } else if (effect === "upgradeRandom") {
      const plain = S.deck.filter((c) => !c.up);
      if (plain.length) { const pick = S.rng.pick(plain); pick.up = true; message = `Your reflection sharpens ${TB.cardDef(pick.id).name}. Upgraded.`; }
      else message = "Every card already glows. The pool keeps its secret.";
    } else if (effect === "maxHp") {
      S.maxHp += 8; heal(8);
      message = "It tastes of iron and storms. +8 max HP.";
    } else if (effect === "smashGold") {
      gainGold(40);
      message = "Coins under the chapel floor. +40 gold.";
    } else {
      message = "You descend, and the humming fades behind you.";
    }
    TB.sfx.coin();
    backToMap(message);
  }

  TB.ROWS = ROWS;
  TB.newRun = newRun;
  TB.reachableNodes = reachableNodes;
  TB.enterNode = enterNode;
  TB.backToMap = backToMap;
  TB.playCard = playCard;
  TB.endTurn = endTurn;
  TB.useFlask = useFlask;
  TB.foeIntent = foeIntent;
  TB.intentDamage = intentDamage;
  TB.livingFoes = livingFoes;
  TB.takeRewardCard = takeRewardCard;
  TB.buyShopItem = buyShopItem;
  TB.restHeal = restHeal;
  TB.upgradeCard = upgradeCard;
  TB.removeCard = removeCard;
  TB.applyEvent = applyEvent;
  TB.hasCharm = hasCharm;
  TB.grantCharm = grantCharm;
  TB.gainFlask = gainFlask;
  TB.heal = heal;
})();
