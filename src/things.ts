// What is on the bike lane: things to jump over, things to ride across, herring, and Babcia.
// Obstacles are drawn from their left edge, standing on y = 0.
import { type Ctx, ellipse, hash, rounded } from './util';

export type Kind = 'pigeons' | 'scooter' | 'snow' | 'barrier' | 'van' | 'tram';

export interface Spec {
  w: number;
  h: number;
  roof: boolean; // it can be landed on and ridden across
  from: number; // the first model version that meets it
}

export const SPECS: Record<Kind, Spec> = {
  pigeons: { w: 64, h: 18, roof: false, from: 0 },
  scooter: { w: 66, h: 26, roof: false, from: 0 },
  snow: { w: 72, h: 28, roof: false, from: 0 },
  barrier: { w: 56, h: 46, roof: false, from: 1 },
  van: { w: 170, h: 70, roof: true, from: 2 },
  tram: { w: 430, h: 96, roof: true, from: 3 },
};

export interface Obstacle extends Spec {
  kind: Kind;
  x: number;
  hit: number; // when it was hit, in seconds, or -1
  seed: number;
}

const INK = '#1c2030';

function pigeons(c: Ctx, o: Obstacle, t: number): void {
  for (let i = 0; i < 3; i++) {
    const gone = o.hit >= 0 ? t - o.hit : 0;
    const x = 12 + i * 20 + gone * (40 + i * 30);
    const y = -7 - gone * (170 + i * 40);
    const peck = o.hit >= 0 ? 0 : Math.max(0, Math.sin(t * 5 + i * 2.1 + o.seed)) * 5;
    c.fillStyle = i === 1 ? '#8b93a3' : '#767e8f';
    ellipse(c, x, y, 9, 6, -0.15);
    c.fill();
    if (o.hit >= 0) {
      c.fillStyle = '#aab1bf';
      ellipse(c, x - 2, y - 6 + Math.sin(t * 30 + i) * 6, 8, 3.5, 0.4);
      c.fill();
    }
    c.fillStyle = '#5f6f86';
    c.beginPath();
    c.arc(x + 7, y - 6 + peck, 4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f0a030';
    c.fillRect(x + 10, y - 6 + peck, 4, 2);
    c.fillStyle = '#7fd0a8';
    c.fillRect(x + 3, y - 4 + peck * 0.5, 4, 2);
    if (o.hit < 0) {
      c.fillStyle = '#e07a2a';
      c.fillRect(x - 2, -2, 1.5, 3);
      c.fillRect(x + 2, -2, 1.5, 3);
    }
  }
}

function scooter(c: Ctx): void {
  c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.fillStyle = '#2b2f3a';
  for (const x of [9, 52]) {
    c.beginPath();
    c.arc(x, -8, 7, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = '#8fdc3c';
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(12, -9);
  c.lineTo(46, -7);
  c.stroke();
  c.strokeStyle = '#3a3f4c';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(50, -10);
  c.lineTo(22, -22);
  c.stroke();
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(20, -16);
  c.lineTo(25, -27);
  c.stroke();
}

function snow(c: Ctx): void {
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(4, -22, 22, -34, 38, -28);
  c.bezierCurveTo(56, -30, 70, -14, 72, 0);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(150,175,215,0.5)';
  c.beginPath();
  c.moveTo(18, 0);
  c.bezierCurveTo(30, -12, 56, -14, 72, 0);
  c.closePath();
  c.fill();
  // Somebody left the shovel.
  c.strokeStyle = '#8a6a45';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(50, -18);
  c.lineTo(62, -50);
  c.stroke();
  c.fillStyle = '#c0453a';
  c.fillRect(57, -56, 10, 7);
}

function barrier(c: Ctx, t: number): void {
  c.strokeStyle = '#6d7482';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(8, 0);
  c.lineTo(10, -40);
  c.moveTo(48, 0);
  c.lineTo(46, -40);
  c.stroke();
  c.save();
  rounded(c, 1, -46, 54, 15, 2);
  c.clip();
  c.fillStyle = '#f3f3f3';
  c.fillRect(0, -48, 58, 20);
  c.fillStyle = '#d23c3c';
  for (let i = -1; i < 6; i++) {
    c.beginPath();
    c.moveTo(i * 13, -30);
    c.lineTo(i * 13 + 7, -30);
    c.lineTo(i * 13 + 16, -48);
    c.lineTo(i * 13 + 9, -48);
    c.fill();
  }
  c.restore();
  c.fillStyle = '#ffffff';
  c.fillRect(6, -29, 44, 19);
  c.strokeStyle = INK;
  c.lineWidth = 1;
  c.strokeRect(6, -29, 44, 19);
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.font = 'bold 9px system-ui, sans-serif';
  c.fillText('REMONT', 28, -20);
  c.font = '7px system-ui, sans-serif';
  c.fillText('do 2031', 28, -13);
  c.fillStyle = Math.sin(t * 6) > 0 ? '#ffc62e' : '#8a6a1a';
  c.beginPath();
  c.arc(10, -50, 4, 0, Math.PI * 2);
  c.fill();
}

function van(c: Ctx, t: number): void {
  c.fillStyle = '#f5f6f8';
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(4, -12);
  c.lineTo(4, -66);
  c.quadraticCurveTo(4, -70, 9, -70);
  c.lineTo(132, -70);
  c.quadraticCurveTo(140, -70, 146, -60);
  c.lineTo(158, -40);
  c.quadraticCurveTo(168, -36, 168, -28);
  c.lineTo(168, -12);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#9fc0d6';
  c.beginPath();
  c.moveTo(118, -62);
  c.lineTo(132, -62);
  c.lineTo(150, -40);
  c.lineTo(118, -40);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(112, -68);
  c.lineTo(112, -14);
  c.stroke();
  c.fillStyle = '#2a5db0';
  c.font = 'bold 15px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText('KURIER', 58, -42);
  c.font = '9px system-ui, sans-serif';
  c.fillStyle = '#5d6676';
  c.fillText('zaraz wracam', 58, -28);
  c.fillStyle = INK;
  for (const x of [34, 138]) {
    c.beginPath();
    c.arc(x, -11, 11, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#aab1bf';
    c.beginPath();
    c.arc(x, -11, 4.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = INK;
  }
  // Hazard lights. Five minutes, he said.
  c.fillStyle = Math.sin(t * 7) > 0 ? '#ffae1a' : '#8a5a10';
  c.fillRect(3, -34, 5, 9);
  c.fillRect(163, -32, 5, 7);
}

function tram(c: Ctx, o: Obstacle, t: number): void {
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.fillStyle = '#3a3f4c';
  for (const x of [50, 96, 334, 380]) {
    c.beginPath();
    c.arc(x, -8, 8, 0, Math.PI * 2);
    c.fill();
  }
  c.fillRect(30, -16, 90, 8);
  c.fillRect(310, -16, 90, 8);
  c.fillStyle = '#f2c230';
  c.beginPath();
  c.roundRect(2, -92, 426, 78, [14, 26, 6, 6]);
  c.fill();
  c.stroke();
  c.fillStyle = '#d23c3c';
  c.fillRect(3.5, -40, 423, 24);
  c.fillStyle = '#5d6676';
  c.fillRect(120, -96, 190, 5);
  // Windows, with the passengers who have been here a while.
  for (let i = 0; i < 7; i++) {
    const x = 16 + i * 57;
    c.fillStyle = '#cfe2ee';
    rounded(c, x, -82, 46, 34, 4);
    c.fill();
    c.stroke();
    if (hash(o.seed + i) < 0.6) {
      c.fillStyle = ['#e2b08c', '#c98f6a', '#f0c9a8'][i % 3] as string;
      c.beginPath();
      c.arc(x + 23, -60, 9, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = INK;
      c.fillRect(x + 18, -63, 3, 2);
      c.fillRect(x + 25, -63, 3, 2);
      c.beginPath();
      c.arc(x + 23, -52, 4, Math.PI * 1.15, Math.PI * 1.85);
      c.lineWidth = 1.5;
      c.stroke();
      c.lineWidth = 2.5;
      c.fillStyle = ['#7a4f8f', '#2f6f8f', '#8f4f4f'][i % 3] as string;
      c.fillRect(x + 12, -52, 22, 4);
    }
  }
  c.fillStyle = '#b53030';
  for (const x of [72, 186, 300]) c.fillRect(x - 1.5, -84, 3, 68);
  // The display.
  c.fillStyle = '#14161c';
  rounded(c, 330, -90, 92, 7, 2);
  c.fill();
  c.fillStyle = '#14161c';
  rounded(c, 150, -34, 130, 13, 2);
  c.fill();
  c.fillStyle = Math.sin(t * 4) > -0.6 ? '#ffae1a' : '#5a3d08';
  c.font = 'bold 10px ui-monospace, monospace';
  c.textAlign = 'center';
  c.fillText('17  AWARIA  +40 min', 215, -24);
  c.fillStyle = '#fff3c4';
  c.beginPath();
  c.arc(424, -24, 4, 0, Math.PI * 2);
  c.fill();
}

export function drawObstacle(c: Ctx, o: Obstacle, t: number): void {
  c.save();
  if (o.hit >= 0 && o.kind !== 'pigeons') {
    // Knocked: it leans and fades a little, and stops counting.
    c.globalAlpha = 0.55;
    if (!o.roof) {
      c.translate(o.w / 2, 0);
      c.rotate(Math.min(0.5, (t - o.hit) * 3));
      c.translate(-o.w / 2, 0);
    }
  }
  if (o.kind === 'pigeons') pigeons(c, o, t);
  else if (o.kind === 'scooter') scooter(c);
  else if (o.kind === 'snow') snow(c);
  else if (o.kind === 'barrier') barrier(c, t);
  else if (o.kind === 'van') van(c, t);
  else tram(c, o, t);
  c.restore();
}

export function drawHerring(c: Ctx, t: number, seed: number): void {
  c.save();
  c.rotate(Math.sin(t * 5 + seed) * 0.25);
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  c.arc(0, 0, 17, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.fillStyle = '#8fb4cc';
  c.beginPath();
  c.moveTo(-9, 0);
  c.lineTo(-17, -6);
  c.lineTo(-17, 6);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#c9dbe6';
  ellipse(c, 1, 0, 12, 5.5);
  c.fill();
  c.stroke();
  c.fillStyle = '#5f86a6';
  c.beginPath();
  c.ellipse(1, 0, 12, 5.5, 0, Math.PI * 1.05, Math.PI * 1.95);
  c.closePath();
  c.fill();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(8, -1, 1.3, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

export function drawKanapka(c: Ctx, t: number): void {
  c.save();
  c.translate(0, Math.sin(t * 3) * 3);
  c.fillStyle = 'rgba(255,225,120,0.4)';
  c.beginPath();
  c.arc(0, 0, 24 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.fillStyle = '#c98f4e';
  rounded(c, -15, -11, 30, 24, 6);
  c.fill();
  c.stroke();
  c.fillStyle = '#f0d9a8';
  rounded(c, -12, -8, 24, 18, 4);
  c.fill();
  // Yellow cheese hanging over the edge, one slice of tomato.
  c.fillStyle = '#ffd23f';
  c.beginPath();
  c.moveTo(-17, -6);
  c.lineTo(11, -9);
  c.lineTo(18, 8);
  c.lineTo(-9, 10);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#e0452e';
  c.beginPath();
  c.arc(3, -1, 6.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#f6a08c';
  c.beginPath();
  c.arc(3, -1, 2.6, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// Babcia, on the pavement, with her trolley. Drawn from her feet.
export function drawBabcia(c: Ctx, t: number, gave: boolean): void {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  // Trolley.
  c.fillStyle = '#3d6a8a';
  rounded(c, -44, -44, 22, 34, 4);
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.5)';
  c.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    c.beginPath();
    c.moveTo(-44, -44 + i * 8.5);
    c.lineTo(-22, -44 + i * 8.5);
    c.moveTo(-44 + i * 5.5, -44);
    c.lineTo(-44 + i * 5.5, -10);
    c.stroke();
  }
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-24, -44);
  c.lineTo(-16, -58);
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(-33, -6, 5, 0, Math.PI * 2);
  c.fill();
  // Boots, coat.
  c.fillRect(-9, -6, 8, 6);
  c.fillRect(2, -6, 8, 6);
  c.fillStyle = '#7a4f8f';
  c.beginPath();
  c.moveTo(-10, -62);
  c.lineTo(10, -62);
  c.lineTo(15, -8);
  c.lineTo(-15, -8);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#5d3a70';
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(0, -52 + i * 11, 1.6, 0, Math.PI * 2);
    c.fill();
  }
  // The arm that holds out the kanapka, or waves after.
  const wave = gave ? Math.sin(t * 9) * 5 : 0;
  c.strokeStyle = '#7a4f8f';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(7, -56);
  if (gave) c.lineTo(22 + wave, -72);
  else c.lineTo(24, -50);
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.fillStyle = '#f0c9a8';
  c.beginPath();
  c.arc(gave ? 24 + wave : 27, gave ? -75 : -50, 3.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // Head and headscarf.
  c.beginPath();
  c.arc(1, -72, 10, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#d23c3c';
  c.beginPath();
  c.moveTo(-10, -70);
  c.quadraticCurveTo(-12, -86, 2, -85);
  c.quadraticCurveTo(13, -84, 11, -76);
  c.quadraticCurveTo(0, -82, -6, -66);
  c.lineTo(-11, -58);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#ffffff';
  for (const [x, y] of [
    [-5, -79],
    [2, -82],
    [-8, -70],
  ] as const) {
    c.beginPath();
    c.arc(x, y, 1.3, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = INK;
  c.beginPath();
  c.arc(5, -73, 1.3, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(5.5, -73, 4, 0, Math.PI * 2);
  c.lineWidth = 1;
  c.stroke();
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(6, -67, 3, 0.2, Math.PI * 0.8);
  c.stroke();
}

// A speech bubble whose tail points down at (0, 0).
export function bubble(c: Ctx, text: string, alpha = 1): void {
  c.save();
  c.globalAlpha = alpha;
  c.font = 'bold 14px system-ui, sans-serif';
  const w = c.measureText(text).width + 22;
  c.fillStyle = '#ffffff';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-w / 2, -44, w, 30, 10);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-7, -15);
  c.lineTo(0, 0);
  c.lineTo(7, -15);
  c.fill();
  c.beginPath();
  c.moveTo(-7, -14);
  c.lineTo(0, 0);
  c.lineTo(7, -14);
  c.stroke();
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.fillText(text, 0, -24);
  c.restore();
}
