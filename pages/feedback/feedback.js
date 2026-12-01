// pages/feedback/feedback.js 意见反馈
const { getNav } = require('../../utils/nav');
const storage = require('../../utils/services/storage');

Page({
  data: {
    statusBarHeight: 20,
    navHeight: 44,
    content: '',
    phone: '',
    submitting: false
  },

  onLoad() {
    const { statusBarHeight, navHeight } = getNav();
    this.setData({ statusBarHeight, navHeight });
  },

  onContent(e) {
    this.setData({ content: e.detail.value });
  },

  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },

  goBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) wx.navigateBack();
    else wx.reLaunch({ url: '/pages/help/help' });
  },

  submit() {
    const content = (this.data.content || '').trim();
    if (!content) {
      wx.showToast({ title: '请先填写您的意见或建议', icon: 'none' });
      return;
    }
    if (this.data.submitting) return;
    this.setData({ submitting: true });

    // 本地版：存在本地缓存，最多保留 50 条
    const list = storage.read('feedbackList', []) || [];
    list.unshift({
      content,
      phone: (this.data.phone || '').trim(),
      time: Date.now()
    });
    storage.write('feedbackList', list.slice(0, 50));

    wx.showToast({ title: '提交成功，感谢反馈', icon: 'success' });
    setTimeout(() => {
      this.setData({ submitting: false, content: '', phone: '' });
      this.goBack();
    }, 900);
  }
});
