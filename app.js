/* =========================================================================
   Bianca × Canopy — UI (v7)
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

  const Store = {
    get(k, fb) { try { const raw = localStorage.getItem(k); return raw !== null ? JSON.parse(raw) : fb; } catch (e) { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- State ---------- */
  function freshState() {
    return { series: null, agBySeries: {}, drink: "straight", recipeBy: {}, tweaks: {}, dose: 19, calib: { ...R.DEFAULT_CALIB }, sound: true, view: "steps" };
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
    st.calib = R.sanitizeCalib(s.calib);
    st.sound = s.sound !== false;
    st.view = s.view === "graph" ? "graph" : "steps";
    return st;
  }
  const state = loadState();
  const ui = { tab: "brew", sym: null, fixStep: 0, p: null, live: null };

  let saveTimer = null;
  function flush() {
    clearTimeout(saveTimer); saveTimer = null;
    Store.set(KEY_STATE, { v: 7, ...state, savedAt: Date.now() });
  }
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 250); }
  // iOS can close a Home Screen app without "unload": save when hidden.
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

  /* ---------- Toast ---------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------- Render: Brew ---------- */
  function renderTiles() {
    $("seriesTiles").innerHTML = R.SERIES.map(s => `
      <button class="tile" role="radio" aria-checked="${s.id === state.series}" data-series="${s.id}" style="--c:${s.color}">
        <b>${s.name}</b><span>${s.min}–${s.max}</span>
      </button>`).join("");
  }

  function renderCoffee() {
    const s = R.seriesById(state.series);
    document.documentElement.style.setProperty("--roast", s ? s.color : "#8F9AA4");
    $("seriesTiles").querySelectorAll(".tile").forEach(b => b.setAttribute("aria-checked", String(b.dataset.series === state.series)));
    $("pickHint").hidden = !!s;
    $("coffeeMore").hidden = !s;
    if (!s) return;
    const ag = currentAg();
    $("agVal").textContent = ag;
    $("agMinus").disabled = ag <= s.min;
    $("agPlus").disabled = ag >= s.max;
    $("agMinL").textContent = `${s.min} darker`;
    $("agMaxL").textContent = `lighter ${s.max}`;
    $("agDot").style.left = `${R.posInSeries(s, ag) * 100}%`;
    $("drinkSeg").querySelectorAll(".seg-btn").forEach(b => b.setAttribute("aria-checked", String(b.dataset.val === state.drink)));
  }

  function renderRecipes() {
    const s = R.seriesById(state.series);
    $("recipeSection").hidden = !s;
    if (!s) return;
    const list = R.recipesFor(s.id, state.drink);
    const rid = currentRecipeId();
    const cards = $("recipeCards");
    // One fitting recipe: no picker, just show it.
    cards.hidden = list.length <= 1;
    cards.innerHTML = list.map(r => `
      <button class="rcard" role="radio" aria-checked="${r.id === rid}" data-recipe="${r.id}">
        <b>${esc(r.name)}</b><span>${esc(r.emphasis)}</span>
        ${r.fit === "best" ? `<span class="best">★ Best fit</span>` : ""}
      </button>`).join("");
    const empty = $("emptyState");
    empty.hidden = list.length > 0;
    if (!list.length) {
      const others = R.seriesWith(state.drink);
      empty.textContent = `${s.name} is best straight. For milk, use ${others.join(", ").replace(/, ([^,]*)$/, " or $1")}.`;
    }
  }

  function renderPlate(p) {
    $("plate").hidden = !p;
    if (!p) return;
    $("pName").textContent = p.name;
    $("pSub").textContent = `${p.seriesName} ${p.ag} · ${p.drink === "milk" ? "Milk" : "Straight"} · Grind: ${p.grind.toLowerCase()}`;
    $("rTemp").innerHTML = `${p.temp}<small>°C</small>`;
    $("rTempS").textContent = `${Math.round(p.temp * 1.8 + 32)} °F`;
    $("rYield").innerHTML = `${p.dose}<span class="arrow">→</span>${p.yieldG}<small>g</small>`;
    $("rYieldS").textContent = `1 : ${p.ratio}`;
    $("rTime").innerHTML = `~${p.estTotal}<small>s</small>`;
    $("rKey").textContent = p.keyMove[0];
    $("rKeyS").textContent = p.keyMove[1];
    $("tweakChip").hidden = !hasTweaks(tweaksFor(p.id));

    $("viewSeg").querySelectorAll(".seg-btn").forEach(b => b.setAttribute("aria-checked", String(b.dataset.val === state.view)));
    $("stepsList").hidden = state.view !== "steps";
    $("graphWrap").hidden = state.view !== "graph";
    $("stepsList").innerHTML = p.steps.map(st => `
      <li class="step" style="--c:${st.color}">
        <span class="step-n">${st.idx + 1}</span>
        <div><div class="step-a">${esc(st.action)}</div><div class="step-c">${esc(st.cue)}</div></div>
        <span class="step-t">${Math.round(st.start)}–${Math.round(st.end)} s</span>
      </li>`).join("");
    if (state.view === "graph") renderGraph(p);
  }

  /* Graph: paddle line (what you do) over an expected-pressure band (what you'll see). */
  function renderGraph(p) {
    const wrap = $("graphWrap");
    const W = Math.round(clamp(wrap.clientWidth - 16 || 340, 280, 640));
    const H = 250;
    const L = 34, Rt = 10, bandY = 4, bandH = 22, pTop = 40, pBot = 150, aTop = 178, aBot = 226;
    const maxT = Math.max(12, p.estTotal);
    const x = t => L + (t / maxT) * (W - L - Rt);
    const yB = b => pBot - (clamp(b, 0, 10) / 10) * (pBot - pTop);
    const yA = a => aBot - (clamp(a, 0, 100) / 100) * (aBot - aTop);
    let o = "";
    for (let b = 0; b <= 9; b += 3) o += `<line class="g-grid" x1="${L}" x2="${W - Rt}" y1="${yB(b)}" y2="${yB(b)}"/><text class="g-axis" x="${L - 6}" y="${yB(b) + 4}" text-anchor="end">${b}</text>`;
    o += `<text class="g-axis" x="${L - 6}" y="${pTop - 6}" text-anchor="end">bar</text>`;
    [0, 50, 100].forEach(a => { o += `<line class="g-grid" x1="${L}" x2="${W - Rt}" y1="${yA(a)}" y2="${yA(a)}"/><text class="g-axis" x="${L - 6}" y="${yA(a) + 4}" text-anchor="end">${a}%</text>`; });
    o += `<text class="g-lane" x="${L}" y="${aTop - 8}">Paddle</text>`;
    let line = [];
    p.steps.forEach(st => {
      const x1 = x(st.start), x2 = x(st.end), w = Math.max(2, x2 - x1);
      o += `<rect x="${(x1 + 1).toFixed(1)}" y="${bandY}" width="${Math.max(2, w - 2).toFixed(1)}" height="${bandH}" rx="6" fill="${st.color}" fill-opacity="0.28"/>`;
      if (w > 18) o += `<text class="g-band-t" x="${(x1 + w / 2).toFixed(1)}" y="${bandY + 15}" text-anchor="middle">${w > 64 ? esc(st.title) : st.idx + 1}</text>`;
      const [[l0, h0], [l1, h1]] = st.bar;
      o += `<path d="M${x1},${yB(h0)} L${x2},${yB(h1)} L${x2},${yB(l1)} L${x1},${yB(l0)} Z" fill="${st.color}" fill-opacity="0.22" stroke="${st.color}" stroke-opacity="0.5" stroke-width="1"/>`;
      line.push([x1, yA(st.paddle[0])], [x2, yA(st.paddle[1])]);
    });
    o += `<path class="g-paddle" d="M ${line.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" L ")}"/>`;
    const tick = maxT > 40 ? 10 : 5;
    for (let t = 0; t <= maxT; t += tick) o += `<text class="g-axis" x="${x(t).toFixed(1)}" y="${H - 6}" text-anchor="middle">${t}s</text>`;
    const svg = $("graph");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = o;
  }

  /* ---------- Render: Fix ---------- */
  function renderFix() {
    const p = ui.p;
    $("fixFor").textContent = p ? `For ${p.name} · ${p.seriesName} ${p.ag}` : "Pick a coffee on Brew first.";
    $("symGrid").innerHTML = R.SYMPTOMS.map(s => `
      <button class="sym" role="radio" aria-checked="${ui.sym === s.id}" data-sym="${s.id}" ${p ? "" : "disabled"}>
        <b>${esc(s.label)}</b><span>${esc(s.hint)}</span></button>`).join("");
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
        <div style="min-width:0">
          <div class="bag-name"><span class="bag-dot" style="background:${s ? s.color : "#999"}"></span>${esc(b.name)}</div>
          <div class="bag-meta">${esc(s ? s.name : "")} ${esc(b.ag)} · ${esc(r ? r.name : "")} · ${b.drink === "milk" ? "Milk" : "Straight"}${b.notes ? " · " + esc(b.notes) : ""}</div>
        </div>
        <div class="bag-actions">
          <button class="btn small" data-load="${esc(b.id)}">Load</button>
          <button class="icon-btn" data-del="${esc(b.id)}" aria-label="Delete ${esc(b.name)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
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

  /* ---------- Changes that can remove the selected recipe ---------- */
  function changeCoffee(mutate) {
    const before = ui.p ? ui.p.name : null;
    mutate();
    save();
    render();
    if (before && ui.p && ui.p.name !== before && !R.recipesFor(state.series, state.drink).some(r => r.name === before)) {
      toast(`Switched to ${ui.p.name}`);
    }
  }

  /* ---------- Events: Brew ---------- */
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
  $("drinkSeg").addEventListener("click", e => {
    const b = e.target.closest(".seg-btn");
    if (!b || b.dataset.val === state.drink) return;
    changeCoffee(() => { state.drink = b.dataset.val; });
  });
  $("recipeCards").addEventListener("click", e => {
    const b = e.target.closest(".rcard");
    if (!b) return;
    state.recipeBy[combo()] = b.dataset.recipe;
    ui.fixStep = 0;
    save(); render();
  });
  $("viewSeg").addEventListener("click", e => {
    const b = e.target.closest(".seg-btn");
    if (!b) return;
    state.view = b.dataset.val;
    save(); render();
  });
  $("tweakChip").addEventListener("click", resetTweaks);
  function resetTweaks() {
    if (!ui.p) return;
    delete state.tweaks[tweakKey(ui.p.id)];
    ui.fixStep = 0;
    save(); render(); renderTune();
    toast("Back to the base recipe");
  }

  /* ---------- Sheets ---------- */
  function openSheet(id) {
    const d = $(id);
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }
  document.querySelectorAll("dialog.sheet").forEach(d => {
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-close]")) d.close(); });
  });

  function renderTune() {
    const p = ui.p;
    if (!p) return;
    $("tTemp").innerHTML = `${p.temp}<small> °C</small>`;
    $("tRatio").innerHTML = `${p.yieldG}<small> g · 1 : ${p.ratio}</small>`;
    $("tDose").innerHTML = `${p.dose}<small> g</small>`;
  }
  $("tuneBtn").addEventListener("click", () => { renderTune(); openSheet("tuneSheet"); });
  $("tuneSheet").addEventListener("click", e => {
    const b = e.target.closest("[data-tw]");
    if (!b || !ui.p) return;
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

  function renderCalib() {
    $("calibRows").innerHTML = R.CALIB_POINTS.map(pt => `
      <label class="calib"><b>${pt}%</b>
        <input class="field-input num" type="number" inputmode="decimal" min="1" max="150" step="1" data-pt="${pt}" value="${Math.round(state.calib[pt] * 10)}" aria-label="Grams in 10 s at ${pt}%"/>
        <output>${fmt1(state.calib[pt])} g/s</output></label>`).join("");
  }
  $("setupBtn").addEventListener("click", () => { renderCalib(); openSheet("setupSheet"); });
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
    if (state.sound) chime(660, 0.08);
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
  $("bagSave").addEventListener("click", () => {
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
      save();
      switchTab("brew");
      toast(`Loaded ${b.name}`);
    } else if (del) {
      if (del.dataset.armed !== "1") {
        del.dataset.armed = "1";
        del.style.color = "var(--stop)";
        del.style.borderColor = "var(--stop)";
        toast("Tap again to delete");
        setTimeout(() => { del.dataset.armed = ""; del.style.color = ""; del.style.borderColor = ""; }, 2500);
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
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && ui.live) requestWake(); });

  /* ---------- Live shot ----------
     Steps advance on events: you tap Next on a visual cue (gauge, drops, grams),
     timed steps (soak, bloom, ramp) advance by themselves, and the last step is the cut. */
  function setDial(pct, color) {
    const deg = clamp(pct, 0, 100) * 2.1;
    $("dialNeedle").setAttribute("transform", `translate(65,58) rotate(${(-105 + deg).toFixed(1)})`);
    const pt = d => { const th = ((-105 + d) * Math.PI) / 180; return [65 + 44 * Math.sin(th), 58 - 44 * Math.cos(th)]; };
    const [sx, sy] = pt(0), [ex, ey] = pt(deg);
    $("dialArc").setAttribute("d", deg < 1 ? "" : `M ${sx.toFixed(1)} ${sy.toFixed(1)} A 44 44 0 ${deg > 180 ? 1 : 0} 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`);
    $("dialArc").style.stroke = color;
    $("dialPct").textContent = `${Math.round(pct)}%`;
  }

  function showStep() {
    const L = ui.live, p = L.p, st = p.steps[L.idx];
    $("lvStep").style.setProperty("--c", st.color);
    $("lvTag").textContent = `Step ${st.idx + 1} of ${p.steps.length} · ${st.title}`;
    $("lvAction").textContent = st.action;
    $("lvCue").textContent = st.cue;
    setDial(st.paddle[1], st.color);
    const next = $("lvNext");
    next.classList.toggle("stop", st.trigger.type === "stop");
    next.textContent = st.trigger.type === "tap" ? st.trigger.label : st.trigger.type === "time" ? "Skip" : `Stop at ${p.yieldG} g`;
  }

  function startShot() {
    const p = ui.p;
    if (!p) return;
    unlockAudio();
    const now = performance.now();
    ui.live = { p, idx: 0, t0: now, stepT0: now, ended: false, tEnd: 0, raf: 0, done: p.steps.map(() => 0) };
    $("lvName").textContent = p.name;
    $("lvTarget").textContent = `${p.dose} → ${p.yieldG} g · ${p.temp} °C`;
    $("lvBar").innerHTML = p.steps.map(st => `<div class="live-seg" style="flex:${Math.max(1, st.est)};--c:${st.color}"><i></i></div>`).join("");
    $("lvEnd").hidden = true;
    $("lvStep").hidden = false;
    $("live").hidden = false;
    document.body.classList.add("live-open");
    requestWake();
    showStep();
    chime(587);
    ui.live.raf = requestAnimationFrame(tick);
  }

  function advance() {
    const L = ui.live;
    if (!L) return;
    if (L.ended) { closeLive(); return; }
    const st = L.p.steps[L.idx];
    L.done[L.idx] = 1;
    if (st.trigger.type === "stop" || L.idx === L.p.steps.length - 1) { endShot(); return; }
    L.idx += 1;
    L.stepT0 = performance.now();
    chime(740);
    showStep();
  }

  function endShot() {
    const L = ui.live;
    L.ended = true;
    L.tEnd = performance.now();
    L.done = L.done.map(() => 1);
    chime(880, 0.16, 2);
    $("lvStep").hidden = true;
    $("lvEnd").hidden = false;
    $("lvEndG").textContent = `${L.p.yieldG} g`;
    const next = $("lvNext");
    next.classList.remove("stop");
    next.textContent = "Done";
  }

  function tick(now) {
    const L = ui.live;
    if (!L) return;
    const elapsed = ((L.ended ? L.tEnd : now) - L.t0) / 1000;
    $("lvClock").innerHTML = `${fmt1(elapsed)}<small>/ ~${L.p.estTotal} s</small>`;
    if (!L.ended) {
      const st = L.p.steps[L.idx];
      const inStep = (now - L.stepT0) / 1000;
      if (st.trigger.type === "time") {
        const left = st.trigger.seconds - inStep;
        $("lvCue").textContent = `${st.cue} · ${Math.max(0, Math.ceil(left))} s`;
        if (left <= 0) advance();
      }
      L.done[L.idx] = clamp(inStep / Math.max(1, st.est), 0, 0.97);
    }
    $("lvBar").querySelectorAll(".live-seg i").forEach((el, i) => { el.style.width = `${(L.done[i] * 100).toFixed(1)}%`; });
    L.raf = requestAnimationFrame(tick);
  }

  function closeLive() {
    const L = ui.live;
    if (L) cancelAnimationFrame(L.raf);
    ui.live = null;
    releaseWake();
    $("live").hidden = true;
    document.body.classList.remove("live-open");
  }

  $("startBtn").addEventListener("click", startShot);
  $("lvNext").addEventListener("click", advance);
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
  renderTiles();
  render();
  new ResizeObserver(() => { if (ui.p && state.view === "graph") renderGraph(ui.p); }).observe($("plate"));
  document.documentElement.classList.remove("booting");
})();
