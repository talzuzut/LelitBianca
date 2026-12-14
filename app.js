/* =========================================================================
   Bianca × Canopy — UI (v7.3)
   State is saved to localStorage under "bianca.v7.*". Every GitHub Pages
   site of the same user shares one origin, so keys are namespaced.
   ========================================================================= */
(function () {
  "use strict";
  const R = window.BiancaRecipes;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt1 = n => Number(n).toFixed(1);

  const KEY_STATE = "bianca.v7.state";
  const KEY_BAGS = "bianca.v7.bags";
  const KEY_THEME = "bianca.v7.theme";
  const OLD_DEFAULT_CALIB = { 100: 6.5, 75: 4.9, 50: 3.2, 25: 1.9 };

  const Store = {
    get(k, fb) { try { const raw = localStorage.getItem(k); return raw !== null ? JSON.parse(raw) : fb; } catch (e) { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  function contrastInk(hex) {
    const h = String(hex || "").replace("#", "");
    if (h.length !== 6) return "#121518";
    const [r, g, b] = [0, 2, 4].map(i => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const cDark = (lum + 0.05) / 0.056;
    const cLight = 1.05 / (lum + 0.05);
    return cDark >= cLight ? "#121518" : "#FFFFFF";
  }

  /* ---------- Theme preference ---------- */
  function loadTheme() {
    try {
      const t = localStorage.getItem(KEY_THEME);
      return t === "light" || t === "dark" ? t : "auto";
    } catch (e) { return "auto"; }
  }
  let themePref = loadTheme();
  function applyTheme(t) {
    themePref = t === "light" || t === "dark" ? t : "auto";
    try {
      if (themePref === "auto") localStorage.removeItem(KEY_THEME);
      else localStorage.setItem(KEY_THEME, themePref);
    } catch (e) {}
    if (themePref === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.dataset.theme = themePref;
    const metaL = $("themeMetaLight"), metaD = $("themeMetaDark");
    if (metaL && metaD) {
      metaL.content = themePref === "dark" ? "#121518" : "#E7EAEC";
      metaD.content = themePref === "light" ? "#E7EAEC" : "#121518";
    }
    const seg = $("themeSeg");
    if (seg) {
      seg.querySelectorAll(".seg-btn").forEach(b => b.setAttribute("aria-checked", String(b.dataset.val === themePref)));
      syncRadioTabindex(seg);
    }
  }

  /* ---------- State ---------- */
  function isOldDefaultCalib(c) {
    if (!c || typeof c !== "object") return false;
    return R.CALIB_POINTS.every(p => Math.abs(Number(c[p]) - OLD_DEFAULT_CALIB[p]) < 0.01);
  }
  function freshState() {
    return { series: null, agBySeries: {}, drink: "straight", recipeBy: {}, tweaks: {}, dose: 19, calib: { ...R.DEFAULT_CALIB }, sound: true };
  }
  function loadState() {
    const s = Store.get(KEY_STATE, null);
    const st = freshState();
    if (!s || s.v !== 7) return st;
    if (R.seriesById(s.series)) st.series = s.series;
    if (R.DRINKS.includes(s.drink)) st.drink = s.drink;
    if (s.agBySeries && typeof s.agBySeries === "object") st.agBySeries = s.agBySeries;
    if (s.recipeBy && typeof s.recipeBy === "object") st.recipeBy = s.recipeBy;
    if (s.tweaks && typeof s.tweaks === "object") st.tweaks = s.tweaks;
    st.dose = clamp(Number(s.dose) || 19, 14, 22);
    st.calib = isOldDefaultCalib(s.calib) ? { ...R.DEFAULT_CALIB } : R.sanitizeCalib(s.calib);
    st.sound = s.sound !== false;
    return st;
  }
  const state = loadState();
  const ui = { tab: state.series ? "brew" : "coffee", sym: null, fixStep: 0, p: null, live: null, activeStep: null, lastRecipeSig: "", lastSymBuilt: false };

  let saveTimer = null;
  function flush() {
    clearTimeout(saveTimer); saveTimer = null;
    Store.set(KEY_STATE, { v: 7, ...state, savedAt: Date.now() });
  }
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 250); }
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  /* ---------- Bags (with one-time v6 migration) ---------- */
  function migrateV6Bags() {
    const old = Store.get("bv3_savedBags", []);
    if (!Array.isArray(old)) return [];
    const styleMap = { lever: "lever", blooming: "blooming", allonge: "allonge", turbo: "gusher", slayer: "lever", classic: "lever" };
    return old.filter(b => b && b.id !== "seed-69").map(b => {
      const ag = clamp(Math.round(Number(b.ag) || 74), R.AG_MIN, R.AG_MAX);
      const s = R.seriesForAg(ag);
      let drink = b.drink === "milk" || b.drink === "iced" ? "milk" : "straight";
      if (!R.recipesFor(s.id, drink).length) drink = "straight";
      const list = R.recipesFor(s.id, drink);
      const want = styleMap[b.style] || "lever";
      const recipe = list.some(x => x.id === want) ? want : list[0].id;
      return {
        id: String(b.id || "bag-" + Date.now()), name: String(b.name || `Canopy ${ag} AG`), notes: String(b.notes || ""),
        series: s.id, ag, drink, recipe, dose: 19,
        tweaks: { temp: Number(b.tweaks && b.tweaks.temp) || 0, ratio: Number(b.tweaks && b.tweaks.ratio) || 0 }
      };
    });
  }
  let bags = Store.get(KEY_BAGS, null);
  if (!Array.isArray(bags)) { bags = migrateV6Bags(); Store.set(KEY_BAGS, bags); }
  const saveBags = () => Store.set(KEY_BAGS, bags);

  /* ---------- Derived values ---------- */
  const combo = () => `${state.series}|${state.drink}`;
  function currentAg() {
    const s = R.seriesById(state.series);
    if (!s) return null;
    const v = Number(state.agBySeries[s.id]);
    return v >= s.min && v <= s.max ? v : R.defaultAg(s);
  }
  function currentRecipeId() {
    if (!state.series) return null;
    const list = R.recipesFor(state.series, state.drink);
    if (!list.length) return null;
    const saved = state.recipeBy[combo()];
    return list.some(r => r.id === saved) ? saved : list[0].id;
  }
  const tweakKey = rid => `${combo()}|${rid}`;
  const tweaksFor = rid => ({ temp: 0, ratio: 0, ...(state.tweaks[tweakKey(rid)] || {}) });
  const hasTweaks = t => t.temp !== 0 || Math.abs(t.ratio) > 0.001;
  function buildCurrent() {
    const rid = currentRecipeId();
    if (!rid) return null;
    return R.build(rid, { seriesId: state.series, ag: currentAg(), drink: state.drink, dose: state.dose, tweaks: tweaksFor(rid), calib: state.calib });
  }

  /* ---------- Roving tabindex & arrow-key radiogroup helper ---------- */
  function syncRadioTabindex(group) {
    const radios = Array.from(group.querySelectorAll('[role="radio"]:not(:disabled)'));
    if (!radios.length) return;
    const checked = radios.find(r => r.getAttribute("aria-checked") === "true") || radios[0];
    radios.forEach(r => { r.tabIndex = r === checked ? 0 : -1; });
  }
  function initRadioGroup(group) {
    group.addEventListener("keydown", e => {
      const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
      if (!keys.includes(e.key)) return;
      const radios = Array.from(group.querySelectorAll('[role="radio"]:not(:disabled)'));
      if (!radios.length) return;
      const cur = radios.indexOf(document.activeElement);
      if (cur === -1) return;
      e.preventDefault();
      let idx = cur;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") idx = (cur + 1) % radios.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") idx = (cur - 1 + radios.length) % radios.length;
      else if (e.key === "Home") idx = 0;
      else if (e.key === "End") idx = radios.length - 1;
      radios[idx].focus();
      radios[idx].click();
    });
  }

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------- Render: Coffee tab, Brew header & Recipe pickers ---------- */
  function renderTiles() {
    $("seriesTiles").innerHTML = R.SERIES.map(s => `
      <button type="button" class="tile" role="radio" aria-checked="${s.id === state.series}" data-series="${s.id}" style="--c:${s.color}">
        <b>${esc(s.name)}</b>
        <small class="tile-roast">${esc(s.roast)}</small>
        <span>${s.min}–${s.max}</span>
      </button>`).join("");
    syncRadioTabindex($("seriesTiles"));
  }

  function renderCoffee() {
    const s = R.seriesById(state.series);
    document.documentElement.style.setProperty("--roast", s ? s.color : "#8F9AA4");
    const tiles = $("seriesTiles");
    tiles.querySelectorAll(".tile").forEach(b => b.setAttribute("aria-checked", String(b.dataset.series === state.series)));
    syncRadioTabindex(tiles);

    $("pickHint").hidden = !!s;
    $("coffeeMore").hidden = !s;
    $("brewEmpty").hidden = !!s;
    $("brewCoffeeBar").hidden = !s;
    if (!s) return;

    const ag = currentAg();
    $("agVal").textContent = ag;
    $("agMinus").disabled = ag <= s.min;
    $("agPlus").disabled = ag >= s.max;
    const range = $("agRange");
    range.min = s.min;
    range.max = s.max;
    range.value = ag;
    $("agMinL").textContent = `${s.min} darker`;
    $("agMaxL").textContent = `lighter ${s.max}`;

    ["drinkSeg", "brewDrinkSeg"].forEach(id => {
      const seg = $(id);
      seg.querySelectorAll(".seg-btn").forEach(b => b.setAttribute("aria-checked", String(b.dataset.val === state.drink)));
      syncRadioTabindex(seg);
    });

    $("brewBagTitle").textContent = `${s.name} · ${ag} AG`;
    $("brewBagSub").textContent = `${s.roast} · Tap to change`;

    const p = ui.p;
    $("goBrewBtn").textContent = p ? `Brew ${p.name}` : "Go to Brew";
  }

  function renderRecipes() {
    const s = R.seriesById(state.series);
    $("recipeSection").hidden = !s;
    if (!s) return;
    const list = R.recipesFor(s.id, state.drink);
    const rid = currentRecipeId();
    const sig = list.map(r => `${r.id}:${r.fit}`).join("|");
    const cardMarkup = list.map(r => `
      <button type="button" class="rcard" role="radio" aria-checked="${r.id === rid}" data-recipe="${r.id}">
        <div><b>${esc(r.name)}</b><span>${esc(r.emphasis)}</span></div>
        ${r.fit === "best" ? `<span class="best">★ Best fit</span>` : ""}
      </button>`).join("");

    const rebuild = sig !== ui.lastRecipeSig;
    ui.lastRecipeSig = sig;

    ["recipeCards", "coffeeRecipeCards"].forEach(id => {
      const container = $(id);
      container.hidden = list.length === 0;
      if (rebuild) {
        container.innerHTML = cardMarkup;
      } else {
        container.querySelectorAll(".rcard").forEach(b => b.setAttribute("aria-checked", String(b.dataset.recipe === rid)));
      }
      syncRadioTabindex(container);
    });

    const others = !list.length ? R.seriesWith(state.drink) : [];
    const emptyMsg = !list.length
      ? `${s.name} is best straight. For milk, use ${others.join(", ").replace(/, ([^,]*)$/, " or $1")}.`
      : "";
    ["emptyState", "coffeeEmptyState"].forEach(id => {
      const el = $(id);
      el.hidden = list.length > 0;
      if (emptyMsg) el.textContent = emptyMsg;
    });
  }

  /* ---------- Unified Plate: 3 Readouts + Graph + Steps together ---------- */
  function syncStepHighlight() {
    const active = ui.activeStep;
    $("graph").querySelectorAll(".g-band, .g-pband").forEach(el => {
      el.classList.toggle("active", active !== null && Number(el.dataset.step) === active);
    });
    $("stepsList").querySelectorAll(".step").forEach(el => {
      el.classList.toggle("active", active !== null && Number(el.dataset.step) === active);
    });
  }

  function renderPlate(p) {
    $("plate").hidden = !p;
    if (!p) return;
    if (ui.activeStep !== null && ui.activeStep >= p.steps.length) ui.activeStep = null;

    $("pName").textContent = p.name;
    $("pSub").textContent = `${p.seriesName} ${p.ag} · ${p.drink === "milk" ? "Milk" : "Straight"} · Grind: ${p.grind.toLowerCase()}`;
    $("rTemp").innerHTML = `${p.temp}<small>°C</small>`;
    $("rTempS").textContent = `${Math.round(p.temp * 1.8 + 32)} °F`;
    $("rYield").innerHTML = `${p.dose}<span class="arrow">→</span>${p.yieldG}<small>g</small>`;
    $("rYieldS").textContent = `1 : ${p.ratio}`;
    $("rTime").innerHTML = `~${p.estTotal}<small>s</small>`;
    $("tweakChip").hidden = !hasTweaks(tweaksFor(p.id));

    $("stepsList").innerHTML = p.steps.map(st => {
      const padTxt = st.paddle[0] === st.paddle[1] ? `${st.paddle[0]}%` : `${st.paddle[0]}→${st.paddle[1]}%`;
      return `
      <li class="step${ui.activeStep === st.idx ? " active" : ""}" data-step="${st.idx}" style="--c:${st.color};--c-ink:${contrastInk(st.color)}">
        <span class="step-n">${st.idx + 1}</span>
        <div>
          <div class="step-a"><strong>${esc(st.title)}:</strong> ${esc(st.action)}</div>
          <div class="step-c">${esc(st.cue)}</div>
        </div>
        <div class="step-meta">
          <span class="step-t">${Math.round(st.start)}–${Math.round(st.end)} s</span>
          <span class="step-p">Paddle ${padTxt}</span>
        </div>
      </li>`;
    }).join("");

    renderGraph(p);
  }

  function renderGraph(p) {
    const wrap = $("graphWrap");
    const W = Math.round(clamp(wrap.clientWidth - 20 || 340, 280, 640));
    const H = 256;
    const L = 36, Rt = 14, bandY = 4, bandH = 22, pTop = 38, pBot = 152, aTop = 178, aBot = 234;
    const maxT = Math.max(12, p.estTotal);
    const x = t => L + (t / maxT) * (W - L - Rt);
    const yB = b => pBot - (clamp(b, 0, 10) / 10) * (pBot - pTop);
    const yA = a => aBot - (clamp(a, 0, 100) / 100) * (aBot - aTop);

    let o = "";

    const majorT = maxT <= 20 ? 2 : (maxT > 48 && W < 340 ? 10 : 5);
    const minorT = maxT <= 35 ? 1 : 2.5;
    for (let t = 0; t <= maxT + 0.01; t += majorT) {
      const tx = x(Math.min(t, maxT));
      o += `<line class="g-grid-v" x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${pTop}" y2="${pBot}"/>`;
      o += `<line class="g-grid-v" x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${aTop}" y2="${aBot}"/>`;
      o += `<text class="g-axis" x="${tx.toFixed(1)}" y="${H - 4}" text-anchor="middle">${Math.round(t)}s</text>`;
    }
    for (let t = 0; t <= maxT + 0.01; t += minorT) {
      const tx = x(Math.min(t, maxT));
      o += `<line class="g-tick" x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${aBot}" y2="${aBot + 4}"/>`;
    }

    for (let b = 0; b <= 10; b += 1) {
      const yy = yB(b).toFixed(1);
      const isMajor = b % 2 === 0;
      o += `<line class="${isMajor ? "g-grid" : "g-grid-minor"}" x1="${L}" x2="${W - Rt}" y1="${yy}" y2="${yy}"/>`;
      o += `<text class="${isMajor ? "g-axis" : "g-axis-minor"}" x="${L - 7}" y="${(yB(b) + 3.5).toFixed(1)}" text-anchor="end">${b}</text>`;
      if (b < 10) {
        const halfY = yB(b + 0.5).toFixed(1);
        o += `<line class="g-tick" x1="${L - 3}" x2="${L}" y1="${halfY}" y2="${halfY}"/>`;
      }
    }
    o += `<text class="g-lane" x="${L - 7}" y="${pTop - 6}" text-anchor="end">bar</text>`;

    [0, 25, 50, 75, 100].forEach(a => {
      const yy = yA(a).toFixed(1);
      const isMajor = a % 50 === 0;
      o += `<line class="${isMajor ? "g-grid" : "g-grid-minor"}" x1="${L}" x2="${W - Rt}" y1="${yy}" y2="${yy}"/>`;
      o += `<text class="${isMajor ? "g-axis" : "g-axis-minor"}" x="${L - 7}" y="${(yA(a) + 3.5).toFixed(1)}" text-anchor="end">${a}%</text>`;
    });
    o += `<text class="g-lane" x="${L}" y="${aTop - 7}">Paddle</text>`;

    const line = [];
    const dots = [];
    p.steps.forEach(st => {
      const x1 = x(st.start), x2 = x(st.end), w = Math.max(2, x2 - x1);
      const active = ui.activeStep === st.idx ? " active" : "";

      if (st.idx > 0) {
        o += `<line class="g-phase-div" x1="${x1.toFixed(1)}" x2="${x1.toFixed(1)}" y1="${bandY + bandH + 2}" y2="${aBot}"/>`;
      }

      o += `<g class="g-band${active}" data-step="${st.idx}" role="button" tabindex="0" aria-label="Step ${st.idx + 1}: ${esc(st.title)}">`;
      o += `<rect x="${(x1 + 1).toFixed(1)}" y="${bandY}" width="${Math.max(2, w - 2).toFixed(1)}" height="${bandH}" rx="6" fill="${st.color}" fill-opacity="0.28" stroke="${st.color}" stroke-opacity="0.72"/>`;
      if (w > 18) o += `<text class="g-band-t" x="${(x1 + w / 2).toFixed(1)}" y="${bandY + 15}" text-anchor="middle">${w > 62 ? esc(st.title) : st.idx + 1}</text>`;
      o += `</g>`;

      const [[l0, h0], [l1, h1]] = st.bar;
      o += `<path class="g-pband${active}" data-step="${st.idx}" d="M${x1.toFixed(1)},${yB(h0).toFixed(1)} L${x2.toFixed(1)},${yB(h1).toFixed(1)} L${x2.toFixed(1)},${yB(l1).toFixed(1)} L${x1.toFixed(1)},${yB(l0).toFixed(1)} Z" fill="${st.color}" fill-opacity="0.22" stroke="${st.color}" stroke-opacity="0.58" stroke-width="1"/>`;
      const m0 = (l0 + h0) / 2, m1 = (l1 + h1) / 2;
      o += `<line class="g-mid" x1="${x1.toFixed(1)}" y1="${yB(m0).toFixed(1)}" x2="${x2.toFixed(1)}" y2="${yB(m1).toFixed(1)}" stroke="${st.color}"/>`;

      line.push([x1, yA(st.paddle[0])], [x2, yA(st.paddle[1])]);
      dots.push([x1, yA(st.paddle[0])], [x2, yA(st.paddle[1])]);
    });

    o += `<path class="g-paddle" d="M ${line.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" L ")}"/>`;
    const seen = new Set();
    dots.forEach(([dx, dy]) => {
      const k = `${Math.round(dx)},${Math.round(dy)}`;
      if (seen.has(k)) return;
      seen.add(k);
      o += `<circle class="g-paddle-dot" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="2.8"/>`;
    });

    const svg = $("graph");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = o;
  }

  /* ---------- Render: Fix ---------- */
  function renderFix() {
    const p = ui.p;
    $("fixFor").textContent = p ? `For ${p.name} · ${p.seriesName} ${p.ag}` : "Pick a coffee on Coffee tab first.";
    const grid = $("symGrid");
    if (!ui.lastSymBuilt) {
      ui.lastSymBuilt = true;
      grid.innerHTML = R.SYMPTOMS.map(s => `
        <button type="button" class="sym" role="radio" aria-checked="${ui.sym === s.id}" data-sym="${s.id}" ${p ? "" : "disabled"}>
          <b>${esc(s.label)}</b><span>${esc(s.hint)}</span>
        </button>`).join("");
    } else {
      grid.querySelectorAll(".sym").forEach(b => {
        b.setAttribute("aria-checked", String(ui.sym === b.dataset.sym));
        b.disabled = !p;
      });
    }
    syncRadioTabindex(grid);
    const steps = p && ui.sym ? R.fixesFor(ui.sym, p.id) : [];
    $("fixSteps").innerHTML = steps.map((st, i) => `
      <li class="fix-step ${i < ui.fixStep ? "done" : i === ui.fixStep ? "next" : ""}">
        <span class="n">${i < ui.fixStep ? "✓" : i + 1}</span>
        <div><b>${esc(st.label)}</b><span>${esc(st.why)}</span></div>
      </li>`).join("");
    $("fixActions").hidden = !steps.length;
    const next = steps[ui.fixStep];
    const btn = $("fixApply");
    btn.disabled = !next;
    btn.textContent = !next ? "All steps tried" : next.delta ? `Apply step ${ui.fixStep + 1}` : `Done, next step`;
  }

  /* ---------- Render: Bags ---------- */
  const ICON_DEL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
  function renderBags() {
    const p = ui.p;
    $("saveSummary").textContent = p ? `${p.seriesName} ${p.ag} · ${p.name}` : "";
    $("bagSave").disabled = !p;
    const list = $("bagList");
    if (!bags.length) { list.innerHTML = `<p class="empty">Nothing saved yet.</p>`; return; }
    list.innerHTML = bags.map(b => {
      const s = R.seriesById(b.series);
      const r = R.RECIPES[b.recipe];
      return `<div class="bag">
        <div class="bag-info">
          <div class="bag-name"><span class="bag-dot" style="background:${s ? s.color : "#999"}"></span>${esc(b.name)}</div>
          <div class="bag-meta">${esc(s ? s.name : "")} ${esc(b.ag)} · ${esc(r ? r.name : "")} · ${b.drink === "milk" ? "Milk" : "Straight"}${b.notes ? " · " + esc(b.notes) : ""}</div>
        </div>
        <div class="bag-actions">
          <button type="button" class="btn small" data-load="${esc(b.id)}">Load</button>
          <button type="button" class="icon-btn" data-del="${esc(b.id)}" aria-label="Delete ${esc(b.name)}">${ICON_DEL}</button>
        </div></div>`;
    }).join("");
  }

  function render() {
    ui.p = buildCurrent();
    renderCoffee();
    renderRecipes();
    renderPlate(ui.p);
    $("startBtn").hidden = !ui.p || ui.tab !== "brew";
    $("soundBtn").classList.toggle("on", state.sound);
    $("soundBtn").setAttribute("aria-pressed", String(state.sound));
    renderFix();
    renderBags();
  }

  function changeCoffee(mutate) {
    const before = ui.p ? ui.p.name : null;
    mutate();
    ui.fixStep = 0;
    ui.activeStep = null;
    save();
    render();
    if (before && ui.p && ui.p.name !== before && !R.recipesFor(state.series, state.drink).some(r => r.name === before)) {
      toast(`Switched to ${ui.p.name}`);
    }
  }

  /* ---------- Events: Coffee & Brew ---------- */
  $("pickCoffeeBtn").addEventListener("click", () => switchTab("coffee"));
  $("changeCoffeeBtn").addEventListener("click", () => switchTab("coffee"));
  $("goBrewBtn").addEventListener("click", () => switchTab("brew"));
  $("openBagsBtn").addEventListener("click", () => switchTab("bags"));

  $("seriesTiles").addEventListener("click", e => {
    const b = e.target.closest(".tile");
    if (!b) return;
    changeCoffee(() => { state.series = b.dataset.series; });
  });
  function stepAg(d) {
    const s = R.seriesById(state.series);
    if (!s) return;
    state.agBySeries[s.id] = clamp(currentAg() + d, s.min, s.max);
    save(); render();
  }
  $("agMinus").addEventListener("click", () => stepAg(-1));
  $("agPlus").addEventListener("click", () => stepAg(1));
  $("agRange").addEventListener("input", e => {
    const s = R.seriesById(state.series);
    if (!s) return;
    state.agBySeries[s.id] = clamp(Number(e.target.value), s.min, s.max);
    save(); render();
  });

  function onDrinkClick(e) {
    const b = e.target.closest(".seg-btn");
    if (!b || b.dataset.val === state.drink) return;
    changeCoffee(() => { state.drink = b.dataset.val; });
  }
  $("drinkSeg").addEventListener("click", onDrinkClick);
  $("brewDrinkSeg").addEventListener("click", onDrinkClick);

  function onRecipeCardClick(e) {
    const b = e.target.closest(".rcard");
    if (!b) return;
    state.recipeBy[combo()] = b.dataset.recipe;
    ui.fixStep = 0;
    ui.activeStep = null;
    save(); render();
  }
  $("recipeCards").addEventListener("click", onRecipeCardClick);
  $("coffeeRecipeCards").addEventListener("click", onRecipeCardClick);

  function toggleStepHighlight(idx) {
    if (!ui.p || !(idx >= 0 && idx < ui.p.steps.length)) return;
    ui.activeStep = ui.activeStep === idx ? null : idx;
    syncStepHighlight();
  }
  $("graph").addEventListener("click", e => {
    const el = e.target.closest(".g-band, .g-pband");
    if (el) toggleStepHighlight(Number(el.dataset.step));
  });
  $("graph").addEventListener("keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const g = e.target.closest(".g-band");
    if (!g) return;
    e.preventDefault();
    toggleStepHighlight(Number(g.dataset.step));
  });
  $("stepsList").addEventListener("click", e => {
    const li = e.target.closest(".step");
    if (li) toggleStepHighlight(Number(li.dataset.step));
  });

  $("tweakChip").addEventListener("click", resetTweaks);
  function resetTweaks() {
    if (!ui.p) return;
    delete state.tweaks[tweakKey(ui.p.id)];
    ui.fixStep = 0;
    save(); render(); renderTune();
    toast("Back to the base recipe");
  }

  /* ---------- Sheets + swipe-to-dismiss ---------- */
  function openSheet(id) {
    const d = $(id);
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }
  document.querySelectorAll("dialog.sheet").forEach(d => {
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
    let startY = null, dy = 0;
    d.addEventListener("touchstart", e => {
      if (d.scrollTop > 0 || e.touches.length !== 1) { startY = null; return; }
      startY = e.touches[0].clientY; dy = 0;
    }, { passive: true });
    d.addEventListener("touchmove", e => {
      if (startY === null) return;
      dy = e.touches[0].clientY - startY;
      if (dy > 0) {
        d.classList.add("dragging");
        d.style.transform = `translateY(${Math.round(dy)}px)`;
      }
    }, { passive: true });
    const endDrag = () => {
      if (startY === null) return;
      d.classList.remove("dragging");
      d.style.transform = "";
      if (dy > 80) d.close();
      startY = null; dy = 0;
    };
    d.addEventListener("touchend", endDrag);
    d.addEventListener("touchcancel", endDrag);
  });

  /* ---------- Fine-tune sheet ---------- */
  function renderTune() {
    const p = ui.p;
    if (!p) return;
    $("tTemp").innerHTML = `${p.temp}<small> °C</small>`;
    $("tRatio").innerHTML = `${p.yieldG}<small> g · 1 : ${p.ratio}</small>`;
    $("tDose").innerHTML = `${p.dose}<small> g</small>`;
    $("tuneSheet").querySelectorAll("[data-tw]").forEach(b => {
      const k = b.dataset.tw, d = Number(b.dataset.d);
      if (k === "temp") b.disabled = (d < 0 && p.temp <= 85) || (d > 0 && p.temp >= 98);
      else if (k === "ratio") b.disabled = (d < 0 && p.ratio <= 1.4) || (d > 0 && p.ratio >= 6);
      else if (k === "dose") b.disabled = (d < 0 && p.dose <= 14) || (d > 0 && p.dose >= 22);
    });
  }
  $("tuneBtn").addEventListener("click", () => { renderTune(); openSheet("tuneSheet"); });
  $("tuneSheet").addEventListener("click", e => {
    const b = e.target.closest("[data-tw]");
    if (!b || b.disabled || !ui.p) return;
    const k = b.dataset.tw, d = Number(b.dataset.d);
    if (k === "dose") state.dose = clamp(Math.round((state.dose + d) * 2) / 2, 14, 22);
    else {
      const key = tweakKey(ui.p.id);
      const t = tweaksFor(ui.p.id);
      t[k] = Number((t[k] + d).toFixed(2));
      state.tweaks[key] = t;
    }
    save(); render(); renderTune();
  });
  $("tuneReset").addEventListener("click", resetTweaks);

  /* ---------- Info sheet ---------- */
  $("infoBtn").addEventListener("click", () => {
    const p = ui.p;
    if (!p) return;
    $("iName").textContent = p.name;
    $("iTaste").textContent = p.emphasis;
    $("iHow").textContent = p.how;
    $("iWatch").textContent = p.watch;
    $("iGrind").textContent = p.grind;
    openSheet("infoSheet");
  });

  /* ---------- Setup sheet ---------- */
  let calibRaf = 0, calibEndAt = 0;
  function stopCalibTimer() {
    if (calibRaf) cancelAnimationFrame(calibRaf);
    calibRaf = 0; calibEndAt = 0;
    $("calibTimerVal").textContent = "10.0 s";
    $("calibTimerBtn").textContent = "Start 10 s";
  }
  function tickCalibTimer(now) {
    const left = Math.max(0, (calibEndAt - now) / 1000);
    $("calibTimerVal").textContent = `${fmt1(left)} s`;
    if (left <= 0) {
      chime(880, 0.16, 2);
      stopCalibTimer();
      return;
    }
    calibRaf = requestAnimationFrame(tickCalibTimer);
  }
  $("calibTimerBtn").addEventListener("click", () => {
    if (calibRaf) { stopCalibTimer(); return; }
    unlockAudio();
    chime(587);
    calibEndAt = performance.now() + 10000;
    $("calibTimerBtn").textContent = "Reset";
    calibRaf = requestAnimationFrame(tickCalibTimer);
  });
  $("setupSheet").addEventListener("close", stopCalibTimer);

  $("themeSeg").addEventListener("click", e => {
    const b = e.target.closest(".seg-btn");
    if (!b) return;
    applyTheme(b.dataset.val);
  });

  function renderCalib() {
    $("calibRows").innerHTML = R.CALIB_POINTS.map(pt => `
      <label class="calib"><b>${pt}%</b>
        <input class="field-input num" type="number" inputmode="decimal" min="1" max="199" step="1" data-pt="${pt}" value="${Math.round(state.calib[pt] * 10)}" aria-label="Grams in 10 s at ${pt}%"/>
        <output>${fmt1(state.calib[pt])} g/s</output></label>`).join("");
  }
  $("setupBtn").addEventListener("click", () => { applyTheme(themePref); renderCalib(); openSheet("setupSheet"); });
  $("calibRows").addEventListener("input", e => {
    const inp = e.target.closest("input[data-pt]");
    if (!inp) return;
    const g = Number(inp.value);
    if (!(g > 0 && g < 200)) return;
    state.calib[inp.dataset.pt] = Math.round(g) / 10;
    inp.parentElement.querySelector("output").textContent = `${fmt1(state.calib[inp.dataset.pt])} g/s`;
    save(); render();
  });
  $("calibReset").addEventListener("click", () => { state.calib = { ...R.DEFAULT_CALIB }; save(); renderCalib(); render(); toast("Default paddle map"); });

  $("soundBtn").addEventListener("click", () => {
    state.sound = !state.sound;
    save(); render();
    if (state.sound) { unlockAudio(); chime(660, 0.08); }
  });

  /* ---------- Tabs ---------- */
  function switchTab(tab) {
    ui.tab = tab;
    document.querySelectorAll(".tab-panel").forEach(el => el.classList.toggle("active", el.id === `tab-${tab}`));
    document.querySelectorAll(".nav-tab").forEach(b => {
      if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    window.scrollTo({ top: 0 });
    render();
  }
  document.querySelectorAll(".nav-tab").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  /* ---------- Fix events ---------- */
  $("symGrid").addEventListener("click", e => {
    const b = e.target.closest(".sym");
    if (!b || b.disabled) return;
    ui.sym = b.dataset.sym;
    ui.fixStep = 0;
    renderFix();
  });
  $("fixApply").addEventListener("click", () => {
    const p = ui.p;
    if (!p || !ui.sym) return;
    const st = R.fixesFor(ui.sym, p.id)[ui.fixStep];
    if (!st) return;
    if (st.delta) {
      const key = tweakKey(p.id);
      const t = tweaksFor(p.id);
      Object.entries(st.delta).forEach(([k, v]) => {
        if (k === "dose") state.dose = clamp(state.dose + v, 14, 22);
        else t[k] = Number((t[k] + v).toFixed(2));
      });
      state.tweaks[key] = t;
      toast(`Applied: ${st.label}`);
    }
    ui.fixStep += 1;
    save(); render();
  });
  $("fixReset").addEventListener("click", resetTweaks);

  /* ---------- Bags events ---------- */
  $("bagForm").addEventListener("submit", e => {
    e.preventDefault();
    const p = ui.p;
    if (!p) return;
    const name = $("bagName").value.trim() || `${p.seriesName} ${p.ag} · ${p.name}`;
    bags.unshift({
      id: "bag-" + Date.now(), name, notes: $("bagNotes").value.trim(),
      series: p.seriesId, ag: p.ag, drink: p.drink, recipe: p.id, dose: state.dose, tweaks: tweaksFor(p.id)
    });
    saveBags();
    $("bagName").value = ""; $("bagNotes").value = "";
    renderBags();
    toast("Bag saved");
  });
  $("bagList").addEventListener("click", e => {
    const load = e.target.closest("[data-load]");
    const del = e.target.closest("[data-del]");
    if (load) {
      const b = bags.find(x => x.id === load.dataset.load);
      const s = b && R.seriesById(b.series);
      if (!s) return;
      state.series = s.id;
      state.agBySeries[s.id] = clamp(Number(b.ag) || R.defaultAg(s), s.min, s.max);
      state.drink = R.DRINKS.includes(b.drink) ? b.drink : "straight";
      if (R.fitFor(b.recipe, s.id, state.drink)) state.recipeBy[combo()] = b.recipe;
      state.tweaks[`${combo()}|${currentRecipeId()}`] = { temp: Number(b.tweaks && b.tweaks.temp) || 0, ratio: Number(b.tweaks && b.tweaks.ratio) || 0 };
      if (b.dose) state.dose = clamp(Number(b.dose), 14, 22);
      ui.fixStep = 0;
      ui.activeStep = null;
      save();
      switchTab("brew");
      toast(`Loaded ${b.name}`);
    } else if (del) {
      if (del.dataset.armed !== "1") {
        del.dataset.armed = "1";
        del.classList.add("armed");
        del.textContent = "Delete?";
        toast("Tap again to delete");
        setTimeout(() => {
          if (!del.isConnected) return;
          del.dataset.armed = "";
          del.classList.remove("armed");
          del.innerHTML = ICON_DEL;
        }, 2500);
        return;
      }
      bags = bags.filter(x => x.id !== del.dataset.del);
      saveBags(); renderBags();
      toast("Deleted");
    }
  });
  $("exportBtn").addEventListener("click", () => {
    flush();
    const data = JSON.stringify({ app: "bianca-canopy", v: 7, exportedAt: new Date().toISOString(), state: Store.get(KEY_STATE, null), bags }, null, 2);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    a.download = `bianca-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  $("importBtn").addEventListener("click", () => $("importFile").click());
  $("importFile").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data.app !== "bianca-canopy" || !Array.isArray(data.bags)) throw new Error("bad file");
      const known = new Set(bags.map(b => b.id));
      const add = data.bags.filter(b => b && b.id && !known.has(b.id) && R.seriesById(b.series) && R.RECIPES[b.recipe]);
      bags = [...add, ...bags];
      saveBags(); renderBags();
      toast(`Imported ${add.length} bag${add.length === 1 ? "" : "s"}`);
    } catch (err) {
      toast("That file isn't a Bianca backup");
    }
    e.target.value = "";
  });

  /* ---------- Sound + wake lock ---------- */
  let audioCtx = null;
  function unlockAudio() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) {}
  }
  function chime(freq = 660, dur = 0.11, count = 1) {
    if (!state.sound || !audioCtx) return;
    try {
      for (let i = 0; i < count; i++) {
        const t0 = audioCtx.currentTime + i * 0.14;
        const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = "sine"; osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.13, t0); gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t0); osc.stop(t0 + dur);
      }
    } catch (e) {}
  }
  let wake = null;
  async function requestWake() {
    try { if ("wakeLock" in navigator && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (e) {}
  }
  function releaseWake() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && ui.live && !ui.live.ended) requestWake(); });

  /* ---------- Live shot ---------- */
  function arcPath(pct) {
    const deg = clamp(pct, 0, 100) * 2.1;
    if (deg < 1) return "";
    const pt = d => { const th = ((-105 + d) * Math.PI) / 180; return [65 + 44 * Math.sin(th), 58 - 44 * Math.cos(th)]; };
    const [sx, sy] = pt(0), [ex, ey] = pt(deg);
    return `M ${sx.toFixed(1)} ${sy.toFixed(1)} A 44 44 0 ${deg > 180 ? 1 : 0} 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }

  function setDial(pct, color, targetPct) {
    const deg = clamp(pct, 0, 100) * 2.1;
    $("dialNeedle").setAttribute("transform", `translate(65,58) rotate(${(-105 + deg).toFixed(1)})`);
    $("dialArc").setAttribute("d", arcPath(pct));
    $("dialArc").style.stroke = color;
    if (typeof targetPct === "number") {
      $("dialGhost").setAttribute("d", Math.abs(targetPct - pct) > 2 ? arcPath(targetPct) : "");
    }
    $("dialPct").textContent = `${Math.round(pct)}%`;
  }

  function showStep() {
    const L = ui.live, p = L.p, st = p.steps[L.idx];
    L.lastSec = null;
    $("lvStep").style.setProperty("--c", st.color);
    $("lvTag").textContent = `Step ${st.idx + 1} of ${p.steps.length} · ${st.title}`;
    $("lvAction").textContent = st.action;
    $("lvCue").textContent = st.trigger.type === "time" ? `${st.cue} · ${st.trigger.seconds} s` : st.cue;
    const nx = p.steps[L.idx + 1];
    $("lvNextUp").textContent = nx
      ? `Up next: ${nx.title} · Paddle ${nx.paddle[1]}%`
      : `Final step · Stop at ${p.yieldG} g`;
    $("lvBack").textContent = L.idx > 0 ? "Back" : "Restart";
    setDial(st.paddle[0], st.color, st.paddle[1]);
    const next = $("lvNext");
    next.classList.toggle("stop", st.trigger.type === "stop");
    next.textContent = st.trigger.type === "tap" ? st.trigger.label : st.trigger.type === "time" ? "Skip" : `Stop at ${p.yieldG} g`;
  }

  function startShot() {
    const p = ui.p;
    if (!p) return;
    if (ui.live && ui.live.raf) cancelAnimationFrame(ui.live.raf);
    unlockAudio();
    const now = performance.now();
    $("lvName").textContent = p.name;
    $("lvTarget").textContent = `${p.dose} → ${p.yieldG} g · ${p.temp} °C`;
    $("lvClockNum").textContent = "0.0";
    $("lvClockEst").textContent = `/ ~${p.estTotal} s`;
    $("lvBar").innerHTML = p.steps.map(st => `<div class="live-seg" style="flex:${Math.max(1, st.est)};--c:${st.color}"><i></i></div>`).join("");
    const segEls = Array.from($("lvBar").querySelectorAll(".live-seg i"));
    ui.live = { p, idx: 0, t0: now, stepT0: now, ended: false, tEnd: 0, raf: 0, done: p.steps.map(() => 0), segEls, lastSec: null, lastTapAt: 0 };
    $("lvEnd").hidden = true;
    $("lvStep").hidden = false;
    const dlg = $("live");
    if (!dlg.open) {
      if (typeof dlg.showModal === "function") dlg.showModal();
      else dlg.setAttribute("open", "");
    }
    document.body.classList.add("live-open");
    requestWake();
    showStep();
    chime(587);
    ui.live.raf = requestAnimationFrame(tick);
  }

  function advance(auto = false) {
    const L = ui.live;
    if (!L) return;
    if (L.ended) { closeLive(); return; }
    const now = performance.now();
    if (!auto && now - L.lastTapAt < 320) return;
    L.lastTapAt = now;
    const st = L.p.steps[L.idx];
    L.done[L.idx] = 1;
    if (L.segEls[L.idx]) L.segEls[L.idx].style.transform = "scaleX(1)";
    if (st.trigger.type === "stop" || L.idx === L.p.steps.length - 1) { endShot(); return; }
    L.idx += 1;
    L.stepT0 = now;
    chime(740);
    showStep();
  }

  function stepBack() {
    const L = ui.live;
    if (!L) return;
    if (L.ended || L.idx === 0) { startShot(); return; }
    L.done[L.idx] = 0;
    if (L.segEls[L.idx]) L.segEls[L.idx].style.transform = "scaleX(0)";
    L.idx -= 1;
    L.done[L.idx] = 0;
    if (L.segEls[L.idx]) L.segEls[L.idx].style.transform = "scaleX(0)";
    L.stepT0 = performance.now();
    showStep();
  }

  function endShot() {
    const L = ui.live;
    if (L.raf) cancelAnimationFrame(L.raf);
    L.raf = 0;
    L.ended = true;
    L.tEnd = performance.now();
    const elapsed = (L.tEnd - L.t0) / 1000;
    $("lvClockNum").textContent = fmt1(elapsed);
    L.done = L.done.map(() => 1);
    L.segEls.forEach(el => { el.style.transform = "scaleX(1)"; });
    chime(880, 0.16, 2);
    $("lvStep").hidden = true;
    $("lvEnd").hidden = false;
    $("lvEndTime").textContent = `${fmt1(elapsed)} s`;
    $("lvEndMeta").textContent = `Target ~${L.p.estTotal} s · ${L.p.yieldG} g yield`;
    $("lvBack").textContent = "Restart";
    const next = $("lvNext");
    next.classList.remove("stop");
    next.textContent = "Done";
  }

  function tick(now) {
    const L = ui.live;
    if (!L || L.ended) return;
    const elapsed = (now - L.t0) / 1000;
    $("lvClockNum").textContent = fmt1(elapsed);
    const st = L.p.steps[L.idx];
    const inStep = (now - L.stepT0) / 1000;
    if (st.paddle[0] !== st.paddle[1]) {
      const frac = clamp(inStep / Math.max(1, st.est), 0, 1);
      setDial(st.paddle[0] + (st.paddle[1] - st.paddle[0]) * frac, st.color);
    }
    if (st.trigger.type === "time") {
      const left = st.trigger.seconds - inStep;
      const sec = Math.max(0, Math.ceil(left));
      if (sec !== L.lastSec) {
        L.lastSec = sec;
        $("lvCue").textContent = `${st.cue} · ${sec} s`;
      }
      if (left <= 0) {
        advance(true);
        if (!ui.live || ui.live.ended) return;
      }
    }
    const curIdx = L.idx;
    const curSt = L.p.steps[curIdx];
    const curIn = (now - L.stepT0) / 1000;
    L.done[curIdx] = clamp(curIn / Math.max(1, curSt.est), 0, 0.97);
    if (L.segEls[curIdx]) L.segEls[curIdx].style.transform = `scaleX(${L.done[curIdx].toFixed(3)})`;
    L.raf = requestAnimationFrame(tick);
  }

  function closeLive() {
    const L = ui.live;
    if (L && L.raf) cancelAnimationFrame(L.raf);
    ui.live = null;
    releaseWake();
    const dlg = $("live");
    if (dlg.open) dlg.close();
    document.body.classList.remove("live-open");
  }

  $("live").addEventListener("cancel", e => { e.preventDefault(); closeLive(); });
  $("startBtn").addEventListener("click", startShot);
  $("lvNext").addEventListener("click", () => advance(false));
  $("lvBack").addEventListener("click", stepBack);
  $("lvAgain").addEventListener("click", startShot);
  $("lvClose").addEventListener("click", closeLive);
  $("lvTaste").addEventListener("click", e => {
    const b = e.target.closest("[data-sym]");
    if (!b) return;
    closeLive();
    if (b.dataset.sym === "good") {
      switchTab("bags");
      $("bagName").focus();
      toast("Name it and save the bag");
    } else {
      ui.sym = b.dataset.sym;
      ui.fixStep = 0;
      switchTab("fix");
    }
  });

  /* ---------- Boot ---------- */
  document.querySelectorAll('[role="radiogroup"]').forEach(initRadioGroup);
  applyTheme(themePref);
  renderTiles();
  switchTab(ui.tab);
  new ResizeObserver(() => { if (ui.p) renderGraph(ui.p); }).observe($("plate"));
  document.documentElement.classList.remove("booting");
})();
