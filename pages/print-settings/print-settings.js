// pages/print-settings/print-settings.js 打印设置
const cart = require('../../utils/services/print-cart');
const price = require('../../utils/services/print-price');

Page({
  data: {
    item: null,
    pages: 1,

    copies: 1,

    sizes: ['A1', 'A2', 'A3'],
    size: 'A3',

    duplexes: ['单面', '双面'],
    duplex: '双面',

    shrinks: ['不缩印', '2合1', '4合1'],
    shrink: '不缩印',

    colors: ['黑白', '标准彩印'],
    color: '黑白',

    papers: ['普通纸', '高端纸', '护眼纸'],
    paper: '普通纸',

    binds: ['不装订', '订书钉', '胶装', '骑马钉', '圈装'],
    bind: '不装订',

    total: '0.00'
  },

  onLoad() {
    const item = cart.peekPreview();
    if (!item) {
      wx.showToast({ title: '没有可设置的文件', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }
    const s = item.settings || {};
    this.setData({
      item,
      pages: item.pages || 1,
      copies: s.copies || 1,
      size: s.size || 'A3',
      duplex: s.duplex || '双面',
      shrink: s.shrink || '不缩印',
      color: s.color || '黑白',
      paper: s.paper || '普通纸',
      bind: s.bind || '不装订'
    }, () => this.calc());
  },

  /* ===== 份数 ===== */
  minus() {
    if (this.data.copies <= 1) return;
    this.setData({ copies: this.data.copies - 1 }, () => this.calc());
  },
  plus() {
    if (this.data.copies >= 99) return;
    this.setData({ copies: this.data.copies + 1 }, () => this.calc());
  },

  /* ===== 选项 ===== */
  pickSize(e) {
    this.setData({ size: e.currentTarget.dataset.v }, () => this.calc());
  },
  pickDuplex(e) {
    this.setData({ duplex: e.currentTarget.dataset.v }, () => this.calc());
  },
  pickColor(e) {
    this.setData({ color: e.currentTarget.dataset.v }, () => this.calc());
  },
  pickPaper(e) {
    this.setData({ paper: e.currentTarget.dataset.v }, () => this.calc());
  },
  pickBind(e) {
    this.setData({ bind: e.currentTarget.dataset.v }, () => this.calc());
  },

  // 缩印用下拉选择
  pickShrink() {
    wx.showActionSheet({
      itemList: this.data.shrinks,
      success: r => {
        this.setData({ shrink: this.data.shrinks[r.tapIndex] }, () => this.calc());
      }
    });
  },

  advanced() {
    wx.showToast({ title: '高级设置待接入', icon: 'none' });
  },

  /* ===== 计价 ===== */
  calc() {
    const { pages, copies, size, color, paper, bind } = this.data;
    const total = price.priceOf({ size, color, paper, bind, copies }, pages);
    this.setData({ total: total.toFixed(2) });
  },

  /* ===== 确定 ===== */
  confirm() {
    const { copies, size, duplex, shrink, color, paper, bind } = this.data;
    const settings = { copies, size, duplex, shrink, color, paper, bind };
    const settingText = size + ' · ' + duplex + ' · ' + color + ' · ' + paper + ' · ' + copies + '份';

    cart.setResult({
      id: this.data.item.id,
      settings,
      settingText,
      configured: true
    });

    wx.showToast({ title: '已保存设置', icon: 'success' });
    setTimeout(() => wx.navigateBack(), 600);
  }
});
