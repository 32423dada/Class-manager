// utils/services/auth.js —— 登录：只认后端。wx.login → auth/login → token
// 后端不可用时直接报错，不再生成前端假身份
const storage = require('./storage');

let cfg = { useRemote: true };
try {
  cfg = require('../../config/index');
} catch (e) {
  cfg = { useRemote: true };
}

let request = null;
try {
  request = require('../request');
} catch (e) {
  request = null;
}

const KEY_UID = 'uid';
const KEY_TOKEN = 'token';
const KEY_CODE = 'loginCode';
const KEY_AT = 'loginAt';
const KEY_DEMO_ID = 'demoId';
// 演示账号固定设备标识：后端按它生成稳定 openid，重登录不会变成新用户
function demoId() {
  let id = storage.read(KEY_DEMO_ID, '');
  if (!id) {
    id = 'defense-demo';
    storage.write(KEY_DEMO_ID, id);
  }
  return id;
}

function getUid() {
  return storage.read(KEY_UID, '');
}

function getToken() {
  return storage.read(KEY_TOKEN, '');
}

function session() {
  return {
    uid: getUid(),
    token: getToken(),
    code: storage.read(KEY_CODE, ''),
    loginAt: storage.read(KEY_AT, 0)
  };
}

function wxCode() {
  return new Promise((resolve, reject) => {
    if (typeof wx.login !== 'function') {
      return reject(new Error('当前环境不支持微信登录'));
    }
    wx.login({
      timeout: 5000,
      success: res => resolve((res && res.code) || ''),
      fail: () => reject(new Error('微信登录失败，请重试'))
    });
  });
}

function loginRemote() {
  return wxCode().then(code => {
    if (!code) throw new Error('微信登录失败，请重试');
    storage.write(KEY_CODE, code);
    return request.post('auth/login', { code: code, demoId: demoId() }, { noAuth: true }).then(data => {
      request.setToken(data.token);
      storage.write(KEY_UID, String(data.user.id));
      storage.write(KEY_AT, Date.now());
      return Object.assign(session(), {
        user: data.user,
        identities: data.identities || [],
        demo: !!data.demo
      });
    });
  });
}

function ensureLogin(force) {
  if (!request) return Promise.reject(new Error('请求模块未加载'));
  if (!force && getToken() && getUid()) {
    return Promise.resolve(session());
  }
  return loginRemote();
}

function refresh() {
  return ensureLogin(true);
}

function logout() {
  storage.remove(KEY_UID);
  storage.remove(KEY_TOKEN);
  storage.remove(KEY_CODE);
  storage.remove(KEY_AT);
  return Promise.resolve(true);
}

module.exports = { ensureLogin, refresh, session, getSession: session, getUid, getToken, logout };
