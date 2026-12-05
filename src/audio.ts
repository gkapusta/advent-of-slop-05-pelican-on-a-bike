// Small synthesised sounds. Nothing is loaded. The context starts on the first key or tap.
let ac: AudioContext | null = null;
let out: GainNode | null = null;
let muted = false;

export function unlock(): void {
  if (ac === null) {
    try {
      ac = new AudioContext();
      out = ac.createGain();
      out.gain.value = muted ? 0 : 0.5;
      out.connect(ac.destination);
    } catch {
      ac = null;
    }
  }
  if (ac !== null && ac.state === 'suspended') void ac.resume();
}

export function setMuted(m: boolean): void {
  muted = m;
  if (out !== null) out.gain.value = m ? 0 : 0.5;
}

function tone(type: OscillatorType, from: number, to: number, dur: number, vol: number, delay = 0): void {
  if (ac === null || out === null || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(out);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur: number, vol: number): void {
  if (ac === null || out === null || muted) return;
  const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.buffer = buf;
  src.connect(gain);
  gain.connect(out);
  src.start();
}

export const jump = (): void => tone('square', 300, 620, 0.13, 0.12);
export const flap = (): void => tone('triangle', 500, 900, 0.1, 0.16);
export const herring = (streak: number): void => tone('triangle', 780 + Math.min(streak, 12) * 55, 1200 + Math.min(streak, 12) * 55, 0.07, 0.16);
export const clack = (): void => tone('square', 90, 60, 0.04, 0.1);
export const crash = (): void => {
  noise(0.3, 0.5);
  tone('sawtooth', 300, 50, 0.35, 0.2);
};
export const upgrade = (): void => {
  [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.16, 0.2, i * 0.09));
};
export const regress = (): void => {
  [392, 330, 262, 196].forEach((f, i) => tone('sawtooth', f, f * 0.97, 0.16, 0.12, i * 0.1));
};
export const bells = (): void => {
  tone('sine', 1760, 1760, 0.2, 0.08);
  tone('sine', 2217, 2217, 0.25, 0.08, 0.08);
};
export const snack = (): void => {
  tone('triangle', 660, 660, 0.1, 0.2);
  tone('triangle', 990, 990, 0.2, 0.2, 0.1);
};
export const fanfare = (won: boolean): void => {
  const notes = won ? [523, 659, 784, 1047, 784, 1047] : [392, 349, 330, 262];
  notes.forEach((f, i) => tone('triangle', f, f, 0.22, 0.2, i * 0.14));
};
