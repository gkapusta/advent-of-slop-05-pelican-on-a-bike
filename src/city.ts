// Warszawa, as a strip to ride along: Plac Zamkowy to Plac Defilad, with the Palace of Culture on the horizon
// the whole way. Nothing here is random at run time: the same city every ride.
import { type Ctx, clamp, ellipse, hash, lerp, mix, pick, rounded } from './util';

export const H = 540;
export const BASE = 404; // where buildings stand
export const LANE = 466; // where wheels touch the bike lane
export const ROUTE = 30000;

const MID = 0.55; // how fast the buildings move, against the lane
const FAR = 0.12;

export interface View {
  w: number;
  cam: number; // world x at the left edge
  night: number; // 0 early afternoon, 1 night
  t: number;
}

export const ZONES: readonly { from: number; name: string }[] = [
  { from: 0, name: 'Plac Zamkowy' },
  { from: 2400, name: 'Krakowskie Przedmieście' },
  { from: 8500, name: 'Nowy Świat' },
  { from: 13400, name: 'Rondo de Gaulle’a' },
  { from: 15000, name: 'Bulwary Wiślane' },
  { from: 21000, name: 'Aleje Jerozolimskie' },
  { from: 28000, name: 'Plac Defilad' },
];
const RIVER = [15000, 21000] as const;

// Żabka kiosks: one about every 1100 px, moved off the landmarks.
const KEEP_CLEAR = [600, 1300, 1900, 14200, 17300, 25500, ROUTE];
export const ZABKAS: readonly number[] = Array.from({ length: 27 }, (_, i) => 2300 + i * 1040 + Math.floor(hash(i + 50) * 420)).filter(
  (x) => x < ROUTE - 900 && KEEP_CLEAR.every((k) => Math.abs(k - x) > 380),
);

const three = (day: string, dusk: string, night: string, n: number): string => (n < 0.5 ? mix(day, dusk, n * 2) : mix(dusk, night, n * 2 - 1));
const dim = (colour: string, n: number, by = 0.7): string => mix(colour, '#121a38', n * by);

