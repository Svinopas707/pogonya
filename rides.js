'use strict';
// Зима и «Новогодние рейсы». Грузится перед game.js: здесь только данные и функции, всё из game.js берётся при вызове.

// ---------- зима ----------
// город заснежен с декабря по февраль, рейсы зимние всегда. Для проверки: ?winter=0 или ?winter=1
let winter = false;
function season() {
  const q = /[?&]winter=([01])/.exec(location.search); if (q) return q[1] === '1';
  const m = new Date().getMonth(); return m === 11 || m <= 1;
}
const GROUND_W = {
  asph: '#6b7078', asph2: '#626770', asph3: '#777c84', line: '#e4e4de', curb: '#e3e9ee', walk: '#c6cfd7', walk2: '#b9c4cd',
  grass: '#e2e8ed', grass2: '#d3dce4', grass3: '#eef2f5', dirt: '#cdd2d6', dirt2: '#bfc6cb', pav: '#d0d6da', pav2: '#c1c9cf',
  sand: '#ccd6de', bed: '#d3dce4', bed2: '#c3ced8', water: '#a8cadb', water2: '#d2e5ee', slab: '#b2b7ba', slab2: '#a3a9ad',
  pot: '#4b4f56', patch: '#595e66', fl1: '#eef2f5', fl2: '#d3dce4', fl3: '#eef2f5', deep: '#2c5570', deep2: '#4a7690',
};
let GROUND_S = null;
function setWinter(v) {
  if (!GROUND_S) GROUND_S = Object.assign({}, GROUND);
  if (v === winter) return;
  winter = v; Object.assign(GROUND, v ? GROUND_W : GROUND_S); blocks.clear();
}
// снег на всём, что смотрит вверх; берёзы и кусты без листвы, в инее; арбузы зимой становятся мандаринами
const NO_SNOW = /^(ramp|lamp|sign|cone|barrier|shlag|pump|man_|elka|drift|snowman)/;
function snowy(key, sz, f) {
  const bare = /^(birch|bush)/.test(key);
  return (x, y, z) => {
    const m = f(x, y, z); if (!m) return null;
    if (key === 'melons') return m === 'melon' ? 'mand' : 'mand2';
    if (bare && (m === 'leaf' || m === 'leaf2' || m === 'bush' || m === 'bush2')) { const h = hash(x, y * 17 + z, 77); return h < 0.4 ? null : h < 0.7 ? 'twig' : 'snow2'; }
    if ((z === sz - 1 || !f(x, y, z + 1)) && hash(x >> 1, y >> 1, z) < 0.9) return 'snow';
    return m;
  };
}
const MW = {
  drift: v => stat('drift' + v, 16, 9, 5, (x, y, z) => { const dx = (x - 7.5) / 8, dy = (y - 4) / 4.6; return z <= (1 - dx * dx - dy * dy) * (4.4 + v * 0.4) + (hash(x, y, v) - 0.5) ? (z < 1 ? 'snow2' : 'snow') : null; }),
  snowman: () => stat('snowman', 9, 9, 17, (x, y, z) => {
    if (y === 7 && x === 4 && z === 13) return 'pO';
    if (y >= 6 && z === 14 && (x === 3 || x === 5)) return 'blk';
    if (z === 9 && (x === 0 || x === 8) && y === 4) return 'twig';
    for (const [cz, r] of [[3, 4.1], [8.5, 3.2], [13, 2.4]]) if ((x - 4) ** 2 + (y - 4) ** 2 + (z - cz) ** 2 <= r * r) return 'snow';
    return z >= 15 && Math.abs(x - 4) <= 2 && Math.abs(y - 4) <= 2 ? 'kB' : null;
  }),
  // главная ёлка на площади: ярусы, шары, звезда
  elka: () => stat('elka', 26, 26, 46, (x, y, z) => {
    const dx = x - 12.5, dy = y - 12.5, d = Math.hypot(dx, dy);
    if (z >= 42) return d < 2.2 ? 'slY' : null;
    if (z < 4) return d < 2.2 ? 'trunk' : null;
    const r = (1 - (z - 4) / 38) * 11 + ((41 - z) % 9) * 0.25 + 0.8;
    if (d > r) return null;
    if (d > r - 1.3) { const h = hash(x, y * 3, z); if (h < 0.05) return 'signR'; if (h < 0.09) return 'slY'; if (h > 0.86) return 'snow'; }
    return (41 - z) % 9 < 3 ? 'pine2' : 'pine';
  }),
  man: k => stat('man_' + k, 8, 6, k === 'kid' ? 10 : 14, (x, y, z) => {
    const C = { ded: ['signR', 'signR'], baba: ['kB', 'slR'], muzh: ['cam2', 'trunk'], kid: ['kY', 'kG'], prod: ['whit', 'kR'] }[k], h = k === 'kid' ? 3 : 0;
    const zz = z + (z > 3 ? h : 0), bx = x >= 1 && x <= 6, inn = x >= 2 && x <= 5 && y >= 1 && y <= 4;
    if (zz < 3) return inn && x !== (zz < 2 ? 3.5 : -1) && (x <= 3 || x >= 4) ? 'blk' : null;
    if (zz <= 8) { if (!(bx && y >= 1 && y <= 4)) return null; if (k === 'ded') { if (zz === 3 || x === 1 || x === 6 && zz < 5) return 'snow'; if (y === 4 && zz >= 6 && x >= 2 && x <= 5) return 'snow'; } return C[0]; }
    if (zz <= 11) { if (!inn) return null; if (y === 4) return k === 'ded' && zz === 9 ? 'snow' : 'skin'; return zz === 11 && k === 'ded' ? 'snow' : C[1]; }
    return x >= 2 && x <= 5 && y >= 1 && y <= 3 && (zz === 12 || k === 'ded') ? C[1] : null;
  }),
};
// что зима добавляет к готовому кварталу: сугробы у бордюра, снеговики, лёд на дорогах, замёрзшие река и пруд
function winterize(b) {
  const r = rng(hash(b.bx, b.by, SEED + 777) * 4294967296 + 11), kind = rowKind(b.by);
  const prop = (k, s, x, y) => { const o = { s, x: b.ox + x, y: b.oy + y, prop: k, down: false }; o.hb = [o.x + 1, o.y + 1, s.sx - 2, s.sy - 2]; b.objs.push(o); b.props.push(o); };
  for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) { if (r() < 0.6) prop('drift', MW.drift(Math.floor(r() * 3)), 12 + r() * 124, 2); else if (!kind) prop('drift', MW.drift(Math.floor(r() * 3)), 1, 14 + r() * 120); }
  if (['park', 'square', 'khrush', 'private', 'fair'].includes(b.type) && r() < 0.55) prop('snowman', MW.snowman(), 12 + r() * 20, 14 + r() * 8);
  b.ice = [];
  if (Math.abs(b.bx - SX) + Math.abs(b.by - SY) > 0 && r() < 0.36) {
    if (!kind && r() < 0.5) b.ice.push({ x: b.bx * P + 12 + r() * 20, y: b.oy + 40 + r() * 70, rx: 13 + r() * 6, ry: 24 + r() * 14 });
    else b.ice.push({ x: b.ox + 40 + r() * 70, y: b.by * P + 12 + r() * 20, rx: 24 + r() * 14, ry: 12 + r() * 6 });
  }
  if (b.pond) b.ice.push({ x: b.ox + b.pond.x + b.pond.w / 2, y: b.oy + b.pond.y + b.pond.h / 2, rx: b.pond.w / 2 - 4, ry: b.pond.h / 2 - 4, pond: true });
  return b;
}
function iceAt(x, y) {
  if (!winter) return false;
  const bx = Math.floor(x / P), by = Math.floor(y / P), lx = x - bx * P, ly = y - by * P;
  if (rowKind(by) === 'river' && lx > R && ly > RIV_Y0 && ly < RIV_Y1) return true;
  if (RIDE && RIDE.slick && (lx < R || ly < R)) return true;
  for (const q of getBlock(bx, by).ice || []) { const dx = (x - q.x) / q.rx, dy = (y - q.y) / q.ry; if (dx * dx + dy * dy < 1) return true; }
  return false;
}
const ICE_GRIP = 0.34;
function winterGround(b, g) {
  const r = rng(hash(b.bx, b.by, SEED + 555) * 4294967296 + 5), px = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w || 1, h || 1); };
  const kind = rowKind(b.by);
  if (RIDE && RIDE.slick) {
    g.fillStyle = 'rgba(178,214,230,0.55)'; g.fillRect(0, 0, P, R); g.fillRect(0, R, R, I);
    for (let i = 0; i < 46; i++) { const v = r() < 0.5; px('#dcedf4', v ? r() * (R - 6) : r() * P, v ? r() * P : r() * (R - 2), 3 + r() * 6, 1); }
  }
  // снег намело к бордюрам, посередине накатано
  for (let i = 0; i < 260; i++) { const e = Math.floor(r() * r() * 7), s = r() < 0.5, along = r() * P; if (kind !== 'river' && kind !== 'rail' || along < R) px(r() < 0.5 ? '#e2e8ed' : '#cbd5dd', s ? e : R - 1 - e, along, 1, 2); px(r() < 0.5 ? '#e2e8ed' : '#cbd5dd', along, s ? e : R - 1 - e, 2, 1); }
  for (const q of b.ice || []) {
    const cx = q.x - b.bx * P, cy = q.y - b.by * P;
    for (let y = -Math.floor(q.ry); y <= q.ry; y++) { const w = Math.floor(Math.sqrt(Math.max(0, 1 - (y / q.ry) ** 2)) * q.rx + (q.pond ? 0 : (r() - 0.5) * 3)); if (w > 0) px(q.pond ? '#b4d3e1' : '#9fc4d6', cx - w, cy + y, w * 2, 1); }
    for (let i = 0; i < q.rx * q.ry / 28; i++) { const a = r() * TAU, k = Math.sqrt(r()) * 0.75; px('#e4f1f6', cx + Math.cos(a) * k * q.rx, cy + Math.sin(a) * k * q.ry, 2 + r() * 5, 1); }
  }
  if (kind === 'river') for (let i = 0; i < 14; i++) { let x = R + r() * I, y = RIV_Y0 + 4 + r() * (RIV_Y1 - RIV_Y0 - 8); for (let k = 0; k < 14; k++) { if (x > R && x < P && y > RIV_Y0 && y < RIV_Y1) px('#86aec4', x, y); x += r() * 2; y += (r() - 0.5) * 2; } }
}
// гирлянды между фонарями и огоньки на ёлке: рисуются поверх вечерней темноты
const BULB = ['#e0503f', '#f0c040', '#5fbf6a', '#5a9ae0'], BULB_RGB = ['224,80,63', '240,192,64', '95,191,106', '90,154,224'];
function winterLights(cx, cy, bx0, bx1, by0, by1) {
  if (!winter) return;
  const tick = time * 2 | 0, night = run && run.night && mode !== 'menu' && mode !== 'garage' && mode !== 'shop';
  const bulb = (x, y, i) => {
    if (x < -8 || x > BW + 8 || y < -8 || y > BH + 8) return; const on = (i + tick) % 3 !== 0, c = i & 3;
    if (on && night) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(glowSpr(BULB_RGB[c]), x - 6, y - 6, 13, 13); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    g.fillStyle = on ? BULB[c] : '#5a5e64'; g.fillRect(x, y, 2, 2);
  };
  for (let by = by0; by <= by1 + 1; by++) for (let bx = bx0; bx <= bx1; bx++) {
    const b = getBlock(bx, by);
    if (b.dist !== 'prom') {
      if (!b.lamps) b.lamps = b.props.filter(o => o.prop === 'lamp' && o.y === b.oy).sort((p, q) => p.x - q.x);
      for (let i = 0; i + 1 < b.lamps.length; i++) {
        const p = b.lamps[i], q = b.lamps[i + 1]; if (p.down || q.down) continue;
        const n = Math.round((q.x - p.x) / 6);
        for (let k = 1; k < n; k++) { const t = k / n, x = Math.round(lerp(p.x, q.x, t) + 2 - cx), y = Math.round(p.y - 21 + Math.sin(t * Math.PI) * 6 - cy); g.fillStyle = '#3e4148'; g.fillRect(x - 3, y, 4, 1); bulb(x, y + 1, k); }
      }
    }
    if (b.elka) for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 1.15, rr = (1 - t) * 10 + 1, dy = Math.sin(a); if (dy < -0.2) continue; bulb(Math.round(b.elka.x + Math.cos(a) * rr - cx), Math.round(b.elka.y + dy * rr - 5 - t * 36 - cy), i); }
  }
}
function snowfall(cx, cy) {
  if (!winter) return;
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 80; i++) {
    const k = 1 + (i % 4) * 0.12, w = BW + 8, h = BH + 8;
    const x = (((hash(i, 1, 3) * w + Math.sin(time * 0.8 + i) * 5 + time * 7 - cx * k) % w) + w) % w, y = (((hash(i, 2, 3) * h + time * (22 + i % 5 * 5) - cy * k) % h) + h) % h;
    g.globalAlpha = 0.5 + (i % 3) * 0.2; const s = i % 7 ? 1 : 2; g.fillRect(x | 0, y | 0, s, s);
  }
  g.globalAlpha = 1;
}

