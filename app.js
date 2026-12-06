/* Staplarna — Kotten har plockat åtta bär. Barnet drar varje bär till rätt stapel på
   tavlan, ser staplarna växa och får sedan läsa av bilden: vilken stapel är högst?
   Sedan kommer samma åtta bär tillbaka och sorteras efter storlek — samma bär, en
   annan bild. Till slut står båda sorteringarna sida vid sida.

   Tränar: datamodellering på förskolenivå — välja egenskap, bygga en representation
   (stapel/piktogram) och läsa av mest/minst ur det man själv byggt.
   Forskning: PMC13731299 (2025), Frontiers in Psychology 2026; EDC Preschool Data Tool Box.
   Lgr22: matematik (sortera, jämföra, antal) och språk (högst, lägst, flest, minst).
   Ingen förlust: fel stapel ger ett vänligt nej och bäret går tillbaka. */

'use strict';

// Skolappar's snippet (kotten.js from skolappar.org): rounds for a teacher's class mode
const report = (name, value) => window.skolappar?.event(name, value);

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fffdf7',
  sky2: '#e6f3e4', grass: '#a8cf8e', grassD: '#8bbb74', moss: '#c8e2b0',
  pine: '#5f8f5b', pineD: '#47713f', trunk: '#9a7038',
  wood: '#d8a866', woodD: '#a87b3f', woodL: '#f0d5aa', woodDD: '#6f4a22',
  mint: '#7bcbb6', mintD: '#4fae94', coral: '#ef8064', coralD: '#c9553f',
  star: '#f7c948', starD: '#dfa616', sun: '#ffd75e',
  rod: '#d8493f', rodD: '#a3312c', rodL: '#f2897a',
  bla: '#4f63a8', blaD: '#2f3f77', blaL: '#8b9bd6'
};

/* ---------------- bären ---------------- */
/* Åtta bär med två egenskaper: färg (blå/röd) och storlek (stor/liten).
   Fem röda, tre blå — och fem små, tre stora. Samma hög ger alltså två olika staplar. */
const BAR = [
  { f: 'blå', s: 'stor' },
  { f: 'röd', s: 'stor' },
  { f: 'blå', s: 'liten' },
  { f: 'röd', s: 'liten' },
  { f: 'röd', s: 'stor' },
  { f: 'blå', s: 'liten' },
  { f: 'röd', s: 'liten' },
  { f: 'röd', s: 'liten' }
];

const ROND = [
  {
    namn: 'färg', egenskap: 'f',
    grupper: [{ v: 'blå', label: 'BLÅ' }, { v: 'röd', label: 'RÖD' }],
    fraga: 'högst',
    rostStart: 'Sortera efter färg!',
    rostFraga: 'Vilken stapel är högst?',
    rostRatt: 'Rätt! Den är högst!',
    rostFel: 'Nästan! Titta här.',
    kvitto: 'Fem röda och tre blå!'
  },
  {
    namn: 'storlek', egenskap: 's',
    grupper: [{ v: 'stor', label: 'STOR' }, { v: 'liten', label: 'LITEN' }],
    fraga: 'lägst',
    rostStart: 'Sortera efter storlek!',
    rostFraga: 'Vilken stapel är lägst?',
    rostRatt: 'Rätt! Den är lägst!',
    rostFel: 'Nästan! Titta här.',
    kvitto: 'Fem små och tre stora!'
  }
];

