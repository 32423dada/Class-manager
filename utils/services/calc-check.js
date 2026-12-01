// utils/services/calc-check.js
// 口算检查：解析算式 → 计算 → 判断对错
// 支持 + - × ÷ * /、括号、小数、全角符号，例如：
//   12+8=20      48÷6=7      6×(3+4)=42

function normalize(line) {
  return String(line)
    .replace(/[×xX＊✕✖]/g, '*')
    .replace(/[÷／]/g, '/')
    .replace(/[＋]/g, '+')
    .replace(/[－—–−ー]/g, '-')
    .replace(/[＝]/g, '=')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[。，,、；;]/g, '')
    .replace(/\s+/g, '');
}

// 递归下降解析，避免 eval 的安全和兼容问题
function evalExpr(expr) {
  let i = 0;

  function parseExpr() {
    let v = parseTerm();
    for (;;) {
      const c = expr[i];
      if (c === '+') { i++; v += parseTerm(); }
      else if (c === '-') { i++; v -= parseTerm(); }
      else return v;
    }
  }

  function parseTerm() {
    let v = parseFactor();
    for (;;) {
      const c = expr[i];
      if (c === '*') { i++; v *= parseFactor(); }
      else if (c === '/') {
        i++;
        const d = parseFactor();
        if (d === 0) throw new Error('除数为 0');
        v /= d;
      } else return v;
    }
  }

  function parseFactor() {
    const c = expr[i];
    if (c === '(') {
      i++;
      const v = parseExpr();
      if (expr[i] === ')') i++;
      return v;
    }
    if (c === '-') { i++; return -parseFactor(); }
    if (c === '+') { i++; return parseFactor(); }

    const start = i;
    while (i < expr.length && /[0-9.]/.test(expr[i])) i++;
    if (start === i) throw new Error('无法解析');
    const num = parseFloat(expr.slice(start, i));
    if (isNaN(num)) throw new Error('无法解析');
    return num;
  }

  if (!expr) throw new Error('空算式');
  const v = parseExpr();
  if (i !== expr.length) throw new Error('无法解析');
  return v;
}

function fmt(n) {
  return Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : String(Number(n.toFixed(4)));
}

/**
 * 检查一行。有等号 → 判断对错；没等号 → 当作计算题直接给答案
 */
function checkLine(raw) {
  const line = String(raw || '').trim();
  const s = normalize(line);

  if (!s) return { raw: line, ok: false, error: true, display: line + '  ⚠ 空行' };

  const parts = s.split('=');

  // 没有等号：计算题，直接算答案
  if (parts.length === 1) {
    try {
      const v = evalExpr(s);
      return {
        raw: line,
        ok: true,
        computed: true,
        error: false,
        correct: fmt(v),
        display: line + ' = ' + fmt(v)
      };
    } catch (e) {
      return { raw: line, ok: false, error: true, display: line + '  ⚠ ' + e.message };
    }
  }

  // 有等号：判断对错
  if (parts.length !== 2) {
    return { raw: line, ok: false, error: true, display: line + '  ⚠ 等号太多，无法判断' };
  }

  try {
    const answer = evalExpr(parts[0]);
    const claimed = evalExpr(parts[1]);
    const ok = Math.abs(answer - claimed) < 1e-9;

    return {
      raw: line,
      ok,
      computed: false,
      error: false,
      correct: fmt(answer),
      claimed: fmt(claimed),
      display: ok
        ? line + '  ✓'
        : line + '  ✗ 正确答案 ' + fmt(answer)
    };
  } catch (e) {
    return { raw: line, ok: false, error: true, display: line + '  ⚠ ' + e.message };
  }
}

/**
 * 批量检查
 */
function checkText(text) {
  const rows = String(text || '')
    .split(/\r?\n/)
    .map(s => s.trim())
    .filter(Boolean);

  const results = rows.map(checkLine);
  const computed = results.filter(r => r.computed).length;
  const right = results.filter(r => r.ok && !r.computed).length;
  const wrong = results.filter(r => !r.ok && !r.error).length;
  const invalid = results.filter(r => r.error).length;

  return {
    results,
    stats: { total: results.length, right, wrong, computed, invalid }
  };
}

