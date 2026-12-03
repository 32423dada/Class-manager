// pages/personal/personal.js 个人信息
const userService = require('../../utils/services/user');
const storage = require('../../utils/services/storage');
const auth = require('../../utils/services/auth');
const classService = require('../../utils/services/class');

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
    userService.getIdentity().then(cur =>
      userService.saveIdentity({ id: cur && cur.id, name: v })
    ).then(identity => {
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
        this.doDeleteIdentity().catch(err => {
          wx.showToast({ title: (err && err.message) || '删除失败', icon: 'none' });
        });
      }
    });
  },

  doDeleteIdentity() {
    return userService.getIdentity().then(cur => {
      if (!cur || !cur.id) return userService.clearIdentity();
      return userService.removeIdentity(cur.id).then(res => {
        // 老师名下还有班级：先让用户选择删除还是转让
        if (res && res.needDecision) {
          return this.decideOwnedClasses(cur, res.classes || []);
        }
        return true;
      });
    }).then(() => this.finishDeleteIdentity());
  },

  decideOwnedClasses(cur, classes) {
    return new Promise((resolve, reject) => {
      wx.showActionSheet({
        itemList: [
          '删除名下的 ' + classes.length + ' 个班级后删除身份',
          '转让给班级其他老师后删除身份'
        ],
        success: r => {
          if (r.tapIndex === 0) {
            userService.removeIdentity(cur.id, { ownedClassAction: 'delete' }).then(resolve).catch(reject);
            return;
          }
          const cls = classes[0];
          classService.getMembers(cls.id).then(members => {
            const uid = String(getApp().globalData.uid || '');
            const cands = (members || []).filter(m =>
              (m.role === 'teacher' || m.role === 'committee') && String(m.openid) !== uid
            );
            if (!cands.length) {
              return reject(new Error('班级里没有其他老师，无法转让'));
            }
            wx.showActionSheet({
              itemList: cands.slice(0, 5).map(m => m.name || '老师'),
              success: rr => {
                const target = cands[rr.tapIndex];
                userService.removeIdentity(cur.id, {
                  ownedClassAction: 'transfer',
                  transferTo: Number(target.openid)
                }).then(resolve).catch(reject);
              },
              fail: () => reject(new Error('已取消'))
            });
          }).catch(reject);
        },
        fail: () => reject(new Error('已取消'))
      });
    });
  },

  finishDeleteIdentity() {
    return userService.clearIdentity().then(() => {
      const app = getApp();
      app.applyIdentity(null);
      app.globalData.hasIdentity = false;
      wx.reLaunch({ url: '/pages/identity/identity' });
    });
  },

  /* ===== 隐私 ===== */
  policy() {
    wx.navigateTo({ url: '/pages/privacy/privacy' });
  }
});
