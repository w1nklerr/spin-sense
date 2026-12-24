// Spin Sense physics model: one simulated roulette wheel. Parameters are illustrative, not measured on any real wheel.
// Angles are in revolutions. The ball runs counter-clockwise on the rim, the rotor turns clockwise.
// Rim phase: dw/dt = -(a + b w^2) (rolling friction + air drag), closed form below.
// The ball leaves the rim at w = wc, slides down the apron for D seconds, enters the pocket ring and
// bounces s pockets (random scatter) before it settles. These parameters are illustrative, not measured.
export const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = n => n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black';
export const NOM = { a: 0.06, b: 0.09, wc: 0.42, D: 0.85, travel: 0.75, settle: 1.15, mu: 3, sigma: 3.5, alpha: 0.004 };
export const T_OBS = 2.6, FS_OBS = 30, NOISE = 0.003;
const mod1 = x => x - Math.floor(x);

export function rim(a, b, w0) {
  const k = Math.sqrt(a * b), c = Math.sqrt(b / a), p0 = Math.atan(c * w0);
  return {
    w: t => Math.tan(p0 - k * t) / c,
    th: t => Math.log(Math.cos(p0 - k * t) / Math.cos(p0)) / b,
    tDrop: wc => (p0 - Math.atan(c * wc)) / k,
  };
}
export const rotorAt = (r, t) => { const tt = Math.min(t, r.w0 / r.alpha); return r.th0 - r.w0 * tt + 0.5 * r.alpha * tt * tt; };   // the rotor coasts to a stop
// pocket index (into ORDER) under a ball at world angle thBall when the rotor is at thRotor
export const pocketIndex = (thBall, thRotor) => Math.floor(mod1(-(thBall - thRotor)) * 37) % 37;
// world angle of the centre of pocket i when the rotor is at thRotor
export const pocketAngle = (i, thRotor) => thRotor - (i + 0.5) / 37;

// true outcome of a spin with hidden parameters h
export function outcome(s) {
  const R = rim(s.a, s.b, s.w0), tD = R.tDrop(s.wc), thD = s.th0 + R.th(tD);
  const tE = tD + s.D, thE = thD + s.wc * s.D * s.travel;
  const iE = pocketIndex(thE, rotorAt(s.rotor, tE));
  const iF = ((iE - s.scatter) % 37 + 37) % 37;
  return { tD, thD, tE, thE, iE, iF, tLand: tE + s.settle, pocket: ORDER[iF] };
}

// predictor: sees noisy ball and rotor angles at 30 Hz up to time T, knows only the nominal model
export function predict(obs, T) {
  const ts = [], bs = [], rs = [];
  for (let k = 0; k < obs.t.length && obs.t[k] <= T + 1e-9; k++) { ts.push(obs.t[k]); bs.push(obs.ball[k]); rs.push(obs.rot[k]); }
  if (ts.length < 8) return null;
  // rotor: least squares on th - 0.5*alpha*t^2 = th0 - w0*t
  const n = ts.length, ys = rs.map((r, i) => r - 0.5 * NOM.alpha * ts[i] ** 2);
  const mt = ts.reduce((s, x) => s + x, 0) / n, my = ys.reduce((s, x) => s + x, 0) / n;
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (ts[i] - mt) * (ys[i] - my); sxx += (ts[i] - mt) ** 2; }
  const slope = sxy / sxx, rotor = { th0: my - slope * mt, w0: -slope, alpha: NOM.alpha };
  // ball: fit w0 and a common drag scale q (a and b keep the nominal ratio)
  const fit = (w0, q) => { const R = rim(NOM.a * q, NOM.b * q, w0); let m = 0; for (let i = 0; i < n; i++) m += bs[i] - R.th(ts[i]); m /= n;
    let e = 0; for (let i = 0; i < n; i++) e += (bs[i] - R.th(ts[i]) - m) ** 2; return { e, th0: m }; };
  const golden = (f, lo, hi, it = 50) => { const g = 0.618034; let x1 = hi - g * (hi - lo), x2 = lo + g * (hi - lo), f1 = f(x1), f2 = f(x2);
    for (let k = 0; k < it; k++) { if (f1 < f2) { hi = x2; x2 = x1; f2 = f1; x1 = hi - g * (hi - lo); f1 = f(x1); } else { lo = x1; x1 = x2; f1 = f2; x2 = lo + g * (hi - lo); f2 = f(x2); } }
    return (lo + hi) / 2; };
  const bestW = q => golden(w => fit(w, q).e, 0.8, 2.4);
  const q = T > 1.2 ? golden(q => fit(bestW(q), q).e, 0.7, 1.3, 30) : 1;
  const w0 = bestW(q), th0 = fit(w0, q).th0;
  const est = { a: NOM.a * q, b: NOM.b * q, w0, th0, wc: NOM.wc, D: NOM.D, travel: NOM.travel, settle: NOM.settle, rotor, scatter: NOM.mu };
  return { ...outcome(est), q, w0, wNow: rim(est.a, est.b, w0).w(T) };
}

