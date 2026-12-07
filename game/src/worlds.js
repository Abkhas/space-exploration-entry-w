// KHAMSIN — the eight desert systems, the lost world SERE, and the
// four legs of the survey chain. Positions are fixed (the map is a
// chart, not a simulation) so every shot, the live game, and the tests
// all draw the same sky. The route flies KHAMSIN -> REDFOOT -> SALTROW
// -> VELD -> MARROW; LONGQUILL, ANVIL and MERCY are survey systems off
// the chain — they hold the other 6 of the 24 sites.
export const KHAMSIN = { x: 470, y: 400, r: 205 };

export const WORLDS = [
  { id: 'KHAMSIN', name: 'KHAMSIN', x: 470, y: 400, r: 205, color: '#e8a94f', note: 'THE GIANT', giant: true },
  { id: 'REDFOOT', name: 'REDFOOT', x: 700, y: 255, r: 14, color: '#e07840', note: '' },
  { id: 'SALTROW', name: 'SALTROW', x: 810, y: 445, r: 15, color: '#f5efe0', note: 'ICE-RICH' },
  { id: 'VELD', name: 'VELD', x: 950, y: 250, r: 14, color: '#d9a441', note: '' },
  { id: 'LONGQUILL', name: 'LONGQUILL', x: 950, y: 535, r: 12, color: '#c96a5a', note: '' },
  { id: 'ANVIL', name: 'ANVIL', x: 830, y: 600, r: 12, color: '#8a6a4a', note: '' },
  { id: 'MERCY', name: 'MERCY', x: 1000, y: 560, r: 12, color: '#e8b48a', note: '' },
  { id: 'MARROW', name: 'MARROW', x: 1020, y: 140, r: 16, color: '#f2c979', note: 'THE COLONY' },
];

// SERE was eaten before the run began: a dark husk at the far right,
// behind the dust wall — the proof the wall is real.
export const SERE = { x: 1240, y: 180, r: 11 };

export function worldById(id) {
  return WORLDS.find((w) => w.id === id) || null;
}

// The chain: KHAMSIN -> REDFOOT -> SALTROW -> VELD -> MARROW.
// L3 has two ways: the long way (15 FUEL) or the canyon dive (0 FUEL,
// HULL -6, HEAT +24, 1 DAY, +2 ICE) — the fork, drawn on the map.
export const LEGS = [
  { id: 'L1', from: 'KHAMSIN', to: 'REDFOOT', fuel: 13 },
  { id: 'L2', from: 'REDFOOT', to: 'SALTROW', fuel: 12 },
  { id: 'L3', from: 'SALTROW', to: 'VELD', fuel: 15 },
  { id: 'L4', from: 'VELD', to: 'MARROW', fuel: 11 },
];
export const CHAIN = LEGS;

export function legById(id) { return LEGS.find((l) => l.id === id) || null; }
export function legFrom(worldId) { return CHAIN.find((l) => l.from === worldId) || null; }
export function legTo(worldId) { return CHAIN.find((l) => l.to === worldId) || null; }

// The serpent's wake re-prices L2 only: 12 -> 10 FUEL.
export function legFuel(leg, wake) {
  if (leg.id === 'L2' && wake) return 10;
  return leg.fuel;
}
// All-legs cost, the pinch's first number: 13+12+15+11 = 51.
export function chainFuelTotal(wake) {
  return CHAIN.reduce((s, l) => s + legFuel(l, wake), 0);
}

// Survey yields on arrival: sites, and ice where the fields are.
// SALTROW +5 ICE, VELD's field +4 ICE is loaded on departure from
// VELD (state.js collects it when L4 is flown) — the dive itself
// yields +2 canyon ice. MARROW surveys +5 sites on arrival.
export const SURVEY = {
  REDFOOT: { sites: 3, ice: 0 },
  SALTROW: { sites: 5, ice: 5 },
  VELD: { sites: 5, ice: 0 },
  MARROW: { sites: 5, ice: 0 },
};

// ---- leg geometry, drawn ON the map ----
// A leg is a quadratic curve from its start world to its end world.
// The control point bows perpendicular to the leg so the route reads as
// flown arcs, not straight rulers. L1 starts at the giant's rim, in the
// direction of REDFOOT — the ship leaves KHAMSIN's edge, not its core.
function legStart(leg) {
  const a = worldById(leg.from);
  if (a.giant) {
    const b = worldById(leg.to);
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    return { x: a.x + (dx / d) * a.r, y: a.y + (dy / d) * a.r };
  }
  return { x: a.x, y: a.y };
}
const BOW = { L1: -0.22, L2: 0.24, L3: -0.26, L4: 0.22 };
export function legCurve(leg) {
  const a = legStart(leg);
  const b = worldById(leg.to);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const bow = BOW[leg.id] || 0;
  return {
    ax: a.x, ay: a.y,
    cx: mx + (-dy / d) * d * bow, cy: my + (dx / d) * d * bow,
    bx: b.x, by: b.y,
  };
}
// The canyon dive: SALTROW down through the canyon notch and up to
// VELD — a dashed brass curve that dips below the long way.
export function diveCurve() {
  const a = worldById('SALTROW');
  const b = worldById('VELD');
  return {
    ax: a.x, ay: a.y,
    cx: 880, cy: 600,
    bx: b.x, by: b.y,
  };
}
export function curvePoint(p, t) {
  const u = 1 - t;
  return {
    x: u * u * p.ax + 2 * u * t * p.cx + t * t * p.bx,
    y: u * u * p.ay + 2 * u * t * p.cy + t * t * p.by,
  };
}
export function curveTangent(p, t) {
  return Math.atan2(
    2 * (1 - t) * (p.cy - p.ay) + 2 * t * (p.by - p.cy),
    2 * (1 - t) * (p.cx - p.ax) + 2 * t * (p.bx - p.cx),
  );
}

// ---- the dust wall: a front sweeping in from the right ----
// The wall is a quadratic front whose control point moves left as the
// days run out. Its leading edge: shot 1 just past SERE (x ~1184 at
// SERE's height), shot 2 between SERE and REDFOOT (x ~1112), shot 4
// AT VELD (x ~961 at VELD's height, MARROW still clear at 1020).
// The control point is keyed to DAYS so the live game draws the same
// wall the staged shots do.
export function wallControl(days) {
  const table = { 6: 1000, 5: 820, 4: 700, 3: 640, 2: 560, 1: 500, 0: 440 };
  const cx = table[Math.max(0, Math.min(6, days))] ?? 560;
  return { ax: 1290, ay: 30, cx, cy: 360, bx: 1290, by: 690 };
}
export function wallEdgeX(days, y) {
  // x of the wall's leading edge at height y, by sampling the curve.
  const w = wallControl(days);
  let best = null;
  for (let t = 0; t <= 1.0001; t += 0.01) {
    const p = curvePoint(w, t);
    if (best === null || Math.abs(p.y - y) < Math.abs(best.y - y)) best = p;
  }
  return best.x;
}
