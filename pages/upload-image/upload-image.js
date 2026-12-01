// pages/upload-image/upload-image.js 图片上传
const cart = require('../../utils/services/print-cart');

Page({
  data: {
    images: [],
    vertical: true   // 默认纵向：图片不旋转；关掉即横向，图片转 90°
  },

  addImage() {
    wx.chooseMedia({
      count: 9,
      mediaType: ['image'],
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success: res => {
        const paths = (res.tempFiles || []).map(f => f.tempFilePath);
        if (!paths.length) return;
        this.setData({ images: this.data.images.concat(paths) });
      },
      fail: () => {}
    });
  },

  removeImage(e) {
    const idx = e.currentTarget.dataset.idx;
    const images = this.data.images.slice();
    images.splice(idx, 1);
    this.setData({ images });
  },

  onVertical(e) {
    this.setData({ vertical: e.detail.value });
  },

  confirm() {
    if (!this.data.images.length) {
      return wx.showToast({ title: '请先添加图片', icon: 'none' });
    }
    const orient = this.data.vertical ? '纵向' : '横向';
    const count = this.data.images.length;

    // 与参考图一致：多张图合成一份 PDF，命名为「N张图片-MM-DD HH:mm:ss.pdf」
    const d = new Date();
    const pad = n => (n < 10 ? '0' + n : '' + n);
    const stamp = pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());

    cart.push([{
      name: count + '张图片-' + stamp + '.pdf',
      sizeText: orient + ' · ' + count + ' 张',
      pages: 1,
      copies: 1,
      path: this.data.images[0],   // 预览用第一张
      isImage: true,
      iconType: 'pdf'              // 图标统一显示为 PDF（红色）
    }]);

    wx.showToast({ title: '已添加 ' + count + ' 张图片', icon: 'success' });
    setTimeout(() => wx.navigateBack(), 700);
  }
});
