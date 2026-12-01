// pages/batch-settings/batch-settings.js 批量打印设置
const cart = require('../../utils/services/print-cart');

Page({
  data: {
    items: [],
    count: 0,
    headerText: '',

    copies: 1,

    sizes: ['A1', 'A2', 'A3'],
    size: 'A3',

    duplexes: ['单面', '双面'],
    duplex: '双面',

    colors: ['黑白', '标准彩印'],
    color: '黑白',

    papers: ['普通纸', '高端纸', '护眼纸'],
    paper: '普通纸',

    binds: ['不装订', '订书钉', '胶装', '骑马钉', '圈装'],
    bind: '不装订'
  },

  onLoad() {
    const batch = cart.peekBatch();
    if (!batch || !batch.items || batch.items.length < 2) {
      wx.showToast({ title: '至少选择 2 个文件才能批量设置', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 700);
      return;
    }

    const items = batch.items;
    const first = items[0].name || '文件';
    const short = first.length > 12 ? first.slice(0, 12) + '…' : first;

    // 取第一个文件的已有设置做默认值，没有就用默认
    const s = items[0].settings || {};

    this.setData({
      items,
      count: items.length,
      headerText: short + '等' + items.length + '个文件',
      copies: s.copies || 1,
      size: s.size || 'A3',
      duplex: s.duplex || '双面',
      color: s.color || '黑白',
      paper: s.paper || '普通纸',
      bind: s.bind || '不装订'
    });
  },

  /* ===== 份数 ===== */
  minus() {
    if (this.data.copies <= 1) return;
    this.setData({ copies: this.data.copies - 1 });
  },
  plus() {
    if (this.data.copies >= 99) return;
    this.setData({ copies: this.data.copies + 1 });
  },

  /* ===== 选项 ===== */
  pickSize(e) { this.setData({ size: e.currentTarget.dataset.v }); },
  pickDuplex(e) { this.setData({ duplex: e.currentTarget.dataset.v }); },
  pickColor(e) { this.setData({ color: e.currentTarget.dataset.v }); },
  pickPaper(e) { this.setData({ paper: e.currentTarget.dataset.v }); },
  pickBind(e) { this.setData({ bind: e.currentTarget.dataset.v }); },

  /* ===== 完成 ===== */
  confirm() {
    const { copies, size, duplex, color, paper, bind, items } = this.data;
    const settings = { copies, size, duplex, color, paper, bind };
    const settingText = size + ' · ' + duplex + ' · ' + color + ' · ' + paper + ' · ' + copies + '份';

    cart.setResult({
      ids: items.map(it => it.id),
      settings,
      settingText,
      configured: true
    });

    wx.showToast({ title: '已应用到 ' + items.length + ' 个文件', icon: 'success' });
    setTimeout(() => wx.navigateBack(), 700);
  }
});
