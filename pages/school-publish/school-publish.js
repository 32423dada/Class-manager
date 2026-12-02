// pages/school-publish/school-publish.js —— 全校一键发布
const school = require('../../utils/services/school');

const TYPES = [
  { key: 'notice', name: '全校通知' },
  { key: 'homework', name: '全校作业' },
  { key: 'checkin', name: '全校打卡' }
];

Page({
  data: {
    types: TYPES,
    typeIndex: 0,
    title: '',
    content: '',
    deadline: '',
    classes: [],
    authorizedCount: 0,
    batches: [],
    submitting: false
  },

  onShow() {
    this.load();
  },

  load() {
    school.listClasses().then(classes => {
      this.setData({
        classes,
        authorizedCount: classes.filter(c => c.authorized).length
      });
    }).catch(() => {});
    school.listBatches().then(batches => this.setData({ batches })).catch(() => {});
  },

  onTypeChange(e) {
    this.setData({ typeIndex: Number(e.detail.value) || 0 });
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  onContentInput(e) {
    this.setData({ content: e.detail.value });
  },

  onDeadlineChange(e) {
    this.setData({ deadline: e.detail.value });
  },

  clearDeadline() {
    this.setData({ deadline: '' });
  },

  submit() {
    if (this.data.submitting) return;
    const type = TYPES[this.data.typeIndex] || TYPES[0];
    const title = String(this.data.title || '').trim();
    if (!title) {
      wx.showToast({ title: '请填写发布标题', icon: 'none' });
      return;
    }
    if (!this.data.authorizedCount) {
      wx.showToast({ title: '请先授权至少一个班级', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    school.publish({
      type: type.key,
      title,
      content: this.data.content,
      deadline: this.data.deadline
    }).then(batch => {
      this.setData({ submitting: false, title: '', content: '', deadline: '' });
      this.load();
      wx.showToast({ title: '已发布到 ' + batch.count + ' 个班级', icon: 'success' });
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '发布失败，请重试', icon: 'none' });
    });
  },

  openClasses() {
    wx.navigateTo({ url: '/pages/school-classes/school-classes' });
  },

  openSummary() {
    wx.navigateTo({ url: '/pages/school-summary/school-summary' });
  }
});
