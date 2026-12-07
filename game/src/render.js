// KHAMSIN — canvas renderer. One 1280x720 frame per shot, drawn from
// the reconciled state in state.js, so the four screenshots agree.
// Deep plum-brown ground, warm amber giant, bone serpent, brass route:
// a desert survey under a dying season. NO right-hand panel anywhere —
// the decision lives ON the map (top ribbon + fork), the log is a ticker
// above the HUD strip, the instruments are a corner gauge cluster.
import { WORLDS, KHAMSIN, SERE, LEGS, CHAIN, worldById, legById, legFrom, legFuel, legCurve, diveCurve, curvePoint, curveTangent } from './worlds.js';
import { pinch } from './state.js';
import { drawKhamsin, drawDustWall, drawSere } from './khamsin.js';
import { drawSerpent, drawWake, drawBreachAstern } from './serpent.js';

export const W = 1280, H = 720;
const FONT = '"ui-monospace", Menlo, Consolas, monospace';
const AMBER = '#e8a94f';
const BRASS = '#c98f3a';
const GOLD = '#f5b942';
const BONE = '#e8dcc0';
const PALE = '#f2e8d5';
const INK = '#f2e8d5';
const MUTED = '#b98a6a';

// Deterministic stars: the same sky every run, no Math.random in a shot.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const stars = (() => {
  const rnd = mulberry32(20261207);
  const out = [];
  for (let i = 0; i < 170; i++) out.push({ x: rnd() * W, y: rnd() * H, r: rnd() * 1.3 + 0.3, a: 0.2 + rnd() * 0.55 });
  return out;
})();

