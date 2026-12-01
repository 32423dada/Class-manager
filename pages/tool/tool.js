// pages/tool/tool.js 口算检查 / 拍照识字 / 拍照翻译
const calc = require('../../utils/services/calc-check');
const ocr = require('../../utils/services/ocr');
const translate = require('../../utils/services/translate');

const CONF = {
  calc: {
    title: '口算检查助手',
    tip: '拍下孩子的口算题，自动检查对错',
    action: '开始检查',
    sample: '12+8=20\n35-7=28\n6×7=42\n48÷6=7'
  },
  ocr: {
    title: '拍照识别获取文字'
  },
  trans: {
    title: '拍照识别翻译文字'
  }
};

const OPERATOR_RE = /[+\-×÷*/＝=]/;
const BLUE = '#1E7BF6';

Page({
  data: {
    type: 'calc',
    conf: CONF.calc,
    image: '',
    text: '',
    results: [],
    stats: null,
    lines: [],
    pairs: [],
    loading: false,
    ocrTip: ''
  },

  onLoad(q) {
    const type = (q && CONF[q.type]) ? q.type : 'calc';
    this.setData({ type, conf: CONF[type] });
    wx.setNavigationBarTitle({ title: CONF[type].title });

    // 识字 / 翻译用蓝色导航栏，和参考图一致
    if (type !== 'calc') {
      wx.setNavigationBarColor({
        frontColor: '#ffffff',
        backgroundColor: BLUE
      });
    }
  },

  // 通用选图
  chooseImage(onPicked) {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera', 'album'],
      success: res => {
        const f = (res.tempFiles || [])[0];
        if (f) onPicked(f.tempFilePath);
      },
      fail: () => {}
    });
  },

  /* ================= 口算检查 ================= */
  onText(e) {
    this.setData({ text: e.detail.value });
  },

  pasteText() {
    wx.getClipboardData({
      success: res => {
        const list = calc.extractEquations(res.data || '');
        if (!list.length) {
          return wx.showToast({ title: '剪贴板里没找到算式', icon: 'none' });
        }
        this.setData({ text: list.join('\n'), results: [], stats: null });
      },
      fail: () => wx.showToast({ title: '读取剪贴板失败', icon: 'none' })
    });
  },

  tidy() {
    const list = calc.extractEquations(this.data.text || '');
    if (!list.length) {
      return wx.showToast({ title: '没找到可整理的算式', icon: 'none' });
    }
    this.setData({ text: list.join('\n'), results: [], stats: null });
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

  pickForCalc() {
    this.chooseImage(path => {
      this.setData({ image: path, results: [], stats: null });
      this.doOcr(path, 'calc');
    });
  },

  /* ================= 拍照识字 ================= */
  pickForOcr() {
    this.chooseImage(path => {
      this.setData({ image: path, lines: [], ocrTip: '' });
      this.doOcr(path, 'ocr');
    });
  },

  doOcr(path, type) {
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

      if (type === 'calc') {
        const eqs = res.lines.filter(l => OPERATOR_RE.test(l) && /\d/.test(l));
        const use = eqs.length ? eqs : res.lines.filter(l => /\d/.test(l));
        this.setData({ text: use.join('\n') });
      } else {
        this.setData({ lines: res.lines });
      }
    }).catch(err => {
      this.setData({ loading: false, ocrTip: '识别失败：' + err.message });
      wx.showModal({
        title: '识别失败',
        content: err.message,
        showCancel: false,
        confirmText: '知道了'
      });
    });
  },

  /* ================= 拍照翻译 ================= */
  translateZh2En() {
    this.pickForTrans('zh', 'en');
  },

  translateEn2Zh() {
    this.pickForTrans('en', 'zh');
  },

  pickForTrans(from, to) {
    this.chooseImage(path => {
      this.setData({ image: path, pairs: [], ocrTip: '', loading: true });

      translate.translateImage(path, from, to).then(r => {
        this.setData({ loading: false, pairs: r.pairs });
      }).catch(err => {
        this.setData({ loading: false, ocrTip: '翻译失败：' + err.message });
        wx.showModal({
          title: '翻译失败',
          content: err.message,
          showCancel: false,
          confirmText: '知道了'
        });
      });
    });
  },

  /* ================= 公共 ================= */
  run() {
    if (this.data.type === 'calc') return this.runCalc();
  },

  copyText() {
    let s = '';
    if (this.data.type === 'ocr') {
      s = (this.data.lines || []).join('\n');
    } else {
      s = (this.data.pairs || []).map(p => p.src + '\n' + p.dst).join('\n\n');
    }
    if (!s) return wx.showToast({ title: '没有可复制的内容', icon: 'none' });
    wx.setClipboardData({
      data: s,
      success: () => wx.showToast({ title: '已复制', icon: 'success' })
    });
  },

  contactService() {
    wx.navigateTo({ url: '/pages/service/service' });
  }
});
