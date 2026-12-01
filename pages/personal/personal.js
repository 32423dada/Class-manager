// pages/personal/personal.js 个人信息
const userService = require('../../utils/services/user');
const storage = require('../../utils/services/storage');

Page({
  data: {
    name: '',
    phone: '',
    school: '',
    phoneVisible: true
  },

  onShow() {
    this.load();
  },

  load() {
    userService.getIdentity().then(id => {
      const phoneVisible = storage.read('phoneVisible', true);
      this.setData({
        name: (id && id.name) || '',
        school: (id && id.school) || '',
        phone: storage.read('profilePhone', '') || '',
        phoneVisible: phoneVisible !== false
      });
    });
  },

  /* ===== 编辑三项 ===== */
  editName() {
    this.promptEdit('姓名', '请输入姓名', this.data.name, v => this.saveName(v));
  },

  editPhone() {
    wx.showModal({
      title: '手机号',
      editable: true,
      placeholderText: '请输入手机号',
      content: this.data.phone,
      success: r => {
        if (!r.confirm) return;
        const v = (r.content || '').trim();
        if (!v) return;
        if (!/^1\d{10}$/.test(v)) {
          return wx.showToast({ title: '手机号格式不正确', icon: 'none' });
        }
        storage.write('profilePhone', v);
        this.setData({ phone: v });
        wx.showToast({ title: '已保存', icon: 'success' });
      }
    });
  },

  editSchool() {
    this.promptEdit('所在学校', '请输入学校名称', this.data.school, v => this.saveSchool(v));
  },

  promptEdit(title, placeholder, current, done) {
    wx.showModal({
      title,
      editable: true,
      placeholderText: placeholder,
      content: current || '',
      success: r => {
        if (!r.confirm) return;
        const v = (r.content || '').trim();
        if (!v) return;
        done(v);
      }
    });
  },

  saveName(v) {
    userService.saveIdentity({ name: v }).then(identity => {
      getApp().applyIdentity(identity);
      this.setData({ name: v });
      wx.showToast({ title: '已保存', icon: 'success' });
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
    });
  },

  saveSchool(v) {
    userService.saveIdentity({ school: v }).then(identity => {
      getApp().applyIdentity(identity);
      this.setData({ school: v });
      wx.showToast({ title: '已保存', icon: 'success' });
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
    });
  },

  /* ===== 手机号可见性 ===== */
  onVisible(e) {
    const v = e.detail.value;
    storage.write('phoneVisible', v);
    this.setData({ phoneVisible: v });
  },

  /* ===== 身份操作 ===== */
  switchIdentity() {
    wx.navigateTo({ url: '/pages/identity-switch/identity-switch' });
  },

  deleteIdentity() {
    wx.showModal({
      title: '删除该身份',
      content: '删除后需要重新选择身份才能继续使用，确定吗？',
      confirmColor: '#F04438',
      success: r => {
        if (!r.confirm) return;
        userService.clearIdentity().then(() => {
          const app = getApp();
          app.globalData.hasIdentity = false;
          wx.reLaunch({ url: '/pages/identity/identity' });
        });
      }
    });
  },

  /* ===== 隐私 ===== */
  policy() {
    wx.showModal({
      title: '隐私保护指引',
      content: '本项目为教学演示用的本地版本：姓名、手机号、学校等信息仅保存在你的手机本地，不会上传服务器。请仅用于本班教学管理。',
      showCancel: false,
      confirmText: '我知道了'
    });
  }
});
