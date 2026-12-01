const photoService = require('../../utils/services/photo-text');

Page({
  data: {
    records: [],
    recognizing: false
  },

  onShow() {
    this.setData({
      records: photoService.getHistory('ocr').slice(0, 3).map(item => ({
        id: item.id,
        typeLabel: '拍照识字',
        timeText: item.timeText,
        preview: item.sourceText.replace(/\n/g, ' ')
      }))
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

        photoService.recognize(file.tempFilePath, { type: 'ocr' }).then(result => {
          wx.hideLoading();
          this.setData({ recognizing: false });
          photoService.setSession(result);
          wx.navigateTo({ url: '/pages/photo-ocr-result/photo-ocr-result' });
        }).catch(() => {
          wx.hideLoading();
          this.setData({ recognizing: false });
          wx.showToast({ title: '识别失败，请重试', icon: 'none' });
        });
      }
    });
  },

  openRecord(e) {
    const record = photoService.openRecord(e.currentTarget.dataset.id);
    if (!record) return;
    wx.navigateTo({ url: '/pages/photo-ocr-result/photo-ocr-result' });
  },

  clearRecords() {
    wx.showModal({
      title: '清空识别记录',
      content: '确定清空全部拍照识字记录吗？',
      success: res => {
        if (!res.confirm) return;
        photoService.clearRecords('ocr');
        this.setData({ records: [] });
        wx.showToast({ title: '已清空', icon: 'success' });
      }
    });
  },

  goService() {
    wx.navigateTo({ url: '/pages/service/service' });
  },

  onShareAppMessage() {
    return {
      title: '拍照识别获取文字，随手拍一键提取',
      path: '/pages/photo-ocr/photo-ocr'
    };
  }
});
