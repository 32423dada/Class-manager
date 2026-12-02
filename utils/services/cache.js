// utils/services/cache.js —— 临时缓存统计与清理
const storage = require('./storage');

const TEMP_KEYS = ['printCart', 'printDraft', 'ocrDraft', 'ocrResult', 'translateDraft', 'searchHistory', 'recentTools', 'feedbackDraft', 'homeworkDraft'];
const TEMP_RE = /(temp|draft|cache|history|recent)/i;

function info() {
  try {
    const data = typeof wx.getStorageInfoSync === 'function' ? wx.getStorageInfoSync() : {};
    const keys = (data.keys || []).filter(k => k.indexOf(storage.PREFIX) === 0);
    return {
      size: data.currentSize || 0,
      count: keys.length,
      text: (data.currentSize || 0) + ' KB · ' + keys.length + ' 项'
    };
  } catch (e) {
    return { size: 0, count: 0, text: '0 KB' };
  }
}

function clearTemporary() {
  let removed = 0;
  try {
    const data = typeof wx.getStorageInfoSync === 'function' ? wx.getStorageInfoSync() : {};
    (data.keys || []).forEach(k => {
      if (k.indexOf(storage.PREFIX) !== 0) return;
      const name = k.slice(storage.PREFIX.length);
      if (TEMP_KEYS.indexOf(name) > -1 || TEMP_RE.test(name)) {
        wx.removeStorageSync(k);
        removed++;
      }
    });
    return { removed, info: info() };
  } catch (e) {
    return { removed, info: info() };
  }
}

module.exports = { info, clearTemporary };
