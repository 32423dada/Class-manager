// utils/services/subscription.js —— 订阅消息：授权、类型开关与站内推送
const storage = require('./storage');
const message = require('./message');

const KEY = 'subscription';
const TYPES = [
  { key: 'task', name: '作业提醒', tmplId: '' },
  { key: 'notice', name: '通知提醒', tmplId: '' },
  { key: 'checkin', name: '打卡提醒', tmplId: '' },
  { key: 'score', name: '成绩提醒', tmplId: '' }
];

function defaults() {
  return {
    enabled: false,
    mode: 'local',
    types: { task: true, notice: true, checkin: true, score: true },
    authorizedAt: 0
  };
}

function get() {
  const v = storage.read(KEY, null);
  if (!v || typeof v !== 'object') return Promise.resolve(defaults());
  const d = defaults();
  return Promise.resolve(Object.assign(d, v, { types: Object.assign(d.types, v.types || {}) }));
}

function save(patch) {
  return get().then(cur => {
    const next = Object.assign({}, cur, patch || {}, {
      types: Object.assign({}, cur.types, (patch && patch.types) || {})
    });
    storage.write(KEY, next);
    return next;
  });
}

function request() {
  return get().then(cur => {
    const ids = TYPES.filter(t => t.tmplId && cur.types[t.key] !== false).map(t => t.tmplId);
    if (!ids.length || typeof wx.requestSubscribeMessage !== 'function') {
      return save({ enabled: true, mode: 'local', authorizedAt: Date.now() });
    }
    return new Promise(resolve => {
      wx.requestSubscribeMessage({
        tmplIds: ids,
        success: res => {
          const types = Object.assign({}, cur.types);
          let accepted = 0;
          TYPES.forEach(t => {
            if (!t.tmplId) return;
            const ok = res && res[t.tmplId] === 'accept';
            types[t.key] = ok;
            if (ok) accepted++;
          });
          save({ enabled: accepted > 0, mode: accepted > 0 ? 'wechat' : 'local', types, authorizedAt: Date.now() })
            .then(next => resolve(Object.assign({ accepted }, next)));
        },
        fail: () => {
          save({ enabled: true, mode: 'local', authorizedAt: Date.now() }).then(next => resolve(next));
        }
      });
    });
  });
}

function push(type, payload) {
  return get().then(cur => {
    if (!cur.enabled || cur.types[type] === false) return { pushed: false };
    const p = payload || {};
    return message.add({
      type: type === 'notice' ? 'notice' : (type === 'system' ? 'system' : 'task'),
      title: p.title || '新消息',
      desc: p.desc || '',
      from: p.from || '班级小管家'
    }).then(item => ({ pushed: true, item }));
  });
}

module.exports = { TYPES, get, save, request, push };
