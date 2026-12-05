// Ride the Pelican Benchmark: a pelican on a bike, drawn by a small model, rides through Warszawa.
// Herring is training data. Enough of it and a better model redraws the pelican. A crash is a regression.
import './style.css';
import * as audio from './audio';
import * as city from './city';
import { drawPelican, drawReindeer } from './riders';
import { type Kind, type Obstacle, SPECS, bubble, drawBabcia, drawHerring, drawKanapka, drawObstacle } from './things';
import { type Ctx, clamp, hash, lerp, pick, rounded } from './util';

const { H, LANE, ROUTE, BASE } = city;

interface Model {
  name: string;
  note: string; // what the new version brings
  speed: number; // px per second
  need: number; // herring to reach the next version
  verdict: string;
}

const MODELS: readonly Model[] = [
  { name: 'pelican-nano-0.1b', note: 'Square wheels. It did its best.', speed: 235, need: 6, verdict: 'Square wheels the whole way. Respect.' },
  { name: 'pelican-mini', note: 'The wheels are round now.', speed: 290, need: 18, verdict: 'Round wheels, and legs that never reached the pedals. It coasted on belief.' },
  { name: 'pelican-base', note: 'It found the chain. Faster. Vans appear.', speed: 340, need: 26, verdict: 'A bicycle that works. Nobody expected that.' },
  { name: 'pelican-large', note: 'It has a pouch. Herring nearby gets scooped.', speed: 372, need: 34, verdict: 'It arrived with a pouch full of herring.' },
  { name: 'pelican-xl', note: 'It remembered it is a bird. Hold to glide, tap in the air to flap.', speed: 402, need: 44, verdict: 'It flew some of the way. The judges allow it.' },
  { name: 'pelican-ultra-thinking', note: 'It thinks before every obstacle. It also wears a hat.', speed: 432, need: Infinity, verdict: 'State of the art. It wore a hat, so Babcia approves.' },
];
const TOP = MODELS.length - 1;
const model = (lvl: number): Model => MODELS[clamp(lvl, 0, TOP)] as Model;

const GRAVITY = 1900;
const JUMP = 700;
const FLAP = 520;
const GLIDE = 105; // the fastest it sinks with the wings out
const HIT = 18; // half the width that counts for a collision

const el = <T extends HTMLElement>(id: string): T => {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`Missing #${id} in index.html`);
  return found as T;
};
const canvas = el<HTMLCanvasElement>('game');
const stage = el<HTMLDivElement>('stage');
const ctx = canvas.getContext('2d') as Ctx;
const params = new URLSearchParams(location.search);
const BOT = params.has('bot');

// ---- The view: 540 units tall, as wide as the window allows.
let W = 960;
function fit(): void {
  const availW = Math.min(window.innerWidth, 1500);
  const availH = Math.max(240, window.innerHeight - 46 - el('foot').offsetHeight);
  const aspect = clamp(availW / availH, 1.05, 2.15);
  const cssH = Math.min(availH, availW / aspect);
  const cssW = cssH * aspect;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.round(H * aspect);
  canvas.style.width = `${Math.floor(cssW)}px`;
  canvas.style.height = `${Math.floor(cssH)}px`;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
}

// ---- State.
type Mode = 'intro' | 'ride' | 'done';
let mode: Mode = 'intro';
let clock = 0; // seconds of the ride
let real = 0; // seconds since the page opened, for animation
let slow = 1;
let thinking = false;
let holding = false;
let shake = 0;
let finishedAt = -1;

const p = { x: 0, y: 0, vy: 0, level: 0, fish: 0, speed: 0, wheel: 0, stun: 0, safe: 0, grounded: true, air: 0, jumped: false, flapped: false, flap: 0, buffer: 0, full: 0, quarter: 0 };
const deer = { x: 150, y: 0, speed: 0, wheel: 0, say: '', sayFor: 0, ahead: true, quiet: 0, time: -1 };
const stats = { herring: 0, regressions: 0, kanapki: 0, streak: 0, best: 0 };

