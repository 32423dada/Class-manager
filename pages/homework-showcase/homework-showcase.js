const taskService = require('../../utils/services/task');

Page({
  data: { list: [] },

  onShow() {
    this.load();
  },

  load() {
    return taskService.listExcellent().then(list => {
      const rows = list.map(s => Object.assign({}, s, {
        timeText: s.submittedAt ? new Date(s.submittedAt).toLocaleString('zh-CN') : ''
      }));
      this.setData({ list: rows });
    });
  },

  preview(e) {
    const urls = (e.currentTarget.dataset.images || []).filter(Boolean);
    if (!urls.length) return wx.showToast({ title: '该作业没有图片', icon: 'none' });
    wx.previewImage({ urls, current: urls[0] });
  },

  praise(e) {
    taskService.addPraise(e.currentTarget.dataset.id).then(() => {
      wx.showToast({ title: '已表扬', icon: 'success' });
      this.load();
    });
  }
});
