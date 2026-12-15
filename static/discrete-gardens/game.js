/* Discrete Gardens
   CS 5002 Discrete Structures final project, Adele Ka (adeleka.ca)
   Stage 1 teaches number representation (binary, hex, two's complement).
   Stage 2 teaches logic gates: the checker tries every row of the truth table,
   so any circuit that is logically equivalent to the target is accepted. */
(() => {
'use strict';

const app = document.getElementById('app');
const STORE = 'discrete-gardens-v1';

/* ---------- progress (kept in this browser only) ---------- */
let solved = {};
let fresh = null; /* the puzzle just solved: its flower grows when the map opens */
try { solved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { solved = {}; }
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(solved)); } catch (e) { /* storage off: progress lasts this visit */ } };

/* ---------- logic gates ---------- */
const GATES = {
  AND:  { n: 2, f: (a, b) => a && b },
  OR:   { n: 2, f: (a, b) => a || b },
  NOT:  { n: 1, f: (a) => !a },
  XOR:  { n: 2, f: (a, b) => a !== b },
  NAND: { n: 2, f: (a, b) => !(a && b) },
  NOR:  { n: 2, f: (a, b) => !(a || b) },
  XNOR: { n: 2, f: (a, b) => a === b },
};

/* ---------- puzzles ---------- */
const PUZZLES = [
  { id: '1-1', stage: 1, n: 1, type: 'number', title: 'Read the packet',
    brief: 'The seed packet is labelled in binary. Plant exactly that many seeds.',
    packet: { name: 'DAHLIA SEEDS', label: '1101₂', color: '#E88AA8' },
    digits: [['1', 8], ['1', 4], ['0', 2], ['1', 1]], answer: 13,
    hint: 'Each box shows a binary digit, with its place value underneath. Add the place values under every 1.',
    success: '13 sprouts! Each 1 bit adds its place value.' },
  { id: '1-2', stage: 1, n: 2, type: 'number', title: 'Hex packet',
    brief: 'This packet is labelled in base 16. In hex, A means 10. How many seeds should you plant?',
    packet: { name: 'ASTER SEEDS', label: '1A₁₆', color: '#9B7BD4' },
    digits: [['1', 16], ['A', 1]], answer: 26,
    hint: 'Multiply each digit by the place value under it: 1 × 16, then A (which is 10) × 1.',
    success: '26 sprouts! Each hex digit is worth 16 times the one to its right.' },
  { id: '1-3', stage: 1, n: 3, type: 'bits', title: 'Nutrient meter',
    brief: "The soil is 6 units short. Set the 8-bit meter to −6 using two's complement.",
    target: -6,
    hint: 'Write 6 in binary (00000110), flip every bit, then add 1. The leftmost bit is worth −128.',
    success: 'Balanced! −128 + 64 + 32 + 16 + 8 + 2 = −6. The flower perks right up.' },
  { id: '2-1', stage: 2, n: 1, type: 'circuit', title: 'Dry, not raining',
    brief: 'Water only when the soil is dry AND it is NOT raining.',
    palette: ['AND', 'OR', 'NOT'],
    inputs: [{ id: 'dry', label: 'Dry soil', x: 0, y: 26 }, { id: 'rain', label: 'Raining', x: 0, y: 104 }],
    slots: [{ id: 's1', in: ['rain'], x: 176, y: 100 }, { id: 's2', in: ['dry', 's1'], x: 300, y: 62 }],
    out: { label: 'Sprinkler', from: 's2', x: 420, y: 62 }, h: 160,
    target: (v) => v.dry && !v.rain,
    hint: 'NOT flips one wire. AND is only true when both of its wires are true.',
    success: 'All 4 rows match. When it is dry AND NOT raining, the sprinklers water the garden.' },
  { id: '2-2', stage: 2, n: 2, type: 'circuit', title: 'One hose, two zones',
    brief: 'The hose reaches one zone at a time. Run it when exactly one zone is dry.',
    palette: ['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR'],
    inputs: [{ id: 'a', label: 'Zone A dry', short: 'Zone A', x: 0, y: 16 }, { id: 'b', label: 'Zone B dry', short: 'Zone B', x: 0, y: 84 }],
    slots: [{ id: 's1', in: ['a', 'b'], x: 242, y: 46 }],
    out: { label: 'Hose', from: 's1', x: 420, y: 46 }, h: 140,
    target: (v) => v.a !== v.b,
    hint: 'OR also runs the hose when both zones are dry. Which gate is true for "one or the other, but not both"?',
    success: 'Exactly one: XOR keeps the hose from splitting.' },
  { id: '2-3', stage: 2, n: 3, type: 'circuit', title: 'Frost cover',
    brief: 'Cover the seedlings if there is frost, OR if it is windy AND they are NOT in the greenhouse.',
    palette: ['AND', 'OR', 'NOT'],
    inputs: [{ id: 'frost', label: 'Frost', x: 0, y: 10 }, { id: 'wind', label: 'Windy', x: 0, y: 84 }, { id: 'green', label: 'Greenhouse', short: 'Green', x: 0, y: 154 }],
    slots: [{ id: 's1', in: ['green'], x: 152, y: 150 }, { id: 's2', in: ['wind', 's1'], x: 248, y: 106 }, { id: 's3', in: ['frost', 's2'], x: 344, y: 52 }],
    out: { label: 'Cover', from: 's3', x: 440, y: 52 }, h: 210,
    target: (v) => v.frost || (v.wind && !v.green),
    hint: 'Work right to left: the last gate joins "frost" with everything else using OR.',
    success: 'All 8 rows match. The seedlings are cozy and warm.' },
];
const byId = Object.fromEntries(PUZZLES.map((p) => [p.id, p]));
const allSolved = () => PUZZLES.every((p) => solved[p.id]);

