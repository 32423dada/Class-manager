const photoService = require('../../utils/services/photo-text');

const MODE_LABEL = {
  zh2en: '中文译为英文',
  en2zh: '英文译为中文'
};

Page({
  data: {
    records: [],
    recognizing: false
  },

  onShow() {
    this.setData({
      records: photoService.getHistory('translate').slice(0, 3).map(item => ({
        id: item.id,
        typeLabel: MODE_LABEL[item.mode] || '拍照翻译',
        timeText: item.timeText,
        preview: (item.translatedText || item.sourceText || '').replace(/\n/g, ' ')
      }))
    });
  },

  chooseImage(e) {
    if (this.data.recognizing) return;
    const mode = e.currentTarget.dataset.mode;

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

        photoService.recognize(file.tempFilePath, { type: 'translate', mode }).then(result => {
          wx.hideLoading();
          this.setData({ recognizing: false });
          photoService.setSession(result);
          wx.navigateTo({ url: '/pages/photo-translate-result/photo-translate-result' });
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
    wx.navigateTo({ url: '/pages/photo-translate-result/photo-translate-result' });
  },

  clearRecords() {
    wx.showModal({
      title: '清空翻译记录',
      content: '确定清空全部拍照翻译记录吗？',
      success: res => {
        if (!res.confirm) return;
        photoService.clearRecords('translate');
        this.setData({
          records: photoService.getHistory('translate').slice(0, 3).map(item => ({
            id: item.id,
            typeLabel: MODE_LABEL[item.mode] || '拍照翻译',
            timeText: item.timeText,
            preview: (item.translatedText || item.sourceText || '').replace(/\n/g, ' ')
          }))
        });
        wx.showToast({ title: '已清空', icon: 'success' });
      }
    });
  },

  goService() {
    wx.navigateTo({ url: '/pages/service/service' });
  },

  onShareAppMessage() {
    return {
      title: '拍照识别翻译文字，中英互译很方便',
      path: '/pages/photo-translate/photo-translate'
    };
  }
});