export function sky(c: Ctx, v: View): void {
  const g = c.createLinearGradient(0, 0, 0, BASE);
  g.addColorStop(0, three('#86b1d8', '#55629f', '#0a1230', v.night));
  g.addColorStop(1, three('#e9eff4', '#f4ad7c', '#2b3565', v.night));
  c.fillStyle = g;
  c.fillRect(0, 0, v.w, BASE + 2);
  // Stars come out, the sun goes down behind the city.
  if (v.night > 0.55) {
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      c.globalAlpha = (v.night - 0.55) * 2 * (0.4 + 0.6 * Math.abs(Math.sin(v.t * (0.5 + hash(i) * 2) + i)));
      c.fillRect(hash(i * 3 + 1) * v.w, hash(i * 3 + 2) * 260, 1.6, 1.6);
    }
    c.globalAlpha = 1;
  }
  const sy = 150 + v.night * 330;
  c.fillStyle = three('#fff6d8', '#ffb35c', '#ff8a4c', v.night);
  c.globalAlpha = 0.9;
  c.beginPath();
  c.arc(v.w * 0.2, sy, 26, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
  if (v.night > 0.6) {
    c.fillStyle = '#f4f1dc';
    c.globalAlpha = (v.night - 0.6) * 2.5;
    c.beginPath();
    c.arc(v.w * 0.86, 150, 17, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = three('#86b1d8', '#55629f', '#111a3f', v.night);
    c.beginPath();
    c.arc(v.w * 0.86 + 8, 146, 15, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  }
}

export function skyline(c: Ctx, v: View): void {
  c.fillStyle = three('#b9c9da', '#8f7f9f', '#1a2248', v.night);
  const first = Math.floor((v.cam * FAR) / 64) - 1;
  for (let i = first; i * 64 - v.cam * FAR < v.w + 64; i++) {
    const h = 40 + hash(i) * 90 + (hash(i + 900) > 0.86 ? 70 : 0);
    const w = 44 + hash(i + 300) * 34;
    const x = i * 64 - v.cam * FAR;
    c.fillRect(x, BASE - h, w, h);
  }
  if (v.night > 0.4) {
    c.fillStyle = 'rgba(255,224,150,0.5)';
    for (let i = first; i * 64 - v.cam * FAR < v.w + 64; i++) {
      const h = 40 + hash(i) * 90 + (hash(i + 900) > 0.86 ? 70 : 0);
      const x = i * 64 - v.cam * FAR;
      for (let k = 0; k < 5; k++) if (hash(i * 7 + k) < v.night * 0.6) c.fillRect(x + 6 + hash(i * 11 + k) * 30, BASE - h + 8 + hash(i * 13 + k) * (h - 30), 3, 4);
    }
  }
}

// The Palace of Culture. It is always there. It gets bigger.
// It is painted on its own canvas, so the night lighting colours the building and not the sky behind it.
const palace = document.createElement('canvas');
palace.width = 720;
palace.height = 860;
let palaceKey = -1;

export function pkin(to: Ctx, v: View, progress: number): void {
  const s = lerp(0.72, 1.06, progress * progress);
  const x = lerp(v.w * 0.8, v.w * 0.62, progress);
  const key = Math.round(v.night * 50);
  if (key !== palaceKey) {
    palaceKey = key;
    paintPalace(v);
  }
  to.drawImage(palace, x - 180 * s, BASE - 430 * s, 360 * s, 430 * s);
}

function paintPalace(v: View): void {
  const c = palace.getContext('2d') as Ctx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, palace.width, palace.height);
  const stone = three('#cdbfa6', '#b3948a', '#3a3468', v.night);
  const shade = three('#b3a58c', '#93766f', '#2c2755', v.night);
  c.save();
  c.translate(360, 860);
  c.scale(2, 2);
  const block = (w: number, y: number, h: number, colour = stone): void => {
    c.fillStyle = colour;
    c.fillRect(-w / 2, -y - h, w, h);
  };
  block(300, 0, 62, shade);
  for (const side of [-1, 1]) {
    c.fillStyle = stone;
    c.fillRect(side * 150 - 28, -92, 56, 92);
    c.fillRect(side * 150 - 4, -108, 8, 16);
  }
  block(124, 0, 196);
  for (const side of [-1, 1]) {
    c.fillStyle = shade;
    c.fillRect(side * 62 - 12, -226, 24, 226);
    c.fillRect(side * 62 - 3, -240, 6, 14);
  }
  block(84, 196, 58);
  block(96, 196, 6, shade);
  block(58, 254, 44);
  block(66, 254, 5, shade);
  block(38, 298, 30);
  c.fillStyle = stone;
  c.beginPath();
  c.moveTo(-17, -328);
  c.lineTo(-3, -372);
  c.lineTo(-1.5, -418);
  c.lineTo(1.5, -418);
  c.lineTo(3, -372);
  c.lineTo(17, -328);
  c.closePath();
  c.fill();
  // The clock.
  c.fillStyle = v.night > 0.4 ? '#ffe9a8' : '#f2ecdc';
  c.beginPath();
  c.arc(0, -313, 9, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#3a3a4a';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(0, -313);
  c.lineTo(0, -320);
  c.moveTo(0, -313);
  c.lineTo(5, -311);
  c.stroke();
  // Windows.
  c.fillStyle = v.night > 0.4 ? 'rgba(255,220,140,0.75)' : 'rgba(70,70,90,0.35)';
  for (let row = 0; row < 15; row++) for (let col = 0; col < 9; col++) if (v.night <= 0.4 || hash(row * 31 + col) < 0.55) c.fillRect(-49 + col * 11.4, -186 + row * 12, 5, 7);
  for (let col = 0; col < 24; col++) c.fillRect(-140 + col * 12, -48, 5, 22);
  if (v.night > 0.5) {
    // At night it is lit in colour, like every December.
    const g = c.createLinearGradient(0, -420, 0, 0);
    g.addColorStop(0, 'rgba(255,80,160,0.42)');
    g.addColorStop(0.5, 'rgba(150,90,255,0.3)');
    g.addColorStop(1, 'rgba(60,140,255,0.16)');
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = (v.night - 0.5) * 2;
    c.fillStyle = g;
    c.fillRect(-180, -420, 360, 420);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  c.restore();
}

function windows(c: Ctx, x: number, top: number, w: number, h: number, cols: number, rows: number, seed: number, n: number, frame: string | null): void {
  const cw = w / cols;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const lit = hash(seed * 97 + r * 13 + k) < n * 0.75;
      const wx = x + k * cw + cw * 0.22;
      const wy = top + r * rh + rh * 0.2;
      if (frame !== null) {
        c.fillStyle = frame;
        c.fillRect(wx - 1.5, wy - 1.5, cw * 0.56 + 3, rh * 0.6 + 3);
      }
      c.fillStyle = lit ? '#ffd98a' : dim('#5a6c86', n, 0.6);
      c.fillRect(wx, wy, cw * 0.56, rh * 0.6);
    }
  }
}

const PASTEL = ['#e8c48a', '#d9a08a', '#c7d3a4', '#e6d6b8', '#c9b4d0', '#e7b0a0', '#b8cfd6', '#efe0a8'] as const;
const SLOT = 124;

function tenement(c: Ctx, x: number, w: number, seed: number, n: number): void {
  const h = 118 + hash(seed) * 62;
  const top = BASE - h;
  c.fillStyle = dim(pick(PASTEL, hash(seed + 1)), n);
  c.fillRect(x, top, w, h);
  // Steep roof with snow on it.
  c.fillStyle = dim('#a94e38', n);
  c.beginPath();
  c.moveTo(x - 2, top);
  c.lineTo(x + w * 0.5, top - 34 - hash(seed + 2) * 16);
  c.lineTo(x + w + 2, top);
  c.closePath();
  c.fill();
  c.fillStyle = dim('#f4f7fb', n, 0.45);
  c.beginPath();
  c.moveTo(x + w * 0.22, top - 16);
  c.lineTo(x + w * 0.5, top - 36 - hash(seed + 2) * 16);
  c.lineTo(x + w * 0.78, top - 16);
  c.quadraticCurveTo(x + w * 0.5, top - 22, x + w * 0.22, top - 16);
  c.fill();
  windows(c, x + 4, top + 10, w - 8, h - 46, 2, Math.floor((h - 46) / 30), seed, n, dim('#fbf7ee', n));
  c.fillStyle = dim('#5b4636', n);
  c.beginPath();
  c.roundRect(x + w * 0.36, BASE - 30, w * 0.28, 30, [8, 8, 0, 0]);
  c.fill();
}

function townhouse(c: Ctx, x: number, seed: number, n: number): void {
  const h = 150 + hash(seed) * 50;
  const top = BASE - h;
  c.fillStyle = dim(pick(['#e9dfc8', '#d8d2c2', '#e6cfae', '#cfd6d2'], hash(seed + 1)), n);
  c.fillRect(x, top, SLOT - 4, h);
  c.fillStyle = dim('#59606e', n);
  c.beginPath();
  c.moveTo(x - 2, top);
  c.lineTo(x + 8, top - 20);
  c.lineTo(x + SLOT - 12, top - 20);
  c.lineTo(x + SLOT - 2, top);
  c.closePath();
  c.fill();
  c.fillStyle = dim('#f4f7fb', n, 0.45);
  c.fillRect(x + 8, top - 23, SLOT - 20, 5);
  c.fillStyle = dim('#bfb49c', n);
  c.fillRect(x - 2, top, SLOT, 5);
  c.fillRect(x, BASE - 42, SLOT - 4, 3);
  windows(c, x + 4, top + 12, SLOT - 12, h - 60, 4, Math.floor((h - 60) / 28), seed, n, null);
  // A shop under an awning.
  c.fillStyle = hash(seed + 5) < 0.5 ? '#ffd98a' : dim('#5a6c86', n, 0.5);
  c.fillRect(x + 8, BASE - 34, SLOT - 20, 30);
  c.fillStyle = dim(pick(['#b63a3a', '#2f6f8f', '#3f7d4a', '#a8792c'], hash(seed + 6)), n, 0.5);
  c.beginPath();
  c.moveTo(x + 4, BASE - 38);
  c.lineTo(x + SLOT - 8, BASE - 38);
  c.lineTo(x + SLOT - 2, BASE - 26);
  c.lineTo(x - 2, BASE - 26);
  c.closePath();
  c.fill();
}

function tower(c: Ctx, x: number, seed: number, n: number): void {
  const h = 220 + hash(seed) * 110;
  const w = 78 + hash(seed + 1) * 26;
  const top = BASE - h;
  c.fillStyle = dim(pick(['#7fa6c4', '#8fb3b8', '#6f8fb6', '#93a7c9'], hash(seed + 2)), n, 0.8);
  c.fillRect(x + 10, top, w, h);
  c.fillStyle = 'rgba(255,255,255,0.18)';
  c.beginPath();
  c.moveTo(x + 10, top);
  c.lineTo(x + 10 + w * 0.45, top);
  c.lineTo(x + 10, top + h * 0.5);
  c.closePath();
  c.fill();
  const rows = Math.floor(h / 15);
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < 5; k++) {
      if (hash(seed * 53 + r * 7 + k) < n * 0.5) {
        c.fillStyle = 'rgba(255,224,150,0.85)';
        c.fillRect(x + 14 + (k * (w - 8)) / 5, top + 6 + r * 15, (w - 8) / 5 - 3, 9);
      }
    }
  }
  c.strokeStyle = 'rgba(20,30,60,0.25)';
  c.lineWidth = 1;
  c.beginPath();
  for (let r = 1; r < rows; r++) {
    c.moveTo(x + 10, top + r * 15 + 2);
    c.lineTo(x + 10 + w, top + r * 15 + 2);
  }
  c.stroke();
  if (hash(seed + 3) > 0.5) {
    c.fillStyle = '#ff4b4b';
    c.globalAlpha = 0.5 + 0.5 * Math.sin(seed + performance.now() / 500);
    c.fillRect(x + 10 + w / 2 - 2, top - 14, 4, 4);
    c.globalAlpha = 1;
    c.fillStyle = dim('#59606e', n);
    c.fillRect(x + 10 + w / 2 - 1, top - 10, 2, 10);
  }
}

