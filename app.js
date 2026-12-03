const userService = require('./utils/services/user');
const auth = require('./utils/services/auth');
const messageService = require('./utils/services/message');

App({
  globalData: {
    // 身份与班级全部来自后端，未取到之前一律为空，不再放模拟数据
    user: null,
    currentClass: '',
    hasIdentity: false,
    userReady: null,
    loginReady: null,
    uid: ''
  },
  onLaunch() {
    // 登录只负责拿后端会话，失败就保持未登录，不再生成本地兜底身份
    this.globalData.loginReady = auth.ensureLogin().then(res => {
      this.globalData.uid = (res && res.uid) || '';
      return res;
    }).catch(() => {
      this.globalData.uid = '';
      return null;
    });
    // 身份以后端为准：登录后拉取当前身份，取不到就视为未选择身份
    this.globalData.userReady = this.globalData.loginReady
      .then(() => userService.getIdentity())
      .then(identity => {
        this.applyIdentity(identity);
        return this.globalData.user;
      })
      .catch(() => {
        this.applyIdentity(null);
        return null;
      });
  },
  onShow() {
    messageService.syncTabBadge();
  },
  // 页面保存/切换身份后统一回写全局；identity 为空表示没有身份
  applyIdentity(identity) {
    if (!identity || !identity.role) {
      this.globalData.user = null;
      this.globalData.currentClass = '';
      this.globalData.hasIdentity = false;
      return;
    }
    this.globalData.user = {
      name: identity.name || '',
      role: identity.role,
      school: identity.school || '',
      relation: identity.relation || '',
      className: identity.className || ''
    };
    this.globalData.currentClass = identity.className || '';
    this.globalData.hasIdentity = true;
  }
});
