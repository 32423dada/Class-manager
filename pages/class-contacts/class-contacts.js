const classService = require('../../utils/services/class');

Page({
  data: {
    list: [],
    shown: [],
    keyword: ''
  },

  onShow() {
    this.load();
  },

  load() {
    return classService.getContacts().then(list => {
      this.setData({ list }, () => this.filter(this.data.keyword));
    }).catch(() => wx.showToast({ title: '加载失败', icon: 'none' }));
  },

  onKeyword(e) {
    this.setData({ keyword: e.detail.value });
    this.filter(e.detail.value);
  },

  filter(kw) {
    const k = String(kw || '').trim().toLowerCase();
    const shown = k
      ? this.data.list.filter(item =>
          (item.name || '').toLowerCase().indexOf(k) > -1 ||
          (item.studentName || '').toLowerCase().indexOf(k) > -1 ||
          String(item.phone).indexOf(k) > -1)
      : this.data.list.slice();
    this.setData({ shown });
  },

  call(e) {
    const phone = e.currentTarget.dataset.phone;
    if (!phone) return wx.showToast({ title: '未填写手机号', icon: 'none' });
    wx.makePhoneCall({ phoneNumber: phone });
  },

  copy(e) {
    const phone = e.currentTarget.dataset.phone;
    if (!phone) return wx.showToast({ title: '未填写手机号', icon: 'none' });
    wx.setClipboardData({
      data: phone,
      success: () => wx.showToast({ title: '手机号已复制', icon: 'none' })
    });
  }
});
