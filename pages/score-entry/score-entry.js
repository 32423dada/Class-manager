const taskService = require('../../utils/services/task');
const scoreService = require('../../utils/services/score');
const classService = require('../../utils/services/class');

Page({
  data: {
    task: null,
    fullScore: 100,
    rows: [],
    importText: '',
    saving: false
  },

  onLoad(o) {
    const role = (getApp().globalData.user || {}).role || '';
    if (['教师', '老师', '普通老师', '学校管理员'].indexOf(role) < 0) {
      wx.showToast({ title: '仅教师可录入成绩', icon: 'none' });
      return;
    }
    this.taskId = (o && o.taskId) || '';
    if (!this.taskId) {
      taskService.listTasks({ type: 'score' }).then(list => {
        if (list && list.length) {
          this.taskId = list[0].id;
          this.load();
        } else {
          wx.showToast({ title: '请先发布成绩任务', icon: 'none' });
        }
      }).catch(() => {});
    }
  },

  onShow() {
    const role = (getApp().globalData.user || {}).role || '';
    if (['教师', '老师', '普通老师', '学校管理员'].indexOf(role) < 0) {
      wx.showToast({ title: '仅教师可录入成绩', icon: 'none' });
      return;
    }
    this.load();
  },

  load() {
    if (!this.taskId) return;
    Promise.all([
      taskService.getTask(this.taskId),
      scoreService.list(this.taskId),
      classService.getManageInfo().catch(() => ({ members: [] }))
    ]).then(res => {
      const task = res[0];
      const records = res[1] || [];
      const members = (res[2] || {}).members || [];
      const names = [];
      const idByName = {};
      members.forEach(m => {
        if (m.role === 'teacher') return;
        const n = m.studentName || m.name;
        if (n && !idByName[n]) {
          idByName[n] = m.id || '';
          names.push(n);
        }
      });
      records.forEach(r => { if (names.indexOf(r.studentName) < 0) names.push(r.studentName); });
      const rows = names.map(name => {
        const r = records.find(x => (idByName[name] && x.studentId === idByName[name]) || x.studentName === name) || {};
        return {
          studentId: idByName[name] || r.studentId || '',
          studentName: name,
          score: r.score == null ? '' : String(r.score),
          comment: r.comment || ''
        };
      });
      this.setData({ task, fullScore: task ? (task.fullScore || 100) : 100, rows });
    }).catch(err => wx.showToast({ title: (err && err.message) || '加载失败', icon: 'none' }));
  },

  inputScore(e) {
    this.setData({ ['rows[' + e.currentTarget.dataset.index + '].score']: e.detail.value });
  },

  inputComment(e) {
    this.setData({ ['rows[' + e.currentTarget.dataset.index + '].comment']: e.detail.value });
  },

  inputImport(e) {
    this.setData({ importText: e.detail.value });
  },

  parseImport() {
    const lines = String(this.data.importText || '').split('\n').map(s => s.trim()).filter(Boolean);
    if (!lines.length) return wx.showToast({ title: '请先粘贴成绩', icon: 'none' });
    const rows = this.data.rows.map(r => Object.assign({}, r));
    let matched = 0;
    lines.forEach(line => {
      const parts = line.split(/[,\t，]/).map(s => s.trim());
      if (parts.length < 2) return;
      const name = parts[0];
      const score = Number(parts[1]);
      const comment = parts[2] || '';
      const row = rows.find(r => r.studentName === name);
      if (row && !isNaN(score)) {
        row.score = String(score);
        if (comment) row.comment = comment;
        matched++;
      }
    });
    this.setData({ rows });
    wx.showToast({ title: '已匹配 ' + matched + ' 人', icon: 'none' });
  },

  importFile() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['csv', 'txt'],
      success: res => {
        const file = (res.tempFiles || [])[0];
        if (!file) return;
        try {
          const content = wx.getFileSystemManager().readFileSync(file.path, 'utf8');
          this.setData({ importText: content }, () => this.parseImport());
        } catch (e) {
          wx.showToast({ title: '读取失败，请直接粘贴', icon: 'none' });
        }
      }
    });
  },

  save() {
    if (!this.data.task || this.data.saving) return;
    const invalid = this.data.rows.find(r => r.score !== '' && (isNaN(Number(r.score)) || Number(r.score) < 0 || Number(r.score) > this.data.fullScore));
    if (invalid) return wx.showToast({ title: invalid.studentName + ' 的分数超出范围', icon: 'none' });
    this.setData({ saving: true });
    scoreService.saveScores(this.taskId, this.data.rows).then(() => {
      this.setData({ saving: false });
      wx.showToast({ title: '成绩已保存', icon: 'success' });
    }).catch(err => {
      this.setData({ saving: false });
      wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
    });
  },

  openReport() {
    wx.navigateTo({ url: '/pages/score-report/score-report' });
  }
});
