// Spin Sense: watch a simulated ball, call the pocket before it drops, compare with a physics model and with chance.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import './style.css';
import { ORDER, colorOf, rotorAt, pocketIndex, predict, spin, MODES, T_OBS, pocketDist, pocketSigned, RANDOM_MISS } from './sim.js';
import { TAU, POCKET_HEX, buildWheel, ballState, polar, wrapC, R_TRACK } from './wheel.js';

const params = new URLSearchParams(location.search);
const DEMO = params.has('demo');                         // deterministic frames for the README gif: window.__spinsense.renderAt(t)
const stage = document.getElementById('stage');
const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `scale(${k})`; return k; };
let scaleK = fit(); addEventListener('resize', () => { scaleK = fit(); renderer.setPixelRatio(Math.min(2, devicePixelRatio * scaleK)); renderer.setSize(960, 1080, false); });

// ------------------------------------------------------------------ 3D
const GW = 960, GH = 1080;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, preserveDrawingBuffer: DEMO });
renderer.setPixelRatio(DEMO ? 1 : Math.min(2, devicePixelRatio * scaleK)); renderer.setSize(GW, GH, false); renderer.setClearColor(0x000000, 1);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.42;
const camera = new THREE.PerspectiveCamera(30, GW / GH, 0.02, 40);
scene.add(new THREE.HemisphereLight(0xffffff, 0x18181b, 0.35));
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(1.6, 4.2, 2.2); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 3; key.shadow.bias = -0.0003; key.shadow.normalBias = 0.01;
Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 9 }); scene.add(key);
const rimL = new THREE.DirectionalLight(0xffffff, 0.9); rimL.position.set(-3, 2.2, -2.5); scene.add(rimL);
let wheel;
const AZ = -0.25;                                        // the camera looks from +z; the dial shows that side at the bottom
function placeCamera(m, pocketTh) {
  const tgt0 = new THREE.Vector3(0, 0, 0.06), tgt1 = polar(pocketTh, 0.76, 0.012);
  const az = AZ + wrapC(pocketTh + 0.5 - AZ) * m, el = (58 - 16 * m) * Math.PI / 180, dist = 4.15 - 2.85 * m, tgt = tgt0.lerp(tgt1, m);
  camera.position.set(tgt.x + dist * Math.cos(el) * Math.cos(TAU * az), tgt.y + dist * Math.sin(el), tgt.z - dist * Math.cos(el) * Math.sin(TAU * az)); camera.lookAt(tgt);
}

// ------------------------------------------------------------------ panel
const panel = document.getElementById('panel');
const CX = 480, CY = 420, R_OUT = 262, R_IN = 192, R_NUM = 227, R_BALL = 300;
const ptS = (ang, r) => [CX + r * Math.cos(TAU * ang), CY - r * Math.sin(TAU * ang)];
const wedge = (a0, a1, r0, r1) => { const [x0, y0] = ptS(a0, r1), [x1, y1] = ptS(a1, r1), [x2, y2] = ptS(a1, r0), [x3, y3] = ptS(a0, r0);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r1} ${r1} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${r0} ${r0} 0 0 1 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`; };
const wedgeOf = (i, pad = 0) => wedge(-(i + 1) / 37 - 0.002, -i / 37 + 0.002, R_IN - 6 - pad, R_OUT + 8 + pad);
panel.innerHTML = `
<div class="hd"><svg width="42" height="42" viewBox="0 0 46 46"><circle cx="23" cy="23" r="19" fill="none" stroke="#FF3EA5" stroke-width="4"/><circle cx="23" cy="23" r="7" fill="#FF3EA5"/></svg><b>Spin Sense</b></div>
<div class="modes">${Object.entries(MODES).map(([k, m], i) => `<button data-mode="${k}" title="key ${i + 1}">${m.label}</button>`).join('')}<button id="hintBtn" title="key H">Hints</button></div>
<svg class="dial" width="959" height="740" viewBox="0 0 959 740">
 <circle cx="${CX}" cy="${CY}" r="${R_BALL}" fill="none" stroke="#2A2A30" stroke-width="2"/>
 <circle cx="${CX}" cy="${CY}" r="${R_IN - 14}" fill="#000" stroke="#1E1E22" stroke-width="2"/>
 <g id="rot"><image id="ring" x="${CX - R_OUT - 4}" y="${CY - R_OUT - 4}" width="${(R_OUT + 4) * 2}" height="${(R_OUT + 4) * 2}"/>
  <path id="wModel" fill="none" stroke="#F2F2EE" stroke-width="3" stroke-dasharray="7 6" opacity="0"/>
  <path id="wHover" fill="rgba(255,62,165,.18)" stroke="#FF3EA5" stroke-width="2" opacity="0"/>
  <path id="wGuess" fill="none" stroke="#FF3EA5" stroke-width="5" stroke-linejoin="round" opacity="0"/>
  <path id="wHit" fill="none" stroke="#3DDC97" stroke-width="5" stroke-linejoin="round" opacity="0"/></g>
 <g id="hintG" opacity="0"><line id="dropTick" stroke="#FF3EA5" stroke-width="4" stroke-linecap="round"/><text id="dropTx" text-anchor="middle" dominant-baseline="central" style="font:700 18px 'JetBrains Mono';fill:#FF8CC6">drop</text></g>
 <g id="trail"></g>
 <circle id="bdot" r="11" fill="#F2F2EE" stroke="#000" stroke-width="3"/>
 <circle class="hit" id="hit" cx="${CX}" cy="${CY}" r="${R_OUT + 24}" fill="transparent"/>
