const subscription = require('../../utils/services/subscription');

Page({
  data: {
    enabled: false,
    modeText: '本地订阅',
    types: [],
    requesting: false
  },

  onShow() {
    this.load();
  },

  load() {
    return subscription.get().then(state => {
      const types = subscription.TYPES.map(t => Object.assign({}, t, {
        enabled: state.types[t.key] !== false
      }));
      this.setData({
        enabled: state.enabled,
        modeText: state.mode === 'wechat' ? '微信订阅消息' : '本地站内提醒',
        types
      });
    });
  },

  request() {
    if (this.data.requesting) return;
    this.setData({ requesting: true });
    subscription.request().then(state => {
      this.setData({ requesting: false });
      this.load();
      if (state && state.enabled) {
        wx.showToast({ title: state.mode === 'wechat' ? '订阅已开启' : '已开启本地提醒', icon: 'success' });
      } else {
        wx.showToast({ title: '未获得订阅授权，可在设置中重试', icon: 'none' });
      }
    }).catch(() => {
      this.setData({ requesting: false });
      wx.showToast({ title: '开启失败', icon: 'none' });
    });
  },

  toggle(e) {
    const key = e.currentTarget.dataset.key;
    const types = this.data.types.map(t => t.key === key ? Object.assign({}, t, { enabled: e.detail.value }) : t);
    const patch = { types: {} };
    types.forEach(t => { patch.types[t.key] = t.enabled; });
    this.setData({ types });
    subscription.save(patch).catch(() => {});
  },

  testPush() {
    subscription.push('task', {
      title: '订阅测试消息',
      desc: '如果你看到这条消息，说明站内订阅提醒已经生效。',
      from: '班级小管家'
    }).then(res => {
      if (!res.pushed) return wx.showToast({ title: '请先开启订阅', icon: 'none' });
      wx.showToast({ title: '测试消息已发送', icon: 'success' });
    });
  },

  openMessage() {
    wx.navigateTo({ url: '/pages/message/message' });
  }
});
