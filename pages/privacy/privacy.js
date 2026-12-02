const storage = require('../../utils/services/storage');

Page({
data: { items: [
  { title: '数据范围', text: '当前版本为本地演示原型，身份、学生档案、班级、任务和设置等数据保存在当前设备的小程序本地缓存中。' },
  { title: '网络与服务器', text: '当前工程没有接入班级管理业务服务器。打印、支付、登录、消息推送等涉及第三方服务的内容均为演示流程，不会产生真实服务请求。' },
  { title: '权限使用', text: '只有在用户主动选择图片、文件或使用分享功能时，页面才会调用相应的微信客户端能力。系统权限由微信客户端管理。' },
  { title: '清理数据', text: '可在设置页面使用清理功能移除本地演示数据。清理后部分身份、班级和任务记录将无法恢复。' }
] },
  onLoad() {
    const at = storage.read('privacyAgreed', 0);
    this.setData({
      agreed: !!at,
      agreedText: at ? this.format(at) : ''
    });
  },
  format(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()
      + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
  },
  agree() {
    const at = Date.now();
    storage.write('privacyAgreed', at);
    this.setData({ agreed: true, agreedText: this.format(at) });
    wx.showToast({ title: '已同意', icon: 'success' });
    setTimeout(() => wx.navigateBack({ fail: () => {} }), 500);
  },
  openDoc() {
    if (typeof wx.openPrivacyContract === 'function') {
      wx.openPrivacyContract({
        fail: () => wx.showToast({ title: '请在微信中查看隐私保护指引', icon: 'none' })
      });
      return;
    }
    wx.showToast({ title: '当前微信版本不支持查看', icon: 'none' });
  }
});
