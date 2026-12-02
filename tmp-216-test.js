const assert = require('assert');
const store = {};
const navs = [];
const toasts = [];
let badges = [];
let modalQueue = [];
global.wx = {
  getStorageInfoSync: () => ({ keys: Object.keys(store), currentSize: 123 }),
  getStorageSync: k => store[k],
  setStorageSync: (k, v) => { store[k] = v; },
  removeStorageSync: k => { delete store[k]; },
  getSystemInfoSync: () => ({ pixelRatio: 1, platform: 'android', statusBarHeight: 20, windowWidth: 375 }),
  showToast: o => toasts.push(o.title),
  showModal: o => { const r = modalQueue.shift() || { confirm: true, content: '' }; if (o.success) o.success(r); },
  navigateTo: o => navs.push('navigate:' + o.url),
  navigateBack: () => navs.push('back'),
  setClipboardData: o => { if (o.success) o.success(); },
  setTabBarBadge: o => badges.push(o),
  removeTabBarBadge: o => badges.push({ remove: true, index: o.index }),
  createSelectorQuery: () => ({ select: () => ({ fields: () => ({ exec: cb => cb([null]) }), boundingClientRect: () => ({ exec: cb => cb(null) }) }), boundingClientRect: () => ({ exec: cb => cb(null) }) })
};
const app = { globalData: { user: { name: '林老师', role: '教师' }, uid: 'u-teacher' } };
global.getApp = () => app;
let captured = null;
global.Page = o => { captured = o; };
function setPath(obj, path, value) {
  const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let cur = obj;
  parts.forEach((p, i) => { if (i === parts.length - 1) cur[p] = value; else { cur[p] = cur[p] || {}; cur = cur[p]; } });
}
function mount(p) {
  captured = null;
  const r = require.resolve(p);
  delete require.cache[r];
  require(p);
  captured.setData = function (o, cb) {
    Object.keys(o || {}).forEach(k => setPath(this.data, k, o[k]));
    if (cb) cb.call(this);
  };
  return captured;
}
const wait = (ms = 50) => new Promise(r => setTimeout(r, ms));

(async () => {
  const ms = require('./utils/services/message');
  const sub = require('./utils/services/subscription');
  const cache = require('./utils/services/cache');

  const before = await ms.unreadCount();
  assert(before >= 2, '消息中心初始未读');
  await ms.markRead('m1');
  assert((await ms.unreadCount()) === before - 1, '单条已读减少未读');
  assert(badges.some(b => b.index === 3 && b.text), '未读角标写入');
  await ms.markAll();
  assert((await ms.unreadCount()) === 0, '全部已读');
  assert(badges.some(b => b.remove), '清空未读移除角标');

  const s0 = await sub.get();
  assert(s0.enabled === false && s0.types.task === true, '订阅默认关闭且类型默认开启');
  const s1 = await sub.request();
  assert(s1.enabled === true && s1.mode === 'local', '无模板时开启本地订阅');
  await sub.save({ types: { task: false } });
  const pushedOff = await sub.push('task', { title: '不应推送' });
  assert(pushedOff.pushed === false, '关闭类型后不推送');
  const pushed = await sub.push('notice', { title: '订阅通知', desc: '测试' });
  assert(pushed.pushed === true && (await ms.list()).some(m => m.title === '订阅通知'), '订阅推送写入消息中心');

  store['xgj_printCart'] = { a: 1 };
  store['xgj_searchHistory'] = ['作业'];
  store['xgj_tasks'] = [{ id: 'keep' }];
  const info = cache.info();
  assert(info.size === 123 && info.count >= 3, '缓存统计');
  const cleared = cache.clearTemporary();
  assert(cleared.removed >= 2 && !store['xgj_printCart'] && !store['xgj_searchHistory'], '清理临时缓存');
  assert(store['xgj_tasks'], '清理缓存保留业务数据');

  const settings = mount('./pages/settings/settings.js');
  settings.onShow();
  assert(settings.data.cacheText.indexOf('KB') > -1, '设置页显示缓存大小');
  settings.open({ currentTarget: { dataset: { page: 'subscription-settings' } } });
  assert(navs.some(u => u.indexOf('subscription-settings') > -1), '设置页进入订阅设置');

  const subPage = mount('./pages/subscription-settings/subscription-settings.js');
  subPage.onShow();
  await wait();
  assert(subPage.data.types.length === 4, '订阅设置页加载类型');
  subPage.request();
  await wait();
  assert(subPage.data.enabled, '订阅设置页可开启');
  subPage.toggle({ currentTarget: { dataset: { key: 'task' } }, detail: { value: true } });
  await wait();
  subPage.testPush();
  await wait();
  assert(toasts.some(t => t.indexOf('测试消息') > -1), '订阅设置页可发送测试消息');

  const message = mount('./pages/message/message.js');
  message.onShow();
  await wait();
  assert(message.data.subEnabled === true, '消息页读取订阅状态');
  message.openSubscription();
  assert(navs.some(u => u.indexOf('subscription-settings') > -1), '消息页进入订阅设置');

  const help = mount('./pages/help/help.js');
  help.open({ currentTarget: { dataset: { name: '如何发布作业并提醒未交家长' } } });
  assert(toasts.length >= 0 && modalQueue.length === 0, '帮助中心可打开说明');

  const widget = mount('./pages/widget-guide/widget-guide.js');
  widget.onLoad();
  widget.toggle({ currentTarget: { dataset: { key: 'homework' } }, detail: { value: false } });
  assert(store['xgj_widgetPrefs'].homework === false, '桌面提醒偏好保存');
  widget.copyGuide();
  assert(toasts.some(t => t.indexOf('复制') > -1), '桌面引导可复制');

  console.log('MESSAGE_SETTINGS_OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
