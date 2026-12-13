// All screens as HTML strings: title, the descent map, combat with a fanned hand,
// rewards, shop, rest, events, and the end of the run. Input is wired in main.js.
window.TB = window.TB || {};
(function () {
  "use strict";

  TB.ui = { selected: -1, modal: null, modalTitle: "", modalCards: null };
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const SUIT_ICON = { salt: "🌊 Salt", ember: "🔥 Ember", gale: "🌬️ Gale" };
  const NODE_ICON = { battle: "⚔️", elite: "💀", rest: "🔥", shop: "🪙", event: "❓", treasure: "💎", boss: "🔔" };
  const NODE_LABEL = { battle: "Fight", elite: "Elite", rest: "Rest", shop: "Shop", event: "Event", treasure: "Treasure", boss: "The Bell" };

  function cardHtml(entry, opts) {
    opts = opts || {};
    const card = TB.resolveCard(entry);
    const classes = ["card", "suit-" + card.suit, "rarity-" + card.rarity];
    if (opts.unplayable) classes.push("unplayable");
    if (opts.pickable) classes.push("pickable");
    if (opts.selected) classes.push("selected");
    if (opts.reward) classes.push("reward-card");
    const style = opts.style ? ` style="${opts.style}"` : "";
    const attrs = opts.attrs || "";
    return `<button type="button" class="${classes.join(" ")}" ${attrs}${style}
        title="${esc(card.name)} — ${esc(card.type)}">
      <span class="cost${card.cost === 0 ? " free" : ""}">${card.cost}</span>
      ${opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : ""}
      <span class="cname">${esc(card.name)}${card.up ? ' <span class="up">+</span>' : ""}</span>
      <span class="ctype">${card.type} · ${card.rarity}</span>
      <span class="cart">${TB.cardArt(card)}</span>
      <span class="ctext">${card.text}</span>
      <span class="csuit">${SUIT_ICON[card.suit]}</span>
      ${opts.price != null ? `<span class="price-tag">🪙 ${opts.price}</span>` : ""}
    </button>`;
  }

  function statusChips(fighter, isHero) {
    const chips = [];
    if (fighter.might) chips.push(`<span class="status good" title="Attacks deal +${fighter.might} damage">💪 Might ${fighter.might}</span>`);
    if (fighter.weak) chips.push(`<span class="status bad" title="Attacks deal 25% less damage">🌀 Weak ${fighter.weak}</span>`);
    if (fighter.exposed) chips.push(`<span class="status bad" title="Takes 50% more damage">🎯 Exposed ${fighter.exposed}</span>`);
    if (fighter.brine) chips.push(`<span class="status brine" title="Takes ${fighter.brine} damage each turn, then Brine fades by 1">🧂 Brine ${fighter.brine}</span>`);
    if (isHero && TB.state.combat) {
      const p = TB.state.combat.powers;
      if (p.shell) chips.push(`<span class="status good">🐚 Shell +${p.shell}/turn</span>`);
      if (p.kiln) chips.push(`<span class="status good">🔥 Kiln +${p.kiln} Might/turn</span>`);
      if (p.tailwind) chips.push(`<span class="status good">🌬️ Tailwind +${p.tailwind} draw</span>`);
      if (TB.state.combat.retainBlock) chips.push(`<span class="status good">🌀 Block kept next turn</span>`);
    }
    return `<div class="status-row">${chips.join("")}</div>`;
  }

  function intentHtml(foe) {
    const move = TB.foeIntent(foe);
    let icon = "⚔️", text = "", kind = "hit";
    if (move.kind === "hit" || move.kind === "drain") {
      const dmg = TB.intentDamage(foe);
      text = move.hits ? `${dmg} × ${move.hits}` : `${dmg}`;
      if (move.kind === "drain") { icon = "🩸"; text += ` · heals ${move.heal}`; }
    } else if (move.kind === "guard") { icon = "🛡️"; text = `+${move.block} Block`; kind = "guard"; }
    else if (move.kind === "buff") { icon = "⬆️"; text = `+${move.might} Might`; kind = "buff"; }
    else if (move.kind === "hex") {
      icon = "🌀"; kind = "hex";
      text = move.weak ? `Weak ${move.weak} on you` : `Exposed ${move.exposed} on you`;
    } else if (move.kind === "brineYou") { icon = "🧂"; text = `Brine ${move.brine} on you`; kind = "hex"; }
    return `<div class="intent kind-${kind}" title="Intent: ${esc(move.label)} — this is exactly what ${esc(foe.name)} will do">
      <span class="i-ico">${icon}</span><span>${text}</span><small>${esc(move.label)}</small></div>`;
  }

  function foeHtml(foe, targetable) {
    const pct = Math.max(0, Math.round((foe.hp / foe.maxHp) * 100));
    return `<div class="fighter foe${foe.boss ? " boss-fighter" : ""}${foe.hp <= 0 ? " dead" : ""}${targetable && foe.hp > 0 ? " targetable" : ""}"
        data-fighter="${foe.key}" ${targetable && foe.hp > 0 ? `data-action="target-foe" data-key="${foe.key}" role="button" tabindex="0"` : ""}>
      ${foe.hp > 0 ? intentHtml(foe) : ""}
      <div class="body">${TB.foeArt(foe.art, foe.boss)}</div>
      <div class="shadow"></div>
      ${foe.block > 0 ? `<div class="block-badge">🛡️ ${foe.block}</div>` : ""}
      <div class="fname">${esc(foe.name)}${foe.elite ? " 💀" : ""}</div>
      <div class="fhp"><div class="bar"><i style="width:${pct}%"></i><span>${foe.hp} / ${foe.maxHp} HP</span></div></div>
      ${statusChips(foe, false)}
    </div>`;
  }

  function heroHtml() {
    const S = TB.state, c = S.combat;
    const pct = Math.max(0, Math.round((S.hp / S.maxHp) * 100));
    return `<div class="fighter hero" data-fighter="hero">
      <div class="body">${TB.heroArt()}</div>
      <div class="shadow"></div>
      ${c && c.block > 0 ? `<div class="block-badge">🛡️ ${c.block}</div>` : ""}
      <div class="fname">Wren, Tidebinder</div>
      <div class="fhp"><div class="bar"><i style="width:${pct}%"></i><span>${S.hp} / ${S.maxHp} HP</span></div></div>
      ${c ? statusChips(c, true) : ""}
    </div>`;
  }

  function flaskBarHtml() {
    const S = TB.state;
    const slots = S.flasks.map((id, i) => {
      if (!id) return `<span class="flask empty" title="Empty flask slot">·</span>`;
      const flask = TB.flaskById(id);
      return `<button type="button" class="flask" data-action="flask" data-index="${i}"
        title="${esc(flask.name)} — ${esc(flask.text)} (click to use)">${flask.icon}</button>`;
    }).join("");
    return `<div class="flask-bar"><span class="flask-label">Flasks</span>${slots}</div>`;
  }

  function combatHtml() {
    const S = TB.state, c = S.combat;
    const selectedEntry = TB.ui.selected >= 0 ? c.hand[TB.ui.selected] : null;
    const selectedCard = selectedEntry ? TB.resolveCard(selectedEntry) : null;
    const targeting = !!(selectedCard && selectedCard.target);
    const mid = (c.hand.length - 1) / 2;
    const hand = c.hand.map((entry, i) => {
      const card = TB.resolveCard(entry);
      const angle = (i - mid) * 3.4;
      const lift = Math.abs(i - mid) * 4;
      return cardHtml(entry, {
        pickable: !c.busy && card.cost <= c.energy,
        unplayable: card.cost > c.energy,
        selected: i === TB.ui.selected,
        keyHint: i + 1,
        style: i === TB.ui.selected ? "" : `transform: rotate(${angle}deg) translateY(${lift}px)`,
        attrs: `data-action="card" data-index="${i}"`,
      });
    }).join("");
    const suitLine = ["salt", "ember", "gale"].map((suit) => {
      const need = TB.hasCharm("resonant-fork") ? 2 : 3;
      const done = c.resonanceDone[suit];
      return `${SUIT_ICON[suit]} <b>${Math.min(c.suitCounts[suit], need)}/${need}</b>${done ? " ✓" : ""}`;
    }).join(" &nbsp;·&nbsp; ");
    return `<div class="combat">
      <div class="tide-banner ${c.tide}">
        <span>${c.tide === "flood" ? "🌊" : "🏖️"}</span>
        <b>${c.tide === "flood" ? "FLOOD TIDE" : "EBB TIDE"}</b>
        <span>${c.tide === "flood" ? "attacks surge" : "guards hold fast"}</span>
        <span class="next">turn ${c.turn} · next: ${c.tide === "flood" ? "Ebb" : "Flood"}</span>
      </div>
      <div class="combat-log">${c.log.map((line) => `<div>${line}</div>`).join("") || "<div>Choose a card.</div>"}</div>
      ${flaskBarHtml()}
      <div class="arena">
        <div class="hero-side">${heroHtml()}</div>
        <div class="foe-side">${c.foes.map((foe) => foeHtml(foe, targeting)).join("")}</div>
      </div>
      <div class="resonance" title="Play cards of one suit in a turn to trigger its Resonance">Resonance: ${suitLine}</div>
      <div class="hand-zone">
        <button type="button" class="pile draw-pile" data-action="pile" data-pile="draw" title="Cards left in your draw pile">
          <span class="stack"><span class="glyph">🂠</span></span>
          <span class="pile-label">Deck<b>${c.drawPile.length}</b></span>
        </button>
        <div class="energy-orb" title="Energy: spend it to play cards; it refills each turn">
          <span class="e-num">${c.energy}/${c.maxEnergy}</span><span class="e-label">Energy</span>
        </div>
        <div class="hand">${hand || `<div class="lore" style="padding-bottom:90px">Your hand is empty — end the turn.</div>`}</div>
        <button type="button" class="turn-btn" data-action="end-turn" ${c.busy ? "disabled" : ""}
          title="End your turn (Space)">${c.busy ? "Foes move…" : "End Turn ⏭"}</button>
        <button type="button" class="pile discard-pile" data-action="pile" data-pile="discard" title="Cards you have played or discarded">
          <span class="stack"><span class="glyph">♻</span></span>
          <span class="pile-label">Discard<b>${c.discard.length}</b></span>
        </button>
      </div>
      ${targeting ? `<div class="target-banner">
        🎯 Choose a foe for <b>${esc(selectedCard.name)}</b> — or press Esc to cancel</div>` : ""}
    </div>`;
  }

  function mapBoardHtml(interactive) {
    const S = TB.state;
    const reachable = interactive ? TB.reachableNodes() : [];
    const y = (row) => 4.5 + (row / (TB.ROWS - 1)) * 91;
    let paths = "";
    for (let row = 0; row < TB.ROWS - 1; row++) {
      for (const node of S.map[row]) {
        for (const col of node.next) {
          const target = S.map[row + 1][col];
          const isRoad = S.pos && S.pos.row === row && S.pos.col === node.col;
          paths += `<line x1="${node.x * 1000}" y1="${y(row) * 10}" x2="${target.x * 1000}" y2="${y(row + 1) * 10}"
            stroke="${isRoad ? "#f2c14e" : "rgba(169,196,187,.4)"}" stroke-width="${isRoad ? 5 : 3}"
            stroke-dasharray="${isRoad ? "none" : "7 8"}" stroke-linecap="round"/>`;
        }
      }
    }
    let nodes = "";
    for (let row = 0; row < TB.ROWS; row++) {
      for (const node of S.map[row]) {
        const isCurrent = S.pos && S.pos.row === row && S.pos.col === node.col;
        const canGo = reachable.includes(node);
        const classes = ["map-node"];
        if (node.type === "boss") classes.push("boss-node");
        if (node.done && !isCurrent) classes.push("done");
        if (isCurrent) classes.push("current");
        if (canGo) classes.push("reachable");
        nodes += `<button type="button" class="${classes.join(" ")}"
            style="left:${node.x * 100}%;top:${y(row)}%"
            ${canGo ? `data-action="node" data-row="${row}" data-col="${node.col}"` : "disabled"}
            title="${NODE_LABEL[node.type]} — depth ${row + 1} of ${TB.ROWS}">${NODE_ICON[node.type]}
            ${isCurrent || canGo || node.type === "boss" ? `<small>${isCurrent ? "You are here" : NODE_LABEL[node.type]}</small>` : ""}</button>`;
      }
    }
    return `<div class="map-board">
      <svg class="paths" viewBox="0 0 1000 1000" preserveAspectRatio="none">${paths}</svg>${nodes}</div>`;
  }

  function deckSummaryHtml() {
    const S = TB.state;
    const counts = {};
    for (const entry of S.deck) {
      const key = entry.id + (entry.up ? "+" : "");
      counts[key] = (counts[key] || 0) + 1;
    }
    const rows = Object.entries(counts).sort().map(([key, n]) => {
      const up = key.endsWith("+");
      const def = TB.cardDef(up ? key.slice(0, -1) : key);
      const dot = def.suit === "salt" ? "#38b6a5" : def.suit === "ember" ? "#ff8a5c" : "#9fd8ff";
      return `<li><span><span class="suit-dot" style="background:${dot}"></span>${esc(def.name)}${up ? "+" : ""}</span><span>×${n}</span></li>`;
    }).join("");
    return `<div class="side-panel"><h3>🃏 Your Deck (${S.deck.length})</h3><ul class="deck-list">${rows}</ul></div>`;
  }

  function mapHtml() {
    const S = TB.state;
    const first = !S.pos;
    return `<div class="screen-head" style="padding-top:0">
        <h2 style="font-size:30px">${first ? "Chart the Descent" : "The Way Down"}</h2>
        <p>${esc(S.message || (first
          ? "Pick a glowing room to begin. Every road ends at the Drowned Bell — depth 13."
          : "Pick a glowing room. Elites guard charms; rests mend; shops thin and sharpen your deck."))}</p>
      </div>
      <div class="map-wrap">
        ${mapBoardHtml(true)}
        <div class="map-side">
          <div class="side-panel"><h3>🧭 Legend</h3><ul class="legend">
            ${Object.keys(NODE_ICON).map((t) => `<li><span class="lg">${NODE_ICON[t]}</span>${NODE_LABEL[t]}${t === "elite" ? " — hard fight, charm reward" : t === "boss" ? " — ends the run" : ""}</li>`).join("")}
          </ul></div>
          ${deckSummaryHtml()}
          <div class="side-panel"><h3>🌊 The Tide</h3>
            <p>Turns alternate <b>Flood</b> (attacks surge) and <b>Ebb</b> (guards hold).
            Play <b>3 cards of one suit</b> in a turn for its Resonance.</p></div>
        </div>
      </div>`;
  }

  function titleHtml() {
    const S = TB.state;
    const samples = [{ id: "bell-toll", up: false }, { id: "drowning-psalm", up: false }, { id: "storm-lantern", up: true }];
    return `<div class="screen-pad">
      <div>
        <h1 class="title">TIDEBINDER</h1>
        <p class="subtitle">— Descent of the Drowned Bell —</p>
      </div>
      <p class="lore">The harbour bell sank a hundred years ago, and it has rung every night since,
        calling the tide higher. You are <b>Wren</b>, last of the tidebinders. Descend the flooded
        tower with a deck of salt, ember and gale — and <b>silence the bell</b> before the town drowns.</p>
      <div class="choice-row" style="gap:18px">${samples.map((entry) => cardHtml(entry, {})).join("")}</div>
      <div class="howto-row">
        <div class="howto"><h3>🃏 Build the deck</h3><p>Win fights, draft <b>1 of 3 cards</b>, buy charms and flasks,
          cut weak cards at shops, upgrade at rests. No two descents deal the same hand.</p></div>
        <div class="howto"><h3>🌊 Ride the tide</h3><p>Turns alternate <b>Flood</b> and <b>Ebb</b>. Cards surge on their
          tide, and <b>3 of a suit</b> in one turn triggers a Resonance.</p></div>
        <div class="howto"><h3>🎯 Read intents</h3><p>Every foe shows exactly what it will do next.
          Spend your <b>3 Energy</b> to block the big hit, or race it down first.</p></div>
        <div class="howto"><h3>🔔 End the run</h3><p>Thirteen depths of branching rooms — elites, shrines, shops —
          and the <b>Drowned Bell</b> waiting at the bottom.</p></div>
      </div>
      <button type="button" class="big-btn" data-action="begin">Begin the Descent ⬇</button>
      <p class="lore" style="font-size:13px">Seed <b>${esc(S.seed)}</b> · Click cards or press <kbd>1</kbd>–<kbd>9</kbd> ·
        <kbd>Space</kbd> ends turn · <kbd>D</kbd> deck · <kbd>H</kbd> help · <kbd>M</kbd> sound</p>
    </div>`;
  }

  function rewardHtml() {
    const S = TB.state, r = S.reward;
    return `<div class="screen-pad">
      <div class="screen-head"><h2>${r.treasure ? "💎 Sunken Treasure" : r.elite ? "💀 Elite Felled!" : "⚔️ Victory"}</h2>
        <p>${r.treasure ? "The chest exhales a century of bubbles." : "The tide gives up its spoils."}</p></div>
      <div class="reward-banner">${r.chips.map((chip) => `<span class="reward-chip">${esc(chip)}</span>`).join("")}</div>
      ${r.choices.length ? `<p class="lore">Add <b>one card</b> to your deck — or skip, and keep it lean.</p>
      <div class="choice-row">${r.choices.map((entry, i) =>
        cardHtml(entry, { reward: true, keyHint: i + 1, attrs: `data-action="reward-card" data-index="${i}"` })).join("")}</div>
      <button type="button" class="ghost-btn" data-action="reward-skip">Skip — keep the deck lean</button>`
      : `<button type="button" class="big-btn" data-action="reward-skip">Descend Further ⬇</button>`}
      <div class="howto-row">
        <div class="howto"><h3>🃏 Deck so far (${S.deck.length})</h3>
          <p>${["salt", "ember", "gale"].map((suit) =>
            `${SUIT_ICON[suit]} <b>${S.deck.filter((e) => TB.cardDef(e.id).suit === suit).length}</b>`).join(" · ")}
            — a focused deck draws its plan more often.</p></div>
        <div class="howto"><h3>✨ Charms (${S.charms.length})</h3>
          <p>${S.charms.length ? S.charms.map((id) => TB.charmById(id).icon + " " + esc(TB.charmById(id).name)).join("<br>") : "None yet — elites and treasure guard them."}</p></div>
        <div class="howto"><h3>⬇ The road ahead</h3>
          <p>Depth <b>${S.depth} of ${TB.ROWS}</b>. HP ${S.hp}/${S.maxHp} · 🪙 ${S.gold} gold.
            Rests mend, shops sharpen, the bell waits.</p></div>
      </div>
    </div>`;
  }

  function shopHtml() {
    const S = TB.state, shop = S.shop;
    const cardItems = shop.cards.map((item, i) => `<div class="shop-item${item.sold ? " sold" : ""}">
        ${cardHtml(item.entry, {})}
        <button type="button" class="buy-btn" data-action="buy-card" data-index="${i}"
          ${item.sold || S.gold < item.price ? "disabled" : ""}>${item.sold ? "Sold" : `Buy · 🪙 ${item.price}`}</button></div>`).join("");
    const charm = shop.charm ? TB.charmById(shop.charm.id) : null;
    const charmItem = charm ? `<div class="shop-item${shop.charm.sold ? " sold" : ""}">
        <div class="ware"><div class="w-ico">${charm.icon}</div><h4>${esc(charm.name)}</h4><p>${esc(charm.text)}</p>
        <span class="ctype" style="color:var(--gold)">CHARM</span></div>
        <button type="button" class="buy-btn" data-action="buy-charm"
          ${shop.charm.sold || S.gold < shop.charm.price ? "disabled" : ""}>${shop.charm.sold ? "Sold" : `Buy · 🪙 ${shop.charm.price}`}</button></div>` : "";
    const flaskItems = shop.flasks.map((item, i) => {
      const flask = TB.flaskById(item.id);
      return `<div class="shop-item${item.sold ? " sold" : ""}">
        <div class="ware"><div class="w-ico">${flask.icon}</div><h4>${esc(flask.name)}</h4><p>${esc(flask.text)}</p>
        <span class="ctype" style="color:var(--teal-hi)">FLASK</span></div>
        <button type="button" class="buy-btn" data-action="buy-flask" data-index="${i}"
          ${item.sold || S.gold < item.price ? "disabled" : ""}>${item.sold ? "Sold" : `Buy · 🪙 ${item.price}`}</button></div>`;
    }).join("");
    return `<div class="screen-pad" style="justify-content:flex-start">
      <div class="screen-head"><h2>🪙 The Wrecker's Stall</h2>
        <p>“Everything salvaged, everything priced. You have <b style="color:var(--gold)">🪙 ${S.gold} gold</b>.”</p></div>
      <div class="shop-grid">${cardItems}${charmItem}${flaskItems}</div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">
        <button type="button" class="ghost-btn" data-action="shop-remove"
          ${shop.removed || S.gold < shop.removePrice ? "disabled" : ""}>
          ✂️ Remove a card from your deck · 🪙 ${shop.removePrice}${shop.removed ? " (done)" : ""}</button>
        <button type="button" class="big-btn" data-action="leave-shop" style="font-size:17px;padding:11px 34px">Leave &amp; Descend ⬇</button>
      </div>
    </div>`;
  }

  function restHtml() {
    const S = TB.state;
    const healAmt = Math.round(S.maxHp * 0.3);
    return `<div class="screen-pad">
      <div class="screen-head"><h2>🔥 A Dry Ledge</h2>
        <p>Driftwood burns blue with salt. For a moment, the bell sounds far away.</p></div>
      <div class="option-cards">
        <button type="button" class="option-card" data-action="rest-heal">
          <div class="o-ico">🛌</div><h3>Rest</h3>
          <p>Sleep by the brazier. Heal <b>${healAmt} HP</b> (30% of max). You are at ${S.hp}/${S.maxHp} HP.
          ${TB.hasCharm("captains-key") ? "The Captain's Key also lets you upgrade." : ""}</p></button>
        <button type="button" class="option-card" data-action="rest-upgrade">
          <div class="o-ico">🔨</div><h3>Hone a Card</h3>
          <p>Sharpen one card in your deck into its <b>upgraded +</b> form — stronger numbers, sometimes cheaper.</p></button>
      </div>
    </div>`;
  }

  function upgradeHtml() {
    const S = TB.state;
    const seen = new Set();
    const items = [];
    S.deck.forEach((entry, i) => {
      if (entry.up || seen.has(entry.id)) return;
      seen.add(entry.id);
      items.push(cardHtml({ id: entry.id, up: true }, {
        reward: true, attrs: `data-action="upgrade-card" data-index="${i}"`,
      }));
    });
    return `<div class="screen-pad" style="justify-content:flex-start">
      <div class="screen-head"><h2>🔨 Choose a Card to Upgrade</h2>
        <p>${esc(S.message || "Shown in upgraded form. Click to hone it.")}</p></div>
      <div class="choice-row" style="gap:18px">${items.join("") || `<p class="lore">Every card is already upgraded.</p>`}</div>
      ${items.length ? "" : `<button type="button" class="big-btn" data-action="leave-upgrade">Descend ⬇</button>`}
    </div>`;
  }

  function removeHtml() {
    const S = TB.state;
    const seen = new Set();
    const items = [];
    S.deck.forEach((entry, i) => {
      const key = entry.id + (entry.up ? "+" : "");
      if (seen.has(key)) return;
      seen.add(key);
      items.push(cardHtml(entry, { reward: true, attrs: `data-action="remove-card" data-index="${i}"` }));
    });
    return `<div class="screen-pad" style="justify-content:flex-start">
      <div class="screen-head"><h2>✂️ Remove a Card</h2>
        <p>The wrecker feeds it to the tide for 🪙 ${S.shop.removePrice}. A leaner deck draws its best cards more often.</p></div>
      <div class="choice-row" style="gap:18px">${items.join("")}</div>
      <button type="button" class="ghost-btn" data-action="back-shop">Never mind</button>
    </div>`;
  }

  function eventHtml() {
    const S = TB.state, ev = S.event;
    return `<div class="screen-pad">
      <div class="screen-head"><h2>${ev.icon} ${esc(ev.title)}</h2></div>
      <p class="lore" style="font-size:16.5px">${esc(ev.body)}</p>
      <div class="option-cards">
        ${ev.options.map((option, i) => `<button type="button" class="option-card" data-action="event-option" data-index="${i}"
            ${option.needsGold && S.gold < option.needsGold ? "disabled" : ""}>
          <h3>${esc(option.label)}</h3><p>${esc(option.detail)}</p></button>`).join("")}
      </div>
    </div>`;
  }

  function endHtml(won) {
    const S = TB.state;
    const stats = [
      [S.depth + " / " + TB.ROWS, "Depth reached"],
      [S.stats.kills, "Foes sunk"],
      [S.stats.elites, "Elites felled"],
      [S.deck.length, "Cards in deck"],
      [S.charms.length, "Charms found"],
      [S.stats.turns, "Turns taken"],
    ];
    return `<div class="screen-pad">
      <div style="font-size:74px">${won ? "🔔" : "🌊"}</div>
      <div class="screen-head"><h2>${won ? "The Bell Is Silent" : "The Tide Takes You"}</h2>
        <p>${won
          ? "You bind the last echo into a knot of salt and let it sink. Above, for the first night in a century, the harbour sleeps dry."
          : "Your lantern gutters out at depth " + S.depth + ". Somewhere below, the bell rings on — but the tide always deals a new hand."}</p></div>
      <div class="end-stats">${stats.map(([v, label]) =>
        `<div class="end-stat"><b>${v}</b><span>${label}</span></div>`).join("")}</div>
      <p class="lore" style="font-size:13.5px">Seed ${esc(S.seed)} · ${S.stats.cardsPlayed} cards played · ${S.stats.goldEarned} gold earned</p>
      <button type="button" class="big-btn" data-action="restart">${won ? "Descend Again" : "Try a New Descent"} ↻</button>
    </div>`;
  }

  function topbarHtml() {
    const S = TB.state;
    const hpPct = Math.max(0, Math.round((S.hp / S.maxHp) * 100));
    document.getElementById("run-stats").innerHTML =
      `<span class="stat"><span class="heart">♥</span> <b>${S.hp}/${S.maxHp}</b><span class="hpbar"><i style="width:${hpPct}%"></i></span></span>
       <span class="stat"><span class="coin">🪙</span> <b>${S.gold}</b></span>
       <span class="stat">⬇ Depth <b>${S.depth}/${TB.ROWS}</b></span>`;
    document.getElementById("relic-bar").innerHTML = S.charms.map((id) => {
      const charm = TB.charmById(id);
      return `<span class="relic" title="${esc(charm.name)} — ${esc(charm.text)}">${charm.icon}</span>`;
    }).join("");
    document.getElementById("deck-count").textContent = S.deck.length;
    document.getElementById("btn-sound").textContent = TB.isMuted() ? "Sound off" : "Sound on";
  }

  function modalHtml() {
    const root = document.getElementById("modal-root");
    const ui = TB.ui;
    if (!ui.modal) { root.innerHTML = ""; return; }
    let body = "";
    if (ui.modal === "cards") {
      body = `<div class="card-grid">${ui.modalCards.map((entry) => cardHtml(entry, {})).join("") ||
        `<p class="lore">No cards here.</p>`}</div>`;
    } else if (ui.modal === "map") {
      body = `<div style="height:62vh;display:flex">${mapBoardHtml(false)}</div>`;
    } else if (ui.modal === "help") {
      body = `<div class="help-grid">
        <div><b>Goal.</b> Descend 13 depths of branching rooms and silence the Drowned Bell. Death ends the run; a new seed deals a new tower.</div>
        <div><b>Combat.</b> Each turn: draw 5 cards, gain 3 Energy. Click a card (or press <kbd>1</kbd>–<kbd>9</kbd>), then click a foe if it needs a target. <kbd>Space</kbd> ends the turn.</div>
        <div><b>Intents.</b> The badge above each foe is exactly what it will do after your turn — damage, guard, buff or hex. Plan around it.</div>
        <div><b>The tide.</b> Turns alternate Flood and Ebb. Cards marked Flood/Ebb surge on their tide. Watch the banner.</div>
        <div><b>Resonance.</b> Play 3 cards of one suit (Salt 🌊 / Ember 🔥 / Gale 🌬️) in a turn: Salt gains Block, Ember burns all foes, Gale draws and energises.</div>
        <div><b>Statuses.</b> 🧂 Brine damages each turn then fades. 🌀 Weak: attacks -25%. 🎯 Exposed: takes +50%. 💪 Might: attacks +1 each. 🛡️ Block absorbs damage, then fades.</div>
        <div><b>Deckbuilding.</b> Draft 1 of 3 cards after fights (skipping is often right), remove weak cards at shops, upgrade at rests, collect charms from elites and treasure.</div>
        <div><b>Keys.</b> <kbd>1</kbd>–<kbd>9</kbd> select/play card · <kbd>Space</kbd>/<kbd>E</kbd> end turn · <kbd>Esc</kbd> cancel/close · <kbd>D</kbd> deck · <kbd>Tab</kbd> map · <kbd>M</kbd> mute · <kbd>H</kbd> help.</div>
      </div>`;
    }
    root.innerHTML = `<div class="modal-back" data-action="modal-back">
      <div class="modal" role="dialog" aria-label="${esc(ui.modalTitle)}">
        <h2>${esc(ui.modalTitle)}</h2>
        ${ui.modalSub ? `<p class="modal-sub">${esc(ui.modalSub)}</p>` : ""}
        ${body}
        <button type="button" class="ghost-btn modal-close" data-action="modal-close">Close (Esc)</button>
      </div></div>`;
  }

  function render() {
    const S = TB.state;
    topbarHtml();
    const screen = document.getElementById("screen");
    if (S.screen === "title") screen.innerHTML = titleHtml();
    else if (S.screen === "map") screen.innerHTML = mapHtml();
    else if (S.screen === "combat") screen.innerHTML = combatHtml();
    else if (S.screen === "reward") screen.innerHTML = rewardHtml();
    else if (S.screen === "shop") screen.innerHTML = shopHtml();
    else if (S.screen === "rest") screen.innerHTML = restHtml();
    else if (S.screen === "upgrade") screen.innerHTML = upgradeHtml();
    else if (S.screen === "remove") screen.innerHTML = removeHtml();
    else if (S.screen === "event") screen.innerHTML = eventHtml();
    else if (S.screen === "victory") screen.innerHTML = endHtml(true);
    else if (S.screen === "defeat") screen.innerHTML = endHtml(false);
    modalHtml();
  }

  // Floating combat numbers and toasts live outside the repainted screen.
  TB.floatNumber = function (fighterKey, text, cls) {
    const el = document.querySelector(`[data-fighter="${fighterKey}"]`);
    if (!el) return;
    const num = document.createElement("div");
    num.className = "float-num " + (cls || "dmg");
    num.textContent = text;
    num.style.left = 38 + Math.random() * 26 + "%";
    num.style.top = "16%";
    el.appendChild(num);
    setTimeout(() => num.remove(), 1100);
  };

  TB.shakeFighter = function (fighterKey) {
    const el = document.querySelector(`[data-fighter="${fighterKey}"]`);
    if (!el) return;
    el.classList.remove("hit");
    void el.offsetWidth;
    el.classList.add("hit");
  };

  TB.showToast = function (text) {
    const root = document.getElementById("toast-root");
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = text;
    root.appendChild(toast);
    setTimeout(() => { toast.style.opacity = "0"; toast.style.transition = "opacity .4s"; }, 2100);
    setTimeout(() => toast.remove(), 2600);
    while (root.children.length > 2) root.firstChild.remove();
  };

  TB.render = render;
  TB.cardHtml = cardHtml;
})();
