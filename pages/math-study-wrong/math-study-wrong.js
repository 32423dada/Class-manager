const studyService = require('../../utils/services/math-study');

Page({
  data: { items: [] },

  onShow() {
    this.setData({
      items: studyService.getWrongList().map(item => Object.assign({}, item, {
        gradeName: studyService.getGradeName(item.grade)
      }))
    });
  },

  removeItem(e) {
    const wrongId = e.currentTarget.dataset.wrongId;
    wx.showModal({
      title: '删除错题',
      content: '确定删除这道错题吗？',
      confirmColor: '#EC6259',
      success: res => {
        if (!res.confirm) return;
        studyService.removeWrong(wrongId);
        this.onShow();
        wx.showToast({ title: '已删除', icon: 'success' });
      }
    });
  },

  clearAll() {
    wx.showModal({
      title: '清空错题集',
      content: '确定清空全部数学错题吗？此操作不可恢复。',
      confirmColor: '#EC6259',
      success: res => {
        if (!res.confirm) return;
        studyService.clearWrong();
        this.setData({ items: [] });
        wx.showToast({ title: '已清空', icon: 'success' });
      }
    });
  },

  goPractice() {
    wx.reLaunch({ url: '/pages/math-study/math-study' });
  }
});
