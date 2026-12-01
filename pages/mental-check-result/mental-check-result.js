const mathService = require('../../utils/services/mental-math');

Page({
  data: {
    session: null,
    imagePath: '',
    timeText: '',
    items: [],
    summary: { total: 0, correct: 0, wrong: 0, accuracy: 0 },
    dirty: false,
    saving: false
  },

  onLoad() {
    const session = mathService.getSession();
    if (!session) {
      wx.showToast({ title: '暂无检查结果', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }

    const items = mathService.checkAnswers(session.items);
    this.setData({
      session,
      imagePath: session.imagePath || '',
      timeText: session.timeText || '',
      items,
      summary: mathService.summarize(items)
    });
  },

  onAnswerInput(e) {
    const index = Number(e.currentTarget.dataset.index);
    const items = this.data.items.slice();
    if (!items[index]) return;

    items[index] = Object.assign({}, items[index], {
      answer: e.detail.value,
      status: 'pending',
      statusText: '待检查'
    });
    this.setData({ items, dirty: true });
  },

  recheck() {
    const items = mathService.checkAnswers(this.data.items);
    this.setData({
      items,
      summary: mathService.summarize(items),
      dirty: false
    });
    wx.showToast({ title: '检查完成', icon: 'success' });
  },

  saveResult() {
    if (this.data.saving || !this.data.session) return;
    this.setData({ saving: true });

    const checked = mathService.checkAnswers(this.data.items);
    const result = mathService.saveResult(this.data.session, checked);

    wx.showToast({
      title: result.savedWrong ? '已保存，错题 ' + result.savedWrong + ' 题' : '检查已保存',
      icon: 'success'
    });
    setTimeout(() => wx.navigateBack(), 700);
  },

  previewImage() {
    if (!this.data.imagePath) return;
    wx.previewImage({ urls: [this.data.imagePath], current: this.data.imagePath });
  }
});