// seeded random numbers
export function rng(seed) { let s = seed >>> 0; const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = () => { let x = 0; while (!x) x = u(); return Math.sqrt(-2 * Math.log(x)) * Math.cos(2 * Math.PI * u()); }; return { u, n }; }

// difficulty: how hard the ball scatters on the frets and how fast the rotor turns
export const MODES = {
  easy: { label: 'Easy', sigma: 1.5, rotor: [0.12, 0.22] },
  normal: { label: 'Normal', sigma: 3.5, rotor: [0.3, 0.45] },
  hard: { label: 'Hard', sigma: 5.5, rotor: [0.38, 0.55] },
};
// one random spin: hidden truth plus what a camera would see during the first T_OBS seconds
export function spin(seed, mode = 'normal') {
  const m = MODES[mode] ?? MODES.normal, r = rng(seed), q = 1 + 0.04 * r.n(), ratio = 1 + 0.02 * r.n();
  const s = { w0: 1.3 + 0.3 * r.u(), th0: r.u(), a: NOM.a * q * ratio, b: NOM.b * q / ratio, wc: NOM.wc + 0.012 * r.n(), D: NOM.D + 0.04 * r.n(),
    travel: NOM.travel * (1 + 0.05 * r.n()), settle: NOM.settle + 0.08 * r.n(), scatter: Math.round(NOM.mu + m.sigma * r.n()),
    rotor: { th0: r.u(), w0: m.rotor[0] + (m.rotor[1] - m.rotor[0]) * r.u(), alpha: NOM.alpha } };
  const R = rim(s.a, s.b, s.w0), obs = { t: [], ball: [], rot: [] };
  for (let k = 0; k <= T_OBS * FS_OBS; k++) { const t = k / FS_OBS; obs.t.push(t); obs.ball.push(s.th0 + R.th(t) + NOISE * r.n()); obs.rot.push(rotorAt(s.rotor, t) + NOISE * r.n()); }
  const out = outcome(s);
  return { s, obs, out, hops: bounces(s, out, seed), seed, mode };
}
// the bounce path inside the pocket ring: a few hops that add up to the scatter
export function bounces(s, out, seed) {
  const r = rng(seed * 7 + 3), hops = [], tt = [0, 0.34, 0.6, 0.8, 0.95].map(f => out.tE + f * s.settle);
  let at = out.iE, left = s.scatter;
  for (let k = 0; k < 4; k++) { const d = k === 3 ? left : Math.round(left * (0.45 + 0.2 * r.u())) + (k === 1 ? -1 : 0);
    hops.push({ t0: tt[k], t1: tt[k + 1], from: at, to: at - d, h: 0.05 * (1 - k / 4) ** 1.4 }); at -= d; left -= d; }
  return hops;
}
// distance between two pockets on the wheel (0..18) and its sign along the ball's travel
export const pocketDist = (i, j) => { const d = ((i - j) % 37 + 37) % 37; return Math.min(d, 37 - d); };
export const pocketSigned = (guess, actual) => { const d = ((actual - guess) % 37 + 37) % 37; return d > 18 ? d - 37 : d; };
export const RANDOM_MISS = 342 / 37;   // mean miss of a uniformly random guess