const ROST = {
  intro: 'Staplarna!',
  borja: 'Dra bären till rätt stapel!',
  slut: 'Samma bär, två sätt!',
  bra: 'Bra jobbat!',
  igen: 'En gång till!'
};

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1, T0 = performance.now();
const L = {};
const G = {
  screen: 'intro', rond: 0, phase: 'sortera',
  baren: [], slots: [], stacks: [[], []],
  drag: null, dx: 0, dy: 0, dragR: 0,
  fel: 0, hint: -9, hintR: -1, shake: 0, shakeG: -1,
  msg: '', msgT: 0, stars: 0, t: 0,
  hits_: [], conf: [], until: 0, klartT: 0, svarT: 0, wrongT: -9,
  free: -9
};
window.__errs = [];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function now() { return (performance.now() - T0) / 1000; }

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.top = Math.max(46, H * 0.085);
  L.titleFs = clamp(Math.min(W * 0.036, H * 0.028), 14, 24);

  /* skålen nere */
  L.bowlW = Math.min(W * 0.92, 700);
  L.bowlH = clamp(Math.min(H * 0.30, 300), 150, 300);
  L.bowlX = W / 2;
  L.bowlTop = H - L.bowlH - Math.max(8, H * 0.012);
  L.bowlCY = L.bowlTop + L.bowlH * 0.58;
  L.bowlRX = L.bowlW / 2;
  L.bowlRY = L.bowlH * 0.32;

  /* tavlan med staplarna — meddelanderaden får eget band ovanför */
  L.pillFs = clamp(Math.min(W, H) * 0.036, 13, 24);
  L.pillY = L.top + Math.max(L.titleFs * 1.35, L.pillFs * 1.25);
  /* smal telefon: pillret når in under rubriken – lämna luft mellan dem */
  if (W < 600) L.pillY = Math.max(L.pillY, L.top + L.titleFs * 0.6 + L.pillFs * 0.95 + 6);
  L.bw = Math.min(W - 18, 860);
  L.bx0 = (W - L.bw) / 2;
  L.by0 = L.pillY + L.pillFs * 1.15 + Math.max(8, H * 0.014);
  L.by1 = L.bowlTop - Math.max(10, H * 0.016);
  L.colW = L.bw / 2 - 12;
  L.cx = [L.bx0 + L.bw * 0.26, L.bx0 + L.bw * 0.74];
  L.labelY = L.by0 + Math.min(30, (L.by1 - L.by0) * 0.07);
  L.baseY = L.by1 - 12;
  L.cellH = clamp((L.baseY - L.labelY - 20) / 5.25, 20, 76);
  L.berryR = clamp(Math.min(L.cellH * 0.40, L.colW * 0.20), 10, 36);

  /* bären i skålen: fyra i varje rad, två rader */
  L.openCY = L.bowlCY - L.bowlRY * 0.55;
  L.openRX = L.bowlRX * 0.84;
  L.openRY = L.bowlRY * 0.62;
  L.bowlBerryR = clamp(Math.min(L.openRY * 0.50, L.openRX * 0.16), 11, 30);
  L.slotGap = Math.min(L.openRX * 1.62 / 3, L.bowlBerryR * 3.0);
  L.slotRow = L.openRY * 0.40;

  L.medR = clamp(Math.min(W, H) * 0.021, 7, 14);
  L.medGap = L.medR * 2.35;
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function tri(a, b, c, fill) {
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function setFont(fs) { ctx.font = 'bold ' + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif'; }
function mw(str, fs) { setFont(fs); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align) {
  setFont(fs);
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  plock: () => { tone(660, 0.06, 'sine', 0.03); },
  landa: () => { tone(520, 0.07, 'triangle', 0.05); tone(780, 0.10, 'sine', 0.035, 0.04); },
  nej: () => { tone(300, 0.14, 'sine', 0.035, 0, 220); },
  tryck: () => { tone(520, 0.06, 'sine', 0.026); },
  pling: () => { tone(784, 0.11, 'triangle', 0.045); tone(1046, 0.13, 'triangle', 0.035, 0.06); },
  stopp: () => { tone(420, 0.12, 'sine', 0.024); },
  win: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.1)); }
};

/* ---------------- röst ---------------- */

function speak(str, nu) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- bakgrund ---------------- */
function drawBg() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.sky2); g.addColorStop(0.55, '#e9f4e1'); g.addColorStop(1, COL.grass);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  el(W * 0.80, H * 0.075, Math.min(W, H) * 0.050, Math.min(W, H) * 0.050, 'rgba(255,231,150,.55)');

  const hy = H * 0.80;
  for (let i = 0; i < 7; i++) {
    const x = (i * 0.17 + 0.02) * W;
    const s = 0.05 + ((i * 37) % 13) / 200;
    tri([x, hy - H * s * 1.7], [x - H * s * 0.8, hy], [x + H * s * 0.8, hy], COL.pine);
    tri([x, hy - H * s * 1.7], [x - H * s * 0.45, hy - H * s * 0.6], [x + H * s * 0.45, hy - H * s * 0.6], COL.pineD);
  }
  ctx.fillStyle = COL.grassD;
  ctx.fillRect(0, hy, W, H - hy);
}

function drawKotten(x, feet, size, wave, bob) {
  if (!window.KOTTEN) return;
  ctx.save();
  el(x, feet - size * 0.02, size * 0.24, size * 0.05, 'rgba(60,80,50,.20)');
  KOTTEN.drawAtFeet(ctx, x, feet - (bob || 0), size, { wave: !!wave });
  ctx.restore();
}

