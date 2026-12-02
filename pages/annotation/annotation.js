const taskService = require('../../utils/services/task');

Page({
  data: {
    subId: '',
    image: '',
    ready: false
  },

  onLoad(o) {
    const options = o || {};
    this.setData({ subId: options.subId || '', image: options.image || '' }, () => this.initCanvas());
  },

  initCanvas() {
    if (!wx.createSelectorQuery) return;
    wx.createSelectorQuery().select('#annotCanvas').fields({ node: true, size: true }).exec(res => {
      const item = res && res[0];
      if (!item || !item.node) return;
      const canvas = item.node;
      const ctx = canvas.getContext('2d');
      const dpr = (wx.getSystemInfoSync && wx.getSystemInfoSync().pixelRatio) || 1;
      canvas.width = Math.floor(item.width * dpr);
      canvas.height = Math.floor(item.height * dpr);
      ctx.scale(dpr, dpr);
      this.canvas = canvas;
      this.ctx = ctx;
      this.width = item.width;
      this.height = item.height;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, item.width, item.height);
      if (this.data.image) {
        const img = canvas.createImage();
        img.onload = () => {
          const scale = Math.min(item.width / img.width, item.height / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          ctx.drawImage(img, (item.width - w) / 2, (item.height - h) / 2, w, h);
          this.setData({ ready: true });
        };
        img.onerror = () => this.setData({ ready: true });
        img.src = this.data.image;
      } else {
        ctx.fillStyle = '#C8D0DC';
        ctx.font = '26px sans-serif';
        ctx.fillText('文字作业：可在空白处圈画批注', 30, 60);
        this.setData({ ready: true });
      }
      wx.createSelectorQuery().select('#annotCanvas').boundingClientRect(rect => {
        this.rect = rect;
      }).exec();
    });
  },

  point(e) {
    const touch = (e.touches || [])[0];
    if (!touch) return null;
    if (this.rect && touch.clientX !== undefined) {
      return { x: touch.clientX - this.rect.left, y: touch.clientY - this.rect.top };
    }
    return { x: touch.x, y: touch.y };
  },

  start(e) {
    if (!this.ctx || !this.data.ready) return;
    const p = this.point(e);
    if (!p) return;
    this.last = p;
    this.ctx.strokeStyle = '#E5484D';
    this.ctx.lineWidth = 4;
    this.ctx.lineCap = 'round';
    this.ctx.beginPath();
    this.ctx.moveTo(p.x, p.y);
    this.ctx.lineTo(p.x + 0.1, p.y + 0.1);
    this.ctx.stroke();
  },

  move(e) {
    if (!this.ctx || !this.last) return;
    const p = this.point(e);
    if (!p) return;
    this.ctx.beginPath();
    this.ctx.moveTo(this.last.x, this.last.y);
    this.ctx.lineTo(p.x, p.y);
    this.ctx.stroke();
    this.last = p;
  },

  end() {
    this.last = null;
  },

  clear() {
    if (!this.ctx || !this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.restore();
    this.setData({ ready: false });
    this.initCanvas();
  },

  save() {
    if (!this.canvas || !this.data.subId) return wx.showToast({ title: '缺少批注信息', icon: 'none' });
    wx.canvasToTempFilePath({
      canvas: this.canvas,
      fileType: 'png',
      success: res => {
        taskService.updateSubmission(this.data.subId, { annotation: res.tempFilePath }).then(() => {
          wx.showToast({ title: '圈画已保存', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 500);
        });
      },
      fail: () => wx.showToast({ title: '生成图片失败', icon: 'none' })
    });
  }
});
