const mathService = require('../../utils/services/mental-math');

Page({
  data: { items: [] },

  onShow() {
    this.setData({ items: mathService.getWrongList() });
  },

  removeItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除错题',
      content: '确定要删除这道错题吗？',
      confirmColor: '#EC6259',
      success: res => {
        if (!res.confirm) return;
        mathService.removeWrong(id);
        this.setData({ items: mathService.getWrongList() });
        wx.showToast({ title: '已删除', icon: 'success' });
      }
    });
  },

  clearAll() {
    wx.showModal({
      title: '清空错题集',
      content: '确定要清空全部错题吗？此操作不可恢复。',
      confirmColor: '#EC6259',
      success: res => {
        if (!res.confirm) return;
        mathService.clearWrong();
        this.setData({ items: [] });
        wx.showToast({ title: '已清空', icon: 'success' });
      }
    });
  },

  previewImage(e) {
    const item = this.data.items[Number(e.currentTarget.dataset.index)];
    if (!item || !item.imagePath) return;
    wx.previewImage({ urls: [item.imagePath], current: item.imagePath });
  },

  goCheck() {
    wx.reLaunch({ url: '/pages/mental-check/mental-check' });
  }
});
