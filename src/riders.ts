// The pelican on a bike, as drawn by six models of rising quality, and the reindeer on a unicycle.
// Everything is drawn around the point where the bike touches the ground, facing right.
import { type Ctx, ellipse, rounded } from './util';

const INK = '#1c2030';
const ORANGE = '#f08a1c';

export interface Pose {
  wheel: number; // how far the wheels have turned, radians
  wings: boolean; // wings out (in the air, once it has wings)
  flapping: boolean;
  t: number; // seconds, for the small motions
  full: number; // 1 right after the pouch scooped a herring, falling to 0
}

// Where the knee goes for a leg from hip to foot.
function knee(hx: number, hy: number, fx: number, fy: number, thigh: number, shin: number): [number, number] {
  const dx = fx - hx;
  const dy = fy - hy;
  const d = Math.min(Math.hypot(dx, dy), thigh + shin - 0.01);
  const a = Math.atan2(dy, dx);
  const k = Math.acos((thigh * thigh + d * d - shin * shin) / (2 * thigh * d));
  return [hx + Math.cos(a - k) * thigh, hy + Math.sin(a - k) * thigh];
}

function line(c: Ctx, ...pts: number[]): void {
  c.beginPath();
  c.moveTo(pts[0] as number, pts[1] as number);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i] as number, pts[i + 1] as number);
  c.stroke();
}

function poly(c: Ctx, ...pts: number[]): void {
  c.beginPath();
  c.moveTo(pts[0] as number, pts[1] as number);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i] as number, pts[i + 1] as number);
  c.closePath();
}

// How high the hub of a square wheel sits when the wheel has turned by a.
export const squareHub = (a: number, half: number): number => half * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));

// pelican-nano-0.1b: an oval, a head that is not attached, two eyes on one side, square wheels.
function nano(c: Ctx, p: Pose): void {
  const s = 19;
  const ra = p.wheel;
  const fa = p.wheel + 0.7;
  const ry = -squareHub(ra, s);
  const fy = -squareHub(fa, s);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  for (const [x, y, a] of [
    [-32, ry, ra],
    [32, fy, fa],
  ] as const) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = '#d9dde6';
    c.fillRect(-s, -s, s * 2, s * 2);
    c.strokeRect(-s, -s, s * 2, s * 2);
    c.restore();
  }
  // The rest rattles along on top of the two hubs.
  c.translate(0, (ry + fy) / 2 + s);
  c.rotate(Math.atan2(fy - ry, 64));
  c.strokeStyle = '#3a6fd8';
  c.lineWidth = 5;
  line(c, -32, -s, 32, -s);
  line(c, 0, -s, 0, -46);
  c.strokeStyle = ORANGE;
  c.lineWidth = 4;
  line(c, -10, -47, -10, -36);
  line(c, 4, -47, 4, -36);
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.fillStyle = '#ffffff';
  ellipse(c, -2, -63, 27, 17);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(20, -99, 11, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#f5a623';
  poly(c, 29, -105, 72, -96, 29, -90);
  c.fill();
  c.stroke();
  c.fillStyle = INK;
  for (const ex of [16, 23]) {
    c.beginPath();
    c.arc(ex, -102, 2.4, 0, Math.PI * 2);
    c.fill();
  }
}

