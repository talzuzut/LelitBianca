/* =========================================================================
   Bianca × Canopy — recipe engine (v7)
   Pure data and functions, no DOM. The reasoning behind every number is in
   knowledge.md; keep the two in sync.
   ========================================================================= */
(function (global) {
  "use strict";

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  const round1 = v => Math.round(v * 10) / 10;
  const round5 = v => Math.round(v / 5) * 5;

  /* ---------- Canopy series: each colour is a RANGE of Canopy AG ---------- */
  // Confirmed against real Canopy bags. Canopy's own scale, not commercial Agtron.
  const SERIES = [
    { id: "purple", name: "Purple", min: 67, max: 70, color: "#a855f7", roast: "Medium-dark" },
    { id: "red",    name: "Red",    min: 71, max: 77, color: "#ef4444", roast: "Medium" },
    { id: "orange", name: "Orange", min: 78, max: 85, color: "#f97316", roast: "Light-medium" },
    { id: "yellow", name: "Yellow", min: 86, max: 95, color: "#eab308", roast: "Light" }
  ];
  const AG_MIN = 67, AG_MAX = 95;
  const seriesById = id => SERIES.find(s => s.id === id) || null;
  const seriesForAg = ag => SERIES.find(s => ag >= s.min && ag <= s.max) || (ag < AG_MIN ? SERIES[0] : SERIES[SERIES.length - 1]);
  const defaultAg = s => Math.round((s.min + s.max) / 2);
  // 0 = darkest end of the series, 1 = lightest end
  const posInSeries = (s, ag) => (s.max === s.min ? 0.5 : clamp((ag - s.min) / (s.max - s.min), 0, 1));

  /* ---------- Paddle → flow (water debit, g/s with no portafilter) ---------- */
  // Defaults: Lance Hedrick's Bianca (OPV 9 bar): 100% ≈ 6.5, 50% ≈ 3.2, between half and off just under 2.
  // 75% is interpolated. Machines set to 10+ bar flow a little more: measure yours in Setup.
  const CALIB_POINTS = [100, 75, 50, 25];
  const DEFAULT_CALIB = { 100: 6.5, 75: 4.9, 50: 3.2, 25: 1.9 };

  function sanitizeCalib(c) {
    const out = {};
    CALIB_POINTS.forEach(p => {
      const v = Number(c && c[p]);
      out[p] = v > 0 && v < 20 ? round1(v) : DEFAULT_CALIB[p];
    });
    return out;
  }

  // Monotonic curve: 0% → 0 g/s, then the four measured points.
  function curve(calib) {
    const c = sanitizeCalib(calib);
    const pts = [[0, 0], [25, c[25]], [50, c[50]], [75, c[75]], [100, c[100]]];
    for (let i = 1; i < pts.length; i++) pts[i][1] = Math.max(pts[i][1], pts[i - 1][1] + 0.05);
    return pts;
  }
  function flowAt(pct, calib) {
    const pts = curve(calib);
    const x = clamp(pct, 0, 100);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      if (x <= x1) return y0 + (y1 - y0) * ((x - x0) / (x1 - x0));
    }
    return pts[pts.length - 1][1];
  }
  // Paddle % that gives a target flow, rounded to 5 %.
  function paddleForFlow(gps, calib) {
    const pts = curve(calib);
    if (gps >= pts[pts.length - 1][1]) return 100;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      if (gps <= y1) return clamp(round5(x0 + (x1 - x0) * ((gps - y0) / (y1 - y0))), 5, 100);
    }
    return 100;
  }

  /* ---------- Phase colours ---------- */
  const C = { fill: "#38bdf8", soak: "#818cf8", bloom: "#6366f1", ramp: "#22c55e", hold: "#14b8a6", taper: "#f59e0b" };

  /* ---------- Step helpers ----------
     trigger.type: "tap" (you tap Next on a cue), "time" (auto after N s), "stop" (cut the shot)
     paddle: [start %, end %] for the graph and the live dial (end = target)
     bar: [[lo, hi] at start, [lo, hi] at end] — an expected band, not a target   */
  const fill = (cue, label, bar, est = 3) => ({
    key: "fill", title: "Fill", color: C.fill, est,
    action: "Paddle fully open, lift the lever",
    cue, trigger: { type: "tap", label },
    paddle: [100, 100], bar: [[0, 0], bar]
  });

  /* ---------- Recipes ----------
     fit: shown only where listed. "best" gets a star and sorts first.        */
  const RECIPES = {
    lever: {
      id: "lever", name: "Spring lever", emphasis: "Sweet, round, full body",
      grind: "Espresso-fine",
      how: "Fast fill, hold about 1 bar, ramp up, then taper as the puck weakens.",
      watch: "Darker coffee holds the puck together better, so grind a touch coarser than you expect.",
      fit: {
        straight: { purple: "best", red: "best" },
        milk: { purple: "best", red: "best", orange: "ok" }
      },
      temp: (s, t) => s === "purple" ? lerp(87, 89, t) : s === "red" ? lerp(90, 92, t) : lerp(92, 93, t),
      ratio: (s, t, drink) => drink === "milk"
        ? (s === "purple" ? 1.6 : s === "red" ? 1.7 : 1.8)
        : (s === "purple" ? lerp(1.8, 2.0, t) : lerp(2.0, 2.2, t)),
      keyMove: ctx => ctx.s.id === "purple" ? ["Soak ~1 bar", "For 12 s"] : ["Soak ~1 bar", "Until drops"],
      steps: ctx => {
        const long = ctx.s.id === "purple";
        const k = ctx.ratio / 2;
        const half = Math.round(ctx.yieldG * 0.55);
        return [
          fill("Until the gauge lifts to about 1 bar", "Gauge at 1 bar", [0.8, 1.2]),
          {
            key: "soak", title: "Soak", color: C.soak, est: long ? 12 : 6,
            action: "Close the paddle to hold about 1 bar",
            cue: long ? "Hold for 12 s" : "Until drops cover the basket",
            trigger: long ? { type: "time", seconds: 12 } : { type: "tap", label: "Drops" },
            paddle: [10, 10], bar: [[0.8, 1.3], [0.8, 1.6]]
          },
          {
            key: "ramp", title: "Ramp", color: ctx.s.color, est: Math.round((long ? 16 : 12) * k),
            action: "Open smoothly to 100% over about 5 s",
            cue: `Leave it until about ${half} g`,
            trigger: { type: "tap", label: `At ${half} g` },
            paddle: [10, 100], bar: [[1, 2], [7, 9.5]]
          },
          {
            key: "taper", title: "Taper", color: C.taper, est: Math.round((long ? 14 : 11) * k),
            action: `Ease the paddle to about ${ctx.pf(2)}% (≈2 g/s)`,
            cue: `Stop at ${ctx.yieldG} g`,
            trigger: { type: "stop" },
            paddle: [100, ctx.pf(2)], bar: [[7, 9], [3, 5.5]]
          }
        ];
      }
    },

    adaptive: {
      id: "adaptive", name: "Adaptive", emphasis: "Balanced, sweet, clear",
      grind: "Medium-fine",
      how: "Fast fill, soak to drops, ramp over 7 s, then keep the flow you had at the peak.",
      watch: "Steer by the scale's g/s, not the gauge. Falling pressure is expected.",
      fit: { straight: { orange: "best", red: "ok" } },
      temp: (s, t) => s === "red" ? 92 : lerp(92, 94, t),
      ratio: (s, t) => s === "red" ? 2.2 : lerp(2.2, 2.5, t),
      keyMove: () => ["Hold flow", "Keep peak g/s"],
      steps: ctx => {
        const k = ctx.ratio / 2.3;
        return [
          fill("Until the gauge lifts to about 1 bar", "Gauge at 1 bar", [0.8, 1.2]),
          {
            key: "soak", title: "Soak", color: C.soak, est: 6,
            action: "Close the paddle fully",
            cue: "Until drops cover the basket",
            trigger: { type: "tap", label: "Drops" },
            paddle: [0, 0], bar: [[0.8, 1.2], [0.3, 1]]
          },
          {
            key: "ramp", title: "Ramp", color: ctx.s.color, est: 7,
            action: "Open smoothly to 100% over 7 s",
            cue: "Note the g/s on the scale at the peak",
            trigger: { type: "time", seconds: 7 },
            paddle: [0, 100], bar: [[0.5, 1], [6, 9]]
          },
          {
            key: "hold", title: "Hold flow", color: C.hold, est: Math.round(14 * k),
            action: "Ease the paddle closed so that g/s stays steady",
            cue: `Stop at ${ctx.yieldG} g`,
            trigger: { type: "stop" },
            paddle: [100, ctx.pf(2.5)], bar: [[6, 9], [3, 5]]
          }
        ];
      }
    },

    blooming: {
      id: "blooming", name: "Blooming", emphasis: "Deep, sweet, intense",
      grind: "Finest of all recipes",
      how: "Fill until drops, close the paddle for 25 s, then reopen at about 3 g/s.",
      watch: "Never stop the pump to bloom. Releasing pressure unseats the puck and water bypasses it.",
      fit: { straight: { red: "ok", orange: "ok", yellow: "ok" } },
      temp: (s, t) => s === "red" ? lerp(93, 93.5, t) : s === "orange" ? lerp(93.5, 94.5, t) : lerp(94.5, 95, t),
      ratio: (s, t) => s === "red" ? 2.1 : s === "orange" ? lerp(2.2, 2.4, t) : 2.5,
      keyMove: () => ["Bloom 25 s", "Paddle closed"],
      steps: ctx => {
        const k = ctx.ratio / 2.3;
        const g70 = Math.round(ctx.yieldG * 0.7);
        return [
          fill("Until drops appear under the basket", "Drops", [2, 5], 5),
          {
            key: "bloom", title: "Bloom", color: C.bloom, est: 25,
            action: "Close the paddle fully. Keep the lever up",
            cue: "Don't stop the pump",
            trigger: { type: "time", seconds: 25 },
            paddle: [0, 0], bar: [[2, 5], [0, 1]]
          },
          {
            key: "extract", title: "Extract", color: ctx.s.color, est: Math.round(15 * k),
            action: `Open to about ${ctx.pf(3)}% (≈3 g/s)`,
            cue: `Until about ${g70} g. A 6–7 bar peak is normal`,
            trigger: { type: "tap", label: `At ${g70} g` },
            paddle: [ctx.pf(3), ctx.pf(3)], bar: [[0, 1], [5, 7]]
          },
          {
            key: "taper", title: "Taper", color: C.taper, est: Math.round(10 * k),
            action: `Ease the paddle to about ${ctx.pf(2)}% (≈2 g/s)`,
            cue: `Stop at ${ctx.yieldG} g`,
            trigger: { type: "stop" },
            paddle: [ctx.pf(3), ctx.pf(2)], bar: [[5, 7], [3, 5]]
          }
        ];
      }
    },

    gusher: {
      id: "gusher", name: "Gusher", emphasis: "Floral, juicy, nectar-like",
      grind: "Coarse",
      how: "Fill, a 2 s pause, then full flow to the cut in about 12–16 s.",
      watch: "Don't chase pressure; it may never build. If sour, push the yield or add a splash of water.",
      fit: { straight: { yellow: "best", orange: "ok" } },
      temp: (s, t) => s === "orange" ? 88 : lerp(87, 86, t),
      ratio: (s, t) => s === "orange" ? 2.5 : lerp(2.6, 3.0, t),
      keyMove: () => ["Full flow", "Paddle 100%"],
      steps: ctx => [
        fill("Until the gauge lifts to about 1.5 bar", "Gauge at 1.5 bar", [1, 1.8]),
        {
          key: "pause", title: "Pause", color: C.soak, est: 2,
          action: "Close the paddle",
          cue: "Short 2 s pause",
          trigger: { type: "time", seconds: 2 },
          paddle: [0, 0], bar: [[1, 1.8], [0.5, 1.2]]
        },
        {
          key: "flow", title: "Full flow", color: ctx.s.color, est: Math.round(9 * ctx.ratio / 2.75),
          action: "Open fully and leave it",
          cue: `Stop at ${ctx.yieldG} g`,
          trigger: { type: "stop" },
          paddle: [100, 100], bar: [[1, 3], [2, 5]]
        }
      ]
    },

    allonge: {
      id: "allonge", name: "Allongé", emphasis: "Fruit, tea-like, long",
      grind: "Coarse",
      how: "Fill, then a fixed paddle at about 4 g/s to a 1:5 cup.",
      watch: "Long and light-bodied, closer to filter coffee. Straight only.",
      fit: { straight: { yellow: "ok" } },
      temp: (s, t) => lerp(94, 95, t),
      ratio: () => 5.0,
      keyMove: ctx => [`Paddle ${ctx.pf(4)}%`, "≈4 g/s"],
      steps: ctx => [
        fill("Until the gauge lifts", "Gauge lifts", [1, 2]),
        {
          key: "flow", title: "Steady flow", color: ctx.s.color, est: Math.round(30 * ctx.ratio / 5),
          action: `Set the paddle to about ${ctx.pf(4)}% (≈4 g/s) and leave it`,
          cue: `Stop at ${ctx.yieldG} g`,
          trigger: { type: "stop" },
          paddle: [ctx.pf(4), ctx.pf(4)], bar: [[5, 8], [2, 4]]
        }
      ]
    }
  };
  const ORDER = ["lever", "adaptive", "blooming", "gusher", "allonge"];
  const DRINKS = ["straight", "milk"];

  const fitFor = (id, seriesId, drink) => (RECIPES[id].fit[drink] || {})[seriesId] || null;

  // Only fitting recipes, best first.
  function recipesFor(seriesId, drink) {
    return ORDER
      .map(id => ({ id, fit: fitFor(id, seriesId, drink) }))
      .filter(x => x.fit)
      .sort((a, b) => (a.fit === "best" ? 0 : 1) - (b.fit === "best" ? 0 : 1) || ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
      .map(x => ({ ...x, name: RECIPES[x.id].name, emphasis: RECIPES[x.id].emphasis }));
  }

  // Series that have at least one recipe for this drink (for empty-state hints)
  const seriesWith = drink => SERIES.filter(s => recipesFor(s.id, drink).length).map(s => s.name);

  /* ---------- Build a full recipe for the current choices ---------- */
  function build(id, o) {
    const r = RECIPES[id];
    const s = seriesById(o.seriesId);
    if (!r || !s) return null;
    const ag = clamp(Math.round(o.ag), s.min, s.max);
    const t = posInSeries(s, ag);
    const tw = { temp: 0, ratio: 0, ...(o.tweaks || {}) };
    const dose = clamp(Math.round((Number(o.dose) || 19) * 2) / 2, 14, 22);
    const temp = clamp(Math.round(r.temp(s.id, t) + tw.temp), 85, 98);
    const ratio = round1(clamp(r.ratio(s.id, t, o.drink) + tw.ratio, 1.4, 6));
    const yieldG = Math.round(dose * ratio);
    const pf = g => paddleForFlow(g, o.calib);
    const ctx = { s, t, drink: o.drink, ratio, yieldG, dose, pf };

    let at = 0;
    const steps = r.steps(ctx).map((st, i) => {
      const step = { ...st, idx: i, start: at, end: at + st.est };
      at += st.est;
      return step;
    });

    return {
      id, name: r.name, emphasis: r.emphasis, grind: r.grind, how: r.how, watch: r.watch,
      fit: fitFor(id, s.id, o.drink), seriesId: s.id, seriesName: s.name, color: s.color,
      ag, drink: o.drink, dose, temp, ratio, yieldG,
      estTotal: Math.round(at), keyMove: r.keyMove(ctx), steps
    };
  }

  /* ---------- Taste fixes: one change per shot, recipe-aware ----------
     delta: { ratio | temp | dose } changes the recipe; null = a grind or technique change */
  const SYMPTOMS = [
    { id: "sour", label: "Sour", hint: "Sharp, salty, short" },
    { id: "bitter", label: "Bitter", hint: "Dry, ashy, harsh" },
    { id: "mixed", label: "Sour and bitter", hint: "Both at once, hollow" },
    { id: "thin", label: "Thin", hint: "Fine flavour, watery" },
    { id: "choked", label: "Choked", hint: "Stalls, drips" }
  ];

  function fixesFor(sym, id) {
    const profiled = id === "lever" || id === "adaptive" || id === "blooming";
    const fast = id === "gusher" || id === "allonge";
    const list = {
      sour: [
        id === "gusher"
          ? { label: "Longer yield (+0.5)", why: "Yield is the strongest extraction lever", delta: { ratio: 0.5 } }
          : { label: "Longer yield (+0.3)", why: "Yield is the strongest extraction lever", delta: { ratio: 0.3 } },
        { label: "Grind one step finer", why: "Only once yield hasn't fixed it", delta: null },
        id === "gusher"
          ? { label: "Add a splash of hot water to the cup", why: "Softens a sharp fast shot", delta: null }
          : { label: "Boiler +2 °C", why: "More energy for dense, light beans", delta: { temp: 2 } }
      ],
      bitter: [
        { label: "Grind coarser", why: "Finer grinds pull more bitterness", delta: null },
        { label: "Shorter yield (−0.2)", why: "Cuts before the late, harsh part", delta: { ratio: -0.2 } },
        { label: "Boiler −2 °C", why: "Slows the bitter compounds", delta: { temp: -2 } },
        profiled && { label: "Taper earlier", why: "A weak puck exposes its channels", delta: null }
      ],
      mixed: [
        { label: "Grind coarser", why: "Too fine makes flow uneven, so both faults appear", delta: null },
        { label: "Check puck prep", why: "WDT to the bottom, level tamp", delta: null },
        profiled && { label: "Slower ramp after the soak", why: "Steep rises open channels", delta: null }
      ],
      thin: [
        { label: "Shorter yield (−0.2)", why: "More concentrated cup", delta: { ratio: -0.2 } },
        { label: "Dose +0.5 g", why: "More coffee, more body", delta: { dose: 0.5 } },
        fast && { label: "Light body is normal here", why: "Fast, coarse shots trade body for clarity", delta: null }
      ],
      choked: [
        id === "blooming" && { label: "55–70 s is normal for Blooming", why: "Go coarser only past about 80 s", delta: null },
        { label: "Grind coarser", why: "Fewer fines, freer flow", delta: null },
        profiled && { label: "Open the paddle sooner", why: "Less time compressing the puck", delta: null }
      ]
    };
    return (list[sym] || []).filter(Boolean);
  }

  global.BiancaRecipes = {
    SERIES, AG_MIN, AG_MAX, seriesById, seriesForAg, defaultAg, posInSeries,
    CALIB_POINTS, DEFAULT_CALIB, sanitizeCalib, flowAt, paddleForFlow,
    RECIPES, ORDER, DRINKS, fitFor, recipesFor, seriesWith, build,
    SYMPTOMS, fixesFor
  };
})(window);
