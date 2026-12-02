const taskService = require('../../utils/services/task');

Page({
  data: {
    task: null,
    subs: [],
    stats: { submitted: 0, graded: 0, excellent: 0 },
    editing: null,
    score: '',
    comment: '',
    excellent: false
  },

  onLoad(o) {
    this.taskId = o.taskId || '';
    if (!this.taskId) {
      wx.showToast({ title: '缺少任务信息', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 600);
    }
  },

  onShow() {
    if (this.taskId) this.load();
  },

  load() {
    taskService.getTask(this.taskId).then(task => this.setData({ task })).catch(() => {});
    taskService.listSubmissions(this.taskId).then(subs => {
      const list = subs.slice()
        .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0))
        .map(s => Object.assign({}, s, {
          statusText: s.status === 'graded' ? '已批改' : '待批改',
          scoreText: (s.score === null || s.score === undefined) ? '未打分' : s.score + ' 分'
        }));
      this.setData({
        subs: list,
        stats: {
          submitted: list.length,
          graded: list.filter(s => s.status === 'graded').length,
          excellent: list.filter(s => s.isExcellent).length
        }
      });
    }).catch(() => {});
  },
  edit(e) {
    const id = e.currentTarget.dataset.id;
    const s = this.data.subs.find(x => x.id === id);
    if (!s) return;
    this.setData({
      editing: s,
      score: s.score === null || s.score === undefined ? '' : String(s.score),
      comment: s.comment || '',
      excellent: !!s.isExcellent
    });
  },
  close() { this.setData({ editing: null }); },
  noop() {},
  inputScore(e) { this.setData({ score: e.detail.value }); },
  inputComment(e) { this.setData({ comment: e.detail.value }); },
  toggleExcellent(e) { this.setData({ excellent: e.detail.value }); },
  preview(e) {
    const id = e.currentTarget.dataset.id;
    const idx = e.currentTarget.dataset.index;
    const s = this.data.subs.find(x => x.id === id);
    if (!s || !s.images || !s.images.length) return;
    wx.previewImage({ current: s.images[idx], urls: s.images });
  },
  save() {
    const s = this.data.editing;
    if (!s) return;
    if (this.data.score !== '') {
      const n = Number(this.data.score);
      if (isNaN(n) || n < 0 || n > 100) {
        return wx.showToast({ title: '分数需在 0-100 之间', icon: 'none' });
      }
    }
    this.setData({ editing: null });
    taskService.grade(s.id, {
      score: this.data.score,
      comment: this.data.comment,
      isExcellent: this.data.excellent
    }).then(() => {
      wx.showToast({ title: '已保存', icon: 'success' });
      this.load();
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
    });
  }
});
