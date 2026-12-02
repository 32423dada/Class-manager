const messageService = require('../../utils/services/message');
const subscription = require('../../utils/services/subscription');

const ICONS = { task: '📝', notice: '📢', system: '🔔' };
const KINDS = { task: 'task', notice: 'notice', system: 'system' };

function decorate(m) {
  return {
    id: m.id,
    type: m.type,
    kind: KINDS[m.type] || 'task',
    icon: ICONS[m.type] || '🔔',
    title: m.title || '',
    desc: m.desc || '',
    from: m.from || '',
    time: m.time || '',
    unread: !m.read
  };
}

Page({
  data: { tab: 'all', all: [], shown: [], unread: 0, subEnabled: false },
  onShow() {
    this.load();
    subscription.get().then(s => this.setData({ subEnabled: !!s.enabled })).catch(() => {});
    messageService.syncTabBadge();
  },
  load() {
    return messageService.list().then(list => {
      const all = (list || []).map(decorate);
      this.setData({
        all,
        shown: this.filter(this.data.tab, all),
        unread: all.filter(x => x.unread).length
      });
      messageService.syncTabBadge();
    }).catch(() => {});
  },
  openSubscription() {
    wx.navigateTo({ url: '/pages/subscription-settings/subscription-settings' });
  },
  filter(tab, all) {
    return tab === 'all' ? all : all.filter(x => x.type === tab);
  },
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ tab, shown: this.filter(tab, this.data.all) });
  },
  markAll() {
    if (!this.data.unread) return wx.showToast({ title: '没有未读消息', icon: 'none' });
    messageService.markAll().then(() => this.load()).then(() => {
      wx.showToast({ title: '已全部标记为已读', icon: 'success' });
    });
  },
  openMsg(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: '/pages/message-detail/message-detail?id=' + id });
  }
});
