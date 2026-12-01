// pages/address/address.js 收货地址
const storage = require('../../utils/services/storage');

Page({
  data: {
    name: '',
    phone: '',
    detail: ''
  },

  onLoad() {
    const addr = storage.read('printAddress', null);
    if (addr) {
      this.setData({
        name: addr.name || '',
        phone: addr.phone || '',
        detail: addr.detail || ''
      });
    }
  },

  onInput(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ [k]: e.detail.value });
  },

  save() {
    const name = (this.data.name || '').trim();
    const phone = (this.data.phone || '').trim();
    const detail = (this.data.detail || '').trim();

    if (!name) return wx.showToast({ title: '请填写收货人', icon: 'none' });
    if (!/^1\d{10}$/.test(phone)) return wx.showToast({ title: '请填写正确的手机号', icon: 'none' });
    if (detail.length < 5) return wx.showToast({ title: '请填写详细地址', icon: 'none' });

    const ok = storage.write('printAddress', { name, phone, detail });
    if (!ok) return wx.showToast({ title: '保存失败，请重试', icon: 'none' });

    wx.showToast({ title: '已保存', icon: 'success' });
    setTimeout(() => wx.navigateBack(), 600);
  }
});