function blok(c: Ctx, x: number, seed: number, n: number): void {
  const h = 150 + hash(seed) * 40;
  const top = BASE - h;
  c.fillStyle = dim('#c9c6bd', n);
  c.fillRect(x, top, SLOT - 4, h);
  const rows = Math.floor(h / 19);
  for (let r = 0; r < rows; r++) {
    c.fillStyle = dim(pick(['#d9c27a', '#9fb7c4', '#c98f7a', '#a9c29a'], hash(seed + r)), n);
    c.fillRect(x, top + r * 19 + 12, SLOT - 4, 5);
  }
  windows(c, x + 4, top + 1, SLOT - 12, rows * 19, 5, rows, seed, n, null);
  // Satellite dishes, as required.
  c.fillStyle = dim('#eef1f5', n, 0.4);
  for (let k = 0; k < 3; k++) {
    ellipse(c, x + 14 + hash(seed + k * 3) * (SLOT - 30), top + 22 + Math.floor(hash(seed + k * 5) * (rows - 1)) * 19, 5, 4, 0.5);
    c.fill();
  }
}

function river(c: Ctx, v: View): void {
  const from = RIVER[0] * MID - v.cam * MID - 40;
  const to = RIVER[1] * MID - v.cam * MID + 40;
  if (to < 0 || from > v.w) return;
  const x0 = Math.max(0, from);
  const x1 = Math.min(v.w, to);
  const top = 332;
  // The far bank, with the stadium on it.
  c.fillStyle = dim('#7d8f84', v.night, 0.75);
  c.fillRect(x0, top - 10, x1 - x0, 12);
  const sx = (from + to) / 2 + 180;
  c.save();
  c.translate(sx, top - 8);
  for (let i = -8; i < 8; i++) {
    c.fillStyle = dim(i % 2 === 0 ? '#d63a3a' : '#f3f3f3', v.night, 0.55);
    c.beginPath();
    c.moveTo(i * 14, 0);
    c.lineTo((i + 1) * 14, 0);
    c.lineTo((i + 1) * 15.5, -44);
    c.lineTo(i * 15.5, -44);
    c.closePath();
    c.fill();
  }
  c.strokeStyle = dim('#dfe4ea', v.night, 0.4);
  c.lineWidth = 2;
  c.beginPath();
  for (let i = -8; i <= 8; i += 2) {
    c.moveTo(i * 15.5, -44);
    c.lineTo(i * 16.5, -62);
  }
  c.moveTo(0, -44);
  c.lineTo(0, -96);
  c.stroke();
  c.restore();
  // A bridge further down.
  const bx = (from + to) / 2 - 520;
  c.fillStyle = dim('#8c8f98', v.night, 0.7);
  c.fillRect(bx - 260, top - 24, 520, 6);
  for (let i = -2; i <= 2; i++) {
    c.fillRect(bx + i * 110 - 6, top - 20, 12, 30);
    if (i < 2) {
      c.strokeStyle = dim('#8c8f98', v.night, 0.7);
      c.lineWidth = 4;
      c.beginPath();
      c.arc(bx + i * 110 + 55, top + 4, 52, Math.PI * 1.17, Math.PI * 1.83);
      c.stroke();
    }
  }
  for (const side of [-1, 1]) {
    c.fillRect(bx + side * 240 - 9, top - 62, 18, 62);
    c.beginPath();
    c.moveTo(bx + side * 240 - 11, top - 62);
    c.lineTo(bx + side * 240, top - 82);
    c.lineTo(bx + side * 240 + 11, top - 62);
    c.fill();
  }
  // Water.
  const g = c.createLinearGradient(0, top, 0, BASE);
  g.addColorStop(0, three('#a9c2d6', '#c99f8f', '#1c2853', v.night));
  g.addColorStop(1, three('#6f8fad', '#6f6f9f', '#101a3e', v.night));
  c.fillStyle = g;
  c.fillRect(x0, top, x1 - x0, BASE - top);
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  c.lineWidth = 1.5;
  c.beginPath();
  for (let i = 0; i < 26; i++) {
    const wx = from + hash(i + 400) * (to - from) + Math.sin(v.t * 0.7 + i) * 12;
    const wy = top + 8 + hash(i + 500) * (BASE - top - 14);
    if (wx < x0 || wx > x1 - 30) continue;
    c.moveTo(wx, wy);
    c.lineTo(wx + 14 + hash(i) * 22, wy);
  }
  c.stroke();
}

