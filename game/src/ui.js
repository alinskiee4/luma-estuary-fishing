// ui.js — the interface around the water: HUD, prompts, meters, the catch
// card, and the two panels that prove the day was worth something —
// the catch log and the pier shop.

import { SPOTS, SPECIES, SPECIES_COUNT, BAITS, UPGRADES, clockLabel, dayPhase, tideFor, tournamentTier } from "./world.js";
import { currentBait, upgradePrice } from "./fishing.js";
import { nextOpenQuest, questProgressText } from "./quests.js";

const $ = (id) => document.getElementById(id);

export function createUI(handlers) {
  const ui = {
    panel: null, // "log" | "shop" | null
    els: {
      day: $("hud-day"), clock: $("hud-clock"), weather: $("hud-weather"), tide: $("hud-tide"),
      coins: $("hud-coins"), caught: $("hud-caught"), worth: $("hud-worth"),
      prompt: $("prompt"), toast: $("toast"),
      powerWrap: $("power-wrap"), powerFill: $("power-fill"), powerLabel: $("power-label"),
      fightWrap: $("fight-wrap"), tensionFill: $("tension-fill"),
      tensionLabel: $("tension-label"), staminaFill: $("stamina-fill"),
      distanceLabel: $("distance-label"),
      catchCard: $("catch-card"), catchName: $("catch-name"),
      catchDetail: $("catch-detail"), catchValue: $("catch-value"),
      panel: $("panel"), panelTitle: $("panel-title"),
      panelBody: $("panel-body"), panelFoot: $("panel-foot"),
      baitName: $("bait-name"), logCount: $("log-count"), soundState: $("sound-state"),
      questCount: $("quest-count"),
      trackerQuest: $("tracker-quest"), trackerStreak: $("tracker-streak"), trackerTournament: $("tracker-tournament"),
      trackerForecast: $("tracker-forecast"),
      spots: [...document.querySelectorAll(".spot")],
    },
  };

  ui.els.spots.forEach((btn) => {
    btn.addEventListener("click", () => handlers.onSpot(Number(btn.dataset.spot)));
  });
  $("bait-btn").addEventListener("click", () => handlers.onBait());
  $("log-btn").addEventListener("click", () => togglePanel(ui, "log", handlers));
  $("quest-btn").addEventListener("click", () => togglePanel(ui, "quests", handlers));
  $("shop-btn").addEventListener("click", () => togglePanel(ui, "shop", handlers));
  $("sound-btn").addEventListener("click", () => handlers.onSound());
  $("panel-close").addEventListener("click", () => closePanel(ui));
  return ui;
}

export function closePanel(ui) {
  ui.panel = null;
  ui.els.panel.classList.add("hidden");
}

export function togglePanel(ui, which, handlers) {
  if (ui.panel === which) { closePanel(ui); return; }
  ui.panel = which;
  ui.els.panel.classList.remove("hidden");
  handlers.onPanelOpen(which);
}

function promptFor(game) {
  switch (game.phase) {
    case "idle": {
      const quest = nextOpenQuest(game);
      const phase = dayPhase(game.clock);
      return quest
        ? `${phase.name} — ${phase.hint}. Quest: ${quest.label} (${questProgressText(quest)}) +${quest.bonus}c — hold SPACE to cast`
        : "All quests done! Hold SPACE or mouse to charge your cast — release in the marked zone";
    }
    case "charging": return "Release in the white zone for a sweet cast…";
    case "flying": return "Away it goes…";
    case "waiting":
      return game.cast && game.cast.nibbles > 0
        ? "Nibbles… wait for the splash and the !"
        : "Watch the shadows gather. Wait for the splash…";
    case "bite": return "BITE! Press SPACE or click NOW!";
    case "fighting":
      return game.cast && game.cast.surge > 0
        ? "It surges — RELEASE! Let the line breathe"
        : "Hold SPACE / mouse to reel it in";
    case "caught": return "Counted in the log. Hold SPACE to cast again";
    default: return "";
  }
}

