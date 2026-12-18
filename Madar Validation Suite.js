/**
 * Al-Madar 2026 — Automated Independent Validation Suite (MAD-06)
 * Tests helical_clock.html (v2.3) directly from disk without modifying it.
 *
 * Checks:
 *  1. JavaScript syntax & 4 embedded base64 seasonal images integrity
 *  2. Solar Core (VSOP87D + IAU 2006 P03) vs. TimeAndDate / USNO Equinoxes (2025-2035)
 *  3. Real equinox-crossing convergence residual (|λ| < 0.001 arcsec)
 *  4. Unified Helical Equation Φ(t) = T_n + λ☉(t)/360° closure & strict monotonicity
 *  5. Lunar Engine (MAD-02): true new moon k=324, 124 lunations (2026-2035),
 *     true elongation ψ(t) = λ☾(t) − λ☉(t) illumination self-consistency
 *  6. Sunrise / Sunset sanity check for Larbatache, Algeria (36.66081°N, 3.3027523°E)
 */

const fs = require("fs");
const path = require("path");

const clockPath = path.join(__dirname, "helical_clock.html");
const html = fs.readFileSync(clockPath, "utf8");
const lines = html.split(/\r?\n/);

let passed = 0;
let failed = 0;

function assertTest(name, condition, detail) {
  if (condition) {
    passed++;
    console.log(`[PASS] ${name} — ${detail}`);
  } else {
    failed++;
    console.error(`[FAIL] ${name} — ${detail}`);
  }
}

// 1. Structural & Syntax Checks
const b64Count = (html.match(/data:image\/jpeg;base64,/g) || []).length;
assertTest("Base64 seasonal images intact", b64Count === 4, `found ${b64Count}/4`);

const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const mainScript = scripts.reduce((a, b) => (b.length > a.length ? b : a), "");
let syntaxOk = false;
try {
  new Function(mainScript);
  syntaxOk = true;
} catch (e) {
  syntaxOk = false;
}
assertTest("Inline JavaScript syntax", syntaxOk, syntaxOk ? "SYNTAX OK" : "Parse error");

// Extract pure math functions (zero DOM dependencies)
const startDT = lines.findIndex(l => l.includes("function getDeltaTSec"));
const endSun = lines.findIndex(l => l.includes("function calcHourAngleForAlt"));
const mathBlock =
  "const state = { lang: 'en' };\n" +
  "const I18N = { en: { phases: ['New','Waxing Crescent','First Quarter','Waxing Gibbous','Full','Waning Gibbous','Last Quarter','Waning Crescent'] } };\n" +
  lines.slice(332, 340).join("\n") + "\n" +
  lines.slice(startDT, endSun).join("\n") + "\n" +
  "return { EPOCH_2026_UTC, TROPICAL_YEAR_DAYS, SYNODIC_MONTH_DAYS, NEW_MOON_REF_UTC, MS_PER_DAY, DEG2RAD, getSolarPosition, findTurnEquinox, getExactTurnState, getTrueNewMoonJD, getMoonEclipticLonDeg, getLunarInfo, getSunTimesForUtcDate };";

const core = new Function(mathBlock)();

// 2. Solar Equinox Benchmark (2025-2035) vs TimeAndDate / USNO UTC
const officialEquinoxes = [
  [2025, Date.UTC(2025, 2, 20, 9, 1, 0)],
  [2026, Date.UTC(2026, 2, 20, 14, 46, 0)],
  [2027, Date.UTC(2027, 2, 20, 20, 24, 0)],
  [2028, Date.UTC(2028, 2, 20, 2, 17, 0)],
  [2029, Date.UTC(2029, 2, 20, 8, 2, 0)],
  [2030, Date.UTC(2030, 2, 20, 13, 51, 0)],
  [2031, Date.UTC(2031, 2, 20, 19, 41, 0)],
  [2032, Date.UTC(2032, 2, 20, 1, 21, 0)],
  [2033, Date.UTC(2033, 2, 20, 7, 22, 0)],
  [2034, Date.UTC(2034, 2, 20, 13, 17, 0)],
  [2035, Date.UTC(2035, 2, 20, 19, 2, 0)],
];

let sqErr = 0, maxErrSec = 0, maxLambdaResArcsec = 0;
for (const [yr, refMs] of officialEquinoxes) {
  const eqMs = core.findTurnEquinox(yr);
  const errSec = Math.abs(eqMs - refMs) / 1000;
  sqErr += errSec * errSec;
  if (errSec > maxErrSec) maxErrSec = errSec;
  const lon = core.getSolarPosition(eqMs).longitude;
  const resArcsec = Math.abs((((lon + 180) % 360 + 360) % 360 - 180) * 3600);
  if (resArcsec > maxLambdaResArcsec) maxLambdaResArcsec = resArcsec;
}
const rmseSec = Math.sqrt(sqErr / officialEquinoxes.length);
assertTest("Equinox RMSE (2025-2035)", rmseSec < 60, `RMSE = ${rmseSec.toFixed(1)} s, Max = ${maxErrSec.toFixed(1)} s`);
assertTest("Equinox solver λ residual", maxLambdaResArcsec < 0.001, `max |λ| = ${maxLambdaResArcsec.toFixed(6)} arcsec`);

