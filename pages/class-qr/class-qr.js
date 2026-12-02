const classService = require('../../utils/services/class');
const qrcode = require('../../utils/qrcode');

Page({
  data: {
    code: '',
    className: '',
    ready: false,
    tip: '本地生成的演示二维码，正式小程序码需后端生成'
  },

  onLoad() {
    classService.getManageInfo().then(info => {
      this.setData({ code: info.code || '', className: (info.cls && info.cls.name) || '' }, () => this.draw());
    }).catch(() => wx.showToast({ title: '加载失败', icon: 'none' }));
  },

  draw() {
    if (!this.data.code || !wx.createSelectorQuery) return;
    wx.createSelectorQuery().select('#qrCanvas').fields({ node: true, size: true }).exec(res => {
      const item = res && res[0];
      if (!item || !item.node) return;
      const canvas = item.node;
      const ctx = canvas.getContext('2d');
      const dpr = (wx.getSystemInfoSync && wx.getSystemInfoSync().pixelRatio) || 1;
      canvas.width = Math.floor(item.width * dpr);
      canvas.height = Math.floor(item.height * dpr);
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, item.width, item.height);

      const modules = qrcode.matrix(this.data.code);
      const size = qrcode.SIZE;
      const cell = Math.floor(Math.min(item.width, item.height) / (size + 4));
      const offsetX = (item.width - cell * size) / 2;
      const offsetY = (item.height - cell * size) / 2;
      ctx.fillStyle = '#1F2937';
      modules.forEach((row, y) => {
        row.forEach((dark, x) => {
          if (dark) ctx.fillRect(offsetX + x * cell, offsetY + y * cell, cell, cell);
        });
      });
      this.setData({ ready: true });
    });
  },

  copyCode() {
    wx.setClipboardData({
      data: this.data.code,
      success: () => wx.showToast({ title: '口令已复制', icon: 'none' })
    });
  },

  onShareAppMessage() {
    return {
      title: '邀请你加入班级「' + (this.data.className || '我的班级') + '」',
      path: '/pages/join-class/join-class?code=' + this.data.code
    };
  }
});