/* ---------------- bäret ---------------- */
function drawBar(x, y, r, b, alpha) {
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;

  el(x, y + r * 0.92, r * 0.92, r * 0.30, 'rgba(60,80,50,.20)');

  const bla = b.f === 'blå';
  const ljus = bla ? COL.blaL : COL.rodL;
  const bas = bla ? COL.bla : COL.rod;
  const mork = bla ? COL.blaD : COL.rodD;

  const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.38, r * 0.12, x, y, r * 1.06);
  g.addColorStop(0, ljus); g.addColorStop(0.55, bas); g.addColorStop(1, mork);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = Math.max(1.2, r * 0.07);
  ctx.strokeStyle = 'rgba(30,25,20,.18)';
  ctx.stroke();

  /* glans */
  el(x - r * 0.32, y - r * 0.40, r * 0.34, r * 0.22, 'rgba(255,255,255,.42)');

  /* krona / foder */
  if (bla) {
    starPath(x, y - r * 0.80, r * 0.42);
    ctx.fillStyle = COL.blaD; ctx.fill();
    el(x, y - r * 0.86, r * 0.14, r * 0.14, '#e7eefc');
  } else {
    ctx.strokeStyle = '#4c7a3c'; ctx.lineWidth = Math.max(1.4, r * 0.10); ctx.lineCap = 'round';
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.42;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.86);
      ctx.lineTo(x + Math.cos(a) * r * 0.46, y - r * 0.86 + Math.sin(a) * r * 0.34);
      ctx.stroke();
    }
    el(x, y - r * 0.9, r * 0.12, r * 0.12, '#7aa35c');
  }
  ctx.restore();
}

/* ---------------- skålen ---------------- */
function drawBowlBack() {
  const cx = L.bowlX, cy = L.bowlCY, rx = L.bowlRX, ry = L.bowlRY;
  el(cx, cy + ry * 0.9, rx * 0.96, ry * 0.45, 'rgba(60,80,50,.16)');
  /* kropp */
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = COL.wood; ctx.fill();
  ctx.strokeStyle = COL.woodD; ctx.lineWidth = Math.max(2, ry * 0.06); ctx.stroke();

  /* öppningen (mörk insida) */
  el(cx, L.openCY, L.openRX, L.openRY, COL.woodDD);
  /* ljus bakkant */
  ctx.beginPath();
  ctx.ellipse(cx, L.openCY, L.openRX, L.openRY, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.strokeStyle = 'rgba(255,230,180,.55)'; ctx.lineWidth = Math.max(1.5, ry * 0.05); ctx.stroke();
}

function drawBowlFront() {
  const cx = L.bowlX;
  ctx.save();
  /* bara en smal kant längs öppningens nederkant — bären ska synas ligga i skålen */
  ctx.beginPath();
  ctx.ellipse(cx, L.openCY, L.openRX, L.openRY, 0, 0, Math.PI);
  ctx.strokeStyle = COL.woodL;
  ctx.lineWidth = Math.max(4, L.openRY * 0.40);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, L.openCY + L.openRY * 0.16, L.openRX, L.openRY, 0, 0, Math.PI);
  ctx.strokeStyle = COL.woodD;
  ctx.lineWidth = Math.max(1.5, L.openRY * 0.06);
  ctx.stroke();
  ctx.restore();
}

/* ---------------- bär i skålen ---------------- */
function slotXY(i) {
  const col = i % 4, row = Math.floor(i / 4);
  return {
    x: L.bowlX + (col - 1.5) * L.slotGap,
    y: L.openCY + (row - 0.5) * L.slotRow * 1.7
  };
}

/* ---------------- spelstart ---------------- */
function start() {
  G.screen = 'spel';
  G.rond = 0;
  G.stars = 0;
  G.conf = [];
  nyRond();
}

function nyRond() {
  const r = ROND[G.rond];
  G.phase = 'sortera';
  G.stacks = [[], []];
  G.fel = 0; G.hint = -9; G.hintR = -1; G.shake = 0; G.shakeG = -1;
  G.wrongT = -9; G.drag = null; G.until = 0; G.free = -9; G.kvitto = false;
  G.felBar = []; G.felFraga = false;   // what needed a second try (for the round's result)
  /* samma åtta bär i samma ordning, men skålen blandas om */
  const ordning = [];
  for (let i = 0; i < BAR.length; i++) ordning.push(i);
  for (let i = ordning.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = ordning[i]; ordning[i] = ordning[j]; ordning[j] = tmp;
  }
  G.baren = ordning.map((bi, k) => ({ id: bi, f: BAR[bi].f, s: BAR[bi].s, slot: k, stack: null, pop: 0 }));
  G.msg = r.rostStart;
  G.msgT = now();
  speak(r.rostStart, true);
  report('round_start');   // a round = one sorting of the eight berries and its question
}

function antalKvar() { return G.baren.filter(b => b.stack == null).length; }

function allaBaren() { return G.baren.concat(G.stacks[0], G.stacks[1]); }

function svarGrupp() {
  const r = ROND[G.rond];
  const n = [0, 0];
  for (const b of allaBaren()) {
    for (let g = 0; g < 2; g++) if (b[r.egenskap] === r.grupper[g].v) n[g]++;
  }
  if (r.fraga === 'högst') return n[0] >= n[1] ? (n[0] === n[1] ? -1 : 0) : 1;
  return n[0] <= n[1] ? (n[0] === n[1] ? -1 : 0) : 1;
}

