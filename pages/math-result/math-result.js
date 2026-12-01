const studyService = require('../../utils/services/math-study');

Page({
  data: {
    items: [],
    summary: { total: 0, correct: 0, wrong: 0, accuracy: 0 },
    gradeName: '',
    modeName: '',
    timeText: '',
    elapsedText: '',
    saved: false
  },

  onLoad() {
    const session = studyService.getSession();
    if (!session || !session.checked) {
      wx.showToast({ title: '暂无练习结果', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }

    this.setData({
      items: session.checked,
      summary: studyService.summarize(session.checked),
      gradeName: studyService.getGradeName(session.grade),
      modeName: studyService.getModeName(session.mode),
      timeText: session.timeText || '',
      elapsedText: session.elapsedText || '00:00'
    });
  },

  complete() {
    if (this.data.saved) return { savedWrong: 0 };
    this.setData({ saved: true });
    return studyService.saveResult(this.data.items);
  },

  finish() {
    const result = this.complete();
    wx.showToast({
      title: result.savedWrong ? '已完成，错题 ' + result.savedWrong + ' 题' : '练习已完成',
      icon: 'success'
    });
    setTimeout(() => wx.navigateBack(), 700);
  },

  practiceAgain() {
    this.complete();
    wx.navigateBack({ delta: 2 });
  }
});
