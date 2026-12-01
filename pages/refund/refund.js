// pages/refund/refund.js 申请退款
const storage = require('../../utils/services/storage');

const REASONS = ['暂时不需要了', '打印内容有误', '收到的文件破损', '物流太慢', '其他原因'];

Page({
  data: {
    order: null,
    reasons: REASONS,
    reasonIndex: -1,
    note: ''
  },

  onLoad(q) {
    this.id = (q && q.id) || '';
    this.load();
  },

  load() {
    const list = storage.read('printOrders', []) || [];
    const o = list.find(it => it.id === this.id);
    if (!o) {
      wx.showToast({ title: '订单不存在', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }
    this.setData({
      order: Object.assign({}, o, { amountText: Number(o.amount || 0).toFixed(2) })
    });
  },

  pickReason(e) {
    this.setData({ reasonIndex: Number(e.currentTarget.dataset.i) });
  },

  onNote(e) {
    this.setData({ note: e.detail.value });
  },

  submit() {
    const i = this.data.reasonIndex;
    if (i < 0) {
      return wx.showToast({ title: '请选择退款原因', icon: 'none' });
    }

    const list = storage.read('printOrders', []) || [];
    const k = list.findIndex(it => it.id === this.id);
    if (k < 0) return;

    list[k] = Object.assign({}, list[k], {
      status: 'refund',
      refundReason: REASONS[i],
      refundNote: (this.data.note || '').trim(),
      refundAt: Date.now()
    });
    storage.write('printOrders', list);

    wx.showToast({ title: '退款申请已提交', icon: 'success' });
    setTimeout(() => wx.navigateBack(), 800);
  }
});
