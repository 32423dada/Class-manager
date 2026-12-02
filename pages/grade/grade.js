const taskService = require('../../utils/services/task');

const SUB_STATUS_TEXT = { submitted: '待批', graded: '已批改', returned: '已打回', corrected: '已订正' };

Page({
  data: {
    task: null,
    subs: [],
    stats: { submitted: 0, graded: 0, excellent: 0 },
    editing: null,
    score: '',
    comment: '',
    excellent: false,
    dimensions: { accuracy: '', writing: '', completion: '' },
    voiceComment: ''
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
          statusText: SUB_STATUS_TEXT[s.status] || '待批',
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
      excellent: !!s.isExcellent,
      dimensions: s.dimensions || { accuracy: '', writing: '', completion: '' },
      voiceComment: s.voiceComment || ''
    });
  },
  close() { this.setData({ editing: null }); },
  noop() {},
  inputScore(e) { this.setData({ score: e.detail.value }); },
  inputComment(e) { this.setData({ comment: e.detail.value }); },
  toggleExcellent(e) { this.setData({ excellent: e.detail.value }); },
  inputDimension(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['dimensions.' + key]: e.detail.value });
  },
  chooseVoice() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['mp3', 'm4a', 'wav'],
      success: res => {
        const file = res.tempFiles && res.tempFiles[0];
        if (file) this.setData({ voiceComment: file.path });
      }
    });
  },
  annotate(e) {
    const id = e.currentTarget.dataset.id;
    const s = this.data.subs.find(x => x.id === id);
    if (!s) return;
    const image = s.images && s.images.length ? s.images[0] : '';
    wx.navigateTo({
      url: '/pages/annotation/annotation?subId=' + id + '&image=' + encodeURIComponent(image)
    });
  },
  returnBack() {
    const s = this.data.editing;
    if (!s) return;
    this.setData({ editing: null });
    taskService.grade(s.id, {
      status: 'returned',
      comment: this.data.comment || '请订正后重新提交。'
    }).then(() => {
      wx.showToast({ title: '已打回重做', icon: 'success' });
      this.load();
    }).catch(err => wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' }));
  },
  openShowcase() {
    wx.navigateTo({ url: '/pages/homework-showcase/homework-showcase' });
  },
  exportDetail() {
    if (!this.taskId) return wx.showToast({ title: '缺少任务信息', icon: 'none' });
    taskService.exportSubmissions(this.taskId).then(res => {
      wx.setClipboardData({
        data: res.csv,
        success: () => wx.showToast({ title: '明细已复制，可粘贴到 Excel', icon: 'none' })
      });
    }).catch(err => wx.showToast({ title: (err && err.message) || '导出失败', icon: 'none' }));
  },
  exportSignatures() {
    const urls = (this.data.subs || []).map(s => s.signature).filter(Boolean);
    if (!urls.length) return wx.showToast({ title: '暂无签名图片', icon: 'none' });
    wx.previewImage({ urls, current: urls[0] });
  },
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
      isExcellent: this.data.excellent,
      dimensions: this.data.dimensions,
      voiceComment: this.data.voiceComment
    }).then(() => {
      wx.showToast({ title: '已保存', icon: 'success' });
      this.load();
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
    });
  }
});
