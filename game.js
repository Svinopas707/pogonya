'use strict';
// Копейка: погоня сверху. Вся графика это воксельные модели в коде, нарезанные на слои (sprite stacking).
// Одна палитра (PAL), один свет: верх слоя светлый, закрытый сверху тёмный, кромка слева и сверху ярче.

// ---------- палитра ----------
const PAL = {
  tire: '#2a2a2e', chrome: '#c9c9c4', lamp: '#f4e7a1', tail: '#c0392b', glass: '#3d5568', tint: '#252b31', grille: '#2c2d31', rack: '#3a3b40', spoil: '#1f2024',
  kop: '#b8433a', six: '#3d7c98', nine: '#6c7378', buh: '#7d8a4f', buhR: '#909d5e', volga: '#2a2c31', kab: '#d8d2bf', niva: '#c4a25a', inkas: '#4f5d4a',
  pW: '#e6e2d8', pY: '#e0b43a', pR: '#7a2630', pG: '#3f7a4f', pK: '#202226', pO: '#d9692f', pB: '#3b5fa8', pP: '#b07ab0',
  cam1: '#6b7446', cam2: '#454d2e', cam3: '#9a8a5c', flY: '#f2c14e', flO: '#e2682f', flR: '#b8332a', neon: '#3fe0d0', gold: '#d6a832', goldD: '#8f6a1c',
  loco: '#3f6b45', wag: '#7a4a32', wag2: '#5e3826',
  ambR: '#c0392b', trac: '#c9542c', tank: '#5b6640', tank2: '#454e30', track: '#34342f',
  polW: '#e9e7e0', polB: '#2f5ea6',
  panel: '#cbc4b4', panel2: '#b7ae9e', win: '#4a6378', balc: '#a49a88', door: '#6b4f3a', roof: '#6f6c68', roofbox: '#8a8680',
  brick: '#b56a4c', gar: '#a29d94', garroof: '#6d675f', gd1: '#4f7a52', gd2: '#4d6d93', gd3: '#9a5a3a', gd4: '#7b7f84',
  kB: '#3f78a8', kY: '#d9b23f', kG: '#4f8f5a', kR: '#b84a3a', awn: '#efe8d6',
  kvas: '#e3b235', log: '#9a6a42', tinG: '#4f7f5a', tinR: '#a5483a', frame: '#e6dcc4',
  birch: '#e8e4d8', mark: '#2e2b28', leaf: '#8fae4a', leaf2: '#a7bf55', pine: '#3f6b45', pine2: '#335a3b', trunk: '#6b4a32',
  pole: '#7b7f84', poleD: '#3e4148', whit: '#ecebe4', lampH: '#f2e6a8', wood: '#8a6440', stone: '#a19d94', bronze: '#7a6a4a', cont: '#3f6e4c',
  slR: '#c0503c', slY: '#d8b440', fence: '#9c7a52', burnt: '#3a3634', burnt2: '#55504b',
  cone: '#e2682f', signR: '#c0392b', signB: '#2f6ab0', urn: '#5a5e64', crate: '#b08550', crate2: '#8a6339',
  melon: '#4f8a3c', melon2: '#2f5a29', bush: '#5d8a3c', bush2: '#4a7331', conc: '#aba79e', conc2: '#8f8b83', sandP: '#d1bb85',
  contR: '#a5483a', contB: '#3f6a98', contY: '#c79f3a', tumba: '#ddd4bf', stW: '#e6e2d8', stR: '#c0392b', wat: '#5f97b8', blk: '#26272b',
  snow: '#edf1f4', snow2: '#cdd8e1', twig: '#7d6a5c', mand: '#e88a2f', mand2: '#f0a850', skin: '#d9a684', pink: '#e48aa8', pea: '#8fc25a',
};
const GROUND = {
  asph: '#55585e', asph2: '#4d5056', asph3: '#5d6066', line: '#d9d6cc', curb: '#b5b2a9', walk: '#8f8c86', walk2: '#86837d',
  grass: '#7c9a4a', grass2: '#6f8c43', grass3: '#88a652', dirt: '#9a8466', dirt2: '#8c775a', pav: '#a39d90', pav2: '#958f83',
  sand: '#cdb98a', bed: '#7a5a3c', bed2: '#6a4c31', tyre: '#2a2a2e',
  water: '#3f6f8f', water2: '#5584a3', slab: '#8b887f', slab2: '#7a776f', crack: '#45484d', pot: '#3b3e43', patch: '#4a4d52',
  fl1: '#d8b440', fl2: '#c0503c', fl3: '#e9e7e0', green: '#4f8f5a', deep: '#3f6f8f', deep2: '#5584a3',
};
const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const shade = (c, f) => c.map(v => Math.max(0, Math.min(255, Math.round(v * f))));
const MAT = {};
for (const k in PAL) { const c = hex2rgb(PAL[k]); MAT[k] = [shade(c, 0.72), c, shade(c, 1.14)]; }

// ---------- числа ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function hash(a, b, s) { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ---------- модели: воксели → слои ----------
function buildModel(sx, sy, sz, f) {
  const vox = [];
  for (let z = 0; z < sz; z++) {
    const a = new Array(sx * sy);
    for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
      let m = f(x, y, z) || null;
      // «LB» — кузов под ливрею: рисунок считает текущая ливрея LIV
      if (m === 'LB') m = LIV ? (LIV.fn(x, y, z, sx, sy, sz) || LIV.base) : 'kop';
      a[y * sx + x] = m;
    }
    vox.push(a);
  }
  const layers = [];
  for (let z = 0; z < sz; z++) {
    const v = vox[z]; let any = false;
    const c = document.createElement('canvas'); c.width = sx; c.height = sy;
    const g = c.getContext('2d'); const id = g.createImageData(sx, sy); const d = id.data;
    for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
      const m = v[y * sx + x]; if (!m) continue; any = true;
      const covered = z + 1 < sz && vox[z + 1][y * sx + x];
      let col;
      if (covered) col = MAT[m][0];
      else { const edge = x === 0 || !v[y * sx + x - 1] || y === 0 || !v[(y - 1) * sx + x]; col = edge ? MAT[m][2] : MAT[m][1]; }
      const i = (y * sx + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    if (any) { g.putImageData(id, 0, 0); layers.push(c); } else layers.push(null);
  }
  return { sx, sy, sz, layers, f };
}
// неподвижный объект: стопка запекается в одну картинку, тень тоже
function bake(m) {
  const { sx, sy, sz, layers } = m;
  const c = document.createElement('canvas'); c.width = sx; c.height = sy + sz; const g = c.getContext('2d');
  layers.forEach((l, z) => l && g.drawImage(l, 0, sz - z));
  const sw = sx + Math.ceil(sz * 0.6) + 1, sh = sy + Math.ceil(sz * 0.32) + 1;
  const s = document.createElement('canvas'); s.width = sw; s.height = sh; const h = s.getContext('2d');
  layers.forEach((l, z) => l && h.drawImage(l, Math.round(z * 0.6), Math.round(z * 0.32)));
  h.globalCompositeOperation = 'source-in'; h.fillStyle = '#000'; h.fillRect(0, 0, sw, sh);
  return { img: c, sh: s, sx, sy, sz, f: m.f };
}

// ---------- машины: ось x вперёд, y поперёк ----------
// седан: кузов до bz, кабина от c0 до c1 со скосом стёкол, у каждой машины свои фары, хром и детали
function sedan(o) {
  const { L, W, H } = o, bz = o.bz || 3, top = H - 1, G = o.glass || 'glass', RF = o.roof || o.body;
  return buildModel(L, W, H + (o.rack ? 1 : 0), (x, y, z) => {
    const yi = Math.min(y, W - 1 - y), xf = L - 1 - x;
    if (z <= 1 && yi === 0 && (Math.abs(x - o.wr) <= 1 || Math.abs(xf - o.wf) <= 1)) return 'tire';
    if (z === 0) return null;
    if (z <= bz) {
      if ((x === 0 || xf === 0) && yi === 0) return null;
      if (xf === 0) return z === 1 ? (o.bump || 'chrome') : z === 2 ? o.front(yi) : o.body;
      if (x === 0) return z === 1 ? (o.bump || 'chrome') : (z === 2 && yi >= 1 && yi <= (o.tailW || 1)) ? (o.tail || 'tail') : o.body;
      if (o.trim && z === o.trim && yi === 0) return 'chrome';
      if (o.stripe && z === 2 && yi === 0) return o.stripe;
      if (o.hoodS && z === bz && xf >= 1 && xf <= o.hoodS[0] && yi === o.hoodS[1]) return o.hoodS[2];
      return o.body;
    }
    if (z > top) {
      if (o.rack && x >= o.c0 && x <= o.c1 && yi >= 1 && (yi === 1 || x === o.c0 || x === o.c1 || x === ((o.c0 + o.c1) >> 1))) return 'rack';
      return null;
    }
    const k = top - z;
    const cf = o.c1 + Math.round(k * (o.fs || 0)), cr = o.c0 - Math.round(k * (o.rs || 0));
    if (x >= cr && x <= cf && yi >= 1) {
      if (z === top) return RF;
      return (x === cf || x === cr || yi === 1) ? G : RF;
    }
    if (o.spoiler && z === top && x === cr - 1 && yi >= 1) return 'spoil';
    if (o.orn && z === bz + 1 && xf === 1 && yi === ((W - 1) >> 1)) return 'chrome';
    return null;
  });
}
// буханка: скруглённый «батон», короткий нос, ряд окон по борту, запаска сзади
function van(o) {
  const L = 15, W = 10, H = 11, dead = o.dead, G = o.glass || 'glass';
  return buildModel(L, W, H, (x, y, z) => {
    const yi = Math.min(y, W - 1 - y), xf = L - 1 - x;
    if (z <= 2 && yi === 0 && (Math.abs(x - 3) <= 1 || Math.abs(xf - 3) <= 1)) return 'tire';
    if (z === 0) return null;
    const ins = z >= H - 1 ? 2 : z >= H - 2 ? 1 : 0;
    if (yi < ins || x < ins || xf < ins) return null;
    if (yi === ins && (x === ins || xf === ins)) return null;
    const front = xf === ins, rear = x === ins, side = yi === ins;
    if (z >= 6 && z <= 8) {
      if (front && yi >= 1) return G;
      if (side && x >= 2 && xf >= 2 && x % 4 !== 1) return G;
      if (rear && yi >= 2 && yi <= 3) return G;
    }
    if (front && z === 3 && yi === 1) return dead ? 'burnt2' : 'lamp';
    if (front && z >= 2 && z <= 4 && yi >= 3 && y % 2 === 0) return dead ? 'burnt2' : 'grille';
    if ((front || rear) && z === 1) return dead ? 'burnt2' : 'grille';
    if (rear && z === 3 && yi === 1) return dead ? 'burnt2' : 'tail';
    if (rear && !dead && z >= 3 && z <= 5 && yi >= 3) return 'tire';
    if (o.stripe && side && (z === 4 || z === 5)) return o.stripe;
    if (z === H - 1) return o.roof || o.body;
    return o.body;
  });
}
// фургон: кабина спереди, будка
function truck(o) {
  const L = 22, W = 11, H = 13, dead = o.dead;
  return buildModel(L, W, H, (x, y, z) => {
    const yi = Math.min(y, W - 1 - y), xf = L - 1 - x;
    if (z <= 2 && yi === 0 && (Math.abs(x - 3) <= 1 || Math.abs(x - 8) <= 1 || Math.abs(xf - 3) <= 1)) return 'tire';
    if (z === 0) return null;
    if (xf <= 5) {
      if (z > 9 || (xf === 0 && yi === 0)) return null;
      if (z >= 6 && z <= 8 && (xf === 0 || yi === 0)) return dead ? 'burnt2' : 'glass';
      if (xf === 0 && z === 3 && yi === 1) return dead ? 'burnt2' : 'lamp';
      if (xf === 0 && z <= 2) return dead ? 'burnt2' : 'grille';
      return z === 9 ? (o.roof || o.body) : o.body;
    }
    if (xf === 6) return z <= 8 && yi >= 1 ? 'grille' : null;
    if (x === 0 && z === 2 && yi === 1) return dead ? 'burnt2' : 'tail';
    if (!dead && yi === 0 && z >= 8 && z <= 10 && x % 4 === 2) return 'grille';
    if (o.stripe && yi === 0 && (z === 5 || z === 6)) return o.stripe;
    if (z === 12) return o.roof || o.body;
    return o.body;
  });
}
// вертолёт: кабина-капля, хвостовая балка, лыжи; винт рисуется отдельно
function heliM() {
  return buildModel(26, 10, 8, (x, y, z) => {
    const yi = Math.min(y, 9 - y);
    if (z === 0) return yi === 0 && x >= 10 && x <= 21 ? 'poleD' : null;
    if (z === 1) return yi === 0 && (x === 12 || x === 19) ? 'poleD' : null;
    const dx = (x - 16) / 7, dy = (y - 4.5) / 4.2, dz = (z - 4.5) / 3.3;
    if (dx * dx + dy * dy + dz * dz <= 1) return x >= 20 && z >= 4 ? 'glass' : z === 3 ? 'polB' : 'polW';
    if (x >= 1 && x < 10 && y >= 4 && y <= 5 && z >= 4 && z <= 5) return x % 3 === 0 ? 'polB' : 'polW';
    if (x <= 2 && y >= 4 && y <= 5 && z >= 4) return 'polB';
    return null;
  });
}
// трактор: большие задние колёса, кабина со стёклами, капот, ковш спереди
function tractorM(body) {
  const L = 18, W = 11, H = 12;
  return buildModel(L, W, H, (x, y, z) => {
    const yi = Math.min(y, W - 1 - y);
    if (yi <= 1 && (x - 3) * (x - 3) + (z - 3.5) * (z - 3.5) <= 11) return (x + z) % 3 ? 'tire' : 'track';
    if (yi <= 1 && x >= 12 && x <= 14 && z <= 2) return 'tire';
    if (x === 17 && z >= 1 && z <= 3) return z === 3 || yi === 0 ? 'poleD' : 'conc2';
    if (x >= 15 && x <= 16 && z === 2 && (y === 2 || y === 8)) return 'poleD';
    if (x >= 7 && x <= 14 && y >= 3 && y <= 7 && z >= 2 && z <= 5) {
      if (x === 14) return z === 4 && (y === 3 || y === 7) ? 'lamp' : 'grille';
      return body;
    }
    if (x === 11 && y === 4 && z >= 6 && z <= 8) return 'poleD';
    if (x >= 1 && x <= 6 && y >= 2 && y <= 8 && z >= 3 && z <= 11) {
      if (z === 11) return body;
      if (z >= 6 && (x === 1 || x === 6 || y === 2 || y === 8)) return (x === 1 || x === 6) && (y === 2 || y === 8) ? 'poleD' : 'glass';
      if (z >= 6) return null;
      return body;
    }
    return null;
  });
}
// танк: гусеницы, корпус, башня, длинный ствол
function tankM(body) {
  const W = 13, c = 6;
  return buildModel(30, W, 9, (x, y, z) => {
    const yi = Math.min(y, W - 1 - y);
    if (x > 23) return z === 6 && y === c ? (x === 29 ? 'poleD' : 'tank2') : null;
    if (yi <= 2) {
      if (z <= 3) { if ((x === 0 || x === 23) && (z === 0 || z === 3)) return null; return x % 2 ? 'track' : 'tire'; }
      if (z === 4 && x >= 1 && x <= 22) return 'tank2';
      return null;
    }
    if (z >= 1 && z <= 4) { if ((x === 0 || x === 23) && z === 1) return null; if (x === 23 && z === 3 && yi === 3) return 'lamp'; return body; }
    const dx = x - 10, dy = y - c;
    if (z >= 5 && z <= 7 && dx * dx + dy * dy <= (z === 7 ? 12 : 17)) return z === 7 ? 'tank2' : body;
    if (z === 8 && (x - 9) * (x - 9) + (y - c + 1.5) * (y - c + 1.5) <= 2.5) return 'tank2';
    if (z === 6 && y === c && x >= 14) return 'tank2';
    return null;
  });
}
// ливреи: рисунок поверх кузова, считается по координатам вокселя
let LIV = null;
const LIVS = {
  race: { name: 'Гоночная', tal: 20, base: 'pB', css: 'linear-gradient(90deg,#3b5fa8 0 28%,#e6e2d8 28% 42%,#3b5fa8 42% 58%,#e6e2d8 58% 72%,#3b5fa8 72%)',
    fn: (x, y, z, sx, sy) => { const d = Math.abs(y - (sy - 1) / 2), yi = Math.min(y, sy - 1 - y); if (d >= 0.9 && d <= 1.6) return 'stW'; if (yi === 0 && (z === 2 || z === 3) && Math.abs(x - (sx - 1) / 2) <= 1.5) return 'stW'; } },
  taxi: { name: 'Такси', tal: 20, base: 'pY', css: 'repeating-conic-gradient(#202226 0 25%,#e6e2d8 0 50%) 0 50%/8px 8px,#e0b43a',
    fn: (x, y, z, sx, sy, sz) => { const d = Math.abs(y - (sy - 1) / 2), yi = Math.min(y, sy - 1 - y); if (yi === 0 && z === 3) return x % 2 ? 'pK' : 'stW'; if (z >= sz - 2 && d < 1.6) return (x + y) % 2 ? 'pK' : 'stW'; } },
  camo: { name: 'Камуфляж', tal: 25, base: 'cam1', css: 'radial-gradient(circle at 30% 30%,#454d2e 0 25%,transparent 26%),radial-gradient(circle at 70% 70%,#9a8a5c 0 22%,transparent 23%),#6b7446',
    fn: (x, y, z) => { const h = hash((x / 2) | 0, ((y / 2) | 0) + z * 5, 91); return h < 0.3 ? 'cam2' : h < 0.55 ? 'cam3' : null; } },
  flame: { name: 'Огонь', tal: 30, base: 'pK', css: 'linear-gradient(90deg,#f2c14e 0 25%,#e2682f 25% 45%,#b8332a 45% 60%,#202226 60%)',
    fn: (x, y, z, sx) => { const xf = sx - 1 - x, len = sx * 0.45 + Math.sin(y * 1.9 + z * 1.3) * sx * 0.13; if (xf < len) { const t = xf / len; return t < 0.4 ? 'flY' : t < 0.75 ? 'flO' : 'flR'; } } },
  neon: { name: 'Неон', tal: 40, base: 'pK', glow: true, css: 'linear-gradient(90deg,#202226 0 44%,#3fe0d0 44% 56%,#202226 56%)',
    fn: (x, y, z, sx, sy) => { const d = Math.abs(y - (sy - 1) / 2), yi = Math.min(y, sy - 1 - y); if (d < 0.6 || (yi === 0 && z === 2)) return 'neon'; } },
  gold: { name: 'Золото', tal: 60, base: 'gold', css: 'linear-gradient(90deg,#d6a832 0 44%,#202226 44% 56%,#d6a832 56%)',
    fn: (x, y, z, sx, sy) => { const d = Math.abs(y - (sy - 1) / 2), yi = Math.min(y, sy - 1 - y); if (d < 0.6) return 'pK'; if (yi === 0 && z === 2) return 'goldD'; } },
};
// поезд: тепловоз и товарные вагоны
function locoM() {
  return buildModel(46, 14, 14, (x, y, z) => {
    const yi = Math.min(y, 13 - y);
    if (z <= 2) return yi >= 1 && yi <= 2 && (x % 8 < 5) && x > 2 && x < 43 ? 'tire' : (z === 2 && yi >= 1 ? 'blk' : null);
    if (yi === 0) return null;
    if (x >= 36) { if (z > 13) return null; if (z >= 9 && z <= 11 && (x === 45 || yi === 1)) return 'glass'; if (x === 45 && z === 5 && yi === 2) return 'lamp'; return z === 13 ? 'roof' : z === 6 ? 'kY' : 'loco'; }
    if (z > 11 || yi < 2) return z <= 4 && yi === 1 ? 'loco' : null;
    if (z === 11) return x % 6 === 0 ? 'grille' : 'roof';
    return z === 6 ? 'kY' : 'loco';
  });
}
function wagonM(v) {
  const col = ['wag', 'wag2', 'cont'][v % 3];
  return buildModel(40, 14, 13, (x, y, z) => {
    const yi = Math.min(y, 13 - y);
    if (z <= 2) return yi >= 1 && yi <= 2 && ((x >= 3 && x <= 8) || (x >= 31 && x <= 36)) ? 'tire' : (z === 2 && yi >= 1 ? 'blk' : null);
    if (yi === 0) return null;
    if (z === 12) return x === 0 || x === 39 ? col : 'roof';
    if (yi === 1 && x % 5 === 0) return 'wag2';
    return col;
  });
}
const CAR_MODELS = {};
// ключ модели: «id», «id|краска» или «id|L:ливрея»
function carM(key) {
  if (CAR_MODELS[key]) return CAR_MODELS[key];
  let [id, p] = key.split('|');
  if (p && p.startsWith('L:')) { LIV = LIVS[p.slice(2)] || null; p = 'LB'; }
  const m = {
    amb: () => van({ body: p || 'polW', roof: p || 'polW', stripe: 'ambR' }),
    limo: () => sedan({ L: 26, W: 10, H: 7, body: p || 'pK', c0: 6, c1: 19, fs: 0.6, rs: 0.6, wr: 4, wf: 4, trim: 2, glass: 'tint', orn: true, tailW: 2, front: yi => yi === 1 ? 'lamp' : 'chrome' }),
    trac: () => tractorM(p || 'trac'),
    tank: () => tankM(p || 'tank'),
    kop: () => sedan({ L: 16, W: 9, H: 7, body: p || 'kop', c0: 5, c1: 10, fs: 0.5, rs: 0.5, wr: 3, wf: 3, front: yi => yi === 1 ? 'lamp' : 'chrome' }),
    six: () => sedan({ L: 16, W: 9, H: 7, body: p || 'six', c0: 5, c1: 10, fs: 0.5, rs: 0.5, wr: 3, wf: 3, trim: 2, rack: true, tailW: 2, front: yi => yi <= 2 ? 'lamp' : 'grille' }),
    kab: () => sedan({ L: 16, W: 9, H: 8, body: p || 'kab', c0: 1, c1: 8, fs: 0.6, rs: 0, wr: 3, wf: 3, tailW: 1, bump: 'grille', front: yi => yi === 1 ? 'lamp' : 'grille' }),
    nine: () => sedan({ L: 15, W: 9, H: 6, body: p || 'nine', c0: 2, c1: 9, fs: 1, rs: 0, wr: 3, wf: 3, glass: 'tint', spoiler: true, bump: 'grille', tailW: 3, front: yi => yi <= 2 ? 'lamp' : 'grille' }),
    niva: () => sedan({ L: 14, W: 9, H: 8, bz: 4, body: p || 'niva', c0: 3, c1: 9, fs: 0.4, rs: 0, wr: 3, wf: 3, rack: true, bump: 'grille', front: yi => yi === 1 ? 'lamp' : 'grille' }),
    buh: () => van({ body: p || 'buh', roof: p || 'buhR' }),
    volga: () => sedan({ L: 20, W: 10, H: 7, body: p || 'volga', c0: 7, c1: 13, fs: 0.6, rs: 0.6, wr: 4, wf: 4, trim: 2, orn: true, front: yi => yi === 1 ? 'lamp' : 'chrome' }),
    inkas: () => van({ body: p || 'inkas', roof: p || 'inkas', stripe: 'kY' }),
    dps: () => sedan({ L: 16, W: 9, H: 7, body: 'polW', c0: 5, c1: 10, fs: 0.5, rs: 0.5, wr: 3, wf: 3, stripe: 'polB', bump: 'grille', hoodS: [5, 4, 'polB'], front: yi => yi === 1 ? 'lamp' : 'grille' }),
    uaz: () => van({ body: 'polW', stripe: 'polB' }),
    dpsF: () => sedan({ L: 15, W: 9, H: 6, body: 'polW', c0: 2, c1: 9, fs: 1, rs: 0, wr: 3, wf: 3, glass: 'tint', spoiler: true, stripe: 'polB', hoodS: [4, 4, 'polB'], bump: 'grille', tailW: 3, front: yi => yi <= 2 ? 'lamp' : 'grille' }),
    zak: () => truck({ body: 'polB', roof: 'polW', stripe: 'polW' }),
    wreckZ: () => truck({ body: 'burnt', roof: 'burnt2', dead: true }),
    heli: heliM, loco: locoM, wag0: () => wagonM(0), wag1: () => wagonM(1), wag2: () => wagonM(2),
    wreck: () => sedan({ L: 16, W: 9, H: 6, body: 'burnt', roof: 'burnt2', glass: 'burnt2', bump: 'burnt2', tail: 'burnt2', c0: 5, c1: 10, fs: 0.5, rs: 0.5, wr: 3, wf: 3, front: () => 'burnt2' }),
    wreckU: () => van({ body: 'burnt', roof: 'burnt2', glass: 'burnt2', dead: true }),
  }[id];
  const built = m(); LIV = null;
  return (CAR_MODELS[key] = built);
}

