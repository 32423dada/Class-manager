// utils/format.js —— 通用格式化：手机号脱敏等
function maskPhone(phone) {
  const s = String(phone || '');
  if (!/^\d{3}\d{4}\d{4}$/.test(s)) return s;
  return s.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2');
}

module.exports = { maskPhone };
