// utils/services/message.js —— 站内消息：数据以后端为准，本地只保留会话缓存，不再种演示数据
const storage = require('./storage');
const KEY = 'messages';

function list() {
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
      if (n > 0) wx.setTabBarBadge({ index: 0, text: n > 99 ? '99+' : String(n) });
      else if (typeof wx.removeTabBarBadge === 'function') wx.removeTabBarBadge({ index: 0 });
    } catch (e) {}
    return n;
  }).catch(() => 0);
}

function markRead(id) {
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
  const arr = storage.read(KEY, []);
  const now = Date.now();
  arr.forEach(x => { if (!x.readAt) x.readAt = now; });
  storage.write(KEY, arr);
  syncTabBadge();
  return Promise.resolve(true);
}

function add(payload) {
  const p = payload || {};
  const arr = storage.read(KEY, []);
  const item = {
    id: 'm-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    type: p.type || 'task',
    title: p.title || '',
    desc: p.desc || '',
    from: p.from || '',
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