</svg>
<div class="card"><div class="num" id="num">?</div><div class="ttl" id="ttl">Press Space to spin</div><div class="sub" id="sub">then click the pocket where you think it lands</div></div>
<div class="tiles">
 <div class="tile"><s>Rounds</s><b id="kR">0</b></div>
 <div class="tile me"><s>Your avg miss</s><b id="kY">-</b></div>
 <div class="tile"><s>Model avg miss</s><b id="kM">-</b></div>
 <div class="tile"><s>Chance</s><b>${RANDOM_MISS.toFixed(1)}</b></div>
 <div class="tile"><s>Score</s><b id="kS">0</b></div>
</div>
<div class="keys"><kbd>Space</kbd>spin <kbd>Click</kbd>call <kbd>H</kbd>hints <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>level <kbd>M</kbd>sound</div>
<div class="note">simulation for intuition training, not a betting tool</div>`;
const $ = id => document.getElementById(id);
const rotG = $('rot'), ringImg = $('ring'), bdot = $('bdot'), hitEl = $('hit'), hintG = $('hintG'), dropTick = $('dropTick'), dropTx = $('dropTx');
const W = { model: $('wModel'), hover: $('wHover'), guess: $('wGuess'), hit: $('wHit') };
const num = $('num'), ttl = $('ttl'), sub = $('sub');
const TR_N = 7; $('trail').innerHTML = Array.from({ length: TR_N }, () => `<path fill="none" stroke="#FF3EA5" stroke-width="5" stroke-linecap="round"/>`).join('');
const trs = [...$('trail').children];
function dialImage() {
  const k = 2, size = (R_OUT + 4) * 2, c = document.createElement('canvas'); c.width = c.height = size * k; const g = c.getContext('2d');
  g.scale(k, k); g.translate(size / 2, size / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 21px "Space Grotesk"';
  for (let i = 0; i < 37; i++) { const n = ORDER[i], col = colorOf(n), a0 = TAU * (i / 37), a1 = TAU * ((i + 1) / 37), am = TAU * ((i + 0.5) / 37);
    g.beginPath(); g.arc(0, 0, R_OUT, a0, a1); g.arc(0, 0, R_IN, a1, a0, true); g.closePath(); g.fillStyle = POCKET_HEX[col]; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#000'; g.stroke();
    g.save(); g.rotate(am); g.translate(R_NUM, 0); g.rotate(Math.PI / 2); g.fillStyle = '#F2F2EE'; g.fillText(String(n), 0, 1); g.restore(); }
  return c.toDataURL('image/png');
}

// ------------------------------------------------------------------ sound (WebAudio, synthesized; starts on the first key or click)
const sound = { on: !DEMO, ctx: null };
function audio() {
  if (!sound.on) return null;
  if (!sound.ctx) { const ctx = new AudioContext(), n = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = n; src.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.6;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; const g = ctx.createGain(), g2 = ctx.createGain(); g.gain.value = 0; g2.gain.value = 0;
    src.connect(bp).connect(g).connect(ctx.destination); src.connect(lp).connect(g2).connect(ctx.destination); src.start();
    sound.ctx = ctx; sound.roll = g; sound.rumble = g2; }
  if (sound.ctx.state === 'suspended') sound.ctx.resume();
  return sound.ctx;
}
function blip(freq, dur = 0.08, gain = 0.15, type = 'sine') { const ctx = audio(); if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(gain, ctx.currentTime + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur); o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur + 0.02); }
const clack = (g = 0.12) => { blip(1150 + Math.random() * 300, 0.05, g, 'triangle'); blip(3400, 0.02, g * 0.5); };

// ------------------------------------------------------------------ game state
let mode = localStorage.getItem('spin-sense-mode') || 'normal', hints = localStorage.getItem('spin-sense-hints') === '1';
let round = null, t0 = 0, idleRotor = { th0: 0, w0: 0.08, alpha: 0.0005 }, offset = 0, push = 0, pushFrom = 0, pushT = 0, lastHint = { t: -1, p: null };
const session = { rounds: [], score: 0 };
let hover = -1;
const now = () => performance.now() / 1000;
function setMode(m) { mode = m; localStorage.setItem('spin-sense-mode', m); document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m)); }
function setHints(h) { hints = h; localStorage.setItem('spin-sense-hints', h ? '1' : '0'); $('hintBtn').classList.toggle('on', h); }
setMode(mode); setHints(hints);
const rotorDisplay = t => round ? rotorAt(round.s.rotor, t) + offset : rotorAt(idleRotor, now());
function newRound(seed) {
  if (round && round.phase === 'spinning') return;
  const r = spin(seed ?? Math.floor(Math.random() * 2 ** 31), mode);
  // turn the whole simulation so the rotor continues from where it stands (a rotation changes nothing in the physics)
  offset = (round ? rotorDisplay(round.tNow ?? 0) : rotorAt(idleRotor, now())) - r.s.rotor.th0;
  round = { ...r, phase: 'spinning', guess: null, tLock: null, model: predict(r.obs, T_OBS), hintsUsed: hints, tNow: 0, played: 0 };
  t0 = DEMO ? 0 : now(); pushFrom = push; pushT = 0; lastHint = { t: -1, p: null }; blip(520, 0.12, 0.12); blip(780, 0.1, 0.08);
}
function call(i) {
  if (!round || round.phase !== 'spinning' || round.guess !== null || round.tNow >= round.out.tD) return;
  round.guess = i; round.tLock = round.tNow; blip(880, 0.09, 0.14); blip(1320, 0.07, 0.06);
}
function finish() {
  const r = round, actual = r.out.iF, model = r.model.iF; r.phase = 'done';
  const miss = r.guess === null ? null : pocketDist(r.guess, actual), lead = r.guess === null ? 0 : r.out.tD - r.tLock;
  const bonus = 1 + 0.5 * Math.max(0, lead) / r.out.tD, score = miss === null ? 0 : Math.round(Math.max(0, RANDOM_MISS - miss) / RANDOM_MISS * 100 * bonus) + (miss === 0 ? 100 : 0);
  const rec = { ts: new Date().toISOString(), mode: r.mode, seed: r.seed, hints: r.hintsUsed || hints, guess: r.guess === null ? null : ORDER[r.guess], guess_index: r.guess,
    t_lock: r.tLock === null ? null : +r.tLock.toFixed(2), t_drop: +r.out.tD.toFixed(2), lead: +lead.toFixed(2), actual: ORDER[actual], actual_index: actual,
    model: ORDER[model], model_index: model, model_t: T_OBS, miss, model_miss: pocketDist(model, actual), signed: r.guess === null ? null : pocketSigned(r.guess, actual), score };
  r.rec = rec; session.rounds.push(rec); session.score += score;
  if (!DEMO) fetch('/api/round', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(rec) }).catch(() => {});
  blip(miss === 0 ? 1046 : 660, 0.25, 0.14); if (miss === 0) { blip(1318, 0.3, 0.1); blip(1568, 0.4, 0.08); }
  const played = session.rounds.filter(x => x.miss !== null), avg = a => a.length ? (a.reduce((s, x) => s + x, 0) / a.length).toFixed(1) : '-';
  $('kR').textContent = session.rounds.length; $('kY').textContent = avg(played.map(x => x.miss)); $('kM').textContent = avg(session.rounds.map(x => x.model_miss)); $('kS').textContent = session.score;
}

// ------------------------------------------------------------------ input
addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); audio(); newRound(); }
  else if (e.key === 'h' || e.key === 'H') setHints(!hints);
  else if (e.key === 'm' || e.key === 'M') { sound.on = !sound.on; if (sound.roll) { sound.roll.gain.value = 0; sound.rumble.gain.value = 0; } }
  else if (['1', '2', '3'].includes(e.key) && (!round || round.phase !== 'spinning')) setMode(Object.keys(MODES)[+e.key - 1]);
});
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if (!round || round.phase !== 'spinning') setMode(b.dataset.mode); });
$('hintBtn').onclick = () => setHints(!hints);
const dialAt = e => { const r = hitEl.ownerSVGElement.getBoundingClientRect(), k = r.width / 959, x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
  const rr = Math.hypot(x - CX, y - CY); if (rr < R_IN - 30 || rr > R_OUT + 30) return -1;
  const ang = Math.atan2(-(y - CY), x - CX) / TAU; return pocketIndex(ang, rotorDisplay(round?.tNow ?? 0)); };
hitEl.addEventListener('mousemove', e => { hover = dialAt(e); });
hitEl.addEventListener('mouseleave', () => { hover = -1; });
hitEl.addEventListener('click', e => { audio(); const i = dialAt(e); if (i >= 0) call(i); });

// ------------------------------------------------------------------ frame
let prevPhase = null, prevHop = -1;
function frame(tAbs) {
  const t = round ? (DEMO ? tAbs : now() - t0) : 0; if (round) round.tNow = t;
  if (round && round.phase === 'spinning' && t >= round.out.tLand + 0.25) finish();
  const thR = rotorDisplay(t); wheel.rotor.rotation.y = TAU * thR;
  const b = round ? ballState(round, t) : { th: thR - 0.5 / 37, r: 0.69, y: 0.022, phase: 'in' };
  const bth = round ? b.th + offset : b.th; wheel.ball.position.copy(polar(bth, b.r, b.y));
  // camera: push in to the pocket after the ball settles, back out when a new spin starts
  const settled = round && t >= round.out.tLand - 0.3;
  const clock = DEMO ? tAbs : now(), dt = Math.min(0.1, Math.max(0, clock - (frame.last ?? clock))); frame.last = clock;
  const goal = settled ? 1 : 0; push += (goal - push) * (1 - Math.exp(-(settled ? 2.1 : 7) * dt)); if (Math.abs(goal - push) < 1e-3) push = goal;
  const pocketTh = round ? thR - (round.out.iF + 0.5) / 37 : thR - 0.5 / 37;
  const m = push * push * (3 - 2 * push); placeCamera(m, pocketTh); renderer.render(scene, camera);
  // dial
  rotG.setAttribute('transform', `rotate(${(-(thR - AZ - 0.25) * 360).toFixed(3)} ${CX} ${CY})`);
  const off = -AZ - 0.25;
  const rD = b.phase === 'rim' ? R_BALL : b.phase === 'drop' ? R_BALL - (R_BALL - 250) * (R_TRACK - b.r) / (R_TRACK - 0.83) : 250 + (b.r - 0.83) / (0.69 - 0.83) * (206 - 250);
  const [bx, by] = ptS(bth + off, rD); bdot.setAttribute('cx', bx.toFixed(2)); bdot.setAttribute('cy', by.toFixed(2));
  const len = b.phase === 'rim' ? Math.min(0.3, b.w * 0.2) : b.phase === 'drop' ? 0.08 * (1 - (t - round.out.tD) / round.s.D) : 0;
  trs.forEach((p, k) => { if (len < 0.004) return p.setAttribute('d', ''); const a0 = bth + off - len * (k + 1) / TR_N, a1 = bth + off - len * k / TR_N, [x0, y0] = ptS(a0, rD), [x1, y1] = ptS(a1, rD);
    p.setAttribute('d', `M${x0.toFixed(2)} ${y0.toFixed(2)}A${rD.toFixed(1)} ${rD.toFixed(1)} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)}`); p.setAttribute('opacity', (0.85 * (1 - k / TR_N)).toFixed(3)); });
  const spinning = round && round.phase === 'spinning', open = spinning && round.guess === null && t < round.out.tD, done = round && round.phase === 'done';
  const show = (w, i, on) => { w.setAttribute('opacity', on ? 1 : 0); if (on) w.setAttribute('d', wedgeOf(i, w === W.hit ? 6 : 0)); };
  show(W.hover, hover, open && hover >= 0); show(W.guess, round?.guess, round && round.guess !== null); show(W.hit, round?.out.iF, done); show(W.model, round?.model.iF, done);
  ringImg.setAttribute('opacity', done ? 0.45 : 1);
  // hints: ball speed and the model's live estimate of where the ball leaves the rim
  let hintTxt = '';
  if (spinning && hints && t < round.out.tD && t > 0.6) {
    if (t - lastHint.t > 0.25) lastHint = { t, p: predict(round.obs, Math.min(t, T_OBS)) };
    const p = lastHint.p; if (p) { const a = p.thD + offset + off, [x0, y0] = ptS(a, R_BALL - 16), [x1, y1] = ptS(a, R_BALL + 16), [xt, yt] = ptS(a, R_BALL + 40);
      dropTick.setAttribute('x1', x0); dropTick.setAttribute('y1', y0); dropTick.setAttribute('x2', x1); dropTick.setAttribute('y2', y1); dropTx.setAttribute('x', xt); dropTx.setAttribute('y', yt);
      hintTxt = `${b.w.toFixed(2)} turns/s, drops in ~${Math.max(0, p.tD - t).toFixed(1)} s`; }
    hintG.setAttribute('opacity', 1);
  } else hintG.setAttribute('opacity', 0);
  // card
  const label = i => `${ORDER[i]} ${colorOf(ORDER[i])}`, paint = i => { const c = i == null ? null : colorOf(ORDER[i]); num.style.background = c ? POCKET_HEX[c] : '#1A1A1E'; num.style.boxShadow = c === 'black' ? 'inset 0 0 0 2px #3A3A40' : 'none'; };
  ttl.style.color = ''; sub.style.color = '';
  if (!round) { num.textContent = '?'; paint(null); ttl.textContent = 'Press Space to spin'; sub.textContent = 'then click the pocket where you think it lands'; }
  else if (open) { num.textContent = hover >= 0 ? ORDER[hover] : '?'; paint(hover >= 0 ? hover : null); ttl.textContent = 'Your call?';
    sub.textContent = hints ? hintTxt : 'calls close when the ball leaves the rim'; }
  else if (spinning) { if (round.guess !== null) { num.textContent = ORDER[round.guess]; paint(round.guess); ttl.textContent = `Locked: ${label(round.guess)}`;
      sub.textContent = `${(round.out.tD - round.tLock).toFixed(1)} s before the drop`; }
    else { num.textContent = '-'; paint(null); ttl.textContent = 'Calls closed'; sub.textContent = 'no call this round'; } }
  else { const r = round.rec; num.textContent = r.actual; paint(round.out.iF); ttl.textContent = `Landed on ${label(round.out.iF)}`;
    if (r.miss === 0) { ttl.style.color = 'var(--ok)'; }
    sub.textContent = r.miss === null ? `model: ${r.model_miss} off, Space for the next spin` : r.miss === 0 ? `exact hit, +${r.score}, model: ${r.model_miss} off` : `you: ${r.miss} off, model: ${r.model_miss} off, +${r.score}`;
    sub.style.color = r.miss === 0 ? 'var(--ok)' : ''; }
  // sound follows the ball
  if (sound.ctx && sound.on && !DEMO) { const v = round && b.phase === 'rim' ? b.w / 1.45 : round && b.phase === 'drop' ? 0.6 : 0;
    sound.roll.gain.setTargetAtTime(0.05 * v ** 1.8, sound.ctx.currentTime, 0.05); sound.rumble.gain.setTargetAtTime(0.1 * v, sound.ctx.currentTime, 0.05);
    if (round) { const hop = round.hops.findIndex(h => t >= h.t0 && t < h.t1); if (hop !== prevHop && hop >= 0) clack(0.14 * (1 - hop / 5)); prevHop = hop;
      if (b.phase !== prevPhase && b.phase === 'in' && prevPhase === 'hop') clack(0.05); prevPhase = b.phase; } }
}

document.fonts.load('700 64px "Space Grotesk"').then(() => document.fonts.ready).then(() => {
  ringImg.setAttribute('href', dialImage()); wheel = buildWheel(scene);
  if (DEMO) { window.__spinsense = { start(seed, m) { if (m) setMode(m); newRound(seed); }, call: i => call(i), renderAt: t => frame(t), get round() { return round; }, ready: true }; frame(0); }
  else renderer.setAnimationLoop(() => frame());
});