interface Fish {
  x: number;
  y: number; // height above the lane
  seed: number;
  kanapka: boolean;
  got: boolean;
}
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  colour: string;
  text?: string;
}
let obstacles: Obstacle[] = [];
let fishes: Fish[] = [];
let bits: Bit[] = [];
let nextSpawn = 0;
let lastKind: Kind | null = null;
let banner: { head: string; name: string; note: string; good: boolean; at: number } | null = null;

const BABCIA_SAYS = ['Eat something!', 'You are so thin!', 'Take it. For strength.', 'Where is your hat?'] as const;
const babcias = [5200, 11800, 19300, 24300].map((x, i) => ({ x, say: BABCIA_SAYS[i] as string, gave: false }));

const DEER_PASSES = ['On your left.', 'One wheel is plenty.', 'I am the Christmas benchmark.', 'See you at the Palace.'] as const;
const DEER_PASSED = ['Show-off.', 'That is not even a real pelican.', 'Overfitted!', 'Wait for me at Żabka.'] as const;

const flakes = Array.from({ length: 110 }, (_, i) => ({ x: hash(i) * 1300, y: hash(i + 200) * H, r: 1 + hash(i + 400) * 2.2, v: 40 + hash(i + 600) * 70 }));

function reset(): void {
  const lvl = clamp(Number(params.get('level') ?? 0) || 0, 0, TOP);
  const at = clamp(Number(params.get('at') ?? 0) || 0, 0, ROUTE - 1500);
  Object.assign(p, { x: at, y: 0, vy: 0, level: lvl, fish: 0, speed: 0, wheel: 0, stun: 0, safe: 0, grounded: true, air: 0, jumped: false, flapped: false, flap: 0, buffer: 0, full: 0, quarter: 0 });
  Object.assign(deer, { x: at + 150, y: 0, speed: 0, wheel: 0, say: '', sayFor: 0, ahead: true, quiet: 0, time: -1 });
  Object.assign(stats, { herring: 0, regressions: 0, kanapki: 0, streak: 0 });
  obstacles = [];
  bits = [];
  fishes = babcias.filter((b) => b.x > at + 400).map((b) => ({ x: b.x + 46, y: 46, seed: 0, kanapka: true, got: false }));
  babcias.forEach((b) => (b.gave = false));
  nextSpawn = at + 950;
  lastKind = null;
  banner = null;
  clock = 0;
  slow = 1;
  finishedAt = -1;
}

// ---- Putting things on the lane, a screen ahead of the pelican.
function spawn(): void {
  while (nextSpawn < p.x + W + 500 && nextSpawn < ROUTE - 900) {
    const pool = (Object.keys(SPECS) as Kind[]).filter((k) => SPECS[k].from <= p.level);
    let kind = pick(pool, Math.random());
    if (kind === lastKind || (kind === 'tram' && Math.random() < 0.4)) kind = pick(pool, Math.random());
    lastKind = kind;
    const spec = SPECS[kind];
    let x = nextSpawn;
    for (const b of babcias) if (x + spec.w > b.x - 280 && x < b.x + 300) x = b.x + 300;
    obstacles.push({ kind, ...spec, x, hit: -1, seed: Math.floor(Math.random() * 1000) });
    const fish = (fx: number, fy: number): void => void fishes.push({ x: fx, y: fy, seed: fx, kanapka: false, got: false });
    if (spec.roof) {
      for (let fx = x + 34; fx < x + spec.w - 10; fx += 58) fish(fx, spec.h + 40);
      if (kind === 'tram') for (let k = 0; k < 3; k++) fish(x + spec.w / 2 - 54 + k * 54, spec.h + 150 + (k === 1 ? 22 : 0));
    } else {
      for (let k = 0; k < 3; k++) fish(x + spec.w / 2 + (k - 1) * 52, spec.h + 60 + (k === 1 ? 22 : 0));
    }
    const gap = model(p.level).speed * (1.3 + Math.random() * 0.9);
    const count = clamp(Math.floor((gap - 260) / 64), 0, 5);
    const high = p.level >= 4 && Math.random() < 0.4;
    for (let k = 0; k < count; k++) fish(x + spec.w + 150 + k * 60, high ? 292 : 36);
    nextSpawn = x + spec.w + gap;
  }
}

