// pages/service/service.js 人工客服
Page({
  data: {},

  // 保存二维码到相册
  saveQr() {
    const src = '/assets/service-qr.png';
    wx.getImageInfo({
      src,
      success: res => {
        wx.saveImageToPhotosAlbum({
          filePath: res.path,
          success: () => wx.showToast({ title: '已保存到相册', icon: 'success' }),
          fail: err => {
            const msg = (err && err.errMsg) || '';
            if (msg.indexOf('auth') >= 0 || msg.indexOf('authorize') >= 0) {
              wx.showModal({
                title: '需要相册权限',
                content: '请在设置里允许「保存到相册」，再试一次',
                confirmText: '去设置',
                success: r => { if (r.confirm) wx.openSetting(); }
              });
            } else {
              wx.showToast({ title: '保存失败，可长按图片保存', icon: 'none' });
            }
          }
        });
      },
      fail: () => wx.showToast({ title: '图片加载失败', icon: 'none' })
    });
  }
});
