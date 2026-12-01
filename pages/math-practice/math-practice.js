const studyService = require('../../utils/services/math-study');

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return (m < 10 ? '0' + m : String(m)) + ':' + (s < 10 ? '0' + s : String(s));
}

Page({
  data: {
    questions: [],
    answers: {},
    current: 0,
    progress: 10,
    elapsedText: '00:00',
    gradeName: '',
    modeName: ''
  },

  startAt: 0,
  timer: null,

  onLoad() {
    const session = studyService.getSession();
    if (!session || !session.questions.length) {
      wx.showToast({ title: '暂无练习内容', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }

    this.setData({
      questions: session.questions,
      gradeName: studyService.getGradeName(session.grade),
      modeName: studyService.getModeName(session.mode),
      progress: Math.round(100 / session.questions.length)
    });

    this.startAt = Date.now();
    this.timer = setInterval(() => {
      const seconds = Math.floor((Date.now() - this.startAt) / 1000);
      this.setData({ elapsedText: formatDuration(seconds) });
    }, 1000);
  },

  onUnload() {
    if (this.timer) clearInterval(this.timer);
  },

  onAnswerInput(e) {
    const answers = Object.assign({}, this.data.answers);
    answers[e.currentTarget.dataset.index] = e.detail.value;
    this.setData({ answers });
  },

  prev() {
    if (this.data.current > 0) {
      this.setData({ current: this.data.current - 1 });
    }
  },

  next() {
    if (this.data.current < this.data.questions.length - 1) {
      this.setData({ current: this.data.current + 1 });
    }
  },

  goTo(e) {
    this.setData({ current: Number(e.currentTarget.dataset.index) });
  },

  submit() {
    const unanswered = this.data.questions.filter((item, index) => {
      return !String(this.data.answers[index] || '').trim();
    }).length;

    if (!unanswered) return this.doSubmit();

    wx.showModal({
      title: '还有题目未作答',
      content: '还有 ' + unanswered + ' 题未填写，确定提交吗？',
      success: res => {
        if (res.confirm) this.doSubmit();
      }
    });
  },

  doSubmit() {
    const session = studyService.getSession();
    if (!session) return;

    const items = session.questions.map((item, index) => Object.assign({}, item, {
      userAnswer: String(this.data.answers[index] || '').trim()
    }));
    const checked = studyService.checkAnswers(items);

    studyService.setSession(Object.assign({}, session, {
      checked,
      elapsedText: this.data.elapsedText
    }));
    wx.navigateTo({ url: '/pages/math-result/math-result' });
  }
});
