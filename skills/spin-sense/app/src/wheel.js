// The 3D wheel: lacquered wood bowl and rotor, chrome frets and deflectors, brass turret, European single-zero layout.
import * as THREE from 'three';
import { ORDER, colorOf, rim, rotorAt } from './sim.js';
export const TAU = Math.PI * 2;
export const POCKET_HEX = { red: '#C8102E', black: '#151518', green: '#0E7A3D' };
// ------------------------------------------------------------------ canvas textures
function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const RT = 0.885;            // the rotor texture covers this radius
function rotorTexture() {
  return canvasTex(3072, 3072, (g, S) => {
    const s = S / (2 * RT), c = S / 2; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.translate(c, c);
    // cone: 16 book-matched wedges of lacquered wood with radial grain
    for (let k = 0; k < 16; k++) {
      const a0 = k / 16 * TAU, a1 = (k + 1) / 16 * TAU; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 0.61 * s, a0, a1); g.closePath();
      g.fillStyle = k % 2 ? '#6E3517' : '#8A4722'; g.fill(); g.save(); g.clip();
      for (let j = 0; j < 140; j++) { const a = a0 + rnd() * (a1 - a0), r0 = (0.05 + rnd() * 0.2) * s, r1 = (0.3 + rnd() * 0.31) * s;
        g.strokeStyle = rnd() < 0.5 ? `rgba(40,16,4,${0.08 + rnd() * 0.18})` : `rgba(255,190,140,${0.04 + rnd() * 0.08})`; g.lineWidth = 1 + rnd() * 3;
        g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a + (rnd() - 0.5) * 0.02) * r1, Math.sin(a + (rnd() - 0.5) * 0.02) * r1); g.stroke(); }
      g.restore();
    }
    g.lineWidth = 0.008 * s; g.strokeStyle = '#2A1206'; g.beginPath(); g.arc(0, 0, 0.555 * s, 0, TAU); g.stroke();
    // pockets (floors) and the number ring; pocket i spans canvas angle [i/37, (i+1)/37] * TAU
    for (let i = 0; i < 37; i++) {
      const n = ORDER[i], col = colorOf(n), a0 = i / 37 * TAU, a1 = (i + 1) / 37 * TAU;
      g.beginPath(); g.arc(0, 0, 0.787 * s, a0, a1); g.arc(0, 0, 0.598 * s, a1, a0, true); g.closePath();
      g.fillStyle = { red: '#9E1022', black: '#101012', green: '#0A6630' }[col]; g.fill();
      g.beginPath(); g.arc(0, 0, 0.884 * s, a0, a1); g.arc(0, 0, 0.787 * s, a1, a0, true); g.closePath(); g.fillStyle = POCKET_HEX[col]; g.fill();
      const am = (i + 0.5) / 37 * TAU; g.save(); g.rotate(am); g.translate(0.835 * s, 0); g.rotate(Math.PI / 2);
      g.fillStyle = '#F4F2EC'; g.font = `700 ${Math.round(0.058 * s)}px "Space Grotesk"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 0, 0.004 * s); g.restore();
    }
    g.strokeStyle = '#D9B35F'; g.lineWidth = 0.0035 * s;
    for (let i = 0; i < 37; i++) { const a = i / 37 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 0.787 * s, Math.sin(a) * 0.787 * s); g.lineTo(Math.cos(a) * 0.884 * s, Math.sin(a) * 0.884 * s); g.stroke(); }
    for (const r of [0.789, 0.882]) { g.beginPath(); g.arc(0, 0, r * s, 0, TAU); g.stroke(); }
  });
}
function woodTexture() {
  const t = canvasTex(2048, 512, (g, w, h) => {
    g.fillStyle = '#6A3216'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) { const v = Math.sin(y * 0.11) * 0.5 + Math.sin(y * 0.031 + 1.3) * 0.5; g.fillStyle = v > 0 ? `rgba(150,78,36,${v * 0.35})` : `rgba(38,14,4,${-v * 0.4})`; g.fillRect(0, y, w, 1); }
    for (let k = 0; k < 900; k++) { const y = rnd() * h, x = rnd() * w, l = 80 + rnd() * 500; g.strokeStyle = rnd() < 0.6 ? `rgba(40,15,4,${0.1 + rnd() * 0.2})` : `rgba(210,130,80,${0.05 + rnd() * 0.08})`;
      g.lineWidth = 0.6 + rnd() * 1.6; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l / 3, y + (rnd() - 0.5) * 6, x + 2 * l / 3, y + (rnd() - 0.5) * 6, x + l, y + (rnd() - 0.5) * 4); g.stroke(); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1); return t;
}
function tableTexture() {
  const t = canvasTex(1024, 1024, (g, w) => { g.fillStyle = '#050506'; g.fillRect(0, 0, w, w);
    for (let i = 0; i <= w; i += 32) { const major = i % 160 === 0; g.fillStyle = major ? 'rgba(255,62,165,0.30)' : 'rgba(255,62,165,0.12)'; g.fillRect(i, 0, major ? 3 : 2, w); g.fillRect(0, i, w, major ? 3 : 2); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t;
}

// ------------------------------------------------------------------ geometry helpers
function lathe(pts, seg = 192) { let g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.computeVertexNormals();
  // keep the normals of the upper surface pointing up
  const n = g.attributes.normal; let up = 0; for (let i = 0; i < n.count; i++) up += n.getY(i); if (up < 0) { g = new THREE.LatheGeometry(pts.slice().reverse().map(([r, y]) => new THREE.Vector2(r, y)), seg); g.computeVertexNormals(); }
  return g; }
function planarUV(g) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * RT), 0.5 - p.getZ(i) / (2 * RT)); uv.needsUpdate = true; return g; }
export const polar = (th, r, y) => new THREE.Vector3(r * Math.cos(TAU * th), y, -r * Math.sin(TAU * th));

let M;
export function buildWheel(scene) {
  let rotor, ball;
  const rotorTex = rotorTexture(), wood = woodTexture();
  M = {
    wood: new THREE.MeshPhysicalMaterial({ map: wood, color: 0xC8B0A0, roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
    rotorTop: new THREE.MeshPhysicalMaterial({ map: rotorTex, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.28 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xDADADA, metalness: 1, roughness: 0.16 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xC9A55A, metalness: 1, roughness: 0.22 }),
    ball: new THREE.MeshPhysicalMaterial({ color: 0xF5F4F0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }),
    table: new THREE.MeshStandardMaterial({ map: tableTexture(), roughness: 0.92, metalness: 0 }),
    pocket: new THREE.MeshStandardMaterial({ map: rotorTex, roughness: 0.78, metalness: 0 }),
    wall: new THREE.MeshStandardMaterial({ color: 0xBDBDBD, metalness: 1, roughness: 0.3, side: THREE.DoubleSide }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1A0C05, roughness: 0.6 }),
  };
  const table = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), M.table); table.rotation.x = -Math.PI / 2; table.position.y = -0.1; table.receiveShadow = true; scene.add(table);
  // stator bowl: apron, ball track, rim and outer wall
  const bowl = new THREE.Mesh(lathe([[0.879, -0.06], [0.881, 0.004], [0.9, 0.012], [1.02, 0.085], [1.04, 0.095], [1.058, 0.106], [1.066, 0.118], [1.072, 0.15], [1.08, 0.185],
    [1.1, 0.198], [1.2, 0.205], [1.26, 0.2], [1.29, 0.18], [1.3, 0.13], [1.3, -0.1]], 256), M.wood);
  bowl.receiveShadow = true; bowl.castShadow = true; scene.add(bowl);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.205, 0.006, 8, 256), M.brass); lip.rotation.x = Math.PI / 2; lip.position.y = 0.206; scene.add(lip);
  // eight deflectors on the apron
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8, d = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), M.chrome);
    const along = k % 2 === 0; d.scale.set(along ? 0.012 : 0.034, 0.011, along ? 0.034 : 0.012);
    const p = polar(a, 0.958, 0.012 + (0.958 - 0.9) / 0.12 * 0.073 + 0.006); d.position.copy(p); d.rotation.y = TAU * a; d.rotateZ(-0.55); d.castShadow = true; scene.add(d); }
  // rotor
  rotor = new THREE.Group(); scene.add(rotor);
  const cone = new THREE.Mesh(planarUV(lathe([[0.0, 0.135], [0.08, 0.13], [0.3, 0.09], [0.58, 0.04], [0.6, 0.036], [0.6, 0.006]])), M.rotorTop); cone.receiveShadow = true; rotor.add(cone);
  const floor = new THREE.Mesh(planarUV(lathe([[0.6, 0.006], [0.69, 0.0], [0.787, 0.006]])), M.pocket); floor.receiveShadow = true; rotor.add(floor);
  const wall = new THREE.Mesh(lathe([[0.787, 0.006], [0.787, 0.036]]), M.wall); rotor.add(wall);
  const ring = new THREE.Mesh(planarUV(lathe([[0.787, 0.035], [0.83, 0.022], [0.877, 0.004], [0.877, -0.06]])), M.rotorTop); ring.receiveShadow = true; rotor.add(ring);
  for (const r of [0.6, 0.787]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0045, 8, 256), M.chrome); t.rotation.x = Math.PI / 2; t.position.y = r < 0.7 ? 0.037 : 0.036; rotor.add(t); }
  const fretGeo = new THREE.BoxGeometry(0.187, 0.036, 0.0075);
  for (let k = 0; k < 37; k++) { const a = -k / 37, f = new THREE.Mesh(fretGeo, M.chrome); f.position.copy(polar(a, 0.6935, 0.02)); f.rotation.y = TAU * a; f.castShadow = true; rotor.add(f); }
  // turret
  const tur = new THREE.Group(); tur.position.y = 0.13; rotor.add(tur);
  const add = (geo, mat, pos, rot) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (rot) m.rotation.set(...rot); m.castShadow = true; tur.add(m); return m; };
  add(new THREE.CylinderGeometry(0.085, 0.1, 0.03, 64), M.brass, [0, 0.012, 0]);
  add(new THREE.CylinderGeometry(0.022, 0.03, 0.17, 48), M.brass, [0, 0.1, 0]);
  add(new THREE.SphereGeometry(0.032, 32, 20), M.brass, [0, 0.2, 0]);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, arm = add(new THREE.CylinderGeometry(0.008, 0.011, 0.2, 24), M.brass, [Math.cos(a) * 0.1, 0.13, -Math.sin(a) * 0.1], [0, a, Math.PI / 2]);
    add(new THREE.SphereGeometry(0.02, 24, 16), M.brass, [Math.cos(a) * 0.205, 0.13, -Math.sin(a) * 0.205]); }
  ball = new THREE.Mesh(new THREE.SphereGeometry(0.022, 48, 32), M.ball); ball.castShadow = true; scene.add(ball);
  return { rotor, ball };
}

// ------------------------------------------------------------------ ball path from the physics model
export const R_TRACK = 1.044, TRACK_Y = 0.123, BR = 0.022;
const smooth = u => u * u * (3 - 2 * u);
const surfY = r => r >= 1.02 ? 0.1 : r >= 0.9 ? 0.012 + (r - 0.9) / 0.12 * 0.073 : r >= 0.877 ? 0.004 + (r - 0.877) / 0.023 * 0.008 : r >= 0.787 ? 0.004 + (0.877 - r) / 0.09 * 0.031 : 0;
export const wrapC = x => x - Math.round(x);
export function ballState(round, t) {
  const SP = round.s, OUT = round.out, HOPS = round.hops, RIM = round.rim ?? (round.rim = rim(SP.a, SP.b, SP.w0));
  const thR = rotorAt(SP.rotor, t);
  if (t < OUT.tD) return { th: SP.th0 + RIM.th(t), r: R_TRACK, y: TRACK_Y, phase: 'rim', w: RIM.w(t) };
  if (t < OUT.tE) { const u = (t - OUT.tD) / SP.D, tr = SP.travel, f = u / tr + (1 - 1 / tr) * u * u;
    const r = R_TRACK - (R_TRACK - 0.83) * smooth(u), hop = u > 0.5 && u < 0.64 ? 0.03 * Math.sin(Math.PI * (u - 0.5) / 0.14) : 0;
    return { th: OUT.thD + SP.wc * SP.D * tr * f, r, y: surfY(r) + BR + hop, phase: 'drop', w: SP.wc * (1 / tr + 2 * (1 - 1 / tr) * u) * tr }; }
  const local = i => -(i + 0.5) / 37;
  for (let k = 0; k < HOPS.length; k++) { const h = HOPS[k]; if (t >= h.t0 && t < h.t1) {
    const u = (t - h.t0) / (h.t1 - h.t0), e = smooth(u);
    let a0 = local(h.from); if (k === 0) a0 += wrapC((OUT.thE - rotorAt(SP.rotor, OUT.tE)) - local(h.from));
    const a = a0 + (local(h.to) - local(h.from) + (k === 0 ? local(h.from) - a0 : 0)) * e;
    const r = k === 0 ? 0.83 + (0.69 - 0.83) * e : 0.69 + 0.03 * Math.sin(Math.PI * u);
    const y = (k === 0 ? (surfY(0.83) * (1 - e)) : 0) + BR + h.h * 4 * u * (1 - u);
    return { th: thR + a, r, y, phase: 'hop' }; } }
  return { th: thR + local(OUT.iF), r: 0.69, y: BR, phase: 'in' };
}

