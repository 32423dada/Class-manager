const eraseService = require('../../utils/services/exam-erase');

Page({
  data: {
    records: []
  },

  onShow() {
    this.setData({ records: eraseService.getHistory().slice(0, 3) });
  },

  takePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera', 'album'],
      camera: 'back',
      success: res => {
        const file = (res.tempFiles || [])[0];
        if (!file) return;
        eraseService.createSession(file.tempFilePath);
        wx.navigateTo({ url: '/pages/exam-erase-result/exam-erase-result' });
      }
    });
  },

  openRecord(e) {
    const record = eraseService.openRecord(e.currentTarget.dataset.id);
    if (!record) return;
    wx.navigateTo({ url: '/pages/exam-erase-result/exam-erase-result' });
  },

  clearRecords() {
    wx.showModal({
      title: '清空擦除记录',
      content: '确定清空全部试卷擦除记录吗？',
      success: res => {
        if (!res.confirm) return;
        eraseService.clearRecords();
        this.setData({ records: [] });
        wx.showToast({ title: '已清空', icon: 'success' });
      }
    });
  },

  onShareAppMessage() {
    return {
      title: '试卷擦除：擦掉手写字迹，还原干净试卷',
      path: '/pages/exam-erase/exam-erase'
    };
  }
});