/* ---------- drawings ---------- */
const flower = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="fl-in">
<path d="M0 0V-34" stroke="#3E7B45" stroke-width="3" stroke-linecap="round"/>
<path d="M0-12c-9 0-13-6-13-10 7 0 13 4 13 10z" fill="#5E9E5A"/>
<circle cy="-48" r="7" fill="${c}"/><circle cx="9" cy="-41" r="7" fill="${c}"/><circle cx="6" cy="-31" r="7" fill="${c}"/>
<circle cx="-6" cy="-31" r="7" fill="${c}"/><circle cx="-9" cy="-41" r="7" fill="${c}"/><circle cy="-39" r="5" fill="#F5C344"/></g></g>`;

const sprout = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0V-14" stroke="#3E7B45" stroke-width="2.5"/>
<ellipse cx="-5" cy="-15" rx="5.5" ry="3" fill="#5E9E5A"/><ellipse cx="5" cy="-18" rx="5.5" ry="3" fill="#5E9E5A"/></g>`;

const tap = (x, y) => `<rect x="${x + 8}" y="${y}" width="12" height="46" rx="3" fill="#8C969E"/>
<rect x="${x}" y="${y + 6}" width="34" height="12" rx="4" fill="#A9B2B9"/><circle cx="${x + 14}" cy="${y - 3}" r="7" fill="#C9731F"/>`;

const spray = (d) => `<path class="spray" d="${d}" fill="none" stroke="#5BA8E0" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/>`;

const packetArt = (c) => `<svg width="44" height="60" viewBox="-22 -58 44 60" aria-hidden="true">${flower(0, 0, c).replace('class="fl-in"', '')}</svg>`;

const seedling = () => `<svg width="24" height="28" viewBox="-12 -24 24 28" aria-hidden="true">
<path d="M0 4V-12" stroke="#9BD18F" stroke-width="2.5"/><ellipse cx="-5" cy="-11" rx="5.5" ry="3" fill="#9BD18F"/>
<ellipse cx="5" cy="-14" rx="5.5" ry="3" fill="#9BD18F"/><circle class="head" cy="-18" r="5" fill="#E88AA8"/></svg>`;

const potArt = () => `<svg class="pot" width="60" height="68" viewBox="0 0 60 68" role="img" aria-label="A flower in a pot">
<g class="wilted"><path d="M30 40c0-16 6-24 16-24" fill="none" stroke="#6E8F55" stroke-width="3" stroke-linecap="round"/>
<path d="M30 32c-9 2-14-2-15-7 7-1 13 1 15 7z" fill="#8DA772"/>
<circle cx="50" cy="16" r="5" fill="#D9A3B5"/><circle cx="54" cy="23" r="5" fill="#D9A3B5"/><circle cx="47" cy="27" r="5" fill="#D9A3B5"/>
<circle cx="41" cy="22" r="5" fill="#D9A3B5"/><circle cx="47" cy="22" r="4" fill="#E2C46A"/></g>
<g class="healthy">${flower(30, 40, '#E88AA8', 0.75).replace('class="fl-in"', '')}</g>
<rect x="9" y="38" width="42" height="8" rx="2" fill="#B4631A"/><path d="M12 46h36l-5 20H17z" fill="#C9731F"/></svg>`;

const ground = (w, y) => `<rect x="0" y="${y}" width="${w}" height="8" fill="#6FA15F"/><rect x="0" y="${y + 6}" width="${w}" height="16" rx="4" fill="#8B5E3C"/>`;

