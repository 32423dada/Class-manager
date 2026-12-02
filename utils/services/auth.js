// utils/services/auth.js —— 登录：真实走 wx.login + 后端 auth/login，失败时回落到本机身份
// 注意：config/request 用 try 包裹，避免开发者工具未索引到新文件时整包启动失败
const storage = require('./storage');

let cfg = { useRemote: false };
try {
  cfg = require('../../config/index');
} catch (e) {
  cfg = { useRemote: false };
}

let request = null;
try {
  request = require('../request');
} catch (e) {
  request = null;
}

const KEY_UID = 'uid';
const KEY_TOKEN = 'token';
const KEY_DEMO = 'loginDemo';
const KEY_CODE = 'loginCode';
const KEY_AT = 'loginAt';

let triedRealLogin = false;
// 后端不可达时的冷却时间，避免每次调用都重试登录
let remoteDownUntil = 0;

function getUid() {
  return storage.read(KEY_UID, '');
}

function getToken() {
  return storage.read(KEY_TOKEN, '');
}

// 本机兜底令牌不是真 JWT，后端一定返回 401
function isLocalToken() {
  const t = getToken();
  return !t || t.indexOf('local-') === 0;
}

function newUid() {
  return 'u-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
}

function session() {
  return {
    uid: getUid(),
    token: getToken(),
    code: storage.read(KEY_CODE, ''),
    loginAt: storage.read(KEY_AT, 0),
    demo: !!storage.read(KEY_DEMO, 0)
  };
}

function wxCode() {
  return new Promise(resolve => {
    if (typeof wx.login !== 'function') return resolve('');
    wx.login({
      timeout: 5000,
      success: res => resolve((res && res.code) || ''),
      fail: () => resolve('')
    });
  });
}

// 后端不可用时的本机登录，保证离线也能打开
function localLogin() {
  let uid = getUid();
  if (!uid) {
    uid = newUid();
    storage.write(KEY_UID, uid);
  }
  if (!getToken()) storage.write(KEY_TOKEN, 'local-' + String(uid).slice(-6));
  storage.write(KEY_DEMO, 1);
  storage.write(KEY_AT, Date.now());
  return Promise.resolve(session());
}

function loginRemote() {
  return wxCode().then(code => {
    if (code) storage.write(KEY_CODE, code);
    if (!code) return localLogin();
    return request.post('auth/login', { code: code }, { noAuth: true }).then(data => {
      request.setToken(data.token);
      storage.write(KEY_UID, String(data.user.id));
      storage.write(KEY_DEMO, data.demo ? 1 : 0);
      storage.write(KEY_AT, Date.now());
      return Object.assign(session(), {
        user: data.user,
        identities: data.identities || [],
        demo: !!data.demo
      });
    }).catch(err => {
      if (err && err.network) {
        remoteDownUntil = Date.now() + 30000;
        return localLogin();
      }
      throw err;
    });
  });
}

function ensureLogin(force) {
  if (!cfg.useRemote || !request) return localLogin();

  // 后端刚失败过，冷却期内不再重复登录
  if (!force && Date.now() < remoteDownUntil) return Promise.resolve(session());

  // 只有真 token 才算有效会话，local- 兜底令牌必须重新走后端登录
  const hasSession = !!(getUid() && !isLocalToken());
  const isDemo = !!storage.read(KEY_DEMO, 0);
  if (!force && hasSession && !(isDemo && !triedRealLogin)) {
    return Promise.resolve(session());
  }
  triedRealLogin = true;
  return loginRemote();
}

function refresh() {
  return ensureLogin(true);
}

function logout() {
  storage.remove(KEY_UID);
  storage.remove(KEY_TOKEN);
  storage.remove(KEY_DEMO);
  storage.remove(KEY_CODE);
  storage.remove(KEY_AT);
  return Promise.resolve(true);
}

module.exports = { ensureLogin, refresh, session, getSession: session, getUid, getToken, logout };
