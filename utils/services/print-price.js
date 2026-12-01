// utils/services/print-price.js —— 打印计价（单一来源，打印设置和支付页共用）
const SIZE_PRICE = { A1: 0.20, A2: 0.12, A3: 0.07 };
const COLOR_FACTOR = { '黑白': 1, '标准彩印': 1.8 };
const PAPER_FACTOR = { '普通纸': 1, '高端纸': 1.7, '护眼纸': 1.4 };
const BIND_PRICE = { '不装订': 0, '订书钉': 0.5, '胶装': 3, '骑马钉': 1, '圈装': 2 };

/**
 * 单个文件的打印费
 * @param {object} settings 打印设置（可能为空）
 * @param {number} pages    页数
 */
function priceOf(settings, pages) {
  const s = settings || {};
  const size = SIZE_PRICE[s.size] !== undefined ? SIZE_PRICE[s.size] : SIZE_PRICE.A3;
  const color = COLOR_FACTOR[s.color] || 1;
  const paper = PAPER_FACTOR[s.paper] || 1;
  const bind = BIND_PRICE[s.bind] || 0;
  const copies = s.copies || 1;
  const p = pages || 1;
  return Number(((p * size * color * paper + bind) * copies).toFixed(2));
}

module.exports = { SIZE_PRICE, COLOR_FACTOR, PAPER_FACTOR, BIND_PRICE, priceOf };
