// pages/personal/personal.js 个人信息
const userService = require('../../utils/services/user');
const storage = require('../../utils/services/storage');
const auth = require('../../utils/services/auth');

Page({
  data: {
    name: '',
    phone: '',
    school: '',
    phoneVisible: true,
    session: null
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
        phoneVisible: phoneVisible !== false,
        session: auth.getSession()
      });
    });
  },

  // 登录态：本地模拟登录 + 微信 code（换票待后端）
  showSession() {
    const s = this.data.session || auth.getSession();
    if (!s.uid) {
      auth.ensureLogin().then(() => {
        this.setData({ session: auth.getSession() });
        wx.showToast({ title: '已重新登录', icon: 'success' });
      });
      return;
    }
    const time = s.loginAt ? new Date(s.loginAt) : null;
    const fmt = time ? time.getFullYear() + '-' + (time.getMonth() + 1) + '-' + time.getDate()
      + ' ' + time.getHours() + ':' + String(time.getMinutes()).padStart(2, '0') : '未知';
    wx.showModal({
      title: '登录状态',
      content: '方式：本地模拟登录（无后端换票）\n用户 ID：' + s.uid
        + '\n微信 code：' + (s.code ? s.code.slice(0, 8) + '…' : '未获取')
        + '\n登录时间：' + fmt,
      confirmText: '重新登录',
      cancelText: '关闭',
      success: r => {
        if (!r.confirm) return;
        auth.refresh().then(res => {
          this.setData({ session: auth.getSession() });
          wx.showToast({ title: res.code ? '已刷新登录态' : '已登录（无 code）', icon: 'none' });
        });
      }
    });
  },

  openAccountManagement() {
    wx.navigateTo({ url: '/pages/account-management/account-management' });
  },

  /* ===== 编辑三项 ===== */
  editName() {
    this.promptEdit('姓名', '请输入姓名', this.data.name, v => this.saveName(v));
  },

  editPhone() {
    const bound = !!this.data.phone;
    wx.showModal({
      title: bound ? '更换手机号' : '绑定手机号',
      editable: true,
      placeholderText: '请输入 11 位手机号',
      content: this.data.phone,
      success: r => {
        if (!r.confirm) return;
        const v = (r.content || '').trim();
        if (!v) return;
        if (!/^1[3-9]\d{9}$/.test(v)) {
          return wx.showToast({ title: '手机号格式不正确', icon: 'none' });
        }
        storage.write('profilePhone', v);
        this.setData({ phone: v });
        wx.showToast({ title: bound ? '已换绑' : '已绑定', icon: 'success' });
      }
    });
  },

  unbindPhone() {
    wx.showModal({
      title: '解绑手机号',
      content: '解绑后将无法接收作业提醒短信（演示版仅清除本机记录）。',
      confirmColor: '#F04438',
      success: r => {
        if (!r.confirm) return;
        storage.remove('profilePhone');
        this.setData({ phone: '' });
        wx.showToast({ title: '已解绑', icon: 'success' });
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
    wx.navigateTo({ url: '/pages/privacy/privacy' });
  }
});
