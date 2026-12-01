// utils/services/print-cart.js
// 用于「上传子页面 → 打印列表」和「预览页 → 打印列表」的数据回传。
// 用模块内存而不是 storage，避免留下无用缓存。
let draft = [];
let preview = null;
let result = null;
let batch = null;
let pay = null;

/* ---------- 上传草稿 ---------- */
function push(items) {
  if (!items || !items.length) return;
  draft = draft.concat(items);
}
function take() {
  const out = draft;
  draft = [];
  return out;
}

/* ---------- 预览上下文 ---------- */
function setPreview(item) { preview = item; }
function peekPreview() { return preview; }
function clearPreview() { preview = null; }

/* ---------- 批量设置上下文 ---------- */
function setBatch(b) { batch = b; }
function peekBatch() { return batch; }

/* ---------- 支付上下文 ---------- */
function setPay(p) { pay = p; }
function peekPay() { return pay; }

/* ---------- 预览确认结果 ---------- */
function setResult(r) { result = r; }
function takeResult() {
  const r = result;
  result = null;
  return r;
}

module.exports = {
  push, take,
  setPreview, peekPreview, clearPreview,
  setBatch, peekBatch,
  setPay, peekPay,
  setResult, takeResult
};
