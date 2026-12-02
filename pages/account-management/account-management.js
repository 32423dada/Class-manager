const storage = require('../../utils/services/storage');

Page({
  cancel() {
    wx.showModal({
      title: '注销账号',
      content: '将删除本机保存的身份、班级、学生档案、任务与打印订单数据，注销后需要重新选择身份。',
      confirmText: '继续',
      confirmColor: '#F04438',
      success: r => {
        if (!r.confirm) return;
        wx.showModal({
          title: '再次确认',
          content: '数据删除后无法恢复，确定注销当前账号吗？',
          confirmText: '确认注销',
          confirmColor: '#F04438',
          success: r2 => {
            if (!r2.confirm) return;
            this.doLogout();
          }
        });
      }
    });
  },

  doLogout() {
    const app = getApp();
    // 隐私同意属于设备级记录，注销账号不回收
    const agreed = storage.read('privacyAgreed', 0);
    const ok = storage.clearAll();
    if (agreed) storage.write('privacyAgreed', agreed);
    if (!ok) return wx.showToast({ title: '清理失败，请重试', icon: 'none' });
    // 同步重置内存状态，避免注销后仍显示旧身份
    app.globalData.user = null;
    app.globalData.hasIdentity = false;
    app.globalData.uid = '';
    app.globalData.currentClass = '';
    wx.showToast({ title: '已注销', icon: 'success' });
    setTimeout(() => wx.reLaunch({ url: '/pages/identity/identity' }), 500);
  }
});
