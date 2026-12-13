// Boot and input: mouse clicks, keyboard shortcuts, and the staged scenes used to
// take the entry's screenshots (real game states, rendered by the same code).
(function () {
  "use strict";
  const ui = TB.ui;

  function openCardsModal(title, sub, cards) {
    ui.modal = "cards";
    ui.modalTitle = title;
    ui.modalSub = sub;
    ui.modalCards = cards;
    TB.render();
  }

  function closeModal() {
    ui.modal = null;
    TB.render();
  }

  function selectCard(index) {
    const S = TB.state, c = S.combat;
    if (!c || c.busy || c.over) return;
    const entry = c.hand[index];
    if (!entry) return;
    const card = TB.resolveCard(entry);
    if (card.cost > c.energy) { TB.showToast("Not enough Energy"); return; }
    if (card.target) {
      const living = TB.livingFoes();
      if (living.length === 1) { ui.selected = -1; TB.playCard(index, living[0]); return; }
      ui.selected = ui.selected === index ? -1 : index;
      TB.sfx.ui();
      TB.render();
    } else {
      ui.selected = -1;
      TB.playCard(index, null);
    }
  }

  function handleAction(action, el) {
    const S = TB.state;
    const index = Number(el.dataset.index);
    switch (action) {
      case "begin":
        TB.sfx.bell();
        S.screen = "map";
        TB.render();
        break;
      case "restart":
        TB.newRun(TB.randomSeed());
        TB.state.screen = "title";
        ui.selected = -1; ui.modal = null;
        TB.render();
        break;
      case "node":
        TB.sfx.ui();
        TB.enterNode(S.map[Number(el.dataset.row)][Number(el.dataset.col)]);
        break;
      case "card":
        selectCard(index);
        break;
      case "target-foe": {
        const foe = S.combat.foes.find((f) => f.key === el.dataset.key);
        const handIndex = ui.selected;
        ui.selected = -1;
        if (foe && handIndex >= 0) TB.playCard(handIndex, foe);
        break;
      }
      case "end-turn":
        TB.endTurn();
        break;
      case "flask":
        TB.useFlask(index);
        break;
      case "pile": {
        const pile = el.dataset.pile === "draw" ? S.combat.drawPile : S.combat.discard;
        openCardsModal(
          el.dataset.pile === "draw" ? "🂠 Draw Pile" : "♻ Discard Pile",
          el.dataset.pile === "draw"
            ? "Cards still to draw this fight, in no particular order."
            : "Played and discarded cards. Shuffled back in when the deck runs out.",
          pile.slice().sort((a, b) => TB.cardDef(a.id).name.localeCompare(TB.cardDef(b.id).name)));
        break;
      }
      case "reward-card":
        TB.takeRewardCard(index);
        break;
      case "reward-skip":
        TB.takeRewardCard(-1);
        break;
      case "buy-card": TB.buyShopItem("card", index); break;
      case "buy-charm": TB.buyShopItem("charm", 0); break;
      case "buy-flask": TB.buyShopItem("flask", index); break;
      case "shop-remove": S.screen = "remove"; TB.render(); break;
      case "back-shop": S.screen = "shop"; TB.render(); break;
      case "remove-card": TB.removeCard(index); break;
      case "leave-shop": TB.backToMap("The wrecker waves you down into the dark."); break;
      case "rest-heal": TB.restHeal(); break;
      case "rest-upgrade":
        S.screen = "upgrade";
        S.message = "Shown in upgraded form. Click to hone it — no rest, no healing.";
        TB.render();
        break;
      case "upgrade-card": TB.upgradeCard(index); break;
      case "leave-upgrade": TB.backToMap("You descend."); break;
      case "event-option": TB.applyEvent(S.event.options[index]); break;
      case "modal-close": closeModal(); break;
      case "modal-back":
        if (el.classList.contains("modal-back")) closeModal();
        break;
    }
  }

  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-action]");
    if (el) handleAction(el.dataset.action, el);
  });

  document.getElementById("btn-deck").addEventListener("click", () => {
    const S = TB.state;
    openCardsModal(`🃏 Your Deck (${S.deck.length} cards)`,
      "Salt 🌊 controls · Ember 🔥 damages · Gale 🌬️ draws. Upgraded cards carry a +.",
      S.deck.slice().sort((a, b) => TB.cardDef(a.id).name.localeCompare(TB.cardDef(b.id).name)));
  });
  document.getElementById("btn-map").addEventListener("click", () => {
    ui.modal = "map";
    ui.modalTitle = "🧭 The Descent";
    ui.modalSub = "Thirteen depths. The bell waits at the bottom.";
    TB.render();
  });
  document.getElementById("btn-help").addEventListener("click", () => {
    ui.modal = "help";
    ui.modalTitle = "How to Play";
    ui.modalSub = "";
    TB.render();
  });
  document.getElementById("btn-sound").addEventListener("click", () => {
    TB.setMuted(!TB.isMuted());
    TB.render();
  });

  document.addEventListener("keydown", (event) => {
    const S = TB.state;
    if (event.key === "Escape") {
      if (ui.modal) closeModal();
      else if (ui.selected >= 0) { ui.selected = -1; TB.render(); }
      return;
    }
    if (ui.modal) return;
    const key = event.key.toLowerCase();
    if (key === "m") { TB.setMuted(!TB.isMuted()); TB.render(); return; }
    if (key === "h") { document.getElementById("btn-help").click(); return; }
    if (key === "d") { document.getElementById("btn-deck").click(); return; }
    if (key === "tab") { event.preventDefault(); document.getElementById("btn-map").click(); return; }
    if (S.screen === "title" && (key === "enter" || key === " ")) {
      event.preventDefault();
      S.screen = "map";
      TB.render();
      return;
    }
    if (S.screen !== "combat") {
      if ((key === "enter" || key === " ") && (S.screen === "victory" || S.screen === "defeat")) {
        handleAction("restart", document.body);
      }
      return;
    }
    if (key >= "1" && key <= "9") selectCard(Number(key) - 1);
    else if (key === " " || key === "e" || key === "enter") {
      event.preventDefault();
      if (ui.selected >= 0) {
        const living = TB.livingFoes();
        if (living.length) {
          const handIndex = ui.selected;
          ui.selected = -1;
          TB.playCard(handIndex, living[0]);
          return;
        }
      }
      TB.endTurn();
    }
  });

  // ---- staged scenes for screenshots: genuine mid-run states ----
  function stagedRun() {
    const S = TB.newRun("lantern-bell-417");
    S.deck.push(
      { id: "brine-needle", up: true }, { id: "harbour-fire", up: false },
      { id: "crosswind", up: false }, { id: "barnacle-shell", up: false },
      { id: "gull-dive", up: true }, { id: "low-tide-wall", up: false },
      { id: "flare-up", up: false }, { id: "squall-blades", up: false });
    S.charms.push("tide-pearl", "brass-compass", "ember-locket");
    S.flasks = ["fire-oil", "healing-draught", "surge-tonic"];
    S.gold = 164;
    S.hp = 54;
    // Walk a plausible road down so the map shows progress.
    let node = S.map[0][1];
    for (let row = 0; row < 6; row++) {
      node.done = true;
      S.pos = { row: node.row, col: node.col };
      node = S.map[row + 1][node.next[0]];
    }
    S.depth = 6;
    S.stats.kills = 9;
    return S;
  }

  function stageScene(name) {
    const S = stagedRun();
    if (name === "map") {
      S.screen = "map";
      S.message = "Depth 6 of 13. Glowing rooms are reachable — every road ends at the Drowned Bell.";
    } else if (name === "reward") {
      S.reward = {
        choices: [{ id: "bell-toll", up: false }, { id: "drowning-psalm", up: false }, { id: "riptide-dance", up: false }],
        chips: ["🪙 +68 gold", "Charm: 🧂 Salt Pouch"],
        elite: true,
      };
      S.charms.push("salt-pouch");
      S.screen = "reward";
    } else if (name === "boss" || name === "combat") {
      const node = name === "boss"
        ? { row: 12, col: 0, type: "boss" }
        : { row: 6, col: 0, type: "battle" };
      if (name === "boss") { S.depth = 13; S.hp = 47; S.charms.push("salt-pouch", "moon-shell"); }
      TB.enterNode({ ...node, done: false, next: [] });
      const c = S.combat;
      if (name === "combat") {
        // A readable mid-fight: two foes, brine ticking, a full hand.
        c.foes[0].brine = 5;
        if (c.foes[1]) { c.foes[1].hp = Math.max(6, c.foes[1].hp - 11); c.foes[1].exposed = 1; }
        c.block = 9;
        c.hand = [
          { id: "saltlash", up: true }, { id: "harbour-fire", up: false },
          { id: "driftguard", up: false }, { id: "gull-dive", up: true },
          { id: "crosswind", up: false }, { id: "emberjab", up: false },
        ];
        c.suitCounts = { salt: 1, ember: 1, gale: 0 };
        c.log = [`<b>${c.foes[0].name}</b> is salted: Brine 5 will bite before it moves.`,
                 "Flood tide — Ember Jab hits for 8 this turn."];
      } else {
        c.foes[0].hp = 96;
        c.foes[0].brine = 7;
        c.foes[0].moveIdx = 5; // The Last Toll
        c.block = 12;
        c.hand = [
          { id: "bell-toll", up: false }, { id: "salt-in-wound", up: true },
          { id: "low-tide-wall", up: false }, { id: "second-breath", up: false },
          { id: "squall-blades", up: true }, { id: "still-water", up: false },
        ];
        c.energy = 3;
        c.log = ["The bell gathers itself for <b>The Last Toll</b> — 22 damage incoming.",
                 "Brine 7 ticks first. Block, burst it, or finish it."];
      }
    } else {
      S.screen = "title";
    }
    TB.render();
  }

  const params = new URLSearchParams(location.search);
  const scene = params.get("scene");
  if (scene) {
    stageScene(scene);
  } else {
    const seed = params.get("seed") || TB.randomSeed();
    TB.newRun(seed);
    TB.state.screen = "title";
    TB.render();
  }
})();