function puff(x: number, y: number, n: number, colours: readonly string[], speed: number, size: number): void {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.6);
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + speed * 0.4, life: 0.5 + Math.random() * 0.6, size: size * (0.6 + Math.random() * 0.8), colour: pick(colours, Math.random()) });
  }
}

const label = (x: number, y: number, text: string, colour: string): void => void bits.push({ x, y, vx: 0, vy: 60, life: 1.1, size: 16, colour, text });

function announce(good: boolean): void {
  const m = model(p.level);
  banner = { head: good ? 'NEW MODEL' : 'REGRESSION', name: m.name, note: good ? m.note : 'Rolled back. The herring is gone too.', good, at: real };
}

function gain(n: number): void {
  p.fish += n;
  stats.herring += n;
  while (p.level < TOP && p.fish >= model(p.level).need) {
    p.fish -= model(p.level).need;
    p.level++;
    announce(true);
    audio.upgrade();
    puff(p.x, p.y + 60, 26, ['#ffd34a', '#ffffff', '#5ac8ff', '#ff8ad0'], 260, 5);
  }
}

function crash(o: Obstacle): void {
  o.hit = real;
  p.stun = 0.75;
  p.safe = 1.7;
  p.vy = 300;
  p.grounded = false;
  p.jumped = true;
  stats.streak = 0;
  shake = 0.3;
  audio.crash();
  puff(p.x + 10, p.y + 70, 16, ['#ffffff', '#e8ebf2', '#f7c744'], 240, 6);
  // On square wheels a crash costs time only: the herring stays.
  if (p.level > 0) {
    p.fish = 0;
    p.level--;
    stats.regressions++;
    announce(false);
    audio.regress();
  } else label(p.x, p.y + 150, 'It cannot get any worse.', '#ffffff');
}

function press(): void {
  audio.unlock();
  holding = true;
  if (mode !== 'ride') return;
  if (!p.grounded && p.air > 0.1 && p.level >= 4 && !p.flapped && p.stun <= 0) {
    p.vy = FLAP;
    p.flapped = true;
    p.flap = 0.35;
    audio.flap();
    puff(p.x - 20, p.y + 70, 5, ['#ffffff', '#e8ebf2'], 120, 5);
  } else p.buffer = 0.14;
}

const release = (): void => {
  holding = false;
};

// Plays by itself with ?bot, for testing and for the preview picture.
function bot(): void {
  let want = false;
  for (const o of obstacles) {
    const d = o.x - HIT - p.x;
    if (o.hit < 0 && d > 0 && d < p.speed * (o.roof ? 0.26 : 0.1 + o.h / 400) + 6) want = true;
  }
  if (want && p.grounded && !holding) press();
  else if (!want && holding) release();
}