export function buildings(c: Ctx, v: View): void {
  river(c, v);
  const first = Math.floor((v.cam * MID) / SLOT) - 1;
  for (let i = first; i * SLOT - v.cam * MID < v.w + SLOT; i++) {
    const x = i * SLOT - v.cam * MID;
    const wx = (i * SLOT) / MID;
    if (wx < -400 || wx > 28100) continue;
    if (wx > RIVER[0] - 120 && wx < RIVER[1] + 60) continue;
    if (wx < 8500) {
      tenement(c, x, SLOT / 2, i * 2, v.night);
      tenement(c, x + SLOT / 2, SLOT / 2, i * 2 + 1, v.night);
    } else if (wx < RIVER[0]) townhouse(c, x, i, v.night);
    else if (hash(i + 77) < 0.42) blok(c, x, i, v.night);
    else tower(c, x, i, v.night);
  }
}

// ---- Things beside the lane: they move with it.

function column(c: Ctx, n: number): void {
  c.fillStyle = dim('#b9b1a6', n);
  c.fillRect(-26, -14, 52, 14);
  c.fillRect(-18, -40, 36, 26);
  c.fillStyle = dim('#c9a39a', n);
  c.fillRect(-6, -170, 12, 130);
  c.fillStyle = dim('#b9b1a6', n);
  c.fillRect(-10, -176, 20, 7);
  // The king, with a cross and a sabre.
  c.fillStyle = dim('#5d6b5a', n, 0.5);
  c.fillRect(-4, -200, 8, 24);
  c.beginPath();
  c.arc(0, -204, 4.5, 0, Math.PI * 2);
  c.fill();
  c.fillRect(6, -224, 2.5, 46);
  c.fillRect(1, -214, 12, 2.5);
  c.save();
  c.translate(-4, -192);
  c.rotate(-0.9);
  c.fillRect(-14, -1, 14, 2.5);
  c.restore();
}