const SCENES = {
  '2-1': () => `<svg class="scene" viewBox="0 0 500 100" role="img" aria-label="A tap and hose feed a sprinkler beside a flower bed">
${ground(500, 76)}${tap(12, 32)}
<path d="M46 44c34 0 22 34 64 34s70-6 110-2" fill="none" stroke="#2E8B57" stroke-width="6" stroke-linecap="round"/>
<rect x="216" y="58" width="10" height="20" rx="3" fill="#6E7880"/>
${spray('M221 58c24-40 80-46 124-18')}${spray('M221 58c36-54 140-58 200-14')}
${flower(330, 80, '#E88AA8')}${flower(380, 80, '#9B7BD4')}${flower(430, 80, '#F0A04B')}
<circle cx="478" cy="18" r="10" fill="#F5C344"/></svg>`,
  '2-2': () => `<svg class="scene" viewBox="0 0 500 100" role="img" aria-label="One hose splits to two beds, Zone A and Zone B">
${tap(12, 36)}<rect x="0" y="82" width="200" height="6" fill="#6FA15F"/>
<path d="M46 48c34 0 22 34 64 34s56 0 86 0" fill="none" stroke="#2E8B57" stroke-width="6" stroke-linecap="round"/>
<path d="M196 82c40 0 50-56 104-56" fill="none" stroke="#2E8B57" stroke-width="6" stroke-linecap="round"/>
<path d="M196 82c70 0 120-56 224-56" fill="none" stroke="#2E8B57" stroke-width="6" stroke-linecap="round"/>
<circle cx="196" cy="82" r="6" fill="#6E7880"/>
${spray('M300 32V60')}${spray('M420 32V60')}
<rect class="bed-dry" x="250" y="64" width="100" height="30" rx="6" fill="#C49A6C"/>
<rect class="bed-dry" x="370" y="64" width="100" height="30" rx="6" fill="#C49A6C"/>
<text x="300" y="84" text-anchor="middle" font-size="12" font-weight="600" fill="#1F2A1F">Zone A</text>
<text x="420" y="84" text-anchor="middle" font-size="12" font-weight="600" fill="#1F2A1F">Zone B</text></svg>`,
  '2-3': () => `<svg class="scene" viewBox="0 0 500 76" role="img" aria-label="Frost and wind near seedlings, with a cover to place over them">
<path d="M40 24h28M47 12l14 24M47 36l14-24" fill="none" stroke="#5BA8E0" stroke-width="2.5" stroke-linecap="round"/>
<path d="M96 16c20-7 40 7 60 0M88 30c24-7 48 7 72 0M100 44c18-6 36 6 52 0" fill="none" stroke="#8C969E" stroke-width="2.5" stroke-linecap="round"/>
${ground(500, 58)}${sprout(230, 60)}${sprout(262, 60)}${sprout(294, 60)}
<path class="dome" d="M206 59a56 48 0 0 1 112 0" fill="none" stroke="#4A574A" stroke-width="2"/>
<rect x="384" y="22" width="96" height="38" rx="4" fill="#E3EEDD" stroke="#8DA772" stroke-width="1.5"/>
<path d="M378 24l54-17 54 17" fill="none" stroke="#8DA772" stroke-width="2" stroke-linejoin="round"/>
<text x="432" y="46" text-anchor="middle" font-size="11" font-weight="600" fill="#3E7B45">greenhouse</text></svg>`,
};

const mapStrip = () => {
  const cols = ['#E88AA8', '#9B7BD4', '#F0A04B', '#E88AA8', '#9B7BD4', '#F0A04B'];
  const fl = PUZZLES.map((p, i) => `<g data-id="${p.id}" class="${solved[p.id] && p.id !== fresh ? 'bloom' : ''}">${flower(480 + i * 76, 122, cols[i], 1.9)}
<text x="${480 + i * 76}" y="141" text-anchor="middle" font-size="13" font-weight="700" fill="${solved[p.id] ? '#FFFFFF' : '#D9C2AA'}">${p.stage}.${p.n}</text></g>`).join('');
  return `<svg class="strip ${allSolved() ? 'won' : ''}" viewBox="0 0 920 150" role="img" aria-label="Your garden: one flower blooms for each solved puzzle">
<rect x="0" y="112" width="920" height="10" fill="#6FA15F"/><rect x="0" y="120" width="920" height="30" fill="#8B5E3C"/>
${tap(30, 54)}<path d="M66 67c40 0 30 45 80 45s70-30 120-14 60 12 92 4" fill="none" stroke="#2E8B57" stroke-width="7" stroke-linecap="round"/>
<rect x="354" y="84" width="11" height="22" rx="3" fill="#6E7880"/>
<path d="M360 84c30-52 92-62 150-30" fill="none" stroke="#5BA8E0" stroke-width="3" stroke-dasharray="3 8" stroke-linecap="round"/>
<path d="M360 84c42-74 170-84 260-24" fill="none" stroke="#5BA8E0" stroke-width="3" stroke-dasharray="3 8" stroke-linecap="round"/>
<path d="M360 84c50-96 300-104 460-20" fill="none" stroke="#5BA8E0" stroke-width="3" stroke-dasharray="3 8" stroke-linecap="round"/>
${fl}</svg>`;
};