// ---------- рейсы ----------
// точка: [квартал x, квартал y, что здесь, кто встречает]. Этапы по порядку, точки внутри этапа в любом порядке, последний этап финиш.
// Карта у рейса своя и постоянная (seed кратен 6: переезды в рядах 2, 8, 14, −4, −10, река в рядах 5, 11, −7).
let RIDE = null;
const RIDES = [
  { id: 'elka', name: 'Ёлка для бабы Зины', cargo: 'Ёлка', model: 'tree', seed: 600, wanted: 0, after: 1, cops: 1, k: 1.25, frag: 1.3,
    text: 'Забери ёлку на базаре, она поедет на крыше. Каждый удар сбивает ветки, а баба Зина ждёт пушистую.',
    st: [[[4, -2, 'Ёлка на крыше', 'prod']], [[8, 2, '', 'baba']]], win: 'Баба Зина уже достала игрушки', lose: 'От ёлки осталась палка' },
  { id: 'tort', name: 'Торт к курантам', cargo: 'Торт', model: 'cake', seed: 1206, wanted: 1, cops: 1, k: 1.2, frag: 1.6,
    text: 'Торт с розочками ждёт в кулинарии. Успей к бабушке до боя курантов и не помни крем.',
    st: [[[3, 3, 'Торт у тебя', 'prod']], [[-5, -2, '', 'baba']]], win: 'Успел! Куранты бьют, торт режут', lose: 'Торт всмятку', late: 'Куранты пробили без торта' },
  { id: 'mandarin', name: 'Мандариновый запас', cargo: 'Мандарины', model: 'mand', seed: 1812, wanted: 1, cops: 1, k: 1.25, frag: 0.8,
    text: 'Собери четыре ящика мандаринов по району. Порядок любой, рассыпать нельзя.',
    st: [[[3, 1, 'Ящик мандаринов', 'prod'], [5, -3, 'Ящик мандаринов', 'muzh'], [-2, -2, 'Ящик мандаринов', 'prod'], [0, 3, 'Ящик мандаринов', 'muzh']], [[-5, 1, '', 'kid']]], win: 'Весь подъезд пахнет мандаринами', lose: 'Мандарины раскатились по дороге' },
  { id: 'ded', name: 'Дед Мороз проспал', cargo: 'Дед Мороз', model: 'ded', seed: 2400, wanted: 2, after: 3, cops: 3, k: 1.15, frag: 0.9,
    text: 'Утренник начался, а Дед Мороз только вышел из дома. Садик ждёт, патруль уже на хвосте.',
    st: [[[2, -3, 'Дед Мороз сел', 'ded']], [[-7, 3, '', 'kid']]], win: 'Дети кричат, Дед Мороз слегка качается', lose: 'Деда Мороза укачало, пошёл пешком' },
  { id: 'poezd', name: 'Проскочить до поезда', cargo: 'Открытки', model: 'gifts', seed: 3000, wanted: 1, cops: 1, k: 1.45, frag: 0.6, trains: true, loaded: true,
    text: 'Развези открытки за линию. Впереди три переезда, и к каждому идёт поезд. Проскочи или сделай круг.',
    st: [[[2, 4, 'Первая открытка', 'baba']], [[-1, 10, 'Вторая открытка', 'muzh']], [[2, 15, '', 'kid']]], win: 'Открытки на месте раньше почты', lose: 'Открытки разлетелись по снегу' },
  { id: 'led', name: 'Гололёд', cargo: 'Хрусталь', model: 'cake', seed: 3606, wanted: 1, cops: 2, k: 1.5, frag: 0.85, slick: true,
    text: 'Ночью дороги залило, весь город как каток. Поворачивай заранее и не дёргай руль: в багажнике хрусталь.',
    st: [[[4, 1, 'Хрусталь погружен', 'baba']], [[-2, -3, 'Салатница сверху', 'baba']], [[3, 3, '', 'muzh']]], win: 'Бокалы целы, можно чокаться', lose: 'Теперь это не сервиз, а мозаика' },
  { id: 'salut', name: 'Салют в багажнике', cargo: 'Салют', model: 'rockets', seed: 4200, wanted: 2, after: 3, cops: 3, k: 1.1, frag: 1.05, night: true,
    text: 'Довези ящик салютов до площади. От каждого удара одна ракета улетает сама.',
    st: [[[-4, 2, 'Салют погружен', 'muzh']], [[6, -3, '', 'kid']]], win: 'Весь район на улице, залп!', lose: 'Салют отстрелялся по дороге' },
  { id: 'olivie', name: 'Тазик оливье', cargo: 'Оливье', model: 'bowl', seed: 4806, wanted: 2, cops: 2, k: 1.25, frag: 0.65, spikes: true,
    text: 'Горошек, колбаса, майонез и картошка лежат в разных концах района. Гости уже за столом.',
    st: [[[4, 2, 'Горошек', 'prod'], [2, -4, 'Колбаса', 'prod'], [-4, -1, 'Майонез', 'prod'], [-2, 4, 'Картошка', 'muzh']], [[3, 0, '', 'baba']]], win: 'Тазик полный, гости довольны', lose: 'Оливье на обивке' },
  { id: 'most', name: 'Подарки за реку', cargo: 'Подарки', model: 'gifts', seed: 5400, wanted: 2, cops: 2, k: 1.25, frag: 0.6, gaps: true, loaded: true,
    text: 'Мосты разобрали до весны. Разгонись и прыгай с трамплина или дуй в обход по льду.',
    st: [[[2, 6, 'Первый подарок', 'baba']], [[-2, 9, 'Второй подарок', 'muzh']], [[1, 13, '', 'kid']]], win: 'За рекой тоже Новый год', lose: 'Подарки уплыли' },
  { id: 'ploshad', name: 'Ёлка с площади', cargo: 'Ёлка', model: 'big', seed: 6006, wanted: 3, after: 5, cops: 6, k: 1.3, frag: 0.8, night: true, spikes: true, block: true,
    text: 'Главную ёлку списали, забирай. За тобой поедет весь райцентр с вертолётом.',
    st: [[[3, -2, 'Главная ёлка твоя', 'muzh']], [[-7, 7, '', 'ded']]], win: 'Ёлка во дворе, весь район в гостях', lose: 'Ёлку ощипали до ствола' },
];
const RIDE_DMG = 0.4; // в рейсе удары мягче: важен груз, а не выживание
const M_PX = 4; // пикселей в метре: машина 16 px, это 4 м
const ridePt = q => ({ x: q[0] * P + R + 78, y: q[1] * P + R / 2, name: q[2], who: q[3], done: false });
const manh = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
// длина оставшегося пути по улицам: внутри этапа идём к ближайшей
function rideLeft(from, stages, k) {
  let p = from, d = 0;
  for (let s = k; s < stages.length; s++) { const rest = stages[s].filter(q => !q.done); while (rest.length) { rest.sort((a, b) => manh(p, a) - manh(p, b)); const n = rest.shift(); d += manh(p, n); p = n; } }
  return d;
}
const rideStars = i => (save.rides && save.rides[RIDES[i].id]) || 0;
const rideOpen = i => i === 0 || rideStars(i - 1) > 0;
const rideSum = () => RIDES.reduce((s, _, i) => s + rideStars(i), 0);
const rideNext = () => { const i = RIDES.findIndex((_, k) => !rideStars(k)); return i < 0 ? RIDES.length - 1 : i; };

