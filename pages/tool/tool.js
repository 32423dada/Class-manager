// pages/tool/tool.js 口算检查 / 拍照识字 / 拍照翻译
const calc = require('../../utils/services/calc-check');
const ocr = require('../../utils/services/ocr');

const CONF = {
  calc: {
    title: '口算检查助手',
    tip: '拍下孩子的口算题，自动检查对错',
    action: '开始检查',
    sample: '12+8=20\n35-7=28\n6×7=42\n48÷6=7'
  },
  ocr: {
    title: '拍照识字',
    tip: '拍下书本或作业，自动识别文字',
    action: '重新识别'
  },
  trans: {
    title: '拍照翻译',
    tip: '拍下英文，自动识别文字',
    action: '重新识别'
  }
};

const OPERATOR_RE = /[+\-×÷*/＝=]/;

Page({
  data: {
    type: 'calc',
    conf: CONF.calc,
    image: '',
    text: '',
    results: [],
    stats: null,
    lines: [],
    loading: false,
    ocrTip: ''
  },

  onLoad(q) {
    const type = (q && CONF[q.type]) ? q.type : 'calc';
    this.setData({ type, conf: CONF[type] });
    wx.setNavigationBarTitle({ title: CONF[type].title });
  },

  /* ===== 选图 → 自动识别 ===== */
  chooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera', 'album'],
      success: res => {
        const f = (res.tempFiles || [])[0];
        if (!f) return;
        this.setData({
          image: f.tempFilePath,
          results: [],
          stats: null,
          lines: [],
          ocrTip: ''
        });
        this.doOcr(f.tempFilePath);
      },
      fail: () => {}
    });
  },

  /* ===== 调 OCR ===== */
  doOcr(path) {
    if (!ocr.supported()) {
      this.setData({ ocrTip: '未配置识别服务，可先用「粘贴」或手动输入' });
      wx.showModal({
        title: '还没有可用的识别服务',
        content: ocr.GUIDE,
        showCancel: false,
        confirmText: '知道了'
      });
      return;
    }

    this.setData({ loading: true, ocrTip: '' });

    ocr.recognize(path).then(res => {
      this.setData({ loading: false });

      if (this.data.type === 'calc') {
        // 只保留像算式的行
        const eqs = res.lines.filter(l => OPERATOR_RE.test(l) && /\d/.test(l));
        const use = eqs.length ? eqs : res.lines.filter(l => /\d/.test(l));
        this.setData({ text: use.join('\n') });
        wx.showToast({ title: '识别到 ' + use.length + ' 行', icon: 'none' });
      } else {
        this.setData({ lines: res.lines });
        wx.showToast({ title: '识别到 ' + res.lines.length + ' 行', icon: 'none' });
      }
    }).catch(err => {
      this.setData({
        loading: false,
        ocrTip: '识别失败：' + err.message + '，可改用「粘贴」或手动输入'
      });
      wx.showModal({
        title: '识别失败',
        content: err.message,
        showCancel: false,
        confirmText: '知道了'
      });
    });
  },

  /* ===== 口算 ===== */
  onText(e) {
    this.setData({ text: e.detail.value });
  },

  // 从剪贴板粘贴，自动提取算式
  pasteText() {
    wx.getClipboardData({
      success: res => {
        const list = calc.extractEquations(res.data || '');
        if (!list.length) {
          return wx.showToast({ title: '剪贴板里没找到算式', icon: 'none' });
        }
        this.setData({ text: list.join('\n'), results: [], stats: null });
        wx.showToast({ title: '已提取 ' + list.length + ' 条算式', icon: 'none' });
      },
      fail: () => wx.showToast({ title: '读取剪贴板失败', icon: 'none' })
    });
  },

  // 整理当前内容：去序号、统一符号、按行拆分
  tidy() {
    const list = calc.extractEquations(this.data.text || '');
    if (!list.length) {
      return wx.showToast({ title: '没找到可整理的算式', icon: 'none' });
    }
    this.setData({ text: list.join('\n'), results: [], stats: null });
    wx.showToast({ title: '已整理 ' + list.length + ' 条', icon: 'none' });
  },

  fillSample() {
    this.setData({ text: this.data.conf.sample, results: [], stats: null });
  },

  runCalc() {
    const t = (this.data.text || '').trim();
    if (!t) {
      return wx.showToast({ title: '请先拍照识别，或手动输入算式', icon: 'none' });
    }
    const { results, stats } = calc.checkText(t);
    this.setData({ results, stats });
  },

  /* ===== 统一入口 ===== */
  run() {
    if (this.data.type === 'calc') return this.runCalc();

    if (!this.data.image) {
      return wx.showToast({ title: '请先拍照或选择图片', icon: 'none' });
    }
    this.doOcr(this.data.image);
  }
});