function gruppFor(b) {
  const r = ROND[G.rond];
  return b[r.egenskap] === r.grupper[0].v ? 0 : 1;
}

function lagg(b, g) {
  const i = G.baren.indexOf(b);
  if (i >= 0) G.baren.splice(i, 1);
  if (G.stacks[g].length >= 5) { G.baren.splice(i >= 0 ? i : G.baren.length, 0, b); b.stack = null; return false; }
  G.stacks[g].push(b);
  b.stack = g;
  b.pop = 1;
  SND.landa();
  if (antalKvar() === 0) {
    G.phase = 'klar';
    G.klartT = now() + 0.7;
  }
  return true;
}

function tillbaka(b, tyst) {
  b.stack = null;
  if (G.baren.indexOf(b) < 0) G.baren.push(b);
  if (!tyst) SND.stopp();
}

/* ---------------- pek ---------------- */
function berryAt(x, y) {
  /* staplarna först (ligger överst) */
  const r = ROND[G.rond];
  for (let g = 0; g < 2; g++) {
    const st = G.stacks[g];
    for (let i = st.length - 1; i >= 0; i--) {
      const by = L.baseY - (i + 0.5) * L.cellH;
      const rad = Math.max(26, L.berryR * 1.35);
      if ((x - L.cx[g]) ** 2 + (y - by) ** 2 <= rad * rad) return st[i];
    }
  }
  for (let i = 0; i < G.baren.length; i++) {
    const b = G.baren[i];
    const p = slotXY(b.slot);
    const rad = Math.max(26, L.bowlBerryR * 1.4);
    if ((x - p.x) ** 2 + (y - p.y) ** 2 <= rad * rad) return b;
  }
  return null;
}

function gruppVid(x, y) {
  if (y > L.baseY + L.cellH * 0.7) return -1;
  if (x < L.bx0 + L.bw * 0.5) return 0;
  if (x > L.bx0 + L.bw * 0.5) return 1;
  return -1;
}

function onDown(x, y) {
  audio();
  if (G.screen === 'intro' || G.screen === 'slut') {
    for (let i = G.hits_.length - 1; i >= 0; i--) {
      const h = G.hits_[i];
      if ((x - h.x) ** 2 + (y - h.y) ** 2 <= h.r * h.r) {
        SND.tryck();
        if (h.id === 'start' || h.id === 'igen') { start(); return; }
      }
    }
    return;
  }
  if (G.screen !== 'spel') return;

  if (G.phase === 'fraga') {
    if (y > L.by0 && y < L.baseY + L.cellH) {
      const g = x < L.bx0 + L.bw * 0.5 ? 0 : 1;
      svara(g);
    }
    return;
  }
  if (G.phase !== 'sortera') return;

  const b = berryAt(x, y);
  if (!b) return;
  if (b.stack != null) {
    const st = G.stacks[b.stack];
    const k = st.indexOf(b);
    if (k >= 0) st.splice(k, 1);
    b.stack = null;
  }
  G.drag = b;
  G.dx = x; G.dy = y;
  G.sx = x; G.sy = y; G.moved = false;
  SND.plock();
}

function onMove(x, y) {
  if (!G.drag) return;
  G.dx = x; G.dy = y;
  if ((x - G.sx) ** 2 + (y - G.sy) ** 2 > 144) G.moved = true;
}

function onUp(x, y) {
  if (!G.drag) return;
  const b = G.drag;
  G.drag = null;
  if (!G.moved) { tillbaka(b, true); return; }
  const g = gruppVid(x, y);
  if (g < 0) { tillbaka(b); return; }
  if (gruppFor(b) === g) {
    lagg(b, g);
    return;
  }
  /* fel stapel: vänligt nej, bäret går tillbaka, rätt stapel lyser efter två försök */
  G.fel++;
  if (G.felBar.indexOf(b.id) < 0) G.felBar.push(b.id);
  report('hint');
  SND.nej();
  speak(ROND[G.rond].rostFel, true);
  G.shake = 1; G.shakeG = g;
  G.hint = now(); G.hintR = gruppFor(b);
  tillbaka(b);
}

function svara(g) {
  const ratt = svarGrupp();
  if (ratt < 0) return;
  if (g === ratt) {
    SND.pling();
    G.phase = 'svar';
    G.svarT = now();
    G.kvitto = false;
    G.stars++;
    konfetti();
    speak(ROND[G.rond].rostRatt, true);
    G.msg = ROND[G.rond].kvitto;
    G.msgT = now() + 0.9;
    G.ratt = g;
    /* the share of the round's nine answers (eight berries, one question) right at the first try */
    report('round_done', Math.round(100 * (9 - G.felBar.length - (G.felFraga ? 1 : 0)) / 9));
  } else {
    G.felFraga = true;
    report('hint');
    SND.nej();
    G.shake = 1; G.shakeG = g;
    G.wrongT = now();
    speak(ROND[G.rond].rostFel, true);
  }
}

