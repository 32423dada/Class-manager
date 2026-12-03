const storage = require('../../utils/services/storage');
const userService = require('../../utils/services/user');

const POSITIONS = ['校长', '副校长', '教导主任', '年级主任', '后勤主任', '其他校级管理员'];
const FEATURES = [
  { title: '全校一键发布', desc: '面向全校师生与家长', icon: '发', url: '/pages/school-publish/school-publish' },
  { title: '全校数据汇总导出', desc: '汇总各班级数据', icon: '汇', url: '/pages/school-summary/school-summary' },
  { title: '授权已有班级 / 新建班级', desc: '管理班级接入', icon: '班', url: '/pages/school-classes/school-classes' },
  { title: '教职工请假与考勤', desc: '校级考勤管理', icon: '勤', url: '/pages/school-attendance/school-attendance' }
];

Page({
  data: {
    positions: POSITIONS,
    positionIndex: 0,
    name: '',
    school: '',
    agreed: false,
    submitting: false,
    identity: null,
    features: FEATURES
  },

  onLoad() {
    this.setData({ agreed: !!storage.read('privacyAgreed', 0) });
  },

  onShow() {
    this.setData({ agreed: !!storage.read('privacyAgreed', 0) });
    userService.getIdentity().then(identity => {
      if (!identity || identity.role !== '学校管理员') {
        this.setData({ identity: null });
        return;
      }
      const idx = POSITIONS.indexOf(identity.relation);
      this.setData({
        identity,
        name: identity.name || '',
        school: identity.school || '',
        positionIndex: idx < 0 ? POSITIONS.length - 1 : idx
      });
    }).catch(() => {});
  },

  toggleAgree() {
    const next = !this.data.agreed;
    this.setData({ agreed: next });
    if (next) storage.write('privacyAgreed', Date.now());
    else storage.remove('privacyAgreed');
  },

  openPrivacy() {
    wx.navigateTo({ url: '/pages/privacy/privacy' });
  },

  onPositionChange(e) {
    this.setData({ positionIndex: Number(e.detail.value) || 0 });
  },

  onNameInput(e) {
    this.setData({ name: e.detail.value });
  },

  onSchoolInput(e) {
    this.setData({ school: e.detail.value });
  },

  enterSchool() {
    if (this.data.submitting) return;
    if (!this.data.agreed) {
      wx.showModal({
        title: '隐私保护指引',
        content: '创建校级身份前需要先阅读并同意《隐私保护指引》，你的身份信息将保存到服务端。',
        confirmText: '去查看',
        success: r => { if (r.confirm) this.openPrivacy(); }
      });
      return;
    }
    const name = (this.data.name || '').trim();
    const school = (this.data.school || '').trim();
    if (!name) return wx.showToast({ title: '请填写您的姓名', icon: 'none' });
    if (!school) return wx.showToast({ title: '请填写学校名称', icon: 'none' });
    const relation = POSITIONS[this.data.positionIndex] || POSITIONS[0];
    this.setData({ submitting: true });
    userService.saveIdentity({ name, role: '学校管理员', school, relation, className: '' }).then(identity => {
      getApp().applyIdentity(identity);
      this.setData({ identity, name, school, submitting: false });
      wx.showToast({ title: '已切换为学校管理员', icon: 'success' });
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '身份保存失败，请重试', icon: 'none' });
    });
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/home' });
  },

  goSwitch() {
    wx.navigateTo({ url: '/pages/identity-switch/identity-switch' });
  },

  openFeature(e) {
    const idx = Number(e.currentTarget.dataset.index);
    const feature = FEATURES[idx];
    if (!feature || !feature.url) {
      wx.showToast({ title: '功能建设中', icon: 'none' });
      return;
    }
    if (!this.data.identity) {
      wx.showToast({ title: '请先进入学校版', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: feature.url });
  }
});