export function syncUI(ui, game) {
  const e = ui.els;
  e.day.textContent = game.day;
  e.clock.textContent = clockLabel(game.clock);
  e.weather.textContent = game.weather.name;
  const tide = tideFor(game.clock, game.day);
  if (e.tide) e.tide.textContent = `${tide.name.replace(" Tide", "").replace(" Water", "")} ${tide.arrow}`;
  e.coins.textContent = game.coins;
  e.caught.textContent = `${game.dayCaught} fish`;
  e.worth.textContent = `${game.dayWorth}c`;
  e.prompt.innerHTML = promptFor(game).replaceAll("SPACE", "<kbd>SPACE</kbd>");
  const bait = currentBait(game);
  e.baitName.textContent = `${bait.name} ×${game.baitStock[bait.id] || 0}`;
  const discovered = Object.keys(game.collection || {}).length;
  e.logCount.textContent = `${game.log.length} entries · ${discovered}/${SPECIES_COUNT} species`;
  const openQuests = (game.quests || []).filter((q) => q.have < q.need).length;
  e.questCount.textContent = openQuests ? `${openQuests} of 4 open` : "all 4 complete!";
  const quest = nextOpenQuest(game);
  e.trackerQuest.textContent = quest
    ? `Quest: ${quest.label} (${questProgressText(quest)}) +${quest.bonus}c`
    : "Quests: all complete";
  e.trackerStreak.textContent = `Streak ×${game.streak}${game.streak >= 3 ? " — hot hand!" : ""}`;
  e.trackerForecast.textContent = `Tide: ${tide.name} ${tide.arrow} · bites ×${tide.bite} · value ×${tide.value}`;
  if (e.trackerTournament) e.trackerTournament.textContent =
    `Tide Tournament: ${game.tournament || 0} pts · ${tournamentTier(game.tournament || 0)}`;
  e.spots.forEach((btn, i) => btn.classList.toggle("active", i === game.spotIndex));

  if (game.toast && game.time < game.toastUntil) {
    e.toast.textContent = game.toast;
    e.toast.classList.remove("hidden");
  } else {
    e.toast.classList.add("hidden");
  }

  const charging = game.phase === "charging" && game.cast;
  e.powerWrap.classList.toggle("hidden", !charging);
  if (charging) {
    e.powerFill.style.width = `${Math.round(game.cast.power * 100)}%`;
    const metres = Math.round(4 + game.cast.power * (15 + game.upgrades.rod * 3));
    e.powerLabel.textContent = `${metres} m`;
  }

  const fighting = game.phase === "fighting" && game.cast;
  e.fightWrap.classList.toggle("hidden", !fighting);
  if (fighting) {
    const t = game.cast.tension;
    e.tensionFill.style.width = `${Math.min(100, Math.round(t * 100))}%`;
    e.tensionLabel.textContent = t > 0.82 ? "SNAP RISK!" : game.cast.surge > 0 ? "surging!" : "steady";
    e.tensionLabel.style.color = t > 0.82 ? "#ff9a8a" : "";
    const maxStamina = 0.55 + SPECIES[game.cast.hooked.speciesId].fight * 0.6 + game.cast.hooked.kg * 0.06;
    e.staminaFill.style.width = `${Math.max(0, Math.min(100, (game.cast.stamina / maxStamina) * 100))}%`;
    e.distanceLabel.textContent = `${game.cast.fishDist.toFixed(1)} m out`;
  }

  const caught = game.phase === "caught" && game.cast && game.cast.hooked;
  e.catchCard.classList.toggle("hidden", !caught);
  if (caught) {
    const fish = game.cast.hooked;
    const entry = game.log[0];
    e.catchName.textContent = SPECIES[fish.speciesId].name;
    e.catchDetail.textContent =
      `${fish.kg.toFixed(2)} kg · ${fish.cm} cm · ${entry ? entry.spot : SPOTS[game.spotIndex].name}` +
      ` · catch #${game.dayCaught} today · streak ×${game.streak}`;
    const bonuses = [];
    if (entry && entry.perfect) bonuses.push(`perfect +${entry.perfectBonus}c`);
    if (entry && entry.streakBonus) bonuses.push(`streak +${entry.streakBonus}c`);
    if (entry && entry.discoveryBonus) bonuses.push(`new species +${entry.discoveryBonus}c`);
    if (entry && entry.tideBonus) bonuses.push(`${entry.tide || "tide"} +${entry.tideBonus}c`);
    e.catchValue.textContent =
      `+${entry ? entry.value : fish.value} coins to today's worth (${game.dayWorth}c)` +
      (bonuses.length ? ` · ${bonuses.join(" · ")}` : "");
  }
}

