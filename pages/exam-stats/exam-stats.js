const taskService = require('../../utils/services/task');
const examService = require('../../utils/services/exam');

Page({
  data: {
    task: null,
    paper: null,
    stats: { total: 0, graded: 0, pending: 0, avg: 0, highest: 0, lowest: 0, questionStats: [] },
    records: [],
    selected: null,
    subjectiveRows: [],
    scores: {},
    comments: {},
    submitting: false
  },

  onLoad(o) {
    this.taskId = (o && o.taskId) || '';
  },

  onShow() {
    this.load();
  },

  load() {
    if (!this.taskId) return;
    Promise.all([
      taskService.getTask(this.taskId),
      examService.stats(this.taskId),
      examService.listRecords(this.taskId)
    ]).then(res => {
      this.setData({
        task: res[0],
        stats: res[1] || {},
        records: (res[2] || []).map(s => Object.assign({}, s, {
          statusText: s.status === 'graded' ? '已批改' : '待批主观题',
          scoreText: s.totalScore == null ? '待批' : s.totalScore + ' 分',
          timeText: s.submittedAt ? new Date(s.submittedAt).toLocaleString('zh-CN') : ''
        }))
      });
    }).catch(err => wx.showToast({ title: (err && err.message) || '加载失败', icon: 'none' }));
  },

  selectRecord(e) {
    const id = e.currentTarget.dataset.id;
    const s = this.data.records.find(x => x.id === id);
    if (!s) return;
    const paperId = s.paperId || (this.data.task && this.data.task.examPaperId);
    examService.getPaper(paperId).then(paper => {
      const rows = (paper ? paper.rows : []).filter(q => q.type === 'subjective');
      const scores = {};
      const comments = {};
      rows.forEach(q => {
        const d = (s.detail || []).find(x => x.qid === q.id);
        scores[q.id] = d && d.score != null ? String(d.score) : '';
        comments[q.id] = d && d.comment ? d.comment : '';
      });
      this.setData({ selected: s, paper, subjectiveRows: rows, scores, comments });
    });
  },

  inputScore(e) {
    this.setData({ ['scores.' + e.currentTarget.dataset.qid]: e.detail.value });
  },

  inputComment(e) {
    this.setData({ ['comments.' + e.currentTarget.dataset.qid]: e.detail.value });
  },

  saveGrade() {
    const s = this.data.selected;
    if (!s || this.data.submitting) return;
    this.setData({ submitting: true });
    examService.gradeSubjective(s.id, this.data.scores, this.data.comments).then(() => {
      this.setData({ submitting: false, selected: null });
      wx.showToast({ title: '批改已保存', icon: 'success' });
      this.load();
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
    });
  },

  closeGrade() {
    this.setData({ selected: null });
  }
});
