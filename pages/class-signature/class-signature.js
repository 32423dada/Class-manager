const classService = require('../../utils/services/class');

Page({
  data: {
    cls: null,
    name: '',
    studentName: '',
    records: [],
    canvasReady: false
  },

  onLoad() {
    classService.getManageInfo().then(info => {
      this.setData({ cls: info.cls, name: (getApp().globalData.user || {}).name || '' });
      this.loadRecords();
      this.initCanvas();
    }).catch(() => wx.showToast({ title: '加载失败', icon: 'none' }));
  },

  initCanvas() {
    if (!wx.createSelectorQuery) return;
    wx.createSelectorQuery().select('#signCanvas').fields({ node: true, size: true }).exec(res => {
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
      ctx.strokeStyle = '#1F2937';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      this.canvas = canvas;
      this.ctx = ctx;
      wx.createSelectorQuery().select('#signCanvas').boundingClientRect(rect => {
        this.canvasRect = rect;
        this.setData({ canvasReady: true });
      }).exec();
    });
  },

  point(e) {
    const touch = (e.touches || [])[0];
    if (!touch) return null;
    if (this.canvasRect && touch.clientX !== undefined) {
      return { x: touch.clientX - this.canvasRect.left, y: touch.clientY - this.canvasRect.top };
    }
    return { x: touch.x, y: touch.y };
  },

  onTouchStart(e) {
    if (!this.ctx || !this.data.canvasReady) return;
    const p = this.point(e);
    if (!p) return;
    this.last = p;
    this.ctx.beginPath();
    this.ctx.moveTo(p.x, p.y);
    this.ctx.lineTo(p.x + 0.1, p.y + 0.1);
    this.ctx.stroke();
  },

  onTouchMove(e) {
    if (!this.ctx || !this.last) return;
    const p = this.point(e);
    if (!p) return;
    this.ctx.beginPath();
    this.ctx.moveTo(this.last.x, this.last.y);
    this.ctx.lineTo(p.x, p.y);
    this.ctx.stroke();
    this.last = p;
  },

  onTouchEnd() {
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
    wx.showToast({ title: '已清空', icon: 'none' });
  },

  onInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ [key]: e.detail.value });
  },

  loadRecords() {
    return classService.getSignatures((this.data.cls || {}).id).then(records => {
      const list = records.map(r => Object.assign({}, r, {
        timeText: new Date(r.at || Date.now()).toLocaleString('zh-CN')
      }));
      this.setData({ records: list });
    });
  },

  save() {
    if (!this.canvas || !this.data.canvasReady) return wx.showToast({ title: '画布未就绪', icon: 'none' });
    const name = String(this.data.name || '').trim();
    if (!name) return wx.showToast({ title: '请填写签名人', icon: 'none' });
    wx.canvasToTempFilePath({
      canvas: this.canvas,
      fileType: 'png',
      success: res => {
        classService.addSignature((this.data.cls || {}).id, {
          name,
          studentName: String(this.data.studentName || '').trim(),
          path: res.tempFilePath
        }).then(() => {
          wx.showToast({ title: '签名已保存', icon: 'success' });
          this.clear();
          this.loadRecords();
        }).catch(err => wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' }));
      },
      fail: () => wx.showToast({ title: '生成图片失败', icon: 'none' })
    });
  },

  preview(e) {
    const item = this.data.records[e.currentTarget.dataset.index];
    if (!item) return;
    wx.previewImage({ urls: [item.path], current: item.path });
  },

  export(e) {
    const item = this.data.records[e.currentTarget.dataset.index];
    if (!item) return;
    wx.saveImageToPhotosAlbum({
      filePath: item.path,
      success: () => wx.showToast({ title: '已保存到相册', icon: 'success' }),
      fail: () => wx.showToast({ title: '保存失败，请检查相册权限', icon: 'none' })
    });
  },

  remove(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除签名',
      content: '确定删除这条签名记录吗？',
      success: res => {
        if (!res.confirm) return;
        classService.removeSignature((this.data.cls || {}).id, id).then(() => {
          wx.showToast({ title: '已删除', icon: 'none' });
          this.loadRecords();
        });
      }
    });
  }
});
