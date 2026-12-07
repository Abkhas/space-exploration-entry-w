// FAULTMOUTH — the canyon serpent. One job: the serpent render, its
// breach cycle, the wake discovery, and the fork labels. Bone-pale,
// ember photophores, a big visible eye — arcing ACROSS KHAMSIN's disc,
// silhouetted against the giant, compositionally opposite to
// whales-past-a-giant. The ship FOLLOWS its wake; it never escorts it.
import { KHAMSIN } from './worlds.js';

// The serpent's spine across the disc: from the lower-left rim, over
// the face, to the head at the upper right. Fixed points — the same
// serpent every shot, so the face is unmistakable at thumbnail.
// (Round-1 fix: the first spine was a flat white sash across the disc;
// this one is narrower, S-curved, and darker-boned so it reads as a
// serpent against the amber, with a head big enough to carry the eye.)
export const SERPENT_SPINE = [
  { x: 315, y: 555 }, { x: 380, y: 505 }, { x: 440, y: 435 },
  { x: 500, y: 368 }, { x: 560, y: 315 }, { x: 610, y: 290 },
];
export const SERPENT_HEAD = { x: 625, y: 280 };

// The wake: the serpent's glowing trail, the scan's answer. A dashed
// bone-gold stream from the serpent's flank across the map toward
// SALTROW — the route the ship follows, and the discovery that
// re-prices L2 and reveals the canyon fork.
export function wakePoints() {
  return [
    { x: 500, y: 368 }, { x: 560, y: 392 }, { x: 640, y: 410 },
    { x: 710, y: 420 }, { x: 770, y: 430 },
  ];
}

function drawBodySegment(ctx, a, b, w) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d, ny = dx / d;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * w, a.y + ny * w);
  ctx.lineTo(b.x + nx * w, b.y + ny * w);
  ctx.lineTo(b.x - nx * w, b.y - ny * w);
  ctx.lineTo(a.x - nx * w, a.y - ny * w);
  ctx.closePath();
  ctx.fill();
}

