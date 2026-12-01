const photoService = require('../../utils/services/photo-text');

Page({
  data: {
    session: null,
    imagePath: '',
    timeText: '',
    text: '',
    charCount: 0,
    dirty: false
  },

  onLoad() {
    const session = photoService.getSession();
    if (!session || session.type !== 'ocr') {
      wx.showToast({ title: '暂无识别结果', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }

    this.setData({
      session,
      imagePath: session.imagePath || '',
      timeText: session.timeText || '',
      text: session.sourceText || '',
      charCount: (session.sourceText || '').length
    });
  },

  onTextInput(e) {
    const text = e.detail.value;
    this.setData({ text, charCount: text.length, dirty: true });
  },

  copyText() {
    if (!this.data.text) {
      return wx.showToast({ title: '暂无可复制的文字', icon: 'none' });
    }
    wx.setClipboardData({
      data: this.data.text,
      success: () => wx.showToast({ title: '已复制', icon: 'success' })
    });
  },

  saveText() {
    if (!this.data.session) return;
    photoService.saveRecord(Object.assign({}, this.data.session, {
      sourceText: this.data.text
    }));
    this.setData({ dirty: false });
    wx.showToast({ title: '已保存', icon: 'success' });
  },

  reRecognize() {
    wx.navigateBack();
  },

  previewImage() {
    if (!this.data.imagePath) return;
    wx.previewImage({ urls: [this.data.imagePath], current: this.data.imagePath });
  },

  onShareAppMessage() {
    return {
      title: '拍照识别文字，随手拍一键提取',
      path: '/pages/photo-ocr/photo-ocr'
    };
  }
});
