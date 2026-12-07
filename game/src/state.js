// KHAMSIN — state: ICE is both the cargo and the fuel.
// Pure functions: the four staged shots, the live game, and the Node
// tests all read this one arithmetic, so a number on a frame cannot
// drift from the sim. Every shot's state is a fixed save played forward.
import { WORLDS, LEGS, CHAIN, SURVEY, legById, legFrom, legFuel, chainFuelTotal } from './worlds.js';
import { wallControl } from './worlds.js';

export const START = {
  fuel: 44, fuelMax: 60, hull: 96, heat: 10, ice: 0, iceMax: 12, crew: 7,
  days: 6, day: 1, sites: 0, sitesMax: 24, worlds: 0, worldsMax: 8,
  at: 'KHAMSIN', wake: false, scanned: false, dove: false, veldField: false,
  mode: 'map', won: false, lost: false, burned: false,
  log: [
    'LOG 01 — SERE is gone. THE DUST WALL took it at dusk.',
    'Eight systems to map. MARROW or nothing.',
  ],
};

// The pinch, printed on the map under the next destination — one line,
// computed from the live state, never typed by hand:
// "51 FUEL TO FLY IT ALL — YOU HAVE 44. ONE ICE REFINES FOR 6."
export function pinch(st) {
  const remaining = CHAIN.filter((l) => !flownTo(st, l.to));
  const total = remaining.reduce((s, l) => s + legFuel(l, st.wake), 0);
  return `${total} FUEL TO FLY IT ALL — YOU HAVE ${st.fuel}. ONE ICE REFINES FOR 6.`;
}

// Has the world at the end of this leg already been surveyed?
function flownTo(st, worldId) {
  const order = ['KHAMSIN', 'REDFOOT', 'SALTROW', 'VELD', 'MARROW'];
  return order.indexOf(worldId) <= order.indexOf(st.at);
}

export function nextLeg(st) { return legFrom(st.at); }

// Heat is a gauge with a threat line: at 80 the hull burns — the hull
// takes 10 and the crew vents the heat back to 50. The seeded path
// peaks at 58, so the line is never reached in the four staged shots;
// it is a live rule, not a staged beat.
function burnCheck(s) {
  if (s.heat >= 80) {
    s.hull -= 10;
    s.heat = 50;
    s.burned = true;
    s.log.push('HULL BURNS AT 80 — VENTED. HULL −10.');
  }
  return s;
}

// ---- one fly step: pure, returns a fresh state + what happened ----
export function flyLeg(st, leg) {
  const s = { ...st, log: [...st.log] };
  if (s.mode !== 'map') return { state: s, ok: false, why: 'NOT FLYING NOW.' };
  if (leg.from !== s.at) return { state: s, ok: false, why: `FLY THE CHAIN — NEXT IS ${nextLeg(s) ? nextLeg(s).to : 'MARROW'}.` };
  const cost = legFuel(leg, s.wake);
  if (s.fuel < cost) {
    s.log.push(`NOT ENOUGH FUEL for ${leg.to} (${cost}).`);
    return { state: s, ok: false, why: 'NOT ENOUGH FUEL.' };
  }
  // VELD's ice field loads on departure from VELD, before the leg is paid.
  if (leg.from === 'VELD' && !s.veldField) {
    s.veldField = true;
    s.ice += 4;
    s.log.push('VELD FIELD — +4 ICE LOADED.');
  }
  s.fuel -= cost;
  s.days -= 1;
  s.heat += 8;
  s.day += 1;
  s.at = leg.to;
  s.worlds += 1;
  const y = SURVEY[leg.to];
  if (y) {
    s.sites += y.sites;
    s.ice += y.ice;
  }
  s.log.push(`LEG ${leg.from} → ${leg.to} — ${cost} FUEL. ${leg.to} SURVEYED.`);
  burnCheck(s);
  if (leg.to === 'MARROW') {
    if (s.ice >= 8) {
      s.won = true; s.mode = 'arrival';
      s.log.push(`${s.ice} ICE DELIVERED — MARROW HAS WATER.`);
      s.log.push('THE DUST WALL TAKES VELD AT DUSK — WE ARE ALREADY GONE.');
      s.log.push('FAULTMOUTH BREACHES ASTERN. SV SCARAB IS HOME.');
      return { state: s, ok: true, why: 'WON.' };
    }
    s.lost = true;
    s.log.push('MARROW IS DRY — WE BROUGHT TOO LITTLE ICE.');
    return { state: s, ok: true, why: 'TOO LITTLE ICE.' };
  }
  if (s.days <= 0) {
    s.lost = true;
    s.log.push('THE DRY SEASON ENDS — THE DAYS RAN OUT.');
    return { state: s, ok: true, why: 'OUT OF DAYS.' };
  }
  return { state: s, ok: true, why: 'FLOWN.' };
}

