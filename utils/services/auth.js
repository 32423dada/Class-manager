// utils/services/auth.js —— 登录服务
// 当前无后端：本机生成并复用 uid，同时调用 wx.login 拿 code 留存，
// 换票（code → openid/token）留到接后端时在 signIn 里补一次 POST 即可。
const storage = require('./storage');
const KEY_UID = 'uid';
const KEY_TOKEN = 'token';
const KEY_CODE = 'loginCode';
const KEY_AT = 'loginAt';

function newUid() {
  return 'u-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
}

function newToken(uid) {
  return 'demo-' + String(uid).slice(-6) + '-' + Date.now().toString(36);
}

// 拿微信登录 code：开发者工具/游客模式下可能拿不到，失败不阻塞启动
function fetchCode() {
  return new Promise(resolve => {
    if (typeof wx.login !== 'function') return resolve('');
    wx.login({
      timeout: 5000,
      success: res => {
        const code = (res && res.code) || '';
        if (code) storage.write(KEY_CODE, code);
        resolve(code);
      },
      fail: () => resolve('')
    });
  });
}

// 冷启动/进入页面都可调用：先同步落 uid，再异步补 code
function ensureLogin() {
  let uid = storage.read(KEY_UID, '');
  if (!uid) {
    uid = newUid();
    storage.write(KEY_UID, uid);
  }
  let token = storage.read(KEY_TOKEN, '');
  if (!token) {
    token = newToken(uid);
    storage.write(KEY_TOKEN, token);
  }
  if (!storage.read(KEY_AT, 0)) storage.write(KEY_AT, Date.now());
  return fetchCode().then(code => ({
    uid,
    token,
    code: code || storage.read(KEY_CODE, ''),
    loginAt: storage.read(KEY_AT, 0),
    demo: true
  }));
}

// 主动刷新登录态（重新取 code，token 保持不变）
function refresh() {
  return ensureLogin().then(res => {
    storage.write(KEY_AT, Date.now());
    return Object.assign({}, res, { loginAt: Date.now() });
  });
}

function getSession() {
  const uid = storage.read(KEY_UID, '');
  return {
    uid,
    token: storage.read(KEY_TOKEN, ''),
    code: storage.read(KEY_CODE, ''),
    loginAt: storage.read(KEY_AT, 0),
    demo: !!uid
  };
}

function getUid() {
  return storage.read(KEY_UID, '');
}

function logout() {
  storage.remove(KEY_UID);
  storage.remove(KEY_TOKEN);
  storage.remove(KEY_CODE);
  storage.remove(KEY_AT);
  return Promise.resolve(true);
}

module.exports = { ensureLogin, refresh, getSession, getUid, logout };
