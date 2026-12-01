const essayService = require('../../utils/services/essay-review');

const MODE_LABEL = {
  chinese: '语文作文',
  english: '英语作文'
};

Page({
  data: {
    session: null,
    imagePath: '',
    timeText: '',
    mode: 'chinese',
    modeLabel: '语文作文',
    title: '',
    text: '',
    charCount: 0,
    score: 0,
    dimensions: [],
    strengths: [],
    suggestions: [],
    dirty: false,
    reviewing: false
  },

  onLoad() {
    const session = essayService.getSession();
    if (!session || session.text === undefined) {
      wx.showToast({ title: '暂无批改结果', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }

    this.setData({
      session,
      imagePath: session.imagePath || '',
      timeText: session.timeText || '',
      mode: session.mode || 'chinese',
      modeLabel: MODE_LABEL[session.mode] || '语文作文',
      title: session.title || '作文批改',
      text: session.text || '',
      charCount: (session.text || '').replace(/\s/g, '').length,
      score: session.score || 0,
      dimensions: session.dimensions || [],
      strengths: session.strengths || [],
      suggestions: session.suggestions || []
    });
  },

  onTextInput(e) {
    const text = e.detail.value;
    this.setData({
      text,
      charCount: text.replace(/\s/g, '').length,
      dirty: true
    });
  },

  reReview() {
    if (this.data.reviewing) return;
    if (!this.data.text) {
      return wx.showToast({ title: '请先输入作文内容', icon: 'none' });
    }

    this.setData({ reviewing: true });
    wx.showLoading({ title: '批改中', mask: true });

    essayService.reReview(this.data.text, this.data.mode).then(result => {
      wx.hideLoading();
      this.setData({
        score: result.score,
        dimensions: result.dimensions,
        strengths: result.strengths,
        suggestions: result.suggestions,
        dirty: false,
        reviewing: false
      });
      wx.showToast({ title: '批改完成', icon: 'success' });
    }).catch(() => {
      wx.hideLoading();
      this.setData({ reviewing: false });
      wx.showToast({ title: '批改失败，请重试', icon: 'none' });
    });
  },

  copyText() {
    const content = [
      this.data.modeLabel + ' · ' + this.data.score + ' 分',
      '亮点：' + this.data.strengths.join('；'),
      '建议：' + this.data.suggestions.join('；')
    ].join('\n');

    wx.setClipboardData({
      data: content,
      success: () => wx.showToast({ title: '评语已复制', icon: 'success' })
    });
  },

  saveText() {
    if (!this.data.session) return;
    essayService.saveRecord(Object.assign({}, this.data.session, {
      text: this.data.text,
      title: this.data.title,
      score: this.data.score,
      dimensions: this.data.dimensions,
      strengths: this.data.strengths,
      suggestions: this.data.suggestions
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
      title: '作文批改：语文、英语作文智能评分与建议',
      path: '/pages/essay-review/essay-review'
    };
  }
});
