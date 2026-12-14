# Bianca × Canopy — knowledge base

The reasoning behind every recipe in the app. `recipes.js` is the code version of section 5; when one changes, change the other.

Sources are listed at the end. "Lance" means Lance Hedrick, "Rao" means Scott Rao, "Decent" means Decent Espresso (John Buckman, Damian Brakel, Stéphane Ribes and the Decent community).

---

## 0. Assumptions

| | |
|---|---|
| Machine | Lelit Bianca V3, flow paddle, group gauge above 10 bar at max |
| Grinder | Eureka Libra (55 mm flat burrs) |
| Beans | Canopy Coffee (Jerusalem), always well rested |
| Puck | WDT, level tamp, **puck screen always** |
| Dose | **19 g** default (18–21 g basket) |
| Scale | Under the cup; the app reads nothing from it, you watch it |

---

## 1. Canopy's roast scale

### 1.1 Series are ranges, not numbers

Each Canopy colour covers a range of Canopy AG. These ranges are confirmed against real bags:

| Series | Canopy AG | Canopy calls it | Canopy's taste words |
|---|---|---|---|
| Purple | 67–70 | Medium-dark | Bitter and strong / sweet and bitter |
| Red | 71–77 | Medium | Sweet and balanced |
| Orange | 78–85 | Light-medium | Fruity and sweet |
| Yellow | 86–95 | Light | Fruity and tangy |

The colour picks the recipes. The number inside the range only nudges temperature and ratio: the lighter end of a range runs slightly hotter and longer (except Gusher, which runs cooler as it gets lighter).

### 1.2 Canopy AG is not commercial Agtron

Canopy describes a 0–130 scale: 0 is black, 130 is Nordic-light, nearly unroasted.

On the commercial Agtron "Gourmet" scale, though:

- The lightest specialty whole-bean coffee sold is about 70.
- Whole-bean readings above about 65 (or ground above 85) usually mean an underdeveloped interior.

By that scale, all of 67–95 would be light, yet Canopy sells a medium and a medium-dark line inside it. So Canopy's meter reads on its own calibration. **Treat Canopy numbers as relative to each other, and trust the series colour.**

### 1.3 Whole bean vs ground

- Ground coffee always reads lighter than whole bean, because the inside of the bean is less roasted than the surface.
- The gap is largest on light roasts and shrinks as roasts get darker. One measurement of a Nordic roaster: about 70 whole bean, about 110 ground.
- That gap is a rough sign of how underdeveloped the inside is, which is exactly what makes light roasts hard to extract.

### 1.4 Rest

Canopy says its coffee is best from about 8–10 days after roasting up to about six weeks. The app assumes beans are always rested, so there is no rest input.

---

## 2. Core principles

### 2.1 Roast decides almost everything

Decent's "four mothers" theory (John Buckman): the darker a bean is roasted,

1. the more soluble it is (gives up material to water more easily), and
2. the stronger the puck is (less likely to fall apart and channel).

To get more out of a reluctant light roast you have three levers: **more contact time, more flow, or hotter water**. Grind is not independent; each recipe has its own appropriate grind.

Consequences:

- Dark beans on any non-lever recipe tend to over-extract.
- Light beans on a lever or flat-9 shot tend to under-extract and channel.

### 2.2 Pressure is a result, not a setting

**Pressure = input flow × resistance.** Lance argues "pressure profiling" is really flow profiling: you can't have pressure without flow and resistance.

- Resistance comes from the puck: grind, how densely it's packed, solubility, CO₂, and a little from the basket holes.
- A coarse puck can never reach 9 bar; a very fine one reaches it at a trickle.
- The OPV (over-pressure valve) only cuts in *above* its setting. Below it, the pump just delivers its full flow.

Lance calls pressure "largely a red herring" for dialling in. Evenness of flow matters more than the number on the gauge. There is no sensory study showing 9 bar beats 6 bar.

### 2.3 Water debit and the Bianca paddle

**Water debit** is the group's flow with no portafilter in.

To measure it: run the group into a cup on a scale for 10 s, then divide the grams by 10.

Lance's Bianca (OPV set to 9 bar):

