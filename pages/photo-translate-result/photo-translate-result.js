const photoService = require('../../utils/services/photo-text');

const MODE_LABEL = {
  zh2en: '中文译为英文',
  en2zh: '英文译为中文'
};

Page({
  data: {
    session: null,
    imagePath: '',
    timeText: '',
    mode: 'zh2en',
    modeLabel: '中文译为英文',
    sourceText: '',
    sourceCount: 0,
    translatedText: '',
    translatedCount: 0,
    dirty: false,
    translating: false
  },

  onLoad() {
    const session = photoService.getSession();
    if (!session || session.type !== 'translate') {
      wx.showToast({ title: '暂无翻译结果', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }

    const sourceText = session.sourceText || '';
    const translatedText = session.translatedText || '';
    this.setData({
      session,
      imagePath: session.imagePath || '',
      timeText: session.timeText || '',
      mode: session.mode || 'zh2en',
      modeLabel: MODE_LABEL[session.mode] || '中文译为英文',
      sourceText,
      sourceCount: sourceText.length,
      translatedText,
      translatedCount: translatedText.length
    });
  },

  onSourceInput(e) {
    const sourceText = e.detail.value;
    this.setData({ sourceText, sourceCount: sourceText.length, dirty: true });
  },

  retranslate() {
    if (this.data.translating) return;
    if (!this.data.sourceText) {
      return wx.showToast({ title: '请先输入原文', icon: 'none' });
    }

    this.setData({ translating: true });
    wx.showLoading({ title: '翻译中', mask: true });

    photoService.translateText(this.data.sourceText, this.data.mode).then(text => {
      wx.hideLoading();
      this.setData({
        translatedText: text,
        translatedCount: text.length,
        dirty: false,
        translating: false
      });
      wx.showToast({ title: '翻译完成', icon: 'success' });
    }).catch(() => {
      wx.hideLoading();
      this.setData({ translating: false });
      wx.showToast({ title: '翻译失败，请重试', icon: 'none' });
    });
  },

  swapMode() {
    const mode = this.data.mode === 'zh2en' ? 'en2zh' : 'zh2en';
    this.setData({
      mode,
      modeLabel: MODE_LABEL[mode],
      sourceText: this.data.translatedText,
      sourceCount: this.data.translatedCount,
      translatedText: this.data.sourceText,
      translatedCount: this.data.sourceCount,
      dirty: true
    });
  },

  copyText() {
    if (!this.data.translatedText) {
      return wx.showToast({ title: '暂无可复制的译文', icon: 'none' });
    }
    wx.setClipboardData({
      data: this.data.translatedText,
      success: () => wx.showToast({ title: '已复制', icon: 'success' })
    });
  },

  saveText() {
    if (!this.data.session) return;
    photoService.saveRecord(Object.assign({}, this.data.session, {
      mode: this.data.mode,
      sourceText: this.data.sourceText,
      translatedText: this.data.translatedText
    }));
    this.setData({ dirty: false });
    wx.showToast({ title: '已保存', icon: 'success' });
  },

  previewImage() {
    if (!this.data.imagePath) return;
    wx.previewImage({ urls: [this.data.imagePath], current: this.data.imagePath });
  },

  onShareAppMessage() {
    return {
      title: '拍照识别翻译文字，中英互译很方便',
      path: '/pages/photo-translate/photo-translate'
    };
  }
});