/* bouquet of dahlias and asters, drawn with loops */
const dahlia = (x, y, r, c, c2) => {
  let s = `<g transform="translate(${x} ${y})">`;
  for (let i = 0; i < 14; i++) s += `<ellipse cx="0" cy="${-r * 0.55}" rx="${r * 0.26}" ry="${r * 0.48}" fill="${c}" stroke="${c2}" stroke-width="1" transform="rotate(${i * 360 / 14})"/>`;
  for (let i = 0; i < 10; i++) s += `<ellipse cx="0" cy="${-r * 0.32}" rx="${r * 0.2}" ry="${r * 0.34}" fill="${c2}" transform="rotate(${i * 36 + 18})"/>`;
  return s + `<circle r="${r * 0.2}" fill="#F5C344"/></g>`;
};
const aster = (x, y, r, c) => {
  let s = `<g transform="translate(${x} ${y})">`;
  for (let i = 0; i < 18; i++) s += `<ellipse cx="0" cy="${-r * 0.55}" rx="${r * 0.11}" ry="${r * 0.45}" fill="${c}" transform="rotate(${i * 20})"/>`;
  return s + `<circle r="${r * 0.3}" fill="#F2B632"/><circle r="${r * 0.14}" fill="#D98E1C"/></g>`;
};
const bouquet = () => {
  const heads = [
    ['a', 66, 168, 24], ['a', 258, 150, 26], ['a', 150, 58, 22], ['a', 232, 214, 21], ['a', 92, 222, 20],
    ['d', 112, 112, 36], ['d', 206, 96, 40], ['d', 160, 170, 32],
  ];
  const stems = heads.map(([, x, y]) => `<path d="M160 300Q${(x + 160) / 2} ${(y + 300) / 2 + 20} ${x} ${y}" fill="none" stroke="#3E7B45" stroke-width="4"/>`).join('');
  const leaves = '<path d="M120 236c-30-6-46-26-48-40 24 0 44 16 48 40z" fill="#5E9E5A"/><path d="M202 232c30-8 46-28 48-42-24 0-44 16-48 42z" fill="#5E9E5A"/>';
  const blooms = heads.map(([k, x, y, r]) => (k === 'd' ? dahlia(x, y, r, '#E88AA8', '#D0607F') : aster(x, y, r, '#9B7BD4'))).join('');
  return `<svg class="bouquet" viewBox="0 0 320 370" role="img" aria-label="A bouquet of pink dahlias and purple asters wrapped in paper with a ribbon">
<path d="M58 196L262 196L176 356L144 356Z" fill="#CFAE7C"/>${stems}${leaves}${blooms}
<path d="M74 232L246 232L174 360L146 360Z" fill="#E7C99A" stroke="#CFAE7C" stroke-width="2"/>
<path d="M106 248l54 22 54-22" fill="none" stroke="#D9BA88" stroke-width="2"/>
<ellipse cx="140" cy="292" rx="22" ry="11" fill="#C2416B" transform="rotate(-20 140 292)"/>
<ellipse cx="180" cy="292" rx="22" ry="11" fill="#C2416B" transform="rotate(20 180 292)"/>
<path d="M156 298l-18 40M164 298l18 40" stroke="#C2416B" stroke-width="6" stroke-linecap="round"/>
<circle cx="160" cy="294" r="8" fill="#A8335A"/></svg>`;
};

/* ---------- shared pieces ---------- */
const topBar = (p) => `<div class="bar"><a class="btn small" href="#map">Garden Map</a>
<p class="where">Stage ${p.stage} · Puzzle ${p.n} of 3</p>
<button class="btn small" type="button" id="hintBtn" aria-expanded="false" aria-controls="hint">Hint</button></div>`;

const nextHref = (p) => {
  const i = PUZZLES.indexOf(p);
  const nxt = PUZZLES.slice(i + 1).find((q) => !solved[q.id]) || PUZZLES.find((q) => !solved[q.id]);
  if (!nxt) return ['#finish', 'Collect your bouquet'];
  return [`#p${nxt.id}`, nxt.stage !== p.stage ? 'Next stage' : 'Next puzzle'];
};