// ---- the scan: only at REDFOOT, only once — it finds the wake ----
export function scan(st) {
  const s = { ...st, log: [...st.log] };
  if (s.mode !== 'map') return { state: s, ok: false, why: 'NOT SCANNING NOW.' };
  if (s.scanned) {
    s.log.push("THE SERPENT'S WAKE IS ALREADY CHARTED.");
    return { state: s, ok: false, why: 'ALREADY CHARTED.' };
  }
  if (s.at !== 'REDFOOT') {
    s.log.push('NOTHING TO SCAN HERE — THE WAKE IS AT REDFOOT.');
    return { state: s, ok: false, why: 'NOTHING HERE.' };
  }
  s.scanned = true; s.wake = true; s.mode = 'scan';
  s.log.push('LOG 41 — FAULTMOUTH breaches on a 90s cycle. Its wake maps the deep canyons. New leg: SALTROW −2 fuel.');
  return { state: s, ok: true, why: 'WAKE FOUND.' };
}

// ---- DIVE THE CANYON: SALTROW -> VELD through the canyon itself ----
export function diveCanyon(st) {
  const s = { ...st, log: [...st.log] };
  if (s.mode !== 'map') return { state: s, ok: false, why: 'NOT DIVING NOW.' };
  if (s.at !== 'SALTROW' || s.dove) {
    s.log.push('THE CANYON IS BEHIND US — THE DIVE RUNS SALTROW TO VELD.');
    return { state: s, ok: false, why: 'NO DIVE HERE.' };
  }
  s.dove = true;
  const hullBefore = s.hull, heatBefore = s.heat, daysBefore = s.days;
  s.hull -= 6;
  s.heat += 24;
  s.days -= 1;
  s.ice += 2; // canyon ice
  s.at = 'VELD';
  s.worlds += 1;
  s.sites += SURVEY.VELD.sites; // VELD surveyed on arrival
  s.mode = 'canyon';
  s.log.push(`DIVE THE CANYON — HULL ${hullBefore} → ${s.hull}, HEAT ${heatBefore} → ${s.heat}, ICE +2.`);
  burnCheck(s);
  if (s.days <= 0 && !s.won) { s.lost = true; s.log.push('THE DRY SEASON ENDS — THE DAYS RAN OUT.'); }
  return { state: s, ok: true, why: 'DIVED.' };
}

// ---- REFINE: 1 ICE -> +6 FUEL, any time on the map ----
export function refine(st) {
  const s = { ...st, log: [...st.log] };
  if (s.mode !== 'map') return { state: s, ok: false, why: 'NOT REFINING NOW.' };
  if (s.ice < 1) {
    s.log.push('NO ICE TO REFINE.');
    return { state: s, ok: false, why: 'NO ICE.' };
  }
  if (s.fuel >= s.fuelMax) {
    s.log.push('THE TANK IS FULL — NOTHING TO REFINE FOR.');
    return { state: s, ok: false, why: 'TANK FULL.' };
  }
  s.ice -= 1;
  s.fuel = Math.min(s.fuelMax, s.fuel + 6);
  s.log.push(`REFINED 1 ICE → +6 FUEL. ICE ${s.ice}/${s.iceMax}, FUEL ${s.fuel}/${s.fuelMax}.`);
  return { state: s, ok: true, why: 'REFINED.' };
}

