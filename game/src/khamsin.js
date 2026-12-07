// KHAMSIN — the desert giant, its geology, and the dust wall.
// One job: the giant render + geological features + the ANVIL EYE
// storm + the dust wall's position per shot. Warm amber, geologically
// legible: bright sand continents, dark basalt seas, white salt flats,
// one named storm eye, city-light nodes along the canyons. 4+ distinct
// values on the disc so it reads as a PLACE at thumbnail, not a beige ball.
import { KHAMSIN, SERE, wallControl } from './worlds.js';

// Deterministic speckles: the same geology every run.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sandBlobs = (() => {
  const rnd = mulberry32(4107);
  const out = [];
  for (let i = 0; i < 18; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.82;
    out.push({ x: KHAMSIN.x + Math.cos(a) * r * KHAMSIN.r, y: KHAMSIN.y + Math.sin(a) * r * KHAMSIN.r, rx: 26 + rnd() * 34, ry: 8 + rnd() * 12, rot: rnd() * Math.PI });
  }
  return out;
})();
const basaltSeas = (() => {
  const rnd = mulberry32(991);
  const out = [];
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.75;
    out.push({ x: KHAMSIN.x + Math.cos(a) * r * KHAMSIN.r, y: KHAMSIN.y + Math.sin(a) * r * KHAMSIN.r, rx: 26 + rnd() * 40, ry: 14 + rnd() * 22, rot: rnd() * Math.PI });
  }
  return out;
})();
const saltFlats = (() => {
  const rnd = mulberry32(551);
  const out = [];
  for (let i = 0; i < 5; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.7;
    out.push({ x: KHAMSIN.x + Math.cos(a) * r * KHAMSIN.r, y: KHAMSIN.y + Math.sin(a) * r * KHAMSIN.r, rx: 10 + rnd() * 12, ry: 6 + rnd() * 8, rot: rnd() * Math.PI });
  }
  return out;
})();
const cityLights = (() => {
  const rnd = mulberry32(2026);
  const out = [];
  for (let i = 0; i < 18; i++) {
    const a = rnd() * Math.PI * 2, r = 0.55 + rnd() * 0.4;
    out.push({ x: KHAMSIN.x + Math.cos(a) * r * KHAMSIN.r, y: KHAMSIN.y + Math.sin(a) * r * KHAMSIN.r });
  }
  return out;
})();

function clipDisc(ctx) {
  ctx.save();
  ctx.beginPath(); ctx.arc(KHAMSIN.x, KHAMSIN.y, KHAMSIN.r, 0, Math.PI * 2); ctx.clip();
}

export function drawKhamsin(ctx) {
  const { x, y, r } = KHAMSIN;
  // the disc: warm amber, lit upper-left, deep shadow lower-right.
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#f6c86a');
  g.addColorStop(0.45, '#e8a94f');
  g.addColorStop(0.8, '#b06a28');
  g.addColorStop(1, '#7a3f16');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  clipDisc(ctx);
  // basalt seas: dark, low value.
  ctx.fillStyle = '#4a2418';
  for (const b of basaltSeas) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
    ctx.beginPath(); ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // sand continents: bright, high value — elongated dunes, half-strength
  // so they read as geology, not white patches (round-1 fix).
  ctx.fillStyle = '#f2c979';
  for (const b of sandBlobs) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // salt flats: white, the brightest value on the disc — few and small.
  ctx.fillStyle = '#f5efe0';
  for (const b of saltFlats) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // canyon lines: dark strokes carving the disc.
  ctx.strokeStyle = 'rgba(90,45,18,0.7)'; ctx.lineWidth = 3;
  for (const [x1, y1, x2, y2, x3, y3] of [
    [x - 180, y - 40, x - 60, y + 10, x + 40, y - 30],
    [x - 120, y + 90, x - 10, y + 130, x + 110, y + 80],
    [x + 20, y - 150, x + 90, y - 90, x + 150, y - 140],
  ]) {
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(x2, y2, x3, y3); ctx.stroke();
  }
  // city-light nodes along the canyons: tiny gold dots.
  for (const p of cityLights) {
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  // the ANVIL EYE: one great storm, a bone-rimmed spiral at (400, 330).
  const ex = x - 70, ey = y - 70;
  ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(ex, ey, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,220,192,0.7)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(ex, ey, 22, 0.4, Math.PI * 1.6); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,63,22,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ex, ey, 11, 1.2, Math.PI * 1.9); ctx.stroke();
  ctx.fillStyle = '#3a1c0c';
  ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // rim light: a thin bright crescent on the lit edge.
  ctx.strokeStyle = 'rgba(246,200,106,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r - 1, Math.PI * 0.95, Math.PI * 1.75); ctx.stroke();
}