// 3. Unified Helical Closure & Monotonicity (Turn 0 -> Turn 1)
const t0 = core.findTurnEquinox(2026);
const t1 = core.findTurnEquinox(2027);
let maxGapDeg = 0, prevPhi = -1e9, nonMono = 0;
for (let d = 0; d <= 366; d += 0.25) {
  const ms = t0 + d * core.MS_PER_DAY;
  const st = core.getExactTurnState(ms);
  const { longitude } = core.getSolarPosition(ms);
  const spiralAngle = (st.exactTurns * 360) % 360;
  const gap = Math.abs((((spiralAngle - longitude + 180) % 360 + 360) % 360 - 180));
  if (gap > maxGapDeg) maxGapDeg = gap;
  if (st.exactTurns <= prevPhi) nonMono++;
  prevPhi = st.exactTurns;
}
assertTest("Helical tip-to-Earth angular gap", maxGapDeg < 1e-6, `max gap = ${maxGapDeg.toFixed(9)} deg`);
assertTest("Helical strict monotonicity (366d)", nonMono === 0, `violations = ${nonMono}`);

const bBefore = core.getExactTurnState(t1 - 1000);
const bAt = core.getExactTurnState(t1);
const bAfter = core.getExactTurnState(t1 + 1000);
assertTest(
  "Turn boundary continuity (±1s)",
  Math.abs(bBefore.exactTurns - 1) < 1e-6 && Math.abs(bAt.exactTurns - 1) < 1e-6 && Math.abs(bAfter.exactTurns - 1) < 1e-6 && bAt.turnIndex === bBefore.turnIndex + 1,
  `before T${bBefore.turnIndex}:${bBefore.exactTurns.toFixed(7)}, at T${bAt.turnIndex}:${bAt.exactTurns.toFixed(7)}`
);

// 4. Lunar Engine (MAD-02): Conjunction anchor & true elongation consistency
const nm324Ms = (core.getTrueNewMoonJD(324) - 2440587.5) * core.MS_PER_DAY;
const nmOffsetSec = Math.abs(nm324Ms - core.NEW_MOON_REF_UTC) / 1000;
assertTest("Lunar k=324 anchor sync", nmOffsetSec < 1.0, `offset = ${nmOffsetSec.toFixed(2)} s`);

let minLun = 1e9, maxLun = -1e9, maxIllumConsistencyErr = 0;
for (let k = 324; k < 448; k++) {
  const len = core.getTrueNewMoonJD(k + 1) - core.getTrueNewMoonJD(k);
  if (len < minLun) minLun = len;
  if (len > maxLun) maxLun = len;
}
assertTest("True lunation range (2026-2035)", minLun > 29.2 && maxLun < 29.9, `${minLun.toFixed(4)}d – ${maxLun.toFixed(4)}d`);

// Verify true elongation vs Meeus illumination formula at New Moon (k=324) and 144 samples
const nmInfo = core.getLunarInfo(nm324Ms);
const nmElongErr = Math.min(nmInfo.elongDeg, 360 - nmInfo.elongDeg);
assertTest("New Moon true elongation (k=324)", nmElongErr < 0.25, `ψ = ${nmElongErr.toFixed(3)} deg, illum = ${(nmInfo.illum * 100).toFixed(3)}%`);

for (let d = 0; d < 365; d += 2.5) {
  const info = core.getLunarInfo(t0 + d * core.MS_PER_DAY);
  const expectedIllum = (1 - Math.cos(info.elongDeg * core.DEG2RAD)) / 2;
  const err = Math.abs(info.illum - expectedIllum);
  if (err > maxIllumConsistencyErr) maxIllumConsistencyErr = err;
}
assertTest("Illumination-elongation consistency", maxIllumConsistencyErr < 1e-12, `max diff = ${maxIllumConsistencyErr.toExponential(2)}`);

// 5. Sunrise / Sunset sanity check for Larbatache, Algeria (36.66081°N, 3.3027523°E)
const sunEq = core.getSunTimesForUtcDate(Date.UTC(2026, 2, 20, 12, 0, 0), 36.66081, 3.3027523);
const dayLenH = (sunEq.sunsetMs - sunEq.sunriseMs) / 3600000;
assertTest("Larbatache equinox day length", !sunEq.polar && dayLenH > 12.0 && dayLenH < 12.3, `${dayLenH.toFixed(3)} h (includes refraction)`);

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed.`);
process.exit(failed === 0 ? 0 : 1);