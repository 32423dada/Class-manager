const storage = require('../../utils/services/storage');

const KEY = 'widgetPrefs';

Page({
  data: {
    platform: '微信',
    prefs: { homework: true, notice: true, checkin: true, score: true },
    items: [
      { key: 'homework', name: '作业截止' },
      { key: 'notice', name: '班级通知' },
      { key: 'checkin', name: '每日打卡' },
      { key: 'score', name: '成绩发布' }
    ]
  },

  onLoad() {
    let platform = '微信';
    try {
      const info = wx.getSystemInfoSync ? wx.getSystemInfoSync() : {};
      platform = info.platform || '微信';
    } catch (e) {}
    const saved = storage.read(KEY, null) || {};
    this.setData({
      platform,
      prefs: Object.assign({ homework: true, notice: true, checkin: true, score: true }, saved)
    });
  },

  toggle(e) {
    const key = e.currentTarget.dataset.key;
    const prefs = Object.assign({}, this.data.prefs, { [key]: e.detail.value });
    this.setData({ prefs });
    storage.write(KEY, prefs);
  },

  copyGuide() {
    const text = '班级小管家桌面入口：安卓在微信中打开小程序，点右上角「···」选择「添加到桌面」；iPhone 可在微信「我的小程序」中下拉快速打开。';
    wx.setClipboardData({
      data: text,
      success: () => wx.showToast({ title: '操作说明已复制', icon: 'none' })
    });
  }
});