function konfetti() {
  const cols = [COL.star, COL.coral, COL.mint, COL.bla, COL.rod, '#fff'];
  for (let i = 0; i < 40; i++) {
    G.conf.push({
      x: W / 2 + (Math.random() - 0.5) * W * 0.7,
      y: H * 0.45 + (Math.random() - 0.5) * H * 0.2,
      vx: (Math.random() - 0.5) * 220,
      vy: -120 - Math.random() * 220,
      s: 6 + Math.random() * 9,
      a: Math.random() * 6.28,
      va: (Math.random() - 0.5) * 8,
      col: cols[i % cols.length],
      liv: 1.4 + Math.random() * 0.8
    });
  }
}

function nasta() {
  if (G.rond < ROND.length - 1) {
    G.rond++;
    nyRond();
  } else {
    G.screen = 'slut';
    G.conf = [];
    konfetti();
    SND.win();
    speak(ROST.slut, true);
  }
}

/* ---------------- uppdatering ---------------- */
function update(dt) {
  G.t += dt;
  for (const b of G.baren) { if (b.pop > 0) b.pop = Math.max(0, b.pop - dt * 3); }
  for (const s of G.stacks) for (const b of s) if (b.pop > 0) b.pop = Math.max(0, b.pop - dt * 3);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.2);

  if (G.screen === 'spel') {
    if (G.phase === 'klar' && now() > G.klartT) {
      G.phase = 'fraga';
      G.stars++;
      G.msg = ROND[G.rond].rostFraga;
      G.msgT = now() + 0.2;
      speak(ROND[G.rond].rostFraga, true);
    }
    if (G.phase === 'svar' && now() > G.svarT + 1.05 && !G.kvitto) {
      G.kvitto = true;
      speak(ROND[G.rond].kvitto, true);
    }
    if (G.phase === 'svar' && now() > G.svarT + 1.9) nasta();
  }
  for (const c of G.conf) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 420 * dt; c.a += c.va * dt; c.liv -= dt;
  }
  G.conf = G.conf.filter(c => c.liv > 0 && c.y < H + 40);
}

/* ---------------- HUD ---------------- */
function drawMedaljer() {
  for (let i = 0; i < 4; i++) {
    const x = W - 14 - L.medR - (3 - i) * L.medGap;
    const y = L.top;
    const fylld = i < G.stars;
    starPath(x, y, L.medR);
    ctx.fillStyle = fylld ? COL.star : 'rgba(255,255,255,.55)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = fylld ? COL.starD : 'rgba(63,58,52,.20)';
    ctx.stroke();
  }
}

function drawPill(msg, y, hot) {
  if (!msg) return;
  const fs = clamp(Math.min(W, H) * 0.036, 13, 24);
  const pw = Math.min(W - 24, mw(msg, fs) + fs * 1.9);
  rr(W / 2 - pw / 2, y - fs * 0.95, pw, fs * 1.9, fs * 0.95);
  ctx.fillStyle = hot ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.82)';
  ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = hot ? 'rgba(79,174,148,.55)' : 'rgba(63,58,52,.10)';
  ctx.stroke();
  const f2 = Math.min(fs, fs * (pw - 18) / Math.max(1, mw(msg, fs)));
  text(msg, W / 2, y, f2, COL.ink, 'center');
}

/* ---------------- tavlan med staplar ---------------- */
function drawTavla() {
  rr(L.bx0, L.by0 - 6, L.bw, L.by1 - L.by0 + 12, 22);
  ctx.fillStyle = 'rgba(255,253,247,.90)';
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,113,70,.30)';
  ctx.stroke();

  for (let g = 0; g < 2; g++) {
    const x0 = L.cx[g] - L.colW / 2;
    const w = L.colW;
    /* zon */
    rr(x0, L.labelY + 12, w, L.baseY - L.labelY - 4, 16);
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    ctx.fill();

    /* golv */
    ctx.strokeStyle = 'rgba(120,90,55,.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + 8, L.baseY + 2);
    ctx.lineTo(x0 + w - 8, L.baseY + 2);
    ctx.stroke();
  }

  /* staplarna */
  for (let g = 0; g < 2; g++) {
    const st = G.stacks[g];
    const sh = (G.shake > 0 && G.shakeG === g) ? Math.sin(G.shake * 26) * 7 * G.shake : 0;
    for (let i = 0; i < st.length; i++) {
      const b = st[i];
      if (b === G.drag) continue;
      const pop = 1 + b.pop * 0.18;
      const y = L.baseY - (i + 0.5) * L.cellH;
      drawBar(L.cx[g] + sh, y, L.berryR * pop, b);
    }
  }

  /* etiketter + antal */
  const r = ROND[G.rond];
  const n = [G.stacks[0].length, G.stacks[1].length];
  for (let g = 0; g < 2; g++) {
    const col = g === 0 ? 'rgba(63,58,52,.75)' : 'rgba(63,58,52,.75)';
    text(r.grupper[g].label, L.cx[g], L.labelY, clamp(L.berryR * 0.62, 12, 22), col, 'center');
    if (G.phase !== 'sortera' || antalKvar() === 0) {
      text(String(n[g]), L.cx[g], L.baseY + Math.max(16, L.cellH * 0.32),
        clamp(L.berryR * 0.72, 13, 24), COL.mintD, 'center');
    }
  }

  /* ledtråd: rätt stapel lyser */
  if (G.hintR >= 0 && (now() - G.hint < 6 || G.fel >= 2) && G.phase === 'sortera') {
    const puls = 0.5 + 0.5 * Math.sin(G.t * 5);
    ctx.save();
    ctx.beginPath();
    rr(L.cx[G.hintR] - L.colW * 0.42, L.labelY + 14, L.colW * 0.84, L.baseY - L.labelY - 16, 16);
    ctx.strokeStyle = 'rgba(247,201,72,' + (0.35 + 0.55 * puls) + ')';
    ctx.lineWidth = 4 + 3 * puls;
    ctx.stroke();
    ctx.restore();
  }
}

