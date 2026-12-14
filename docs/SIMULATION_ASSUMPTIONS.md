# Simulation assumptions

Every number shown by the virtual laboratory is **illustrative model data**. The app labels every readout and graph with «Модельдік деректер». The models are meant to show the *direction and shape* of a chemical regularity that a Grade 8 student should notice. They are not real measurements and must not be used as laboratory procedures.

All models are pure, deterministic TypeScript functions in `src/sim/engines/`. Their key invariants are unit-tested in `tests/unit/engines.test.ts`.

General form used by most kinetic models: **V(t) = V∞ · (1 − e^(−k·t))**, a first-order approach to a final value.

Time in the simulations is **model time** (seconds shown on the instrument). It usually runs faster than real time (×1–×3; some scenes let the student change the speed). Clock-driven runs can be skipped to the end with «Соңына дейін».

## Safety approach

- №3 (burning iron wool), №4 (hydrogen–oxygen) and №7 (magnesium in acid of different strength) are marked «Тек виртуалды / мұғалім демонстрациясы» (virtual or teacher demonstration only), following the scenario pack.
- No hazardous concentrations, quantities, temperatures or step-by-step procedures are given. №7 uses only the qualitative labels «сұйылтылған» / «концентрациясы жоғары» (decision D8).
- Visuals are abstract (simple glassware, bubbles, colour change). There is no realistic flame, explosion or handling technique.

## Per-experiment models

| № | Model | Numbers used | Invariant (tested) |
|---|---|---|---|
| 1 | Qualitative state model of four phenomena (ice melting, paper burning, sugar dissolving, nail rusting) with a time-lapse progress 0→1. Each station shows the visible signs: colour, gas, light/heat, new substance, reversibility. | Progress duration 10 s model time. | — (qualitative) |
| 2 | Flask + soda + vinegar on a scale. CO₂ production is first-order (τ = 8 s). In the open flask the gas escapes with a first-order lag (τ = 3 s); the escaped mass is the convolution of the two. | Start mass 152.40 g; total CO₂ 0.55 g; run 45 s. | Closed: mass constant at every t. Open: mass decreases monotonically. |
| 3 | Iron wool gains mass (oxygen from air, partial oxidation). Paper loses mass (CO₂ and water vapour leave), leaving ash. | 2.00 g each; iron +0.50 g (≈ +25 %); paper ash 0.15 g; τ ≈ 5–6 s. | Iron increases, paper decreases. |
| 4 | Exact particle counting for 2H₂ + O₂ → 2H₂O. Reaction events use 2 H₂ + 1 O₂ until one reactant runs out. Student can set H₂ 1–8, O₂ 1–6. | Default 4 H₂ + 3 O₂ → 4 H₂O + 1 O₂ left over. | Atom counts H and O are equal before and after, for every start combination. |
| 5 | Zinc + acid, gas syringe. k doubles every +10 °C (van 't Hoff rule of thumb). | V∞ = 80 ml; k(20 °C) = 0.006 s⁻¹; 30 °C optional. | 40 °C volume > 20 °C at 10/20/30/60 s; same V∞. |
| 6 | Equal mass of chalk (lump vs powder) in excess acid. | V∞ = 48 ml for both; k_lump = 0.012 s⁻¹, k_powder = 0.09 s⁻¹. | Powder faster at 30/60 s; final volume the same. |
| 7 | Magnesium ribbon disappears in acid; ribbon size shrinks as 1 − x^0.85. | Dissolution time 96 s (dilute) vs 32 s (higher concentration). No concentrations given. | Higher concentration → shorter time. |
| 8 | H₂O₂ decomposition with and without MnO₂; glowing-splint test; MnO₂ is filtered and dried, then weighed. | V∞(O₂) = 50 ml for both; k = 0.002 vs 0.08 s⁻¹ (~40×); MnO₂ 0.50 g. | With catalyst faster; MnO₂ mass after = before. |
| 9 | Weak-acid equilibrium (acetic acid, Ka = 1.8·10⁻⁵). Includes water autoionisation (Kw = 10⁻¹⁴), solved numerically for [H⁺]. | Start 50 ml of a 0.10 mol/l model solution (vinegar-like, non-hazardous); water 0–1000 ml. | pH rises with dilution but stays below 7, also for a 10⁹ dilution thought experiment. |
| 10 | Solubility curves from rounded textbook reference values. Linear interpolation. Gas release from an opened 0.5 l bottle grows with temperature. | CO₂: 3.35 g/l at 0 °C → 0.58 g/l at 60 °C. Sucrose: 179 → 362 g/100 g water (0–80 °C). NaCl: 35.7 → 38.0 g/100 g water. Cold 5 °C, warm 25 °C (bottles); 10 °C / 50 °C (water for dissolving). | CO₂ solubility decreases with T; sugar increases; salt changes by < 3 g/100 g. |
| 11 | Activity series K … Au. A metal displaces a less active metal from its salt solution. | Fe → CuSO₄: copper coating grows, blue fades by 65 % (τ = 20 s). Cu → FeSO₄: no change. | Only beaker 1 reacts. |
| 12 | Temperature curves, heat loss to surroundings ignored. | Start 21.0 °C. А) Mg + acid → ≈ 29.4 °C (exothermic). Ә) soda + citric acid → ≈ 15.2 °C (endothermic). | А rises, Ә falls. |

## What the models deliberately leave out

Each experiment's «Модель нені көрсетпейді?» text (teacher key, `src/content/keys.ts`) is shown after «Негізде». The general limits are:

- No measurement noise or spread between repeats. Real school measurements vary.
- Heat exchange with the surroundings, gas solubility in the reaction mixture, side reactions and impurities are ignored.
- Reaction rates use simple first-order laws and the "×2 per 10 °C" rule of thumb, not measured rate constants.
- Particle models (№4) show counts, not real sizes, speeds or energies.

## Changing a model

Change the constants in `src/sim/engines/*.ts`. Then run `npm test`: the invariant tests show if a change breaks the chemistry the scenario is meant to demonstrate. If a constant shown in this document changes, update this file too.
