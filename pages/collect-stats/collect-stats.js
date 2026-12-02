// pages/collect-stats/collect-stats.js —— 收集结果汇总与导出
const collect = require('../../utils/services/collect');
const taskService = require('../../utils/services/task');
const classService = require('../../utils/services/class');

Page({
  data: {
    loading: true,
    task: null,
    stats: null,
    exporting: false
  },

  onLoad(o) {
    this.taskId = (o && o.taskId) || '';
  },

  onShow() {
    this.load();
  },

  load() {
    if (!this.taskId) {
      this.setData({ loading: false, task: null });
      return;
    }
    this.setData({ loading: true });
    Promise.all([
      taskService.getTask(this.taskId),
      collect.stats(this.taskId)
    ]).then(res => {
      this.setData({ loading: false, task: res[0], stats: res[1] });
    }).catch(() => {
      this.setData({ loading: false });
      wx.showToast({ title: '汇总加载失败', icon: 'none' });
    });
  },

  editConfig() {
    const task = this.data.task;
    if (!task) return;
    const kind = (task.collect && task.collect.kind) || 'questionnaire';
    wx.navigateTo({ url: '/pages/collect-create/collect-create?taskId=' + task.id + '&kind=' + kind });
  },

  openFill() {
    wx.navigateTo({ url: '/pages/collect-fill/collect-fill?taskId=' + this.taskId });
  },

  exportCsv() {
    if (this.data.exporting) return;
    this.setData({ exporting: true });
    const copy = res => wx.setClipboardData({
      data: res.csv,
      success: () => wx.showToast({ title: '结果已复制，可粘贴到 Excel', icon: 'none' })
    });
    collect.exportCsv(this.taskId).then(res => {
      this.setData({ exporting: false });
      if (!wx.getFileSystemManager || !wx.openDocument || !wx.env) return copy(res);
      try {
        const fs = wx.getFileSystemManager();
        const path = wx.env.USER_DATA_PATH + '/collect-' + this.taskId + '.csv';
        fs.writeFileSync(path, res.csv, 'utf8');
        wx.openDocument({
          filePath: path,
          showMenu: true,
          success: () => wx.showToast({ title: '已打开结果文件', icon: 'success' }),
          fail: () => copy(res)
        });
      } catch (e) {
        copy(res);
      }
    }).catch(err => {
      this.setData({ exporting: false });
      wx.showToast({ title: (err && err.message) || '导出失败', icon: 'none' });
    });
  },

  remind() {
    const task = this.data.task;
    if (!task) return;
    Promise.all([
      collect.listResponses(this.taskId),
      classService.getMembers(task.classId || '').catch(() => [])
    ]).then(res => {
      const done = res[0].map(r => r.studentName);
      const names = {};
      (res[1] || []).forEach(m => {
        if (m.role === 'teacher') return;
        const n = m.studentName || m.name;
        if (n && done.indexOf(n) < 0) names[n] = true;
      });
      const missing = Object.keys(names);
      taskService.markReminded(this.taskId).catch(() => {});
      wx.showModal({
        title: '提醒未填写家长',
        content: missing.length ? ('还未填写：' + missing.join('、')) : '全班都已填写',
        showCancel: false
      });
    });
  },

  previewImage(e) {
    const src = e.currentTarget.dataset.src;
    if (src) wx.previewImage({ urls: [src], current: src });
  },

  goBack() {
    wx.navigateBack();
  }
});