/* ---------------- skärmar ---------------- */
function drawIntro() {
  drawBg();
  const titleFs = clamp(Math.min(W * 0.078, H * 0.078), 24, 50);
  const y = H * (L.portrait ? 0.10 : 0.11);
  text('Staplarna', W / 2, y, titleFs, COL.ink, 'center');
  text('Sortera bären i staplar', W / 2, y + titleFs * 0.92, clamp(titleFs * 0.32, 12, 18), COL.dim, 'center');

  /* förhandstitt: två små staplar på ett papper */
  const cw = L.portrait ? Math.min(W * 0.62, H * 0.28) : Math.min(W * 0.30, H * 0.42);
  const cx = W / 2, cy = H * (L.portrait ? 0.42 : 0.46);
  rr(cx - cw / 2, cy - cw * 0.42, cw, cw * 0.84, cw * 0.06);
  ctx.fillStyle = COL.paper; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,113,70,.35)'; ctx.stroke();
  const rB = cw * 0.075;
  const baseY = cy + cw * 0.30;
  for (let i = 0; i < 4; i++) drawBar(cx - cw * 0.20, baseY - (i + 0.5) * rB * 2.05, rB, BAR[3]);
  for (let i = 0; i < 2; i++) drawBar(cx + cw * 0.20, baseY - (i + 0.5) * rB * 2.05, rB, BAR[0]);

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.075 : 0.085), 32, 62);
  const by = L.portrait ? H * 0.70 : H * 0.76;
  G.hits_ = [];
  G.hits_.push(drawVidare(W / 2, by, r, 'play', COL.mint));
  text('Tryck för att börja', W / 2, by + r + clamp(H * 0.028, 12, 22),
    clamp(Math.min(W, H) * 0.026, 11, 17), COL.dim, 'center');

  drawKotten(W * 0.16, H * 0.985, clamp(Math.min(W * 0.24, H * 0.24), 82, 200), true, 0);
}

