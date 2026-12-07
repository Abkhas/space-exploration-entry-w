// KHAMSIN — playable loop + deterministic shot mode.
// ?shot=1..4 renders one fixed frame (same seed, same frame, every run).
// Without ?shot, the game plays: WASD thrust with drift, 1-8 select a
// system, ENTER fly, SPACE scan at REDFOOT, D dive the canyon from
// SALTROW, F refine ice into fuel, R restart after arrival.
// The live win path, flown by keys (1-8 select the system by its index:
// 1 KHAMSIN, 2 REDFOOT, 3 SALTROW, 4 VELD, 5 LONGQUILL, 6 ANVIL,
// 7 MERCY, 8 MARROW): 2 ENTER (L1 13) -> SPACE (scan at REDFOOT finds
// the wake: L2 12 -> 10, fork revealed) -> ENTER (back to the map) ->
// 3 ENTER (L2 10) -> D (dive the canyon: HULL -6, HEAT +24, 1 DAY,
// +2 ICE) -> ENTER (back to the map) -> 8 ENTER (L4 11, VELD field
// +4 ICE loads on departure) -> MARROW, WON at FUEL 10/60, ICE 11/12,
// DAYS 2. The staged shots are the same path, played forward with the
// same arithmetic.
import { START, stateFor, flyLeg, scan, diveCanyon, refine } from './state.js';
import { WORLDS, LEGS, worldById, legFrom, legCurve, curvePoint, curveTangent } from './worlds.js';
import { drawShot, drawShip, W, H } from './render.js';

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = W; canvas.height = H;

// Staged ship positions: the ship is mid-transit on L1 in shot 1, at
// REDFOOT in shot 2, at MARROW in shot 4 (shot 3 is the canyon view —
// the ship is drawn inside the canyon, not on the map).
function stagedShip(shotNo, st) {
  if (shotNo === 1) {
    const p = legCurve(LEGS[0]);
    // t=0.75: clear of the serpent's head and the L1 lane's start.
    const pos = curvePoint(p, 0.75);
    return { x: pos.x, y: pos.y, angle: curveTangent(p, 0.75) };
  }
  if (shotNo === 2) {
    const c = worldById('REDFOOT');
    return { x: c.x, y: c.y, angle: Math.atan2(445 - 255, 810 - 700) };
  }
  if (shotNo === 4) {
    const p = legCurve(LEGS[3]);
    const pos = curvePoint(p, 1);
    return { x: pos.x, y: pos.y, angle: curveTangent(p, 1) };
  }
  return null;
}

if (shot >= 1 && shot <= 4) {
  const st = stateFor(shot);
  st.ship = stagedShip(shot, st);
  drawShot(ctx, shot, st);
  status.textContent =
    `KHAMSIN — shot ${shot}: DAY ${st.day}, FUEL ${st.fuel}, ICE ${st.ice}/${st.iceMax}, HEAT ${st.heat}%.`;
} else {
  play();
}

function play() {
  const khamsin = worldById('KHAMSIN');
  const st = {
    ...START, log: [...START.log], mode: 'map', at: 'KHAMSIN',
    x: 650, y: 300, vx: 0, vy: 0, // off the giant's rim, on the L1 lane
    sel: 0, // sel indexes WORLDS; the ship starts off the giant's rim
  };
  // test hook: the live playtest reads the reconciled state through this
  // (mode, at, day, fuel, days, hull, heat, ice, sites, worlds, log).
  // It changes no gameplay — the same object the frame renderer reads.
  window.__khamsinState = st;
  const keys = {};
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    // a transient view (scan / canyon) ends on any action key; the key
    // does nothing else that press, except a number also selects.
    if (st.mode === 'scan' || st.mode === 'canyon') {
      if (['enter', ' ', '1', '2', '3', '4', '5', '6', '7', '8', 'd', 'f'].includes(k)) {
        st.mode = 'map';
        if (/^[1-8]$/.test(k)) st.sel = Number(k) - 1;
        if (k === 'f') doRefine(st);
        return;
      }
    }
    if (k === 'enter') flySelected(st);
    if (k === ' ') { e.preventDefault(); doScan(st); }
    if (k === 'd') doDive(st);
    if (k === 'f') doRefine(st);
    if (k === 'r') restart(st);
    if (/^[1-8]$/.test(k)) st.sel = Number(k) - 1;
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const acc = 260;
    if (keys['w'] || keys['arrowup']) st.vy -= acc * dt;
    if (keys['s'] || keys['arrowdown']) st.vy += acc * dt;
    if (keys['a'] || keys['arrowleft']) st.vx -= acc * dt;
    if (keys['d'] || keys['arrowright']) st.vx += acc * dt;
    st.vx *= 0.985; st.vy *= 0.985; // drift: thrust fades, motion lingers
    st.x = Math.max(40, Math.min(W - 40, st.x + st.vx * dt));
    st.y = Math.max(120, Math.min(660, st.y + st.vy * dt));
    // the frame follows the mode: map, scan, canyon, or arrival.
    const shotNo = st.mode === 'scan' ? 2 : st.mode === 'canyon' ? 3 : st.mode === 'arrival' ? 4 : 1;
    const view = { ...st, ship: { x: st.x, y: st.y, angle: Math.atan2(st.vy, st.vx) || -0.35 } };
    drawShot(ctx, shotNo, view);
    // the ship itself, free-flown on the map (the canyon view draws its own).
    if (shotNo !== 3) drawShip(ctx, st.x, st.y, Math.atan2(st.vy, st.vx) || -0.35, 1.15);
    status.textContent = `DAY ${st.day}, FUEL ${st.fuel}, DAYS ${st.days}, HEAT ${st.heat}%, ICE ${st.ice}/${st.iceMax}.`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function flySelected(st) {
  if (st.mode !== 'map') return;
  const dest = WORLDS[st.sel];
  if (!dest) return;
  const leg = legFrom(st.at);
  if (!leg || leg.to !== dest.id) {
    st.log.push(`FLY THE CHAIN — NEXT IS ${leg ? leg.to : 'MARROW'}.`);
    return;
  }
  const r = flyLeg(st, leg);
  Object.assign(st, r.state);
  if (r.ok) {
    const w = worldById(st.at);
    st.x = w.x; st.y = w.y; st.vx = 0; st.vy = 0;
    st.sel = Math.min(st.sel + 1, WORLDS.length - 1);
  }
}

function doScan(st) {
  if (st.mode !== 'map') return;
  const r = scan(st);
  Object.assign(st, r.state);
}

function doDive(st) {
  if (st.mode !== 'map') return;
  const r = diveCanyon(st);
  Object.assign(st, r.state);
  if (r.ok) {
    const w = worldById(st.at);
    st.x = w.x; st.y = w.y; st.vx = 0; st.vy = 0;
  }
}

function doRefine(st) {
  if (st.mode !== 'map') return;
  const r = refine(st);
  Object.assign(st, r.state);
}

function restart(st) {
  Object.assign(st, { ...START, log: [...START.log] }, {
    mode: 'map', at: 'KHAMSIN', x: 650, y: 300, vx: 0, vy: 0, sel: 0,
  });
}