async function startRide(i) {
  if (adBusy) return;
  if (adsOn() && save.runs >= 3 && save.runs % 3 === 0 && save.adRun !== save.runs) { save.adRun = save.runs; adBusy = true; Snd.duck(true); await Platform.fullscreen(); Snd.duck(false); adBusy = false; }
  startRun({ ride: i });
}
// вызывается из startRun, когда машина и run готовы
function rideInit(i) {
  const D = RIDES[i], stages = D.st.map(s => s.map(ridePt)), start = { x: player.x, y: player.y };
  const total = rideLeft(start, stages, 0);
  run.ride = { i, def: D, stages, k: 0, total, limit: Math.round(total / 66 * D.k + 10), cargo: 100, has: !!D.loaded, got: 0, cont: false, tick: 0 };
  run.ride.left = run.ride.limit; run.stars = D.wanted; run.night = !!D.night; run.spawnT = 4;
  player.a = stages[0].slice().sort((a, b) => manh(start, a) - manh(start, b))[0].x >= player.x ? 0 : Math.PI;
  player.vx = Math.cos(player.a) * player.spd; player.vy = 0;
  popup(W2 / 2, H2 * 0.3, D.name, '#e8b83a', 2.2, true);
  if (save.tut || save.tutR) rideSay();
}
function rideSay() {
  const Q = run.ride, fin = Q.k === Q.stages.length - 1;
  popup(W2 / 2, H2 * 0.38, fin ? 'Теперь к финишу' : Q.stages[Q.k].length > 1 ? 'Собери всё по стрелкам' : 'Езжай по стрелке', '#efe8d6', 2.4);
}
const rideHere = q => Math.abs(player.x - q.x) < 14 && Math.abs(player.y - q.y) < R / 2 + 5 && player.air <= 0;
function rideStep(dt) {
  const Q = run.ride, D = Q.def; if (!tutActive()) Q.left -= dt;
  if (Q.left < 10 && Math.ceil(Q.left) !== Q.tick) { Q.tick = Math.ceil(Q.left); Snd.alarm(); }
  for (const q of Q.stages[Q.k]) {
    if (q.done || !rideHere(q)) continue;
    q.done = true;
    if (Q.k === Q.stages.length - 1) return rideWin();
    Q.has = true; Q.got++; Snd.bonus(); popupW(q.x, q.y - 18, q.name, '#8fc25a');
    if (Q.stages[Q.k].every(p => p.done)) { Q.k++; if (D.after) run.stars = D.after; rideSay(); Snd.music(run.stars >= 5 ? 3 : run.stars >= 3 ? 2 : 1); }
    else popup(W2 / 2, H2 * 0.3, `${Q.stages[Q.k].filter(p => p.done).length} из ${Q.stages[Q.k].length}`, '#8fc25a', 1.4, true);
    return;
  }
  if (Q.left <= 0) rideFail('late');
}
// удар по машине или по мелочи портит груз
function rideHit(d) {
  const Q = run.ride; if (!Q || !Q.has || run.over || tutActive() || run.fx.shield > 0) return;
  const loss = Math.min(22, d * Q.def.frag), was = Q.cargo; Q.cargo = Math.max(0, Q.cargo - loss);
  const col = { tree: ['#3f6b45', '#335a3b'], big: ['#3f6b45', '#e0503f', '#f0c040'], cake: ['#efe8d6', '#e48aa8'], mand: ['#e88a2f', '#f0a850'], rockets: BULB, bowl: ['#efe8d6', '#8fc25a'], gifts: BULB, ded: ['#e9eef2', '#c0392b'] }[Q.def.model];
  for (let i = 0; i < Math.min(14, 3 + loss); i++) parts.push({ x: player.x, y: player.y, z: 9, vx: player.vx * 0.3 + (Math.random() - 0.5) * 70, vy: player.vy * 0.3 + (Math.random() - 0.5) * 70, vz: 15 + Math.random() * 30, life: 0.8, max: 0.8, col: col[i % col.length], size: 2, grow: 0 });
  if (Q.def.model === 'rockets' && Math.floor(was / 10) > Math.floor(Q.cargo / 10)) salvo(player.x + (Math.random() - 0.5) * 60, player.y + (Math.random() - 0.5) * 30, 46);
  if (Q.cargo <= 0) rideFail('cargo');
}
function salvo(x, y, z) {
  const c = BULB[Math.floor(Math.random() * 4)];
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, v = 30 + Math.random() * 30; parts.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: 10 + Math.random() * 14, life: 0.9, max: 0.9, col: i % 4 ? c : '#fffbe8', size: 2, grow: 0 }); }
  Snd.pop();
}
function rideStop() {
  run.over = true; mode = 'over'; run.tut = -1; hint(null); Platform.gameplay(false); Snd.music(0);
  Snd.engine(0, false); Snd.siren(0, 0); Snd.screech(0); checkTasks();
}
function rideWin() {
  const Q = run.ride, D = Q.def; if (run.over) return; rideStop();
  const st = Q.cargo >= 80 ? 3 : Q.cargo >= 50 ? 2 : 1, was = rideStars(Q.i), fresh = Math.max(0, st - was);
  save.rides = save.rides || {}; save.rides[D.id] = Math.max(st, was);
  run.earned = run.coins + 20 * st + 80 * fresh; save.coins += run.earned; save.runs++; ach('first');
  if (!run.xpDone) { addXp(Math.floor(run.t) + st * 15); run.xpDone = true; }
  writeSave(true); run.overFx = 1.6; Snd.star(); Snd.fix();
  for (let i = 0; i < 4; i++) setTimeout(() => { if (mode === 'over' && run && run.ride === Q) { run.overFx = 1.4; salvo(cam.x + (Math.random() - 0.5) * BW * 0.7, cam.y + (Math.random() - 0.3) * BH * 0.4, 30); } }, i * 280);
  setTimeout(() => { if (mode === 'over' && run.ride === Q) rideEndUI(st, fresh); }, 1100);
}
function rideFail(why) {
  const Q = run.ride; if (run.over) return; rideStop(); Q.why = why; Q.st = 0;
  save.runs++; run.earned = run.coins; save.coins += run.earned; writeSave(true);
  if (why === 'crash' || why === 'drown') { player.dead = true; boom(player.x, player.y); stopT = 0.15; run.wf = 0.16; shake(5); Snd.boom(); } else Snd.pop();
  run.overFx = 0.9; setTimeout(() => { if (mode === 'over' && run.ride === Q) rideEndUI(0, 0); }, 900);
}
const bigStars = n => [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${STAR(i <= n)}</i>`).join('');
function rideEndUI(st, fresh) {
  const Q = run.ride, D = Q.def, win = st > 0;
  $('rTitle').textContent = win ? 'Довёз!' : { late: 'Не успел', cargo: 'Не довёз', drown: 'Искупался', crash: 'Приехали' }[Q.why];
  $('rStars').innerHTML = bigStars(st); $('rStars').classList.toggle('hide', !win);
  const m = Math.max(10, Math.round(rideLeft(player, Q.stages, Q.k) / M_PX / 10) * 10);
  $('rText').textContent = win ? D.win : Q.why === 'cargo' ? D.lose : Q.why === 'late' && D.late ? D.late : `До финиша оставалось ${m} м`;
  $('rInfo').innerHTML = `<p>${D.cargo} <b>${Math.round(Q.cargo)}%</b></p><p>Время <b>${fmt(run.t)}</b></p><p>Монеты <b id="rCoins">${run.earned}</b></p>` + (win && st < 3 ? `<p class="rtip">${st === 2 ? 'Три звезды: довези больше 80%' : 'Две звезды: довези больше половины'}</p>` : '');
  // продолжение, если проехал большую часть пути
  const can = !win && !Q.cont && rideLeft(player, Q.stages, Q.k) < Q.total * 0.5;
  $('rCont').classList.toggle('hide', !can);
  $('rCont').innerHTML = `Дотянуть ${m} м` + (Platform.hasAds ? ' <small>реклама</small>' : '');
  $('rDouble').classList.toggle('hide', !win || !Platform.hasAds || run.earned < 5 || run.doubled); $('rDouble').firstChild.textContent = `Монеты ×2 (+${run.earned}) `;
  const next = win && Q.i + 1 < RIDES.length;
  $('rNext').classList.toggle('hide', !next); $('rAgain').classList.toggle('big', !next);
  $('rAgain').textContent = win ? 'Ещё раз' : 'Заново';
  show('rend');
}
async function rideContinue() {
  const Q = run.ride; if (!Q || Q.cont || mode !== 'over' || adBusy) return;
  if (Platform.hasAds && !(await rewardAd())) return;
  Q.cont = true; save.coins -= run.earned; save.runs--; writeSave();
  Q.left = Math.max(Q.left, 0) + 20; Q.cargo = Math.max(Q.cargo, 35);
  comeBack();
}
// ---------- экраны рейсов ----------
let rideSel = 0;
function openRides() { mode = 'menu'; Platform.gameplay(false); hint(null); Snd.music(0); show('rides'); ridesUI(); }
function ridesUI() {
  $('rSum').textContent = `${rideSum()} из ${RIDES.length * 3}`;
  $('rList').innerHTML = RIDES.map((D, i) => { const o = rideOpen(i), n = rideStars(i); return `<button class="ritem${o && !n ? ' now' : ''}" data-ride="${i}" ${o ? '' : 'disabled'}><b>${i + 1}</b><span>${D.name}</span><em>${o ? [1, 2, 3].map(k => STAR(k <= n)).join('') : 'закрыт'}</em></button>`; }).join('');
  const now = $('rList').querySelector('.now'); if (now) now.scrollIntoView({ block: 'nearest' });
}
function openBrief(i) {
  rideSel = i; const D = RIDES[i]; mode = 'menu'; show('brief');
  $('bfNum').textContent = `Рейс ${i + 1}`; $('bfName').textContent = D.name; $('bfText').textContent = D.text;
  $('bfRule').innerHTML = [[1, 'доехал'], [2, 'довёз больше половины'], [3, 'довёз почти целым, от 80%']].map(([n, t]) => `<p><span>${STAR(true).repeat(n)}</span><b>${t}</b></p>`).join('');
}
function ridesBind() {
  $('bRides').onclick = () => { Snd.init(); if (!rideSum()) openBrief(0); else openRides(); };
  $('rBack').onclick = () => toMenu();
  $('rList').addEventListener('click', e => { const el = e.target.closest('button'); if (el && !el.disabled) openBrief(+el.dataset.ride); });
  $('bfGo').onclick = () => { Snd.init(); startRide(rideSel); }; $('bfBack').onclick = openRides;
  $('rCont').onclick = rideContinue; $('rAgain').onclick = () => startRide(run.ride.i);
  $('rNext').onclick = () => openBrief(run.ride.i + 1); $('rAll').onclick = openRides;
  $('rDouble').onclick = async () => { if (run.doubled || !(await rewardAd())) return; run.doubled = true; save.coins += run.earned; writeSave(true); $('rCoins').textContent = run.earned * 2; $('rDouble').classList.add('hide'); };
}
function rideHud() {
  const Q = run.ride, t = Q.stages[Q.k].filter(q => !q.done).sort((a, b) => manh(player, a) - manh(player, b))[0];
  const m = t ? Math.round(manh(player, t) / M_PX / 5) * 5 : 0;
  return (Q.has ? `<span class="fxc job${Q.cargo < 50 ? ' low' : ''}">${Q.def.cargo} ${Math.ceil(Q.cargo)}%</span>` : '') + `<span class="fxc dist">${m} м</span>`;
}

// ---------- груз на крыше и точки рейса ----------
const CARGO = {};
function cargoM(kind, lv) {
  const key = kind + lv; if (CARGO[key]) return CARGO[key];
  const keep = [0.18, 0.45, 0.72, 1][lv];
  const tree = (L, r0, toys) => buildModel(L, r0 * 2 + 1, r0 * 2 + 1, (x, y, z) => {
    const dy = y - r0, dz = z - r0, d = Math.hypot(dy, dz);
    if (d < 1) return x > 1 ? 'trunk' : null;
    if (x > L - 4) return null;
    const r = (x + 3) / (L - 1) * r0 + (x % 5) * 0.2; if (d > r || hash(x, y * 7 + z, 5) > keep) return null;
    if (toys && d > r - 1.2) { const h = hash(x, y, z + 40); if (h < 0.1) return 'signR'; if (h < 0.2) return 'slY'; }
    return x % 5 < 2 ? 'pine2' : 'pine';
  });
  const box = (sx, sy, sz, f) => buildModel(sx, sy, sz, f);
  return (CARGO[key] = {
    tree: () => tree(21, 4), big: () => tree(34, 6, true),
    cake: () => box(8, 8, 6, (x, y, z) => { if (z === 5) return (x === 3 && y === 3) ? 'tail' : null; const d = Math.hypot(x - 3.5, y - 3.5); return d <= (z > 2 ? 2.8 : 4) && (z < 1 || hash(x, y, z + 9) < keep + 0.1) ? (z === 1 || z === 3 ? 'pink' : 'whit') : null; }),
    mand: () => box(9, 7, 5, (x, y, z) => { const e = x === 0 || x === 8 || y === 0 || y === 6; if (z < 3 && (e || z === 0)) return z === 1 ? 'crate2' : 'crate'; return !e && z < 4 && (z < 2 || hash(x, y, z) < keep) ? ((x + y) % 2 ? 'mand' : 'mand2') : null; }),
    ded: () => box(6, 6, 9, (x, y, z) => { const d = Math.hypot(x - 2.5, y - 2.5); if (z < 5) return d < 3 ? (x >= 4 && z > 2 ? 'snow' : 'signR') : null; if (z < 7) return d < 2.2 ? (x >= 3 ? (z === 5 ? 'snow' : 'skin') : 'snow') : null; return d < 1.9 - (z - 7) * 0.6 ? 'signR' : null; }),
    gifts: () => box(10, 8, 6, (x, y, z) => { if (x < 5) { if (z > 3 || hash(1, 1, 1) > 2) return null; return x === 2 || y === 4 ? 'slY' : 'kB'; } if (lv < 1) return null; if (z > (y < 4 ? 5 : 2) || lv < 2 && y < 4) return null; return x === 7 ? 'whit' : y < 4 ? 'signR' : 'kG'; }),
    rockets: () => box(9, 7, 8, (x, y, z) => { if (z < 3) return x === 0 || x === 8 || y === 0 || y === 6 || z === 0 ? 'crate' : 'blk'; if (x % 2 === 1 && y % 2 === 1 && hash(x, y, 3) < keep) return z === 7 ? 'whit' : ['signR', 'kB', 'slY', 'kG'][(x + y) / 2 % 4 | 0]; return null; }),
    bowl: () => box(9, 9, 5, (x, y, z) => { const d = Math.hypot(x - 4, y - 4); if (d > 2.6 + z * 0.5) return null; if (z < 3) return 'chrome'; return d < 3.6 - (z - 3) && hash(x, y, z) < keep ? [ 'whit', 'pea', 'pink', 'whit'][(x * 3 + y) % 4] : (z === 3 && d > 3 ? 'chrome' : null); }),
  }[kind]());
}
function rideCargo(x, y, carSz, a) {
  const Q = run.ride; if (!Q || !Q.has || player.dead) return;
  const lv = Q.cargo >= 80 ? 3 : Q.cargo >= 50 ? 2 : Q.cargo >= 20 ? 1 : 0;
  drawStack(g, cargoM(Q.def.model, lv), x - Math.round(Math.cos(a) * 1), y - carSz + 1, a);
}
// люди у точек: в общий список рисования
function rideFolk(draw) {
  const Q = run && run.ride; if (!Q || mode === 'menu') return;
  Q.stages.forEach((s, k) => { for (const q of s) if (q.who && !(q.done && k < Q.stages.length - 1 && q.who === 'ded')) { const m = MW.man(q.who); draw.push({ k: q.y + R / 2 + 12, o: { s: m, x: q.x - 4, y: q.y + R / 2 + 5 - (Math.sin(time * 5 + q.x) > 0.4 ? 1 : 0) } }); } });
}
// метка точки: полоса поперёк дороги, у финиша клетчатая
function ridePaint(cx, cy) {
  const Q = run && run.ride; if (!Q || mode === 'menu') return;
  const fin = Q.k === Q.stages.length - 1;
  for (const q of Q.stages[Q.k]) {
    if (q.done) continue; const x = Math.round(q.x - cx), y = Math.round(q.y - cy); if (x < -30 || x > BW + 30 || y < -70 || y > BH + 70) continue;
    if (fin) { for (let j = 0; j < R; j += 4) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j / 4) % 2 ? '#1d1f24' : '#efe8d6'; g.fillRect(x - 8 + i * 4, y - R / 2 + j, 4, 4); } }
    else { g.globalAlpha = 0.35 + 0.15 * Math.sin(time * 6); g.fillStyle = '#e2682f'; g.fillRect(x - 13, y - R / 2, 26, R); g.globalAlpha = 1; g.fillStyle = '#e2682f'; g.fillRect(x - 13, y - R / 2, 2, R); g.fillRect(x + 11, y - R / 2, 2, R); }
    const by = y - 14 - Math.round(Math.abs(Math.sin(time * 4)) * 5), c = fin ? '#8fc25a' : '#f2a03a';
    g.fillStyle = '#1d1f24'; for (let i = 0; i < 8; i++) g.fillRect(x - 8 + i, by + i - 1, 17 - i * 2, 2);
    g.fillStyle = c; for (let i = 0; i < 7; i++) g.fillRect(x - 6 + i, by + i, 13 - i * 2, 1);
  }
}
function rideArrows(cx, cy) {
  const Q = run.ride, fin = Q.k === Q.stages.length - 1;
  for (const q of Q.stages[Q.k]) if (!q.done) edgeMark(q.x, q.y, cx, cy, fin ? 'drop' : Q.def.model === 'cake' ? 'cake' : 'box', fin ? '#8fc25a' : '#f2a03a');
}