// The dust wall: a giant ochre storm FRONT — a band along the front
// curve, not a filled half-map (round-1 fix: the filled version read as
// a second giant planet and swallowed the MARROW bead). A soft wide
// band, a brighter mid band, a crisp leading edge, and dust streaks
// parallel to the front. The eaten side stays readable behind it.
export function drawDustWall(ctx, st) {
  const w = wallControl(st.days);
  ctx.save();
  // soft outer band.
  ctx.strokeStyle = 'rgba(214,138,44,0.16)'; ctx.lineWidth = 52;
  ctx.beginPath(); ctx.moveTo(w.ax, w.ay);
  ctx.quadraticCurveTo(w.cx, w.cy, w.bx, w.by); ctx.stroke();
  // mid band.
  ctx.strokeStyle = 'rgba(214,138,44,0.35)'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.moveTo(w.ax, w.ay);
  ctx.quadraticCurveTo(w.cx, w.cy, w.bx, w.by); ctx.stroke();
  // dust streaks: ochre arcs parallel to the front, offset right.
  ctx.strokeStyle = 'rgba(240,180,90,0.5)'; ctx.lineWidth = 2;
  for (const t of [0.25, 0.45, 0.65, 0.85]) {
    const u = 1 - t;
    const px = u * u * w.ax + 2 * u * t * w.cx + t * t * w.bx;
    const py = u * u * w.ay + 2 * u * t * w.cy + t * t * w.by;
    ctx.beginPath();
    ctx.moveTo(px + 30, py - 60);
    ctx.quadraticCurveTo(px + 90, py, px + 30, py + 60);
    ctx.stroke();
  }
  ctx.restore();
  // the front itself: a bright ochre leading edge.
  ctx.save();
  ctx.strokeStyle = '#f0b45a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w.ax, w.ay);
  ctx.quadraticCurveTo(w.cx, w.cy, w.bx, w.by); ctx.stroke();
  ctx.restore();
}

// SERE, eaten before the run: a small dark husk with a small X and a
// quiet label — a dead world, not a UI button (round-1 fix).
export function drawSere(ctx) {
  const g = ctx.createRadialGradient(SERE.x - 2, SERE.y - 2, 1, SERE.x, SERE.y, SERE.r);
  g.addColorStop(0, '#3a3a40'); g.addColorStop(1, '#0a0a0e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(SERE.x, SERE.y, SERE.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(233,228,255,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(SERE.x, SERE.y, SERE.r + 2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,220,192,0.8)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(SERE.x - 4, SERE.y - 4); ctx.lineTo(SERE.x + 4, SERE.y + 4);
  ctx.moveTo(SERE.x + 4, SERE.y - 4); ctx.lineTo(SERE.x - 4, SERE.y + 4);
  ctx.stroke();
  ctx.font = '10px "ui-monospace", Menlo, Consolas, monospace';
  ctx.fillStyle = '#8a7a6a'; ctx.textAlign = 'center';
  ctx.fillText('SERE EATEN', SERE.x, SERE.y + SERE.r + 14);
}