function bg(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b0e12'); g.addColorStop(0.55, '#241016'); g.addColorStop(1, '#120709');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[220, 560, 260, 'rgba(232,169,79,0.05)'], [1120, 140, 240, 'rgba(201,143,58,0.05)'], [640, 660, 280, 'rgba(255,122,60,0.03)']]) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (const s of stars) {
    ctx.globalAlpha = s.a; ctx.fillStyle = '#f2e8d5';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

function text(ctx, s, x, y, size = 13, color = INK, bold = false, align = 'left') {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
// Text on a dark plate: labels that sit over the giant, the wall, or a leg.
function plate(ctx, s, x, y, size = 13, color = INK, bold = false, align = 'center') {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  const w = ctx.measureText(s).width + 14;
  const bx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.fillStyle = 'rgba(20,8,10,0.8)'; ctx.fillRect(bx, y - size - 2, w, size + 7);
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function header(ctx, st) {
  ctx.fillStyle = 'rgba(20,8,10,0.92)'; ctx.fillRect(0, 0, W, 36);
  ctx.strokeStyle = 'rgba(201,143,58,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 36.5); ctx.lineTo(W, 36.5); ctx.stroke();
  text(ctx, 'KHAMSIN', 20, 24, 16, GOLD, true);
  text(ctx, 'SV SCARAB · CAPT. SEF AMARI', 640, 24, 13, '#d9b48a', false, 'center');
  text(ctx, `DAY ${st.day} · FUEL ${st.fuel}/${st.fuelMax} · HULL ${st.hull}% · HEAT ${st.heat}%`, 1260, 24, 13, INK, true, 'right');
}

function controlsLine(ctx) {
  text(ctx, 'WASD thrust · 1-8 select · ENTER fly · SPACE scan · D dive · F refine · R restart', 230, 50, 10, '#a87a5a');
}

function ticker(ctx, st) {
  const lines = st.log.slice(-2);
  lines.forEach((l, i) => text(ctx, l, 20, 652 + i * 18, 12, '#e8dcc0'));
}

function hud(ctx, st) {
  ctx.fillStyle = 'rgba(20,8,10,0.92)'; ctx.fillRect(0, 686, W, 34);
  ctx.strokeStyle = 'rgba(201,143,58,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 686.5); ctx.lineTo(W, 686.5); ctx.stroke();
  text(ctx, `FUEL ${st.fuel}/${st.fuelMax}  ·  HULL ${st.hull}%  ·  HEAT ${st.heat}%  ·  ICE ${st.ice}/${st.iceMax}  ·  CREW ${st.crew}  ·  DAYS ${st.days}  ·  SITES ${st.sites}/${st.sitesMax}  ·  WORLDS ${st.worlds}/${st.worldsMax}`, 20, 709, 14, INK, true);
}

// The ship: a tri-hull scarab silhouette — one central dart + two wing
// pods — with a bright thrust plume. Angle in radians.
export function drawShip(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  // thrust plume: amber-white, opposite the nose.
  const pg = ctx.createLinearGradient(-10, 0, -38, 0);
  pg.addColorStop(0, 'rgba(255,240,200,0.95)');
  pg.addColorStop(0.5, 'rgba(245,185,66,0.55)');
  pg.addColorStop(1, 'rgba(245,185,66,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-38, 0); ctx.lineTo(-10, 4); ctx.closePath(); ctx.fill();
  // drift chevrons: fading triangles behind the plume.
  ctx.strokeStyle = 'rgba(245,185,66,0.5)'; ctx.lineWidth = 1.5;
  for (const [dx, a] of [[-46, 0.5], [-56, 0.3]]) {
    ctx.globalAlpha = a;
    ctx.beginPath(); ctx.moveTo(dx, -5); ctx.lineTo(dx - 7, 0); ctx.lineTo(dx, 5); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // tri-hull scarab: central dart + two wing pods.
  ctx.fillStyle = '#f8f3e6';
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-9, -6); ctx.lineTo(-4, 0); ctx.lineTo(-9, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9b48a';
  ctx.beginPath(); ctx.ellipse(-2, -9, 7, 3, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-2, 9, 7, 3, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-7, 0); ctx.stroke();
  ctx.restore();
}

function drawWorld(ctx, w, st, opts = {}) {
  if (w.giant) return; // the giant is drawn by khamsin.js, not here
  const lit = opts.lit || false;
  const dim = opts.dim || false;
  const g = ctx.createRadialGradient(w.x - w.r * 0.3, w.y - w.r * 0.3, w.r * 0.1, w.x, w.y, w.r);
  if (dim) {
    g.addColorStop(0, '#3a3a40'); g.addColorStop(1, '#0a0a0e');
  } else {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, w.color); g.addColorStop(1, '#241016');
  }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lit ? 'rgba(242,232,213,0.95)' : 'rgba(242,232,213,0.4)';
  ctx.lineWidth = lit ? 2.5 : 1.5;
  ctx.beginPath(); ctx.arc(w.x, w.y, w.r + 4, 0, Math.PI * 2); ctx.stroke();
  if (lit) {
    ctx.shadowColor = '#ffd34d'; ctx.shadowBlur = 18;
    ctx.strokeStyle = 'rgba(242,232,213,0.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(w.x, w.y, w.r + 10, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  text(ctx, w.name, w.x, w.y - w.r - 8, 13, dim ? '#6a6a72' : INK, true, 'center');
  if (w.note) text(ctx, w.note, w.x, w.y + w.r + 16, 10, dim ? '#55555c' : MUTED, false, 'center');
}

// ---- the top route RIBBON: 8 beads, per-leg costs on the chain ----
// Order: KHAMSIN • REDFOOT • SALTROW • VELD • LONGQUILL • ANVIL •
// MERCY • MARROW. Chain beads carry their outgoing leg's cost under
// the bead; survey beads carry SURVEY; MARROW carries COLONY.
const RIBBON_Y = 92;
const RIBBON_X0 = 240, RIBBON_X1 = 1240;
const RIBBON_ORDER = ['KHAMSIN', 'REDFOOT', 'SALTROW', 'VELD', 'LONGQUILL', 'ANVIL', 'MERCY', 'MARROW'];
function ribbonX(i) { return RIBBON_X0 + (i * (RIBBON_X1 - RIBBON_X0)) / (RIBBON_ORDER.length - 1); }
function ribbonSub(st, id) {
  if (id === 'KHAMSIN') return 'L1 · 13';
  if (id === 'REDFOOT') return st.wake ? 'L2 · 10  −2' : 'L2 · 12';
  if (id === 'SALTROW') return 'L3 · 15 / DIVE';
  if (id === 'VELD') return 'L4 · 11';
  if (id === 'MARROW') return 'COLONY';
  return 'SURVEY';
}
function ribbonStatus(st, id) {
  const order = ['KHAMSIN', 'REDFOOT', 'SALTROW', 'VELD', 'MARROW'];
  if (id === st.at) return 'current';
  if (order.indexOf(id) >= 0 && order.indexOf(id) < order.indexOf(st.at)) return 'done';
  if (id === 'MARROW' && st.won) return 'done';
  return 'open';
}
function drawRibbon(ctx, st) {
  // the rail.
  ctx.strokeStyle = 'rgba(201,143,58,0.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(RIBBON_X0, RIBBON_Y); ctx.lineTo(RIBBON_X1, RIBBON_Y); ctx.stroke();
  // chain links solid, survey links dotted.
  for (let i = 0; i < RIBBON_ORDER.length - 1; i++) {
    const a = RIBBON_ORDER[i], b = RIBBON_ORDER[i + 1];
    const chain = ['KHAMSIN', 'REDFOOT', 'SALTROW', 'VELD'].includes(a) && ['REDFOOT', 'SALTROW', 'VELD', 'MARROW'].includes(b) && !(a === 'VELD' && b === 'LONGQUILL');
    ctx.save();
    if (!chain) ctx.setLineDash([2, 5]);
    ctx.strokeStyle = chain ? 'rgba(201,143,58,0.6)' : 'rgba(185,138,106,0.35)';
    ctx.lineWidth = chain ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(ribbonX(i), RIBBON_Y); ctx.lineTo(ribbonX(i + 1), RIBBON_Y); ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < RIBBON_ORDER.length; i++) {
    const id = RIBBON_ORDER[i];
    const x = ribbonX(i);
    const status = ribbonStatus(st, id);
    ctx.beginPath(); ctx.arc(x, RIBBON_Y, 9, 0, Math.PI * 2);
    if (status === 'current') {
      ctx.fillStyle = GOLD; ctx.fill();
      ctx.strokeStyle = '#f2e8d5'; ctx.lineWidth = 2; ctx.stroke();
    } else if (status === 'done') {
      ctx.fillStyle = '#f2e8d5'; ctx.fill();
    } else {
      ctx.fillStyle = '#241016'; ctx.fill();
      ctx.strokeStyle = 'rgba(242,232,213,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    text(ctx, id, x, RIBBON_Y - 16, 11, status === 'current' ? GOLD : INK, true, 'center');
    text(ctx, ribbonSub(st, id), x, RIBBON_Y + 24, 10, id === 'SALTROW' ? '#f2e8d5' : MUTED, id === 'SALTROW', 'center');
  }
}

// ---- the corner gauge cluster: FUEL arc + big numeral, HULL ticks,
// ICE hold, HEAT bar. Stencil/bone-on-dark, brass accents — instrument
// styling, not a panel. ----
function drawGauges(ctx, st) {
  const gx = 20, gy = 44;
  // FUEL arc gauge.
  ctx.strokeStyle = 'rgba(242,232,213,0.25)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(gx + 42, gy + 52, 32, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = st.fuel <= 12 ? '#ff7a3c' : GOLD; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(gx + 42, gy + 52, 32, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * (st.fuel / st.fuelMax))); ctx.stroke();
  text(ctx, String(st.fuel), gx + 42, gy + 60, 22, GOLD, true, 'center');
  text(ctx, `FUEL /${st.fuelMax}`, gx + 42, gy + 80, 9, MUTED, false, 'center');
  // HULL ticks + ICE pips + HEAT bar, right of the arc.
  const tx = gx + 92;
  text(ctx, `HULL ${st.hull}%`, tx, gy + 22, 11, INK, true);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < Math.round(st.hull / 10) ? AMBER : 'rgba(242,232,213,0.2)';
    ctx.fillRect(tx + i * 9, gy + 28, 7, 8);
  }
  text(ctx, `ICE ${st.ice}/${st.iceMax}`, tx, gy + 56, 11, INK, true);
  for (let i = 0; i < st.iceMax; i++) {
    ctx.fillStyle = i < st.ice ? '#f5efe0' : 'rgba(242,232,213,0.2)';
    ctx.beginPath(); ctx.arc(tx + 6 + i * 9, gy + 66, 3, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, `HEAT ${st.heat}%`, tx, gy + 88, 11, st.heat >= 50 ? '#ff7a3c' : INK, true);
  ctx.fillStyle = 'rgba(242,232,213,0.15)'; ctx.fillRect(tx, gy + 94, 88, 7);
  ctx.fillStyle = st.heat >= 50 ? '#ff7a3c' : AMBER;
  ctx.fillRect(tx, gy + 94, 88 * (st.heat / 100), 7);
}

// A remaining leg, faint dotted, with its cost tagged on the arc.
function drawRemainingLeg(ctx, leg, st) {
  const p = legCurve(leg);
  ctx.save();
  ctx.setLineDash([3, 6]);
  ctx.strokeStyle = 'rgba(242,232,213,0.3)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(p.ax, p.ay);
  ctx.quadraticCurveTo(p.cx, p.cy, p.bx, p.by); ctx.stroke();
  ctx.setLineDash([]);
  // A remaining leg, faint dotted, with its cost tagged on the arc at
  // t=0.45 — near the start the tag collides with the world's own name
  // (round-1 fix: the L4 tag sat on VELD's name and read as "VELD · 11").
  const m = curvePoint(p, 0.45);
  plate(ctx, `${leg.id} · ${legFuel(leg, st.wake)}`, m.x, m.y - 8, 11, MUTED, true);
  ctx.restore();
}

// A flown leg, solid brass.
function drawFlownLeg(ctx, leg) {
  const p = legCurve(leg);
  ctx.save();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(p.ax, p.ay);
  ctx.quadraticCurveTo(p.cx, p.cy, p.bx, p.by); ctx.stroke();
  ctx.restore();
}

// The map frame: shots 1, 2 and 4, and the live map/scan/arrival modes.
function drawMap(ctx, shot, st) {
  bg(ctx);
  // faint orbit rings around the giant, one per world's distance.
  ctx.save();
  ctx.strokeStyle = 'rgba(201,143,58,0.09)'; ctx.lineWidth = 1;
  for (const w of WORLDS) {
    if (w.giant) continue;
    const r = Math.hypot(w.x - KHAMSIN.x, w.y - KHAMSIN.y);
    ctx.beginPath(); ctx.arc(KHAMSIN.x, KHAMSIN.y, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  const order = ['KHAMSIN', 'REDFOOT', 'SALTROW', 'VELD', 'MARROW'];
  const flown = (leg) => order.indexOf(leg.to) <= order.indexOf(st.at);
  const next = legFrom(st.at);
  if (shot === 4) {
    // arrival: only the route actually flown, solid brass; the dive
    // dashed brass; the unflown long way grey and dotted.
    for (const leg of [legById('L1'), legById('L2'), legById('L4')]) drawFlownLeg(ctx, leg);
    const d = diveCurve();
    ctx.save();
    ctx.setLineDash([8, 5]);
    ctx.strokeStyle = BRASS; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(d.ax, d.ay);
    ctx.quadraticCurveTo(d.cx, d.cy, d.bx, d.by); ctx.stroke();
    ctx.setLineDash([]);
    const dm = curvePoint(d, 0.5);
    plate(ctx, 'DIVE', dm.x, dm.y + 24, 11, GOLD, true);
    ctx.restore();
    const l3 = legCurve(legById('L3'));
    ctx.save();
    ctx.setLineDash([3, 6]);
    ctx.strokeStyle = 'rgba(242,232,213,0.3)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(l3.ax, l3.ay);
    ctx.quadraticCurveTo(l3.cx, l3.cy, l3.bx, l3.by); ctx.stroke();
    ctx.restore();
  } else if (next) {
    // the next destination's leg, labeled; the rest of the chain faint.
    // In shot 2 the scan revealed the fork on L3, so L3 gets its fork
    // labels instead of a remaining-leg tag (round-1 fix: the fork never
    // drew — it was gated on next.id === 'L3', but at REDFOOT next is L2).
    for (const leg of CHAIN) {
      if (leg.id === next.id || flown(leg)) continue;
      if (shot === 2 && leg.id === 'L3') continue;
      drawRemainingLeg(ctx, leg, st);
    }
    if (shot === 2) {
      // the fork, revealed by the scan: the dive and the long way,
      // both labeled ON the map. The dive label is two short stacked
      // plates — one long plate collides with LONGQUILL's name.
      const d = diveCurve();
      ctx.save();
      ctx.setLineDash([8, 5]);
      ctx.strokeStyle = BRASS; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(d.ax, d.ay);
      ctx.quadraticCurveTo(d.cx, d.cy, d.bx, d.by); ctx.stroke();
      ctx.setLineDash([]);
      plate(ctx, 'CANYON DIVE · 0 FUEL', 850, 530, 12, GOLD, true);
      plate(ctx, 'HEAT +24 · HULL −6', 850, 548, 12, GOLD, true);
      ctx.restore();
      const l3 = legCurve(legById('L3'));
      ctx.save();
      ctx.strokeStyle = 'rgba(242,232,213,0.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(l3.ax, l3.ay);
      ctx.quadraticCurveTo(l3.cx, l3.cy, l3.bx, l3.by); ctx.stroke();
      ctx.restore();
      const lm = curvePoint(l3, 0.5);
      plate(ctx, 'LONG WAY 15 FUEL', lm.x, lm.y - 12, 12, PALE, true);
    }
    {
      const p = legCurve(next);
      ctx.save();
      ctx.strokeStyle = 'rgba(242,232,213,0.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(p.ax, p.ay);
      ctx.quadraticCurveTo(p.cx, p.cy, p.bx, p.by); ctx.stroke();
      ctx.restore();
      // L1 is a 67px hop off the giant's rim — its cost plate would sit
      // under the staged ship in shot 1, and the ribbon + pinch already
      // state it. Longer legs get their plate on the arc.
      if (next.id !== 'L1') {
        const m = curvePoint(p, 0.5);
        plate(ctx, `${next.id} · ${legFuel(next, st.wake)} FUEL`, m.x, m.y - 12, 12, PALE, true);
      }
    }
    for (const leg of CHAIN) {
      if (flown(leg)) drawFlownLeg(ctx, leg);
    }
  }
  drawWake(ctx, st.wake);
  drawDustWall(ctx, st);
  drawSere(ctx);
  drawKhamsin(ctx);
  drawSerpent(ctx);
  // the giant's labels: KHAMSIN above the disc; the ANVIL EYE label
  // sits above the storm with a short leader line (round-1 fix: the
  // plate sat ON the eye). SALTROW LIGHTS labels the city nodes.
  plate(ctx, 'KHAMSIN', 470, 178, 15, INK, true);
  ctx.strokeStyle = 'rgba(185,138,106,0.7)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(400, 262); ctx.lineTo(400, 292); ctx.stroke();
  plate(ctx, 'ANVIL EYE — storm', 400, 248, 10, MUTED, false);
  plate(ctx, 'SALTROW LIGHTS — port', 560, 520, 10, MUTED, false);
  // worlds: VELD is dark once the wall takes it (shot 4); MARROW
  // lights up on arrival, with the colony going from dark to lit.
  for (const w of WORLDS) {
    if (w.giant) continue;
    const lit = w.id === 'MARROW' && st.won;
    const dim = (w.id === 'MARROW' && !st.won) || (w.id === 'VELD' && shot === 4);
    drawWorld(ctx, w, st, { lit, dim });
  }
  if (st.won) {
    // the colony: three lit domes beside MARROW, and the serpent
    // breaching astern as the colony lights.
    const m = worldById('MARROW');
    for (const [dx, dy] of [[-26, 18], [22, 24], [34, -8]]) {
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath(); ctx.arc(m.x + dx, m.y + dy, 4, Math.PI, 0); ctx.fill();
      ctx.fillRect(m.x + dx - 4, m.y + dy, 8, 2);
    }
    drawBreachAstern(ctx, m.x - 62, m.y + 52);
  }
  // scan rings on REDFOOT, shot 2.
  if (shot === 2) {
    const c = worldById('REDFOOT');
    ctx.save();
    for (const [r, a] of [[30, 0.8], [55, 0.5], [82, 0.3]]) {
      ctx.strokeStyle = `rgba(242,232,213,${a})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    plate(ctx, 'SCAN 100% — THE SERPENT\'S WAKE FOUND', 640, 130, 14, '#f2e8d5', true);
  }
  // the pinch, printed on the map in the clear ground below the giant
  // (round-1 fix: under REDFOOT it crossed the serpent's head, the L2
  // tag and the fork — the arithmetic is the same, the ground is clear).
  if (shot === 1 || shot === 2) {
    plate(ctx, pinch(st), 640, 620, 13, GOLD, true);
  }
  if (shot === 4) {
    plate(ctx, `${st.ice} ICE DELIVERED — MARROW HAS WATER`, 640, 620, 14, GOLD, true);
  }
  // the ship: staged positions per shot; live, where the player flew it.
  if (st.ship) {
    drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.35);
  }
  drawRibbon(ctx, st);
  drawGauges(ctx, st);
  header(ctx, st);
  controlsLine(ctx);
  ticker(ctx, st);
  hud(ctx, st);
}

// THE CANYON FLOOR — the dive, shot 3: a close-up surface view inside
// the canyon. Strata walls, a monolith, dust haze, the ship low through
// the canyon with a dust wake, the serpent's wake glowing the way out,
// and the big HEAT gauge. No map, no pinch — the dive is its own view
// with its own stakes.
function drawCanyon(ctx, st) {
  bg(ctx);
  // warm glow behind the monolith: the canyon floor reads, the gap is
  // not just empty dark.
  const glow = ctx.createRadialGradient(640, 380, 40, 640, 380, 420);
  glow.addColorStop(0, 'rgba(214,138,44,0.14)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(220, 100, 840, 590);
  // the canyon FLOOR: a warm lit trapezoid from the monolith's base
  // widening toward the viewer, with its own strata bands. (Round-2
  // fix: with the floor dark, the gap between the walls read as a huge
  // black diamond and the monolith as a thin slit. A lit floor makes
  // the walls frame a canyon instead of a void.)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(560, 180); ctx.lineTo(720, 180);
  ctx.lineTo(900, 686); ctx.lineTo(380, 686);
  ctx.closePath(); ctx.clip();
  const floor = ctx.createLinearGradient(0, 180, 0, 686);
  floor.addColorStop(0, '#6a3a20'); floor.addColorStop(1, '#3a1c10');
  ctx.fillStyle = floor; ctx.fillRect(380, 180, 520, 506);
  for (let i = 0; i < 9; i++) {
    const y = 200 + i * 55;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(232,169,79,0.3)' : 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(380, y);
    for (let x = 380; x <= 900; x += 60) ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 5);
    ctx.stroke();
  }
  ctx.restore();
  // canyon walls: jagged inner edges converging on the monolith, with
  // horizontal strata bands clipped inside each wall. (Round-1 fix:
  // the first walls were flat diagonal slabs — stacked roof tiles, not
  // rock. The jagged edge + clipped strata read as a canyon.)
  const strata = ['#2a140c', '#3a1c10', '#4a2418', '#33200f', '#5a2c18', '#241209'];
  const leftEdge = [[560, 180], [520, 220], [470, 280], [430, 360], [390, 440], [440, 520], [400, 600], [430, 686]];
  const rightEdge = [[720, 180], [760, 220], [810, 280], [850, 360], [890, 440], [840, 520], [880, 600], [850, 686]];
  function wall(edge, side) {
    ctx.save();
    ctx.beginPath();
    if (side === 'left') {
      ctx.moveTo(0, 100);
      for (const [x, y] of edge) ctx.lineTo(x, y);
      ctx.lineTo(0, 686);
    } else {
      ctx.moveTo(1280, 100);
      for (const [x, y] of edge) ctx.lineTo(x, y);
      ctx.lineTo(1280, 686);
    }
    ctx.closePath();
    ctx.clip();
    // strata: horizontal bands with a slight wave, alternating warm darks.
    for (let i = 0; i < 11; i++) {
      ctx.fillStyle = strata[i % strata.length];
      const y = 100 + i * 54;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 1280; x += 80) ctx.lineTo(x, y + Math.sin((x + i * 40) * 0.008) * 6);
      ctx.lineTo(1280, y + 54);
      ctx.lineTo(0, y + 54);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(232,169,79,0.28)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 1280; x += 80) ctx.lineTo(x, y + Math.sin((x + i * 40) * 0.008) * 6);
      ctx.stroke();
    }
    // the wall's inner edge: a soft dark rim so it separates from the floor.
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < edge.length; i++) {
      if (i === 0) ctx.moveTo(edge[i][0], edge[i][1]);
      else ctx.lineTo(edge[i][0], edge[i][1]);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  wall(leftEdge, 'left'); wall(rightEdge, 'right');
  // the monolith, center-back: a WIDE standing slab — a landmark, not a
  // slit — mid-brown face with strata strokes, a brass rim, a glowing
  // crack. (Round-2 fix: the thin near-black slab read as a crack in
  // the floor.)
  ctx.fillStyle = '#3a1c10';
  ctx.beginPath(); ctx.moveTo(540, 180); ctx.lineTo(740, 180); ctx.lineTo(700, 560); ctx.lineTo(580, 560); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,169,79,0.25)'; ctx.lineWidth = 2;
  for (const y of [280, 380, 480]) {
    ctx.beginPath(); ctx.moveTo(548, y); ctx.lineTo(732, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232,169,79,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(540, 180); ctx.lineTo(740, 180); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,169,79,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(540, 180); ctx.lineTo(580, 560); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(740, 180); ctx.lineTo(700, 560); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,122,60,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(640, 220); ctx.lineTo(632, 320); ctx.lineTo(648, 420); ctx.lineTo(638, 520); ctx.stroke();
  // dust haze.
  for (const [x, y, r, c] of [[640, 480, 260, 'rgba(214,138,44,0.08)'], [420, 560, 200, 'rgba(214,138,44,0.06)'], [860, 560, 200, 'rgba(214,138,44,0.06)']]) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // the serpent's wake glows the way out: a soft gold band under the
  // dashed stream, so it reads as a way out, not a dotted line.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,211,77,0.14)'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(640, 620);
  ctx.quadraticCurveTo(620, 480, 640, 340);
  ctx.quadraticCurveTo(655, 240, 640, 150); ctx.stroke();
  ctx.setLineDash([2, 9]);
  ctx.strokeStyle = 'rgba(255,211,77,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(640, 620);
  ctx.quadraticCurveTo(620, 480, 640, 340);
  ctx.quadraticCurveTo(655, 240, 640, 150); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = 640 + Math.sin(t * 9) * 10;
    const y = 620 - (620 - 150) * t;
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // the ship low through the canyon, dust puffs in its wake.
  const sx = 640, sy = 470;
  for (const [dx, dy, r, a] of [[-46, 8, 7, 0.4], [-58, 2, 9, 0.3], [-70, 12, 6, 0.25]]) {
    ctx.fillStyle = `rgba(214,138,44,${a})`;
    ctx.beginPath(); ctx.arc(sx + dx, sy + dy, r, 0, Math.PI * 2); ctx.fill();
  }
  drawShip(ctx, sx, sy, -Math.PI / 2, 1.5);
  // banner + the big HEAT gauge. No ribbon here — the canyon is a
  // close-up, and the ribbon collided with the banner (round-1 fix).
  plate(ctx, 'THE WAKE HOLDS — THE CANYON LETS GO', 640, 88, 16, '#f2e8d5', true);
  text(ctx, 'THE CANYON FLOOR — INSIDE THE FAULT', 640, 108, 11, MUTED, false, 'center');
  text(ctx, `HEAT ${st.heat}% — HULL BURNS AT 80`, 640, 150, 15, st.heat >= 50 ? '#ff7a3c' : GOLD, true, 'center');
  const gx = 440, gw = 400, gy = 162;
  ctx.fillStyle = 'rgba(242,232,213,0.15)'; ctx.fillRect(gx, gy, gw, 12);
  ctx.fillStyle = st.heat >= 50 ? '#ff7a3c' : GOLD;
  ctx.fillRect(gx, gy, gw * (st.heat / 100), 12);
  ctx.strokeStyle = '#ff7a3c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(gx + gw * 0.8, gy - 4); ctx.lineTo(gx + gw * 0.8, gy + 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,232,213,0.5)'; ctx.lineWidth = 1;
  ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, 11);
  // the dive log, reconciled numbers on the frame — right side, clear
  // of the ticker. The refine price is on the frame too: the ICE
  // interlock must be visible, not just implied.
  const lines = [
    'LEG REDFOOT → SALTROW 12−2=10 — FUEL 31 → 21',
    'DIVE THE CANYON — HULL 96 → 90 (−6) · HEAT 26 → 50 (+24)',
    'DAYS 4 → 3 · ICE 5 → 7 · SITES 8 → 13',
    'REFINE: 1 ICE → +6 FUEL — NOT SPENT',
  ];
  lines.forEach((l, i) => text(ctx, l, 1260, 580 + i * 20, 13, '#e8dcc0', false, 'right'));
  drawGauges(ctx, st);
  header(ctx, st);
  controlsLine(ctx);
  ticker(ctx, st);
  hud(ctx, st);
}

export function drawShot(ctx, shot, st) {
  if (shot === 3) return drawCanyon(ctx, st);
  return drawMap(ctx, shot, st);
}
