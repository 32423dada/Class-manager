// utils/services/auth.js —— 登录服务
// 当前为本地模拟登录：生成并复用本机用户 id。
// 接后端后把 ensureLogin 换成：wx.login → code → POST /auth/login → token。
const storage = require('./storage');
const KEY_UID = 'uid';
const KEY_TOKEN = 'token';

function newUid() {
  return 'u-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
}

function ensureLogin() {
  let uid = storage.read(KEY_UID, '');
  if (!uid) {
    uid = newUid();
    storage.write(KEY_UID, uid);
  }
  return Promise.resolve({
    uid,
    token: storage.read(KEY_TOKEN, ''),
    demo: !storage.read(KEY_TOKEN, '')
  });
}

function getUid() {
  return storage.read(KEY_UID, '');
}

function logout() {
  storage.remove(KEY_UID);
  storage.remove(KEY_TOKEN);
  return Promise.resolve(true);
}

module.exports = { ensureLogin, getUid, logout };