// pelican-mini: round wheels of two sizes, a frame that almost connects, legs that do not reach the pedals.
function mini(c: Ctx, p: Pose): void {
  c.strokeStyle = INK;
  c.lineWidth = 4;
  for (const [x, r] of [
    [-32, 22],
    [34, 15],
  ] as const) {
    c.save();
    c.translate(x, -r);
    c.rotate((p.wheel * 19) / r);
    c.fillStyle = '#e6e9f0';
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.lineWidth = 2;
    line(c, -r, 0, r, 0);
    line(c, 0, -r, 0, r);
    c.restore();
    c.lineWidth = 4;
  }
  c.strokeStyle = '#3a6fd8';
  c.lineWidth = 4.5;
  poly(c, -32, -22, -6, -54, 10, -20);
  c.stroke();
  line(c, 27, -60, 34, -15);
  line(c, 18, -60, 32, -60);
  // The pedals turn on their own.
  const a = p.wheel * 0.6;
  c.strokeStyle = INK;
  c.lineWidth = 3;
  line(c, 8 - Math.cos(a) * 9, -20 - Math.sin(a) * 9, 8 + Math.cos(a) * 9, -20 + Math.sin(a) * 9);
  c.strokeStyle = ORANGE;
  c.lineWidth = 4;
  const swing = Math.sin(p.t * 7) * 3;
  line(c, -12, -58, -12 + swing, -38, -6 + swing, -38);
  line(c, -2, -58, -2 - swing, -38, 4 - swing, -38);
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.fillStyle = '#ffffff';
  ellipse(c, -6, -73, 26, 18, -0.15);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(-10, -72, 12, 0.3, 2.4);
  c.stroke();
  // Neck: outline first, then white on top.
  c.lineWidth = 12;
  c.beginPath();
  c.moveTo(10, -82);
  c.quadraticCurveTo(24, -92, 20, -108);
  c.stroke();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 6.5;
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(20, -111, 10, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#f5a623';
  poly(c, 28, -117, 80, -108, 28, -103);
  c.fill();
  c.stroke();
  c.lineWidth = 1.5;
  line(c, 29, -110, 76, -108);
  c.fillStyle = INK;
  c.beginPath();
  c.arc(21, -113, 2.4, 0, Math.PI * 2);
  c.fill();
}

function wing(c: Ctx, f: number, fill: string, tips: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(8, -88);
  c.quadraticCurveTo(-10, -128 + f * 0.5, -30, -146 + f);
  c.lineTo(-78, -156 + f * 1.6);
  c.lineTo(-64, -134 + f * 1.3);
  c.lineTo(-70, -126 + f * 1.2);
  c.lineTo(-50, -114 + f * 0.8);
  c.lineTo(-54, -104 + f * 0.7);
  c.lineTo(-30, -94 + f * 0.3);
  c.lineTo(-10, -76);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = tips;
  c.beginPath();
  c.moveTo(-78, -156 + f * 1.6);
  c.lineTo(-64, -134 + f * 1.3);
  c.lineTo(-70, -126 + f * 1.2);
  c.lineTo(-50, -114 + f * 0.8);
  c.lineTo(-54, -104 + f * 0.7);
  c.lineTo(-40, -99 + f * 0.5);
  c.lineTo(-46, -138 + f * 1.1);
  c.closePath();
  c.fill();
}

// pelican-base and up: a bicycle that would work, and more of a pelican with every version.
function proper(c: Ctx, lvl: number, p: Pose): void {
  const R = [-33, -21] as const;
  const F = [35, -21] as const;
  const B = [1, -20] as const;
  const a = p.wheel * 0.6;
  const pedal = (side: number): [number, number] => [B[0] + Math.cos(a) * 10 * side, B[1] + Math.sin(a) * 10 * side];
  const near = pedal(1);
  const far = pedal(-1);
  const leg = (hx: number, hy: number, foot: readonly [number, number], colour: string): void => {
    const k = knee(hx, hy, foot[0], foot[1] - 3, 22, 22);
    c.strokeStyle = colour;
    c.lineWidth = 5;
    line(c, hx, hy, k[0], k[1], foot[0], foot[1] - 3);
    c.fillStyle = colour;
    poly(c, foot[0] - 5, foot[1] - 3, foot[0] + 9, foot[1] - 1, foot[0] - 4, foot[1] + 1);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    line(c, foot[0] - 6, foot[1] + 1, foot[0] + 6, foot[1] + 1);
  };

  if (lvl >= 5) {
    // Front lamp.
    const glow = c.createLinearGradient(34, 0, 190, 0);
    glow.addColorStop(0, 'rgba(255,236,150,0.42)');
    glow.addColorStop(1, 'rgba(255,236,150,0)');
    c.fillStyle = glow;
    poly(c, 34, -66, 190, -96, 190, -8);
    c.fill();
  }
  if (lvl >= 4 && p.wings) {
    c.save();
    c.translate(12, -4);
    c.strokeStyle = INK;
    c.lineWidth = 2;
    wing(c, Math.sin(p.t * (p.flapping ? 22 : 7) + 0.6) * (p.flapping ? 16 : 6), '#d7dbe5', '#2a2f42');
    c.restore();
  }
  leg(-8, -62, far, '#c0741a');

  // Wheels.
  for (const hub of [R, F]) {
    c.save();
    c.translate(hub[0], hub[1]);
    c.strokeStyle = INK;
    c.lineWidth = lvl >= 3 ? 5 : 4;
    c.beginPath();
    c.arc(0, 0, 19, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#c9ced9';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, 15.5, 0, Math.PI * 2);
    c.stroke();
    c.rotate(p.wheel);
    c.strokeStyle = '#8a93a6';
    c.lineWidth = 1.2;
    const spokes = lvl >= 3 ? 8 : 4;
    for (let i = 0; i < spokes; i++) {
      const s = (i / spokes) * Math.PI * 2;
      line(c, 0, 0, Math.cos(s) * 15, Math.sin(s) * 15);
    }
    c.restore();
  }
  if (lvl >= 4) {
    c.strokeStyle = '#8a2424';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(R[0], R[1], 24, Math.PI * 1.05, Math.PI * 1.85);
    c.stroke();
    c.beginPath();
    c.arc(F[0], F[1], 24, Math.PI * 1.25, Math.PI * 1.95);
    c.stroke();
    // A crate of herring on the rack.
    c.strokeStyle = INK;
    c.lineWidth = 2;
    line(c, -52, -46, -16, -50);
    line(c, -44, -46, R[0], R[1]);
    c.fillStyle = '#9fc3d6';
    poly(c, -46, -60, -34, -70, -30, -60);
    c.fill();
    c.stroke();
    c.fillStyle = '#b98a4e';
    rounded(c, -54, -61, 26, 14, 2);
    c.fill();
    c.stroke();
    c.lineWidth = 1;
    line(c, -54, -54, -28, -54);
  }
  // Frame.
  c.strokeStyle = '#d23c3c';
  c.lineWidth = 4.5;
  line(c, R[0], R[1], B[0], B[1], -12, -56, 24, -58);
  line(c, B[0], B[1], 27, -46);
  line(c, R[0], R[1], -12, -56);
  line(c, 23, -62, 27, -44, F[0], F[1]);
  c.strokeStyle = INK;
  c.lineWidth = 3;
  line(c, 23, -62, 22, -71, 33, -73);
  if (lvl >= 5) {
    c.fillStyle = '#ffe680';
    c.beginPath();
    c.arc(32, -65, 4, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  c.fillStyle = INK;
  rounded(c, -22, -61, 19, 6, 3);
  c.fill();
  // Chain and cranks.
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(B[0], B[1], 6, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([3, 2]);
  c.lineDashOffset = -p.wheel * 8;
  line(c, B[0], B[1] - 6, R[0], R[1] - 4);
  line(c, B[0], B[1] + 6, R[0], R[1] + 4);
  c.setLineDash([]);
  c.lineWidth = 3;
  line(c, far[0], far[1], near[0], near[1]);

  // The bird.
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.fillStyle = '#ffffff';
  poly(c, -28, -80, -46, -84, -42, -76, -48, -72, -28, -68);
  c.fill();
  c.stroke();
  ellipse(c, -8, -76, 25, 18, -0.2);
  c.fill();
  c.stroke();
  if (lvl >= 4) {
    c.save();
    ellipse(c, -8, -76, 25, 18, -0.2);
    c.clip();
    c.fillStyle = 'rgba(120,135,170,0.22)';
    ellipse(c, -12, -64, 28, 12, -0.2);
    c.fill();
    c.restore();
  }
  if (lvl >= 5) {
    // Scarf tails first, so the neck sits over them.
    c.strokeStyle = '#c62f3b';
    c.lineWidth = 6;
    for (const k of [0, 1]) {
      c.beginPath();
      c.moveTo(10, -92);
      c.quadraticCurveTo(-8, -98 - k * 6 + Math.sin(p.t * 9 + k) * 4, -30, -92 - k * 9 + Math.sin(p.t * 9 + 1 + k) * 7);
      c.stroke();
    }
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
  }
  // Neck.
  c.lineWidth = 13;
  c.beginPath();
  c.moveTo(10, -86);
  c.bezierCurveTo(28, -92, 10, -104, 20, -116);
  c.stroke();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 8.5;
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  if (lvl >= 5) {
    c.strokeStyle = '#c62f3b';
    c.lineWidth = 7;
    line(c, 9, -96, 23, -91);
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
  }
  if (lvl >= 3 && lvl < 5) {
    // Crest.
    line(c, 13, -124, 4, -128);
    line(c, 12, -120, 2, -121);
  }
  c.beginPath();
  c.arc(21, -118, 10, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // Pouch, then the upper beak over it.
  const depth = lvl >= 3 ? 24 + Math.sin(p.t * 11) * 2.5 + p.full * 8 : 9;
  if (p.full > 0 && lvl >= 3) {
    c.fillStyle = '#9fc3d6';
    poly(c, 44, -116, 50, -128 - p.full * 4, 56, -116);
    c.fill();
    c.stroke();
  }
  c.fillStyle = '#f7c744';
  c.beginPath();
  c.moveTo(29, -116);
  c.bezierCurveTo(32, -112 + depth, 60, -110 + depth, 78, -109);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#f2a01f';
  c.beginPath();
  c.moveTo(29, -124);
  c.lineTo(78, -112);
  c.quadraticCurveTo(83, -110, 80, -105);
  c.lineTo(76, -109);
  c.lineTo(29, -115);
  c.closePath();
  c.fill();
  c.stroke();
  // Eye.
  if (lvl >= 3) {
    c.fillStyle = '#ffd94a';
    c.beginPath();
    c.arc(24, -121, 3.6, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = INK;
  c.beginPath();
  c.arc(24, -121, 2.2, 0, Math.PI * 2);
  c.fill();
  if (lvl >= 3) {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(24.8, -121.8, 0.8, 0, Math.PI * 2);
    c.fill();
  }
  if (lvl >= 5) {
    // A woolly hat, pulled down properly.
    c.fillStyle = '#c62f3b';
    c.beginPath();
    c.arc(20, -121, 11.5, Math.PI * 1.02, Math.PI * 1.98);
    c.quadraticCurveTo(20, -124, 8.5, -121.5);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffff';
    rounded(c, 7, -125, 26, 5.5, 2.5);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(19, -134, 4.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  leg(-5, -62, near, ORANGE);

  // Wings: out in the air once it has them, otherwise folded, with one on the handlebar from pelican-large on.
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  if (lvl >= 4 && p.wings) {
    wing(c, Math.sin(p.t * (p.flapping ? 22 : 7)) * (p.flapping ? 16 : 6), '#ffffff', '#2a2f42');
  } else {
    c.fillStyle = '#f1f3f7';
    c.beginPath();
    c.moveTo(4, -88);
    c.quadraticCurveTo(-22, -92, -38, -70);
    c.quadraticCurveTo(-18, -62, 0, -68);
    c.closePath();
    c.fill();
    c.stroke();
    if (lvl >= 3) {
      c.fillStyle = '#2a2f42';
      poly(c, -38, -70, -24, -76, -22, -66);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(2, -88);
      c.quadraticCurveTo(22, -86, 33, -76);
      c.lineTo(31, -70);
      c.quadraticCurveTo(16, -74, 0, -76);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
}

export function drawPelican(c: Ctx, lvl: number, p: Pose): void {
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (lvl <= 0) nano(c, p);
  else if (lvl === 1) mini(c, p);
  else proper(c, lvl, p);
  c.restore();
}

export function drawReindeer(c: Ctx, wheel: number, t: number): void {
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const BROWN = '#96603a';
  const DARK = '#6b4127';
  // The wheel.
  c.save();
  c.translate(0, -20);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 18, 0, Math.PI * 2);
  c.stroke();
  c.rotate(wheel);
  c.strokeStyle = '#8a93a6';
  c.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) line(c, 0, 0, Math.cos((i * Math.PI) / 3) * 16, Math.sin((i * Math.PI) / 3) * 16);
  c.restore();
  // Everything above the hub sways.
  c.translate(0, -20);
  c.rotate(Math.sin(t * 3.1) * 0.08);
  c.translate(0, 20);
  const a = wheel * 0.7;
  const feet = [1, -1].map((s) => [Math.cos(a) * 9 * s, -20 + Math.sin(a) * 9 * s] as const);
  const leg = (foot: readonly [number, number], colour: string): void => {
    const k = knee(0, -66, foot[0], foot[1] - 2, 27, 27);
    c.strokeStyle = colour;
    c.lineWidth = 5;
    line(c, 0, -66, k[0], k[1], foot[0], foot[1] - 2);
    c.strokeStyle = INK;
    c.lineWidth = 4;
    line(c, foot[0] - 4, foot[1], foot[0] + 5, foot[1]);
  };
  leg(feet[1] as readonly [number, number], DARK);
  c.strokeStyle = '#7d8598';
  c.lineWidth = 3;
  line(c, 0, -20, 0, -58);
  c.fillStyle = INK;
  rounded(c, -10, -63, 20, 6, 3);
  c.fill();
  const wob = Math.sin(t * 3.1 + 1) * 7;
  c.strokeStyle = DARK;
  c.lineWidth = 4.5;
  line(c, 0, -98, -18, -102 - wob, -30, -96 - wob);
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.fillStyle = BROWN;
  poly(c, -10, -74, -18, -70, -11, -66);
  c.fill();
  c.stroke();
  ellipse(c, 0, -84, 13, 21, 0.08);
  c.fill();
  c.stroke();
  c.fillStyle = '#d9b98a';
  ellipse(c, 4, -80, 6, 13, 0.08);
  c.fill();
  // Neck and head.
  c.strokeStyle = INK;
  c.lineWidth = 12;
  line(c, 3, -100, 8, -112);
  c.strokeStyle = BROWN;
  c.lineWidth = 8;
  line(c, 3, -100, 8, -112);
  c.strokeStyle = '#2f8f4e';
  c.lineWidth = 6;
  line(c, -3, -101, 10, -103);
  c.beginPath();
  c.moveTo(-2, -101);
  c.quadraticCurveTo(-14, -100 + Math.sin(t * 8) * 3, -22, -90 + Math.sin(t * 8 + 1) * 5);
  c.stroke();
  // Antlers.
  c.strokeStyle = '#cfae7d';
  c.lineWidth = 3;
  for (const s of [0, 1]) {
    const ax = 6 + s * 5;
    line(c, ax, -124, ax - 6, -142, ax - 14, -150);
    line(c, ax - 3, -133, ax + 5, -143);
    line(c, ax - 6, -142, ax - 2, -152);
  }
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.fillStyle = BROWN;
  poly(c, 2, -122, -6, -128, 0, -117);
  c.fill();
  c.stroke();
  ellipse(c, 10, -117, 10, 9);
  c.fill();
  c.stroke();
  c.fillStyle = '#b98a5c';
  ellipse(c, 21, -113, 8, 6, 0.15);
  c.fill();
  c.stroke();
  c.fillStyle = 'rgba(255,60,60,0.3)';
  c.beginPath();
  c.arc(29, -114, 9, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ff3b3b';
  c.beginPath();
  c.arc(29, -114, 4.6, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(13, -120, 2, 0, Math.PI * 2);
  c.fill();
  // Front arm, out for balance.
  c.strokeStyle = BROWN;
  c.lineWidth = 4.5;
  line(c, 2, -97, 18, -94 + wob * 0.6, 30, -100 + wob);
  leg(feet[0] as readonly [number, number], BROWN);
  c.restore();
}