function drawSpel() {
  drawBg();
  text('Staplarna', Math.max(W * 0.04, 76), L.top, L.titleFs, COL.dim, 'left');
  drawMedaljer();
  drawTavla();

  /* meddelandepill i eget band ovanför tavlan */
  const msg = G.phase === 'fraga' ? ROND[G.rond].rostFraga : (G.phase === 'svar' ? ROND[G.rond].kvitto : G.msg);
  drawPill(msg, L.pillY, G.phase === 'fraga');

  /* skålen med bären som är kvar */
  drawBowlBack();
  for (const b of G.baren) {
    if (b === G.drag) continue;
    const p = slotXY(b.slot);
    drawBar(p.x, p.y, L.bowlBerryR * (b.s === 'stor' ? 1 : 0.78) * (1 + b.pop * 0.16), b);
  }
  drawBowlFront();

  /* Kotten vid skålens kant — hålls innanför skärmkanten i porträtt */
  const ks = clamp(Math.min(W * 0.20, H * 0.22), 62, 150);
  const kx = Math.min(W - ks * 0.62, L.bowlX + L.bowlRX + ks * 0.30);
  drawKotten(kx, H - H * 0.015, ks, false, Math.sin(G.t * 1.6) * 3);

  /* bäret som hålls */
  if (G.drag) {
    drawBar(G.dx, G.dy - L.bowlBerryR * 0.2, L.bowlBerryR * 1.18, G.drag);
  }

  /* frågan: markera de två staplarna som valbara */
  if (G.phase === 'fraga') {
    const puls = 0.5 + 0.5 * Math.sin(G.t * 3.4);
    for (let g = 0; g < 2; g++) {
      ctx.save();
      ctx.beginPath();
      rr(L.cx[g] - L.colW * 0.42, L.labelY + 14, L.colW * 0.84, L.baseY - L.labelY - 16, 16);
      ctx.strokeStyle = 'rgba(79,174,148,' + (0.22 + 0.30 * puls) + ')';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    if (now() - G.wrongT < 1.4) {
      const puls2 = 0.5 + 0.5 * Math.sin(G.t * 8);
      const g2 = svarGrupp();
      if (g2 >= 0) {
        ctx.save();
        ctx.beginPath();
        rr(L.cx[g2] - L.colW * 0.42, L.labelY + 14, L.colW * 0.84, L.baseY - L.labelY - 16, 16);
        ctx.strokeStyle = 'rgba(247,201,72,' + (0.5 + 0.5 * puls2) + ')';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      }
    }
  }
}

function drawMini(cx, cy, w, h, grupper, titel) {
  /* en liten färdig stapelbild: två staplar sida vid sida, med bären som hör dit */
  rr(cx - w / 2, cy - h / 2, w, h, 14);
  ctx.fillStyle = 'rgba(255,253,247,.95)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(150,113,70,.30)'; ctx.stroke();
  text(titel, cx, cy - h / 2 + h * 0.13, clamp(h * 0.10, 11, 17), COL.mintD, 'center');

  const baseY = cy + h * 0.27;
  const maxN = 5;
  const cell = Math.min((h * 0.52) / maxN, w * 0.135);
  for (let g = 0; g < 2; g++) {
    const x = cx + (g === 0 ? -w * 0.19 : w * 0.19);
    const arr = grupper[g].barn;
    for (let i = 0; i < arr.length; i++) {
      const b = arr[i];
      drawBar(x, baseY - (i + 0.5) * cell, cell * 0.44 * (b.s === 'stor' ? 1 : 0.80), b);
    }
    text(grupper[g].label, x, baseY + h * 0.10, clamp(h * 0.085, 9, 14), COL.dim, 'center');
    text(String(arr.length), x, baseY + h * 0.185, clamp(h * 0.095, 10, 16), COL.mintD, 'center');
  }
}

function drawSlut() {
  drawBg();
  const titleFs = clamp(Math.min(W * 0.062, H * 0.062), 18, 40);
  const y = H * 0.085;
  text(ROST.slut, W / 2, y, titleFs, COL.ink, 'center');
  text('Samma åtta bär, två olika bilder', W / 2, y + titleFs * 0.95,
    clamp(Math.min(W, H) * 0.028, 11, 18), COL.dim, 'center');

  /* två färdiga bilder av samma åtta bär */
  const vert = L.portrait;
  const mw2 = vert ? Math.min(W * 0.86, 430) : Math.min(W * 0.40, H * 0.54);
  const mh = vert ? Math.min(H * 0.25, 240) : Math.min(H * 0.42, 300);
  const c1 = vert ? { x: W / 2, y: H * 0.315 } : { x: W * 0.27, y: H * 0.50 };
  const c2 = vert ? { x: W / 2, y: H * 0.315 + mh + 20 } : { x: W * 0.73, y: H * 0.50 };

  const bla = BAR.filter(b => b.f === 'blå');
  const rod = BAR.filter(b => b.f === 'röd');
  const stor = BAR.filter(b => b.s === 'stor');
  const liten = BAR.filter(b => b.s === 'liten');

  drawMini(c1.x, c1.y, mw2, mh,
    [{ barn: bla, label: 'BLÅ' }, { barn: rod, label: 'RÖD' }], 'FÄRG');
  drawMini(c2.x, c2.y, mw2, mh,
    [{ barn: stor, label: 'STOR' }, { barn: liten, label: 'LITEN' }], 'STORLEK');

  const r = clamp(Math.min(W, H) * (L.portrait ? 0.075 : 0.085), 32, 62);
  const by = L.portrait ? H * 0.875 : H * 0.845;
  G.hits_ = [];
  G.hits_.push(drawVidare(W / 2, by, r, 'igen', COL.coral));
  text('En gång till', W / 2, by + r + clamp(H * 0.024, 11, 18),
    clamp(Math.min(W, H) * 0.023, 11, 15), COL.dim, 'center');

  drawKotten(W * 0.11, H * 0.985, clamp(Math.min(W * 0.15, H * 0.15), 56, 120), true, 0);
}

function drawVidare(cx, cy, r, typ, tint) {
  const p = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.10, r * 1.02, r * 0.98, 'rgba(60,80,50,.16)');
  el(cx, cy, r * p, r * p, tint || COL.mint);
  el(cx, cy, r * p * 0.88, r * p * 0.88, 'rgba(255,255,255,.22)');
  if (typ === 'play') {
    tri([cx - r * 0.22, cy - r * 0.34], [cx - r * 0.22, cy + r * 0.34], [cx + r * 0.40, cy], '#fffaf3');
  } else {
    const r0 = r * 0.44, a0 = 0.95, a1 = Math.PI * 2 - 0.10;
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = r * 0.15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r0, a0, a1); ctx.stroke();
    const ex = cx + Math.cos(a1) * r0, ey = cy + Math.sin(a1) * r0;
    const tx2 = -Math.sin(a1), ty2 = Math.cos(a1);
    const nx = Math.cos(a1), ny = Math.sin(a1);
    const hs = r * 0.30;
    tri([ex + tx2 * hs * 1.05, ey + ty2 * hs * 1.05],
      [ex - nx * hs * 0.85, ey - ny * hs * 0.85],
      [ex + nx * hs * 0.85, ey + ny * hs * 0.85], '#fffaf3');
  }
  return { id: typ === 'play' ? 'start' : 'igen', x: cx, y: cy, r: r * p + 10 };
}