function update(dt: number): void {
  real += dt;
  shake = Math.max(0, shake - dt);
  if (mode === 'intro') return;
  if (BOT && mode === 'ride') bot();

  thinking = false;
  if (mode === 'ride' && p.level >= TOP) for (const o of obstacles) if (o.hit < 0 && o.x - p.x > 10 && o.x - p.x < 250) thinking = true;
  slow = lerp(slow, thinking ? 0.55 : 1, Math.min(1, dt * 8));
  const g = dt * slow;
  if (mode === 'ride') clock += g;
  spawn();

  // The pelican.
  const m = model(p.level);
  const target = mode === 'done' ? (p.x > ROUTE + 330 ? 0 : 170) : p.stun > 0 ? 40 : m.speed;
  p.speed += (target - p.speed) * Math.min(1, g * (p.stun > 0 || mode === 'done' ? 6 : 2.6));
  p.x += p.speed * g;
  p.wheel += (p.speed * g) / 20;
  p.stun -= g;
  p.safe -= g;
  p.buffer -= g;
  p.flap -= g;
  p.full = Math.max(0, p.full - g * 1.6);

  let floor = 0;
  for (const o of obstacles) {
    if (o.hit >= 0 || p.x <= o.x - HIT || p.x >= o.x + o.w + HIT) continue;
    if (o.roof && p.y >= o.h - 12) floor = Math.max(floor, o.h);
    else if (p.y < o.h - 8) {
      if (p.safe > 0 || mode !== 'ride') o.hit = real;
      else crash(o);
    }
  }
  if (!p.grounded || p.y > floor) {
    p.grounded = false;
    p.air += g;
    p.vy -= GRAVITY * g;
    if (p.level >= 4 && holding && p.stun <= 0 && p.vy < -GLIDE) p.vy = -GLIDE;
    p.y += p.vy * g;
  }
  if (p.y <= floor && p.vy <= 0) {
    p.y = floor;
    p.vy = 0;
    p.grounded = true;
    p.air = 0;
    p.jumped = false;
    p.flapped = false;
  }
  if (p.buffer > 0 && p.stun <= 0 && mode === 'ride' && (p.grounded || (p.air < 0.1 && !p.jumped))) {
    p.vy = JUMP;
    p.grounded = false;
    p.jumped = true;
    p.buffer = 0;
    audio.jump();
  }
  if (p.level === 0 && p.grounded) {
    const quarter = Math.floor(p.wheel / (Math.PI / 2));
    if (quarter !== p.quarter) {
      p.quarter = quarter;
      if (p.speed > 60) audio.clack();
    }
  }

  // Herring, and the kanapka from Babcia.
  const cx = p.x + 10;
  const cy = p.y + 60;
  for (const f of fishes) {
    if (f.got) continue;
    const dx = f.x - cx;
    const dy = f.y - cy;
    if (p.level >= 3 && !f.kanapka && mode === 'ride') {
      const d = Math.hypot(dx, dy);
      if (d < 175 && dx > -70 && d > 1) {
        f.x -= (dx / d) * 560 * g;
        f.y -= (dy / d) * 560 * g;
      }
    }
    if (Math.abs(dx) < 44 && Math.abs(dy) < 62 && mode === 'ride') {
      f.got = true;
      p.full = 1;
      stats.streak++;
      if (f.kanapka) {
        stats.kanapki++;
        const b = babcias.find((k) => Math.abs(k.x - f.x) < 200);
        if (b !== undefined) b.gave = true;
        audio.snack();
        label(f.x, f.y + 40, '+5 kanapka', '#ffe27a');
        gain(5);
      } else {
        audio.herring(stats.streak);
        puff(f.x, f.y, 4, ['#ffffff', '#c9dbe6'], 90, 3);
        gain(1);
      }
    }
  }
  fishes = fishes.filter((f) => !f.got && f.x > p.x - 700);
  obstacles = obstacles.filter((o) => o.x + o.w > p.x - 900);

  // The reindeer keeps close: slower when it is far ahead, faster when it is behind.
  const wantSpeed = deer.x >= ROUTE + (deer.time >= 0 && (finishedAt < 0 || deer.time < finishedAt) ? 520 : 150) ? 0 : 322 + clamp((p.x - deer.x) / 500, -1, 1.2) * 55;
  deer.speed += (wantSpeed - deer.speed) * Math.min(1, g * 2.2);
  deer.x += deer.speed * g;
  deer.wheel += (deer.speed * g) / 18;
  let hop = 0;
  for (const o of obstacles) if (deer.x > o.x - 50 && deer.x < o.x + o.w + 44) hop = Math.max(hop, o.h + 14);
  deer.y += (hop - deer.y) * Math.min(1, g * 11);
  if (deer.time < 0 && deer.x >= ROUTE) deer.time = clock;
  deer.sayFor -= g;
  deer.quiet -= g;
  const ahead = deer.x > p.x;
  if (ahead !== deer.ahead && mode === 'ride') {
    deer.ahead = ahead;
    if (deer.quiet <= 0 && clock > 2) {
      deer.say = ahead ? (p.level === 0 ? 'Square wheels. Bold.' : pick(DEER_PASSES, Math.random())) : pick(DEER_PASSED, Math.random());
      deer.sayFor = 2.4;
      deer.quiet = 5;
      audio.bells();
    }
  }

  for (const b of bits) {
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.text === undefined) b.vy -= 500 * dt;
  }
  bits = bits.filter((b) => b.life > 0);

  if (mode === 'ride' && p.x >= ROUTE) arrive();
  if (mode === 'done' && Math.random() < dt * 14) puff(ROUTE + Math.random() * 400 - 50, 260 + Math.random() * 120, 3, ['#ffd34a', '#ff5a5a', '#5ac8ff', '#7be07b', '#ff8ad0'], 160, 5);
}

