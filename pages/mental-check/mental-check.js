const mathService = require('../../utils/services/mental-math');

Page({
  data: {
    stats: { checks: 0, total: 0, correct: 0, wrong: 0, accuracy: 0 },
    recentText: '还没有检查记录，拍一张试试',
    recognizing: false
  },

  onShow() {
    const stats = mathService.getStats();
    const history = mathService.getHistory();
    this.setData({
      stats,
      recentText: history.length
        ? '最近检查：' + history[0].timeText + ' · ' + history[0].correct + '/' + history[0].total + ' 题正确'
        : '还没有检查记录，拍一张试试'
    });
  },

  takePhoto() {
    if (this.data.recognizing) return;

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera', 'album'],
      camera: 'back',
      success: res => {
        const file = (res.tempFiles || [])[0];
        if (!file) return;

        this.setData({ recognizing: true });
        wx.showLoading({ title: '识别中', mask: true });

        mathService.recognize(file.tempFilePath).then(result => {
          wx.hideLoading();
          this.setData({ recognizing: false });
          mathService.setSession(result);
          wx.navigateTo({ url: '/pages/mental-check-result/mental-check-result' });
        }).catch(() => {
          wx.hideLoading();
          this.setData({ recognizing: false });
          wx.showToast({ title: '识别失败，请重试', icon: 'none' });
        });
      }
    });
  },

  goWrong() {
    wx.navigateTo({ url: '/pages/mental-check-wrong/mental-check-wrong' });
  },

  goGuide() {
    wx.navigateTo({ url: '/pages/mental-check-guide/mental-check-guide' });
  },

  onShareAppMessage() {
    return {
      title: '速算检查助手：拍照识别，智能判错',
      path: '/pages/mental-check/mental-check'
    };
  }
});