const footer = (p) => {
  const [href, label] = nextHref(p);
  return `<div class="foot"><p class="feedback" id="fb" role="status" aria-live="polite">${solved[p.id] ? 'You solved this one before, so its flower stays in bloom. Play it again any time.' : ''}</p>
<div class="actions"><button class="btn" type="button" id="redo" title="Clear this puzzle and try it again">↺ Start over</button>
<button class="btn go" type="button" id="check">Check</button>
<a class="btn" id="next" href="${href}">${label}</a></div></div>`;
};

const wireHint = (root) => {
  const btn = root.querySelector('#hintBtn');
  const box = root.querySelector('#hint');
  btn.addEventListener('click', () => {
    const open = box.hidden;
    box.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  });
};

const feedback = (msg, kind) => {
  const fb = document.getElementById('fb');
  fb.textContent = msg;
  fb.className = `feedback ${kind || ''}`;
};

const win = (p) => {
  const first = !solved[p.id];
  solved[p.id] = true;
  if (first) fresh = p.id;
  save();
  app.querySelector('.board').classList.add('won');
  feedback(p.success, 'good');
  const [href, label] = nextHref(p);
  const next = document.getElementById('next');
  next.href = href;
  next.textContent = label;
  next.classList.add('go');
  if (first && allSolved()) feedback(`${p.success} That was the last puzzle. Your bouquet is ready!`, 'good');
};

/* ---------- views ---------- */
function viewMap() {
  const done = PUZZLES.filter((p) => solved[p.id]).length;
  const stage = (s, name, sub) => `<section class="stage" aria-labelledby="st${s}">
<p class="eyebrow">STAGE ${s}</p><h2 id="st${s}">${name}</h2><p>${sub}</p>
<div class="pzs">${PUZZLES.filter((p) => p.stage === s).map((p) =>
    `<a class="pz ${solved[p.id] ? 'done' : ''}" href="#p${p.id}" aria-label="Stage ${s} puzzle ${p.n}: ${p.title}${solved[p.id] ? ', solved' : ''}">${p.n}</a>`).join('')}</div></section>`;
  app.innerHTML = `<div class="hero"><h1 tabindex="-1">Discrete Gardens</h1>
<p>Grow your garden with discrete math. Every puzzle you solve makes a flower bloom.</p></div>
<div class="stages">${stage(1, 'Seeding', "Binary, Hex, and Two's Complement")}${stage(2, 'Irrigation and Cover', 'Logic Gates and Truth Tables')}</div>
${mapStrip()}
<div class="mapfoot"><span>${done} of 6 flowers in bloom</span>
${allSolved() ? '<a class="btn go" href="#finish">Collect your bouquet</a>' : ''}
<span><a href="https://adeleka.ca" target="_top">Back to adeleka.ca</a> · <button class="btn small" type="button" id="reset">Reset Progress</button></span></div>`;
  document.getElementById('reset').addEventListener('click', () => {
    solved = {};
    save();
    render();
  });
  if (fresh) {
    const g = app.querySelector(`.strip [data-id="${fresh}"]`);
    fresh = null;
    if (g) requestAnimationFrame(() => setTimeout(() => g.classList.add('bloom'), 250));
  }
}

function viewNumber(p) {
  app.innerHTML = `${topBar(p)}<div class="board">
<div class="brief"><h1 tabindex="-1">${p.title}</h1><p>${p.brief}</p><p class="hint" id="hint" hidden>${p.hint}</p>
<div class="packet">${packetArt(p.packet.color)}<div><small>${p.packet.name}</small><strong>${p.packet.label}</strong></div></div></div>
<div class="work"><div class="digits">${p.digits.map(([d, v]) => `<div class="digit"><b>${d}</b>${v}</div>`).join('')}</div><form class="answer" id="form"><label for="seeds">Seeds to plant</label><input id="seeds" type="number" inputmode="numeric" min="0" max="999" autocomplete="off"></form>
<div class="bed" id="bed" aria-label="Garden bed"></div></div></div>${footer(p)}`;
  const input = document.getElementById('seeds');
  const bed = document.getElementById('bed');
  const drawBed = () => {
    const n = Math.max(0, Math.min(999, parseInt(input.value, 10) || 0));
    const shown = Math.min(n, 36);
    bed.innerHTML = seedling().repeat(shown) + (n > shown ? `<span class="more">+${n - shown}</span>` : '');
    bed.setAttribute('aria-label', `Garden bed with ${n} seeds`);
  };
  const check = () => {
    const v = parseInt(input.value, 10);
    if (Number.isNaN(v)) return feedback('Type how many seeds to plant first.', 'bad');
    if (v === p.answer) return win(p);
    const label = p.packet.label.replace(/[₀-₉]/g, '');
    if (String(v) === label) return feedback(`That reads the label as a decimal number. ${label} is written in another base.`, 'bad');
    feedback(`${v} seeds is not quite right. Add up the place values again.`, 'bad');
  };
  input.addEventListener('input', drawBed);
  document.getElementById('form').addEventListener('submit', (e) => { e.preventDefault(); check(); });
  document.getElementById('check').addEventListener('click', check);
  wireHint(app);
  drawBed();
}