function castle(c: Ctx, n: number): void {
  c.fillStyle = dim('#b85c44', n);
  c.fillRect(-210, -118, 420, 118);
  c.fillStyle = dim('#8e3f30', n);
  c.beginPath();
  c.moveTo(-216, -118);
  c.lineTo(-200, -142);
  c.lineTo(200, -142);
  c.lineTo(216, -118);
  c.closePath();
  c.fill();
  c.fillStyle = dim('#f4f7fb', n, 0.45);
  c.fillRect(-200, -145, 400, 5);
  windows(c, -200, -106, 400, 96, 13, 3, 4242, n, dim('#f2e7d5', n));
  // Clock tower with a copper top.
  c.fillStyle = dim('#b85c44', n);
  c.fillRect(-28, -214, 56, 214);
  c.fillStyle = dim('#f2e7d5', n);
  c.beginPath();
  c.arc(0, -180, 13, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#3a3a4a';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -180);
  c.lineTo(0, -190);
  c.moveTo(0, -180);
  c.lineTo(7, -177);
  c.stroke();
  c.fillStyle = dim('#5f9a86', n);
  c.beginPath();
  c.moveTo(-30, -214);
  c.quadraticCurveTo(-26, -246, 0, -252);
  c.quadraticCurveTo(26, -246, 30, -214);
  c.closePath();
  c.fill();
  c.fillRect(-8, -268, 16, 18);
  c.beginPath();
  c.moveTo(-10, -268);
  c.lineTo(0, -300);
  c.lineTo(10, -268);
  c.fill();
  c.fillStyle = dim('#5b4636', n);
  c.beginPath();
  c.roundRect(-14, -44, 28, 44, [14, 14, 0, 0]);
  c.fill();
}

function choinka(c: Ctx, n: number, t: number, h: number): void {
  c.fillStyle = dim('#6b4a2e', n);
  c.fillRect(-6, -16, 12, 16);
  for (let i = 0; i < 5; i++) {
    const y = -14 - (i * (h - 30)) / 5;
    const w = (h * 0.34 * (5.6 - i)) / 5.6;
    c.fillStyle = dim(i % 2 === 0 ? '#2f7d4b' : '#2a6f43', n, 0.5);
    c.beginPath();
    c.moveTo(-w, y);
    c.lineTo(0, y - (h - 30) / 5 - 26);
    c.lineTo(w, y);
    c.closePath();
    c.fill();
    c.fillStyle = dim('#f4f7fb', n, 0.3);
    c.beginPath();
    c.moveTo(-w * 0.5, y - 14);
    c.lineTo(0, y - (h - 30) / 5 - 26);
    c.lineTo(w * 0.4, y - 16);
    c.quadraticCurveTo(0, y - 24, -w * 0.5, y - 14);
    c.fill();
    for (let k = 0; k < 5; k++) {
      const on = Math.sin(t * 3 + i * 2 + k * 1.7) > -0.3;
      c.fillStyle = on ? pick(['#ffd34a', '#ff5a5a', '#5ac8ff', '#ff8ad0'], hash(i * 9 + k)) : '#555';
      c.beginPath();
      c.arc(-w * 0.8 + (k * w * 1.6) / 4, y - 4 - Math.abs(k - 2) * -1.5, 3, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.fillStyle = '#ffd34a';
  c.font = `${Math.round(h * 0.13)}px sans-serif`;
  c.textAlign = 'center';
  c.fillText('★', 0, -h + 6);
}

function palm(c: Ctx, n: number): void {
  c.strokeStyle = dim('#8a6a45', n);
  c.lineWidth = 10;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(10, -110, 2, -210);
  c.stroke();
  c.strokeStyle = dim('#6e5234', n);
  c.lineWidth = 1.5;
  for (let y = -14; y > -204; y -= 13) {
    c.beginPath();
    c.moveTo(-5 + y * -0.03, y);
    c.lineTo(8 + y * -0.03, y - 3);
    c.stroke();
  }
  c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.5 + (i - 4) * 0.42;
    const len = 78 - Math.abs(i - 4) * 4;
    const ex = 2 + Math.cos(a) * len;
    const ey = -212 + Math.sin(a) * len * 0.7 + Math.abs(i - 4) * 9;
    c.strokeStyle = dim(i % 2 === 0 ? '#3f8f4f' : '#357a45', n, 0.5);
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(2, -212);
    c.quadraticCurveTo(2 + Math.cos(a) * len * 0.6, -212 + Math.sin(a) * len - 4, ex, ey);
    c.stroke();
    c.strokeStyle = dim('#f4f7fb', n, 0.3);
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(2 + Math.cos(a) * len * 0.45, -214 + Math.sin(a) * len * 0.62);
    c.lineTo(2 + Math.cos(a) * len * 0.7, -214 + Math.sin(a) * len * 0.72 + Math.abs(i - 4) * 3);
    c.stroke();
  }
  // Somebody put a hat on it. Somebody always does.
  c.fillStyle = '#d23c3c';
  c.beginPath();
  c.moveTo(-10, -222);
  c.quadraticCurveTo(2, -256, 22, -238);
  c.lineTo(12, -222);
  c.closePath();
  c.fill();
  c.fillStyle = '#ffffff';
  c.fillRect(-12, -225, 26, 6);
  c.beginPath();
  c.arc(23, -237, 5, 0, Math.PI * 2);
  c.fill();
}

function syrenka(c: Ctx, n: number): void {
  c.fillStyle = dim('#a9a399', n);
  c.fillRect(-28, -46, 56, 46);
  c.fillRect(-34, -8, 68, 8);
  const bronze = dim('#4f8573', n, 0.5);
  c.fillStyle = bronze;
  c.strokeStyle = bronze;
  c.lineCap = 'round';
  // Tail, curled.
  c.lineWidth = 11;
  c.beginPath();
  c.moveTo(0, -78);
  c.bezierCurveTo(-28, -62, -30, -48, -8, -50);
  c.stroke();
  c.beginPath();
  c.moveTo(-8, -50);
  c.lineTo(8, -60);
  c.lineTo(6, -44);
  c.closePath();
  c.fill();
  // Body, head, shield, sword.
  c.lineWidth = 12;
  c.beginPath();
  c.moveTo(0, -78);
  c.lineTo(2, -104);
  c.stroke();
  c.beginPath();
  c.arc(3, -116, 7, 0, Math.PI * 2);
  c.fill();
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(2, -102);
  c.lineTo(16, -118);
  c.lineTo(18, -134);
  c.stroke();
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(18, -134);
  c.lineTo(8, -166);
  c.stroke();
  c.beginPath();
  c.arc(-14, -94, 13, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = dim('#6fa593', n, 0.5);
  c.beginPath();
  c.arc(-14, -94, 6, 0, Math.PI * 2);
  c.fill();
}

function rotunda(c: Ctx, n: number): void {
  c.fillStyle = dim('#9fc0d0', n, 0.75);
  c.fillRect(-100, -70, 200, 70);
  c.fillStyle = n > 0.4 ? 'rgba(255,224,150,0.7)' : 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 12; i++) c.fillRect(-96 + i * 16.4, -64, 11, 58);
  c.fillStyle = dim('#e9edf2', n, 0.45);
  c.beginPath();
  c.moveTo(-106, -70);
  for (let i = 0; i < 8; i++) {
    c.lineTo(-106 + i * 26.5 + 13, -92);
    c.lineTo(-106 + (i + 1) * 26.5, -70);
  }
  c.closePath();
  c.fill();
}

function zabka(c: Ctx, n: number): void {
  c.fillStyle = dim('#2a3a33', n, 0.4);
  c.fillRect(-58, -78, 116, 78);
  c.fillStyle = '#ffe2a0';
  c.globalAlpha = 0.55 + n * 0.45;
  c.fillRect(-52, -50, 68, 46);
  c.fillRect(22, -50, 30, 50);
  c.globalAlpha = 1;
  c.fillStyle = 'rgba(40,60,50,0.5)';
  for (let i = 0; i < 3; i++) c.fillRect(-48, -40 + i * 13, 60, 3);
  c.fillStyle = '#1f8a45';
  c.fillRect(-60, -84, 120, 28);
  c.fillStyle = '#ffffff';
  c.font = 'bold 17px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText('Żabka', 0, -62);
  c.fillStyle = dim('#f4f7fb', n, 0.3);
  rounded(c, -62, -90, 124, 7, 3);
  c.fill();
}

function streetSign(c: Ctx, name: string): void {
  c.font = 'bold 14px system-ui, sans-serif';
  const w = Math.max(96, c.measureText(name).width + 22);
  c.fillStyle = '#6d7482';
  c.fillRect(-2, -128, 4, 128);
  c.fillStyle = '#ffffff';
  rounded(c, -w / 2 - 2, -164, w + 4, 42, 4);
  c.fill();
  c.fillStyle = '#c8202f';
  c.fillRect(-w / 2, -162, w, 12);
  c.fillStyle = '#17479e';
  c.fillRect(-w / 2, -150, w, 26);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.fillText(name, 0, -132);
  c.font = 'bold 8px system-ui, sans-serif';
  c.fillText('ŚRÓDMIEŚCIE', 0, -153);
}

function finish(c: Ctx, t: number): void {
  c.fillStyle = '#4b5263';
  c.fillRect(-6, -190, 6, 190);
  c.fillStyle = '#ffffff';
  c.fillRect(-4, -190, 150, 44);
  c.fillStyle = '#1c2030';
  for (let i = 0; i < 15; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2 === 0) c.fillRect(-4 + i * 10, -190 + k * 8, 10, 8);
  c.fillStyle = '#c8202f';
  c.font = 'bold 22px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText('META', 71 + Math.sin(t * 3) * 1.5, -153);
}

const LAMP_GAP = 380;
const BULBS = ['#ffd34a', '#ff5a5a', '#5ac8ff', '#7be07b', '#ff8ad0'] as const;

export function street(c: Ctx, v: View): void {
  const n = v.night;
  // Pavement.
  c.fillStyle = dim('#cfd4dc', n);
  c.fillRect(0, BASE, v.w, 28);
  c.fillStyle = dim('#f4f7fb', n, 0.5);
  for (let i = Math.floor(v.cam / 90) - 1; i * 90 - v.cam < v.w + 90; i++) {
    ellipse(c, i * 90 - v.cam + hash(i) * 50, BASE + 4 + hash(i + 9) * 4, 26 + hash(i + 3) * 30, 5, 0);
    c.fill();
  }
  const at = (x: number, draw: () => void): void => {
    const sx = x - v.cam;
    if (sx < -460 || sx > v.w + 460) return;
    c.save();
    c.translate(sx, BASE + 6);
    draw();
    c.restore();
  };
  // Railing along the river.
  const r0 = Math.max(RIVER[0] + 200, v.cam - 40);
  const r1 = Math.min(RIVER[1] - 100, v.cam + v.w + 40);
  if (r1 > r0) {
    c.strokeStyle = dim('#5d6676', n);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(r0 - v.cam, BASE - 22);
    c.lineTo(r1 - v.cam, BASE - 22);
    for (let x = Math.ceil(r0 / 46) * 46; x < r1; x += 46) {
      c.moveTo(x - v.cam, BASE - 22);
      c.lineTo(x - v.cam, BASE + 4);
    }
    c.stroke();
  }
  at(1300, () => castle(c, n));
  at(600, () => column(c, n));
  at(1900, () => choinka(c, n, v.t, 190));
  at(14200, () => palm(c, n));
  at(17300, () => syrenka(c, n));
  at(25500, () => rotunda(c, n));
  at(ROUTE + 700, () => choinka(c, n, v.t, 230));
  ZABKAS.forEach((x) => at(x, () => zabka(c, n)));
  ZONES.forEach((z) => at(z.from + 260, () => streetSign(c, z.name)));
  at(ROUTE, () => finish(c, v.t));

  // Lamps, with Christmas lights strung between them.
  const first = Math.floor(v.cam / LAMP_GAP) - 1;
  for (let i = first; i * LAMP_GAP - v.cam < v.w + LAMP_GAP; i++) {
    const x = i * LAMP_GAP + 150 - v.cam;
    c.strokeStyle = 'rgba(40,50,70,0.6)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x, BASE - 150);
    c.quadraticCurveTo(x + LAMP_GAP / 2, BASE - 104, x + LAMP_GAP, BASE - 150);
    c.stroke();
    for (let k = 1; k < 12; k++) {
      const u = k / 12;
      const bx = x + LAMP_GAP * u;
      const by = BASE - 150 + 92 * u * (1 - u);
      const on = Math.sin(v.t * 2.5 + k * 1.3 + i) > -0.5;
      c.fillStyle = on ? (BULBS[(k + i * 3 + 100) % BULBS.length] as string) : '#566';
      c.beginPath();
      c.arc(bx, by + 2, 3, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = dim('#3d4556', n, 0.3);
    c.fillRect(x - 2.5, BASE - 168, 5, 176);
    c.fillRect(x - 2.5, BASE - 170, 26, 4);
    c.fillStyle = n > 0.3 ? '#ffe9a8' : '#e3e6ea';
    c.beginPath();
    c.arc(x + 22, BASE - 164, 6, 0, Math.PI * 2);
    c.fill();
    if (n > 0.3) {
      const g = c.createRadialGradient(x + 22, BASE - 164, 2, x + 22, BASE - 164, 70);
      g.addColorStop(0, `rgba(255,230,160,${0.4 * n})`);
      g.addColorStop(1, 'rgba(255,230,160,0)');
      c.fillStyle = g;
      c.fillRect(x - 50, BASE - 236, 144, 144);
    }
  }
}

export function lane(c: Ctx, v: View): void {
  const n = v.night;
  c.fillStyle = dim('#8a8f99', n);
  c.fillRect(0, BASE + 26, v.w, 4);
  c.fillStyle = dim('#b24a3c', n, 0.55);
  c.fillRect(0, BASE + 30, v.w, 68);
  c.fillStyle = dim('#f4f7fb', n, 0.35);
  c.fillRect(0, BASE + 30, v.w, 3);
  // Slush and bike signs slide past.
  for (let i = Math.floor(v.cam / 130) - 1; i * 130 - v.cam < v.w + 130; i++) {
    const x = i * 130 - v.cam + hash(i + 20) * 60;
    c.fillStyle = `rgba(244,247,251,${0.16 + hash(i + 21) * 0.2})`;
    ellipse(c, x, BASE + 44 + hash(i + 22) * 44, 22 + hash(i + 23) * 26, 3 + hash(i + 24) * 3);
    c.fill();
  }
  c.strokeStyle = 'rgba(255,255,255,0.55)';
  c.lineWidth = 2.5;
  for (let i = Math.floor(v.cam / 760) - 1; i * 760 - v.cam < v.w + 100; i++) {
    const x = i * 760 + 300 - v.cam;
    const y = BASE + 84;
    c.beginPath();
    c.ellipse(x - 13, y, 9, 4.5, 0, 0, Math.PI * 2);
    c.ellipse(x + 13, y, 9, 4.5, 0, 0, Math.PI * 2);
    c.moveTo(x - 13, y);
    c.lineTo(x - 3, y - 8);
    c.lineTo(x + 9, y - 8);
    c.lineTo(x + 13, y);
    c.moveTo(x - 3, y - 8);
    c.lineTo(x + 2, y);
    c.lineTo(x - 13, y);
    c.stroke();
  }
}

export function foreground(c: Ctx, v: View): void {
  const n = v.night;
  c.fillStyle = dim('#eef2f7', n, 0.5);
  c.fillRect(0, BASE + 98, v.w, H - BASE - 98);
  c.fillStyle = dim('#ffffff', n, 0.42);
  const cam = v.cam * 1.25;
  for (let i = Math.floor(cam / 150) - 1; i * 150 - cam < v.w + 200; i++) {
    ellipse(c, i * 150 - cam + hash(i + 60) * 60, BASE + 104 + hash(i + 61) * 8, 70 + hash(i + 62) * 50, 12 + hash(i + 63) * 8);
    c.fill();
  }
  // Red and white posts, close to the eye.
  for (let i = Math.floor(cam / 520) - 1; i * 520 - cam < v.w + 60; i++) {
    const x = i * 520 + 200 - cam;
    for (let k = 0; k < 4; k++) {
      c.fillStyle = dim(k % 2 === 0 ? '#d23c3c' : '#f3f3f3', n, 0.5);
      c.fillRect(x - 5, H - 10 - (k + 1) * 13, 10, 13);
    }
    c.fillStyle = dim('#ffffff', n, 0.42);
    ellipse(c, x, H - 63, 8, 4);
    c.fill();
  }
}

export const zoneAt = (x: number): string => {
  let name = (ZONES[0] as { name: string }).name;
  for (const z of ZONES) if (x >= z.from) name = z.name;
  return name;
};

export const nightAt = (x: number): number => clamp((x - 1500) / (ROUTE * 0.72), 0, 1);
