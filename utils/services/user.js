// utils/services/user.js —— 身份/账号服务：身份数据以后端为准，本地只做会话级缓存
const storage = require('./storage');
const KEY_IDENTITY = 'identity';
const ROLE_NAMES = ['教师', '家长/学生', '班委/家委', '学校管理员'];

// 统一字段与默认值：缺失字段留空，不再补「林老师/三年级（2）班」这类模拟数据
function normalize(raw) {
  if (!raw || typeof raw !== 'object' || !raw.role) return null;
  if (ROLE_NAMES.indexOf(raw.role) < 0) return null;
  return {
    name: raw.name || '',
    role: raw.role,
    school: raw.school || '',
    className: raw.className || '',
    relation: raw.relation || '',
    createTime: raw.createTime || 0
  };
}
// 读取已保存身份；未选择过 resolve(null)
function getIdentity() {
  return Promise.resolve(normalize(storage.read(KEY_IDENTITY, null)));
}
// 保存/切换身份，patch 只传变化字段
function saveIdentity(patch) {
  const prev = normalize(storage.read(KEY_IDENTITY, null)) || {};
  const identity = normalize(Object.assign({}, prev, patch || {}));
  if (!identity) return Promise.reject(new Error('请选择身份'));
  identity.createTime = prev.createTime || Date.now();
  if (!storage.write(KEY_IDENTITY, identity)) return Promise.reject(new Error('身份保存失败，请重试'));
  return Promise.resolve(identity);
}
function clearIdentity() {
  storage.remove(KEY_IDENTITY);
  return Promise.resolve(true);
}

// 离线兜底：只有当前一个身份
function listIdentities() {
  const id = normalize(storage.read(KEY_IDENTITY, null));
  return Promise.resolve(id ? [Object.assign({ id: 'local', isCurrent: true }, id)] : []);
}

function setCurrentIdentity() {
  return getIdentity();
}

function removeIdentity() {
  return Promise.reject(new Error('当前为离线模式，暂不支持删除身份'));
}

module.exports = { KEY_IDENTITY, ROLE_NAMES, getIdentity, saveIdentity, clearIdentity, listIdentities, setCurrentIdentity, removeIdentity };
try { require('./remote').applyUser(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
