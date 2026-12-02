const storage = require('../../utils/services/storage');

Page({
  data: { agreed: false, agreedText: '' },
  onLoad() {
    const at = storage.read('privacyAgreed', 0);
    this.setData({
      agreed: !!at,
      agreedText: at ? this.format(at) : ''
    });
  },
  format(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()
      + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  },
  agree() {
    const at = Date.now();
    storage.write('privacyAgreed', at);
    this.setData({ agreed: true, agreedText: this.format(at) });
    wx.showToast({ title: '已同意', icon: 'success' });
    setTimeout(() => wx.navigateBack({ fail: () => {} }), 500);
  },
  openDoc() {
    if (typeof wx.openPrivacyContract === 'function') {
      wx.openPrivacyContract({
        fail: () => wx.showToast({ title: '请在微信中查看隐私保护指引', icon: 'none' })
      });
      return;
    }
    wx.showToast({ title: '当前微信版本不支持查看', icon: 'none' });
  }
});