export function renderLogPanel(ui, game) {
  ui.els.panelTitle.textContent = "Catch Log & Almanac";
  const discovered = Object.keys(game.collection || {}).length;
  const almanac = Object.entries(SPECIES).map(([id, s]) => {
    const record = (game.collection || {})[id];
    return record
      ? `<div class="almanac-cell"><span class="fish-name">${s.name}</span>
           <span class="fish-meta">×${record.count} · best ${record.bestKg.toFixed(2)} kg</span></div>`
      : `<div class="almanac-cell unknown"><span>??? ${s.rarity}</span>
           <span class="fish-meta">${s.depth[0]}–${s.depth[1]} m</span></div>`;
  }).join("");
  const recent = game.log.length === 0
    ? `<p class="panel-note">No fish yet. The estuary is patient — cast into the lantern light.</p>`
    : game.log.slice(0, 4).map((entry) => `
      <div class="log-row">
        <div>
          <span class="fish-name">${entry.species}</span>
          ${entry.rarity === "rare" || entry.rarity === "legendary"
            ? `<span class="rare-tag">${entry.rarity.toUpperCase()}</span>` : ""}
          ${entry.perfect ? `<span class="rare-tag">PERFECT</span>` : ""}
          <div class="fish-meta">Day ${entry.day} · ${clockLabel(entry.clock)} · ${entry.spot}</div>
        </div>
        <div style="text-align:right">
          <div>${entry.kg.toFixed(2)} kg · ${entry.cm} cm</div>
          <div class="fish-value">+${entry.value}c</div>
        </div>
      </div>`).join("");
  ui.els.panelBody.innerHTML =
    `<h3 class="panel-h">Almanac — ${discovered} of ${SPECIES_COUNT} species discovered</h3>` +
    `<div class="almanac-grid">${almanac}</div>` +
    `<h3 class="panel-h">Recent catches</h3>${recent}`;
  ui.els.panelFoot.innerHTML =
    `Today: <b>${game.dayCaught} fish</b> worth <b>${game.dayWorth}c</b>` +
    ` · best ${game.bestKg ? game.bestKg.toFixed(2) + " kg" : "—"}` +
    ` · streak ×${game.streak} · purse ${game.coins}c`;
}

