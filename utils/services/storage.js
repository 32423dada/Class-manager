// utils/services/storage.js —— 本地缓存统一出口，页面不直接调用 wx.setStorageSync
const PREFIX = 'xgj_';
function read(key, fallback) {
  try {
    const v = wx.getStorageSync(PREFIX + key);
    return (v === '' || v === null || v === undefined) ? fallback : v;
  } catch (e) {
    console.warn('[storage] 读取失败', key, e);
    return fallback;
  }
}
function write(key, value) {
  try {
    wx.setStorageSync(PREFIX + key, value);
    return true;
  } catch (e) {
    console.warn('[storage] 写入失败', key, e);
    return false;
  }
}
function remove(key) {
  try {
    wx.removeStorageSync(PREFIX + key);
  } catch (e) {
    console.warn('[storage] 删除失败', key, e);
  }
}
module.exports = { read, write, remove };
