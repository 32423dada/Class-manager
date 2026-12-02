const scoreService = require('../../utils/services/score');
const taskService = require('../../utils/services/task');
const classService = require('../../utils/services/class');

Page({
  data: {
    report: { subjects: [], rows: [], studentCount: 0 },
    tasks: [],
    analysis: null,
    selectedTaskId: '',
    trend: [],
    isTeacher: true
  },

  onShow() {
    const role = (getApp().globalData.user || {}).role || '';
    const isTeacher = ['教师', '老师', '普通老师', '学校管理员'].indexOf(role) > -1;
    this.setData({ isTeacher });
    if (!isTeacher) return;
    this.load();
  },

  load() {
    classService.getJoined().then(joined => {
      const classId = (joined && joined.id) || '';
      this.classId = classId;
      return Promise.all([
        scoreService.report(classId),
        scoreService.trend(classId),
        taskService.listTasks(classId ? { classId } : {})
      ]).then(res => {
        const tasks = (res[2] || []).filter(t => t.type === 'score');
        const selected = this.data.selectedTaskId || (tasks[0] && tasks[0].id) || '';
        this.setData({ report: res[0], trend: res[1], tasks, selectedTaskId: selected });
        if (selected) this.loadAnalysis(selected);
      });
    }).catch(err => wx.showToast({ title: (err && err.message) || '加载失败', icon: 'none' }));
  },

  loadAnalysis(taskId) {
    if (!taskId) return this.setData({ analysis: null });
    scoreService.analysis(taskId).then(analysis => this.setData({ analysis })).catch(() => {});
  },

  chooseTask() {
    if (!this.data.tasks.length) return;
    wx.showActionSheet({
      itemList: this.data.tasks.map(t => t.title),
      success: res => {
        const t = this.data.tasks[res.tapIndex];
        if (t) {
          this.setData({ selectedTaskId: t.id });
          this.loadAnalysis(t.id);
        }
      }
    });
  },

  exportReport() {
    scoreService.exportReportCsv(this.classId).then(res => this.saveCsv(res, '班级成绩单'));
  },

  exportTask() {
    if (!this.data.selectedTaskId) return wx.showToast({ title: '请先选择考试', icon: 'none' });
    scoreService.exportTaskCsv(this.data.selectedTaskId).then(res => this.saveCsv(res, '成绩明细'));
  },

  saveCsv(res, label) {
    const copy = () => wx.setClipboardData({
      data: res.csv,
      success: () => wx.showToast({ title: label + '已复制', icon: 'none' })
    });
    if (!wx.getFileSystemManager || !wx.openDocument || !wx.env) return copy();
    try {
      const fs = wx.getFileSystemManager();
      const path = wx.env.USER_DATA_PATH + '/score-' + Date.now() + '.csv';
      fs.writeFileSync(path, res.csv, 'utf8');
      wx.openDocument({
        filePath: path,
        showMenu: true,
        success: () => wx.showToast({ title: '已打开' + label, icon: 'success' }),
        fail: copy
      });
    } catch (e) {
      copy();
    }
  }
});