/* ---------------- pek-händelser ---------------- */
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const r = cv.getBoundingClientRect();
  onDown(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointermove', (e) => {
  if (!G.drag) return;
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  onMove(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointerup', (e) => {
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointercancel', () => { if (G.drag) { tillbaka(G.drag); G.drag = null; } });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  try {
    if (W !== window.innerWidth || H !== window.innerHeight) resize();
    update(dt);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (G.screen === 'intro') drawIntro();
    else if (G.screen === 'spel') drawSpel();
    else drawSlut();

    for (const c of G.conf) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.fillStyle = c.col;
      ctx.globalAlpha = Math.min(1, c.liv);
      ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.62);
      ctx.restore();
    }
  } catch (e) {
    window.__errs.push(e.message);
  }
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
T0 = performance.now();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__sp = {
  state() {
    return {
      screen: G.screen, rond: G.rond, phase: G.phase,
      kvar: antalKvar(), stacks: G.stacks.map(s => s.map(b => b.id)),
      stars: G.stars, svar: svarGrupp(), fel: G.fel,
      errs: window.__errs.slice(), size: [W, H]
    };
  },
  start() { start(); return this.state(); },
  /* lägg bäret som ligger kvar i skålen på rätt plats (utan pek) */
  place() {
    const b = G.baren[0];
    if (!b) return this.state();
    lagg(b, gruppFor(b));
    return this.state();
  },
  placeWrong() {
    const b = G.baren[0];
    if (!b) return this.state();
    const g = 1 - gruppFor(b);
    G.fel++; G.hint = now(); G.hintR = gruppFor(b);
    tillbaka(b);
    return this.state();
  },
  /* simulera ett riktigt pekdrag från skålen till stapel g */
  drag(i, g) {
    const b = G.baren[i];
    if (!b) return this.state();
    const p = slotXY(b.slot);
    onDown(p.x, p.y);
    onMove(L.cx[g], L.baseY - 40);
    onUp(L.cx[g], L.baseY - 40);
    return this.state();
  },
  tapGroup(g) { onDown(L.cx[g], L.baseY - L.cellH); onUp(L.cx[g], L.baseY - L.cellH); return this.state(); },
  auto() { let n = 0; while (antalKvar() && n++ < 12) { const b = G.baren[0]; lagg(b, gruppFor(b)); } return this.state(); },
  /* dra bäret som ligger först i skålen till dess rätta stapel, med pek */
  correct() {
    const b = G.baren[0];
    if (!b) return this.state();
    const g = gruppFor(b);
    const p = slotXY(b.slot);
    onDown(p.x, p.y); onMove(L.cx[g], L.baseY - 60); onUp(L.cx[g], L.baseY - 60);
    return this.state();
  },
  wrong() {
    const b = G.baren[0];
    if (!b) return this.state();
    const g = 1 - gruppFor(b);
    const p = slotXY(b.slot);
    onDown(p.x, p.y); onMove(L.cx[g], L.baseY - 60); onUp(L.cx[g], L.baseY - 60);
    return this.state();
  },
  answer() { const g = svarGrupp(); if (g >= 0) svara(g); return this.state(); },
  skip() { G.klartT = now() - 1; G.svarT = now() - 5; return this.state(); },
  slut() { G.stars = 4; G.screen = 'slut'; return this.state(); },
  layout() { return JSON.parse(JSON.stringify(L)); },
  allBars() { let e = []; for (let f = 0; f < 2; f++) for (let s = 0; s < 2; s++) drawBar(100 + f * 120, 100 + s * 120, 40, { f: f ? 'röd' : 'blå', s: s ? 'stor' : 'liten' }); return window.__errs.slice(); }
};