/* =========================================================
   粘贴解析：从一大段文字里提取算式
   ========================================================= */

// 行首序号：1. / 1、/ (1) / （1） / 第1题
const PREFIX_RE = /^\s*(?:第\s*\d+\s*题[、.：:]?|[(（]\s*\d+\s*[)）]|\d+\s*[.、)）:：])\s*/;

// 对错标记：（）里的 √ × ✓ ✗，以及行尾单独的 √ ✓ ✗
const MARK_RE = /[（(]\s*[√✓✗✘×]\s*[)）]|(?:^|\s)[√✓✗✘](?:\s|$)/g;

// 一行里的算式片段：允许括号、数字、小数点、运算符，中间可夹空格
const EQUATION_RE = /[(（]?[-+]?\d[\d.]*(?:\s*[-+*\/×÷]\s*[(（]?[-+]?\d[\d.]*[)）]?)*[)）]?\s*(?:=|＝)\s*[-+]?\d[\d.]*/g;

// 只有运算没有等号的片段
const EXPR_RE = /[(（]?[-+]?\d[\d.]*(?:\s*[-+*\/×÷]\s*[(（]?[-+]?\d[\d.]*[)）]?)*[)）]?/g;

function toHalfWidth(str) {
  return String(str)
    .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[×✕✖]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[＋]/g, '+')
    .replace(/[－—–−ー]/g, '-')
    .replace(/[＝]/g, '=')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[．]/g, '.');
}

// 微信「提取文字」经常把一道题拆成多行：
//   12 + 8
//   = 20
// 这里把「以运算符结尾」和「以 = 开头」的行接到上一行
function mergeBrokenLines(text) {
  const lines = String(text).split(/\r?\n/);
  const out = [];

  for (let i = 0; i < lines.length; i++) {
    let cur = lines[i].trim();
    if (!cur) continue;

    while (i + 1 < lines.length) {
      const next = lines[i + 1].trim();
      if (!next) break;

      const endWithOp = /[+\-*\/=]$/.test(cur);
      const nextStartsEq = /^=/.test(next);
      const curNoEq = cur.indexOf('=') < 0;

      if (endWithOp || (curNoEq && nextStartsEq)) {
        cur = cur + next;
        i++;
      } else {
        break;
      }
    }
    out.push(cur);
  }
  return out;
}

/**
 * 从任意文本中提取算式
 * - 优先取带等号的（可判对错）
 * - 没有等号但含运算符的，当作计算题
 * - 自动清理序号、对错标记、多余空格、全角符号、断行
 */
function extractEquations(input) {
  if (!input) return [];

  let raw = toHalfWidth(input);
  raw = raw.replace(MARK_RE, ' ');          // 去掉 √ × 这类批改标记
  raw = raw.replace(/[（(]\s*[)）]/g, ' ');  // 去掉空括号
  raw = mergeBrokenLines(raw).join('\n');

  const out = [];
  const seen = {};

  function push(s) {
    const t = String(s).replace(/\s+/g, '').trim();
    if (!t) return;
    if (!/\d/.test(t)) return;
    if (seen[t]) return;
    seen[t] = 1;
    out.push(t);
  }

  const segments = raw
    .split(/[\r\n；;。！!？?]+/)
    .map(s => s.replace(PREFIX_RE, '').trim())
    .filter(Boolean);

  segments.forEach(seg => {
    const eqs = seg.match(EQUATION_RE) || [];
    if (eqs.length) {
      eqs.forEach(push);
      return;
    }
    const exprs = (seg.match(EXPR_RE) || []).filter(s => /[-+*\/]/.test(s));
    exprs.forEach(push);
  });

  return out;
}

module.exports = { normalize, evalExpr, checkLine, checkText, extractEquations, fmt };
