const taskService = require('../../utils/services/task');
const studentService = require('../../utils/services/student');
const userService = require('../../utils/services/user');

Page({
  data: {
    task: null,
    studentName: '',
    studentKey: '',
    signature: '',
    signed: false,
    submitting: false
  },

  onLoad(o) {
    this.taskId = (o && o.id) || '';
    this.load();
  },

  load() {
    Promise.all([
      taskService.getTask(this.taskId),
      studentService.getCurrent().catch(() => null),
      userService.getIdentity().catch(() => null)
    ]).then(res => {
      const task = res[0];
      const student = res[1] || {};
      const identity = res[2] || {};
      const name = student.name || identity.name || '家长';
      this.setData({
        task,
        studentName: name,
        studentKey: student.id || name
      });
    }).catch(() => wx.showToast({ title: '通知加载失败', icon: 'none' }));
  },

  onReady() {
    setTimeout(() => this.initSign(), 50);
  },

  initSign() {
    if (!wx.createSelectorQuery) return;
    wx.createSelectorQuery().select('#receiptSignCanvas').fields({ node: true, size: true }).exec(res => {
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
      this.signCanvas = canvas;
      this.signCtx = ctx;
      wx.createSelectorQuery().select('#receiptSignCanvas').boundingClientRect(rect => {
        this.signRect = rect;
      }).exec();
    });
  },

  point(e) {
    const touch = (e.touches || [])[0];
    if (!touch) return null;
    if (this.signRect && touch.clientX !== undefined) {
      return { x: touch.clientX - this.signRect.left, y: touch.clientY - this.signRect.top };
    }
    return { x: touch.x, y: touch.y };
  },

  start(e) {
    if (!this.signCtx) return;
    const p = this.point(e);
    if (!p) return;
    this.last = p;
    this.signCtx.beginPath();
    this.signCtx.moveTo(p.x, p.y);
    this.signCtx.lineTo(p.x + 0.1, p.y + 0.1);
    this.signCtx.stroke();
  },

  move(e) {
    if (!this.signCtx || !this.last) return;
    const p = this.point(e);
    if (!p) return;
    this.signCtx.beginPath();
    this.signCtx.moveTo(this.last.x, this.last.y);
    this.signCtx.lineTo(p.x, p.y);
    this.signCtx.stroke();
    this.last = p;
  },

  end() {
    this.last = null;
  },

  clear() {
    if (!this.signCtx || !this.signCanvas) return;
    const w = this.signCanvas.width;
    const h = this.signCanvas.height;
    this.signCtx.save();
    this.signCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.signCtx.fillStyle = '#FFFFFF';
    this.signCtx.fillRect(0, 0, w, h);
    this.signCtx.restore();
  },

  saveSign() {
    if (!this.signCanvas) return wx.showToast({ title: '画布未就绪', icon: 'none' });
    wx.canvasToTempFilePath({
      canvas: this.signCanvas,
      fileType: 'png',
      success: res => this.setData({ signature: res.tempFilePath, signed: true }),
      fail: () => wx.showToast({ title: '签名生成失败', icon: 'none' })
    });
  },

  confirm() {
    if (this.data.submitting) return;
    if (!this.data.signature) return wx.showToast({ title: '请先手写签名', icon: 'none' });
    this.setData({ submitting: true });
    taskService.submit(this.taskId, {
      studentId: this.data.studentKey,
      studentName: this.data.studentName,
      content: '已确认收到',
      signature: this.data.signature
    }).then(() => {
      this.setData({ submitting: false });
      wx.showToast({ title: '回执已提交', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 600);
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '提交失败', icon: 'none' });
    });
  }
});
