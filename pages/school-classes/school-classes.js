// pages/school-classes/school-classes.js —— 授权已有班级 / 新建班级
const school = require('../../utils/services/school');

Page({
  data: {
    classes: [],
    available: [],
    bindIndex: 0,
    showForm: false,
    form: { name: '', grade: '', teacher: '', studentCount: '' },
    submitting: false
  },

  onShow() {
    this.load();
  },

  load() {
    school.listClasses().then(classes => this.setData({ classes })).catch(() => {});
    school.listAvailableClasses().then(available => {
      this.setData({ available, bindIndex: Math.min(this.data.bindIndex, Math.max(0, available.length - 1)) });
    }).catch(() => {});
  },

  toggleAuth(e) {
    const id = e.currentTarget.dataset.id;
    const authorized = !!e.detail.value;
    school.authorizeClass(id, authorized).then(() => {
      wx.showToast({ title: authorized ? '已授权该班级' : '已取消授权', icon: 'none' });
      this.load();
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' });
      this.load();
    });
  },

  onBindChange(e) {
    this.setData({ bindIndex: Number(e.detail.value) || 0 });
  },

  bindSelected() {
    const item = this.data.available[this.data.bindIndex];
    if (!item) {
      wx.showToast({ title: '暂无可接入的班级', icon: 'none' });
      return;
    }
    school.bindClass(item.id).then(() => {
      wx.showToast({ title: '已接入 ' + item.name, icon: 'success' });
      this.load();
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '接入失败', icon: 'none' });
    });
  },

  toggleForm() {
    this.setData({ showForm: !this.data.showForm });
  },

  onFormInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['form.' + key]: e.detail.value });
  },

  submitNew() {
    if (this.data.submitting) return;
    const form = this.data.form;
    if (!String(form.name || '').trim()) {
      wx.showToast({ title: '请填写班级名称', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    school.addClass(form).then(cls => {
      this.setData({ submitting: false, showForm: false, form: { name: '', grade: '', teacher: '', studentCount: '' } });
      wx.showToast({ title: '已新建 ' + cls.name, icon: 'success' });
      this.load();
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '新建失败', icon: 'none' });
    });
  },

  openPublish() {
    wx.navigateTo({ url: '/pages/school-publish/school-publish' });
  },

  openSummary() {
    wx.navigateTo({ url: '/pages/school-summary/school-summary' });
  }
});
