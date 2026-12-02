const taskService = require('../../utils/services/task');

const FILTERS = ['全部', '作业', '通知', '打卡', '问卷', '成绩', '测验'];

Page({
  data: {
    types: FILTERS.slice(1),
    extra: [],
    selected: '全部',
    more: false,
    list: [],
    shown: []
  },

  onShow() {
    this.load();
  },

  load() {
    return taskService.listRecycle().then(list => {
      const rows = list.map(t => Object.assign({}, t, {
        deletedText: t.deletedAt ? new Date(t.deletedAt).toLocaleString('zh-CN') : ''
      }));
      this.setData({ list: rows }, () => this.applyFilter());
    });
  },

  choose(e) {
    this.setData({ selected: e.currentTarget.dataset.v }, () => this.applyFilter());
  },

  toggleMore() {
    this.setData({ more: !this.data.more });
  },

  applyFilter() {
    const key = this.data.selected;
    this.setData({ shown: key === '全部' ? this.data.list : this.data.list.filter(t => t.typeText === key) });
  },

  restore(e) {
    taskService.restoreTask(e.currentTarget.dataset.id).then(() => {
      wx.showToast({ title: '已恢复', icon: 'success' });
      this.load();
    }).catch(err => wx.showToast({ title: (err && err.message) || '恢复失败', icon: 'none' }));
  },

  remove(e) {
    wx.showModal({
      title: '彻底删除',
      content: '彻底删除后无法恢复，确定继续吗？',
      success: res => {
        if (!res.confirm) return;
        taskService.permanentRemove(e.currentTarget.dataset.id).then(() => {
          wx.showToast({ title: '已删除', icon: 'success' });
          this.load();
        });
      }
    });
  },

  preview(e) {
    const item = this.data.shown.find(x => x.id === e.currentTarget.dataset.id);
    if (!item) return;
    wx.showModal({ title: item.title, content: item.content || '暂无内容说明', showCancel: false });
  }
});
