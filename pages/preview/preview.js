// pages/preview/preview.js 文件预览
// 只保留四个交互：竖版 / 横版 / 顺时针旋转 90° / 确定
const cart = require('../../utils/services/print-cart');

Page({
  data: {
    item: null,
    landscape: false,
    angle: 0
  },

  onLoad() {
    const item = cart.peekPreview();
    if (!item) {
      wx.showToast({ title: '没有可预览的文件', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }
    this.setData({
      item,
      landscape: !!item.landscape,
      angle: item.angle || 0
    });
    wx.setNavigationBarTitle({ title: '预览' });
  },

  setPortrait() {
    if (!this.data.landscape) return;
    this.setData({ landscape: false });
  },

  setLandscape() {
    if (this.data.landscape) return;
    this.setData({ landscape: true });
  },

  // 顺时针旋转 90°
  rotate() {
    this.setData({ angle: (this.data.angle + 90) % 360 });
  },

  confirm() {
    cart.setResult({
      id: this.data.item.id,
      landscape: this.data.landscape,
      angle: this.data.angle
    });
    cart.clearPreview();
    wx.navigateBack();
  }
});
