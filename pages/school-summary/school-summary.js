// pages/school-summary/school-summary.js —— 全校数据汇总与导出
const school = require('../../utils/services/school');

Page({
  data: {
    loading: true,
    summary: null,
    exporting: false
  },

  onShow() {
    this.load();
  },

  load() {
    this.setData({ loading: true });
    school.summary().then(summary => {
      this.setData({ summary, loading: false });
    }).catch(() => {
      this.setData({ loading: false });
      wx.showToast({ title: '汇总加载失败', icon: 'none' });
    });
  },

  exportCsv() {
    if (this.data.exporting) return;
    this.setData({ exporting: true });
    const copy = res => wx.setClipboardData({
      data: res.csv,
      success: () => wx.showToast({ title: '汇总已复制，可粘贴到 Excel', icon: 'none' })
    });
    school.exportSummary().then(res => {
      this.setData({ exporting: false });
      if (!wx.getFileSystemManager || !wx.openDocument || !wx.env) return copy(res);
      try {
        const fs = wx.getFileSystemManager();
        const path = wx.env.USER_DATA_PATH + '/' + res.filename;
        fs.writeFileSync(path, res.csv, 'utf8');
        wx.openDocument({
          filePath: path,
          showMenu: true,
          success: () => wx.showToast({ title: '已打开汇总文件', icon: 'success' }),
          fail: () => copy(res)
        });
      } catch (err) {
        copy(res);
      }
    }).catch(err => {
      this.setData({ exporting: false });
      wx.showToast({ title: (err && err.message) || '导出失败', icon: 'none' });
    });
  },

  openClasses() {
    wx.navigateTo({ url: '/pages/school-classes/school-classes' });
  },

  openPublish() {
    wx.navigateTo({ url: '/pages/school-publish/school-publish' });
  }
});
