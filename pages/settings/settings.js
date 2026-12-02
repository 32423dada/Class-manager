const cache = require('../../utils/services/cache');

Page({
  data: { cacheText: '0 KB' },

  onShow() {
    this.setData({ cacheText: cache.info().text });
  },

  open(e) {
    const p = e.currentTarget.dataset.page;
    wx.navigateTo({
      url: '/pages/' + p + '/' + p
    });
  },

  clearCache() {
    wx.showModal({
      title: '清理临时缓存',
      content: '只会清理搜索记录、草稿和临时文件，不会删除班级、任务与成绩数据。',
      success: res => {
        if (!res.confirm) return;
        const result = cache.clearTemporary();
        this.setData({ cacheText: result.info.text });
        wx.showToast({ title: '已清理 ' + result.removed + ' 项', icon: 'success' });
      }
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