function viewBits(p) {
  const bits = [0, 0, 0, 0, 0, 0, 0, 0];
  const weights = [-128, 64, 32, 16, 8, 4, 2, 1];
  app.innerHTML = `${topBar(p)}<div class="board">
<div class="brief"><h1 tabindex="-1">${p.title}</h1><p>${p.brief}</p><p class="hint" id="hint" hidden>${p.hint}</p>
<div class="packet">${potArt()}<div><small>SOIL NEEDS</small><strong>−6</strong></div></div></div>
<div class="work"><p class="steps">Tap a bit to flip it. The leftmost bit is the sign bit.</p>
<div class="bits">${weights.map((w, i) => `<div class="bit"><button type="button" data-i="${i}" aria-pressed="false" aria-label="Bit worth ${w}">0</button>${w < 0 ? '−128' : w}</div>`).join('')}</div>
<p class="meter">Meter reads: <strong id="val">0</strong></p>
<p class="steps" id="steps">6 = 00000110 → flip every bit → ? → add 1 → ?</p></div></div>${footer(p)}`;
  const val = () => bits.reduce((s, b, i) => s + b * weights[i], 0);
  const show = () => {
    const v = val();
    document.getElementById('val').textContent = v < 0 ? `−${-v}` : String(v);
  };
  app.querySelectorAll('.bit button').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.i;
    bits[i] = 1 - bits[i];
    b.textContent = String(bits[i]);
    b.setAttribute('aria-pressed', String(!!bits[i]));
    show();
  }));
  document.getElementById('check').addEventListener('click', () => {
    if (val() === p.target) {
      document.getElementById('steps').textContent = '6 = 00000110 → flip every bit → 11111001 → add 1 → 11111010';
      return win(p);
    }
    const v = val();
    if (v === 6) return feedback('That is +6. Negative numbers need the sign bit (−128) switched on.', 'bad');
    feedback(`The meter reads ${v < 0 ? '−' + -v : v}, not −6. Try flip-and-add-one on 00000110.`, 'bad');
  });
  wireHint(app);
}

