const examService = require('../../utils/services/exam');

Page({
  data: {
    mode: 'bank',
    questions: [],
    papers: [],
    selectedIds: [],
    showForm: false,
    qTypes: [
      { key: 'single', text: '单选' },
      { key: 'multiple', text: '多选' },
      { key: 'judge', text: '判断' },
      { key: 'fill', text: '填空' },
      { key: 'subjective', text: '主观' }
    ],
    qTypeIndex: 0,
    qSubject: '语文',
    qStem: '',
    qOptions: '',
    qAnswer: '',
    qAnalysis: '',
    paperTitle: '',
    paperSubject: '综合',
    paperDuration: 20
  },

  onShow() {
    this.load();
  },

  load() {
    Promise.all([examService.listQuestions(), examService.listPapers()]).then(res => {
      this.setData({ questions: res[0] || [], papers: res[1] || [] });
    });
  },

  switchMode(e) {
    this.setData({ mode: e.currentTarget.dataset.mode });
  },

  toggleForm() {
    this.setData({ showForm: !this.data.showForm });
  },

  typeChange(e) {
    this.setData({ qTypeIndex: Number(e.detail.value) });
  },

  inputSubject(e) { this.setData({ qSubject: e.detail.value }); },
  inputStem(e) { this.setData({ qStem: e.detail.value }); },
  inputOptions(e) { this.setData({ qOptions: e.detail.value }); },
  inputAnswer(e) { this.setData({ qAnswer: e.detail.value }); },
  inputAnalysis(e) { this.setData({ qAnalysis: e.detail.value }); },
  inputPaperTitle(e) { this.setData({ paperTitle: e.detail.value }); },
  inputPaperSubject(e) { this.setData({ paperSubject: e.detail.value }); },
  inputPaperDuration(e) { this.setData({ paperDuration: Number(e.detail.value) || 20 }); },

  saveQuestion() {
    const type = this.data.qTypes[this.data.qTypeIndex].key;
    const options = this.data.qOptions.split('\n').map(s => s.trim()).filter(Boolean);
    let answer = this.data.qAnswer.trim();
    if (type === 'judge' && !options.length) options.push('对', '错');
    if (type === 'multiple') answer = answer.split(/[,，、]/).map(s => s.trim()).filter(Boolean);
    examService.addQuestion({
      subject: this.data.qSubject,
      type,
      stem: this.data.qStem,
      options,
      answer,
      analysis: this.data.qAnalysis
    }).then(() => {
      wx.showToast({ title: '题目已保存', icon: 'success' });
      this.setData({ qStem: '', qOptions: '', qAnswer: '', qAnalysis: '' });
      this.load();
    }).catch(err => wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' }));
  },

  toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    const list = this.data.selectedIds.slice();
    const i = list.indexOf(id);
    if (i > -1) list.splice(i, 1); else list.push(id);
    this.setData({ selectedIds: list });
  },

  createPaper() {
    if (!this.data.selectedIds.length) return wx.showToast({ title: '请先勾选题目', icon: 'none' });
    const questions = this.data.selectedIds.map(qid => ({ qid, score: 5 }));
    examService.savePaper({
      title: this.data.paperTitle,
      subject: this.data.paperSubject,
      duration: this.data.paperDuration,
      questions
    }).then(paper => {
      wx.showToast({ title: '试卷已生成', icon: 'success' });
      this.setData({ selectedIds: [], paperTitle: '', mode: 'paper' });
      this.load();
      wx.navigateTo({ url: '/pages/publish/publish?type=exam&paperId=' + paper.id });
    }).catch(err => wx.showToast({ title: (err && err.message) || '组卷失败', icon: 'none' }));
  },

  usePaper(e) {
    wx.navigateTo({ url: '/pages/publish/publish?type=exam&paperId=' + e.currentTarget.dataset.id });
  }
});
