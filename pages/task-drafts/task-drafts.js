const taskService = require('../../utils/services/task');

Page({
  data: {
    tab: 'draft',
    drafts: [],
    scheduled: [],
    shown: []
  },

  onShow() {
    this.load();
  },

  load() {
    return Promise.all([taskService.listDrafts(), taskService.listScheduled()]).then(res => {
      this.setData({ drafts: res[0], scheduled: res[1] }, () => this.applyTab());
    });
  },

  applyTab() {
    this.setData({ shown: this.data.tab === 'draft' ? this.data.drafts : this.data.scheduled });
  },

  changeTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab }, () => this.applyTab());
  },

  edit(e) {
    wx.navigateTo({ url: '/pages/publish/publish?draft=' + e.currentTarget.dataset.id });
  },

  publishNow(e) {
    taskService.publishDraft(e.currentTarget.dataset.id).then(() => {
      wx.showToast({ title: '已发布', icon: 'success' });
      this.load();
    }).catch(err => wx.showToast({ title: (err && err.message) || '发布失败', icon: 'none' }));
  },

  remove(e) {
    wx.showModal({
      title: '删除任务',
      content: '删除后可在回收站恢复，确定继续吗？',
      success: res => {
        if (!res.confirm) return;
        taskService.removeTask(e.currentTarget.dataset.id).then(() => {
          wx.showToast({ title: '已移入回收站', icon: 'none' });
          this.load();
        });
      }
    });
  },

  create() {
    wx.navigateTo({ url: '/pages/publish/publish' });
  }
});