// ---------- постройки и мелочи ----------
const STATIC = {};
function stat(key, sx, sy, sz, f) { if (winter && !NO_SNOW.test(key)) { f = STATIC[key + '~w'] ? f : snowy(key, sz, f); key += '~w'; } let s = STATIC[key]; if (!s) { s = STATIC[key] = bake(buildModel(sx, sy, sz, f)); s.key = key; } return s; }
// сбитый объект: та же модель, положенная набок
const FALL = {};
function fallen(s) {
  if (FALL[s.key]) return FALL[s.key];
  const f = s.f;
  const m = s.sx >= s.sy ? buildModel(s.sx, s.sz, s.sy, (x, y, z) => f(x, z, y)) : buildModel(s.sz, s.sy, s.sx, (x, y, z) => f(z, y, x));
  return (FALL[s.key] = m);
}
const disk = (x, y, cx, cy, r) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r;
const M = {
  khrush: v => stat('khrush' + v, 128, 38, 46, (x, y, z) => {
    const wall = v ? 'brick' : 'panel';
    if (z < 40) {
      if (y === 37) {
        const zz = z % 8, xx = x % 12;
        if (z < 7 && x % 32 >= 13 && x % 32 <= 18) return z < 6 ? 'door' : 'roof';
        if (z >= 8 && zz >= 3 && zz <= 6 && xx >= 3 && xx <= 8) return (x % 24 < 12 && zz === 3) ? 'balc' : 'win';
      }
      if ((x === 0 || x === 127) && z % 8 >= 3 && z % 8 <= 6 && y >= 16 && y <= 21) return 'win';
      return z % 8 === 7 ? 'panel2' : wall;
    }
    if (z === 40 || z === 41) return 'roof';
    if (z <= 43 && (x <= 1 || x >= 126 || y <= 1 || y >= 36)) return 'panel2';
    if (z <= 44 && x % 32 >= 12 && x % 32 <= 19 && y >= 14 && y <= 22) return 'roofbox';
    if (z <= 45 && x % 40 === 30 && y === 10) return 'pole';
    return null;
  }),
  garages: v => stat('gar' + v, 120, 26, 13, (x, y, z) => {
    const i = Math.floor(x / 20), xx = x % 20;
    if (z >= 11) return z === 12 && xx === 0 ? null : 'garroof';
    if (y === 25 && xx >= 3 && xx <= 16 && z < 10) return ['gd1', 'gd2', 'gd3', 'gd4', 'gd2', 'gd1'][(i + v) % 6];
    return xx === 0 || xx === 19 ? 'stone' : 'gar';
  }),
  kiosk: v => stat('kiosk' + v, 20, 14, 16, (x, y, z) => {
    const col = ['kB', 'kY', 'kG', 'kR'][v % 4];
    if (z >= 13) return z === 13 && y === 13 ? 'awn' : col;
    if (x < 1 || x > 18 || y < 1 || y > 12) return null;
    if (y === 12 && z >= 6 && z <= 11 && x >= 3 && x <= 16) return 'glass';
    if (z === 12) return 'awn';
    return col;
  }),
  kvas: () => stat('kvas', 20, 10, 11, (x, y, z) => {
    if (z <= 2 && (x === 5 || x === 14) && (y === 0 || y === 9)) return 'tire';
    if (x >= 18 && z <= 3 && y >= 4 && y <= 5) return 'pole';
    const dy = y - 4.5, dz = z - 6;
    if (x >= 1 && x <= 17 && dy * dy + dz * dz <= 20) return x === 1 || x === 17 ? 'tire' : 'kvas';
    return null;
  }),
  house: v => stat('house' + v, 40, 30, 26, (x, y, z) => {
    const roofZ = 11 + (15 - Math.abs(y - 14.5)) * 0.95;
    if (z >= 11) { if (z <= roofZ) return z >= roofZ - 1 ? (v ? 'tinR' : 'tinG') : (x <= 2 || x >= 37 ? 'log' : (v ? 'tinR' : 'tinG')); return null; }
    if (x < 2 || x > 37 || y < 2 || y > 27) return null;
    if (y === 27) {
      if (x >= 26 && x <= 31 && z < 9) return 'door';
      const xx = x % 12;
      if (x < 24 && z >= 3 && z <= 8 && xx >= 3 && xx <= 8) return (xx === 3 || xx === 8 || z === 3 || z === 8) ? 'frame' : 'win';
    }
    return z % 2 ? 'log' : 'wood';
  }),
  birch: v => stat('birch' + v, 18, 18, 30, (x, y, z) => {
    if (x >= 8 && x <= 9 && y >= 8 && y <= 9 && z < 20) return z % 5 === 2 && x === 8 ? 'mark' : 'birch';
    const dx = (x - 8.5) / 8, dy = (y - 8.5) / 8, dz = (z - 21) / 8.5;
    const d = dx * dx + dy * dy + dz * dz + (hash(x, y * 31 + z, v) - 0.5) * 0.5;
    if (z > 12 && d < 1) return hash(x >> 1, (y >> 1) + z * 7, v + 3) > 0.55 ? 'leaf2' : 'leaf';
    return null;
  }),
  pine: v => stat('pine' + v, 16, 16, 30, (x, y, z) => {
    if (x >= 7 && x <= 8 && y >= 7 && y <= 8 && z < 7) return 'trunk';
    if (z < 5) return null;
    const t = (z - 5) / 25, r = (1 - t) * 7.2 + ((z % 6) / 6) * 1.6 - 0.8 + v * 0.4;
    const dx = x - 7.5, dy = y - 7.5;
    if (dx * dx + dy * dy <= r * r) return (z % 6 < 2) ? 'pine2' : 'pine';
    return null;
  }),
  // фонарь: тёмный столб с побелённым низом, чтобы читался и на асфальте, и на тротуаре
  lamp: () => stat('lamp', 7, 4, 27, (x, y, z) => {
    if (x >= 1 && x <= 2 && y >= 1 && y <= 2 && z < 25) return z < 5 ? 'whit' : 'poleD';
    if (z >= 23 && z <= 24 && y >= 1 && y <= 2 && x >= 3) return z === 23 && x >= 5 ? 'lampH' : 'poleD';
    return null;
  }),
  bench: () => stat('bench', 12, 5, 5, (x, y, z) => {
    if (z < 2) return (x === 1 || x === 10) && y >= 1 ? 'poleD' : null;
    if (z === 2 && y >= 1) return 'wood';
    if (z >= 3 && y === 0) return 'wood';
    return null;
  }),
  slide: () => stat('slide', 18, 8, 12, (x, y, z) => {
    if (x <= 5) { if (z <= 10 && (x === 0 || x === 5) && (y === 0 || y === 7)) return 'pole'; if (z === 10) return 'slY'; return null; }
    const top = 10 - (x - 5) * 0.8;
    if (y >= 2 && y <= 5 && z <= top && z >= top - 1) return 'slR';
    return null;
  }),
  bins: () => stat('bins', 12, 8, 9, (x, y, z) => z === 8 ? (x % 6 === 0 ? null : 'pine2') : 'cont'),
  monument: () => stat('monu', 14, 14, 26, (x, y, z) => {
    if (z < 3) return 'stone';
    if (z < 12) return x >= 2 && x <= 11 && y >= 2 && y <= 11 ? 'stone' : null;
    const dx = x - 6.5, dy = y - 6.5;
    if (z < 22) return dx * dx * 1.6 + dy * dy * 3 < 9 ? 'bronze' : null;
    if (z < 26) return dx * dx + dy * dy < 4 ? 'bronze' : null;
    return null;
  }),
  stop: () => stat('stop', 30, 10, 16, (x, y, z) => {
    if (z >= 14) return 'kB';
    if (y === 0 && z >= 3) return 'glass';
    if ((x === 0 || x === 29) && y <= 6) return 'pole';
    if (z === 4 && y >= 2 && y <= 4 && x > 3 && x < 26) return 'wood';
    return null;
  }),
  // секция забора 12 px: деревянный штакетник или бетонные плиты
  fenceH: k => k === 'fenceC'
    ? stat('fhC', 12, 3, 10, (x, y, z) => y === 1 || (x % 12 < 2 && z < 9) ? (z === 9 || x % 12 < 2 ? 'conc2' : 'conc') : null)
    : stat('fh', 12, 2, 6, (x, y, z) => (x % 4 === 0 || z === 3) ? 'fence' : (z < 5 && x % 2 === 0 ? 'fence' : null)),
  fenceV: k => k === 'fenceC'
    ? stat('fvC', 3, 12, 10, (x, y, z) => x === 1 || (y % 12 < 2 && z < 9) ? (z === 9 || y % 12 < 2 ? 'conc2' : 'conc') : null)
    : stat('fv', 2, 12, 6, (x, y, z) => (y % 4 === 0 || z === 3) ? 'fence' : (z < 5 && y % 2 === 0 ? 'fence' : null)),
  tires: () => stat('tires', 8, 8, 6, (x, y, z) => { const dx = x - 3.5, dy = y - 3.5, d = dx * dx + dy * dy; return d < 14 && d > 3 ? 'tire' : null; }),
  urn: () => stat('urn', 4, 4, 6, (x, y, z) => z === 5 && x >= 1 && x <= 2 && y >= 1 && y <= 2 ? null : (z < 1 && (x + y) % 3 ? null : 'urn')),
  sign: v => stat('sign' + v, 6, 3, 15, (x, y, z) => {
    if (x === 2 && y === 1 && z < 10) return z < 2 ? 'whit' : 'poleD';
    if (y === 1 && z >= 9) {
      const dx = x - 2.5, dz = z - 11.5, d = dx * dx + dz * dz;
      if (d > 7.5) return null;
      if (v === 0) return d > 4 ? 'signR' : (Math.abs(dz) < 1 ? 'whit' : 'signR');
      return d > 4.5 ? 'whit' : 'signB';
    }
    return null;
  }),
  cone: () => stat('cone', 4, 4, 5, (x, y, z) => z === 0 ? 'cone' : disk(x, y, 1.5, 1.5, 2 - z * 0.35) ? (z === 2 ? 'whit' : 'cone') : null),
  barrier: () => stat('barrier', 14, 2, 6, (x, y, z) => {
    if ((x === 1 || x === 12) && z < 6) return 'poleD';
    if (z >= 3 && z <= 4 && y === 0) return (x >> 2) % 2 ? 'whit' : 'signR';
    return null;
  }),
  crate: () => stat('crate', 7, 7, 6, (x, y, z) => (z === 5 && (x === 0 || x === 6 || y === 0 || y === 6 || x === y)) ? 'crate2' : (z % 2 ? 'crate' : 'crate2')),
  melons: () => stat('melons', 12, 9, 6, (x, y, z) => {
    for (const [cx, cy, cz] of [[3, 3, 2], [8, 3, 2], [5.5, 6, 2], [5.5, 4, 4]]) {
      const dx = x - cx, dy = y - cy, dz = z - cz;
      if (dx * dx + dy * dy + dz * dz * 1.3 <= 6.5) return (x + Math.round(z * 0.5)) % 3 ? 'melon' : 'melon2';
    }
    return null;
  }),
  bush: v => stat('bush' + v, 11, 11, 7, (x, y, z) => {
    const dx = (x - 5) / 5.2, dy = (y - 5) / 5.2, dz = (z - 1.5) / 5.5;
    const d = dx * dx + dy * dy + dz * dz + (hash(x, y * 13 + z, v + 40) - 0.5) * 0.45;
    return d < 1 ? (hash(x >> 1, y + z * 5, v) > 0.5 ? 'bush' : 'bush2') : null;
  }),
  tumba: () => stat('tumba', 8, 8, 17, (x, y, z) => {
    const d = (x - 3.5) * (x - 3.5) + (y - 3.5) * (y - 3.5);
    if (z >= 14) return d <= (17 - z) * 3 ? 'roof' : null;
    if (d > 13) return null;
    if (z >= 4 && z <= 12) return (z >= 5 && z <= 7) ? 'kR' : (z >= 9 && z <= 11) ? 'kB' : 'tumba';
    return 'tumba';
  }),
  sortir: () => stat('sortir', 9, 9, 17, (x, y, z) => {
    if (z >= 13) return z - 13 <= 3 - Math.abs(y - 4) * 0.8 ? 'tinG' : null;
    if (x < 1 || x > 7 || y < 1 || y > 7) return null;
    if (y === 7 && x >= 2 && x <= 6 && z < 11) return z === 9 && x === 4 ? 'mark' : 'door';
    return z % 2 ? 'log' : 'wood';
  }),
  woodpile: () => stat('woodpile', 18, 6, 7, (x, y, z) => z <= 6 - Math.abs(y - 2.5) * 0.6 ? (x === 0 || x === 17 ? 'frame' : 'log') : null),
  warehouse: () => stat('warehouse', 96, 56, 22, (x, y, z) => {
    if (z >= 18) { const ridge = 22 - Math.abs(y - 27.5) * 0.18; if (z > ridge) return null; return x % 8 === 0 ? 'conc2' : 'roof'; }
    if (y === 55 && x >= 34 && x <= 60 && z < 14) return z === 13 ? 'conc2' : (z % 2 ? 'gd4' : 'pole');
    if (y === 55 && z >= 9 && z <= 11 && x % 12 >= 4 && x % 12 <= 8) return 'win';
    return z === 17 ? 'conc2' : 'conc';
  }),
  shipCont: v => stat('scont' + v, 30, 12, 12, (x, y, z) => {
    const col = ['contR', 'contB', 'contY', 'cont'][v % 4];
    if ((y === 0 || y === 11) && x % 3 === 1 && z < 11) return null;
    if (x === 0 && z < 11 && y % 3 === 1) return 'conc2';
    return col;
  }),
  sandpile: () => stat('sandpile', 32, 24, 10, (x, y, z) => { const dx = (x - 15.5) / 15.5, dy = (y - 11.5) / 11.5; return z <= (1 - dx * dx - dy * dy) * 10 + hash(x, y, 9) * 1.2 ? 'sandP' : null; }),
  slabs: () => stat('slabs', 30, 14, 8, (x, y, z) => (z % 2 === 1 && (x < 2 || x > 27)) ? null : (z % 2 ? 'conc2' : 'conc')),
  // трамплин из досок: горб, заезжать вдоль оси
  rampX: () => stat('rampX', 24, 14, 7, (x, y, z) => { const h = 7 * (1 - Math.abs(x - 11.5) / 12.5); if (z > h) return null; if (z >= h - 1.2) return (y === 0 || y === 13) ? ((x >> 1) % 2 ? 'slY' : 'blk') : (x % 3 ? 'wood' : 'log'); return 'log'; }),
  // бетонный забор вдоль путей, перила моста, широкий дощатый трамплин на сломанном мосту
  railFence: () => stat('railFence', I, 3, 9, (x, y, z) => x % 12 < 2 ? (z < 9 ? 'conc2' : null) : (y === 1 && z < 8 ? 'conc' : null)),
  bridgeRail: () => stat('bridgeRail', 3, RIV_Y1 - RIV_Y0 + 4, 6, (x, y, z) => x !== 1 ? null : (z === 5 || y % 8 === 0 ? 'whit' : (z >= 3 ? 'pole' : null))),
  rampW: v => stat('rampW' + v, 36, 20, 7, (x, y, z) => { const h = 7 * (v ? 20 - y : y + 1) / 20; if (z > h) return null; if (z >= h - 1.2) return (x <= 1 || x >= 34) ? ((y >> 1) % 2 ? 'slY' : 'blk') : (y % 3 ? 'wood' : 'log'); return 'log'; }),
  rampY: () => stat('rampY', 14, 24, 7, (x, y, z) => { const h = 7 * (1 - Math.abs(y - 11.5) / 12.5); if (z > h) return null; if (z >= h - 1.2) return (x === 0 || x === 13) ? ((y >> 1) % 2 ? 'slY' : 'blk') : (y % 3 ? 'wood' : 'log'); return 'log'; }),
  azsShop: () => stat('azsShop', 34, 22, 15, (x, y, z) => {
    if (z >= 13) return z === 14 && (x === 0 || x === 33 || y === 0 || y === 21) ? 'stR' : 'stW';
    if (z >= 10 && z <= 11) return 'stR';
    if (y === 21 && z >= 2 && z <= 8 && x >= 4 && x <= 29) return x >= 14 && x <= 19 ? 'door' : 'glass';
    return 'stW';
  }),
  canopy: () => stat('canopy', 58, 34, 19, (x, y, z) => {
    if (z >= 16) return z === 17 && (x === 0 || x === 57 || y === 0 || y === 33) ? 'stR' : 'stW';
    return (x >= 3 && x <= 4 || x >= 53 && x <= 54) && (y >= 3 && y <= 4 || y >= 29 && y <= 30) ? 'stW' : null;
  }),
  pump: () => stat('pump', 5, 7, 9, (x, y, z) => z >= 7 ? (x >= 1 && x <= 3 ? 'whit' : null) : (z === 5 && y === 6 ? 'blk' : 'stR')),
  post: () => stat('post', 40, 24, 16, (x, y, z) => {
    if (z >= 13) return z === 13 ? 'polB' : (x === 0 || x === 39 || y === 0 || y === 23 ? 'polW' : 'roof');
    if (z >= 8 && z <= 9) return 'polB';
    if (y === 23 && z >= 3 && z <= 7 && x % 8 >= 2 && x % 8 <= 5) return x >= 16 && x <= 21 ? 'door' : 'glass';
    if (z === 12 && y === 23 && x >= 14 && x <= 25) return 'polB';
    return 'polW';
  }),
  shlag: () => stat('shlag', 22, 3, 7, (x, y, z) => {
    if (x <= 2 && z < 6) return 'poleD';
    if (z === 5 && y === 1 && x > 2) return (x >> 1) % 2 ? 'whit' : 'signR';
    return null;
  }),
  tower: () => stat('tower', 24, 24, 66, (x, y, z) => {
    const dx = x - 11.5, dy = y - 11.5, d = Math.hypot(dx, dy);
    if (z < 44) { if (d > 6.2) return null; if (d > 5 && z % 12 >= 4 && z % 12 <= 6 && Math.abs(dx) < 1.2) return 'win'; return z % 6 === 5 ? 'panel2' : 'brick'; }
    if (z < 56) return d <= 11.3 ? (z === 44 || z === 55 ? 'wood' : 'tinG') : null;
    return d <= (66 - z) * 1.15 ? 'roof' : null;
  }),
  fountain: () => stat('fountain', 30, 30, 10, (x, y, z) => {
    const d = Math.hypot(x - 14.5, y - 14.5);
    if (d > 14.6) return null;
    if (d > 12.8) return z < 3 ? 'stone' : null;
    if (z < 2) return 'wat';
    if (d < 2.4) return z < 7 ? 'stone' : (z < 10 && d < 1.6 ? 'wat' : null);
    return null;
  }),
  carousel: () => stat('carousel', 30, 30, 16, (x, y, z) => {
    const dx = x - 14.5, dy = y - 14.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (z < 2) return d <= 13 ? 'stone' : null;
    if (z < 11) { if (d < 1.5) return 'pole'; if (d > 9 && d < 11.5 && z < 6 && Math.floor((a + Math.PI) / (TAU / 8)) % 2 === 0) return ['kR', 'kB', 'kY', 'kG'][Math.floor((a + Math.PI) / (TAU / 4)) % 4]; return null; }
    const r = 14 - (z - 11) * 2.6; if (d > r) return null;
    return Math.floor((a + Math.PI) / (TAU / 12)) % 2 ? 'slR' : 'whit';
  }),
};

// что бывает, если сбить мелочь: урон игроку, торможение, звук, осколки
const PROP = {
  lamp: { dmg: 4, slow: 0.78, snd: 'metal', bits: ['poleD', 'whit', 'lampH'], hb: [1, 1, 2, 2] },
  fence: { dmg: 1, slow: 0.9, snd: 'wood', bits: ['fence', 'wood'] },
  fenceC: { dmg: 3, slow: 0.72, snd: 'stone', bits: ['conc', 'conc2'] },
  bench: { dmg: 1.5, slow: 0.88, snd: 'wood', bits: ['wood', 'poleD'] },
  urn: { dmg: 1, slow: 0.94, snd: 'metal', bits: ['urn', 'whit'] },
  sign: { dmg: 2, slow: 0.9, snd: 'metal', bits: ['poleD', 'signR', 'whit'], hb: [2, 0, 1, 3] },
  cone: { dmg: 0, slow: 0.97, snd: 'plastic', bits: ['cone', 'whit'] },
  barrier: { dmg: 1, slow: 0.93, snd: 'plastic', bits: ['signR', 'whit'] },
  shlag: { dmg: 1.5, slow: 0.92, snd: 'metal', bits: ['signR', 'whit'] },
  crate: { dmg: 1, slow: 0.9, snd: 'wood', bits: ['crate', 'crate2'] },
  melons: { dmg: 0.5, slow: 0.88, snd: 'splat', bits: ['melon', 'tail', 'tail', 'melon2'], burst: true },
  bush: { dmg: 0.5, slow: 0.86, snd: 'leaf', bits: ['bush', 'leaf', 'bush2'], burst: true },
  bins: { dmg: 3, slow: 0.74, snd: 'metal', bits: ['cont', 'pine2', 'whit'] },
  tires: { dmg: 1.5, slow: 0.86, snd: 'rubber', bits: ['tire'] },
  tumba: { dmg: 3, slow: 0.8, snd: 'wood', bits: ['tumba', 'kR', 'kB'] },
  drift: { dmg: 0, slow: 0.87, snd: 'leaf', bits: ['snow', 'snow2'], burst: true },
  snowman: { dmg: 0, slow: 0.9, snd: 'leaf', bits: ['snow', 'snow2', 'snow', 'pO'], burst: true },
  sortir: { dmg: 2, slow: 0.8, snd: 'wood', bits: ['log', 'wood', 'tinG'] },
};

// ---------- город: районы по 3×3 квартала ----------
const P = 200, R = 44, I = P - R;
let SEED = 1, SX = 0, SY = 0; // SX, SY — квартал старта, каждый заезд свой
// особые ряды кварталов поперёк города: железная дорога и река. Координаты от верха квартала (by * P)
const RAIL_Y0 = R + 62, RAIL_Y1 = R + 94, RAIL_T = [R + 70, R + 86];
const RIV_Y0 = R + 34, RIV_Y1 = R + 124, GAP_Y0 = R + 64, GAP_Y1 = R + 90;
function rowKind(by) {
  if (by >= SY - 1 && by <= SY + 1) return null;
  const m = (((by + (SEED % 6)) % 6) + 6) % 6;
  return m === 2 ? 'rail' : m === 5 ? 'river' : null;
}
// часть мостов разрушена: провал посередине, перед ним трамплины
const bridgeBroken = (bx, by) => rowKind(by) === 'river' && (RIDE ? !!RIDE.gaps : hash(bx, by, SEED + 31) < 0.35);
function inGap(x, y) { const bx = Math.floor(x / P), by = Math.floor(y / P); if (!bridgeBroken(bx, by)) return false; const lx = x - bx * P, ly = y - by * P; return lx >= 0 && lx < R && ly >= GAP_Y0 && ly < GAP_Y1; }
// есть ли сломанный мост на вертикальной дороге между y0 и y1
function brokenBetween(x, y0, y1) {
  const bx = Math.floor(x / P), a = Math.min(y0, y1), b = Math.max(y0, y1);
  for (let by = Math.floor(a / P); by <= Math.floor(b / P); by++) { if (!bridgeBroken(bx, by)) continue; const gy = by * P + (GAP_Y0 + GAP_Y1) / 2; if (gy > a && gy < b) return true; }
  return false;
}
const blocks = new Map();
function blockKey(bx, by) { return bx + ',' + by; }
function getBlock(bx, by) {
  const k = blockKey(bx, by); let b = blocks.get(k);
  if (!b) { b = genBlock(bx, by); if (winter) winterize(b); blocks.set(k, b); if (blocks.size > 160) { const first = blocks.keys().next().value; blocks.delete(first); } }
  return b;
}
function districtOf(bx, by) {
  const h = hash(Math.floor(bx / 3), Math.floor(by / 3), SEED + 5);
  return h < 0.36 ? 'center' : h < 0.6 ? 'private' : h < 0.82 ? 'prom' : 'park';
}
const TYPES = {
  center: [['khrush', 40], ['market', 18], ['square', 14], ['azs', 9], ['post', 7], ['tower', 6], ['garages', 6]],
  private: [['private', 70], ['garages', 10], ['tower', 8], ['azs', 7], ['pond', 5]],
  prom: [['warehouse', 26], ['yard', 22], ['garages', 22], ['stroyka', 20], ['azs', 10]],
  park: [['park', 42], ['pond', 30], ['fair', 28]],
};
const DIST_NAME = { center: 'Центр', private: 'Частный сектор', prom: 'Промзона', park: 'Парк' };
function pick(list, r) { let s = 0; for (const [, w] of list) s += w; let v = r() * s; for (const [k, w] of list) { v -= w; if (v <= 0) return k; } return list[0][0]; }

function genBlock(bx, by) {
  const r = rng(hash(bx, by, SEED) * 4294967296 + 7);
  const ox = bx * P + R, oy = by * P + R;
  const dist = districtOf(bx, by);
  const b = { bx, by, ox, oy, dist, objs: [], rects: [], circs: [], props: [], ramps: [], top: [], parked: [], ground: null, type: '' };
  const add = (s, x, y, col) => {
    const o = { s, x: ox + x, y: oy + y }; b.objs.push(o);
    if (col === 'rect') b.rects.push({ x: o.x, y: o.y, w: s.sx, h: s.sy });
    else if (col) b.circs.push({ x: o.x + col.cx, y: o.y + col.cy, r: col.r });
    return o;
  };
  const prop = (kind, s, x, y) => {
    const o = { s, x: ox + x, y: oy + y, prop: kind, down: false }, hb = PROP[kind].hb;
    o.hb = hb ? [o.x + hb[0], o.y + hb[1], hb[2], hb[3]] : [o.x, o.y, s.sx, s.sy];
    b.objs.push(o); b.props.push(o); return o;
  };
  const tree = (x, y) => { const pine = r() < 0.4; const s = pine ? M.pine(Math.floor(r() * 2)) : M.birch(Math.floor(r() * 3)); add(s, x - s.sx / 2, y - s.sy / 2, { cx: s.sx / 2, cy: s.sy / 2, r: 3 }); };
  const bush = (x, y) => prop('bush', M.bush(Math.floor(r() * 3)), x - 5, y - 5);
  const parked = (x, y, a, id) => {
    const ids = ['kop', 'six', 'nine', 'volga', 'buh', 'kop', 'six'];
    const m = id || ids[Math.floor(r() * ids.length)];
    b.parked.push({ m, x: ox + x, y: oy + y, a, lights: m === 'dps' || m === 'uaz' });
    b.circs.push({ x: ox + x - Math.cos(a) * 4, y: oy + y - Math.sin(a) * 4, r: 5 }, { x: ox + x + Math.cos(a) * 4, y: oy + y + Math.sin(a) * 4, r: 5 });
  };
  const fenceRow = (x, y, len, vert, kind, gap) => {
    for (let i = 0; i + 12 <= len; i += 12) {
      if (gap && i >= gap[0] && i < gap[1]) continue;
      prop(kind || 'fence', vert ? M.fenceV(kind) : M.fenceH(kind), vert ? x : x + i, vert ? y + i : y);
    }
  };
  const far = Math.abs(bx - SX) + Math.abs(by - SY) > 2, kind = rowKind(by);

  // фонари вдоль тротуара, знаки на углах
  const lamp = M.lamp();
  prop('lamp', lamp, 1, 0);
  for (const x of [56, 112]) if (r() < 0.8) prop('lamp', lamp, x, 0);
  if (!kind) for (const y of [56, 112]) if (r() < 0.8) prop('lamp', lamp, 0, y);
  if (r() < 0.45) prop('sign', M.sign(r() < 0.5 ? 0 : 1), 12, 0);
  if (dist === 'center' && r() < 0.6) prop('urn', M.urn(), 30, 0);

  // железная дорога: пути за бетонным забором, переезд на дороге слева от квартала
  if (kind === 'rail') {
    b.type = 'rail'; b.dist = dist;
    const f = M.railFence(); add(f, 0, RAIL_Y0 - R - 4, 'rect'); add(f, 0, RAIL_Y1 - R + 1, 'rect');
    for (let i = 0, k = 3 + Math.floor(r() * 3); i < k; i++) tree(16 + r() * 124, 12 + r() * 34);
    if (r() < 0.5) add(M.garages(Math.floor(r() * 6)), 18, 118, 'rect');
    else { for (let i = 0; i < 3; i++) tree(16 + r() * 124, 112 + r() * 34); for (let i = 0; i < 3; i++) bush(16 + r() * 124, 108 + r() * 40); }
    prop('sign', M.sign(0), -6, RAIL_Y0 - R - 16); prop('sign', M.sign(0), -R + 1, RAIL_Y1 - R + 10);
    return b;
  }
  // река: вода во всю ширину квартала, дорога слева идёт по мосту; часть мостов разрушена
  if (kind === 'river') {
    b.type = 'river';
    if (!winter) b.rects.push({ x: ox, y: by * P + RIV_Y0, w: I, h: RIV_Y1 - RIV_Y0 }); // зимой по льду можно ехать
    const rl = M.bridgeRail(); add(rl, -R - 1, RIV_Y0 - R - 2); add(rl, -2, RIV_Y0 - R - 2);
    for (let i = 0, k = 3 + Math.floor(r() * 3); i < k; i++) tree(20 + r() * 120, 8 + r() * 20);
    for (let i = 0, k = 3 + Math.floor(r() * 3); i < k; i++) bush(20 + r() * 120, RIV_Y1 - R + 8 + r() * 20);
    if (bridgeBroken(bx, by)) {
      b.gaps = [{ x: bx * P, y: by * P + GAP_Y0, w: R, h: GAP_Y1 - GAP_Y0 }];
      // трамплины с обеих сторон провала: проскочить можно только на скорости и прямо
      const s = M.rampW(0), s2 = M.rampW(1), x = bx * P + (R - s.sx) / 2;
      b.objs.push({ s, x, y: by * P + GAP_Y0 - s.sy, flat: true }); b.ramps.push({ x, y: by * P + GAP_Y0 - s.sy + 4, w: s.sx, h: s.sy - 4, ax: 0, dir: 1 });
      b.objs.push({ s: s2, x, y: by * P + GAP_Y1, flat: true }); b.ramps.push({ x, y: by * P + GAP_Y1, w: s.sx, h: s.sy - 4, ax: 0, dir: -1 });
      for (const y of [RIV_Y0 - R - 14, RIV_Y1 - R + 6]) { prop('cone', M.cone(), -R + 1, y); prop('cone', M.cone(), -5, y); }
      prop('sign', M.sign(0), -6, RIV_Y0 - R - 26);
    }
    return b;
  }

  // на дороге: ремонт дороги с конусами (трамплины теперь только там, где есть зачем: стройка и сломанный мост)
  if (far) {
    const q = r();
    if (q < 0.07) {
      const wy = 50 + r() * 60, left = r() < 0.5;
      const x0 = left ? -R + 3 : -R / 2 + 2;
      for (let i = 0; i < 4; i++) prop('cone', M.cone(), x0 + i * 5, wy - 8);
      prop('barrier', M.barrier(), x0 + 2, wy);
      for (let i = 0; i < 3; i++) prop('cone', M.cone(), x0 + 1 + i * 6, wy + 8);
    }
  }

  const t = pick(TYPES[dist], r);
  b.type = t;
  if (t === 'khrush') {
    const s = M.khrush(r() < 0.3 ? 1 : 0); add(s, 14, I - 6 - s.sy, 'rect');
    for (let i = 0, k = 2 + Math.floor(r() * 3); i < k; i++) tree(14 + r() * 128, 14 + r() * 40);
    if (r() < 0.7) { add(M.slide(), 60 + r() * 20, 24, 'rect'); prop('bench', M.bench(), 26 + r() * 16, 52); prop('bench', M.bench(), 96 + r() * 20, 52); }
    prop('bins', M.bins(), I - 24, 62); if (r() < 0.6) prop('bins', M.bins(), I - 24, 71);
    for (let i = 0; i < 3; i++) bush(20 + r() * 100, 74 + r() * 3);
    for (let i = 0, k = 2 + Math.floor(r() * 3); i < k; i++) parked(22 + i * 22 + r() * 4, 93, r() < 0.5 ? 0 : Math.PI);
  } else if (t === 'market') {
    for (let i = 0; i < 4; i++) add(M.kiosk(Math.floor(r() * 4)), 14 + i * 26, 100, 'rect');
    add(M.kvas(), 120, 104, 'rect');
    add(M.stop(), 20, 18, 'rect');
    prop('tumba', M.tumba(), 64, 22);
    prop('bins', M.bins(), 120, 26);
    prop('melons', M.melons(), 30, 70); prop('melons', M.melons(), 46, 74);
    for (let i = 0; i < 4; i++) prop('crate', M.crate(), 70 + i * 8 + r() * 3, 70 + r() * 8);
    tree(100, 50); tree(138, 70);
    parked(60, 144, 0);
  } else if (t === 'square') {
    if (winter) { add(MW.elka(), I / 2 - 13, I / 2 - 13, { cx: 13, cy: 13, r: 8 }); b.elka = { x: ox + I / 2, y: oy + I / 2 }; }
    else add(M.monument(), I / 2 - 7, I / 2 - 7, 'rect');
    for (const [x, y] of [[36, 70], [108, 70], [72, 36]]) prop('bench', M.bench(), x, y);
    for (const [x, y] of [[54, 54], [96, 96]]) prop('urn', M.urn(), x, y);
    for (let i = 0; i < 4; i++) bush(r() < 0.5 ? 50 + r() * 6 : 104 + r() * 6, 50 + r() * 60);
    const n = 6 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++) { let x, y, k = 0; do { x = 14 + r() * (I - 28); y = 14 + r() * (I - 28); k++; } while (k < 20 && (Math.hypot(x - I / 2, y - I / 2) < 34 || Math.abs(x - I / 2) < 8 || Math.abs(y - I / 2) < 8)); tree(x, y); }
  } else if (t === 'park') {
    for (const [x, y] of [[30, 72], [110, 72], [72, 30], [72, 112]]) if (r() < 0.8) prop('bench', M.bench(), x, y);
    for (let i = 0; i < 6; i++) bush(14 + r() * 128, 14 + r() * 128);
    const n = 11 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++) { let x, y, k = 0; do { x = 14 + r() * (I - 28); y = 14 + r() * (I - 28); k++; } while (k < 20 && (Math.abs(x - I / 2) < 10 || Math.abs(y - I / 2) < 10)); tree(x, y); }
    prop('urn', M.urn(), 66, 66);
  } else if (t === 'fair') {
    add(M.carousel(), I / 2 - 15, I / 2 - 15, { cx: 15, cy: 15, r: 13 });
    add(M.kiosk(1), 20, 20, 'rect'); add(M.kiosk(3), 116, 20, 'rect');
    add(M.slide(), 24, 120, 'rect');
    prop('tumba', M.tumba(), 120, 120);
    for (const [x, y] of [[40, 70], [104, 70], [72, 128]]) prop('bench', M.bench(), x, y);
    for (let i = 0; i < 4; i++) bush(r() < 0.5 ? 14 + r() * 20 : 122 + r() * 20, 50 + r() * 60);
    tree(20, 90); tree(136, 90);
  } else if (t === 'pond') {
    b.pond = { x: 26, y: 30, w: 104, h: 86 };
    if (!winter) b.rects.push({ x: ox + 30, y: oy + 34, w: 96, h: 78 });
    for (let i = 0; i < 7; i++) { const a = r() * TAU; bush(78 + Math.cos(a) * 58, 73 + Math.sin(a) * 48); }
    prop('bench', M.bench(), 60, 128); prop('bench', M.bench(), 90, 128);
    tree(14, 14); tree(142, 140); tree(140, 16);
  } else if (t === 'private') {
    const h1 = M.house(r() < 0.5 ? 1 : 0), h2 = M.house(r() < 0.5 ? 1 : 0);
    add(h1, 18, 24, 'rect'); add(h2, 92, 92, 'rect');
    fenceRow(8, 8, 72, false); fenceRow(8, 20, 60, true);
    fenceRow(88, I - 10, 60, false); fenceRow(I - 10, 80, 60, true);
    prop('sortir', M.sortir(), 64, 34);
    add(M.woodpile(), 96, 30, 'rect');
    for (let i = 0; i < 3; i++) bush(80 + r() * 50, 50 + r() * 20);
    tree(130 + r() * 10, 20 + r() * 10); tree(30 + r() * 30, 120 + r() * 20);
    if (r() < 0.6) prop('tires', M.tires(), 70, 66);
    if (r() < 0.5) parked(116, 76, Math.PI / 2, r() < 0.5 ? 'buh' : 'kop');
  } else if (t === 'garages') {
    add(M.garages(Math.floor(r() * 6)), 18, 18, 'rect');
    add(M.garages(Math.floor(r() * 6)), 18, I - 34, 'rect');
    for (let i = 0; i < 2; i++) if (r() < 0.7) prop('tires', M.tires(), 30 + r() * 90, 70 + r() * 10);
    for (let i = 0; i < 3; i++) if (r() < 0.6) prop('crate', M.crate(), 20 + r() * 110, 52 + r() * 6);
    prop('bins', M.bins(), 140, 70);
    if (r() < 0.7) parked(40 + r() * 70, 64, r() < 0.5 ? 0 : Math.PI);
  } else if (t === 'warehouse') {
    add(M.warehouse(), 16, 14, 'rect');
    add(M.shipCont(Math.floor(r() * 4)), 118, 94, 'rect'); add(M.shipCont(Math.floor(r() * 4)), 118, 110, 'rect');
    for (let i = 0; i < 5; i++) prop('crate', M.crate(), 30 + r() * 70, 80 + r() * 14);
    prop('barrier', M.barrier(), 24, 130); prop('barrier', M.barrier(), 42, 130);
    parked(80, 128, 0);
  } else if (t === 'yard') {
    for (const [x, y] of [[16, 18], [56, 18], [16, 34], [96, 64], [96, 80], [36, 110]]) if (r() < 0.85) add(M.shipCont(Math.floor(r() * 4)), x, y, 'rect');
    for (let i = 0; i < 5; i++) prop('crate', M.crate(), 20 + r() * 60, 64 + r() * 30);
    prop('bins', M.bins(), 130, 20); prop('tires', M.tires(), 132, 130);
    prop('barrier', M.barrier(), 100, 120);
  } else if (t === 'stroyka') {
    fenceRow(6, 6, 144, false, 'fenceC', [48, 96]); fenceRow(6, 18, 132, true, 'fenceC', [48, 84]);
    add(M.sandpile(), 22, 34, 'rect');
    add(M.slabs(), 104, 26, 'rect'); add(M.slabs(), 104, 44, 'rect');
    for (let i = 0; i < 6; i++) prop('cone', M.cone(), 34 + i * 14, 116);
    prop('barrier', M.barrier(), 40, 128); prop('barrier', M.barrier(), 80, 128);
    const s = M.rampX(), x = ox + 58, y = oy + 76; b.objs.push({ s, x, y, flat: true }); b.ramps.push({ x: x + 3, y, w: s.sx - 6, h: s.sy, ax: 1 });
    if (r() < 0.7) prop('tires', M.tires(), 130, 96);
  } else if (t === 'azs') {
    const c = M.canopy(), cx = ox + 18, cy = oy + 40;
    b.top.push({ s: c, x: cx, y: cy });
    for (const [px, py] of [[3.5, 3.5], [53.5, 3.5], [3.5, 29.5], [53.5, 29.5]]) b.circs.push({ x: cx + px, y: cy + py, r: 2 });
    add(M.pump(), 38, 54, 'rect'); add(M.pump(), 64, 54, 'rect');
    add(M.azsShop(), 104, 18, 'rect');
    b.repair = { x: ox + 100, y: oy + 70, w: 40, h: 34, next: 0 };
    prop('urn', M.urn(), 100, 42); prop('sign', M.sign(1), 140, 110);
    tree(24, 130); tree(60, 136);
  } else if (t === 'post') {
    add(M.post(), 20, 22, 'rect');
    parked(84, 34, 0, 'dps'); parked(108, 34, 0, 'dps'); if (r() < 0.5) parked(84, 60, Math.PI, 'uaz');
    prop('shlag', M.shlag(), 60, 96);
    for (let i = 0; i < 3; i++) prop('cone', M.cone(), 90 + i * 8, 98);
    for (let i = 0; i < 3; i++) bush(24 + i * 14, 60);
    tree(130, 130); tree(30, 130);
  } else if (t === 'tower') {
    add(M.tower(), I / 2 - 12, I / 2 - 12, { cx: 12, cy: 12, r: 7 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * 0.4; bush(I / 2 + Math.cos(a) * 30, I / 2 + Math.sin(a) * 30); }
    prop('bench', M.bench(), 30, 120); prop('bench', M.bench(), 110, 30);
    for (let i = 0; i < 4; i++) tree(14 + r() * 30, 14 + r() * 30 + (i % 2) * 90);
  }
  return b;
}

