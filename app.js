// app.js 全局入口（本地存储版，无需 AppID、无需云开发）
const config = require('./utils/config')

App({
  globalData: {
    local: true,
    openid: '',
    me: null,
    classId: '',
    role: ''
  },

  onLaunch() {
    // 首次启动灌入示例数据，已有则跳过
    require('./utils/seed').seed()
  },

  // 所有页面通过它拿 openid
  ensureOpenid() {
    this.globalData.openid = config.localUser.openid
    return Promise.resolve(config.localUser.openid)
  }
})
