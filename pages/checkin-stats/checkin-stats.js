const taskService = require('../../utils/services/task');
const checkinService = require('../../utils/services/checkin');
const classService = require('../../utils/services/class');

Page({
  data: {
    task: null,
    stats: { rows: [], studentCount: 0, participants: 0, totalDone: 0, avgRate: 0, requiredCount: 0 }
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
      classService.getManageInfo().catch(() => ({ members: [] }))
    ]).then(res => {
      const task = res[0];
      const members = (res[1] || {}).members || [];
      return checkinService.stats(this.taskId, members).then(stats => {
        this.setData({ task, stats });
      });
    }).catch(err => wx.showToast({ title: (err && err.message) || '加载失败', icon: 'none' }));
  },

  exportCsv() {
    checkinService.exportCsv(this.taskId).then(res => {
      const copy = () => wx.setClipboardData({
        data: res.csv,
        success: () => wx.showToast({ title: '明细已复制，可粘贴到 Excel', icon: 'none' })
      });
      if (!wx.getFileSystemManager || !wx.openDocument || !wx.env) return copy();
      try {
        const fs = wx.getFileSystemManager();
        const path = wx.env.USER_DATA_PATH + '/checkin-' + this.taskId + '.csv';
        fs.writeFileSync(path, res.csv, 'utf8');
        wx.openDocument({
          filePath: path,
          showMenu: true,
          success: () => wx.showToast({ title: '已打开打卡明细', icon: 'success' }),
          fail: copy
        });
      } catch (err) {
        copy();
      }
    }).catch(err => wx.showToast({ title: (err && err.message) || '导出失败', icon: 'none' }));
  }
});