function groundOf(b) {
  if (b.ground) return b.ground;
  const c = document.createElement('canvas'); c.width = P; c.height = P; const g = c.getContext('2d');
  const r = rng(hash(b.bx, b.by, SEED + 99) * 4294967296 + 3);
  const G = GROUND, d = b.dist, px = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w || 1, h || 1); };
  // дорога: в центре свежий асфальт с разметкой, в частном секторе латки и ямы, в промзоне бетонные плиты
  if (d === 'prom') {
    px(G.slab, 0, 0, P, P);
    for (let i = 0; i < P; i += 16) { px(G.slab2, i, 0, 1, R); px(G.slab2, 0, i, R, 1); px(G.slab2, i, 0, 1, R); }
    for (let i = 0; i < P; i += 22) { px(G.slab2, 0, i, R, 1); px(G.slab2, i, 0, 1, R); }
    for (let i = 0; i < 500; i++) px(r() < 0.5 ? G.slab2 : G.pav2, Math.floor(r() * P), Math.floor(r() * P));
  } else {
    px(d === 'private' ? G.asph2 : G.asph, 0, 0, P, P);
    for (let i = 0; i < 900; i++) px(r() < 0.5 ? G.asph2 : G.asph3, Math.floor(r() * P), Math.floor(r() * P));
    if (d === 'private') {
      for (let i = 0; i < 10; i++) { const v = r() < 0.5; px(G.patch, v ? Math.floor(r() * (R - 12)) : R + Math.floor(r() * (I - 14)), v ? R + Math.floor(r() * (I - 14)) : Math.floor(r() * (R - 12)), 6 + Math.floor(r() * 8), 4 + Math.floor(r() * 6)); }
      for (let i = 0; i < 6; i++) { const v = r() < 0.5, x = v ? 4 + Math.floor(r() * (R - 10)) : R + Math.floor(r() * (I - 8)), y = v ? R + Math.floor(r() * (I - 8)) : 4 + Math.floor(r() * (R - 10)); px(G.pot, x, y + 1, 5, 2); px(G.pot, x + 1, y, 3, 4); }
    } else {
      // осевая начинается после зебры, а не поверх неё
      for (let y = R + 16; y < P - 8; y += 12) px(G.line, 21, y, 2, 6);
      for (let x = R + 16; x < P - 8; x += 12) px(G.line, x, 21, 6, 2);
      if (d === 'center' || r() < 0.5) for (let x = 4; x < R - 3; x += 6) px(G.line, x, R + 2, 3, 8);
      if (d === 'center' || r() < 0.5) for (let y = 4; y < R - 3; y += 6) px(G.line, R + 2, y, 8, 3);
    }
    px('#44474c', 8 + Math.floor(r() * 20), R + 40 + Math.floor(r() * 80), 5, 5);
  }
  // тротуар или обочина
  if (d === 'private') { px(G.dirt2, R, R, I, I); for (let i = 0; i < 200; i++) px(G.dirt, R + Math.floor(r() * I), R + Math.floor(r() * I)); }
  else { px(d === 'prom' ? G.slab2 : G.curb, R, R, I, I); px(G.walk, R + 1, R + 1, I - 1, I - 1); for (let i = 0; i < 160; i++) px(G.walk2, R + 1 + Math.floor(r() * (I - 2)), R + 1 + Math.floor(r() * (I - 2))); }
  const x0 = R + 5, y0 = R + 5, w = I - 10, t = b.type;
  const pad = { market: 'pav', warehouse: 'slab', yard: 'slab', stroyka: 'dirt', garages: 'dirt', azs: 'asph', post: 'asph' }[t];
  const base = G[pad || 'grass'], alt = { pav: G.pav2, slab: G.slab2, dirt: G.dirt2, asph: G.asph2 }[pad] || G.grass2;
  px(base, x0, y0, w, w);
  if (pad === 'pav' || pad === 'slab') { for (let i = 0; i < w; i += pad === 'slab' ? 16 : 8) { px(alt, x0 + i, y0, 1, w); px(alt, x0, y0 + i, w, 1); } }
  else for (let i = 0; i < 700; i++) px(r() < 0.6 ? alt : (pad === 'dirt' ? G.dirt2 : pad === 'asph' ? G.asph3 : G.grass3), x0 + Math.floor(r() * w), y0 + Math.floor(r() * w), r() < 0.3 ? 2 : 1, 1);
  const L = (x, y, ww, hh, col) => px(col, R + x, R + y, ww, hh);
  const flowers = (x, y, ww, hh) => { L(x, y, ww, hh, G.bed); for (let i = 0; i < ww * hh / 6; i++) px([G.fl1, G.fl2, G.fl3][i % 3], R + x + Math.floor(r() * ww), R + y + Math.floor(r() * hh)); };
  if (t === 'square') { L(5, I / 2 - 4, w, 8, G.sand); L(I / 2 - 4, 5, 8, w, G.sand); L(I / 2 - 16, I / 2 - 16, 32, 32, G.sand); flowers(I / 2 - 26, I / 2 - 26, 8, 8); flowers(I / 2 + 18, I / 2 + 18, 8, 8); flowers(I / 2 + 18, I / 2 - 26, 8, 8); flowers(I / 2 - 26, I / 2 + 18, 8, 8); }
  if (t === 'park') { L(5, I / 2 - 4, w, 8, G.sand); L(I / 2 - 4, 5, 8, w, G.sand); for (let i = 0; i < 4; i++) flowers(20 + r() * 110, 20 + r() * 110, 10, 6); }
  if (t === 'fair') { g.fillStyle = G.sand; g.beginPath(); g.arc(R + I / 2, R + I / 2, 30, 0, TAU); g.fill(); L(5, I / 2 - 4, w, 8, G.sand); flowers(40, 110, 14, 6); flowers(100, 40, 14, 6); }
  if (t === 'khrush') { L(5, 84, w, 18, G.asph); for (let x = 12; x < w; x += 22) L(x, 86, 1, 14, G.line); L(58, 22, 30, 22, G.sand); }
  if (t === 'private') { for (let i = 0; i < 6; i++) L(14, 72 + i * 6, 56, 4, i % 2 ? G.bed : G.bed2); for (let i = 0; i < 4; i++) L(96, 120 + i * 6, 40, 3, i % 2 ? G.bed : G.bed2); }
  if (t === 'garages') L(5, 48, w, 50, G.asph2);
  if (t === 'stroyka') for (let i = 0; i < 3; i++) { L(10, 60 + i * 20, w - 10, 2, G.dirt2); L(10, 63 + i * 20, w - 10, 2, G.dirt2); }
  if (t === 'azs') { L(5, 30, w, 80, G.asph); for (let x = 22; x < 80; x += 13) L(x, 42, 1, 30, G.line); L(100, 70, 40, 34, G.green); L(101, 71, 38, 32, '#5c9c66'); L(117, 76, 6, 22, G.fl3); L(109, 84, 22, 6, G.fl3); }
  if (t === 'post') { L(5, 20, w, 70, G.asph); for (let x = 74; x < 130; x += 24) L(x, 26, 1, 20, G.line); L(56, 94, 30, 1, G.line); }
  if (t === 'tower') { g.strokeStyle = G.sand; g.lineWidth = 6; g.beginPath(); g.arc(R + I / 2, R + I / 2, 22, 0, TAU); g.stroke(); }
  const kind = rowKind(b.by);
  if (kind === 'rail') {
    px('#7d776d', 0, RAIL_Y0, P, RAIL_Y1 - RAIL_Y0);
    for (let i = 0; i < 500; i++) px(r() < 0.5 ? '#8f897e' : '#6b665e', Math.floor(r() * P), RAIL_Y0 + Math.floor(r() * (RAIL_Y1 - RAIL_Y0)));
    px(G.asph2, 0, RAIL_Y0, R, RAIL_Y1 - RAIL_Y0);
    for (const ty of RAIL_T) {
      for (let x = 0; x < P; x += 4) px(x < R ? '#3a3d42' : '#5a4632', x, ty - 5, 2, 11);
      px('#4a4b4e', 0, ty - 3, P, 1); px('#4a4b4e', 0, ty + 4, P, 1); px('#c4c1b8', 0, ty - 4, P, 1); px('#c4c1b8', 0, ty + 3, P, 1);
    }
    px(G.line, 2, RAIL_Y0 - 7, R - 4, 2); px(G.line, 2, RAIL_Y1 + 5, R - 4, 2);
  }
  if (kind === 'river') {
    px(G.sand, R, RIV_Y0 - 3, I, RIV_Y1 - RIV_Y0 + 6);
    px(G.water, R, RIV_Y0, I, RIV_Y1 - RIV_Y0);
    for (let i = 0; i < 50; i++) px(G.water2, R + Math.floor(r() * (I - 4)), RIV_Y0 + 3 + Math.floor(r() * (RIV_Y1 - RIV_Y0 - 6)), 3 + Math.floor(r() * 4), 1);
    px('#8f8b83', 0, RIV_Y0 - 2, R, RIV_Y1 - RIV_Y0 + 4);
    for (let y = RIV_Y0; y < RIV_Y1; y += 10) px('#7d7972', 0, y, R, 1);
    if (d !== 'private') for (let y = RIV_Y0 + 4; y < RIV_Y1 - 4; y += 12) px(G.line, 21, y, 2, 6);
    if (bridgeBroken(b.bx, b.by)) {
      px(G.deep, 0, GAP_Y0, R, GAP_Y1 - GAP_Y0);
      for (let i = 0; i < 10; i++) px(G.deep2, Math.floor(r() * (R - 4)), GAP_Y0 + 3 + Math.floor(r() * (GAP_Y1 - GAP_Y0 - 6)), 3, 1);
      for (let x = 0; x < R; x++) { px('#5e5b55', x, GAP_Y0 - 1 - Math.floor(r() * 3), 1, 3); px('#5e5b55', x, GAP_Y1 - 2 + Math.floor(r() * 3), 1, 3); }
      for (let x = 2; x < R - 2; x += 5) { px('#b9b6ae', x, GAP_Y0 - 14, 3, 2); px('#b9b6ae', x, GAP_Y1 + 22, 3, 2); }
    }
  }
  if (b.pond) {
    const q = b.pond; g.fillStyle = G.sand; g.beginPath(); g.ellipse(R + q.x + q.w / 2, R + q.y + q.h / 2, q.w / 2, q.h / 2, 0, 0, TAU); g.fill();
    g.fillStyle = G.water; g.beginPath(); g.ellipse(R + q.x + q.w / 2, R + q.y + q.h / 2, q.w / 2 - 4, q.h / 2 - 4, 0, 0, TAU); g.fill();
    for (let i = 0; i < 40; i++) { const a = r() * TAU, k = Math.sqrt(r()) * 0.8; px(G.water2, Math.round(R + q.x + q.w / 2 + Math.cos(a) * k * (q.w / 2 - 8)), Math.round(R + q.y + q.h / 2 + Math.sin(a) * k * (q.h / 2 - 8)), 3, 1); }
  }
  if (winter) winterGround(b, g);
  return (b.ground = c);
}
function isRoad(x, y) { const lx = ((x % P) + P) % P, ly = ((y % P) + P) % P; return lx < R || ly < R; }
function snapRoad(x, y) {
  const vx = Math.round((x - R / 2) / P) * P + R / 2, hy = Math.round((y - R / 2) / P) * P + R / 2;
  return Math.abs(vx - x) < Math.abs(hy - y) ? [vx, y] : [x, hy];
}
// столкновение круга со статикой: возвращает нормаль и глубину
function hitStatic(x, y, rad) {
  const bx = Math.floor(x / P), by = Math.floor(y / P);
  let best = null;
  for (let j = by - 1; j <= by + 1; j++) for (let i = bx - 1; i <= bx + 1; i++) {
    const b = getBlock(i, j);
    for (const q of b.rects) {
      const cx = clamp(x, q.x, q.x + q.w), cy = clamp(y, q.y, q.y + q.h);
      let dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
      if (d >= rad) continue;
      let nx, ny, pen;
      if (d > 0.001) { nx = dx / d; ny = dy / d; pen = rad - d; }
      else { const l = x - q.x, rr = q.x + q.w - x, t = y - q.y, bb = q.y + q.h - y, m = Math.min(l, rr, t, bb); nx = m === l ? -1 : m === rr ? 1 : 0; ny = m === t ? -1 : m === bb ? 1 : 0; if (nx && ny) ny = 0; pen = m + rad; }
      if (!best || pen > best.pen) best = { nx, ny, pen };
    }
    for (const q of b.circs) {
      const dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy), rr = rad + q.r;
      if (d < rr && d > 0.001) { const pen = rr - d; if (!best || pen > best.pen) best = { nx: dx / d, ny: dy / d, pen }; }
    }
  }
  return best;
}

// ---------- машины игрока ----------
const CARS = [
  { id: 'kop', name: 'Копейка', price: 0, spd: 96, turn: 2.7, grip: 3.0, hp: 100, mass: 1, desc: 'Дедова. Хромированные бамперы, заводится с третьего раза.' },
  { id: 'six', name: 'Шестёрка', price: 500, spd: 104, turn: 2.8, grip: 3.2, hp: 110, mass: 1, desc: 'Четыре фары и багажник на крыше. Уважение на районе.' },
  { id: 'kab', name: 'Каблучок', price: 900, spd: 102, turn: 2.8, grip: 3.1, hp: 120, mass: 1.1, stashMul: 1.3, perk: 'Заначка +30%', desc: 'Фургончик с будкой. Возит то, что нашёл.' },
  { id: 'nine', name: 'Девятка', price: 1500, spd: 116, turn: 3.0, grip: 3.4, hp: 100, mass: 1, desc: 'Хэтчбек, антикрыло, тонировка в круг. Быстрая.' },
  { id: 'niva', name: 'Нива', price: 2200, spd: 106, turn: 3.3, grip: 3.9, hp: 140, mass: 1.2, noSlow: true, perk: 'Не тормозит о заборы и столбы', desc: 'Короткая и цепкая. Газон для неё та же дорога.' },
  { id: 'buh', name: 'Буханка', price: 3000, spd: 98, turn: 2.4, grip: 2.8, hp: 210, mass: 1.8, ramMul: 1.4, perk: 'Таран: патрульные ломаются быстрее', desc: 'Таранит всё. Поворачивает потом.' },
  { id: 'volga', name: 'Чёрная «двадцать четвёрка»', price: 7000, spd: 128, turn: 2.9, grip: 3.5, hp: 160, mass: 1.3, desc: 'Длинная, с оленем на капоте. На постах сами отдают честь.' },
  // за талоны
  { id: 'amb', name: 'Скорая', tal: 60, spd: 112, turn: 2.9, grip: 3.4, hp: 170, mass: 1.6, regen: 0.008, beacon: true, perk: 'Сама себя чинит на ходу', desc: 'С мигалкой. Пока патруль разбирается, кого везут, ты уже далеко.' },
  { id: 'trac', name: 'Трактор', tal: 80, spd: 92, turn: 2.6, grip: 3.8, hp: 240, mass: 2.6, noSlow: true, ramMul: 1.6, rad: 7, perk: 'Сносит всё, не тормозя, таран сильнее', desc: 'С ковшом. Заборы для него не повод тормозить.' },
  { id: 'inkas', name: 'Инкассатор', tal: 100, spd: 110, turn: 2.7, grip: 3.3, hp: 260, mass: 2.2, coinMul: 1.25, perk: 'Все монеты +25%', desc: 'Бронированный. Деньги любит больше, чем патрульные.' },
  { id: 'limo', name: 'Лимузин', tal: 120, spd: 132, turn: 2.6, grip: 3.3, hp: 180, mass: 1.6, coinMul: 1.4, stashMul: 1.5, perk: 'Монеты +40%, заначка +50%', desc: 'Длинный, чёрный, с тонировкой. В поворот входит частями.' },
  { id: 'tank', name: 'Танк', tal: 200, spd: 94, turn: 2.3, grip: 4.2, hp: 320, mass: 4, noSlow: true, spikeProof: true, rad: 8, perk: 'Шипы не страшны, сносит всё, не тормозя', desc: 'Списанный, но на ходу. Застава для него просто два препятствия.' },
];
// краски: открываются за монеты для каждой машины отдельно
const PAINTS = [
  { id: '', name: 'Родная' }, { id: 'pW', name: 'Белая' }, { id: 'pY', name: 'Такси' }, { id: 'pR', name: 'Вишня' },
  { id: 'pG', name: 'Хаки' }, { id: 'pB', name: 'Синяя' }, { id: 'pO', name: 'Апельсин' }, { id: 'pP', name: 'Баклажан' }, { id: 'pK', name: 'Чёрная' },
];
const PAINT_PRICE = 300;
const carKey = id => { const p = save.color[id]; return p ? id + '|' + p : id; };
// магазин: теги совпадают с товарами в панели GamePush
const SHOP = [
  { tag: 'STARTER', name: 'Набор «Гаражный»', what: 'Шестёрка, 60 талонов, 3 000 монет и без рекламы между заездами', once: true },
  { tag: 'TALON_S', name: '60 талонов', tal: 60 },
  { tag: 'TALON_M', name: '250 талонов', tal: 250, tagline: 'выгодно' },
  { tag: 'TALON_L', name: '800 талонов', tal: 800, tagline: 'больше всего' },
  { tag: 'NO_ADS', name: 'Без рекламы', what: 'Убирает рекламу между заездами и баннер. Награды за просмотр остаются', once: true },
];
// талоны: редкая валюта для машин и ливрей; обмен на монеты
const EXCH = [{ tal: 10, coins: 2000 }, { tal: 40, coins: 10000 }];
// баланс: без денег талоны в основном за рекламу; бесплатно только редкие на карте и подарок дня
const TAL_ADS = 12, REVIVE_TAL = 5, RUN_TAL_AD = 2;
const DAILY_T = [0, 0, 0, 1, 0, 0, 3];
// звания: опыт за заезды, звания и награды за уровни
const RANKS = ['Новичок', 'Шофёр', 'Бывалый', 'Гонщик', 'Лихач', 'Ас', 'Король дорог', 'Легенда района'];
const xpNeed = l => 120 + 80 * l;
const rankName = l => RANKS[Math.min(RANKS.length - 1, Math.floor(l / 3))];
const DAILY = [100, 150, 250, 350, 500, 700, 1200];
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const UPS = [
  { id: 'eng', name: 'Мотор', what: 'скорость +4%' },
  { id: 'steer', name: 'Руль', what: 'поворот +5%' },
  { id: 'armor', name: 'Броня', what: 'прочность +12%' },
];
const UP_PRICE = [120, 250, 400, 600, 850, 1150, 1500, 1950, 2500, 3200];
// умения: общие для всех машин, усиливают бонусы и доход
const SKILLS = [
  { id: 'nitro', name: 'Нитро', what: '+1 с к нитро' },
  { id: 'magnet', name: 'Магнит', what: '+3 с, тянет дальше' },
  { id: 'shield', name: 'Щит', what: '+1,5 с к щиту' },
  { id: 'luck', name: 'Везение', what: 'бонусы чаще на 20%' },
  { id: 'stash', name: 'Заначка', what: '+25% денег в заначке' },
  { id: 'tires', name: 'Шины', what: 'прокол короче на 15%' },
  { id: 'income', name: 'Стаж', what: '+20% монет за время' },
];
const SK_PRICE = [200, 450, 800, 1300, 2000];
// багажник: расходники на один заезд, покупаются за монеты поштучно, тратятся на старте
const KIT = [
  { id: 'nitro', name: 'Нитро', what: 'на старте', price: 150 },
  { id: 'shield', name: 'Щит', what: 'на старте', price: 200 },
  { id: 'magnet', name: 'Магнит', what: '30 с со старта', price: 150 },
  { id: 'spare', name: 'Запаска', what: 'от 1 прокола', price: 200 },
  { id: 'fix', name: 'Ремкомплект', what: '+40% прочности', price: 300 },
  { id: 'radar', name: 'Антирадар', what: 'вертолёт позже', price: 350 },
];
// следы шин и дым: для всех машин, за монеты
const TRAILS = [
  { id: '', name: 'Обычные', css: '#3a3a40', price: 0 },
  { id: 'neon', name: 'Неон', css: '#4fe3f0', price: 1500 },
  { id: 'fire', name: 'Огонь', css: 'linear-gradient(90deg,#e0502f,#f6dc84)', price: 2500 },
  { id: 'rainbow', name: 'Радуга', css: 'linear-gradient(90deg,#e0502f,#e8b83a,#5fbf5a,#4a7fd8,#a35fd0)', price: 4000 },
];
const SMOKES = [
  { id: '', name: 'Без дыма', css: '#2b2f36', price: 0 },
  { id: 'black', name: 'Чадит', css: '#3a3836', col: ['#3a3836', '#55524e'], price: 1000 },
  { id: 'blue', name: 'Синий', css: '#6f9bd0', col: ['#6f9bd0', '#a9c6ea'], price: 1500 },
  { id: 'pink', name: 'Розовый', css: '#e48aa8', col: ['#e48aa8', '#f3c0d2'], price: 1500 },
  { id: 'green', name: 'Кислота', css: '#8fd04a', col: ['#8fd04a', '#c6ee8a'], price: 2000 },
  { id: 'gold', name: 'Золото', css: '#e8b83a', col: ['#e8b83a', '#f6dc84'], price: 3500 },
];
const sk = id => (save.sk && save.sk[id]) || 0;
// задания: всегда три, за выполнение монеты, следующее того же вида сложнее
const TASKS = {
  time: { run: true, goals: [45, 75, 100, 130, 160, 200, 240, 300], text: n => `Продержись ${fmt(n)}` },
  wreck: { run: true, goals: [2, 4, 6, 8, 10, 13, 16], text: n => `Сломай ${n} патрульных за заезд` },
  coins: { run: true, goals: [30, 50, 80, 110, 150, 200], text: n => `Собери ${n} монет за заезд` },
  smash: { goals: [20, 50, 100, 180, 300, 500], text: n => `Снеси ${n} предметов` },
  stash: { goals: [1, 3, 6, 10, 15, 25], text: n => `Возьми заначку: ${n}` },
  jump: { goals: [1, 3, 6, 10, 16], text: n => `Прыжки с трамплина: ${n}` },
  bonus: { goals: [3, 7, 12, 20, 30], text: n => `Подбери бонусов: ${n}` },
  spike: { goals: [1, 3, 6, 10], text: n => `Загони патрульных на шипы: ${n}` },
  near: { goals: [3, 6, 10, 15, 22], text: n => `Пройди впритирку: ${n}` },
  job: { goals: [1, 3, 6, 10, 15, 22], text: n => `Довези заказов: ${n}` },
  combo: { run: true, goals: [3, 4, 6, 8, 10, 12], text: n => `Комбо ×${n} за заезд` },
};
function taskGoal(type) { const t = TASKS[type], k = (save.tier[type] || 0), gl = t.goals; return k < gl.length ? gl[k] : Math.round(gl[gl.length - 1] * Math.pow(1.4, k - gl.length + 1)); }
const taskReward = type => 80 + 60 * (save.tier[type] || 0);
function taskProg(type, live = true) {
  if (!TASKS[type].run) return save.tp[type] || 0;
  if (!run || !live) return 0;
  return type === 'time' ? Math.floor(run.t) : type === 'wreck' ? run.wrecks : type === 'combo' ? (run.bestCombo || 0) : run.coins;
}
function track(type, n) { if (save.tasks.includes(type) && !TASKS[type].run) save.tp[type] = (save.tp[type] || 0) + (n || 1); }
function checkTasks() {
  for (let i = 0; i < save.tasks.length; i++) {
    const type = save.tasks[i], goal = taskGoal(type);
    if (taskProg(type) < goal) continue;
    const rw = taskReward(type), tl = 0;
    save.coins += rw; if (run) run.taskCoins = (run.taskCoins || 0) + rw;
    if (tl) giveTal(tl);
    save.tier[type] = (save.tier[type] || 0) + 1;
    const free = Object.keys(TASKS).filter(k => !save.tasks.includes(k));
    const next = free[Math.floor(Math.random() * free.length)];
    save.tasks[i] = next; save.tp[next] = 0;
    popup(W2 / 2, H2 * 0.4, `Задание выполнено +${rw}${tl ? ' и талон' : ''}`, '#8fc25a', 2, true); Snd.fix();
    writeSave();
  }
}
function tasksHTML(live = true) {
  return save.tasks.map(type => {
    const goal = taskGoal(type), p = Math.min(goal, taskProg(type, live)), isT = type === 'time';
    return `<div class="task"><span>${TASKS[type].text(goal)}</span><span class="tp">${isT ? fmt(p) : p}/${isT ? fmt(goal) : goal}</span><b>+${taskReward(type)}</b><div class="tbar"><div style="width:${Math.round(p / goal * 100)}%"></div></div></div>`;
  }).join('');
}