// ---- the four staged shots: one save, played forward, no reverts ----
// Shot 1 DAY 1: FUEL 44/60, DAYS 6, HEAT 10, ICE 0/12, SITES 0/24.
// Shot 2 DAY 2: L1 13 -> FUEL 31, DAYS 5, HEAT 18, SITES 3/24;
//   scan finds the wake: L2 12 -> 10.
// Shot 3 DAY 3: L2 10 -> FUEL 21, DAYS 4, HEAT 26, ICE 5/12, SITES 8/24;
//   DIVE -> HULL 90, HEAT 50, DAYS 3, ICE 7/12, SITES 13/24, WORLDS 3/8.
// Shot 4 DAY 4: VELD field +4 -> ICE 11/12; L4 11 -> FUEL 10, DAYS 2,
//   HEAT 58, SITES 18/24, WORLDS 4/8, HULL 90 — WON with 2 days to spare.
export function stateFor(shot) {
  if (shot === 1) {
    return { ...START, mode: 'map' };
  }
  if (shot === 2) {
    let s = { ...START };
    s = flyLeg(s, legById('L1')).state;
    s = scan(s).state;
    return { ...s, mode: 'scan' };
  }
  if (shot === 3) {
    let s = { ...START };
    s = flyLeg(s, legById('L1')).state;
    s = { ...scan(s).state, mode: 'map' }; // back out of the scan view, then fly on
    s = flyLeg(s, legById('L2')).state;
    s = diveCanyon(s).state;
    return { ...s, mode: 'canyon' };
  }
  // shot 4
  let s = { ...START };
  s = flyLeg(s, legById('L1')).state;
  s = { ...scan(s).state, mode: 'map' }; // back out of the scan view, then fly on
  s = flyLeg(s, legById('L2')).state;
  s = { ...diveCanyon(s).state, mode: 'map' }; // back out of the canyon, then fly on
  s = flyLeg(s, legById('L4')).state;
  return { ...s, mode: 'arrival' };
}

// The no-dive branch win, by keys: L1 13, L2 wake 10, L3 15, refine 1
// ICE (+6 FUEL), L4 11 -> FUEL 44-13-10-15+6-11 = 1, ICE 5+4-1 = 8.
export function refineBranch() {
  let s = { ...START };
  s = flyLeg(s, legById('L1')).state;
  s = { ...scan(s).state, mode: 'map' };
  s = flyLeg(s, legById('L2')).state;
  s = flyLeg(s, legById('L3')).state;
  s = refine(s).state;
  s = flyLeg(s, legById('L4')).state;
  return s;
}

// The no-scan refusal: L1 13 + L2 12 + L3 15 = 40 spent (FUEL 44 -> 4),
// then L4 11 refuses.
export function noScanRefusal() {
  let s = { ...START };
  s = flyLeg(s, legById('L1')).state;
  s = flyLeg(s, legById('L2')).state;
  s = flyLeg(s, legById('L3')).state;
  const r = flyLeg(s, legById('L4'));
  return { before: s, attempt: r };
}

// The long-way branch (no dive, no refine): L1 13, L2 wake 10, L3 15,
// L4 11 -> FUEL 44-13-10-15-11 = -5 — refuses at L4? No: fuel after
// L3 is 6, L4 costs 11 -> refuses. The honest no-dive win needs the
// refine (see refineBranch) or the dive. This branch proves the pinch:
// without the dive or a refine, the route does not close.
export function noDiveNoRefine() {
  let s = { ...START };
  s = flyLeg(s, legById('L1')).state;
  s = { ...scan(s).state, mode: 'map' };
  s = flyLeg(s, legById('L2')).state;
  s = flyLeg(s, legById('L3')).state;
  const r = flyLeg(s, legById('L4'));
  return { before: s, attempt: r };
}

export { chainFuelTotal };
