const userService = require('./utils/services/user');

App({
  globalData: {
    user: { name: '林老师', role: '教师', school: '向阳实验小学' },
    currentClass: '三年级（2）班',
    hasIdentity: false,
    userReady: null
  },
  onLaunch() {
    // 冷启动从身份服务恢复身份，避免每次启动丢失身份
    this.globalData.userReady = userService.getIdentity().then(identity => {
      this.applyIdentity(identity);
      return this.globalData.user;
    }).catch(() => this.globalData.user);
  },
  // 页面保存身份后统一回写全局，页面不再直接改 globalData.user
  applyIdentity(identity) {
    if (!identity || !identity.role) return;
    this.globalData.user = { name: identity.name, role: identity.role, school: identity.school, relation: identity.relation || '', className: identity.className || '' };
    this.globalData.currentClass = identity.className || this.globalData.currentClass;
    this.globalData.hasIdentity = true;
  }
});
