const storage = require('../../utils/services/storage');
const userService = require('../../utils/services/user');

Page({
  data: { name: '', phone: '', school: '', phoneVisible: true },
  onShow() {
    userService.getIdentity().then(id => {
      const identity = id || {};
      this.setData({
        name: identity.name || '',
        school: identity.school || '',
        phone: storage.read('profilePhone', ''),
        phoneVisible: storage.read('phoneVisible', true) !== false
      });
    }).catch(() => {});
  },
  edit(e) {
    const key = e.currentTarget.dataset.key;
    wx.showModal({
      title: '修改' + key,
      editable: true,
      placeholderText: '请输入' + key,
      success: r => {
        if (!r.confirm) return;
        const v = (r.content || '').trim();
        if (!v) return;
        if (key === '手机号') {
          storage.write('profilePhone', v);
          this.setData({ phone: v });
        } else {
          const patch = key === '姓名' ? { name: v } : { school: v };
          userService.saveIdentity(patch).then(identity => {
            getApp().applyIdentity(identity);
            this.setData(key === '姓名' ? { name: v } : { school: v });
          }).catch(() => {});
        }
        wx.showToast({ title: '已保存', icon: 'success' });
      }
    });
  },
  togglePhone(e) {
    this.setData({ phoneVisible: e.detail.value });
    storage.write('phoneVisible', e.detail.value);
  }
});