| Paddle | Water debit |
|---|---|
| Fully open | ~6.5 g/s |
| Half | ~3.2 g/s |
| Between half and off | just under 2 g/s |

Other measured Bianca figures: a stock Bianca (about 10 bar) gives roughly 6.5 g/s fully open, and about 5.2 g/s when turned down to 9 bar. V3 Low Flow mode gives about 3–4 ml/s.

These are the app's default paddle map. Your gauge reads above 10 bar, so expect a little more; measure your own in **Setup → Paddle calibration**.

How the Bianca paddle works:

- The paddle is a needle valve in the E61 mushroom (the ~6 mm "jiggler" orifice). Moving it raises or lowers the needle.
- The group gauge sits **downstream** of the valve, so it shows pressure against the puck.
- The paddle can only restrict flow. Fully open, once the puck erodes and pressure falls, nothing pushes it back up.
- The gauge lags the paddle a little, so move slightly early.

### 2.4 Resistance always falls during a shot

- By the end of a shot about a fifth of the dose has dissolved into the cup: a 20 g puck at 20% extraction ends as about 16 g.
- CO₂ (which resists water) has escaped. This is also why old beans need a finer grind and give less crema.
- A flat-9 pump therefore pushes *more* flow late in the shot to hold 9 bar. That late high flow finds weak spots in the puck, causes channeling, and gives the classic late spurting. The puck is then near its **inherent puck integrity**, a floor of resistance it never drops below.
- **Don't grind finer just to keep 9 bar to the end.** Finer means more bitterness, more fines and sludge in the cup, and uneven flow, because the water has to force its way through.
- Lance's reading of a flow graph: when flow has topped out and pressure has stopped falling, most of the solubles are already out.

### 2.5 Fill fast

**Why the fill speed matters.** No pressure builds until the headspace (the gap between shower screen and puck) is full of water.

- **Slow fills hurt.** In Lance's demo on the Bianca, a slow fill left the bottom three-quarters of the puck dry after 10 s. A full-open fill had drops underneath within 3–5 s. The slower water creeps down, the more time it has to find and exploit puck-prep flaws. Lance calls the low-flow fill "the worst thing you can do" for evenness, and prefers the term **saturation rate** to preinfusion. Lever machines fill at roughly 30–50 ml/s with steam pressure.
- **Ribes' preinfusion study (Decent)** agrees on the contact time. At 1 ml/s the top of the puck soaks for about 40 s before the bottom is even wet.
- **Ribes also found risks at the fast end:**
  - Fast preinfusion followed by a *steep* pressure rise compresses the bottom of the puck and causes channeling.
  - Above about 5 ml/s, water hitting the surface can crater the puck.
- **His answer is a two-step fill:** medium-high flow (3–5 ml/s) to saturate quickly, then low flow once pressure reaches about 1 bar, then a gentle ramp.
- **Rao's "Best Practice" profile:** quick fill, low-pressure preinfusion, pressurized bloom, softened pressure rise, then flow-controlled extraction.
- **Decent's D-Flow:** fast fill, hold about 3 bar until about 4 g has dripped into the cup, then extract.

**How the app applies it.** With a puck screen, the crater concern goes away, so every recipe fills with the **paddle fully open**. The gentleness comes after the fill: a low hold (about 1 bar), then a smooth ramp.

**Fast fill is not the same as a short preinfusion.** Only the first 2–4 s need to be fast. The soak afterwards can be as long as the coffee needs; light-roast fans often prefer long low-pressure soaks.

