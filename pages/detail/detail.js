const { tasks } = require('../../utils/data');

Page({
  data: { task: tasks[0], answer: '', canSubmit: false },

  onLoad(o) {
    const task = tasks.find(x => x.id == Number(o.id)) || tasks[0];
    this.setData({ task });
    this.refreshRole();
  },

  onShow() {
    this.refreshRole();
  },

  refreshRole() {
    const role = (getApp().globalData.user || {}).role || '教师';
    const isStudent = role === '家长/学生';
    this.setData({
      canSubmit: isStudent,
      roleLabel: isStudent ? '学生/家长' : '老师'
    });
  },

  inputAnswer(e) {
    this.setData({ answer: e.detail.value });
  },

  upload() {
    wx.showToast({ title: '文件选择功能待接入', icon: 'none' });
  },

  submit() {
    if (!this.data.canSubmit) {
      return wx.showToast({ title: '只有学生和家长可以提交作业', icon: 'none' });
    }
    wx.showModal({
      title: '提交成功',
      content: '已模拟提交作业，当前数据不会上传服务器。',
      showCancel: false
    });
  }
});
