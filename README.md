# Al-Madar 2026 (`v2.4`)

[[https://zenodo.org/badge/DOI/10.5281/zenodo.25395815.svg]](https://doi.org/10.5281/zenodo.25395815)
[[https://img.shields.io/badge/License-GPLv3-blue.svg]](https://www.gnu.org/licenses/gpl-3.0)

**Al-Madar 2026** is an open-source, drift-free astronomical–thermal–photoperiodic timekeeping and agricultural phenology framework anchored to the **2026 Vernal Equinox** (`2026-03-20T14:46:00Z`, `λ☉ = 0°`).

## Core Defining Equations
- **Unified Helical Phase**: `Φ(t) = Tₙ + λ☉(t) / 360°`
- **Helical Angle**: `θ(t) = 2π · Φ(t) − π/2`
- **True Lunar Elongation & Illumination (`MAD-02`)**: `ψ(t) = λ☾(t) − λ☉(t)`, `k(t) = (1 − cos ψ(t)) / 2`

## Verified Accuracy (`MAD-06`: 12/12 PASS)
- **Solar Core**: `VSOP87D` + `IAU 2006 (P03)` mean obliquity + 63-term `IAU 1980` nutation + aberration.
- **Turn Transitions (2025–2035 vs. TimeAndDate / USNO)**: `RMSE = 33.6 s` (reduced from `511.1 s`, **−93.4%**); solver residual `|λ☉| ≤ 0.000001″`.
- **Helical Closure**: `0.000000000°` tip-to-Earth angular gap; `0` monotonicity violations over 366 days.
- **Lunar Engine (`MAD-02`)**: `Meeus Ch. 49` conjunctions (`k=324` offset `+0.35 s`) + 35-term `Meeus Ch. 47` geocentric longitude (eliminating up to `10.55°` elongation error and `3.78%` illumination RMSE).

## License
- **Source code (`*.html`, `*.js`)**: `GNU General Public License v3.0` (`GPL-3.0`)
- **Manuscript & Zenodo archive**: `CC BY 4.0`

## Citation
Azzaz, T. (2026). *Al-Madar 2026 (v2.4): Unified Solar–Lunar Helical Clock, Ephemeris Core, and Automated Validation Suite*. Zenodo. https://doi.org/10.5281/zenodo.25395815

- **Concept DOI (All versions)**: `10.5281/zenodo.25376020`
- **Version v2.4 DOI**: `10.5281/zenodo.25395815`
- **Version v2.3 DOI**: `10.5281/zenodo.25376021`
