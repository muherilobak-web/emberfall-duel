// effects.js — feel: drifting embers on a canvas, burst particles, floating
// damage numbers, screen shake, and a tiny WebAudio synth (no audio files).
// Everything honours prefers-reduced-motion and a mute toggle.

const reducedMotion = typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let canvas = null;
let ctx = null;
let motes = [];
let bursts = [];
let rafId = 0;
let muted = false;
let audioCtx = null;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

export function startEmberCanvas(element) {
  canvas = element;
  ctx = canvas.getContext('2d');
  const resize = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; };
  resize();
  window.addEventListener('resize', resize);
  motes = Array.from({ length: reducedMotion ? 0 : 46 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.1,
    speed: 0.012 + Math.random() * 0.035, sway: Math.random() * Math.PI * 2,
    hue: 24 + Math.random() * 22,
  }));
  const tick = (now) => {
    drawEmbers(now);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

function drawEmbers(now) {
  if (!ctx) return;
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  for (const mote of motes) {
    mote.y -= mote.speed / 60;
    if (mote.y < -0.02) { mote.y = 1.02; mote.x = Math.random(); }
    const x = (mote.x + Math.sin(now / 1600 + mote.sway) * 0.008) * width;
    const y = mote.y * height;
    const flicker = 0.45 + 0.4 * Math.sin(now / 240 + mote.sway * 3);
    ctx.beginPath();
    ctx.arc(x, y, mote.r, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${mote.hue}, 95%, 62%, ${flicker})`;
    ctx.fill();
  }
  bursts = bursts.filter((burst) => now - burst.born < burst.life);
  for (const burst of bursts) {
    const t = (now - burst.born) / burst.life;
    for (const spark of burst.sparks) {
      const x = burst.x + spark.vx * t * 130;
      const y = burst.y + spark.vy * t * 130 + t * t * 46;
      ctx.beginPath();
      ctx.arc(x, y, spark.r * (1 - t), 0, Math.PI * 2);
      ctx.fillStyle = spark.color;
      ctx.globalAlpha = 1 - t;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

export function burstAt(stage, x, y, color = '#ffb35e', count = 22) {
  if (reducedMotion || !canvas) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const sparks = Array.from({ length: count }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.25 + Math.random() * 0.95;
    return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.35, r: 1.6 + Math.random() * 2.6, color };
  });
  bursts.push({ x: x * scaleX, y: y * scaleX, sparks, born: performance.now(), life: 750 });
  void stage;
}

export function floatingText(layer, x, y, text, className = '') {
  const el = document.createElement('div');
  el.className = `float-text ${className}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), reducedMotion ? 500 : 1150);
}

export function shakeStage(stage) {
  if (reducedMotion) return;
  stage.classList.remove('shake');
  void stage.offsetWidth;
  stage.classList.add('shake');
  setTimeout(() => stage.classList.remove('shake'), 380);
}

export function goldenRain(stage) {
  if (reducedMotion) return;
  for (let i = 0; i < 7; i += 1) {
    setTimeout(() => burstAt(stage, 140 + i * 165, 120 + (i % 3) * 60, i % 2 ? '#ffd95e' : '#ff8a3d', 30), i * 160);
  }
}

// --- synth sounds ---------------------------------------------------------

function ensureAudio() {
  if (muted) return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  const ac = ensureAudio();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

export const sounds = {
  draw() { tone(520, 0.09, 'triangle', 0.05, 0, 760); },
  play() { tone(330, 0.14, 'triangle', 0.11); tone(495, 0.16, 'sine', 0.09, 0.05); },
  spell() { tone(880, 0.22, 'sine', 0.08, 0, 1320); tone(1174, 0.2, 'sine', 0.05, 0.07); },
  attack() { tone(180, 0.16, 'sawtooth', 0.07, 0, 70); },
  hurt() { tone(140, 0.2, 'square', 0.05, 0, 90); },
  death() { tone(300, 0.34, 'triangle', 0.08, 0, 60); },
  kindle() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', 0.09, i * 0.07)); },
  heal() { tone(587, 0.2, 'sine', 0.07); tone(880, 0.26, 'sine', 0.07, 0.09); },
  turn() { tone(440, 0.1, 'triangle', 0.05); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'triangle', 0.1, i * 0.16)); },
  click() { tone(700, 0.05, 'triangle', 0.04); },
};