// ---------- сохранение ----------
const KEY = 'kopeyka-save';
let save = { coins: 0, best: 0, cars: ['kop'], car: 'kop', up: { eng: 0, steer: 0, armor: 0 }, sk: {}, tasks: ['time', 'smash', 'wreck'], tier: {}, tp: {}, runs: 0, wrecks: 0, sound: true, ach: [], rides: {}, tutR: 0,
  color: {}, paints: {}, xp: 0, lvl: 0, daily: { last: 0, streak: 0 }, noAds: false, bought: [], freeAds: { day: 0, n: 0 }, tal: 0, skins: {}, talAds: { day: 0, n: 0 }, near: 0, jobDay: 0, kit: {}, kitOn: {}, trails: [''], trail: '', smokes: [''], smoke: '' };
// талоны начисляются сразу и пишутся в сохранение, чтобы не пропали при выходе из заезда
function giveTal(n) { save.tal += n; if (run) run.tal = (run.tal || 0) + n; writeSave(); }
function loadSave() {
  let s = null;
  try { s = JSON.parse(Platform.cloudLoad() || 'null'); } catch (e) { }
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
  if (s) save = Object.assign(save, s, { up: Object.assign({ eng: 0, steer: 0, armor: 0 }, s.up || {}), sk: s.sk || {}, tier: s.tier || {}, tp: s.tp || {}, color: s.color || {}, paints: s.paints || {}, daily: s.daily || { last: 0, streak: 0 }, bought: s.bought || [], freeAds: s.freeAds || { day: 0, n: 0 }, tal: s.tal || 0, skins: s.skins || {}, talAds: s.talAds || { day: 0, n: 0 } });
  if (!Array.isArray(save.tasks) || save.tasks.length !== 3) save.tasks = ['time', 'smash', 'wreck'];
}
function writeSave(now) {
  const j = JSON.stringify(save);
  try { localStorage.setItem(KEY, j); } catch (e) { }
  Platform.cloudSave(j, now);
}
const ACH = { first: 'Первый заезд', min1: 'Минута в погоне', min3: 'Три минуты в погоне', wreck10: 'Десять патрульных в кювете', star5: 'Пять звёзд', garage: 'Весь гараж' };
function ach(tag) { if (save.ach.includes(tag)) return; save.ach.push(tag); Platform.unlock(tag); popup(W2 / 2, H2 * 0.4, ACH[tag], '#e8b83a', 2.5, true); }

// ---------- музыка: чиптюн-погоня, слои добавляются со звёздами ----------
const Music = {
  level: 0, ac: null, out: null, nb: null, step: 0, next: 0,
  start(ac, out, nb) { this.ac = ac; this.out = out; this.nb = nb; this.next = ac.currentTime + 0.1; setInterval(() => this.tick(), 40); },
  tick() {
    const ac = this.ac; if (!ac || ac.state !== 'running') return;
    if (this.next < ac.currentTime - 0.3) this.next = ac.currentTime + 0.05;
    while (this.next < ac.currentTime + 0.15) { this.play(this.step, this.next); this.next += 60 / 150 / 4; this.step++; }
  },
  tone(f, t, dur, vol, type, cut) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
    o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.02);
  },
  hit(t, dur, vol, f, type) {
    const ac = this.ac, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.nb; fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  kick(t) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.18); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.25); },
  play(s, t) {
    const L = this.level; if (L < 0) return;
    const bar = Math.floor(s / 16) % 8, i = s % 16;
    // ля минор: Am F G Em, во второй половине Am F E E
    const roots = [110, 87.31, 98, 82.41, 110, 87.31, 82.41, 82.41][bar];
    const minor = bar === 0 || bar === 3 || bar === 4;
    if (i % 2 === 0) this.tone(roots * (i === 6 || i === 14 ? 2 : 1), t, 0.17, L ? 0.13 : 0.07, 'square', L ? 900 : 500);
    if (L >= 1) {
      if (i === 0 || i === 8 || (i === 11 && bar % 2)) this.kick(t);
      if (i === 4 || i === 12) { this.hit(t, 0.13, 0.22, 1800, 'bandpass'); this.tone(190, t, 0.06, 0.06, 'triangle', 2000); }
    }
    if (i % 2 === 0 || L >= 3) this.hit(t, 0.03, i % 4 === 2 ? 0.07 : 0.04, 7000, 'highpass');
    if (L >= 2) {
      const ch = [1, minor ? 1.189 : 1.26, 1.498, 2];
      const pat = [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 3, 1, 2, 1];
      this.tone(roots * 4 * ch[pat[i]], t, 0.11, 0.035, 'square', 2600);
    }
    if (L === 0 && i === 0) this.tone(roots * 2, t, 1.4, 0.04, 'triangle', 1200);
  },
};

// ---------- звук ----------
const Snd = (() => {
  let ac = null, master = null, sfx = null, nbuf = null, eng, eng2, engF, engG, sir, sirG, scrG, ducked = false;
  const vol = () => (save.sound && !ducked) ? 0.6 : 0;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = vol(); master.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = 0.9; sfx.connect(master);
    const mus = ac.createGain(); mus.gain.value = 0.55; mus.connect(master);
    const n = ac.sampleRate; nbuf = ac.createBuffer(1, n, n); const d = nbuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // мотор: пила и квадрат октавой ниже через резонансный фильтр
    eng = ac.createOscillator(); eng.type = 'sawtooth'; eng2 = ac.createOscillator(); eng2.type = 'square';
    engF = ac.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 400; engF.Q.value = 3;
    engG = ac.createGain(); engG.gain.value = 0; const g2 = ac.createGain(); g2.gain.value = 0.5;
    eng.connect(engF); eng2.connect(g2); g2.connect(engF); engF.connect(engG); engG.connect(sfx); eng.start(); eng2.start();
    // сирена «вой»
    sir = ac.createOscillator(); sir.type = 'triangle'; sirG = ac.createGain(); sirG.gain.value = 0;
    const sf = ac.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1000; sf.Q.value = 0.6;
    sir.connect(sf); sf.connect(sirG); sirG.connect(sfx); sir.start();
    // визг шин
    const scr = ac.createBufferSource(); scr.buffer = nbuf; scr.loop = true; const bf = ac.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 2300; bf.Q.value = 7;
    scrG = ac.createGain(); scrG.gain.value = 0; scr.connect(bf); bf.connect(scrG); scrG.connect(sfx); scr.start();
    Music.start(ac, mus, nbuf);
  }
  function noise(dur, v, f, type, q, delay) {
    if (!ac) return; const t = ac.currentTime + (delay || 0);
    const s = ac.createBufferSource(); s.buffer = nbuf; const fl = ac.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.value = f; if (q) fl.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function blip(f1, f2, dur, v, type, delay) {
    if (!ac) return; const o = ac.createOscillator(); o.type = type || 'square'; const g = ac.createGain();
    const t = ac.currentTime + (delay || 0); o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    init,
    set on(v) { if (master) master.gain.value = vol(); },
    duck(v) { ducked = v; if (master) master.gain.value = vol(); },
    music(l) { Music.level = l; },
    engine(speed, on, boost) {
      if (!ac) return; const t = ac.currentTime, f = 34 + speed * 0.42 + (boost ? 22 : 0);
      eng.frequency.setTargetAtTime(f, t, 0.08); eng2.frequency.setTargetAtTime(f * 0.5, t, 0.08);
      engF.frequency.setTargetAtTime(280 + speed * 3 + (boost ? 700 : 0), t, 0.1); engG.gain.setTargetAtTime(on ? 0.07 : 0, t, 0.1);
    },
    siren(v, time) { if (!ac) return; const t = ac.currentTime; sir.frequency.setTargetAtTime(780 + Math.sin(time * 5) * 320, t, 0.02); sirG.gain.setTargetAtTime(v * 0.09, t, 0.05); },
    screech(v) { if (ac) scrG.gain.setTargetAtTime(v * 0.05, ac.currentTime, 0.05); },
    crash(v) { noise(0.3 + v * 0.2, 0.3 + v * 0.4, 1200); blip(120, 40, 0.25, 0.2 + v * 0.2, 'sine'); },
    boom() { noise(0.9, 0.7, 600); blip(90, 30, 0.6, 0.4, 'sine'); },
    horn() { blip(233, 228, 1.3, 0.11, 'sawtooth'); blip(294, 288, 1.3, 0.09, 'sawtooth'); blip(233, 228, 0.5, 0.1, 'sawtooth', 1.5); blip(294, 288, 0.5, 0.08, 'sawtooth', 1.5); },
    splash() { noise(0.9, 0.6, 900); noise(0.5, 0.3, 3000, 'highpass', 0, 0.05); blip(300, 80, 0.3, 0.1, 'sine'); },
    honk() { blip(440, 430, 0.16, 0.05); blip(554, 545, 0.16, 0.04); },
    clatter(v) { noise(0.08, 0.25 * v, 900, 'bandpass', 2); },
    knock(k, v) {
      v = v || 1;
      if (k === 'metal') { blip(520, 260, 0.25, 0.07 * v); blip(790, 420, 0.2, 0.05 * v); noise(0.12, 0.2 * v, 3000, 'highpass'); }
      else if (k === 'wood') { noise(0.14, 0.35 * v, 1600, 'bandpass', 2); blip(220, 90, 0.08, 0.15 * v, 'triangle'); }
      else if (k === 'stone') { noise(0.3, 0.45 * v, 700); blip(140, 50, 0.2, 0.2 * v, 'sine'); }
      else if (k === 'plastic') { noise(0.08, 0.22 * v, 2500, 'bandpass', 3); blip(420, 210, 0.06, 0.06 * v); }
      else if (k === 'splat') { noise(0.25, 0.45 * v, 700); blip(200, 60, 0.15, 0.15 * v, 'sine'); }
      else if (k === 'leaf') noise(0.3, 0.22 * v, 4000, 'highpass');
      else { noise(0.15, 0.3 * v, 600); blip(160, 70, 0.12, 0.12 * v, 'triangle'); }
    },
    coin() { blip(988, 990, 0.05, 0.07); blip(1319, 1320, 0.12, 0.07, 'square', 0.05); },
    fix() { [523, 659, 784].forEach((f, i) => blip(f, f * 1.01, 0.1, 0.08, 'triangle', i * 0.07)); },
    bonus() { [523, 784, 1047, 1319].forEach((f, i) => blip(f, f * 1.01, 0.08, 0.07, 'square', i * 0.05)); },
    nitro() { noise(0.7, 0.35, 900, 'bandpass', 1); blip(200, 800, 0.5, 0.05, 'sawtooth'); },
    jump() { blip(300, 700, 0.25, 0.07); },
    land() { noise(0.2, 0.4, 500); blip(110, 45, 0.18, 0.2, 'sine'); },
    pop() { blip(300, 80, 0.12, 0.2, 'square'); noise(0.9, 0.3, 5000, 'highpass'); },
    rotor(v) { noise(0.07, 0.5 * v, 260); },
    alarm() { blip(880, 660, 0.15, 0.08); blip(880, 660, 0.15, 0.08, 'square', 0.2); },
    star() { blip(523, 524, 0.12, 0.09); blip(784, 785, 0.2, 0.09, 'square', 0.12); },
  };
})();

// ---------- экран ----------
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const buf = document.createElement('canvas'), g = buf.getContext('2d');
const shc = document.createElement('canvas'), sg = shc.getContext('2d');
let S = 3, BW = 200, BH = 200, W2 = 0, H2 = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  // скрытое окно площадки может быть 0×0: без минимума рисование падает и игра замирает
  W2 = Math.max(16, Math.round(innerWidth * DPR)); H2 = Math.max(16, Math.round(innerHeight * DPR));
  cv.width = W2; cv.height = H2;
  S = Math.max(2, Math.round(Math.min(W2, H2) / 230));
  BW = Math.ceil(W2 / S); BH = Math.ceil(H2 / S);
  buf.width = BW; buf.height = BH; shc.width = BW; shc.height = BH;
  g.imageSmoothingEnabled = false; ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize); resize();

function drawStack(gg, m, x, y, a, sc) {
  sc = sc || 1;
  for (let z = 0; z < m.sz; z++) {
    const l = m.layers[z]; if (!l) continue;
    gg.setTransform(sc, 0, 0, sc, x, y - z * sc); gg.rotate(a); gg.drawImage(l, -m.sx / 2, -m.sy / 2);
  }
  gg.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------- состояние ----------
let mode = 'menu', time = 0, last = 0, paused = false;
let player = null, cops = [], coins = [], parts = [], skids = [], pops = [], debris = [];
let run = null, cam = { x: 0, y: 0 }, keys = { l: false, r: false }, touch = { l: false, r: false };
const carById = id => CARS.find(c => c.id === id);
function stats(id) {
  const c = carById(id), u = save.up;
  return { spd: c.spd * (1 + 0.04 * u.eng), turn: c.turn * (1 + 0.05 * u.steer), grip: c.grip, hp: Math.round(c.hp * (1 + 0.12 * u.armor)), mass: c.mass };
}
function newCar(m, x, y, a, st) { return { m, x, y, a, vx: 0, vy: 0, spd: 0, ...st, maxHp: st.hp, rev: 0, stuck: 0, hitCd: 0, air: 0, airMax: 1, flat: 0, spikeCd: 0, rad: 6.5, dead: false }; }
let spikes = [], heli = null, civs = [], trains = [];

// opts.car — тест-драйв чужой машины за рекламу, opts.boost — старт с нитро и щитом за рекламу
function startRun(opts) {
  opts = opts || {};
  // случайная карта и случайный старт: свой квартал, район и направление каждый заезд
  RIDE = opts.ride != null ? RIDES[opts.ride] : null; setWinter(!!RIDE || season());
  SEED = RIDE ? RIDE.seed : (Math.random() * 1e9) | 0; blocks.clear();
  SX = RIDE ? 0 : Math.floor(Math.random() * 121) - 60; SY = RIDE ? 0 : Math.floor(Math.random() * 121) - 60;
  const carId = opts.car || save.car, st = stats(carId), ox = SX * P, oy = SY * P;
  const [sx0, sy0, sa] = [[ox + R / 2, oy + P + R + 60, -Math.PI / 2], [ox + R / 2, oy + R + 40, Math.PI / 2], [ox + R + 50, oy + R / 2, 0], [ox + R + 106, oy + R / 2, Math.PI]][RIDE ? 2 : Math.floor(Math.random() * 4)];
  player = newCar(opts.car ? carId : carKey(carId), sx0, sy0, sa, st);
  player.spd = st.spd * 0.6; player.vx = Math.cos(sa) * player.spd; player.vy = Math.sin(sa) * player.spd;
  cops = []; coins = []; parts = []; skids = []; pops = []; debris = []; spikes = []; heli = null; civs = []; trains = [];
  const car = carById(carId), cp = save.color[carId] || '';
  player.rad = car.rad || 6.5; player.lights = !!car.beacon; player.glow = !opts.car && cp === 'L:neon';
  run = { t: 0, car: carId, test: !!opts.car, coins: 0, wrecks: 0, smash: 0, stashes: 0, stars: 1, starStep: save.runs < 2 ? 30 : 22, spawnT: 2, revived: false, doubled: false, over: false, hintT: !save.tut && !opts.car && !(RIDE && save.tutR) ? 1 : 0, fx: { nitro: 0, magnet: 0, shield: 0 }, stash: null, stashT: 6, dist: 'center', spikeT: 5, blockT: 6, flat: 0, taskCoins: 0, taskT: 0,
    trainT: 2, drown: false, job: null, jobT: 25 + Math.random() * 10, jobs: 0, tal: 0, talon: null, talT: 50 + Math.random() * 30, combo: 0, bestCombo: 0, lastWreck: -9, near: 0, flash: 0, sc: 0, lost: 0, esc: 0, risk: 0, wf: 0, steerT: -9, night: save.runs >= 2 && Math.random() < 0.35 };
  if (opts.boost) { run.fx.nitro = 4 + sk('nitro'); run.fx.shield = 8 + 1.5 * sk('shield'); }
  // багажник: выбранное тратится по штуке (кроме тест-драйва)
  run.heliT = 0; run.spare = 0; run.kitFix = 0;
  if (!opts.car && !RIDE) {
    const used = [];
    for (const k of KIT) {
      if (!save.kitOn[k.id] || !(save.kit[k.id] > 0)) continue;
      save.kit[k.id]--; used.push(k.name);
      if (k.id === 'nitro') run.fx.nitro = Math.max(run.fx.nitro, 4 + sk('nitro'));
      if (k.id === 'shield') run.fx.shield = Math.max(run.fx.shield, 8 + 1.5 * sk('shield'));
      if (k.id === 'magnet') run.fx.magnet = 30;
      if (k.id === 'spare') run.spare = 1;
      if (k.id === 'fix') run.kitFix = 1;
      if (k.id === 'radar') run.heliT = 60;
      if (!save.kit[k.id]) save.kitOn[k.id] = false;
    }
    if (used.length) { writeSave(); popup(W2 / 2, H2 * 0.38, 'Из багажника: ' + used.join(', ').toLowerCase(), '#e8b83a', 2, true); }
  }
  if (RIDE) rideInit(opts.ride);
  else if (run.night && !run.hintT) popup(W2 / 2, H2 * 0.3, 'Вечерний заезд: монеты +20%', '#9fb4ff', 2.2, true);
  cam.x = player.x; cam.y = player.y;
  mode = 'play'; paused = false;
  show('hud'); Platform.gameplay(true); Snd.music(1);
  run.tut = -1; run.tc = 0; run.tipT = 0;
  if (run.hintT) { if (!RIDE) run.night = false; tutStart(); }
}
// обучение: первый заезд учебный. Шаги идут по действиям игрока, а не по времени:
// сделал, что просят, — полоска заполнилась, следующий шаг. Пока идёт обучение, время и розыск стоят, машина не ломается.
const touchy = () => matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && innerWidth < 900);
const TUT = [
  { id: 'left', need: 0.6, t: () => touchy() ? 'Зажми левую половину экрана, чтобы повернуть налево' : 'Зажми A или стрелку влево: поворот налево' },
  { id: 'right', need: 0.6, t: () => touchy() ? 'Теперь правую половину: поворот направо' : 'Теперь D или стрелку вправо: поворот направо' },
  { id: 'coins', need: 3, t: 'Собери 3 монеты на дороге' },
  { id: 'cop', need: 1, t: 'Патруль на хвосте! Резко сверни у стены, чтобы он разбился' },
  { id: 'stars', need: 3.5, t: 'Звёзды показывают розыск: чем дольше едешь, тем больше патруля' },
  { id: 'hp', need: 3.5, t: 'Полоса показывает прочность. Кончится, и заезд окончен' },
];
const tutActive = () => !!run && run.tut >= 0;
function tutStart() { run.tl = run.ride ? TUT.slice(0, 2) : save.tutR ? TUT.slice(2) : TUT; run.tut = 0; tutShow(); }
function tutShow() {
  const s = run.tl[run.tut]; run.tp = 0; run.tw = 0; run.tOk = 0; run.tc0 = run.tc;
  const h = $('hint'); h.classList.remove('ok', 'hide');
  h.innerHTML = `<small>Обучение ${run.tut + 1}/${run.tl.length}</small><span>${typeof s.t === 'function' ? s.t() : s.t}</span><div class="tb"><div id="tutBar"></div></div>`;
  $('tutL').classList.toggle('hide', s.id !== 'left'); $('tutR').classList.toggle('hide', s.id !== 'right');
  $('hStars').classList.toggle('glow', s.id === 'stars'); $('hHp').classList.toggle('glow', s.id === 'hp');
  $('tutSkip').classList.remove('hide');
}
function tutStep(dt, steer) {
  if (!tutActive()) return;
  player.hp = player.maxHp;
  if (run.tOk > 0) { run.tOk -= dt; if (run.tOk <= 0) { if (run.tut + 1 < run.tl.length) { run.tut++; tutShow(); } else tutEnd(true); } return; }
  const s = run.tl[run.tut]; run.tw += dt;
  if (s.id === 'left') { if (steer < 0) run.tp += dt; }
  else if (s.id === 'right') { if (steer > 0) run.tp += dt; }
  else if (s.id === 'coins') run.tp = run.tc - run.tc0;
  else if (s.id === 'cop') {
    if (!cops.length) spawnCop();
    if (cops.some(c => c.dead) || run.tw > 30) run.tp = 1;
  } else run.tp += dt;
  const bar = $('tutBar'); if (bar) bar.style.width = (clamp(run.tp / s.need, 0, 1) * 100).toFixed(0) + '%';
  if (run.tp >= s.need) { run.tOk = 0.7; $('hint').classList.add('ok'); $('tutL').classList.add('hide'); $('tutR').classList.add('hide'); Snd.bonus(); }
}
function tutEnd(done) {
  run.tut = -1; hint(null); run.spawnT = 2;
  if (run.ride) { save.tutR = 1; rideSay(); writeSave(); return; }
  save.tut = 1;
  if (done) { run.coins += 50; popup(W2 / 2, H2 * 0.3, 'Обучение пройдено! +50', '#8fc25a', 2.2, true); Snd.star(); }
  writeSave();
}
// подсказка к месту, один раз за всё время: показывается, когда игрок впервые встретил механику
function tip(id, text) {
  if (!run || tutActive() || run.tipT > 0) return;
  save.tips = save.tips || {}; if (save.tips[id]) return;
  save.tips[id] = 1; hint(text); run.tipT = 5;
}
// метки обучения в мире: кольцо и стрелка над целью (монета или патрульный), у края экрана значок
function tutMarks(cx, cy) {
  const id = run.tl[run.tut].id; let t = null, bd = 1e9;
  if (id === 'coins') { for (const c of coins) { if (c.bonus || c.got) continue; const d = Math.hypot(c.x - player.x, c.y - player.y); if (d < bd) { bd = d; t = c; } } }
  else if (id === 'cop') { for (const c of cops) { if (c.dead) continue; const d = Math.hypot(c.x - player.x, c.y - player.y); if (d < bd) { bd = d; t = c; } } }
  if (!t) return;
  const col = id === 'cop' ? '#d84a3c' : '#e8b83a', x = Math.round(t.x - cx), y = Math.round(t.y - cy);
  if (x < 0 || x > BW || y < 0 || y > BH) { if (id === 'coins') edgeMark(t.x, t.y, cx, cy, 'coin', col); return; }
  const r = (id === 'cop' ? 14 : 8) + Math.round(Math.abs(Math.sin(time * 5)) * 3), n = id === 'cop' ? 20 : 12;
  g.fillStyle = col;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + time * 2; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 2 + Math.sin(a) * r * 0.8), 2, 2); }
  const ay = y - r - 9 - Math.round(Math.abs(Math.sin(time * 6)) * 4);
  g.fillStyle = '#1d1f24'; for (let i = 0; i < 5; i++) g.fillRect(x - 5 + i, ay + i - 1, 11 - i * 2, 2);
  g.fillStyle = col; for (let i = 0; i < 4; i++) g.fillRect(x - 3 + i, ay + i, 7 - i * 2, 1);
}

// ---------- физика ----------
function stepCar(c, steer, dt, isPlayer) {
  c.hitCd = Math.max(0, c.hitCd - dt); c.spikeCd = Math.max(0, c.spikeCd - dt); c.flat = Math.max(0, c.flat - dt);
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  let sp = Math.hypot(c.vx, c.vy);
  if (c.air > 0) {
    // в полёте: руль чуть-чуть, скорость не меняется, ни с чем не сталкиваемся
    c.a += steer * c.turn * 0.3 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.air -= dt;
    if (c.air <= 0) { c.air = 0; sparks(c.x, c.y, 6); if (isPlayer) { Snd.land(); shake(2.5); } }
    return;
  }
  if (c.rev > 0) {
    c.rev -= dt; c.a += steer * c.turn * 0.6 * dt;
    c.vx = lerp(c.vx, -fx * 40, 1 - Math.exp(-6 * dt)); c.vy = lerp(c.vy, -fy * 40, 1 - Math.exp(-6 * dt));
  } else {
    c.a += steer * c.turn * dt * clamp(sp / 60, 0.35, 1);
    c.spd = Math.min(c.max || c.topSpd, (c.spd || 0) + 70 * dt);
    const k = 1 - Math.exp(-c.grip * (iceAt(c.x, c.y) ? ICE_GRIP : 1) * dt);
    c.vx = lerp(c.vx, fx * c.spd, k); c.vy = lerp(c.vy, fy * c.spd, k);
  }
  c.x += c.vx * dt; c.y += c.vy * dt;
  sp = Math.hypot(c.vx, c.vy);
  // занос: следы шин
  const lat = Math.abs(-fy * c.vx + fx * c.vy);
  if (isPlayer) Snd.screech(lat > 32 && sp > 40 ? clamp((lat - 32) / 50, 0, 1) : 0);
  if (lat > 32 && sp > 40) {
    const s = Math.sin(c.a), co = Math.cos(c.a);
    const tc = isPlayer ? trailCol() : null;
    for (const side of [-3, 3]) skids.push({ x: c.x - co * 6 - s * side, y: c.y - s * 6 + co * side, t: 6, c: tc });
    if (tc && save.trail === 'fire' && Math.random() < 0.35) parts.push({ x: c.x - co * 7, y: c.y - s * 7, z: 1, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, vz: 18, life: 0.35, max: 0.35, col: Math.random() < 0.5 ? '#f2a03a' : '#f6dc84', size: 1, grow: 0 });
    if (skids.length > 900) skids.splice(0, skids.length - 900);
    if (Math.random() < 0.3) parts.push({ x: c.x - co * 7, y: c.y - s * 7, z: 1, vx: 0, vy: 0, vz: 6, life: 0.6, max: 0.6, col: '#bdb8ad', size: 2, grow: 2 });
  }
  // трамплин: горб вдоль дороги, заехал быстро и прямо — летишь
  // провал на сломанном мосту: кто не в полёте, тот в реке
  if (inGap(c.x, c.y)) { fallWater(c); return; }
  // патруль и гражданские с трамплинов не прыгают: на сломанном мосту они уходят в реку
  if (sp > 55 && !c.cop && !c.civ) {
    const b = getBlock(Math.floor(c.x / P), Math.floor(c.y / P));
    for (const q of b.ramps) if (c.x > q.x && c.x < q.x + q.w && c.y > q.y && c.y < q.y + q.h && (q.ax ? Math.abs(c.vx) : Math.abs(c.vy)) / sp > 0.7 && (!q.dir || Math.sign(q.ax ? c.vx : c.vy) === q.dir)) {
      c.air = c.airMax = clamp(sp / 140, 0.55, 1.0);
      if (isPlayer) { Snd.jump(); popupW(c.x, c.y - 16, 'Полёт!', '#f6dc84'); track('jump'); }
      return;
    }
  }
  // статика
  for (let it = 0; it < 2; it++) {
    const h = hitStatic(c.x, c.y, 6);
    if (!h) break;
    c.x += h.nx * h.pen; c.y += h.ny * h.pen;
    const vn = c.vx * h.nx + c.vy * h.ny;
    if (vn < 0) {
      c.vx -= 1.35 * vn * h.nx; c.vy -= 1.35 * vn * h.ny;
      const imp = -vn; c.spd *= 0.55;
      if (imp > 30) {
        sparks(c.x - h.nx * 6, c.y - h.ny * 6, Math.min(8, imp / 12));
        if (isPlayer) { if (imp > 45) { damage(c, (imp - 40) * 0.15); Snd.crash(imp / 150); shake(imp / 40); } }
        else if (imp > 45) { if (c.cop) lure(c, 70); damage(c, (imp - 35) * 1.0); }
      }
    }
  }
  hitProps(c, isPlayer);
  hitSpikes(c, isPlayer);
}
// цвет следов игрока
function trailCol(t = save.trail) {
  return t === 'neon' ? '#4fe3f0' : t === 'fire' ? (Math.random() < 0.5 ? '#e0502f' : '#f2a03a') : t === 'rainbow' ? `hsl(${(time * 420) % 360 | 0},85%,60%)` : null;
}
// мелочь сносится: урон и торможение, объект падает набок и отлетает
function hitProps(c, isPlayer) {
  const bx = Math.floor(c.x / P), by = Math.floor(c.y / P);
  for (let j = by - 1; j <= by + 1; j++) for (let i = bx - 1; i <= bx + 1; i++) {
    for (const o of getBlock(i, j).props) {
      if (o.down) continue;
      const h = o.hb, cx = clamp(c.x, h[0], h[0] + h[2]), cy = clamp(c.y, h[1], h[1] + h[3]);
      if ((c.x - cx) * (c.x - cx) + (c.y - cy) * (c.y - cy) < 36) knock(o, c, isPlayer);
    }
  }
}
function knock(o, c, isPlayer) {
  o.down = true;
  const d = PROP[o.prop], x = o.x + o.s.sx / 2, y = o.y + o.s.sy / 2;
  if (!d.burst) debris.push({ m: fallen(o.s), x, y, a: Math.atan2(c.vy, c.vx) + (Math.random() - 0.5) * 0.9, vx: c.vx * 0.55, vy: c.vy * 0.55, va: (Math.random() - 0.5) * 7 });
  const cols = (winter && o.prop === 'bush' ? ['snow', 'twig'] : winter && o.prop === 'melons' ? ['mand', 'mand2'] : d.bits).map(n => PAL[n]);
  for (let i = 0; i < (d.burst ? 20 : 9); i++) parts.push({ x, y, z: 3 + Math.random() * 4, vx: c.vx * 0.3 + (Math.random() - 0.5) * 70, vy: c.vy * 0.3 + (Math.random() - 0.5) * 70, vz: 15 + Math.random() * 30, life: 0.7, max: 0.7, col: cols[i % cols.length], size: d.burst ? 2 : 1, grow: 0 });
  const pc = isPlayer && carById(run.car), sl = pc && pc.noSlow ? 0.99 : d.slow;
  c.vx *= sl; c.vy *= sl; c.spd *= sl;
  if (isPlayer) {
    // мелочь игрока не ранит, только тормозит; ранят дома, патруль и немного гражданские
    Snd.knock(d.snd); shake(d.dmg >= 4 ? 2 : 1); run.smash++; track('smash');
    if (run.ride && d.dmg > 0) rideHit(1 + d.dmg * 0.6);
  } else damage(c, d.dmg + 1);
}
let shakeT = 0;
function shake(v) { if (v >= 2 && save.sound) Platform.vibrate(v * 12 | 0); shakeT = Math.max(shakeT, Math.min(6, v)); }
function damage(c, d) {
  if (c.dead || c.civ) return;
  if (c === player && run.fx.shield > 0 && d < 1e5) return;
  // патруль за кадром почти не ломаются: пусть доезжают и бьются там, где игрок это видит
  if (c.cop && (Math.abs(c.x - cam.x) > BW / 2 + 16 || Math.abs(c.y - cam.y) > BH / 2 + 16)) d *= 0.15;
  if (c === player && run.ride && d < 1e5) d *= RIDE_DMG;
  c.hp -= d;
  if (c === player && run.ride) { rideHit(d); if (run.over) return; }
  // ремкомплект из багажника: срабатывает один раз, когда прочности меньше четверти (в реке не спасает)
  if (c === player && run.kitFix && c.hp < c.maxHp * 0.25 && d < 1e5) { run.kitFix = 0; c.hp = Math.max(c.hp, 0) + c.maxHp * 0.4; Snd.fix(); popup(W2 / 2, H2 * 0.38, 'Ремкомплект +40%', '#8fc25a', 1.4, true); }
  if (c === player && d >= 2) run.flash = Math.min(0.5, 0.15 + d * 0.02);
  if (c.hp <= 0) {
    c.hp = 0;
    if (c === player) { gameOver(); return; }
    const pay = { uaz: 8, zak: 15, dpsF: 6 }[c.m] || 5;
    c.dead = true; c.still = 0; c.deadT = 9; c.m = c.m === 'uaz' ? 'wreckU' : c.m === 'zak' ? 'wreckZ' : 'wreck';
    // в зачёт и в монеты идут только те, кого сломал игрок: таранил, подставил или разбился, когда висел у игрока на хвосте
    if (!byPlayer(c)) { for (let i = 0; i < 6; i++) parts.push({ x: c.x, y: c.y, z: 4, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, vz: 14, life: 0.8, max: 0.8, col: '#6b6762', size: 2, grow: 3 }); return; }
    c.mine = true;
    run.wrecks++; save.wrecks++; run.coins += pay;
    popupW(c.x, c.y - 12, '+' + pay, '#e8b83a');
    // комбо: сломал следующего меньше чем за 3 с — бонус растёт
    run.combo = run.t - run.lastWreck < 3 ? run.combo + 1 : 1; run.lastWreck = run.t;
    if (run.combo >= 2) { const b = 2 * Math.min(run.combo - 1, 5); run.coins += b; run.bestCombo = Math.max(run.bestCombo, run.combo); popup(W2 / 2, H2 * 0.22, `Комбо ×${run.combo} +${b}`, '#f2a03a', 1.6, true); Snd.star(); }
    boom(c.x, c.y);
    Snd.boom(); shake(3);
    // стоп-кадр и вспышка: игрок видит, что это он сделал
    if (onScr(c.x, c.y, 0)) { stopT = Math.max(stopT, 0.07); run.wf = Math.max(run.wf || 0, 0.1); }
    if (save.wrecks >= 10) ach('wreck10');
  }
}
// патрульный сломан игроком: тронул за последние 2,5 с или был вплотную
// «вплотную» и «подставил» считаются, только если игрок крутил руль последние 1,5 с: кто едет прямо, тот никого не подставляет
const dodging = () => run.t - run.steerT < 1.5;
const byPlayer = c => run.t - (c.touch ?? -9) < 2.5 || (dodging() && Math.hypot(c.x - player.x, c.y - player.y) < 48);
function lure(c, r) { if (dodging() && Math.hypot(c.x - player.x, c.y - player.y) < r) c.touch = run.t; }
let stopT = 0;
// взрыв по шагам: вспышка, огонь, чёрный дым
function boom(x, y) {
  for (let i = 0; i < 6; i++) parts.push({ x, y, z: 5, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, vz: 10, life: 0.1, max: 0.1, col: '#fffbe8', size: 4, grow: 6 });
  for (let i = 0; i < 16; i++) parts.push({ x, y, z: 4, vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 70, vz: 20 + Math.random() * 30, life: 0.55, max: 0.55, col: Math.random() < 0.5 ? '#f2c14e' : '#e06a3a', size: 2, grow: 0 });
  for (let i = 0; i < 7; i++) parts.push({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, z: 6, vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 16, vz: 12, life: 1.3, max: 1.3, col: Math.random() < 0.5 ? '#2a2826' : '#3d3a37', size: 3, grow: 5 });
}
function sparks(x, y, n) { for (let i = 0; i < n; i++) parts.push({ x, y, z: 3, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80, vz: Math.random() * 30, life: 0.3, max: 0.3, col: '#f6dc84', size: 1, grow: 0 }); }

