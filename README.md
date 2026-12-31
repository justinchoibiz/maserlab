# MaserLab

An independent, browser-based CW maser threshold study by JeongEui (Justin) Choi.

[imec project 2026-INT-354](https://www.imec-int.com/en/work-at-imec/job-opportunities/theoretical-modelling-masing-diamond-and-sic) motivated the question. How strongly do assumed relaxation and effective spin count affect the predicted threshold? All points in this prototype are model outputs. No imec or employer data were used.

## A 45-second experiment

1. Start with Diamond and pin the default point. With loaded Q = 33,500 and optical pump rate 430 s⁻¹, the illustrative T₁ of 2.20 ms gives Qcrit ≈ 27,779 and Q / Qcrit ≈ 1.206.
2. Shorten T₁ to 1.50 ms while keeping Q and the pump fixed. The critical pump rate rises from 352.51 to 517.01 s⁻¹. The point is now below threshold. The crossover occurs at T₁ = 1.804 ms.
3. Restore T₁, then halve the participating spin count. The threshold Q doubles. Because the model depends on N g², a threshold measurement alone cannot identify N and g separately.
4. Switch to 4H-SiC. At the 110 K parameter baseline and an effective pump rate of 104 s⁻¹, Qcrit ≈ 90,115. The model has no finite Qcrit at rates ≤ 26 s⁻¹. The two material presets have different temperatures, rate definitions and parameter sources, so comparing their scores would be misleading.

Open `MaserLab.html` directly or serve the directory containing `index.html`. No installation or external loading is required. Drag in the plot to set Q and pump, or use keyboard-accessible sliders. Drag the resonator or use the arrow keys to orbit, and Home to recenter. Pin keeps one baseline for the selected material. Reset restores that preset. CSV saves the point followed by a fixed-Q pump sweep with one row per integer pump rate. The info button opens equations and sources.

## Method

Both on-resonance, steady-state models use angular frequency ωc = 2πf and single-spin angular coupling g = 2π × the displayed coupling in hertz. The slider for N scales the full preset value. T₁ is entered in ms and converted to seconds for calculations. Pump and longitudinal relaxation are rates in s⁻¹, with no factor of 2π. The colored region is Q > Qcrit. Its gradient is decorative. Q / Qcrit is dimensionless and does not represent emitted power, photon number or measured amplifier gain. Infinity denotes an unreachable boundary in the selected model.

### Diamond

[Zollitsch et al., Communications Physics (2023)](https://doi.org/10.1038/s42005-023-01418-3) · [preprint v2](https://arxiv.org/abs/2302.10811v2) · Eq. 1, Figs. 3–4 and Supplementary Notes 1 and 3.

With cavity and spin half-width conventions κ₀ = ωc/(2Q) and γ, solving for Q yields

    Q∞ = ωc γ / (2 N g²)
    Qcrit = Q∞ (1 + η / (wL T₁))
    wcrit = η / [T₁ (Q/Q∞ − 1)]

The last line requires Q > Q∞. The optical rate wL must be positive. Fixed inputs are f = 9.12 GHz, γ/(2π) = 530.8 kHz and η = 14.05. N₀ = 2.32 × 10¹³ is the paper's adjusted value per orientation and hyperfine transition. The starting coupling g/(2π) is 0.244 Hz. The observed Q and pump settings in Fig. 3 are paired here with a **hypothetical** T₁. The authors account for optical heating by varying T₁ with pump rate. Each curve here holds T₁ fixed, so the exercise tests sensitivity rather than reproducing the measured map. The range of slider settings includes extrapolations.

### Silicon carbide

[Gottscholl et al., Nature Communications (2026)](https://doi.org/10.1038/s41467-026-75446-2) · Eq. 2 and the 110 K parameter set accompanying the model.

    γeg = 1 / T₁
    κs = 2 / T₂*
    Q∞ = ωc κs / (4 N g²)
    Qcrit = Q∞ (w + γeg) / (w − γeg)
    wcrit = γeg (Q + Q∞) / (Q − Q∞)

A finite threshold requires w > γeg and Q > Q∞. The effective rate per participating spin is the independent variable. No laser-power conversion or optical efficiency is assumed. The preset uses f = 9.3 GHz, N₀ = 2.19 × 10¹³, T₂* = 250 ns, γeg = 26 s⁻¹ and fitted g/(2π) = 0.050 Hz. The example Q of 120,000 and pump of 104 s⁻¹ are illustrative. High effective Q may involve active feedback. There is no feedback circuit, stability or room-temperature SiC prediction in this model.

### Boundaries and next measurement

Both models have T₁crit = T₁ × wcrit/w for the corresponding positive pump above the Q floor. Zero pump or Q ≤ Q∞ gives no finite T₁ boundary. Neither model treats field misalignment, finite detuning, line selection, pump saturation or correlated changes in parameters. Future work could constrain T₁(w) and N independently, then compare predictions against held-out Q sweeps. [Patel, Chowdhry et al. (2024)](https://doi.org/10.1038/s41598-024-73118-z) motivate testing angle-dependent polarization separately. The seven-level spin kinetics from that study are outside this implementation.

## Two-spin calculation

The [Python benchmark](benchmark/lindblad.py) solves a separate steady-state Lindblad problem with two identical two-level spins, one mode and dimensionless photon occupation. See the [method](benchmark/README.md) and [results](benchmark/results.csv). With the illustrative reference inputs, changing the highest photon state from 8 to 12 changes the mean photon number by less than 10⁻⁷. With no coupling it vanishes. These checks exercise the numerical solver. They do not establish the threshold of a macroscopic ensemble. The interactive plot above uses the analytical equations only.

## Files and checks

- `model.js` implements both analytical boundaries, their inverses and the CSV export.
- `cavity.js` uses a parametric orthographic SVG cross-section with orbit updates. Geometry is illustrative, with a schematic copper housing, sapphire resonator, sample, optical port and microwave coupler. The magnetic source and feedback electronics are omitted. The orange 808 nm beam is false color. No ray tracing or electromagnetic field solution is implied.
- `glass.js` uses a signed-distance profile and Snell-law displacement to refract pixels of a generated backdrop. It adapts [liquidglass](https://github.com/XFlexDev/liquidglass/tree/217a514f8a8a5db2a2750e67fdc58c4f6aace075) under the MIT license reproduced in the file. [Inter](https://github.com/rsms/inter) is distributed under the included SIL OFL 1.1.
- Run `node test.cjs` to check the analytical values, threshold domains, scaling, the CSV and projection cases. These checks verify formulas and software behavior. Experimental validation remains open.
- Run `python3 bundle.py` to rebuild the single-file offline version after changes. GitHub Pages can serve the directory at its root, without a build step.
