const studyService = require('../../utils/services/math-study');

Page({
  data: {
    grades: studyService.GRADES,
    modes: studyService.MODES,
    selectedGrade: 'g1',
    selectedMode: 'oral',
    stats: { checks: 0, total: 0, correct: 0, wrong: 0, accuracy: 0 },
    recentText: ''
  },

  onShow() {
    const stats = studyService.getStats();
    const history = studyService.getHistory();
    this.setData({
      stats,
      recentText: history.length
        ? '最近练习：' + history[0].timeText + ' · ' + history[0].correct + '/' + history[0].total + ' 题正确'
        : ''
    });
  },

  selectGrade(e) {
    this.setData({ selectedGrade: e.currentTarget.dataset.key });
  },

  selectMode(e) {
    this.setData({ selectedMode: e.currentTarget.dataset.key });
  },

  startPractice() {
    const questions = studyService.generateQuestions(this.data.selectedGrade, this.data.selectedMode, 10);
    studyService.startSession(this.data.selectedGrade, this.data.selectedMode, questions);
    wx.navigateTo({ url: '/pages/math-practice/math-practice' });
  },

  goWrong() {
    wx.navigateTo({ url: '/pages/math-study-wrong/math-study-wrong' });
  },

  onShareAppMessage() {
    return {
      title: '数学自主学：练口算、同步教材，每天进步一点',
      path: '/pages/math-study/math-study'
    };
  }
});
