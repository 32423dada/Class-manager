const taskService = require('../../utils/services/task');
const classService = require('../../utils/services/class');

Page({
  data: {
    report: { rows: [], taskCount: 0, submitted: 0, graded: 0, excellent: 0, studentCount: 0 }
  },

  onShow() {
    this.load();
  },

  load() {
    return classService.getManageInfo().then(info => {
      const cls = info.cls || {};
      return taskService.weeklyReport(cls.id, (info.members || []).length);
    }).then(report => this.setData({ report })).catch(() => wx.showToast({ title: '加载失败', icon: 'none' }));
  },

  openTask(e) {
    wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id });
  },

  exportCsv(e) {
    const id = e.currentTarget.dataset.id;
    taskService.exportSubmissions(id).then(res => {
      const copy = () => wx.setClipboardData({
        data: res.csv,
        success: () => wx.showToast({ title: '明细已复制，可粘贴到 Excel', icon: 'none' })
      });
      if (!wx.getFileSystemManager || !wx.openDocument || !wx.env) return copy();
      try {
        const fs = wx.getFileSystemManager();
        const path = wx.env.USER_DATA_PATH + '/task-detail-' + id + '.csv';
        fs.writeFileSync(path, res.csv, 'utf8');
        wx.openDocument({
          filePath: path,
          showMenu: true,
          success: () => wx.showToast({ title: '已打开明细文件', icon: 'success' }),
          fail: copy
        });
      } catch (err) {
        copy();
      }
    }).catch(err => wx.showToast({ title: (err && err.message) || '导出失败', icon: 'none' }));
  }
});
