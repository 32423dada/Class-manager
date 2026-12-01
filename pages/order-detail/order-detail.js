// pages/order-detail/order-detail.js 订单详情
const storage = require('../../utils/services/storage');

const STATUS_TEXT = {
  unpaid: '待付款',
  unprinted: '待打印',
  unreceived: '待收货',
  done: '已完成',
  refund: '退款/售后',
  cancelled: '订单已取消'
};

const STATUS_DESC = {
  unpaid: '请尽快完成支付，超时订单将自动取消',
  unprinted: '商家正在准备你的文件，即将进入打印',
  unreceived: '文件已寄出，请注意查收',
  done: '订单已完成，感谢使用',
  refund: '退款申请已提交，商家会在 1-3 个工作日内处理',
  cancelled: '订单已取消'
};

const STATUS_CLASS = {
  unpaid: 'warn',
  unprinted: 'info',
  unreceived: 'info',
  done: 'ok',
  refund: 'danger',
  cancelled: 'gray'
};

// 每个状态显示哪些底部按钮
const ACTIONS = {
  unpaid: [
    { key: 'cancel', text: '取消订单', type: 'ghost' },
    { key: 'pay', text: '去支付', type: 'primary' }
  ],
  unprinted: [
    { key: 'service', text: '联系客服', type: 'ghost' },
    { key: 'refund', text: '申请退款', type: 'primary' }
  ],
  unreceived: [
    { key: 'refund', text: '申请退款', type: 'ghost' },
    { key: 'receive', text: '确认收货', type: 'primary' }
  ],
  done: [{ key: 'service', text: '联系客服', type: 'ghost' }],
  refund: [{ key: 'service', text: '联系客服', type: 'ghost' }],
  cancelled: [{ key: 'service', text: '联系客服', type: 'ghost' }]
};

function pad(n) { return n < 10 ? '0' + n : '' + n; }
function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

Page({
  data: {
    order: null,
    actions: []
  },

  onLoad(q) {
    this.id = (q && q.id) || '';
  },

  onShow() {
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
      order: Object.assign({}, o, {
        statusText: STATUS_TEXT[o.status] || '未知状态',
        statusDesc: STATUS_DESC[o.status] || '',
        statusClass: STATUS_CLASS[o.status] || 'warn',
        timeText: formatTime(o.createdAt),
        amountText: Number(o.amount || 0).toFixed(2),
        refundTimeText: o.refundAt ? formatTime(o.refundAt) : ''
      }),
      actions: ACTIONS[o.status] || []
    });
  },

  copyNo() {
    wx.setClipboardData({
      data: this.data.order.orderNo,
      success: () => wx.showToast({ title: '订单号已复制', icon: 'none' })
    });
  },

  onAction(e) {
    const key = e.currentTarget.dataset.key;
    if (key === 'service') return wx.navigateTo({ url: '/pages/service/service' });
    if (key === 'refund') return wx.navigateTo({ url: '/pages/refund/refund?id=' + this.id });
    if (key === 'pay') return this.goPay();
    if (key === 'cancel') return this.cancelOrder();
    if (key === 'receive') return this.confirmReceive();
  },

  goPay() {
    wx.showModal({
      title: '确认支付',
      content: '应付 ¥' + this.data.order.amountText + '\n当前为演示环境，不会真实扣款',
      confirmText: '确认支付',
      success: r => {
        if (!r.confirm) return;
        this.updateStatus('unprinted');
        wx.showToast({ title: '支付成功', icon: 'success' });
      }
    });
  },

  cancelOrder() {
    wx.showModal({
      title: '取消订单',
      content: '取消后订单不可恢复，确定取消吗？',
      confirmColor: '#F04438',
      success: r => {
        if (!r.confirm) return;
        this.updateStatus('cancelled');
        wx.showToast({ title: '订单已取消', icon: 'none' });
      }
    });
  },

  confirmReceive() {
    wx.showModal({
      title: '确认收货',
      content: '确认已经收到打印资料了吗？',
      success: r => {
        if (!r.confirm) return;
        this.updateStatus('done');
        wx.showToast({ title: '已确认收货', icon: 'success' });
      }
    });
  },

  updateStatus(status) {
    const list = storage.read('printOrders', []) || [];
    const i = list.findIndex(it => it.id === this.id);
    if (i < 0) return;
    list[i] = Object.assign({}, list[i], { status });
    storage.write('printOrders', list);
    this.load();
  }
});