function viewCircuit(p) {
  const placed = {};
  let picked = null;
  const names = p.inputs.map((i) => i.id);
  const rows = Array.from({ length: 2 ** names.length }, (_, r) =>
    Object.fromEntries(names.map((n, k) => [n, !!((r >> (names.length - 1 - k)) & 1)])));
  let sel = rows.length - 1;
  let miss = -1;
  const IW = 132, IH = 40, SW = 72, SH = 48, OW = 120;
  const slotById = Object.fromEntries(p.slots.map((s) => [s.id, s]));
  const inById = Object.fromEntries(p.inputs.map((s) => [s.id, s]));

  const evaluate = (env) => {
    const v = { ...env };
    for (const s of p.slots) {
      const g = placed[s.id];
      const args = s.in.map((k) => v[k]);
      v[s.id] = g && args.every((a) => a !== undefined) ? GATES[g].f(...args) : undefined;
    }
    return v;
  };
  const srcPoint = (id) => (inById[id] ? [inById[id].x + IW, inById[id].y + IH / 2] : [slotById[id].x + SW, slotById[id].y + SH / 2]);
  const bit = (b) => (b === undefined ? '–' : b ? 'T' : 'F');
  const tf = (b, extra = '') => (b === undefined ? `<td class="${extra}">–</td>` : `<td class="${b ? 'is-t' : 'is-f'} ${extra}">${b ? 'T' : 'F'}</td>`);
  const word = (b) => (b ? 'on (T)' : 'off (F)');

  app.innerHTML = `${topBar(p)}<div class="board wide">
<div class="brief"><h1 tabindex="-1">${p.title}</h1><p>${p.brief}</p><p class="hint" id="hint" hidden>${p.hint}</p>
<div class="ttnote"><strong>Reading the table</strong>
<p>Each row is one situation in the garden. <b class="is-t">T</b> means true (yes) and <b class="is-f">F</b> means false (no).</p>
<p><b>Needs</b> is what the garden should do. <b>Circuit</b> is what your circuit does. Solve it by making every row match.</p></div>
<table class="tt" id="tt"></table><p class="tthelp">Press ▸ on a row to light up those values on the wires.</p></div>
<div class="work"><div class="palette" role="group" aria-label="Gates"><span>Gates</span>${p.palette.map((g) =>
    `<button class="gate" type="button" draggable="true" data-g="${g}" aria-pressed="false">${g}</button>`).join('')}</div>
<p class="tthelp">Pick a gate, then a dashed slot (or drag it there). Pick a filled slot to clear it.</p>
<div class="circuit-wrap"><div class="circuit" id="circ" style="height:${p.h}px"></div></div>
${SCENES[p.id]()}</div></div>${footer(p)}`;

  const circ = document.getElementById('circ');
  const tt = document.getElementById('tt');

  const draw = () => {
    const v = evaluate(rows[sel]);
    let wires = '';
    const wire = (from, tx, ty) => {
      const [sx, sy] = srcPoint(from);
      const mx = tx - 18;
      const cls = v[from] === undefined ? 'unk' : v[from] ? 'on' : 'off';
      wires += `<path class="wire ${cls}" d="M${sx} ${sy}H${mx}V${ty}H${tx}"/>`;
    };
    p.slots.forEach((s) => s.in.forEach((k, j) => wire(k, s.x, s.y + (SH * (j + 1)) / (s.in.length + 1))));
    wire(p.out.from, p.out.x, p.out.y + SH / 2);
    circ.innerHTML = `<svg width="560" height="${p.h}" aria-hidden="true">${wires}</svg>
${p.inputs.map((i) => `<div class="node in" style="left:${i.x}px;top:${i.y}px;width:${IW}px;height:${IH}px">${i.label}<i>${bit(v[i.id])}</i></div>`).join('')}
${p.slots.map((s) => `<button type="button" class="node slot ${placed[s.id] ? 'filled' : ''}" data-s="${s.id}" style="left:${s.x}px;top:${s.y}px;width:${SW}px;height:${SH}px"
 aria-label="${placed[s.id] ? `${placed[s.id]} gate, pick to clear` : `Empty slot with ${s.in.length} input${s.in.length > 1 ? 's' : ''}`}">${placed[s.id] || '?'}</button>`).join('')}
<div class="node out" style="left:${p.out.x}px;top:${p.out.y}px;width:${OW}px;height:${SH}px">${p.out.label}<i>${bit(v[p.out.from])}</i></div>`;
    circ.querySelectorAll('.slot').forEach((el) => {
      el.addEventListener('click', () => place(el.dataset.s, picked));
      el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('drop'); });
      el.addEventListener('dragleave', () => el.classList.remove('drop'));
      el.addEventListener('drop', (e) => { e.preventDefault(); place(el.dataset.s, e.dataTransfer.getData('text/plain')); });
    });
    tt.innerHTML = `<thead><tr><th><span class="sr">Show</span></th>${p.inputs.map((i) => `<th>${i.short || i.label}</th>`).join('')}<th>Needs</th><th>Circuit</th></tr></thead>
<tbody>${rows.map((r, k) => {
      const mine = evaluate(r)[p.out.from];
      const need = p.target(r);
      const wrong = mine !== undefined && mine !== need;
      return `<tr class="${k === sel ? 'sel' : ''} ${k === miss ? 'miss' : ''}"><td><button type="button" data-r="${k}" aria-label="Show row ${k + 1} on the wires" aria-pressed="${k === sel}">▸</button></td>
${names.map((n) => tf(r[n])).join('')}${tf(need, 'need')}${tf(mine, wrong ? 'no' : '')}</tr>`;
    }).join('')}</tbody>`;
    tt.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { sel = +b.dataset.r; draw(); }));
  };

  const place = (sid, g) => {
    const s = slotById[sid];
    miss = -1;
    if (!g) {
      if (placed[sid]) { delete placed[sid]; feedback('Slot cleared.'); }
      else feedback('Pick a gate first, then a slot.');
    } else if (GATES[g].n !== s.in.length) {
      feedback(`${g} takes ${GATES[g].n} wire${GATES[g].n > 1 ? 's' : ''}, but this slot has ${s.in.length}.`, 'bad');
    } else {
      placed[sid] = g;
      feedback(`${g} placed.`);
    }
    picked = null;
    app.querySelectorAll('.gate').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    draw();
  };

  app.querySelectorAll('.gate').forEach((b) => {
    b.addEventListener('click', () => {
      picked = picked === b.dataset.g ? null : b.dataset.g;
      app.querySelectorAll('.gate').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.g === picked)));
    });
    b.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', b.dataset.g));
  });

  document.getElementById('check').addEventListener('click', () => {
    if (p.slots.some((s) => !placed[s.id])) { miss = -1; draw(); return feedback('Fill every slot before checking.', 'bad'); }
    miss = rows.findIndex((r) => evaluate(r)[p.out.from] !== p.target(r));
    if (miss < 0) { draw(); return win(p); }
    sel = miss;
    draw();
    const r = rows[miss];
    const desc = p.inputs.map((i) => `${i.label} is ${r[i.id] ? 'T' : 'F'}`).join(', ');
    feedback(`Wilted: when ${desc}, the ${p.out.label.toLowerCase()} should be ${word(p.target(r))}, but your circuit has it ${word(evaluate(r)[p.out.from])}.`, 'bad');
  });
  wireHint(app);
  draw();
}