function carsCollide(a, b) {
  if (a.air > 0 || b.air > 0) return;
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), rr = a.rad + b.rad;
  if (d >= rr || d < 0.01) return;
  const nx = dx / d, ny = dy / d, pen = rr - d;
  const ma = a.mass || 1, mb = b.mass || 1, tm = ma + mb;
  a.x -= nx * pen * mb / tm; a.y -= ny * pen * mb / tm; b.x += nx * pen * ma / tm; b.y += ny * pen * ma / tm;
  const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rv >= 0) return;
  const j = -1.4 * rv / tm;
  a.vx -= j * mb * nx; a.vy -= j * mb * ny; b.vx += j * ma * nx; b.vy += j * ma * ny;
  const imp = -rv;
  a.spd *= 0.8; b.spd *= 0.8;
  if (imp < 18) return;
  sparks((a.x + b.x) / 2, (a.y + b.y) / 2, Math.min(8, imp / 15));
  const pa = a === player, pb = b === player;
  // гражданские: игроку чуть-чуть, патруль заметно, сами не ломаются, только встают на секунду
  if (a.civ || b.civ) {
    const civ = a.civ ? a : b, o = a.civ ? b : a;
    civ.stun = 1.2;
    if (o === player) { civ.touch = run.t; if (player.hitCd <= 0) { damage(player, clamp(imp * 0.04, 1, 3) * (1 + 0.6 * heat())); player.hitCd = 0.35; Snd.crash(imp / 160); Snd.honk(); shake(imp / 50); } }
    else if (o.cop && imp > 30) { lure(o, 70); damage(o, imp * 0.5); }
    return;
  }
  if (pa || pb) {
    const cop = pa ? b : a, fx = run.fx, power = fx.nitro > 0 || fx.shield > 0 ? 2.2 : 1, pc = carById(run.car);
    // в зачёт, только если игрок сам ехал на патрульного (таран или лоб в лоб), а не его догнали сзади
    if ((pa ? player.vx * nx + player.vy * ny : -(player.vx * nx + player.vy * ny)) > 25) cop.touch = run.t;
    if (player.hitCd <= 0) { damage(player, Math.max(3, imp * 0.12) * (cop.m === 'uaz' ? 1.6 : cop.m === 'zak' ? 2.2 : 1) / (player.mass > 1.5 ? clamp(player.mass * 0.7, 1.5, 2.5) : 1) / (fx.nitro > 0 ? 2 : 1) * (1 + 0.6 * heat())); player.hitCd = 0.35; Snd.crash(imp / 120); shake(imp / 35); if (imp > 70) stopT = Math.max(stopT, 0.05); }
    damage(cop, imp * 0.25 * player.mass * power * (pc.ramMul || 1));
    return;
  }
  // столкнул одного патрульного в другого: зачёт за обоих
  if (a.cop && b.cop) { const t = Math.max(a.touch ?? -9, b.touch ?? -9); a.touch = b.touch = t; lure(a, 70); lure(b, 70); }
  if (!a.dead && !b.dead && imp > 35) {
    damage(a, imp * 0.7); damage(b, imp * 0.7); Snd.crash(imp / 120);
  } else if (imp > 35) { damage(a, imp * 0.4); damage(b, imp * 0.4); }
}

// прямая видимость: на отрезке нет домов и заборов
function clearLine(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10);
  for (let i = 1; i < n; i++) { const t = i / n; if (hitStatic(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 4)) return false; }
  return true;
}
// следующая точка по сетке дорог: центр перекрёстка, после которого до игрока ближе всего
function roadWaypoint(c) {
  const gi = Math.floor(c.x / P), gj = Math.floor(c.y / P), lx = c.x - gi * P, ly = c.y - gj * P;
  const C = (i, j) => [i * P + R / 2, j * P + R / 2];
  // через сломанный мост по дороге не поедут; прямо на игрока через провал — могут
  const cost = ([x, y]) => Math.hypot(x - c.x, y - c.y) + Math.hypot(player.x - x, player.y - y) + (Math.abs(x - c.x) < 1 && brokenBetween(x, c.y, y) ? 3000 : 0);
  let cand;
  if (lx < R && ly < R) cand = [C(gi + 1, gj), C(gi - 1, gj), C(gi, gj + 1), C(gi, gj - 1)];
  else if (lx < R) cand = [C(gi, gj), C(gi, gj + 1)];
  else if (ly < R) cand = [C(gi, gj), C(gi + 1, gj)];
  else return [player.x, player.y];
  let best = cand[0], bc = 1e9;
  for (const p of cand) { const v = cost(p); if (v < bc) { bc = v; best = p; } }
  return best;
}
function copAI(c, dt) {
  if (c.dead) { c.vx *= Math.exp(-3 * dt); c.vy *= Math.exp(-3 * dt); c.x += c.vx * dt; c.y += c.vy * dt; c.deadT -= dt; if (Math.random() < dt * 8) parts.push({ x: c.x, y: c.y, z: 6, vx: 4, vy: -2, vz: 12, life: 1.6, max: 1.6, col: '#6b6762', size: 2, grow: 4 }); return 0; }
  // застава стоит, пока игрок не подъедет вплотную или не пройдёт время
  if (c.still > 0) { c.still -= dt; if (Math.hypot(player.x - c.x, player.y - c.y) < 60) c.still = 0; c.vx = c.vy = 0; c.spd = 0; return 0; }
  // куда ехать: видно игрока — прямо на него с упреждением, нет — по дорогам через перекрёстки
  const dist = Math.hypot(player.x - c.x, player.y - c.y);
  c.losT = (c.losT || 0) - dt;
  if (c.losT <= 0) { c.losT = 0.2 + Math.random() * 0.1; c.los = dist < 70 || (dist < 320 && clearLine(c.x, c.y, player.x, player.y)); }
  let tx, ty;
  if (c.los) { const lead = clamp(dist / 150, 0.1, 0.8); tx = player.x + player.vx * lead; ty = player.y + player.vy * lead; }
  else [tx, ty] = roadWaypoint(c);
  const want = Math.atan2(ty - c.y, tx - c.x), turnErr = angDiff(c.a, want);
  let steer = clamp(turnErr * 2.4, -1, 1);
  // в резком повороте на скорости патруль не тормозит, а срывается в занос: зад уходит, может влететь в стену
  const spd0 = Math.hypot(c.vx, c.vy);
  c.grip = c.baseGrip * (Math.abs(turnErr) > 0.7 && spd0 > 60 ? 0.42 : 1);
  // объезд препятствий: щупы впереди
  const probe = (ang, dist) => hitStatic(c.x + Math.cos(ang) * dist, c.y + Math.sin(ang) * dist, 5);
  if (probe(c.a, 24)) { const l = probe(c.a - 0.7, 20), r = probe(c.a + 0.7, 20); steer = !l && r ? -1 : l && !r ? 1 : (steer >= 0 ? 1 : -1); }
  const sp = Math.hypot(c.vx, c.vy);
  if (sp < 14 && c.rev <= 0 && c.air <= 0) { c.stuck += dt; if (c.stuck > 1.0) { c.rev = 0.8; c.stuck = 0; } } else c.stuck = 0;
  return steer;
}
// после пятой звезды погоня злее с каждой минутой: быстрее, больше машин, сильнее бьют, чтобы заезд не тянулся вечно
const heat = () => run ? Math.max(0, (run.sc - 4 * run.starStep - 30) / 60) : 0;
const LOST_T = 5;
// оторвался: никто из патруля не видит игрока LOST_T секунд — минус звезда и награда
function escaped() {
  const was = run.stars, pay = 10 * was;
  run.stars--; run.sc = (run.stars - 1) * run.starStep; run.lost = 0; run.esc++;
  run.coins += pay; Snd.bonus(); Snd.star();
  popup(W2 / 2, H2 * 0.3, `Оторвался! −★ +${pay}`, '#8fc25a', 1.8, true);
  if (run.stars < 5) heli = null;
  cops = cops.filter(c => c.dead || onScr(c.x, c.y, 30));
  Snd.music(run.stars >= 5 ? 3 : run.stars >= 3 ? 2 : 1);
}
function spawnCop() {
  const st = run.stars;
  for (let k = 0; k < 12; k++) {
    // половина сзади, половина спереди и сбоку: едут навстречу и перехватывают
    const back = Math.atan2(-player.vy, -player.vx), ang = Math.random() < 0.5 ? back + (Math.random() - 0.5) * 2.4 : back + Math.PI + (Math.random() - 0.5) * 2.8;
    const dist = 240 + Math.random() * 120;
    let [x, y] = snapRoad(player.x + Math.cos(ang) * dist, player.y + Math.sin(ang) * dist);
    if (Math.abs(x - cam.x) < BW / 2 + 20 && Math.abs(y - cam.y) < BH / 2 + 40) continue;
    if (hitStatic(x, y, 8) || inGap(x, y)) continue;
    // состав погони растёт со звёздами: перехватчики, буханки, фургоны
    const q = Math.random();
    const kind = st >= 4 && q < 0.15 ? 'zak' : st >= 3 && q < 0.35 ? 'uaz' : st >= 2 && q < 0.62 ? 'dpsF' : 'dps';
    const base = 88 * (1 + 0.055 * (st - 1)) * (1 + 0.15 * heat()) * (run.ride ? 0.92 : 1);
    const s = {
      dps: { spd: base, turn: 2.6 + st * 0.06, grip: 3.3, hp: 60, mass: 1 },
      dpsF: { spd: base * 1.17, turn: 3.0, grip: 3.6, hp: 40, mass: 0.9 },
      uaz: { spd: base * 0.92, turn: 2.2, grip: 3.0, hp: 110, mass: 1.7 },
      zak: { spd: base * 0.82, turn: 1.9, grip: 2.6, hp: 220, mass: 3.2 },
    }[kind];
    const c = newCar(kind, x, y, Math.atan2(player.y - y, player.x - x), s);
    c.hp = c.maxHp = s.hp * (1 + 0.6 * heat());
    c.baseGrip = s.grip; c.topSpd = s.spd; c.spd = s.spd * 0.7; c.vx = Math.cos(c.a) * c.spd; c.vy = Math.sin(c.a) * c.spd; c.cop = true;
    if (kind === 'zak') c.rad = 9;
    cops.push(c); return;
  }
}
// точка на дороге впереди игрока: где дорога, куда она идёт
function roadAhead(dist) {
  const sp = Math.hypot(player.vx, player.vy) || 1;
  const [x, y] = snapRoad(player.x + player.vx / sp * dist, player.y + player.vy / sp * dist);
  const vert = Math.abs(x - (Math.round((x - R / 2) / P) * P + R / 2)) < 0.5;
  // у перекрёстка не ставим: там непонятно, с какой стороны заедут
  const l = vert ? (((y % P) + P) % P) : (((x % P) + P) % P);
  if (l < R + 14 || l > P - 14 || inGap(x, y) || (vert && rowKind(Math.floor(y / P)))) return null;
  return { x, y, vert, dir: vert ? Math.sign(player.y - y) : Math.sign(player.x - x) };
}
// ёж: шипы поперёк дороги
function dropSpikes(p, off) {
  const o = off || 0, w = R - 8, h = 5;
  const s = p.vert ? { x: p.x - w / 2, y: p.y + p.dir * o - h / 2, w, h, vert: true } : { x: p.x + p.dir * o - h / 2, y: p.y - w / 2, w: h, h: w, vert: false };
  s.t = 35; spikes.push(s);
  for (let i = 0; i < 6; i++) parts.push({ x: s.x + Math.random() * s.w, y: s.y + Math.random() * s.h, z: 2, vx: 0, vy: 0, vz: 12, life: 0.5, max: 0.5, col: '#bdb8ad', size: 2, grow: 2 });
}
// застава: две машины патруль поперёк дороги и шипы перед ними
function roadblock() {
  const p = roadAhead(300); if (!p) return false;
  const st = { spd: 88 * (1 + 0.055 * (run.stars - 1)), turn: 2.7, grip: 3.3, hp: 70, mass: 2.2 };
  for (const k of [-1, 1]) {
    const x = p.vert ? p.x + k * 10 : p.x, y = p.vert ? p.y : p.y + k * 10;
    const c = newCar('dps', x, y, p.vert ? (k < 0 ? 0 : Math.PI) : (k < 0 ? Math.PI / 2 : -Math.PI / 2), st);
    c.topSpd = st.spd; c.baseGrip = st.grip; c.cop = true; c.still = 18; cops.push(c);
  }
  dropSpikes(p, 45);
  popup(W2 / 2, H2 * 0.3, 'Застава впереди', '#d84a3c', 1.6, true); Snd.alarm();
  return true;
}
function hitSpikes(c, isPlayer) {
  if (c.air > 0 || c.spikeCd > 0 || c.dead) return;
  for (const s of spikes) {
    if (c.x < s.x - 4 || c.x > s.x + s.w + 4 || c.y < s.y - 4 || c.y > s.y + s.h + 4) continue;
    c.spikeCd = 1.5; sparks(c.x, c.y, 6);
    if (isPlayer) {
      if (run.fx.shield > 0) { popup(W2 / 2, H2 * 0.3, 'Щит спас', '#e8b83a', 1.2, true); return; }
      if (carById(run.car).spikeProof) { popup(W2 / 2, H2 * 0.3, 'Гусеницам всё равно', '#e8b83a', 1.2, true); return; }
      if (run.spare) { run.spare = 0; popup(W2 / 2, H2 * 0.3, 'Запаска выручила', '#e8b83a', 1.2, true); Snd.fix(); return; }
      run.flat = 4 * (1 - 0.15 * sk('tires')); damage(player, 4); Snd.pop(); shake(2);
      popup(W2 / 2, H2 * 0.3, 'Прокол!', '#d84a3c', 1.4, true);
    } else if (c.civ) c.flat = 5;
    else { c.flat = 5; lure(c, 90); damage(c, 30); track('spike'); popupW(c.x, c.y - 12, 'Прокол', '#f6dc84'); }
    return;
  }
}
// ---------- река: упал в провал ----------
function splash(x, y) {
  for (let i = 0; i < 26; i++) parts.push({ x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 6, z: 2, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 30, vz: 30 + Math.random() * 50, life: 0.8, max: 0.8, col: Math.random() < 0.5 ? '#e9f1f5' : '#8fc0d8', size: 2, grow: 0 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; parts.push({ x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 5, z: 0, vx: Math.cos(a) * 20, vy: Math.sin(a) * 12, vz: 0, life: 1, max: 1, col: '#5584a3', size: 2, grow: 2 }); }
}
function fallWater(c) {
  splash(c.x, c.y);
  if (c === player) { Snd.splash(); run.drown = { x: c.x, y: c.y, vy: c.vy }; player.sunk = true; player.hp = 0; gameOver(); return; }
  if (onScr(c.x, c.y, 10)) Snd.splash();
  if (c.cop) { if (!c.dead) { lure(c, 100); damage(c, 1e6); if (onScr(c.x, c.y, 10)) popupW(c.x, c.y - 22, 'Искупался', '#8fc0d8'); } c.sunk = true; c.deadT = Math.min(c.deadT || 1, 0.5); }
  else c.sunk = true;
}
// ---------- поезд: идёт по путям, патруль в него не вписываются ----------
const TRAIN_V = 150, LOCO_L = 46, WAG_L = 40;
function trainSegs(t) {
  const out = []; let x = t.x;
  for (let i = 0; i <= t.n; i++) { const L = i ? WAG_L : LOCO_L; out.push({ m: i ? 'wag' + ((i + t.v) % 3) : 'loco', x: x - t.dir * L / 2, L }); x -= t.dir * (L + 2); }
  return out;
}
const trainLen = t => LOCO_L + t.n * (WAG_L + 2);
// шлагбаум на переезде опущен, если поезд рядом
function gateDown(bx, by) {
  const cx = bx * P + R / 2;
  for (const t of trains) { if (t.row !== by) continue; const ahead = (cx - t.x) * t.dir; if (ahead < 300 && ahead > -trainLen(t) - 20) return true; }
  return false;
}
function updateTrains(dt) {
  // новый поезд, если игрок рядом с путями
  run.trainT -= dt;
  const pby = Math.floor(player.y / P);
  for (let by = pby - 1; by <= pby + 1; by++) {
    if (rowKind(by) !== 'rail' || run.trainT > 0 || trains.some(t => t.row === by)) continue;
    const dir = Math.random() < 0.5 ? 1 : -1, ty = by * P + RAIL_T[dir > 0 ? 1 : 0];
    if (Math.abs(player.y - ty) > 330) continue;
    const t = { row: by, y: ty, dir, n: 5 + Math.floor(Math.random() * 4), v: Math.floor(Math.random() * 3), x: player.x - dir * (BW / 2 + 260), clk: 0 };
    trains.push(t); run.trainT = 14 + Math.random() * 10;
    if (Math.abs(player.y - ty) < 260) { Snd.horn(); popup(W2 / 2, H2 * 0.3, 'Поезд!', '#e8b83a', 1.4, true); }
  }
  for (const t of trains) {
    t.x += t.dir * TRAIN_V * dt;
    const near = Math.abs(player.y - t.y) < 200; t.clk -= dt;
    if (near && t.clk <= 0 && Math.abs(player.x - (t.x - t.dir * trainLen(t) / 2)) < 320) { t.clk = 0.18; Snd.clatter(clamp(1 - Math.abs(player.y - t.y) / 200, 0.1, 1)); }
    const x0 = Math.min(t.x, t.x - t.dir * trainLen(t)), x1 = Math.max(t.x, t.x - t.dir * trainLen(t));
    for (const c of [player, ...cops, ...civs]) {
      if (c.air > 0 || c.sunk || (c === player && player.dead)) continue;
      if (Math.abs(c.y - t.y) > 7 + c.rad * 0.8 || c.x < x0 - c.rad || c.x > x1 + c.rad) continue;
      const side = Math.sign(c.y - t.y) || 1;
      c.y = t.y + side * (8 + c.rad); c.vx = t.dir * TRAIN_V * 1.1; c.vy = side * 110; c.spd = 0;
      sparks(c.x, c.y, 10);
      if (c === player) {
        if (player.hitCd <= 0) { player.hitCd = 1; damage(player, player.maxHp * (run.ride ? 0.3 : 0.5)); Snd.crash(1); shake(6); stopT = Math.max(stopT, 0.1); run.wf = 0.12; popup(W2 / 2, H2 * 0.3, 'Поезд!', '#d84a3c', 1.4, true); }
      } else if (c.cop && !c.dead) {
        lure(c, 120); damage(c, 1e6);
        if (c.mine) { run.coins += 5; if (onScr(c.x, c.y, 10)) popupW(c.x, c.y - 22, 'Под поезд +5', '#f2a03a'); }
        if (onScr(c.x, c.y, 10)) { Snd.crash(1); shake(3); }
      } else if (c.civ) c.stun = 2;
    }
  }
  trains = trains.filter(t => { const tail = t.x - t.dir * trainLen(t); return (tail - player.x) * t.dir < 900 && Math.abs(t.y - player.y) < 900; });
}
// ---------- гражданские машины: едут по своей полосе, на перекрёстках поворачивают ----------
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const CIV_IDS = ['kop', 'six', 'nine', 'volga', 'buh', 'kab', 'niva', 'kop', 'six'];
const CIV_PAINT = ['', '', 'pW', 'pY', 'pR', 'pG', 'pB', 'pO', 'pK'];
const CIV_MAX = 7;
function nextCenter(p, s) {
  let n = (s > 0 ? Math.floor((p - R / 2) / P) + 1 : Math.ceil((p - R / 2) / P) - 1) * P + R / 2;
  if ((n - p) * s < 30) n += s * P;
  return n;
}
function spawnCiv() {
  for (let k = 0; k < 8; k++) {
    const a = Math.random() * TAU, d = 230 + Math.random() * 230;
    const s = roadSpot(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d); if (!s) continue;
    const dir = s.vert ? (Math.random() < 0.5 ? 1 : 3) : (Math.random() < 0.5 ? 0 : 2), [dx, dy] = DIRS[dir];
    const line = s.vert ? s.x : s.y, x = s.vert ? s.x - dy * 11 : s.x, y = s.vert ? s.y : s.y + dx * 11;
    if (onScr(x, y, 20) || inGap(x, y) || hitStatic(x, y, 8) || (s.vert && brokenBetween(x, y, y + dy * P))) continue;
    if ([player, ...cops, ...civs].some(o => Math.hypot(o.x - x, o.y - y) < 30)) continue;
    const id = CIV_IDS[Math.floor(Math.random() * CIV_IDS.length)], p = CIV_PAINT[Math.floor(Math.random() * CIV_PAINT.length)];
    const spd = 52 + Math.random() * 22;
    const c = newCar(p ? id + '|' + p : id, x, y, Math.atan2(dy, dx), { spd, turn: 3, grip: 3.6, hp: 999, mass: id === 'buh' ? 1.5 : 1 });
    c.civ = true; c.dir = dir; c.line = line; c.topSpd = spd; c.spd = spd; c.vx = dx * spd; c.vy = dy * spd; c.stun = 0; c.lost = 0;
    c.next = nextCenter(s.vert ? y : x, s.vert ? dy : dx);
    civs.push(c); return;
  }
}
function civAI(c, dt) {
  if (c.stun > 0) { c.stun -= dt; c.max = c.topSpd * 0.15; return 0; }
  c.max = c.topSpd * (c.flat > 0 ? 0.6 : 1);
  let [dx, dy] = DIRS[c.dir];
  const along = dx ? c.x : c.y, s = dx || dy;
  if ((along - c.next) * s >= -3) {
    // перекрёсток: прямо чаще, иногда направо или налево; на сломанный мост не сворачивает
    const opts = [[c.dir, 0.6], [(c.dir + 1) % 4, 0.2], [(c.dir + 3) % 4, 0.2]].filter(([d]) => { const [ex, ey] = DIRS[d]; return ex || !brokenBetween(c.next * (dx ? 1 : 0) + (dx ? 0 : c.x), (dx ? c.y : c.next), (dx ? c.y : c.next) + ey * P); });
    const nd = opts.length ? pick(opts, Math.random) : (c.dir + 2) % 4;
    if (nd !== c.dir) { c.line = c.next; c.dir = nd; [dx, dy] = DIRS[nd]; }
    c.next = nextCenter(dx ? c.x : c.y, dx || dy);
  }
  const off = 11, tx = dy === 0 ? c.x + dx * 26 : c.line - dy * off, ty = dy === 0 ? c.line + dx * off : c.y + dy * 26;
  // заехал далеко от полосы (сбили, занесло) — значит потерялся
  if (Math.abs((dy === 0 ? c.y : c.x) - (dy === 0 ? c.line + dx * off : c.line - dy * off)) > 34) c.lost += dt; else c.lost = 0;
  const sp = Math.hypot(c.vx, c.vy);
  if (sp < 10 && c.rev <= 0) { c.stuck += dt; if (c.stuck > 1.2) { c.rev = 0.7; c.stuck = 0; } } else c.stuck = 0;
  return clamp(angDiff(c.a, Math.atan2(ty - c.y, tx - c.x)) * 2.5, -1, 1);
}
// монеты кучками на дорогах, иногда бонус
const BONUS = { fix: 'Ремонт', nitro: 'Нитро', magnet: 'Магнит', shield: 'Щит' };
const onScr = (x, y, m) => Math.abs(x - cam.x) < BW / 2 + m && Math.abs(y - cam.y) < BH / 2 + m;
// точка на прямом участке дороги (не на перекрёстке), ось дороги и смещение в полосу
function roadSpot(x0, y0) {
  const [sx, sy] = snapRoad(x0, y0);
  const vert = Math.abs(sx - (Math.round((sx - R / 2) / P) * P + R / 2)) < 0.5;
  const l = ((((vert ? sy : sx) % P) + P) % P);
  if (l < R + 10 || l > P - 10) return null;
  return { x: sx, y: sy, vert };
}
// монеты рядком вдоль полосы, только на прямых участках и не на глазах у игрока
function spawnCoins() {
  let near = 0; for (const c of coins) if (Math.hypot(c.x - player.x, c.y - player.y) < 420) near++;
  for (let k = 0; near < 26 && k < 12; k++) {
    const a = Math.random() * TAU, d = 170 + Math.random() * 250;
    const s = roadSpot(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d); if (!s) continue;
    const lane = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 7);
    const x = s.vert ? s.x + lane : s.x, y = s.vert ? s.y : s.y + lane;
    if (onScr(x, y, 16) || inGap(x, y) || hitStatic(x, y, 6)) continue;
    const q = Math.random(), L = 1 + 0.2 * sk('luck');
    const bonus = q < 0.035 * L ? 'fix' : q < 0.065 * L ? 'nitro' : q < 0.095 * L ? 'magnet' : q < 0.112 * L ? 'shield' : null;
    if (bonus) coins.push({ x, y, bonus, ph: Math.random() * TAU });
    else {
      const n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * 9, cx = s.vert ? x : x + o, cy = s.vert ? y + o : y;
        const l = ((((s.vert ? cy : cx) % P) + P) % P);
        if (l < R + 6 || l > P - 6 || inGap(cx, cy) || hitStatic(cx, cy, 5)) continue;
        coins.push({ x: cx, y: cy, ph: i * 0.5 });
      }
    }
    near += 3;
  }
  coins = coins.filter(c => Math.hypot(c.x - player.x, c.y - player.y) < 700);
}
// заначка: мешок с деньгами где-то впереди, к нему ведёт стрелка
function spawnStash() {
  for (let k = 0; k < 10; k++) {
    const a = Math.atan2(player.vy, player.vx) + (Math.random() - 0.5) * 2.2, d = 420 + Math.random() * 260;
    const [x, y] = snapRoad(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d);
    if (hitStatic(x, y, 8) || inGap(x, y)) continue;
    run.stash = { x, y }; return;
  }
}
function spawnTalon() {
  for (let k = 0; k < 10; k++) {
    const a = Math.atan2(player.vy, player.vx) + (Math.random() - 0.5) * 1.6, d = 260 + Math.random() * 160;
    const [x, y] = snapRoad(player.x + Math.cos(a) * d, player.y + Math.sin(a) * d);
    if (hitStatic(x, y, 8) || inGap(x, y)) continue;
    run.talon = { x, y, t: 30 }; popup(W2 / 2, H2 * 0.3, 'Талон рядом!', '#d08ae8', 1.6, true); Snd.bonus(); return;
  }
  run.talT = run.t + 3;
}
// ---------- заказы: забрать и довезти, пока гонятся ----------
// первый довезённый за день даёт талоны, дальше монеты
const JOB_TAL = 2;
const JOBS = {
  box: { name: 'Посылка', how: 'довези', time: 1, pay: 1 },
  fast: { name: 'Срочная посылка', how: 'довези быстро', time: 0.7, pay: 1.5 },
  cake: { name: 'Торт', how: 'довези и не бейся', time: 1.1, pay: 1.6, fragile: 30 },
};
const jobPay = j => Math.round((20 + 8 * run.stars) * JOBS[j.kind].pay);
const jobTalToday = () => save.jobDay !== today();
function roadPoint(a, d0, d1) {
  for (let k = 0; k < 14; k++) {
    const ang = a + (Math.random() - 0.5) * (k < 7 ? 1.8 : TAU), d = d0 + Math.random() * (d1 - d0);
    const [x, y] = snapRoad(player.x + Math.cos(ang) * d, player.y + Math.sin(ang) * d);
    if (!hitStatic(x, y, 8) && !inGap(x, y)) return { x, y };
  }
  return null;
}
function spawnJob() {
  const p = roadPoint(Math.atan2(player.vy, player.vx), 240, 380);
  if (!p) { run.jobT = run.t + 3; return; }
  const kind = run.stars >= 2 && Math.random() < 0.35 ? (Math.random() < 0.5 ? 'fast' : 'cake') : 'box';
  run.job = { kind, x: p.x, y: p.y, got: false, t: 25 };
  popup(W2 / 2, H2 * 0.3, `Заказ: ${JOBS[kind].name.toLowerCase()}`, '#f2a03a', 1.6, true); Snd.bonus();
}
function updateJob(dt) {
  if (!run.job) { if (run.t > run.jobT) spawnJob(); return; }
  const j = run.job, J = JOBS[j.kind], d = Math.hypot(j.x - player.x, j.y - player.y);
  j.t -= dt;
  if (!j.got) {
    if (d < 14 && player.air <= 0) {
      // точка сдачи подальше, время по расстоянию
      const q = roadPoint(Math.random() * TAU, 650, 950);
      if (!q) return;
      j.got = true; j.x = q.x; j.y = q.y; j.lost = 0; j.hp = player.hp;
      j.t = j.max = Math.round((Math.hypot(q.x - player.x, q.y - player.y) / 55 + 8) * J.time);
      popup(W2 / 2, H2 * 0.3, `${J.name}: ${J.how} за ${j.t} с`, '#f2a03a', 2, true);
      if (jobTalToday()) popup(W2 / 2, H2 * 0.38, `Первый заказ за день: +${JOB_TAL} талона`, '#d08ae8', 2, true);
      Snd.bonus();
    } else if (j.t <= 0 || d > 1400) { run.job = null; run.jobT = run.t + 15; }
    return;
  }
  // хрупкий груз: сколько прочности потерял с ним в багажнике
  if (player.hp < j.hp) j.lost += j.hp - player.hp; j.hp = player.hp;
  if (J.fragile && j.lost > J.fragile) return jobFail('Торт всмятку');
  if (j.t <= 0) return jobFail('Не успел');
  if (d < 16 && player.air <= 0) {
    run.jobs++; track('job');
    if (jobTalToday()) { save.jobDay = today(); giveTal(JOB_TAL); popup(W2 / 2, H2 * 0.3, `Доставлено! +${JOB_TAL} талона`, '#d08ae8', 1.8, true); Snd.star(); }
    else { const v = jobPay(j); run.coins += v; popup(W2 / 2, H2 * 0.3, `Доставлено! +${v}`, '#8fc25a', 1.6, true); }
    popupW(j.x, j.y - 14, 'Доставлено', '#8fc25a'); Snd.bonus();
    run.job = null; run.jobT = run.t + 20 + Math.random() * 15;
  }
}
function jobFail(why) { popup(W2 / 2, H2 * 0.3, `Заказ сорван: ${why.toLowerCase()}`, '#d84a3c', 1.6, true); Snd.pop(); run.job = null; run.jobT = run.t + 20; }
function takeBonus(c) {
  const fx = run.fx;
  if (c.bonus === 'fix') { player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.35); Snd.fix(); }
  else if (c.bonus === 'nitro') { fx.nitro = 4 + sk('nitro'); Snd.nitro(); }
  else if (c.bonus === 'magnet') { fx.magnet = 10 + 3 * sk('magnet'); Snd.bonus(); }
  else if (c.bonus === 'shield') { fx.shield = 6 + 1.5 * sk('shield'); Snd.bonus(); }
  popup(W2 / 2, H2 * 0.3, BONUS[c.bonus], '#8fc25a', 1.2, true);
  track('bonus');
}
const stashValue = () => Math.round((15 + 15 * run.stars) * (1 + 0.25 * sk('stash')) * (carById(run.car).stashMul || 1));

