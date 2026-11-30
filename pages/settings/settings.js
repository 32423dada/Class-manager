Page({
  open(e) {
    const p = e.currentTarget.dataset.page;
    wx.navigateTo({
      url: '/pages/' + p + '/' + p
    });
  },
  systemPermission() {
    wx.showModal({
      title: '微信系统权限管理',
      content: '请在微信中打开：我 → 设置 → 个人信息与权限 → 系统权限管理，管理定位、相机、相册等权限。',
      showCancel: false
    });
  }
});