function viewFinish() {
  if (!allSolved()) {
    app.innerHTML = `<div class="hero"><h1 tabindex="-1">Not quite yet</h1><p>Solve all 6 puzzles to collect your bouquet.</p></div><a class="btn go" href="#map">Back to the garden</a>`;
    return;
  }
  const cols = ['#E88AA8', '#9B7BD4', '#F5C344', '#F0A04B'];
  const petals = Array.from({ length: 18 }, (_, i) =>
    `<span class="petal" aria-hidden="true" style="left:${(i * 37) % 100}%;background:${cols[i % 4]};animation-duration:${6 + (i % 5)}s;animation-delay:${(i % 6) * 0.8}s"></span>`).join('');
  app.innerHTML = `<section class="finish">${petals}<div>
<h1 tabindex="-1">Your garden is in full bloom!</h1>
<p>What a fruitful season. You solved all six puzzles and every bed is thriving.</p>
<ul><li>Counted seeds in binary and hexadecimal</li><li>Balanced the soil with two's complement</li>
<li>Wired AND, NOT, XOR and OR gates to run the irrigation and frost cover</li><li>Checked every row of every truth table</li></ul>
<p>For all that careful gardening, please accept this bouquet of <strong>dahlias</strong> and <strong>asters</strong>.</p>
<div class="actions"><a class="btn go" href="#map">Back to the garden</a>
<button class="btn" type="button" id="again">Play again</button><a class="btn" href="https://adeleka.ca" target="_top">Visit adeleka.ca</a></div></div>
${bouquet()}</section>`;
  document.getElementById('again').addEventListener('click', () => {
    solved = {};
    save();
    location.hash = '#map';
  });
}

/* ---------- router ---------- */
function render() {
  const h = location.hash.slice(1);
  // puzzle addresses look like #p1-2 (stage 1, puzzle 2); older #p-1-2 links still work
  const m = h.match(/^p-?(\d-\d)$/);
  const p = m ? byId[m[1]] : null;
  if (p && h.startsWith('p-')) history.replaceState(null, '', `#p${p.id}`);
  if (p) {
    ({ number: viewNumber, bits: viewBits, circuit: viewCircuit })[p.type](p);
    document.getElementById('redo').addEventListener('click', () => {
      render();
      feedback('Fresh start. Everything is cleared, so give it another go.');
    });
  } else if (h === 'finish') viewFinish();
  else viewMap();
  document.title = p ? `${p.title} · Discrete Gardens` : h === 'finish' ? 'You did it! · Discrete Gardens' : 'Discrete Gardens';
  const h1 = app.querySelector('h1');
  if (h1 && h) h1.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
/* ---------- playing inside a post on the same site ----------
   Shows an "open full screen" link that opens a new tab on the same screen.
   Solved puzzles carry over because both tabs read the same saved progress. */
let parentDoc = null;
try { if (window.parent !== window && window.parent.location.host === location.host) parentDoc = window.parent.document; } catch (e) { parentDoc = null; }
if (parentDoc) {
  const bar = document.createElement('div');
  bar.className = 'embedbar';
  bar.innerHTML = '<span>Playing inside the post</span><a class="btn small" id="popout" target="_blank" rel="noopener">Open full screen ↗</a>';
  document.body.insertBefore(bar, app);
}
const syncLinks = () => {
  const href = location.href;
  const pop = document.getElementById('popout');
  if (pop) pop.href = href;
  if (parentDoc) parentDoc.querySelectorAll('a[data-game-link]').forEach((a) => { a.href = href; });
};

/* progress solved in another tab (or the full-screen copy) shows up here too */
window.addEventListener('storage', (e) => {
  if (e.key !== STORE) return;
  try { solved = JSON.parse(e.newValue) || {}; } catch (err) { solved = {}; }
  const h = location.hash.slice(1);
  if (!/^p-?\d-\d$/.test(h)) render();
});

window.addEventListener('hashchange', () => { render(); syncLinks(); });
render();
syncLinks();
})();