function update(dt) {
  time += dt;
  if (mode !== 'play' || paused) { menuCam(dt); return; }
  if (!tutActive()) { run.t += dt; if (!run.ride) run.sc += dt; }
  const st = run.ride ? run.stars : Math.min(5, 1 + Math.floor(run.sc / run.starStep));
  if (st > run.stars) { run.stars = st; Snd.star(); Snd.music(st >= 5 ? 3 : st >= 3 ? 2 : 1); popup(W2 / 2, H2 * 0.3, 'Розыск повышен', '#e8b83a', 1.8, true); if (st === 5) ach('star5'); if (st === 2) tip('hide', 'Спрячься за домами: 5 секунд тебя не видят, и одна звезда слетит'); }
  if (run.tipT > 0) { run.tipT -= dt; if (run.tipT <= 0) hint(null); }
  const fx = run.fx; for (const k in fx) fx[k] = Math.max(0, fx[k] - dt);
  // игрок
  const steer = (keys.l || touch.l ? -1 : 0) + (keys.r || touch.r ? 1 : 0);
  if (steer) run.steerT = run.t;
  tutStep(dt, steer);
  if (mode !== 'play') return;
  const base = stats(run.car).spd;
  player.max = (fx.nitro > 0 ? base * 1.45 : base) * (run.flat > 0 ? 0.62 : 1);
  player.grip = stats(run.car).grip * (run.flat > 0 ? 0.7 : 1);
  if (run.flat > 0) { run.flat -= dt; if (Math.random() < 0.5) sparks(player.x - Math.cos(player.a) * 5, player.y - Math.sin(player.a) * 5, 1); }
  if (fx.nitro > 0 && player.rev <= 0) {
    player.spd = player.max;
    const co = Math.cos(player.a), s = Math.sin(player.a);
    for (let i = 0; i < 2; i++) parts.push({ x: player.x - co * 9 + (Math.random() - 0.5) * 3, y: player.y - s * 9 + (Math.random() - 0.5) * 3, z: 2, vx: -co * 40, vy: -s * 40, vz: 4, life: 0.25, max: 0.25, col: Math.random() < 0.5 ? '#f2a03a' : '#f6dc84', size: 2, grow: 0 });
  }
  const sp = Math.hypot(player.vx, player.vy);
  // цветной дым из выхлопа
  const smk = save.smoke && SMOKES.find(m => m.id === save.smoke);
  if (smk && sp > 20 && player.air <= 0 && Math.random() < 0.55) {
    const co = Math.cos(player.a), s = Math.sin(player.a);
    parts.push({ x: player.x - co * 9 + s * 2, y: player.y - s * 9 - co * 2, z: 2, vx: -co * 12 + (Math.random() - 0.5) * 6, vy: -s * 12 + (Math.random() - 0.5) * 6, vz: 5, life: 0.9, max: 0.9, col: smk.col[Math.random() < 0.6 ? 0 : 1], size: 2, grow: 3 });
  }
  if (sp < 12 && player.rev <= 0 && player.air <= 0 && hitStatic(player.x + Math.cos(player.a) * 10, player.y + Math.sin(player.a) * 10, 6)) { player.stuck += dt; if (player.stuck > 0.4) { player.rev = 0.6; player.stuck = 0; } } else player.stuck = 0;
  stepCar(player, steer, dt, true);
  if (mode !== 'play') return;
  if (run.ride) { rideStep(dt); if (mode !== 'play') return; if (RIDE.trains) run.trainT = 0; }
  if (winter && !tutActive() && iceAt(player.x, player.y)) tip('ice', 'Лёд! Машину несёт: поворачивай заранее, патруль тоже скользит');
  // район: подпись при въезде
  const pb = getBlock(Math.floor(player.x / P), Math.floor(player.y / P));
  if (pb.dist !== run.dist) { run.dist = pb.dist; popup(W2 / 2, H2 * 0.2, DIST_NAME[pb.dist], '#efe8d6', 1.6); }
  // заправка: заехал на зелёную площадку — ремонт, потом площадка отдыхает
  const q = pb.repair;
  if (q && run.t >= q.next && player.x > q.x && player.x < q.x + q.w && player.y > q.y && player.y < q.y + q.h && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.5); q.next = run.t + 40; Snd.fix();
    popup(W2 / 2, H2 * 0.3, 'Ремонт на заправке', '#8fc25a', 1.4, true);
  }
  // патруль
  const maxCops = run.ride ? (run.stars ? RIDE.cops : 0) : [0, 2, 3, 5, 7, 9][run.stars] + Math.min(6, Math.floor(heat() * 3));
  run.spawnT -= dt;
  const alive = cops.filter(c => !c.dead && !(c.still > 0)).length;
  // вертолёт с пятой звезды: прожектор держит игрока, пока он в луче — патруль быстрее и приезжают чаще
  let lit = false;
  if (run.stars >= 5 && !heli && run.heliT > 0) { run.heliT -= dt; if (run.heliT <= 0) popup(W2 / 2, H2 * 0.3, 'Антирадар сел', '#e8b83a', 1.4, true); }
  else if (run.stars >= 5 && !heli) { heli = { x: player.x - player.vx * 3, y: player.y - player.vy * 3, a: 0, rot: 0, th: 0 }; popup(W2 / 2, H2 * 0.3, 'Вертолёт!', '#d84a3c', 1.6, true); Snd.alarm(); }
  if (heli) {
    const dx = player.x + player.vx * 0.3 - heli.x, dy = player.y + player.vy * 0.3 - heli.y, d = Math.hypot(dx, dy) || 1;
    const v = Math.min(d * 1.2, 115);
    heli.x += dx / d * v * dt; heli.y += dy / d * v * dt; heli.a += angDiff(heli.a, Math.atan2(dy, dx)) * Math.min(1, dt * 2); heli.rot += dt * 30;
    lit = Math.hypot(player.x - heli.x, player.y - heli.y) < 34;
    heli.th -= dt; if (heli.th <= 0) { heli.th = 0.11; Snd.rotor(clamp(1 - Math.hypot(heli.x - cam.x, heli.y - cam.y) / 400, 0.1, 1)); }
  }
  run.lit = lit;
  if (run.spawnT <= 0 && alive < maxCops && !tutActive()) { spawnCop(); run.spawnT = lit ? 0.8 : 1.4; }
  // шипы со второй звезды, заставы с третьей
  if (run.stars >= 2 && (!run.ride || RIDE.spikes)) { run.spikeT -= dt; if (run.spikeT <= 0) { const p = roadAhead(230 + Math.random() * 60); if (p) { dropSpikes(p); run.spikeT = 13 - run.stars * 1.4 + Math.random() * 4; } else run.spikeT = 0.5; } }
  if (run.stars >= 3 && (!run.ride || RIDE.block)) { run.blockT -= dt; if (run.blockT <= 0) run.blockT = roadblock() ? 30 - run.stars * 3 + Math.random() * 6 : 0.5; }
  for (const s of spikes) s.t -= dt;
  spikes = spikes.filter(s => s.t > 0 && Math.hypot(s.x - player.x, s.y - player.y) < 800);
  let nearest = 1e9;
  for (const c of cops) {
    const s = copAI(c, dt);
    if (c.dead || c.still > 0) continue;
    // за кадром отставшие нагоняют: до +40% скорости, в кадре честная скорость
    const cd = Math.hypot(c.x - player.x, c.y - player.y), off = Math.abs(c.x - cam.x) > BW / 2 + 10 || Math.abs(c.y - cam.y) > BH / 2 + 10;
    c.max = c.topSpd * (c.flat > 0 ? 0.6 : 1) * (lit ? 1.12 : 1) * (off ? 1 + clamp((cd - 140) / 300, 0, 0.4) : 1); stepCar(c, s, dt, false); nearest = Math.min(nearest, Math.hypot(c.x - player.x, c.y - player.y));
  }
  const seen = lit || cops.some(c => !c.dead && !(c.still > 0) && c.los);
  run.lost = seen ? 0 : run.lost + dt;
  if (!run.ride && run.stars >= 2 && run.lost >= LOST_T) escaped();
  // отставшие далеко уезжают из погони, вместо них приезжают новые поближе
  cops = cops.filter(c => (!c.dead || c.deadT > 0) && Math.hypot(c.x - player.x, c.y - player.y) < 600);
  // гражданские: свои полосы, повороты на перекрёстках
  run.civT = (run.civT || 0) - dt;
  if (run.civT <= 0 && civs.length < CIV_MAX) { spawnCiv(); run.civT = 0.6; }
  for (const c of civs) { if (c.sunk) continue; const s = civAI(c, dt); stepCar(c, s, dt, false); }
  civs = civs.filter(c => !c.sunk && c.lost < 4 && Math.hypot(c.x - player.x, c.y - player.y) < 560);
  updateTrains(dt);
  if (mode !== 'play') return;
  const all = [player, ...cops.filter(c => !c.sunk), ...civs];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) carsCollide(all[i], all[j]);
  if (mode !== 'play') return;
  // монеты и бонусы
  spawnCoins();
  for (const c of coins) {
    if (c.got) continue;
    const dx = player.x - c.x, dy = player.y - c.y, d = Math.hypot(dx, dy);
    if (fx.magnet > 0 && !c.bonus && d < 95 && d > 1) { c.x += dx / d * 240 * dt; c.y += dy / d * 240 * dt; }
    if (d < (player.air > 0 ? 0 : 10)) {
      c.got = true;
      if (c.bonus) takeBonus(c); else { run.coins++; run.tc++; Snd.coin(); }
    }
  }
  coins = coins.filter(c => !c.got);
  if (!run.ride && !run.stash && run.t > run.stashT) spawnStash();
  if (run.stash) {
    const d = Math.hypot(run.stash.x - player.x, run.stash.y - player.y);
    if (d < 12 && player.air <= 0) {
      const v = stashValue(); run.coins += v; popupW(run.stash.x, run.stash.y - 12, 'Заначка +' + v, '#e8b83a'); Snd.bonus(); track('stash'); run.stashes++;
      if (run.stars >= 4 && Math.random() < 0.1) { giveTal(1); popup(W2 / 2, H2 * 0.3, 'В заначке талон!', '#d08ae8', 1.6, true); }
      run.stash = null; run.stashT = run.t + 8;
    }
    else if (d > 1400) run.stash = null;
  }
  // талон: редкий, появляется впереди и исчезает через 30 с
  if (!run.ride && !run.talon && run.t > run.talT) spawnTalon();
  if (run.talon) {
    const tn = run.talon, d = Math.hypot(tn.x - player.x, tn.y - player.y); tn.t -= dt;
    if (d < 12 && player.air <= 0) { giveTal(1); popupW(tn.x, tn.y - 12, 'Талон!', '#d08ae8'); popup(W2 / 2, H2 * 0.3, `Талонов: ${save.tal}`, '#d08ae8', 1.6, true); Snd.star(); Snd.bonus(); run.talon = null; run.talT = run.t + 90 + Math.random() * 30; }
    else if (tn.t <= 0 || d > 1400) { run.talon = null; run.talT = run.t + 60 + Math.random() * 20; }
  }
  if (!run.ride) updateJob(dt);
  if (mode !== 'play') return;
  // впритирку: патруль прошла рядом на скорости и не задела
  for (const c of [...cops, ...civs]) {
    if (c.dead || c.still > 0) { c.nm = null; continue; }
    const d = Math.hypot(c.x - player.x, c.y - player.y);
    if (d < player.rad + c.rad + 4) { if (c.nm == null) { c.nm = run.t; c.nmV = Math.hypot(player.vx - c.vx, player.vy - c.vy); } }
    else if (c.nm != null && d > player.rad + c.rad + 13) {
      if (!(c.touch >= c.nm) && c.nmV > 55 && player.air <= 0) {
        run.near++; save.near++; run.coins += 5; track('near'); popupW(player.x, player.y - 14, 'Впритирку +5', '#8fd0e8'); Snd.coin(); tip('near', 'Это «впритирку»: проскочи рядом с патрулём 3 раза, получишь нитро');
        // риск копит нитро: три раза впритирку — рывок
        if (c.cop && ++run.risk >= 3) { run.risk = 0; run.fx.nitro = Math.max(run.fx.nitro, 2.5 + 0.5 * sk('nitro')); popup(W2 / 2, H2 * 0.3, 'Нитро за риск!', '#f2a03a', 1.4, true); Snd.bonus(); }
      }
      c.nm = null;
    }
  }
  // своя особенность машины: скорая чинится на ходу
  const pcar = carById(run.car);
  if (pcar.regen && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + player.maxHp * pcar.regen * dt);
  // повреждённая машина дымит, совсем разбитая горит
  const hk = player.hp / player.maxHp;
  if (hk < 0.4 && Math.random() < dt * (hk < 0.2 ? 22 : 10)) {
    const co = Math.cos(player.a), s = Math.sin(player.a), fx0 = player.x + co * 5, fy0 = player.y + s * 5;
    parts.push({ x: fx0, y: fy0, z: 6, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, vz: 14, life: 1.1, max: 1.1, col: hk < 0.2 ? '#4a4643' : '#8a857d', size: 2, grow: 4 });
    if (hk < 0.2 && Math.random() < 0.6) parts.push({ x: fx0, y: fy0, z: 5, vx: 0, vy: 0, vz: 18, life: 0.35, max: 0.35, col: Math.random() < 0.5 ? '#f2a03a' : '#e0502f', size: 2, grow: 0 });
  }
  run.flash = Math.max(0, run.flash - dt);
  // обломки: катятся, их можно пинать
  for (const d of debris) {
    d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt;
    const k = Math.exp(-3 * dt); d.vx *= k; d.vy *= k; d.va *= k;
    for (const c of all) {
      if (c.air > 0) continue;
      const dx = d.x - c.x, dy = d.y - c.y;
      if (dx * dx + dy * dy < 64) { const s = Math.hypot(c.vx, c.vy); if (s > 30 && Math.hypot(d.vx, d.vy) < s * 0.5) { d.vx = c.vx * 0.7 + dx * 2; d.vy = c.vy * 0.7 + dy * 2; d.va = (Math.random() - 0.5) * 9; if (c === player) Snd.knock('rubber', 0.4); } }
    }
  }
  debris = debris.filter(d => Math.hypot(d.x - player.x, d.y - player.y) < 700);
  if (debris.length > 80) debris.splice(0, debris.length - 80);
  if (run.t >= 60) ach('min1'); if (run.t >= 180) ach('min3');
  run.taskT -= dt; if (run.taskT <= 0) { run.taskT = 0.5; checkTasks(); }
  Snd.engine(Math.hypot(player.vx, player.vy), true, fx.nitro > 0);
  Snd.siren(nearest < 260 ? 1 - nearest / 260 : 0, time);
  // частицы и следы
  fxStep(dt);
  for (const s of skids) s.t -= dt; while (skids.length && skids[0].t <= 0) skids.shift();
  // камера
  const lx = player.x + player.vx * 0.45, ly = player.y + player.vy * 0.45;
  cam.x = lerp(cam.x, lx, 1 - Math.exp(-4 * dt)); cam.y = lerp(cam.y, ly, 1 - Math.exp(-4 * dt));
  shakeT = Math.max(0, shakeT - dt * 12);
  hud();
}
function fxStep(dt) {
  for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (!p.grow) p.vz -= 80 * dt; if (p.z < 0) { p.z = 0; p.vz = 0; p.vx *= 0.5; p.vy *= 0.5; } }
  parts = parts.filter(p => p.life > 0);
}
function menuCam(dt) {
  if (mode === 'play') return;
  if (mode === 'menu' || mode === 'garage') { cam.x += 14 * dt; cam.y += 6 * dt; }
  if (!(mode === 'over' && run && run.overFx > 0)) {
    for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    parts = parts.filter(p => p.life > 0);
  }
  Snd.engine(0, false); Snd.siren(0, time); Snd.screech(0);
}

