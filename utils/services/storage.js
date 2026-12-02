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
// 清空本应用写入的缓存（注销账号用），不动其他小程序/微信自身的数据
function clearAll() {
  try {
    const info = typeof wx.getStorageInfoSync === 'function' ? wx.getStorageInfoSync() : { keys: [] };
    (info.keys || []).forEach(k => {
      if (k.indexOf(PREFIX) === 0) wx.removeStorageSync(k);
    });
    return true;
  } catch (e) {
    console.warn('[storage] 清空失败', e);
    return false;
  }
}
module.exports = { PREFIX, read, write, remove, clearAll };