**How long to soak (Ribes' puck contact time rule).** Preinfusion time should roughly equal the time it takes to pour the "residual" water. Residual water is about 1 ml per gram of dose, so the pour time is that divided by the final flow rate. A ratio of 1.0 is balanced; below 1 means the preinfusion was too short.

> Example: 19 g dose, shot ends at 2 g/s → 19 ÷ 2 ≈ 9–10 s of preinfusion is balanced.

### 2.6 Taper the end

As the puck weakens, high flow exposes its weak spots. Closing the paddle gradually over the last third of the shot protects it. Lance: most shots on his graphs "would have tasted a lot better" with a taper.

This is also why Buckman's ideal pressure curve declines, matching what spring levers do naturally:

- about 10 s preinfusion,
- a peak around 8.6 bar,
- about 4 bar at the end,
- about 30 s total.

### 2.7 Evenness is the goal: dial in from coarse to fine

- A traditional fine-ground 30 s shot might average 19–20% extraction while the edges sit around 16% and the centre around 25%.
- A **donut extraction** (edges flowing first) still *under*-extracts the edges.
- Coarser grinds flow more evenly, which narrows that spread. Coarse also suits every grinder better: particle distributions become more uniform, with fewer crushed fines.
- Volatile-compound research (Smrke et al.): the pleasant aromatics come out early and start falling around 18–19% extraction. Rubbery, leathery off-notes rise past about 19–20%.

Lance's dial-in rule: **start as coarse as possible and go finer only until the cup is sweet and balanced.** Don't extract as high as possible and back off at the first astringency.

The Hendon/Cameron study (Matter, 2020) points the same way:

- Extraction peaks at a middle grind and falls at both very coarse and very fine settings, because very fine grinds clog and channel.
- In their tests, 6 bar gave consistently higher extraction than 9 bar, which varied a lot from shot to shot.

### 2.8 Yield is the strongest extraction lever

More water through the puck extracts more. If a fast shot tastes sour:

1. push the yield first (for example 1:3 → 1:4), or
2. dilute it with a little hot water,

before grinding finer.

### 2.9 Temperature: where the experts disagree

- **Mainstream rule: lighter roast, hotter water.**
  - Kaffeemacher: darker 91–92 °C, medium-light 93–94 °C, light 94–95 °C.
  - Rao's long-contact profiles start around 94–98 °C.
  - In Lance's early Flair light-roast dial-ins he used water just off the boil, a coarser grind and about 1:3. A Flair loses heat, though, so boiling water there is not boiling at the puck.
- **Fast-flow profiles flip it.**
  - Decent's Extractamundo Dos starts at 83.5 °C and drops to 74.5 °C to avoid bitterness and astringency.
  - Lance's Low Contact profiles fill at about 83 °C and extract at about 63 °C.
  - Lance pulls proper dark roasts on a lever around 85 °C, and has said medium–dark roasts belong under 90 °C.
- **Declining temperature during a shot is good** (Lance): it lowers late extraction and bitterness, and he argues temperature stability is over-emphasised.

My reading: high temperatures pair with long-contact profiles; fast, coarse shots tolerate cooler water and often prefer it. **Change temperature last, in steps of about 2 °C.**

Two Bianca limits:

- It is a dual boiler, so it **cannot drop temperature mid-shot**. Lance says outright that dual boilers can't replicate Low Contact. Set the boiler low and accept the limit.
- The V3 LCC has a brew temperature offset, so the displayed number is approximate. Judge changes, not absolutes.

### 2.10 Your grinder shapes the pressure curve

Same coffee, same paddle, two grinders (Lance):

- A high-fines conical gave a lower peak that held steady.
- A unimodal flat burr (EK43 with SSP) had to go finer, spiked to 9 bar, then fell fast to about 5 bar.

Decent notes the same: espresso from flat burrs has lower puck resistance late in the shot. Flat burrs give clarity and brightness; conicals give body and sweetness.

**The Libra has flat burrs, so a steep pressure decline is normal, not a fault.**

### 2.11 Never stop the pump to bloom

When the pump stops, the solenoid releases pressure and the puck **unseats**. In Lance's test, flow jumped to about 6.6 g/s on restart because water bypassed the puck. On the Bianca:

1. Close the paddle fully, with the lever still up.
2. Wait.
3. Reopen.

After a bloom the puck is weaker, so peak pressure is lower (about 7 bar in Lance's shot). That is expected.

**Watch out:** the V3 LCC has a preinfusion/pause feature. If its pause releases pressure, it will unseat the puck too. Test once: if flow surges toward full when it resumes, use the paddle instead.

### 2.12 Saving a shot mid-pull (Lance)

- **Running too fast:** drop to low flow for the rest of the shot. You may save it as a long, low-pressure shot.
- **Choking:** close the paddle and let it bloom, then reopen.

---

## 3. Expert profiles (background)

### 3.1 Buckman's four mother recipes

| Mother | Best roast | Extraction | Notes |
|---|---|---|---|
| Lever / flat 9 | Medium-dark to dark | ~19–21% (lowest) | Flat 9 is a simplified, worse lever. Light beans fall apart and go sour |
| Blooming | Medium to light | Highest | Long preinfusion needs a very fine grind. Ultralight pucks fall apart at the end |
| Allongé | Ultralight | ~21–23% | Needs little puck integrity. Coarse grind, fast flow |
| (Adaptive) | Light to medium | — | Decent's showroom default (see below) |

### 3.2 Decent profile notes

- **Adaptive v2** (light–medium):
  1. Soak with flow dropped to zero.
  2. A 7 s pressure rise.
  3. Hold the flow reached at peak while pressure declines naturally.
- **Extractamundo Dos** (Nordic light–medium): a turbo profile with a 6 bar ceiling and cool temperatures. Target end flow 2.5–4 ml/s, ratio 1:2.2–1:4, often under 20 s.
- **Blooming** (Rao): 24–30% extraction. Aim for about 8 g of drips, a 6–9 bar peak, and 60–70 s for 1:2. Softens sharpness and bitterness. Needs flawless beans. Not for dark roasts.
- **Rao Allongé**: coarse grind, 6–9 bar falling gently, 1:5 in 30–35 s. Rao serves it only with fruity, light, washed coffees on a dedicated coarser grinder. Too diluted for lattes.
- **D-Flow**:
  - Fast fill → pressurized soak (2–4 bar, default 3) → move on after 4 g in the cup → extract up to 8.5–9 bar with flow capped at 1.7–2.2 ml/s.
  - It adapts to grind: too fine gives a 9-bar style shot; just right gives a lever shot; too coarse gives a gentle low-pressure shot.
  - Too acidic: grind finer or soak longer. Too bitter: grind coarser or lower the soak pressure.
- **Londinium** (medium–dark): 3 bar pressurized preinfusion. Balanced, smooth.
- **Cremina** (medium-dark–dark): slow pressurized preinfusion, climb to 8–9 bar, gentle decline, about 50 s for 1:2.
- **80's Espresso** (dark): 82 → 72 °C, very forgiving, more than 40 s for 1:2.
- **Flow profile for milk drinks** (medium-light–medium-dark): higher body, lower acidity. Short high-flow fill, then flow held at 1.2 ml/s, 6–9 bar peak, 25–30 s.
- **Gentle & Sweet**: 6 bar, forgiving. Brighter fast, or mellow at about 35 s.

### 3.3 Lance's own two styles

**Ultralight → Low Contact / Ultra Low Contact** (Decent profiles by "Long PVO"):

| | Ultra Low Contact | Low Contact |
|---|---|---|
| Fill | ~83.5 °C at max flow ("water hammer"), until 1.5 bar | Same, until 3 bar |
| Soak | ~1 s | ~2 s, or until 20 g in the cup |
| Extract | ~63.5 °C, full flow, no pressure limit | ~63.5 °C, 3 ml/s, 4 bar goal |

- He calls Low Contact more forgiving and easier to repeat on other machines.
- Shots run 10–15 s at 1:2.5–1:3. Example: 15 g in a 49 mm basket (≈ 21 g in 58 mm) → 45 g in 12 s.
- Result: TDS about 7, extraction about 19%. Nectar-like body, little crema, next to no bitterness.

**Dark roast → spring lever (Cremina-style):**

1. Fill at about 8 ml/s until 1 bar.
2. Hold about 1 bar until about 15 s.
3. Ramp to 9 bar and let it cascade down.

He runs it at about 85 °C, about 1:2 (15.5 g → 30.5 g), about 50 s with the long preinfusion. Result: about 11 TDS, like 90–95% dark chocolate.

### 3.4 Turbo shots, gushers, and the turbo fallacy

- Turbo shot (Hendon/Cameron paper): lower dose, coarser grind, pump set to 6 bar, 7–15 s at about 1:3.
- **The fallacy** (Lance):
  - In a 7–15 s shot the puck barely builds pressure. The puck absorbs about twice its weight in water, which takes about 4 s at 8 ml/s, and full-debit flow does the rest.
  - So the 6 bar setting changes nothing. Turbo shots work on *any* machine.
  - Commercial gauges show pump pressure, not puck pressure, which hid this.
- Lance prefers the word **gusher** for these fast shots: sweet and acidic (not necessarily sour), thinner but juicy body, smooth rather than chalky.
- His best shots of the year were light roasts under 15 s.
- **Medium roasts** are hit or miss as gushers; around 20–22 s often suits them better.
- **Dark-roast lovers** shouldn't gush, but can still go a bit coarser, around 22–23 s. Neapolitan bars use deeper triple baskets and coarser grinds for more crema.

---

## 4. Milk drinks

Milk's fat and sweetness flatten acidity and delicate aromatics. What survives is body, chocolate and caramel, and concentration. So for milk:

- Use the **Spring lever** at a shorter ratio (1:1.6–1:1.8).
- Use **Purple or Red** coffee. **Orange** works in small drinks like a cortado or flat white.
- **Yellow is for straight espresso.** The app shows no milk recipe for Yellow, by design.

---

## 5. App recipes (19 g)

### 5.1 Which recipes appear

Only fitting recipes appear; ★ marks the best fit, which is listed first.

| | Purple | Red | Orange | Yellow |
|---|---|---|---|---|
| Straight | Lever ★ | Lever ★, Adaptive, Blooming | Adaptive ★, Blooming, Gusher | Gusher ★, Blooming, Allongé |
| Milk | Lever ★ | Lever ★ | Lever | — |

Removed from v6, and why:

- **Slayer-style:** its long low-flow fill is what Lance argues hardest against.
- **Classic flat 9:** the weakest mother recipe.
- **LCC auto mode:** LCC low-flow start is a slow fill, and every recipe needs the paddle.
- **Peak-pressure targets:** pressure is an outcome.
- **Days-off-roast, basket picker, glide model:** beans are always rested; one dose stepper and the paddle calibration replace the rest.

### 5.2 Recipe specs

Paddle positions marked ≈ g/s are converted through the paddle calibration. With the current measured defaults (100% = 6.7, 75% = 4.0, 50% = 3.5, 25% = 2.2 g/s): 2 g/s ≈ 25%, 2.5 g/s ≈ 30%, 3 g/s ≈ 40%, 4 g/s ≈ 75%.

#### Spring lever

*Sweet, round, full body.* Grind espresso-fine; darker beans a touch coarser.

| | Purple | Red | Orange (milk only) |
|---|---|---|---|
| Temp | 87–89 °C | 90–92 °C | 92–93 °C |
| Ratio, straight | 1:1.8–2.0 | 1:2.0–2.2 | — |
| Ratio, milk | 1:1.6 | 1:1.7 | 1:1.8 |
| Time | ~43 s | ~32 s | ~30 s |

1. **Fill:** paddle 100% until the gauge lifts to about 1 bar.
2. **Soak:** close the paddle to about 10% to hold about 1 bar. Purple: 12 s. Red and Orange: until drops cover the basket.
3. **Ramp:** open smoothly to 100% over about 5 s, and leave it until about 55% of the yield.
4. **Taper:** ease to about 2 g/s. Stop at the yield.

#### Adaptive

*Balanced, sweet, clear.* Grind medium-fine.

| | Red | Orange |
|---|---|---|
| Temp | 92 °C | 92–94 °C |
| Ratio | 1:2.2 | 1:2.2–2.5 |
| Time | ~30 s | ~30 s |

1. **Fill:** paddle 100% until about 1 bar.
2. **Soak:** paddle closed until drops cover the basket.
3. **Ramp:** open to 100% over 7 s. Note the g/s on the scale at the peak.
4. **Hold flow:** ease the paddle closed so that g/s stays steady; pressure falls on its own. Stop at the yield.

#### Blooming

*Deep, sweet, intense.* Grind finest of all recipes.

| | Red | Orange | Yellow |
|---|---|---|---|
| Temp | 93–93.5 °C | 93.5–94.5 °C | 94.5–95 °C |
| Ratio | 1:2.1 | 1:2.2–2.4 | 1:2.5 |
| Time | ~53 s | ~55 s | ~57 s |

1. **Fill:** paddle 100% until drops appear under the basket.
2. **Bloom:** paddle fully closed for 25 s, lever up. Never stop the pump.
3. **Extract:** reopen to about 3 g/s until about 70% of the yield. A 6–7 bar peak is normal.
4. **Taper:** ease to about 2 g/s. Stop at the yield.

#### Gusher

*Floral, juicy, nectar-like.* Grind coarse.

| | Orange | Yellow |
|---|---|---|
| Temp | 88 °C | 87 → 86 °C (cooler at the lighter end) |
| Ratio | 1:2.5 | 1:2.6–3.0 |
| Time | 12–16 s | 12–16 s |

1. **Fill:** paddle 100% until about 1.5 bar.
2. **Pause:** paddle closed for 2 s.
3. **Full flow:** paddle 100% to the cut.

Don't chase pressure. If sour, push the yield toward 1:4 or add a splash of hot water. Use the lowest boiler temperature your LCC allows if it's still harsh.

#### Allongé

*Fruit, tea-like, long.* Grind coarse.

| | Yellow |
|---|---|
| Temp | 94–95 °C |
| Ratio | 1:5 (19 → 95 g) |
| Time | 30–45 s |

1. **Fill:** paddle 100% until the gauge lifts.
2. **Steady flow:** set the paddle to about 4 g/s and leave it. Pressure peaks around 6.5–8 bar, then falls. Stop at the yield.

---

## 6. Troubleshooting

### 6.1 Order of changes

Taste first, then look at the gauge and scale, then change **one thing per shot**:

**grind → yield → profile → temperature.**

Hoffmann's "Understanding Espresso" series is built the same way: dose, ratio, brew time, grind, temperature and pressure, one at a time.

### 6.2 Symptoms → fixes (the app's Fix tab)

| Taste | Means | Fixes in order |
|---|---|---|
| **Sour** (sharp, salty, short) | Under-extracted | 1. Longer yield (+0.3; Gusher +0.5) 2. One step finer 3. +2 °C (Gusher: splash of hot water instead) |
| **Bitter** (dry, ashy, harsh) | Over-extracted | 1. Coarser 2. Shorter yield (−0.2) 3. −2 °C 4. Taper earlier (profiled recipes) |
| **Sour and bitter** (hollow) | Uneven extraction | 1. **Coarser** 2. Puck prep: WDT to the bottom, level tamp 3. Slower ramp after the soak |
| **Thin** (good flavour, watery) | Too dilute | 1. Shorter yield (−0.2) 2. Dose +0.5 g. Fast recipes are lighter-bodied by design |
| **Choked** (stalls, drips) | Too much resistance | Blooming: 55–70 s is normal; only go coarser past ~80 s. Otherwise coarser, and open the paddle sooner |

Why "sour and bitter" means coarser first: Rao explains that uneven flow acts like many mini channels, which lowers extraction *and* raises bitterness and astringency. Some of the bed over-extracts while the rest under-extracts. Lance adds that this is typical of fine-ground 30 s shots, so the fix is to go coarser.

"Too fast" is not a symptom. Lance calls time "a flow meter, not a goal". A fast shot that tastes good is a good shot.

### 6.3 Reading the Bianca gauge and scale

| You see | It means |
|---|---|
| Pressure peaks, then drops suddenly; spurting | A channel opened. Gentler ramp, check distribution |
| Pressure never builds on a light roast | Too coarse for *that* recipe, or you're in gusher territory (fine if it tastes good) |
| Pinned at max with slow drips | Too fine for the flow |
| Steady decline after the peak (Libra) | Normal for flat burrs |

### 6.4 Worked example

**Shot:** Yellow Ethiopia, 19 g → 40 g in 28 s, paddle fully open the whole time. It tastes like sharp lemon with a dry finish.

**Diagnosis:** sour plus dry points to the puck breaking down under a flat-9 shot. It isn't simply a grind problem.

**Fix:** switch to **Gusher**: several steps coarser, about 50 g in about 14 s at 86–87 °C.

- Thin but clean → lengthen the yield.
- Harsh → drop 2 °C.

---

## 7. App behaviour notes

- **Persistence.** Last series, AG per series, drink, recipe per series+drink, tweaks per recipe, dose and paddle calibration are saved to `localStorage` under `bianca.v7.*`.
  - Every GitHub Pages site of the same user shares one origin (`talzuzut.github.io`), hence the namespaced keys.
  - State is saved on every change and when the app is hidden, because iOS can close Home Screen apps without warning.
- **Safari vs. Home Screen.** On iOS the Home Screen app keeps its storage separate from a Safari tab. Use the installed app.
- **Backup.** Bags → Export writes a JSON file; Import merges it back.
- **v6 migration.** v6 bags (`bv3_savedBags`) are converted once:
  - turbo → Gusher; Slayer and classic → Lever; iced → Milk.
  - Recipes that no longer fit the series fall back to that series' best fit.

---

## 8. Still to verify on this machine

- Your own water debit at 100/75/50/25% (Setup), since your OPV reads above 10 bar.
- Whether the LCC pause unseats the puck (section 2.11).
- The LCC's lowest brew temperature (the app clamps at 85 °C).
- Whether 10% paddle actually holds about 1 bar on your puck during the soak; adjust by eye.

---

## 9. Sources

**Scott Rao**
- Best Practice Espresso Profile — https://www.scottrao.com/blog/2021/5/18/best-practice-espresso-profile
- Should you omniroast? — https://www.scottrao.com/blog/2021/9/18/should-you-omniroast-the-answer-is-not-so-simple
- Flow Profiling on the DE1+ — https://scottrao.com/blog/2018/6/27/flow-profiling-on-the-de1
- How the Decent evolved — https://scottrao.com/blog/how-the-decent-evolved
- My two-week espresso education on the road — https://scottrao.com/blog/2023/7/24/my-two-week-espresso-education-on-the-road

**Decent Espresso**
- The 4 mothers (John Buckman) — https://decentespresso.com/doc/four_mothers
- Profile guide — https://decentespresso.com/profile_guide
- Preinfusion: basic principles and PCT ratio (Stéphane Ribes) — https://decentespresso.com/docs/preinfusion_basic_principles_preinfusion_on_a_decent_and_pct_ratio
- How to dial in D-Flow — https://decentespresso.com/docs/how_to_dial_in_dflow
- All about Blooming espresso — https://decentespresso.com/docs/all_about_blooming_espresso
- 5 espresso profiles for light roasted beans — https://decentespresso.com/blog/5_espresso_profiles_for_light_roasted_coffee_beans

**Lance Hedrick (YouTube; transcripts provided by the user)**
- Flow profiling and the flow/pressure relationship, filmed on a Lelit Bianca
- "My favourite ways of brewing espresso": Low Contact / Ultra Low Contact and the spring-lever dark roast
- Espresso theory and the turbo-shot fallacy
- Espresso University with Flair: pressure profiles, and dialling in light roasts — https://flairespresso.com/blogs/news/espresso-university-dial-in-light-roasted-coffee

**James Hoffmann**
- Understanding Espresso (six-part video series: dose, ratio, brew time, grind, temperature, pressure)

**Research**
- Cameron, Hendon et al., "Systematically Improving Espresso", Matter 2(3), 2020 — https://www.sciencedirect.com/science/article/pii/S2590238519304102
- Smrke et al. on volatile release over the course of an espresso shot (cited by Lance)

**Roast colour**
- Coffee Review on Agtron readings — https://www.coffeereview.com/darker-roasted-espresso-blends-variations-on-a-classic-theme/
- Canopy Coffee: Agtron page, product series and rest guidance — https://www.canopycoffee.co.il

**Lelit Bianca**
- Home-Barista: Lelit Bianca V3 impressions (flow rates, OPV) and Bianca user threads
- Clive Coffee Bianca V3 overview
- Coffeeblog Bianca V3 review (temperature offset, Low Flow mode)

**Temperature by roast**
- Kaffeemacher — https://kaffeemacher.ch/en/blog/espresso-temperatur