export function drawSerpent(ctx, opts = {}) {
  const small = opts.small || false;
  // thin shadow on the clouds, offset just below the body.
  ctx.save();
  ctx.fillStyle = 'rgba(40,15,5,0.2)';
  ctx.beginPath();
  ctx.moveTo(SERPENT_SPINE[0].x + 4, SERPENT_SPINE[0].y + 8);
  for (const p of SERPENT_SPINE.slice(1)) ctx.lineTo(p.x + 4, p.y + 8);
  ctx.lineTo(SERPENT_HEAD.x + 4, SERPENT_HEAD.y + 8);
  ctx.lineTo(SERPENT_HEAD.x - 4, SERPENT_HEAD.y + 14);
  for (let i = SERPENT_SPINE.length - 1; i >= 0; i--) ctx.lineTo(SERPENT_SPINE[i].x - 4, SERPENT_SPINE[i].y + 14);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // the body: darker bone than the disc's pale sand, with a dark
  // outline so it separates — narrow, tapering toward the tail.
  const widths = small ? [8, 10, 11, 10, 8] : [11, 14, 15, 13, 10];
  for (let i = 0; i < SERPENT_SPINE.length - 1; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ddc49a' : '#c9ab7d';
    drawBodySegment(ctx, SERPENT_SPINE[i], SERPENT_SPINE[i + 1], widths[i]);
    ctx.strokeStyle = 'rgba(106,69,32,0.8)'; ctx.lineWidth = 1.5;
    const a = SERPENT_SPINE[i], b = SERPENT_SPINE[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d, ny = dx / d;
    ctx.beginPath();
    ctx.moveTo(a.x + nx * widths[i], a.y + ny * widths[i]);
    ctx.lineTo(b.x + nx * widths[i], b.y + ny * widths[i]);
    ctx.moveTo(a.x - nx * widths[i], a.y - ny * widths[i]);
    ctx.lineTo(b.x - nx * widths[i], b.y - ny * widths[i]);
    ctx.stroke();
  }
  // dark spine stripe along the top of the body.
  ctx.strokeStyle = 'rgba(90,60,30,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(SERPENT_SPINE[0].x, SERPENT_SPINE[0].y - 6);
  for (const p of SERPENT_SPINE.slice(1)) ctx.lineTo(p.x, p.y - 6);
  ctx.stroke();
  // ember photophores along the flank: small orange dots.
  for (let i = 0; i < SERPENT_SPINE.length - 1; i++) {
    const a = SERPENT_SPINE[i], b = SERPENT_SPINE[i + 1];
    for (const t of [0.3, 0.65]) {
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t + 6;
      ctx.fillStyle = '#ff7a3c';
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // the head: large, bone-pale, one bright-ringed eye with a dark pupil.
  // The eye must read at 320x180 — it is the frame's face.
  const h = SERPENT_HEAD;
  const hr = small ? 22 : 36;
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(h.x - hr, h.y + hr * 0.4);
  ctx.quadraticCurveTo(h.x - hr * 1.4, h.y - hr * 0.6, h.x, h.y - hr);
  ctx.quadraticCurveTo(h.x + hr * 1.3, h.y - hr * 0.5, h.x + hr * 1.1, h.y + hr * 0.3);
  ctx.quadraticCurveTo(h.x + hr * 0.5, h.y + hr * 0.9, h.x - hr, h.y + hr * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  // the eye: bright gold ring, dark pupil, white glint — big.
  const ex = h.x + hr * 0.25, ey = h.y - hr * 0.2;
  const er = small ? 8 : 13;
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e12';
  ctx.beginPath(); ctx.arc(ex, ey, er * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ex - er * 0.25, ey - er * 0.25, er * 0.2, 0, Math.PI * 2); ctx.fill();
  // jaw line + a horn ridge over the eye.
  ctx.strokeStyle = 'rgba(90,60,30,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(h.x - hr * 0.7, h.y + hr * 0.45);
  ctx.quadraticCurveTo(h.x, h.y + hr * 0.75, h.x + hr * 0.9, h.y + hr * 0.35); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ex - er - 2, ey - er - 4);
  ctx.lineTo(ex + er + 2, ey - er - 6); ctx.stroke();
}

// The wake, drawn as a glowing dashed stream. `found` dims it to a
// faint trail before the scan; after the scan it glows and is labeled.
export function drawWake(ctx, found) {
  const pts = wakePoints();
  ctx.save();
  ctx.setLineDash([2, 9]);
  ctx.strokeStyle = found ? 'rgba(255,211,77,0.9)' : 'rgba(232,220,192,0.25)';
  ctx.lineWidth = found ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  if (found) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      for (const t of [0.25, 0.5, 0.75]) {
        ctx.fillStyle = '#ffd34d';
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// A small breach astern: the serpent's head + a neck trailing back
// into the dust wall behind the ship at MARROW, shot 4 — it breaches
// as the colony lights. The neck segments anchor the head: without
// them it read as a stray floating fish-head on the wall band.
export function drawBreachAstern(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // neck: two short bone segments trailing down-left into the wall.
  ctx.fillStyle = '#ddc49a';
  ctx.beginPath(); ctx.moveTo(-34, 10); ctx.lineTo(-58, 18); ctx.lineTo(-54, 28); ctx.lineTo(-28, 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#c9ab7d';
  ctx.beginPath(); ctx.moveTo(-58, 18); ctx.lineTo(-80, 26); ctx.lineTo(-76, 36); ctx.lineTo(-54, 28); ctx.closePath(); ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.arc(-44, 16, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-66, 24, 2.5, 0, Math.PI * 2); ctx.fill();
  // the head.
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(-34, 10);
  ctx.quadraticCurveTo(-10, -26, 22, -18);
  ctx.quadraticCurveTo(34, -8, 26, 8);
  ctx.quadraticCurveTo(0, 16, -34, 10);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(16, -10, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0e12';
  ctx.beginPath(); ctx.arc(16, -10, 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