export function renderQuestPanel(ui, game) {
  ui.els.panelTitle.textContent = "Pier Quests";
  const rows = (game.quests || []).map((quest) => `
    <div class="quest-row ${quest.have >= quest.need ? "done" : ""}">
      <div>
        <span class="fish-name">${quest.have >= quest.need ? "✓ " : ""}${quest.label}</span>
        <div class="fish-meta">progress ${questProgressText(quest)}</div>
      </div>
      <div class="fish-value">+${quest.bonus}c</div>
    </div>`).join("");
  ui.els.panelBody.innerHTML =
    `<p class="panel-note">Four quests a day, paid the moment they complete.
     Perfect strikes pay +50%, a catch streak adds up to +40c, and a new
     almanac species pays +25c.</p>${rows}` +
    `<h3 class="panel-h">Records</h3>
     <div class="quest-row"><span>Best fish</span><span class="fish-value">${game.bestKg ? game.bestKg.toFixed(2) + " kg" : "—"}</span></div>
     <div class="quest-row"><span>Best streak</span><span class="fish-value">×${game.bestStreak}</span></div>
     <div class="quest-row"><span>Perfect strikes</span><span class="fish-value">${game.perfects}</span></div>
     <div class="quest-row"><span>All-time catches</span><span class="fish-value">${game.totalCaught}</span></div>
     <h3 class="panel-h">Tide Tournament</h3>
     <div class="quest-row"><span>${tournamentTier(game.tournament || 0)} — points from value, rarity &amp; perfect strikes</span><span class="fish-value">${game.tournament || 0} pts</span></div>` +
    (game.forecast && game.forecast.length
      ? `<h3 class="panel-h">Forecast</h3><p class="panel-note">Next evenings: ${
          game.forecast.map((w) => `${w.name} (bites ×${w.bite})`).join(" → ")}</p>`
      : "");
  ui.els.panelFoot.innerHTML =
    `Today: <b>${game.dayCaught} fish</b> worth <b>${game.dayWorth}c</b> · purse ${game.coins}c`;
}

export function renderShopPanel(ui, game, handlers) {
  ui.els.panelTitle.textContent = "Pier Shop";
  const baitRows = BAITS.map((bait) => `
    <div class="shop-cell">
      <div>
        <h3>${bait.name} <small style="color:#ffd166">×${game.baitStock[bait.id] || 0}</small></h3>
        <p>${bait.note}</p>
      </div>
      <button class="buy-btn" data-buy-bait="${bait.id}" ${game.coins < bait.price * 5 ? "disabled" : ""}>
        5/${bait.price * 5}c
      </button>
    </div>`).join("");
  const upgradeRows = UPGRADES.map((upgrade) => {
    const level = game.upgrades[upgrade.id];
    const price = upgradePrice(game, upgrade);
    const pips = "●".repeat(level) + "○".repeat(upgrade.max - level);
    return `
    <div class="shop-cell">
      <div>
        <h3>${upgrade.name} <small style="color:#ffd166">${pips}</small></h3>
        <p>${upgrade.note}</p>
      </div>
      ${price === null
        ? `<button class="buy-btn" disabled>MAX</button>`
        : `<button class="buy-btn" data-buy-upgrade="${upgrade.id}" ${game.coins < price ? "disabled" : ""}>${price}c</button>`}
    </div>`;
  }).join("");
  ui.els.panelBody.innerHTML =
    `<p class="panel-note">The pier buys today's catch at dusk's end (${game.dayWorth}c so far).
     Bait and tackle that change the cast:</p>
     <h3 class="panel-h">Bait tin — six baits</h3><div class="shop-grid">${baitRows}</div>
     <h3 class="panel-h">Tackle — six upgrades</h3><div class="shop-grid">${upgradeRows}</div>`;
  ui.els.panelFoot.innerHTML =
    `Purse <b>${game.coins}c</b> · today's catch worth <b>${game.dayWorth}c</b> (${game.dayCaught} fish)`;
  ui.els.panelBody.querySelectorAll("[data-buy-bait]").forEach((btn) => {
    btn.addEventListener("click", () => handlers.onBuyBait(btn.dataset.buyBait));
  });
  ui.els.panelBody.querySelectorAll("[data-buy-upgrade]").forEach((btn) => {
    btn.addEventListener("click", () => handlers.onBuyUpgrade(btn.dataset.buyUpgrade));
  });
}

export function refreshPanel(ui, game, handlers) {
  if (ui.panel === "log") renderLogPanel(ui, game);
  if (ui.panel === "quests") renderQuestPanel(ui, game);
  if (ui.panel === "shop") renderShopPanel(ui, game, handlers);
}