// ---- Drawing.
function hud(): void {
  const c = ctx;
  const m = model(p.level);
  c.save();
  c.fillStyle = 'rgba(13,19,48,0.78)';
  rounded(c, 12, 12, 272, 64, 10);
  c.fill();
  c.fillStyle = '#ffffff';
  c.textAlign = 'left';
  c.font = 'bold 15px ui-monospace, Menlo, monospace';
  c.fillText(m.name, 24, 34);
  c.fillStyle = 'rgba(255,255,255,0.2)';
  rounded(c, 24, 43, 130, 9, 4.5);
  c.fill();
  const part = p.level >= TOP ? 1 : clamp(p.fish / m.need, 0, 1);
  if (part > 0) {
    c.fillStyle = p.level >= TOP ? '#7be07b' : '#8fd3ff';
    rounded(c, 24, 43, Math.max(9, 130 * part), 9, 4.5);
    c.fill();
  }
  c.font = '12px ui-monospace, Menlo, monospace';
  c.fillStyle = '#cfd8ee';
  c.fillText(p.level >= TOP ? 'state of the art' : `${p.fish}/${m.need} herring`, 162, 52);
  const zabkas = city.ZABKAS.filter((x) => x < p.x).length;
  c.fillText(`Żabka count: ${zabkas}`, 24, 68);

  // The route: Plac Zamkowy on the left, the Palace on the right.
  const tw = Math.min(330, W - 340);
  const tx = W - tw - 28;
  if (tw > 120) {
    const progress = clamp(p.x / ROUTE, 0, 1);
    c.fillStyle = 'rgba(13,19,48,0.78)';
    rounded(c, tx - 16, 12, tw + 34, 50, 10);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.35)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(tx, 32);
    c.lineTo(tx + tw, 32);
    c.stroke();
    c.fillStyle = '#e8d9b8';
    c.beginPath();
    c.moveTo(tx + tw - 7, 34);
    c.lineTo(tx + tw - 7, 24);
    c.lineTo(tx + tw - 2, 24);
    c.lineTo(tx + tw, 12);
    c.lineTo(tx + tw + 2, 24);
    c.lineTo(tx + tw + 7, 24);
    c.lineTo(tx + tw + 7, 34);
    c.fill();
    const dx = tx + clamp(deer.x / ROUTE, 0, 1) * tw;
    c.fillStyle = '#96603a';
    c.beginPath();
    c.arc(dx, 32, 5.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ff3b3b';
    c.beginPath();
    c.arc(dx + 4, 31, 2.2, 0, Math.PI * 2);
    c.fill();
    const px = tx + progress * tw;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(px, 32, 6.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f2a01f';
    c.beginPath();
    c.moveTo(px + 4, 29);
    c.lineTo(px + 14, 32);
    c.lineTo(px + 4, 34);
    c.fill();
    const minutes = 14 * 60 + 48 + Math.floor(progress * 54);
    c.fillStyle = '#cfd8ee';
    c.font = '12px ui-monospace, Menlo, monospace';
    c.textAlign = 'left';
    c.fillText(`${city.zoneAt(p.x)} · ${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`, tx - 4, 54);
  }

  if (banner !== null) {
    const age = real - banner.at;
    if (age > 3) banner = null;
    else {
      const slide = Math.min(1, age * 6) * Math.min(1, (3 - age) * 4);
      c.globalAlpha = slide;
      c.font = 'bold 26px ui-monospace, Menlo, monospace';
      const bw = Math.min(W - 24, Math.max(c.measureText(banner.name).width, 330) + 44);
      const by = 96 + (1 - slide) * -20;
      c.fillStyle = banner.good ? 'rgba(15,60,40,0.92)' : 'rgba(110,20,30,0.92)';
      rounded(c, W / 2 - bw / 2, by, bw, 86, 12);
      c.fill();
      c.strokeStyle = banner.good ? '#7be07b' : '#ff8a8a';
      c.lineWidth = 2.5;
      c.stroke();
      c.textAlign = 'center';
      c.fillStyle = banner.good ? '#7be07b' : '#ff8a8a';
      c.font = 'bold 12px ui-monospace, Menlo, monospace';
      c.fillText(banner.head, W / 2, by + 20);
      c.fillStyle = '#ffffff';
      c.font = 'bold 26px ui-monospace, Menlo, monospace';
      c.fillText(banner.name, W / 2, by + 48);
      c.font = '13px system-ui, sans-serif';
      c.fillText(banner.note, W / 2, by + 70, bw - 20);
      c.globalAlpha = 1;
    }
  }
  if (mode === 'ride' && clock < 6 && stats.herring === 0 && p.x < 900) {
    c.textAlign = 'center';
    c.font = 'bold 15px system-ui, sans-serif';
    c.fillStyle = 'rgba(13,19,48,0.78)';
    rounded(c, W / 2 - 130, H - 44, 260, 30, 15);
    c.fill();
    c.fillStyle = '#ffffff';
    c.fillText('Space, ↑ or tap to jump', W / 2, H - 24);
  }
  c.restore();
}

function draw(): void {
  const c = ctx;
  const k = canvas.width / W;
  c.setTransform(k, 0, 0, k, 0, 0);
  const cam = p.x - W * 0.24;
  const progress = clamp(p.x / ROUTE, 0, 1);
  const v: city.View = { w: W, cam, night: city.nightAt(p.x), t: real };
  city.sky(c, v);
  city.skyline(c, v);
  city.pkin(c, v, progress);
  city.buildings(c, v);

  c.save();
  if (shake > 0) c.translate((Math.random() - 0.5) * shake * 26, (Math.random() - 0.5) * shake * 26);
  city.street(c, v);
  for (const b of babcias) {
    const sx = b.x - cam;
    if (sx < -120 || sx > W + 120) continue;
    c.save();
    c.translate(sx, BASE + 22);
    drawBabcia(c, real, b.gave);
    if (!b.gave && sx < W * 0.9) {
      c.translate(4, -92);
      // By the last version the pelican has a hat, and she has noticed.
      bubble(c, b.say === 'Where is your hat?' && p.level >= TOP ? 'Good. A hat.' : b.say);
    }
    c.restore();
  }
  city.lane(c, v);

  for (const o of obstacles) {
    const sx = o.x - cam;
    if (sx > W + 20 || sx + o.w < -20) continue;
    c.save();
    c.translate(sx, LANE + 4);
    drawObstacle(c, o, real);
    c.restore();
  }
  for (const f of fishes) {
    const sx = f.x - cam;
    if (sx < -30 || sx > W + 30) continue;
    c.save();
    c.translate(sx, LANE - f.y);
    if (f.kanapka) drawKanapka(c, real);
    else drawHerring(c, real, f.seed);
    c.restore();
  }

  const shadow = (sx: number, height: number): void => {
    c.fillStyle = `rgba(13,19,48,${0.28 * clamp(1 - height / 260, 0.25, 1)})`;
    c.beginPath();
    c.ellipse(sx, LANE + 5, 46 * clamp(1 - height / 400, 0.5, 1), 6, 0, 0, Math.PI * 2);
    c.fill();
  };
  const dsx = deer.x - cam;
  if (dsx > -80 && dsx < W + 80) {
    if (deer.y < 4) shadow(dsx, 0);
    c.save();
    c.translate(dsx, LANE + 2 - deer.y);
    c.scale(0.92, 0.92);
    drawReindeer(c, deer.wheel, real);
    c.restore();
    if (deer.sayFor > 0) {
      c.save();
      c.translate(clamp(dsx, 90, W - 90), LANE - deer.y - 150);
      bubble(c, deer.say, Math.min(1, deer.sayFor * 3));
      c.restore();
    }
  }

  // The pelican.
  const px = p.x - cam;
  if (p.y < 4) shadow(px, 0);
  else if (p.y < 60 || !obstacles.some((o) => o.roof && o.hit < 0 && p.x > o.x - HIT && p.x < o.x + o.w + HIT)) shadow(px, p.y);
  c.save();
  c.translate(px, LANE + 2 - p.y);
  if (p.stun > 0) {
    c.translate(0, -55);
    c.rotate((1 - p.stun / 0.75) * -Math.PI * 2);
    c.translate(0, 55);
  } else if (!p.grounded) c.rotate(clamp(-p.vy / 2600, -0.2, 0.22));
  if (p.safe > 0 && p.stun <= 0 && Math.floor(real * 12) % 2 === 0) c.globalAlpha = 0.45;
  drawPelican(c, p.level, { wheel: p.wheel, wings: !p.grounded && p.level >= 4, flapping: p.flap > 0, t: real, full: p.full });
  c.restore();
  if (thinking) {
    c.save();
    c.translate(px + 26, LANE - p.y - 150);
    bubble(c, `thinking${'.'.repeat(1 + (Math.floor(real * 4) % 3))}`);
    c.restore();
  }

  for (const b of bits) {
    const sx = b.x - cam;
    c.globalAlpha = clamp(b.life * 2.5, 0, 1);
    c.fillStyle = b.colour;
    if (b.text !== undefined) {
      c.font = `bold ${b.size}px system-ui, sans-serif`;
      c.textAlign = 'center';
      c.strokeStyle = 'rgba(13,19,48,0.8)';
      c.lineWidth = 4;
      c.strokeText(b.text, sx, LANE - b.y);
      c.fillText(b.text, sx, LANE - b.y);
    } else c.fillRect(sx - b.size / 2, LANE - b.y - b.size / 2, b.size, b.size);
  }
  c.globalAlpha = 1;
  city.foreground(c, v);
  c.restore();

  // Snow.
  c.fillStyle = 'rgba(255,255,255,0.85)';
  for (const f of flakes) {
    const fx = (((f.x - cam * 0.35 - real * 20) % (W + 40)) + W + 40) % (W + 40) - 20;
    const fy = (f.y + real * f.v) % H;
    c.beginPath();
    c.arc(fx + Math.sin(real * 1.3 + f.r * 9) * 6, fy, f.r, 0, Math.PI * 2);
    c.fill();
  }
  if (mode !== 'intro') hud();
}

// ---- Start, finish, results.
const fmt = (s: number): string => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

function arrive(): void {
  mode = 'done';
  finishedAt = clock;
  release();
  const deerTime = deer.time >= 0 ? deer.time : clock + (ROUTE - deer.x) / Math.max(200, deer.speed);
  const won = finishedAt <= deerTime;
  audio.fanfare(won);
  const m = model(p.level);
  let best = finishedAt;
  try {
    const stored = Number(localStorage.getItem('pelican-benchmark-best'));
    if (stored > 0 && stored < best) best = stored;
    // Rides started part of the way along, with ?at or ?level, do not count.
    if (!params.has('at') && !params.has('level')) localStorage.setItem('pelican-benchmark-best', String(best));
  } catch {
    // No storage: the best time is this one.
  }
  const rows = [
    { name: `${m.name} on a bike`, time: finishedAt, you: true },
    { name: 'reindeer on a unicycle', time: deerTime, you: false },
  ].sort((a, b) => a.time - b.time);
  const body = el('rows');
  body.textContent = '';
  rows.forEach((r, i) => {
    const tr = document.createElement('tr');
    if (r.you) tr.className = 'you';
    [`${i + 1}.`, r.you ? `${r.name} (you)` : r.name, fmt(r.time)].forEach((text) => {
      const td = document.createElement('td');
      td.textContent = text;
      tr.append(td);
    });
    body.append(tr);
  });
  const margin = Math.abs(deerTime - finishedAt).toFixed(1);
  el('verdict').textContent = `${m.verdict} ${won ? `It beat the reindeer by ${margin} s.` : `The reindeer won by ${margin} s. It is December, after all.`}`;
  const facts: [string, string][] = [
    ['Herring', String(stats.herring)],
    ['Regressions', String(stats.regressions)],
    ['Kanapki from Babcia', `${stats.kanapki} of ${babcias.length}`],
    ['Żabkas passed', String(city.ZABKAS.length)],
    ['Arrived at', '15:42, after dark'],
    ['Best time', fmt(best)],
  ];
  const list = el('stats');
  list.textContent = '';
  for (const [term, value] of facts) {
    const div = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = term;
    dd.textContent = value;
    div.append(dt, dd);
    list.append(div);
  }
  window.setTimeout(() => {
    if (mode !== 'done') return;
    el('results').hidden = false;
    el('again').focus();
  }, 1700);
}

function start(): void {
  audio.unlock();
  reset();
  el('intro').hidden = true;
  el('results').hidden = true;
  mode = 'ride';
  holding = false;
  canvas.focus();
}

function intro(): void {
  const text = 'Generate an SVG of a pelican riding a bicycle through Warszawa.';
  const typed = el('typed');
  let i = 0;
  const reveal = (): void => {
    el('reply').hidden = false;
    el('brief').hidden = false;
    el('go').focus();
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || BOT) {
    typed.textContent = text;
    reveal();
    return;
  }
  const timer = window.setInterval(() => {
    i += 2;
    typed.textContent = text.slice(0, i);
    if (i >= text.length) {
      window.clearInterval(timer);
      window.setTimeout(reveal, 350);
    }
  }, 34);
}

// ---- Input.
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter']);
window.addEventListener('keydown', (e) => {
  if (!JUMP_KEYS.has(e.code) || e.target instanceof HTMLButtonElement) return;
  e.preventDefault();
  if (e.repeat) return;
  if (mode === 'intro') start();
  else press();
});
window.addEventListener('keyup', (e) => {
  if (JUMP_KEYS.has(e.code)) release();
});
stage.addEventListener('pointerdown', (e) => {
  if (e.target instanceof HTMLButtonElement) return;
  if (mode === 'ride') {
    e.preventDefault();
    press();
  }
});
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
window.addEventListener('blur', release);
stage.addEventListener('contextmenu', (e) => e.preventDefault());
el('go').addEventListener('click', start);
el('again').addEventListener('click', start);
const sound = el<HTMLButtonElement>('sound');
sound.addEventListener('click', () => {
  const on = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', String(on));
  sound.textContent = `Sound: ${on ? 'on' : 'off'}`;
  audio.setMuted(!on);
  if (on) audio.unlock();
});
window.addEventListener('resize', fit);

// ---- Go.
canvas.tabIndex = -1;
fit();
reset();
intro();
if (BOT) window.setTimeout(start, 600);
let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// For the scripted test.
Object.assign(window, { __ride: { p, deer, stats, state: () => ({ mode, clock, finishedAt, level: p.level, x: Math.round(p.x) }) } });
