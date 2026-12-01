const userService = require('../../utils/services/user');
const { label } = require('../../utils/identity-label');

Page({
  data: { list: [], activeId: '' },
  onShow() {
    this.load();
  },
  load() {
    Promise.all([userService.listIdentities(), userService.getActive()]).then(res => {
      const list = res[0] || [];
      const active = res[1];
      this.setData({
        activeId: active ? active.id : '',
        list: list.map(x => ({
          id: x.id,
          label: label(x) || x.role,
          initial: (x.name || '用').substring(0, 1),
          sub: [x.role, x.className, x.relation].filter(Boolean).join(' · ')
        }))
      });
    }).catch(() => {});
  },
  choose(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    if (id === this.data.activeId) return wx.navigateBack();
    userService.setActive(id).then(identity => {
      getApp().applyIdentity(identity);
      wx.showToast({ title: '已切换身份', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 400);
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '切换失败', icon: 'none' });
    });
  },
  add() {
    wx.navigateTo({ url: '/pages/identity/identity' });
  }
});