// ---------- рисование ----------
const jumpZ = c => c.air > 0 ? Math.round(Math.sin(Math.PI * (1 - c.air / c.airMax)) * 16) : 0;
// значки бонусов 9×9
function icon(x, y, kind) {
  const F = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  F('#1d1f24', -5, -5, 11, 11);
  if (kind === 'fix') { F('#8fc25a', -4, -4, 9, 9); F('#efe8d6', -1, -3, 3, 7); F('#efe8d6', -3, -1, 7, 3); }
  else if (kind === 'nitro') { F('#e2682f', -4, -4, 9, 9); F('#f6dc84', 0, -3, 2, 3); F('#f6dc84', -2, -1, 5, 2); F('#f6dc84', -1, 1, 2, 3); }
  else if (kind === 'magnet') { F('#3f6a98', -4, -4, 9, 9); F('#d84a3c', -3, -3, 2, 5); F('#d84a3c', 2, -3, 2, 5); F('#d84a3c', -3, 1, 7, 2); F('#efe8d6', -3, -3, 2, 1); F('#efe8d6', 2, -3, 2, 1); }
  else if (kind === 'shield') { F('#8c2a24', -4, -4, 9, 9); F('#e8b83a', -2, -2, 5, 4); F('#8c2a24', -1, -1, 3, 2); F('#e8b83a', -2, 3, 5, 1); }
  else if (kind === 'coin') { F('#7a5a14', -4, -4, 9, 9); F('#e8b83a', -3, -3, 7, 7); F('#f6dc84', -3, -3, 2, 3); }
  else if (kind === 'stash') { F('#8a6440', -4, -3, 9, 8); F('#a8814e', -3, -2, 7, 6); F('#6b4a32', -1, -5, 3, 2); F('#e8b83a', -1, -1, 3, 3); }
  else if (kind === 'box') { F('#b07a45', -4, -3, 9, 8); F('#c99460', -4, -3, 9, 2); F('#e8d3a0', -1, -3, 3, 8); F('#7a5230', -4, 4, 9, 1); }
  else if (kind === 'cake') { F('#efe8d6', -4, -4, 9, 9); F('#e48aa8', -3, -1, 7, 2); F('#f6dc84', -3, 2, 7, 2); F('#d84a3c', 0, -3, 1, 2); F('#e8b83a', 0, -4, 1, 1); }
  else if (kind === 'drop') { F('#5f8f4a', -4, -4, 9, 9); F('#efe8d6', -2, -3, 1, 7); F('#d84a3c', -1, -3, 4, 3); F('#8fc25a', -4, -4, 9, 1); }
  else if (kind === 'tal') { F('#1d1f24', -6, -4, 13, 9); F('#b664d6', -5, -3, 11, 7); F('#dca2ee', -5, -3, 11, 1); F('#7d3a9c', -5, 3, 11, 1); F('#1d1f24', -1, -3, 1, 7); F('#efe8d6', 1, -1, 3, 1); F('#efe8d6', 1, 1, 2, 1); F('#efe8d6', -4, -1, 2, 2); }
}
// стрелка у края экрана на цель за кадром
function edgeMark(wx, wy, cx, cy, kind, col) {
  const x = wx - cx, y = wy - cy;
  if (x >= 0 && x <= BW && y >= 0 && y <= BH) return;
  const mx = BW / 2, my = BH / 2, a = Math.atan2(y - my, x - mx);
  const k = Math.min((BW / 2 - 12) / Math.abs(Math.cos(a) || 1e-6), (BH / 2 - 12) / Math.abs(Math.sin(a) || 1e-6));
  const ax = Math.round(mx + Math.cos(a) * k), ay = Math.round(my + Math.sin(a) * k);
  icon(ax, ay, kind);
  g.fillStyle = col;
  for (const sg2 of [1, -1]) for (let i = 0; i < 3; i++) g.fillRect(Math.round(ax + Math.cos(a) * (8 + i)) - 1 + sg2 * Math.round(-Math.sin(a) * (2 - i)), Math.round(ay + Math.sin(a) * (8 + i)) - 1 + sg2 * Math.round(Math.cos(a) * (2 - i)), 2, 2);
}
// вечерний заезд: тёмный слой с вырезанными пятнами света, сверху тёплое свечение
let lc = null, lg = null; const GLOW = {};
function glowSpr(rgb) {
  let c = GLOW[rgb]; if (c) return c;
  c = GLOW[rgb] = document.createElement('canvas'); c.width = c.height = 64; const h = c.getContext('2d');
  const gr = h.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.45, `rgba(${rgb},0.6)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  h.fillStyle = gr; h.fillRect(0, 0, 64, 64); return c;
}
function nightLayer(cx, cy, bx0, bx1, by0, by1) {
  if (!lc || lc.width !== BW || lc.height !== BH) { lc = document.createElement('canvas'); lc.width = BW; lc.height = BH; lg = lc.getContext('2d'); }
  lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1; lg.clearRect(0, 0, BW, BH);
  lg.fillStyle = 'rgba(12,15,40,0.74)'; lg.fillRect(0, 0, BW, BH);
  const holes = [], warm = [];
  for (let by = by0; by <= by1 + 1; by++) for (let bx = bx0; bx <= bx1; bx++) {
    const b = getBlock(bx, by);
    for (const o of b.props) if (o.prop === 'lamp' && !o.down) { holes.push([o.x + 5 - cx, o.y + 3 - cy, 28, 0.72]); warm.push([o.x + 5 - cx, o.y + 3 - cy, 20, '255,170,70', 0.13]); warm.push([o.x + 5 - cx, o.y + 2 - 23 - cy, 5, '255,230,160', 0.8]); }
    for (const o of b.objs) if (o.s.key && o.s.key.startsWith('kiosk')) { holes.push([o.x + 10 - cx, o.y + 16 - cy, 18, 0.7]); warm.push([o.x + 10 - cx, o.y + 15 - cy, 14, '255,210,140', 0.25]); }
  }
  if (player && (mode === 'play' || mode === 'over' || mode === 'pause')) {
    const co = Math.cos(player.a), s = Math.sin(player.a), px = player.x - cx, py = player.y - cy;
    if (!player.dead) { holes.push([px + co * 24, py + s * 24, 20, 0.9]); holes.push([px + co * 44, py + s * 44, 18, 0.75]); warm.push([px + co * 30, py + s * 30, 16, '255,240,200', 0.18]); }
    holes.push([px, py, 14, 0.7]);
    for (const c of cops) {
      const x = c.x - cx, y = c.y - cy; if (x < -40 || x > BW + 40 || y < -40 || y > BH + 40) continue;
      holes.push([x, y, 16, 0.7]);
      if (c.dead) warm.push([x, y, 16, '255,140,60', 0.35]);
      else { const on = (time * 4 | 0) % 2; warm.push([x, y, 22, on ? '220,60,50' : '70,120,240', 0.35]); }
    }
    for (const c of civs) { const x = c.x - cx, y = c.y - cy; if (x < -40 || x > BW + 40 || y < -40 || y > BH + 40) continue; holes.push([x + Math.cos(c.a) * 16, y + Math.sin(c.a) * 16, 12, 0.6]); }
    for (const t of trains) { const x = t.x - cx, y = t.y - cy; if (x < -120 || x > BW + 120 || y < -60 || y > BH + 60) continue; holes.push([x + t.dir * 40, y, 26, 0.9]); warm.push([x + t.dir * 30, y, 22, '255,240,190', 0.3]); }
    if (player.lights) { const on = (time * 4 | 0) % 2; warm.push([px, py, 20, on ? '220,60,50' : '70,120,240', 0.3]); }
    if (heli) holes.push([heli.x - cx, heli.y - cy, 42, 0.95]);
    if (run.ride) for (const q of run.ride.stages[run.ride.k]) if (!q.done) { holes.push([q.x - cx, q.y - cy, 30, 0.85]); warm.push([q.x - cx, q.y - cy, 24, '255,220,140', 0.3]); }
    if (run.stash) { holes.push([run.stash.x - cx, run.stash.y - cy, 16, 0.8]); warm.push([run.stash.x - cx, run.stash.y - cy, 14, '255,220,120', 0.3]); }
    if (run.job) { holes.push([run.job.x - cx, run.job.y - cy, 18, 0.8]); warm.push([run.job.x - cx, run.job.y - cy, 16, run.job.got ? '140,220,110' : '255,160,60', 0.4]); }
    if (run.talon) { holes.push([run.talon.x - cx, run.talon.y - cy, 18, 0.8]); warm.push([run.talon.x - cx, run.talon.y - cy, 18, '200,120,240', 0.45]); }
  }
  lg.globalCompositeOperation = 'destination-out';
  const wsp = glowSpr('255,255,255');
  for (const [x, y, r, a] of holes) { if (x < -r || x > BW + r || y < -r || y > BH + r) continue; lg.globalAlpha = a; lg.drawImage(wsp, x - r, y - r, r * 2, r * 2); }
  lg.globalAlpha = 1; lg.globalCompositeOperation = 'source-over';
  g.drawImage(lc, 0, 0);
  g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, rgb, a] of warm) { if (x < -r || x > BW + r || y < -r || y > BH + r) continue; g.globalAlpha = a; g.drawImage(glowSpr(rgb), x - r, y - r, r * 2, r * 2); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function render() {
  const sx = shakeT > 0 ? Math.round((Math.random() - 0.5) * shakeT) : 0, sy = shakeT > 0 ? Math.round((Math.random() - 0.5) * shakeT) : 0;
  const cx = Math.round(cam.x - BW / 2) + sx, cy = Math.round(cam.y - BH / 2) + sy;
  g.setTransform(1, 0, 0, 1, 0, 0);
  const bx0 = Math.floor(cx / P) - 1, bx1 = Math.floor((cx + BW) / P) + 1, by0 = Math.floor(cy / P) - 1, by1 = Math.floor((cy + BH) / P) + 1;
  for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
    const b = getBlock(bx, by); g.drawImage(groundOf(b), bx * P - cx, by * P - cy);
    if (b.repair && run && b.repair.next > run.t) { g.fillStyle = 'rgba(40,40,44,0.55)'; g.fillRect(b.repair.x - cx, b.repair.y - cy, b.repair.w, b.repair.h); }
  }
  // следы шин
  for (const s of skids) if (s.x > cx && s.x < cx + BW && s.y > cy && s.y < cy + BH) {
    if (s.c) { g.globalAlpha = Math.min(0.85, s.t / 3); g.fillStyle = s.c; } else { g.globalAlpha = 1; g.fillStyle = 'rgba(30,30,34,0.35)'; }
    g.fillRect(Math.round(s.x - cx), Math.round(s.y - cy), 1, 1);
  }
  g.globalAlpha = 1;
  ridePaint(cx, cy);
  // шипы: тёмная лента с зубцами
  for (const s of spikes) {
    const x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (x > BW || y > BH || x + s.w < 0 || y + s.h < 0) continue;
    g.fillStyle = '#2a2a2e'; g.fillRect(x, y, s.w, s.h);
    g.fillStyle = '#d9d6cc';
    if (s.vert) for (let i = 1; i < s.w; i += 3) { g.fillRect(x + i, y + 1, 1, 1); g.fillRect(x + i + 1, y + 3, 1, 1); }
    else for (let i = 1; i < s.h; i += 3) { g.fillRect(x + 1, y + i, 1, 1); g.fillRect(x + 3, y + i + 1, 1, 1); }
  }
  // луч прожектора
  if (heli && mode !== 'menu') {
    g.globalAlpha = run && run.lit ? 0.32 : 0.2; g.fillStyle = '#fff3c4';
    g.beginPath(); g.ellipse(Math.round(heli.x - cx), Math.round(heli.y - cy), 34, 26, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  // тени
  sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, BW, BH); sg.fillStyle = '#000';
  const draw = [], tops = [];
  const vis = o => !(o.x + o.s.sx + o.s.sz < cx || o.x > cx + BW || o.y - o.s.sz > cy + BH || o.y + o.s.sy + o.s.sz < cy);
  for (let by = by0; by <= by1 + 1; by++) for (let bx = bx0; bx <= bx1; bx++) {
    const b = getBlock(bx, by);
    for (const o of b.objs) {
      if (o.down || !vis(o)) continue;
      sg.drawImage(o.s.sh, Math.round(o.x - cx), Math.round(o.y - cy));
      draw.push({ k: o.flat ? o.y - 400 : o.y + o.s.sy, o });
    }
    for (const o of b.top) if (vis(o)) { sg.drawImage(o.s.sh, Math.round(o.x - cx), Math.round(o.y - cy)); tops.push(o); }
    for (const c of b.parked) if (c.x > cx - 20 && c.x < cx + BW + 20 && c.y > cy - 20 && c.y < cy + BH + 20) draw.push({ k: c.y + 4, car: c });
  }
  const cars = mode === 'play' || mode === 'over' || mode === 'pause' ? [...civs, ...cops, player].filter(c => !c.sunk) : [];
  for (const c of cars) draw.push({ k: c.y + 4 + (c.air > 0 ? 500 : 0), car: c, live: true });
  rideFolk(draw);
  // поезд: вагоны как машины, вдоль путей
  if (cars.length) for (const t of trains) for (const s of trainSegs(t)) {
    if (s.x < cx - 40 || s.x > cx + BW + 40 || t.y < cy - 30 || t.y > cy + BH + 30) continue;
    draw.push({ k: t.y + 6, car: { m: s.m, x: s.x, y: t.y, a: t.dir > 0 ? 0 : Math.PI } });
  }
  for (const d of debris) if (d.x > cx - 30 && d.x < cx + BW + 30 && d.y > cy - 30 && d.y < cy + BH + 30) draw.push({ k: d.y, deb: d });
  for (const d of draw) {
    if (d.car) { const m = carM(d.car.m), jz = jumpZ(d.car); sg.setTransform(1, 0, 0, 1, Math.round(d.car.x - cx) + 3 + jz, Math.round(d.car.y - cy) + 2 + (jz >> 1)); sg.rotate(d.car.a); sg.fillRect(-m.sx / 2, -m.sy / 2, m.sx, m.sy); }
    else if (d.deb) { const m = d.deb.m; sg.setTransform(1, 0, 0, 1, Math.round(d.deb.x - cx) + 1, Math.round(d.deb.y - cy) + 1); sg.rotate(d.deb.a); sg.fillRect(-m.sx / 2, -m.sy / 2, m.sx, m.sy); }
  }
  sg.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 0.28; g.drawImage(shc, 0, 0); g.globalAlpha = 1;
  // неоновая подсветка под машиной
  if (cars.length && player.glow && !player.dead) {
    const m = carM(player.m), jz = jumpZ(player);
    g.globalAlpha = 0.3 + 0.1 * Math.sin(time * 5); g.fillStyle = PAL.neon;
    g.setTransform(1, 0, 0, 1, Math.round(player.x - cx), Math.round(player.y - cy) - jz); g.rotate(player.a);
    g.fillRect(-m.sx / 2 - 2, -m.sy / 2 - 2, m.sx + 4, m.sy + 4); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  }
  // монеты и бонусы
  for (const c of coins) {
    const x = Math.round(c.x - cx), y = Math.round(c.y - cy - 2 - Math.round(Math.sin(time * 4 + c.ph)));
    if (x < -6 || x > BW + 6 || y < -6 || y > BH + 6) continue;
    if (c.bonus) { icon(x, y - 1, c.bonus); continue; }
    const w = Math.abs(Math.cos(time * 3 + c.ph)) > 0.35 ? 2 : 1;
    g.fillStyle = '#7a5a14'; g.fillRect(x - w - 1, y - 2, w * 2 + 2, 5); g.fillRect(x - w, y - 3, w * 2, 7);
    g.fillStyle = '#e8b83a'; g.fillRect(x - w, y - 2, w * 2, 5); g.fillStyle = '#f6dc84'; g.fillRect(x - w, y - 2, 1, 2);
  }
  if (run && run.stash && mode !== 'menu') {
    const x = Math.round(run.stash.x - cx), y = Math.round(run.stash.y - cy);
    if (x > -10 && x < BW + 10 && y > -10 && y < BH + 10) {
      g.globalAlpha = 0.35 + 0.25 * Math.sin(time * 6); g.fillStyle = '#f6dc84'; g.fillRect(x - 1, y - 40, 3, 34); g.globalAlpha = 1;
      icon(x, y - 3 - Math.round(Math.abs(Math.sin(time * 4)) * 3), 'stash');
    }
  }
  if (run && run.talon && mode !== 'menu') {
    const tn = run.talon, x = Math.round(tn.x - cx), y = Math.round(tn.y - cy);
    if (x > -10 && x < BW + 10 && y > -10 && y < BH + 10 && (tn.t > 5 || (time * 6 | 0) % 2)) {
      g.globalAlpha = 0.4 + 0.25 * Math.sin(time * 7); g.fillStyle = '#d08ae8'; g.fillRect(x - 1, y - 52, 3, 46); g.globalAlpha = 1;
      g.fillStyle = '#f3d9fb'; for (let i = 0; i < 4; i++) { const a = time * 2 + i * 1.57; g.fillRect(Math.round(x + Math.cos(a) * 9), Math.round(y - 4 + Math.sin(a) * 5), 1, 1); }
      icon(x, y - 4 - Math.round(Math.abs(Math.sin(time * 4)) * 3), 'tal');
    }
  }
  // заказ: оранжевый столб там, где забрать, зелёный там, где сдать
  if (run && run.job && mode !== 'menu') {
    const j = run.job, x = Math.round(j.x - cx), y = Math.round(j.y - cy);
    if (x > -20 && x < BW + 20 && y > -20 && y < BH + 20 && (j.got || j.t > 5 || (time * 6 | 0) % 2)) {
      g.globalAlpha = 0.4 + 0.25 * Math.sin(time * 6); g.fillStyle = j.got ? '#8fc25a' : '#f2a03a'; g.fillRect(x - 1, y - 48, 3, 42);
      if (j.got) { const r = 10 + Math.round(Math.abs(Math.sin(time * 3)) * 4); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.6), 2, 1); } }
      g.globalAlpha = 1;
      icon(x, y - 4 - Math.round(Math.abs(Math.sin(time * 4)) * 3), j.got ? 'drop' : j.kind === 'cake' ? 'cake' : 'box');
    }
  }
  draw.sort((a, b) => a.k - b.k);
  for (const d of draw) {
    if (d.o) { g.drawImage(d.o.s.img, Math.round(d.o.x - cx), Math.round(d.o.y - d.o.s.sz - cy)); continue; }
    if (d.deb) { drawStack(g, d.deb.m, Math.round(d.deb.x - cx), Math.round(d.deb.y - cy), d.deb.a); continue; }
    const c = d.car, m = carM(c.m), jz = jumpZ(c), x = Math.round(c.x - cx), y = Math.round(c.y - cy) - jz;
    if (x < -30 || x > BW + 30 || y < -30 || y > BH + 40) continue;
    drawStack(g, m, x, y, c.a);
    if (c === player) rideCargo(x, y, m.sz, c.a);
    if ((c.cop || c.lights) && !c.dead) { // мигалка
      g.setTransform(1, 0, 0, 1, x, y - m.sz); g.rotate(c.a);
      const on = ((time * 4 | 0) + (c.lights ? 1 : 0)) % 2;
      g.fillStyle = on ? '#d84a3c' : '#4a7fd8'; g.fillRect(-1, -3, 3, 3);
      g.fillStyle = on ? '#4a7fd8' : '#d84a3c'; g.fillRect(-1, 0, 3, 3);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
  }
  // переезд: шлагбаумы в правой полосе с каждой стороны, опущены и мигают, пока идёт поезд
  for (let by = by0; by <= by1; by++) if (rowKind(by) === 'rail') for (let bx = bx0; bx <= bx1; bx++) {
    const down = cars.length && gateDown(bx, by), on = (time * 3 | 0) % 2;
    for (const [gy, side] of [[by * P + RAIL_Y0 - 7, 0], [by * P + RAIL_Y1 + 6, 1]]) {
      const px0 = Math.round(bx * P + (side ? R - 2 : 0) - cx), y = Math.round(gy - cy);
      if (px0 < -40 || px0 > BW + 40 || y < -20 || y > BH + 20) continue;
      g.fillStyle = '#2a2a2e'; g.fillRect(px0, y - 9, 2, 10);
      g.fillStyle = down && on ? '#ff4a3a' : '#5a2420'; g.fillRect(px0 - 1, y - 11, 4, 2);
      g.fillStyle = down && !on ? '#ff4a3a' : '#5a2420'; g.fillRect(px0 - 1, y - 8, 4, 2);
      const len = R / 2 + 3, dir = side ? -1 : 1;
      if (down) for (let i = 0; i < len; i++) { g.fillStyle = ((i / 4) | 0) % 2 ? '#efe8d6' : '#d84a3c'; g.fillRect(px0 + 1 + dir * i, y - 6, 1, 2); }
      else for (let i = 0; i < 12; i++) { g.fillStyle = ((i / 3) | 0) % 2 ? '#efe8d6' : '#d84a3c'; g.fillRect(px0 + 1 + dir * Math.round(i * 0.3), y - 7 - i, 1, 1); }
    }
  }
  // навесы заправок поверх машин
  for (const o of tops) g.drawImage(o.s.img, Math.round(o.x - cx), Math.round(o.y - o.s.sz - cy));
  // вертолёт высоко над всем: тень на земле, корпус, винт
  if (heli && mode !== 'menu') {
    const m = carM('heli'), x = Math.round(heli.x - cx), y = Math.round(heli.y - cy);
    g.globalAlpha = 0.22; g.fillStyle = '#000'; g.setTransform(1, 0, 0, 1, x + 14, y + 8); g.rotate(heli.a); g.fillRect(-m.sx / 2, -m.sy / 2, m.sx, m.sy); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    const hy = y - 46, ox = Math.round(Math.cos(heli.a) * 3), oy = Math.round(Math.sin(heli.a) * 3);
    drawStack(g, m, x, hy, heli.a);
    g.fillStyle = 'rgba(40,40,44,0.75)';
    for (const r of [heli.rot, heli.rot + Math.PI / 2]) for (let i = -14; i <= 14; i++) g.fillRect(Math.round(x + ox + Math.cos(r) * i), Math.round(hy - m.sz + oy + Math.sin(r) * i * 0.8), 1, 1);
    const on = (time * 3 | 0) % 2; g.fillStyle = on ? '#d84a3c' : '#4a7fd8'; g.fillRect(x - Math.round(Math.cos(heli.a) * 12), hy - 4 - Math.round(Math.sin(heli.a) * 12), 2, 2);
  }
  // частицы
  for (const p of parts) {
    const k = p.life / p.max, s = Math.max(1, Math.round(p.size + (1 - k) * p.grow));
    g.globalAlpha = p.grow ? Math.min(1, k * 1.5) * 0.8 : 1;
    g.fillStyle = p.col; g.fillRect(Math.round(p.x - cx - s / 2), Math.round(p.y - p.z - cy - s / 2), s, s);
  }
  g.globalAlpha = 1;
  if (run && run.night && mode !== 'menu' && mode !== 'garage' && mode !== 'shop') nightLayer(cx, cy, bx0, bx1, by0, by1);
  winterLights(cx, cy, bx0, bx1, by0, by1); snowfall(cx, cy);
  // нитро: полосы скорости
  if (mode === 'play' && run.fx.nitro > 0) {
    const sp = Math.hypot(player.vx, player.vy) || 1, ux = -player.vx / sp, uy = -player.vy / sp;
    g.fillStyle = 'rgba(255,244,214,0.45)';
    for (let i = 0; i < 16; i++) { const x0 = Math.random() * BW, y0 = Math.random() * BH; for (let k = 0; k < 10; k++) g.fillRect(Math.round(x0 + ux * k), Math.round(y0 + uy * k), 1, 1); }
  }
  if (cars.length && !player.dead) {
    const px = Math.round(player.x - cx), py = Math.round(player.y - cy) - jumpZ(player);
    // игрок сквозь дома: полупрозрачный силуэт поверх
    g.globalAlpha = 0.3; drawStack(g, carM(player.m), px, py, player.a); g.globalAlpha = 1;
    // щит: мигающее кольцо вокруг
    if (run.fx.shield > 0 && (run.fx.shield > 1.5 || (time * 8 | 0) % 2)) {
      g.fillStyle = '#e8b83a';
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + time * 3; g.fillRect(Math.round(px + Math.cos(a) * 13), Math.round(py - 3 + Math.sin(a) * 10), 2, 2); }
    }
  }
  // стрелки на патруль и на заначку за краем экрана
  if (mode === 'play') {
    for (const c of cops) {
      if (c.dead) continue;
      const x = c.x - cx, y = c.y - cy;
      if (x > 0 && x < BW && y > 0 && y < BH) continue;
      const ax = clamp(x, 4, BW - 5), ay = clamp(y, 4, BH - 5);
      g.fillStyle = (time * 4 | 0) % 2 ? '#d84a3c' : '#4a7fd8'; g.fillRect(Math.round(ax) - 2, Math.round(ay) - 2, 4, 4);
    }
    if (run.tut >= 0) tutMarks(cx, cy);
    if (run.ride) rideArrows(cx, cy);
    if (run.stash) edgeMark(run.stash.x, run.stash.y, cx, cy, 'stash', '#e8b83a');
    if (run.talon) edgeMark(run.talon.x, run.talon.y, cx, cy, 'tal', '#d08ae8');
    if (run.job) edgeMark(run.job.x, run.job.y, cx, cy, run.job.got ? 'drop' : run.job.kind === 'cake' ? 'cake' : 'box', run.job.got ? '#8fc25a' : '#f2a03a');
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(buf, 0, 0, BW * S, BH * S);
  // удар: красная рамка по краям
  if (run && run.flash > 0 && mode === 'play') { ctx.strokeStyle = `rgba(200,40,30,${(run.flash * 1.2).toFixed(2)})`; ctx.lineWidth = 6 * S; ctx.strokeRect(0, 0, W2, H2); }
  // вспышка: светлый и тёмный кадр по очереди, чтобы было видно и днём, и ночью
  if (run && run.wf > 0) { ctx.fillStyle = (run.wf * 60 | 0) % 2 ? 'rgba(255,250,232,0.45)' : 'rgba(10,10,14,0.35)'; ctx.fillRect(0, 0, W2, H2); }
  // всплывающие надписи поверх, в полном разрешении
  const fs = Math.max(10, Math.round(4 * S));
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const p of pops) {
    const k = p.life / p.max; let x = p.x, y = p.y;
    if (p.world) { x = (p.wx - cx) * S; y = (p.wy - cy) * S - (1 - k) * 12 * S; }
    ctx.globalAlpha = Math.min(1, k * 2);
    ctx.font = `${p.big ? Math.round(fs * 1.2) : fs}px 'Press Start 2P', monospace`;
    ctx.fillStyle = '#1d1f24'; ctx.fillText(p.text, x + S, y + S);
    ctx.fillStyle = p.col; ctx.fillText(p.text, x, y);
  }
  ctx.globalAlpha = 1;
}
function popup(x, y, text, col, dur, big) { pops = pops.filter(p => p.world || Math.abs(p.y - y) > 4); pops.push({ x, y, text, col, life: dur || 1.2, max: dur || 1.2, big }); }
function popupW(wx, wy, text, col) { pops.push({ world: true, wx, wy, text, col, life: 0.9, max: 0.9 }); }

// ---------- интерфейс ----------
const $ = id => document.getElementById(id);
const SCR = ['menu', 'garage', 'over', 'pause', 'hud', 'shop', 'daily', 'rides', 'brief', 'rend'];
// баннер внизу только на экранах меню, не во время заезда и не при «Без рекламы»
function show(...ids) { for (const s of SCR) $(s).classList.toggle('hide', !ids.includes(s)); Platform.sticky(adsOn() && !ids.includes('hud') && !ids.includes('pause')); }
function hint(t) {
  const h = $('hint'); h.classList.remove('ok');
  if (!t) { h.classList.add('hide'); for (const id of ['tutL', 'tutR', 'tutSkip']) $(id).classList.add('hide'); $('hStars').classList.remove('glow'); $('hHp').classList.remove('glow'); return; }
  h.textContent = t; h.classList.remove('hide');
}
const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const STAR = on => `<svg viewBox="0 0 9 9"><path fill="${on ? '#e8b83a' : '#4a4e56'}" stroke="#14161a" stroke-width="1" d="M4 0h1v2h1v1h3v1h-1v1h-1v2h1v2h-1v-1h-1v-1h-3v1h-1v1h-1v-2h1v-2h-1v-1h-1v-1h3v-1h1z"/></svg>`;
let hudStars = -1, hudFx = '';
function hud() {
  $('hTime').textContent = fmt(run.ride ? Math.max(0, Math.ceil(run.ride.left)) : run.t); $('hTime').classList.toggle('low', !!run.ride && run.ride.left < 10);
  $('hCoins').textContent = run.coins;
  if (run.tal) { $('hTalI').classList.remove('hide'); $('hTal').textContent = run.tal; } else $('hTalI').classList.add('hide');
  if (hudStars !== run.stars) { hudStars = run.stars; $('hStars').innerHTML = [1, 2, 3, 4, 5].map(i => STAR(i <= run.stars)).join(''); }
  const k = player.hp / player.maxHp; const f = $('hHpFill'); f.style.width = (k * 100).toFixed(1) + '%'; f.classList.toggle('low', k < 0.3);
  const j = run.job, jc = j && j.got ? `<span class="fxc job${j.t < 6 ? ' low' : ''}">${JOBS[j.kind].name} ${Math.ceil(j.t)}${JOBS[j.kind].fragile ? ' · ' + Math.max(0, Math.round(100 - j.lost / JOBS[j.kind].fragile * 100)) + '%' : ''}</span>` : '';
  const lostC = run.stars >= 2 && run.lost >= 2 ? `<span class="fxc lost">Не видят ${Math.ceil(LOST_T - run.lost)}</span>` : '';
  const riskC = run.risk ? `<span class="fxc risk">Риск ${run.risk}/3</span>` : '';
  const fx = run.fx, s = (run.ride ? rideHud() : lostC) + riskC + jc + ['nitro', 'magnet', 'shield'].filter(n => fx[n] > 0).map(n => `<span class="fxc ${n}">${BONUS[n]} ${Math.ceil(fx[n])}</span>`).join('');
  if (s !== hudFx) { hudFx = s; $('hFx').innerHTML = s; }
}
const OVER_T = ['Приехали', 'Права на стол', 'Отъездился', 'Пройдёмте', 'Дыши в трубку', 'Капот всмятку'];
let adBusy = false;
// реклама между заездами и баннер: только если не куплено «Без рекламы»; ролики за награду остаются по желанию игрока
const quo = n => n.includes('«') ? n : '«' + n + '»';
const adsOn = () => Platform.hasAds && !save.noAds;
async function rewardAd() {
  if (adBusy) return false; adBusy = true; Snd.duck(true);
  const ok = await Platform.rewarded(); Snd.duck(false); adBusy = false; return ok;
}
// ---------- звания ----------
function addXp(n) {
  save.xp += n; let ups = 0;
  while (save.xp >= xpNeed(save.lvl)) { save.xp -= xpNeed(save.lvl); save.lvl++; ups++; const rw = 100 + 50 * save.lvl; save.coins += rw; run.lvlCoins = (run.lvlCoins || 0) + rw; }
  return ups;
}
function rankHTML() {
  const need = xpNeed(save.lvl);
  return `<div class="rank"><span><b>${rankName(save.lvl)}</b> · уровень ${save.lvl + 1}</span><span class="tp">${save.xp}/${need}</span><div class="tbar"><div style="width:${Math.round(save.xp / need * 100)}%"></div></div></div>`;
}
// ближайшая цель за монеты: следующая машина, потом самое дешёвое улучшение
function nextGoal() {
  const car = CARS.find(c => !c.tal && !save.cars.includes(c.id));
  if (car) return { text: `До машины ${quo(car.name)}`, need: car.price };
  let best = null;
  for (const u of UPS) { const lv = save.up[u.id]; if (lv < UP_PRICE.length && (!best || UP_PRICE[lv] < best.need)) best = { text: `${u.name}, уровень ${lv + 1}`, need: UP_PRICE[lv] }; }
  for (const u of SKILLS) { const lv = sk(u.id); if (lv < SK_PRICE.length && (!best || SK_PRICE[lv] < best.need)) best = { text: `Умение «${u.name}», уровень ${lv + 1}`, need: SK_PRICE[lv] }; }
  return best;
}
function goalHTML() {
  const g = nextGoal(); if (!g) return '';
  const have = Math.min(save.coins, g.need), ok = save.coins >= g.need;
  return `<div class="goal${ok ? ' ok' : ''}"><span>${ok ? 'Хватает! ' : ''}${g.text}</span><span class="tp">${have}/${g.need}</span><div class="tbar"><div style="width:${Math.round(have / g.need * 100)}%"></div></div></div>`;
}
function gameOver() {
  if (run.over) return;
  if (run.ride) { rideFail(run.drown ? 'drown' : 'crash'); return; }
  run.over = true; mode = 'over'; player.dead = true; run.tut = -1; hint(null);
  Platform.gameplay(false); Snd.music(0);
  boom(player.x, player.y);
  for (let i = 0; i < 14; i++) parts.push({ x: player.x, y: player.y, z: 5, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, vz: 10 + Math.random() * 20, life: 1.5, max: 1.5, col: '#6b6762', size: 2, grow: 4 });
  // своя авария: стоп-кадр, вспышка и замедление перед итогами
  stopT = 0.15; run.wf = 0.16; run.overFx = 0.9; shake(5);
  Snd.boom(); Snd.engine(0, false); Snd.siren(0, 0); Snd.screech(0); hint(null);
  const t = Math.floor(run.t), car = carById(run.car);
  checkTasks();
  const earned = Math.round((run.coins + Math.floor(run.t / 5 * (1 + 0.2 * sk('income')))) * (car.coinMul || 1) * (run.night ? 1.2 : 1));
  run.earned = earned;
  save.coins += earned; save.runs++;
  if (t > save.best) save.best = t;
  const ups = run.xpDone ? 0 : addXp(t + run.wrecks * 4 + run.smash + run.stashes * 10 + run.near * 2 + run.bestCombo * 5); run.xpDone = true;
  ach('first');
  Platform.setScore(save.best);
  writeSave(true);
  $('oTitle').textContent = run.drown ? 'Искупался' : OVER_T[Math.floor(Math.random() * OVER_T.length)];
  $('oTime').textContent = fmt(run.t); $('oBest').textContent = fmt(save.best); $('oWreck').textContent = run.wrecks;
  $('oSmash').textContent = run.smash; $('oNear').textContent = run.near + (run.bestCombo >= 2 ? ` · комбо ×${run.bestCombo}` : '');
  $('oCoins').textContent = earned + (run.night ? ' (вечер +20%)' : '');
  const extra = [run.taskCoins ? `Задания +${run.taskCoins}` : '', run.lvlCoins ? `Новый уровень +${run.lvlCoins}` : '', run.tal ? `Талоны +${run.tal}` : '', run.jobs ? `Заказов ${run.jobs}` : ''].filter(Boolean).join(' · ');
  $('oTasks').innerHTML = (extra ? `<p class="tdone">${extra}</p>` : '') + tasksHTML();
  $('oGoal').innerHTML = rankHTML() + goalHTML();
  if (ups) popup(W2 / 2, H2 * 0.25, `Новое звание: ${rankName(save.lvl)}`, '#e8b83a', 2.5, true);
  $('oRevive').classList.toggle('hide', !Platform.hasAds || run.revived);
  $('oReviveT').classList.toggle('hide', run.revived || save.tal < REVIVE_TAL);
  // талоны за рекламу после каждого заезда (кроме первых двух, чтобы не пугать новичка)
  $('oTalAd').classList.toggle('hide', !Platform.hasAds || run.talAd || save.runs < 3);
  $('oDouble').classList.toggle('hide', !Platform.hasAds || run.doubled || earned < 5);
  $('oDouble').firstChild.textContent = `Монеты ×2 (+${earned}) `;
  const bb = $('oBuy'); bb.classList.toggle('hide', !run.test);
  if (run.test) bb.innerHTML = car.tal ? `Забрать ${quo(car.name)} за ${car.tal} <i class="tal"></i>` : `Купить ${quo(car.name)} за ${car.price}`;
  setTimeout(() => { if (mode === 'over') show('over'); }, 900);
}
async function revive(paid) {
  if (paid === true) { if (save.tal < REVIVE_TAL || run.revived) return; save.tal -= REVIVE_TAL; }
  else if (!(await rewardAd())) return;
  run.revived = true;
  // монеты за заезд уже начислены: при новой смерти начислим только прибавку
  save.coins -= run.earned; save.runs--; writeSave();
  comeBack();
}
// снова на дорогу: общее для погони и рейсов
function comeBack() {
  run.over = false; player.dead = false; run.overFx = 0;
  // утонул: вытаскиваем на ближний перекрёсток до реки, мордой от моста
  if (run.drown) {
    const d = run.drown, bx = Math.floor(d.x / P), by = Math.floor(d.y / P), north = d.vy > 0;
    player.x = bx * P + R / 2; player.y = (north ? by : by + 1) * P + R / 2; player.a = north ? -Math.PI / 2 : Math.PI / 2;
    player.vx = player.vy = player.spd = 0; player.sunk = false; run.drown = false; cam.x = player.x; cam.y = player.y;
  }
  player.hp = Math.max(player.hp, player.maxHp * 0.6); player.hitCd = 1.5; run.fx.shield = 2;
  cops = cops.filter(c => Math.hypot(c.x - player.x, c.y - player.y) > 220);
  spikes = spikes.filter(s => Math.hypot(s.x - player.x, s.y - player.y) > 200); run.flat = 0;
  run.spawnT = 4; mode = 'play'; show('hud'); Platform.gameplay(true); Snd.music(run.stars >= 5 ? 3 : run.stars >= 3 ? 2 : 1);
  popup(W2 / 2, H2 * 0.3, run.ride ? 'Дотягиваем!' : 'Оторвался!', '#e8b83a', 1.6, true);
}
async function double() {
  if (!(await rewardAd())) return;
  run.doubled = true; save.coins += run.earned; writeSave(true);
  $('oCoins').textContent = run.earned * 2; $('oDouble').classList.add('hide');
  $('oGoal').innerHTML = rankHTML() + goalHTML();
}
// полноэкранная реклама: не в первых трёх заездах, дальше перед каждым третьим
async function again(opts) {
  if (adsOn() && save.runs >= 3 && save.runs % 3 === 0 && save.adRun !== save.runs && !(opts && opts.noAd)) { save.adRun = save.runs; Snd.duck(true); await Platform.fullscreen(); Snd.duck(false); }
  startRun(opts);
}
function toMenu() { mode = 'menu'; Platform.gameplay(false); hint(null); show('menu'); menuUI(); Snd.music(0); if (dailyReady() && save.runs >= 3) openDaily(); }
function menuUI() {
  $('mCar').textContent = carById(save.car).name;
  $('mBest').innerHTML = (save.best ? `Рекорд ${fmt(save.best)} · ` : '') + `Монеты ${save.coins} · <i class="tal"></i> ${save.tal}`;
  $('bBoard').classList.toggle('hide', !Platform.hasBoard);
  $('bShare').classList.toggle('hide', !Platform.hasShare);
  $('bHelp').classList.toggle('hide', !Platform.support);
  $('bBoost').classList.toggle('hide', !Platform.hasAds || save.runs < 3);
  $('bRides').innerHTML = `Новогодние рейсы<small>${rideSum() ? `${STAR(true)} ${rideSum()} из ${RIDES.length * 3}` : 'довези ёлку, торт и Деда Мороза'}</small>`;
  $('mTasks').classList.toggle('hide', save.runs < 2); $('mRank').classList.toggle('hide', save.runs < 2);
  $('bSound').textContent = save.sound ? 'Зв' : '--';
  $('mRank').innerHTML = rankHTML() + goalHTML();
  $('mTasks').innerHTML = '<h2>Задания</h2>' + tasksHTML(false);
  kitUI();
}
// багажник: нажал — купил одну штуку и положил в этот заезд; ещё раз — убрал (штука остаётся в запасе)
let kitOpen = false;
function kitUI() {
  const inKit = KIT.filter(k => save.kitOn[k.id] && save.kit[k.id] > 0).map(k => k.name.toLowerCase());
  $('mKit').innerHTML = save.runs < 5 ? '' : `<button class="kh" data-open="1">Багажник: ${inKit.length ? inKit.join(', ') : 'пусто'}<b>${kitOpen ? 'закрыть' : 'открыть'}</b></button>` + (!kitOpen ? '' : KIT.map(k => {
    const n = save.kit[k.id] || 0, on = save.kitOn[k.id] && n > 0;
    const tail = on ? 'берём' : n ? `в запасе ${n}` : `<i class="coin"></i>${k.price}`;
    return `<button class="kt${on ? ' on' : ''}" data-kit="${k.id}" title="${k.what}" ${!on && !n && save.coins < k.price ? 'disabled' : ''}><b>${k.name}</b>${k.what}<br>${tail}</button>`;
  }).join(''));
}
$('mKit').addEventListener('click', e => {
  const el = e.target.closest('button'); if (!el) return;
  if (el.dataset.open) { kitOpen = !kitOpen; kitUI(); return; }
  const k = KIT.find(x => x.id === el.dataset.kit); if (!k) return;
  const n = save.kit[k.id] || 0;
  if (save.kitOn[k.id] && n > 0) save.kitOn[k.id] = false;
  else if (n > 0) save.kitOn[k.id] = true;
  else { if (save.coins < k.price) return; save.coins -= k.price; save.kit[k.id] = 1; save.kitOn[k.id] = true; Snd.coin(); }
  writeSave(true); menuUI();
});

// ---------- подарок дня: 7 дней подряд, пропуск сбрасывает ----------
const dayNum = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const dailyReady = () => save.daily.last !== today();
function dailyIdx() { const y = dayNum(new Date(Date.now() - 864e5)); return save.daily.last === y ? save.daily.streak % 7 : 0; }
function openDaily() {
  const k = dailyIdx();
  $('dSub').textContent = k ? `${k + 1}-й день подряд` : 'Заходи каждый день: подарок растёт';
  $('dGrid').innerHTML = DAILY.map((v, i) => `<div class="dcell${i < k ? ' done' : i === k ? ' now' : ''}"><span>День ${i + 1}</span><b>${v}</b>${DAILY_T[i] ? `<span>+${DAILY_T[i]} <i class="tal"></i></span>` : ''}</div>`).join('');
  $('dTake2').classList.toggle('hide', !Platform.hasAds);
  show('menu', 'daily');
}
async function takeDaily(mult) {
  if (!dailyReady()) return;
  if (mult > 1 && !(await rewardAd())) return;
  const k = dailyIdx(), v = DAILY[k] * mult;
  save.coins += v; save.tal += DAILY_T[k]; save.daily = { last: today(), streak: k + 1 }; writeSave(true);
  Snd.bonus(); show('menu'); menuUI(); popup(W2 / 2, H2 * 0.2, `+${v} монет${DAILY_T[k] ? ` и ${DAILY_T[k]} талонов` : ''}`, '#e8b83a', 1.8, true);
}
$('dTake').onclick = () => takeDaily(1);
$('dTake2').onclick = () => takeDaily(2);

// ---------- гараж ----------
// вкладки вместо длинной ленты; закрытое можно примерить: первый тап показывает на машине, кнопка внизу покупает
let gi = 0, gTab = 'car', gTry = null;
const G_TABS = { car: 'pCar', paint: 'pPaint', tune: 'pTune', sk: 'pSk', fx: 'pFx' };
function tryInfo() {
  if (!gTry) return null;
  const c = CARS[gi];
  if (gTry.k === 'paint') return { name: PAINTS.find(p => p.id === gTry.id).name, price: PAINT_PRICE };
  if (gTry.k === 'liv') return { name: LIVS[gTry.id].name, tal: LIVS[gTry.id].tal };
  const t = (gTry.k === 'tr' ? TRAILS : SMOKES).find(x => x.id === gTry.id);
  return { name: t.name, price: t.price, car: c };
}
// что показать на машине в превью: примерка или своё
function gKey() {
  const id = CARS[gi].id;
  if (gTry && gTry.k === 'paint') return id + '|' + gTry.id;
  if (gTry && gTry.k === 'liv') return id + '|L:' + gTry.id;
  return save.cars.includes(id) ? carKey(id) : id;
}
function buyTry() {
  const c = CARS[gi], t = gTry; if (!t) return;
  if (t.k === 'paint') { if (save.coins < PAINT_PRICE) return; save.coins -= PAINT_PRICE; (save.paints[c.id] = save.paints[c.id] || []).push(t.id); save.color[c.id] = t.id; Snd.fix(); }
  else if (t.k === 'liv') { const l = LIVS[t.id]; if (save.tal < l.tal) { noTal(l.tal); return; } save.tal -= l.tal; (save.skins[c.id] = save.skins[c.id] || []).push(t.id); save.color[c.id] = 'L:' + t.id; Snd.star(); }
  else {
    const tr = t.k === 'tr', x = (tr ? TRAILS : SMOKES).find(v => v.id === t.id);
    if (save.coins < x.price) return; save.coins -= x.price; (tr ? save.trails : save.smokes).push(t.id);
    if (tr) save.trail = t.id; else save.smoke = t.id; Snd.star();
  }
  gTry = null; writeSave(true); garageUI();
}
function garageUI() {
  const c = CARS[gi], owned = save.cars.includes(c.id);
  if (gTry && (gTry.k === 'paint' || gTry.k === 'liv') && !owned) gTry = null;
  $('gCoins').textContent = save.coins; $('gTal').textContent = save.tal; $('gName').textContent = c.name; $('gDesc').textContent = c.desc;
  $('gPerk').textContent = c.perk ? 'Особенность: ' + c.perk : '';
  $('gName').classList.toggle('don', !!c.tal);
  for (const b of $('gTabs').children) b.classList.toggle('on', b.dataset.tab === gTab);
  for (const [k, p] of Object.entries(G_TABS)) $(p).classList.toggle('hide', k !== gTab);
  $('gPaintNote').textContent = owned ? 'нажми, чтобы примерить' : 'Краски и ливреи откроются, когда машина будет твоей';
  const mx = { spd: 140, turn: 3.4, hp: 300 };
  $('gStats').innerHTML = [['Скорость', c.spd / mx.spd], ['Поворот', c.turn / mx.turn], ['Прочность', c.hp / mx.hp]]
    .map(([n, v]) => `<div class="st"><span>${n}</span><div class="bar"><div style="width:${Math.round(Math.min(1, v) * 100)}%"></div></div></div>`).join('');
  const a = $('gAct');
  if (save.car === c.id) { a.textContent = 'Выбрана'; a.disabled = true; }
  else if (owned) { a.textContent = 'Выбрать'; a.disabled = false; }
  else if (c.tal) { a.innerHTML = save.tal >= c.tal ? `Купить за ${c.tal} <i class="tal"></i>` : `Нужно ${c.tal} <i class="tal"></i>`; a.disabled = false; }
  else { a.textContent = save.coins >= c.price ? `Купить за ${c.price}` : `Нужно ${c.price} монет`; a.disabled = save.coins < c.price; }
  const ti = tryInfo();
  if (ti) {
    if (ti.tal) { a.innerHTML = `${quo(ti.name)} за ${ti.tal} <i class="tal"></i>`; a.disabled = false; }
    else { a.textContent = save.coins >= ti.price ? `${quo(ti.name)} за ${ti.price}` : `${quo(ti.name)}: нужно ${ti.price}`; a.disabled = save.coins < ti.price; }
  }
  a.classList.toggle('try', !!ti);
  $('gTest').classList.toggle('hide', owned || !Platform.hasAds || !!ti);
  // краски за монеты и ливреи за талоны, только у своих машин
  const pc = save.paints[c.id] || [], sc = save.skins[c.id] || [], cur = save.color[c.id] || '';
  $('gPaint').innerHTML = owned ? PAINTS.map(p => {
    const open = !p.id || pc.includes(p.id), sel = !gTry && cur === p.id, tr = gTry && gTry.k === 'paint' && gTry.id === p.id;
    const col = p.id ? PAL[p.id] : PAL[c.id] || PAL.kop;
    return `<button class="sw${sel ? ' sel' : ''}${open ? '' : ' lock'}${tr ? ' try' : ''}" data-paint="${p.id}" title="${p.name}" style="background:${col}">${open ? '' : PAINT_PRICE}</button>`;
  }).join('') : '';
  $('gLiv').innerHTML = owned ? Object.entries(LIVS).map(([k, l]) => {
    const open = sc.includes(k), sel = !gTry && cur === 'L:' + k, tr = gTry && gTry.k === 'liv' && gTry.id === k;
    return `<button class="lv${sel ? ' sel' : ''}${open ? '' : ' lock'}${tr ? ' try' : ''}" data-liv="${k}"><span style="background:${l.css}"></span>${l.name}<br>${tr ? 'примерка' : open ? (sel ? 'стоит' : 'надеть') : l.tal + ' <i class="tal"></i>'}</button>`;
  }).join('') : '';
  $('gLivH').classList.toggle('hide', !owned);
  const row = (kind, u, lv, prices) => {
    const max = lv >= prices.length, price = prices[lv];
    const pips = prices.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
    return `<div class="up"><div>${u.name} <span class="pips">${pips}</span><br><span class="uw">${u.what}</span></div><button class="btn" data-${kind}="${u.id}" ${max || save.coins < price ? 'disabled' : ''}>${max ? 'Макс.' : price}</button></div>`;
  };
  $('gUp').innerHTML = UPS.map(u => row('up', u, save.up[u.id], UP_PRICE)).join('');
  $('gSk').innerHTML = SKILLS.map(u => row('sk', u, sk(u.id), SK_PRICE)).join('');
  const cos = (list, have, cur, attr) => list.map(t => {
    const tr = gTry && gTry.k === attr && gTry.id === t.id, open = have.includes(t.id), sel = !tr && cur === t.id && !(gTry && gTry.k === attr);
    return `<button class="lv${sel ? ' sel' : ''}${open ? '' : ' lock'}${tr ? ' try' : ''}" data-${attr}="${t.id}"><span style="background:${t.css}"></span>${t.name}<br>${tr ? 'примерка' : open ? (sel ? 'стоит' : 'надеть') : t.price}</button>`;
  }).join('');
  $('gTr').innerHTML = cos(TRAILS, save.trails, save.trail, 'tr');
  $('gSm').innerHTML = cos(SMOKES, save.smokes, save.smoke, 'sm');
}
function openGarage(id, tab) { gi = Math.max(0, CARS.findIndex(c => c.id === (id || save.car))); gTry = null; if (tab) gTab = tab; mode = 'garage'; show('garage'); garageUI(); Snd.music(0); }
$('gTabs').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.dataset.tab === gTab) return;
  gTab = t.dataset.tab; gTry = null; garageUI(); $('garage').scrollTop = 0;
});
// примерка: закрытое показываем на машине; второй тап по тому же или кнопка под машиной покупает
function tryOrBuy(k, id) {
  if (gTry && gTry.k === k && gTry.id === id) { buyTry(); return; }
  gTry = { k, id }; Snd.fix(); garageUI();
}
$('garage').addEventListener('click', e => {
  const el = e.target.closest('button'); if (!el || el.id === 'gAct' || el.parentNode.id === 'gTabs') return;
  const ds = el.dataset || {}, c = CARS[gi];
  if (ds.liv) {
    const sc = save.skins[c.id] || [];
    if (!sc.includes(ds.liv)) { tryOrBuy('liv', ds.liv); return; }
    gTry = null; save.color[c.id] = 'L:' + ds.liv; writeSave(true); garageUI(); return;
  }
  if (ds.tr !== undefined || ds.sm !== undefined) {
    const tr = ds.tr !== undefined, id = tr ? ds.tr : ds.sm, have = tr ? save.trails : save.smokes;
    if (!have.includes(id)) { tryOrBuy(tr ? 'tr' : 'sm', id); return; }
    gTry = null; if (tr) save.trail = id; else save.smoke = id;
    writeSave(true); garageUI(); return;
  }
  if (ds.up) { const lv = save.up[ds.up], price = UP_PRICE[lv]; if (lv >= UP_PRICE.length || save.coins < price) return; save.coins -= price; save.up[ds.up]++; }
  else if (ds.sk) { const lv = sk(ds.sk), price = SK_PRICE[lv]; if (lv >= SK_PRICE.length || save.coins < price) return; save.coins -= price; save.sk[ds.sk] = lv + 1; }
  else if (ds.paint !== undefined) {
    const p = ds.paint, pc = save.paints[c.id] || [];
    if (p && !pc.includes(p)) { tryOrBuy('paint', p); return; }
    gTry = null; save.color[c.id] = p;
  }
  else return;
  Snd.fix(); writeSave(true); garageUI();
});
$('gAct').onclick = async () => {
  if (gTry) { buyTry(); return; }
  const c = CARS[gi];
  if (save.cars.includes(c.id)) { save.car = c.id; }
  else if (c.tal) { if (save.tal < c.tal) { noTal(c.tal); return; } save.tal -= c.tal; save.cars.push(c.id); save.car = c.id; Snd.star(); }
  else if (save.coins >= c.price) { save.coins -= c.price; save.cars.push(c.id); save.car = c.id; Snd.star(); if (CARS.every(k => k.tal || save.cars.includes(k.id))) ach('garage'); }
  writeSave(true); garageUI();
};
$('gTest').onclick = async () => { const c = CARS[gi]; if (await rewardAd()) startRun({ car: c.id }); };
$('gPrev').onclick = () => { gi = (gi + CARS.length - 1) % CARS.length; if (gTry && (gTry.k === 'paint' || gTry.k === 'liv')) gTry = null; garageUI(); };
$('gNext').onclick = () => { gi = (gi + 1) % CARS.length; if (gTry && (gTry.k === 'paint' || gTry.k === 'liv')) gTry = null; garageUI(); };
$('gBack').onclick = toMenu;
// не хватает талонов: ведём в магазин
let shopNote = '', shopBack = 'menu';
function noTal(need) { shopNote = `Не хватает ${need - save.tal} талонов`; shopBack = 'garage'; openShop(); }

// ---------- магазин ----------
const freeCoins = () => 100 + 25 * save.lvl;
const FREE_MAX = 10;
function freeLeft() { if (save.freeAds.day !== today()) save.freeAds = { day: today(), n: 0 }; return FREE_MAX - save.freeAds.n; }
function talAdsLeft() { if (save.talAds.day !== today()) save.talAds = { day: today(), n: 0 }; return TAL_ADS - save.talAds.n; }
function shopUI() {
  $('sCoins').textContent = save.coins; $('sTal').textContent = save.tal;
  const owned = tag => save.bought.includes(tag) || (tag === 'NO_ADS' && save.noAds);
  let h = shopNote ? `<p class="snote">${shopNote}</p>` : '';
  h += `<p class="small">Талоны редко попадаются на дорогах, ещё их дают за первый заказ дня${Platform.hasAds ? ' и за рекламу' : ''}. За них в гараже: скорая, трактор, инкассатор, лимузин, танк и ливреи для каждой машины</p>`;
  if (Platform.canPay) {
    h += '<h2>Талоны</h2>';
    for (const s of SHOP) {
      const p = Platform.price(s.tag); if (!p) continue;
      const done = s.once && owned(s.tag);
      h += `<div class="sitem${s.tag === 'STARTER' ? ' hot' : ''}"><div><b>${s.tal ? `<i class="tal"></i> ` : ''}${s.name}</b>${s.tagline ? `<em>${s.tagline}</em>` : ''}<span>${s.what || 'талоны сразу на счёт'}</span></div><button class="btn" data-buy="${s.tag}" ${done ? 'disabled' : ''}>${done ? 'Куплено' : p}</button></div>`;
    }
  }
  if (Platform.hasAds) {
    const left = freeLeft(), tl = talAdsLeft();
    h += '<h2>Бесплатно</h2>';
    h += `<div class="sitem free"><div><b><i class="tal"></i> 1 талон</b><span>за просмотр рекламы · осталось ${tl} из ${TAL_ADS} сегодня</span></div><button class="btn" data-freetal="1" ${tl > 0 ? '' : 'disabled'}>Смотреть</button></div>`;
    h += `<div class="sitem free"><div><b>${freeCoins()} монет</b><span>за просмотр рекламы · осталось ${left} из ${FREE_MAX} сегодня</span></div><button class="btn" data-free="1" ${left > 0 ? '' : 'disabled'}>Смотреть</button></div>`;
  }
  h += '<h2>Обмен</h2>';
  for (let i = 0; i < EXCH.length; i++) { const x = EXCH[i]; h += `<div class="sitem"><div><b>${x.coins.toLocaleString('ru-RU')} монет</b><span>за ${x.tal} талонов</span></div><button class="btn" data-ex="${i}" ${save.tal >= x.tal ? '' : 'disabled'}>${x.tal} <i class="tal"></i></button></div>`; }
  $('sList').innerHTML = h;
}
function openShop() { mode = 'shop'; show('shop'); shopUI(); Snd.music(0); }
// выдача товара; fresh — покупка только что, монеты начисляются; при восстановлении выдаются только постоянные вещи
function grant(tag, fresh) {
  const s = SHOP.find(x => x.tag === tag); if (!s) return;
  if (s.tal) { if (fresh) { save.tal += s.tal; writeSave(true); Platform.consume(tag); shopNote = `+${s.tal} талонов`; } }
  if (tag === 'NO_ADS' || tag === 'STARTER') { save.noAds = true; Platform.sticky(false); }
  if (tag === 'STARTER') { if (!save.cars.includes('six')) save.cars.push('six'); if (fresh && !save.bought.includes('STARTER')) { save.coins += 3000; save.tal += 60; shopNote = 'Набор получен'; } }
  if (s.once && !save.bought.includes(tag)) save.bought.push(tag);
  if (fresh) Snd.star();
  writeSave(true);
  if (mode === 'shop') shopUI(); if (mode === 'garage') garageUI(); if (mode === 'menu') menuUI();
}
$('shop').addEventListener('click', async e => {
  const el = e.target.closest('button'); if (!el) return;
  const ds = el.dataset || {};
  if (ds.free) { if (freeLeft() <= 0 || !(await rewardAd())) return; save.freeAds.n++; save.coins += freeCoins(); Snd.bonus(); writeSave(true); shopNote = `+${freeCoins()} монет`; shopUI(); }
  else if (ds.freetal) { if (talAdsLeft() <= 0 || !(await rewardAd())) return; save.talAds.n++; save.tal++; Snd.star(); writeSave(true); shopNote = '+1 талон'; shopUI(); }
  else if (ds.ex !== undefined) { const x = EXCH[+ds.ex]; if (save.tal < x.tal) return; save.tal -= x.tal; save.coins += x.coins; Snd.bonus(); writeSave(true); shopNote = `+${x.coins} монет`; shopUI(); }
  else if (ds.buy) { if (await Platform.buy(ds.buy)) grant(ds.buy, true); }
});
$('sBack').onclick = () => { shopNote = ''; if (shopBack === 'garage') { shopBack = 'menu'; openGarage(CARS[gi].id); } else toMenu(); };

$('bPlay').onclick = () => { Snd.init(); again(); };
$('bBoost').onclick = async () => { Snd.init(); if (await rewardAd()) startRun({ boost: true }); };
$('bGarage').onclick = () => { Snd.init(); openGarage(); };
$('bShop').onclick = () => { Snd.init(); shopNote = ''; shopBack = 'menu'; openShop(); };
$('oReviveT').onclick = () => revive(true);
$('oTalAd').onclick = async () => { if (run.talAd || !(await rewardAd())) return; run.talAd = true; save.tal += RUN_TAL_AD; writeSave(true); Snd.star(); $('oTalAd').classList.add('hide'); $('oReviveT').classList.toggle('hide', run.revived || save.tal < REVIVE_TAL); };
$('bBoard').onclick = () => Platform.openBoard();
$('bShare').onclick = () => Platform.share();
$('bHelp').onclick = () => { const u = Platform.support; if (u) window.open(u.includes('@') && !u.startsWith('http') ? 'mailto:' + u : u, '_blank'); };
$('bSound').onclick = () => { save.sound = !save.sound; Snd.init(); Snd.on = save.sound; writeSave(); menuUI(); };
$('oRevive').onclick = revive; $('oDouble').onclick = double; $('oAgain').onclick = () => again();
$('oGarage').onclick = () => openGarage(); $('oMenu').onclick = toMenu;
$('oBuy').onclick = () => openGarage(run.car);
$('bPause').onclick = () => setPause(true);
$('pGo').onclick = () => setPause(false);
$('tutSkip').onclick = () => { if (tutActive()) tutEnd(false); };
$('pQuit').onclick =() => { setPause(false); run.over = true; if (run.ride) openRides(); else toMenu(); };
function setPause(v) {
  if (mode !== 'play' && mode !== 'pause') return;
  paused = v; mode = v ? 'pause' : 'play';
  if (v) { show('pause'); Snd.engine(0, false); Snd.siren(0, 0); Snd.screech(0); Snd.music(0); } else { show('hud'); last = performance.now(); Snd.music(run.stars >= 5 ? 3 : run.stars >= 3 ? 2 : 1); }
}
Platform.onPause(v => { Snd.duck(v); if (v && mode === 'play') setPause(true); });
document.addEventListener('visibilitychange', () => { Snd.duck(document.hidden); if (document.hidden && mode === 'play') setPause(true); });

// кнопка «Назад» в приложении: true, если игра сама нашла, куда вернуться
function appBack() {
  const on = id => !$(id).classList.contains('hide');
  if (mode === 'play') setPause(true);
  else if (mode === 'pause') $('pQuit').click();
  else if (on('daily')) show('menu');
  else if (on('garage')) toMenu();
  else if (on('shop')) $('sBack').click();
  else if (on('brief')) openRides();
  else if (on('rend')) openRides();
  else if (on('rides') || on('over')) toMenu();
  else return mode === 'over';
  return true;
}
// управление
addEventListener('keydown', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = true;
  if ((e.code === 'Escape' || e.code === 'KeyP') && (mode === 'play' || mode === 'pause')) setPause(mode === 'play');
  if ((e.code === 'Space' || e.code === 'Enter') && ((mode === 'menu' && !$('menu').classList.contains('hide') && $('daily').classList.contains('hide')) || (mode === 'over' && !$('over').classList.contains('hide')))) { Snd.init(); again(); }
});
addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = false;
});
const ptrs = new Map();
function updTouch() { touch.l = false; touch.r = false; for (const x of ptrs.values()) { if (x < innerWidth / 2) touch.l = true; else touch.r = true; } }
cv.addEventListener('pointerdown', e => { Snd.init(); ptrs.set(e.pointerId, e.clientX); updTouch(); });
cv.addEventListener('pointermove', e => { if (ptrs.has(e.pointerId)) { ptrs.set(e.pointerId, e.clientX); updTouch(); } });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) cv.addEventListener(ev, e => { ptrs.delete(e.pointerId); updTouch(); });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerdown', () => Snd.init(), { once: true });

// превью машины в меню и гараже
function preview(id, canvasId) {
  const c = $(canvasId), pg = c.getContext('2d'); pg.imageSmoothingEnabled = false;
  pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, c.width, c.height);
  const m = carM(id), sc = m.sx > 24 ? 2.7 : m.sx > 17 ? 3.5 : 4, a = time * 0.8;
  pg.fillStyle = 'rgba(0,0,0,0.25)';
  pg.setTransform(sc, 0, 0, sc, 80 + 6, 84 + 4); pg.rotate(a); pg.fillRect(-m.sx / 2, -m.sy / 2, m.sx, m.sy); pg.setTransform(1, 0, 0, 1, 0, 0);
  drawStack(pg, m, 80, 84, a, sc);
}

// превью стиля: машина в заносе по кругу оставляет следы и дым (примерка или своё)
const fxP = { pts: [], smk: [], t: 0 };
function fxPreview() {
  const c = $('gpv'), pg = c.getContext('2d'), W = c.width, H = c.height;
  const dt = Math.min(0.05, Math.max(0, time - fxP.t)); fxP.t = time;
  const tr = gTry && gTry.k === 'tr' ? gTry.id : save.trail, smId = gTry && gTry.k === 'sm' ? gTry.id : save.smoke;
  const smk = smId && SMOKES.find(m => m.id === smId);
  const m = carM(gKey()), sc = m.sx > 24 ? 1.6 : 2, cx = W / 2, cy = H / 2 + 4, r = 40;
  const th = time * 1.7, x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r * 0.8, a = th + Math.PI / 2 + 0.45;
  const co = Math.cos(a), si = Math.sin(a), back = m.sx * 0.32 * sc, side = m.sy * 0.34 * sc;
  const col = trailCol(tr) || '#14161a';
  for (const s of [-1, 1]) fxP.pts.push({ x: x - co * back - si * side * s, y: y - si * back + co * side * s, c: col, t: 3.2 });
  if (tr === 'fire' && Math.random() < 0.5) fxP.smk.push({ x: x - co * back, y: y - si * back, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.3, max: 0.3, col: '#f6dc84', size: 1.5, grow: 0 });
  if (smk && Math.random() < 0.7) fxP.smk.push({ x: x - co * m.sx * 0.5 * sc, y: y - si * m.sx * 0.5 * sc, vx: -co * 14 + (Math.random() - 0.5) * 8, vy: -si * 14 + (Math.random() - 0.5) * 8 - 6, life: 0.9, max: 0.9, col: smk.col[Math.random() < 0.6 ? 0 : 1], size: 2, grow: 5 });
  for (const p of fxP.pts) p.t -= dt; fxP.pts = fxP.pts.filter(p => p.t > 0);
  for (const p of fxP.smk) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } fxP.smk = fxP.smk.filter(p => p.life > 0);
  pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, W, H);
  pg.fillStyle = '#3a3c42'; pg.fillRect(8, 14, W - 16, H - 22);
  pg.fillStyle = '#4a4c52'; pg.fillRect(8, 14, W - 16, 2);
  for (const p of fxP.pts) { pg.globalAlpha = Math.min(0.9, p.t / 1.2); pg.fillStyle = p.c; pg.fillRect(p.x - 1, p.y - 1, 2, 2); }
  pg.globalAlpha = 1;
  pg.fillStyle = 'rgba(0,0,0,0.25)'; pg.setTransform(sc, 0, 0, sc, x + 3, y + 3); pg.rotate(a); pg.fillRect(-m.sx / 2, -m.sy / 2, m.sx, m.sy); pg.setTransform(1, 0, 0, 1, 0, 0);
  drawStack(pg, m, x, y, a, sc);
  for (const p of fxP.smk) { const k = p.life / p.max, s = p.size + p.grow * (1 - k); pg.globalAlpha = Math.min(1, k * 1.4) * 0.8; pg.fillStyle = p.col; pg.fillRect(p.x - s / 2, p.y - 4 - s / 2, s, s); }
  pg.globalAlpha = 1;
}

// ---------- цикл ----------
function frame(now) {
  const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
  if (run) run.wf = Math.max(0, (run.wf || 0) - dt);
  // стоп-кадр: мир стоит, тряска и вспышка идут
  if (stopT > 0) { stopT -= dt; shakeT = Math.max(0, shakeT - dt * 4); }
  else if (mode === 'play' && !paused) update(dt);
  else {
    time += dt; menuCam(dt); shakeT = Math.max(0, shakeT - dt * 12);
    // после аварии игрока дым и обломки ещё медленно летят
    if (mode === 'over' && run && run.overFx > 0) { run.overFx -= dt; fxStep(dt * 0.35); }
  }
  for (const p of pops) p.life -= dt; pops = pops.filter(p => p.life > 0);
  render();
  if (mode === 'menu') preview(carKey(save.car), 'pv');
  if (mode === 'garage') { if (gTab === 'fx') fxPreview(); else { fxP.pts.length = 0; fxP.smk.length = 0; preview(gKey(), 'gpv'); } }
  requestAnimationFrame(frame);
}

(async function boot() {
  await Platform.connect();
  loadSave(); setWinter(season()); ridesBind();
  // покупки с площадки: постоянные выдаём снова (другое устройство), невыданные монеты начисляем
  for (const t of ['STARTER', 'NO_ADS']) if (Platform.has(t)) grant(t, false);
  for (const t of Platform.pending()) grant(t, true);
  SEED = 12345; cam.x = R / 2 + P * 0.5; cam.y = P * 0.5;
  if (adsOn()) await Platform.preloader();
  toMenu();
  Platform.ready();
  requestAnimationFrame(frame);
})();
