const eraseService = require('../../utils/services/exam-erase');

const MAX_UNDO = 20;

Page({
  data: {
    session: null,
    imagePath: '',
    timeText: '',
    canvasWidth: 0,
    canvasHeight: 0,
    brushSize: 24,
    canvasReady: false,
    saving: false
  },

  canvas: null,
  ctx: null,
  dpr: 1,
  cssWidth: 0,
  cssHeight: 0,
  image: null,
  history: [],
  lastPoint: null,
  canvasRect: null,

  onLoad() {
    const session = eraseService.getSession();
    const imagePath = session && (session.cleanedPath || session.imagePath);
    if (!imagePath) {
      wx.showToast({ title: '暂无待擦除图片', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }

    this.setData({
      session,
      imagePath,
      timeText: session.timeText || ''
    });

    wx.getImageInfo({
      src: imagePath,
      success: info => this.setupCanvas(info),
      fail: () => wx.showToast({ title: '图片读取失败', icon: 'none' })
    });
  },

  setupCanvas(info) {
    const sys = wx.getSystemInfoSync();
    const width = sys.windowWidth - 32;
    let ratio = info.width ? info.height / info.width : 1.3;
    ratio = Math.max(0.7, Math.min(ratio, 1.6));
    const height = Math.min(sys.windowHeight * 0.58, width * ratio);

    this.setData({
      canvasWidth: width,
      canvasHeight: height
    }, () => this.initCanvas());
  },

  initCanvas() {
    wx.createSelectorQuery().select('#eraseCanvas').fields({
      node: true,
      size: true
    }).exec(res => {
      if (!res[0] || !res[0].node) {
        wx.showToast({ title: '画布初始化失败', icon: 'none' });
        return;
      }

      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio || 1;

      canvas.width = Math.floor(res[0].width * dpr);
      canvas.height = Math.floor(res[0].height * dpr);

      this.canvas = canvas;
      this.ctx = ctx;
      this.dpr = dpr;
      this.cssWidth = res[0].width;
      this.cssHeight = res[0].height;

      const image = canvas.createImage();
      image.onload = () => {
        this.image = image;
        this.drawBase();
        this.history = [];
        this.snapshot();
        this.setData({ canvasReady: true });
      };
      image.onerror = () => wx.showToast({ title: '图片加载失败', icon: 'none' });
      image.src = this.data.imagePath;
    });

    wx.createSelectorQuery().select('#eraseCanvas').boundingClientRect(rect => {
      this.canvasRect = rect;
    }).exec();
  },

  drawBase() {
    if (!this.canvas || !this.ctx || !this.image) return;
    const ctx = this.ctx;
    const w = this.cssWidth;
    const h = this.cssHeight;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const ratio = Math.min(w / this.image.width, h / this.image.height);
    const drawWidth = this.image.width * ratio;
    const drawHeight = this.image.height * ratio;
    ctx.drawImage(
      this.image,
      (w - drawWidth) / 2,
      (h - drawHeight) / 2,
      drawWidth,
      drawHeight
    );
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },

  setBrushStyle() {
    if (!this.ctx) return;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.lineWidth = this.data.brushSize;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.strokeStyle = '#FFFFFF';
    this.ctx.globalCompositeOperation = 'source-over';
  },

  snapshot() {
    if (!this.ctx || !this.canvas) return;
    this.history.push(this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height));
    if (this.history.length > MAX_UNDO) this.history.shift();
  },

  getPoint(e) {
    const touch = (e.touches || [])[0];
    if (!touch) return null;
    if (this.canvasRect && touch.clientX !== undefined) {
      return {
        x: touch.clientX - this.canvasRect.left,
        y: touch.clientY - this.canvasRect.top
      };
    }
    return { x: touch.x, y: touch.y };
  },

  onBrushChanging(e) {
    this.setData({ brushSize: e.detail.value });
  },

  onTouchStart(e) {
    if (!this.ctx || !this.data.canvasReady) return;
    const point = this.getPoint(e);
    if (!point) return;

    this.snapshot();
    this.lastPoint = point;
    this.setBrushStyle();
    this.ctx.beginPath();
    this.ctx.moveTo(point.x, point.y);
    this.ctx.lineTo(point.x + 0.1, point.y + 0.1);
    this.ctx.stroke();
  },

  onTouchMove(e) {
    if (!this.ctx || !this.lastPoint || !this.data.canvasReady) return;
    const point = this.getPoint(e);
    if (!point) return;

    this.setBrushStyle();
    this.ctx.beginPath();
    this.ctx.moveTo(this.lastPoint.x, this.lastPoint.y);
    this.ctx.lineTo(point.x, point.y);
    this.ctx.stroke();
    this.lastPoint = point;
  },

  onTouchEnd() {
    this.lastPoint = null;
  },

  undo() {
    if (!this.ctx || this.history.length <= 1) {
      return wx.showToast({ title: '没有可撤销的操作', icon: 'none' });
    }
    this.history.pop();
    this.ctx.putImageData(this.history[this.history.length - 1], 0, 0);
  },

  resetCanvas() {
    if (!this.image) return;
    this.drawBase();
    this.history = [];
    this.snapshot();
    wx.showToast({ title: '已恢复原图', icon: 'success' });
  },

  saveImage() {
    if (!this.canvas || this.data.saving) return;
    this.setData({ saving: true });

    wx.canvasToTempFilePath({
      canvas: this.canvas,
      fileType: 'png',
      success: res => {
        const record = Object.assign({}, this.data.session, {
          cleanedPath: res.tempFilePath
        });
        eraseService.saveRecord(record);
        eraseService.setSession(record);

        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => {
            this.setData({ saving: false });
            wx.showToast({ title: '已保存到相册', icon: 'success' });
          },
          fail: err => {
            this.setData({ saving: false });
            this.handleSaveFail(err);
          }
        });
      },
      fail: () => {
        this.setData({ saving: false });
        wx.showToast({ title: '生成图片失败', icon: 'none' });
      }
    });
  },

  handleSaveFail(err) {
    const msg = err && err.errMsg ? err.errMsg : '';
    if (msg.indexOf('auth') >= 0 || msg.indexOf('deny') >= 0 || msg.indexOf('denied') >= 0) {
      wx.showModal({
        title: '需要相册权限',
        content: '擦除结果已保存在本机记录中，开启相册权限后可再次保存。',
        confirmText: '去设置',
        success: res => {
          if (res.confirm) wx.openSetting();
        }
      });
      return;
    }
    wx.showToast({ title: '保存到相册失败', icon: 'none' });
  },

  onShareAppMessage() {
    return {
      title: '试卷擦除：擦掉手写字迹，还原干净试卷',
      path: '/pages/exam-erase/exam-erase'
    };
  }
});
