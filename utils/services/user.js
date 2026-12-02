// utils/services/user.js —— 身份/账号服务：当前读本地缓存，接后端时只改这一层，页面不用动
const storage = require('./storage');
const KEY_IDENTITY = 'identity';
const DEFAULT_ACCOUNT = { name: '林老师', role: '教师', school: '向阳实验小学', className: '三年级（2）班' };
const ROLE_NAMES = ['教师', '家长/学生', '班委/家委', '学校管理员'];

// 统一字段与默认值，脏数据直接视为未选择
function normalize(raw) {
  if (!raw || typeof raw !== 'object' || !raw.role) return null;
  return {
    name: raw.name || DEFAULT_ACCOUNT.name,
    role: raw.role,
    school: raw.school || DEFAULT_ACCOUNT.school,
    className: raw.className || DEFAULT_ACCOUNT.className,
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
  if (!identity) return Promise.reject(new Error('请先选择身份'));
  if (ROLE_NAMES.indexOf(identity.role) < 0) return Promise.reject(new Error('身份类型不支持'));
  identity.createTime = prev.createTime || Date.now();
  if (!storage.write(KEY_IDENTITY, identity)) return Promise.reject(new Error('身份保存失败，请重试'));
  return Promise.resolve(identity);
}
function clearIdentity() {
  storage.remove(KEY_IDENTITY);
  return Promise.resolve(true);
}
module.exports = { KEY_IDENTITY, DEFAULT_ACCOUNT, ROLE_NAMES, getIdentity, saveIdentity, clearIdentity };
try { require('./remote').applyUser(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
