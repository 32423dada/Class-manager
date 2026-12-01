// pages/upload-local/upload-local.js 本机文件上传
Page({
  data: {},

  // 一键上传：调起文件选择。微信没有「本地文件」直选接口，
  // 这里用 chooseMessageFile 兜底，失败给用户明确指引。
  pickFile() {
    wx.chooseMessageFile({
      count: 9,
      type: 'file',
      success: res => {
        const files = (res.tempFiles || []).map(f => ({
          name: f.name || '未命名文件',
          size: f.size || 0
        }));
        if (!files.length) return;
        require('../../utils/services/print-cart').push(files.map(f => ({
          name: f.name,
          sizeText: this.formatSize(f.size),
          pages: 1,
          copies: 1
        })));
        wx.showToast({ title: '已上传 ' + files.length + ' 个文件', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 700);
      },
      fail: err => {
        const msg = (err && err.errMsg) || '';
        if (msg.indexOf('cancel') >= 0) return; // 用户主动取消，不打扰
        wx.showModal({
          title: '无法打开文件选择',
          content: '当前环境不支持直接选本机文件，建议先把文件发到「文件传输助手」，再用「微信聊天文件」上传。',
          showCancel: false,
          confirmText: '我知道了'
        });
      }
    });
  },

  formatSize(bytes) {
    if (!bytes) return '未知大小';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  }
});
