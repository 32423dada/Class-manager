// utils/services/message.js —— 站内消息：首次读取时种入演示消息
const storage = require('./storage');
const KEY = 'messages';
const KEY_SEEDED = 'messagesSeeded';

const SEED = [
  { id: 'm1', type: 'task', title: '数学练习册第 32 页', desc: '请在今天 20:00 前提交作业，完成后拍照上传。', from: '三年级（2）班 · 林老师', time: '14:20', createdAt: Date.now() - 3600 * 1000, readAt: 0 },
  { id: 'm2', type: 'notice', title: '关于周五班会的通知', desc: '本周五下午召开主题班会，请同学们准时参加。', from: '三年级（2）班 · 林老师', time: '10:05', createdAt: Date.now() - 5 * 3600 * 1000, readAt: 0 },
  { id: 'm3', type: 'task', title: '英语 Unit 4 单词跟读', desc: '完成单词跟读并提交录音。', from: '三年级（2）班 · 林老师', time: '昨天', createdAt: Date.now() - 26 * 3600 * 1000, readAt: Date.now() - 20 * 3600 * 1000 },
  { id: 'm4', type: 'system', title: '欢迎使用班级小管家', desc: '这里将集中展示作业、通知和班级动态。', from: '系统消息', time: '周一', createdAt: Date.now() - 3 * 86400 * 1000, readAt: Date.now() - 3 * 86400 * 1000 }
];

function ensureSeed() {
  if (storage.read(KEY_SEEDED, 0)) return;
  storage.write(KEY, SEED);
  storage.write(KEY_SEEDED, 1);
}

function list() {
  ensureSeed();
  return Promise.resolve(storage.read(KEY, []).map(x => Object.assign({}, x, { read: !!x.readAt })));
}

function get(id) {
  return list().then(arr => arr.find(x => x.id === id) || null);
}

function unreadCount() {
  return list().then(arr => arr.filter(x => !x.read).length);
}

function syncTabBadge() {
  return unreadCount().then(n => {
    if (typeof wx.setTabBarBadge !== 'function') return n;
    try {
      if (n > 0) wx.setTabBarBadge({ index: 3, text: n > 99 ? '99+' : String(n) });
      else if (typeof wx.removeTabBarBadge === 'function') wx.removeTabBarBadge({ index: 3 });
    } catch (e) {}
    return n;
  }).catch(() => 0);
}

function markRead(id) {
  ensureSeed();
  const arr = storage.read(KEY, []);
  const item = arr.find(x => x.id === id);
  if (item && !item.readAt) {
    item.readAt = Date.now();
    storage.write(KEY, arr);
  }
  syncTabBadge();
  return Promise.resolve(true);
}

function markAll() {
  ensureSeed();
  const arr = storage.read(KEY, []);
  const now = Date.now();
  arr.forEach(x => { if (!x.readAt) x.readAt = now; });
  storage.write(KEY, arr);
  syncTabBadge();
  return Promise.resolve(true);
}

function add(payload) {
  ensureSeed();
  const p = payload || {};
  const arr = storage.read(KEY, []);
  const item = {
    id: 'm-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    type: p.type || 'task',
    title: p.title || '新消息',
    desc: p.desc || '',
    from: p.from || '系统消息',
    time: '刚刚',
    createdAt: Date.now(),
    readAt: 0
  };
  arr.unshift(item);
  storage.write(KEY, arr);
  syncTabBadge();
  return Promise.resolve(item);
}

module.exports = { list, get, unreadCount, markRead, markAll, add, syncTabBadge };
try { require('./remote').applyMessage(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
