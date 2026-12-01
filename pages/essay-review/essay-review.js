const essayService = require('../../utils/services/essay-review');

const MODE_LABEL = {
  chinese: '语文作文',
  english: '英语作文'
};

Page({
  data: {
    mode: 'chinese',
    records: []
  },

  onShow() {
    this.setData({
      records: essayService.getHistory().slice(0, 3).map(item => ({
        id: item.id,
        modeLabel: MODE_LABEL[item.mode] || '作文批改',
        title: item.title || '作文批改',
        score: item.score,
        timeText: item.timeText
      }))
    });
  },

  selectMode(e) {
    this.setData({ mode: e.currentTarget.dataset.mode });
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

        wx.showLoading({ title: '识别中', mask: true });
        essayService.review(file.tempFilePath, this.data.mode).then(result => {
          wx.hideLoading();
          essayService.setSession(result);
          wx.navigateTo({ url: '/pages/essay-review-result/essay-review-result' });
        }).catch(() => {
          wx.hideLoading();
          wx.showToast({ title: '识别失败，请重试', icon: 'none' });
        });
      }
    });
  },

  openRecord(e) {
    const record = essayService.openRecord(e.currentTarget.dataset.id);
    if (!record) return;
    wx.navigateTo({ url: '/pages/essay-review-result/essay-review-result' });
  },

  clearRecords() {
    wx.showModal({
      title: '清空批改记录',
      content: '确定清空全部作文批改记录吗？',
      success: res => {
        if (!res.confirm) return;
        essayService.clearRecords();
        this.setData({ records: [] });
        wx.showToast({ title: '已清空', icon: 'success' });
      }
    });
  },

  onShareAppMessage() {
    return {
      title: '作文批改：语文、英语作文智能评分与建议',
      path: '/pages/essay-review/essay-review'
    };
  }
});
