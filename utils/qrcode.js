// utils/qrcode.js —— 纯本地二维码矩阵生成（Version 1 / 数字模式 / 纠错级别 L）
// 班级口令是 6-11 位数字，足够放入 Version 1；接后端后可换成小程序码。

const SIZE = 21;
const FORMAT_L_MASK0 = 0x77C4;
const EXP = new Array(512);
const LOG = new Array(256);

(function initGF() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11D;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function gfMul(a, b) {
  return a && b ? EXP[LOG[a] + LOG[b]] : 0;
}

function generator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const root = EXP[i];
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, degree) {
  const gen = generator(degree);
  const res = new Array(degree).fill(0);
  data.forEach(byte => {
    const factor = byte ^ res[0];
    res.shift();
    res.push(0);
    for (let i = 0; i < degree; i++) res[i] ^= gfMul(gen[i + 1], factor);
  });
  return res;
}

function codewords(code) {
  const digits = String(code || '').replace(/\D/g, '').slice(0, 41) || '000000';
  const bits = [];
  function push(value, length) {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  }
  push(1, 4);
  push(digits.length, 10);
  for (let i = 0; i < digits.length; i += 3) {
    const part = digits.slice(i, i + 3);
    push(Number(part), part.length === 3 ? 10 : (part.length === 2 ? 7 : 4));
  }
  while (bits.length < 19 * 8) bits.push(0);
  const data = [];
  for (let i = 0; i < 19; i++) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i * 8 + j];
    data.push(byte);
  }
  const pad = [0xEC, 0x11];
  while (data.length < 19) data.push(pad[(data.length - 19 + pad.length) % pad.length]);
  return data.concat(rsEncode(data, 7));
}

function matrix(code) {
  const bytes = codewords(code);
  const modules = [];
  const fixed = [];
  for (let y = 0; y < SIZE; y++) {
    modules.push(new Array(SIZE).fill(0));
    fixed.push(new Array(SIZE).fill(false));
  }
  function set(x, y, dark, isFixed) {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
    modules[y][x] = dark ? 1 : 0;
    if (isFixed) fixed[y][x] = true;
  }

  [[3, 3], [17, 3], [3, 17]].forEach(pos => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        set(pos[0] + dx, pos[1] + dy, dist <= 3 && dist !== 2, true);
      }
    }
  });

  for (let i = 8; i < SIZE - 8; i++) {
    set(i, 6, i % 2 === 0, true);
    set(6, i, i % 2 === 0, true);
  }
  for (let i = 0; i <= 5; i++) set(8, i, false, true);
  set(8, 7, false, true);
  set(8, 8, false, true);
  set(7, 8, false, true);
  for (let i = 9; i <= 14; i++) set(14 - i, 8, false, true);
  for (let i = 0; i <= 7; i++) set(SIZE - 1 - i, 8, false, true);
  for (let i = 8; i <= 14; i++) set(8, SIZE - 15 + i, false, true);
  set(8, SIZE - 8, true, true);

  let bit = 0;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < SIZE; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? SIZE - 1 - vert : vert;
        if (fixed[y][x] || bit >= bytes.length * 8) continue;
        const dark = ((bytes[bit >>> 3] >>> (7 - (bit & 7))) & 1) === 1;
        const mask = (x + y) % 2 === 0;
        modules[y][x] = dark !== mask ? 1 : 0;
        bit++;
      }
    }
  }

  function format(bitIndex, x, y) {
    modules[y][x] = (FORMAT_L_MASK0 >>> bitIndex) & 1;
  }
  for (let i = 0; i <= 5; i++) format(i, 8, i);
  format(6, 8, 7);
  format(7, 8, 8);
  format(8, 7, 8);
  for (let i = 9; i <= 14; i++) format(i, 14 - i, 8);
  for (let i = 0; i <= 7; i++) format(i, SIZE - 1 - i, 8);
  for (let i = 8; i <= 14; i++) format(i, 8, SIZE - 15 + i);

  return modules;
}

module.exports = { SIZE, matrix, codewords };
