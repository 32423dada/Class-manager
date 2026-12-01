// pages/print-orders/print-orders.js 我的打印订单
const storage = require('../../utils/services/storage');

const STATUS_TEXT = {
  unpaid: '待付款',
  unprinted: '待打印',
  unreceived: '待收货',
  done: '已完成',
  refund: '退款/售后',
  cancelled: '订单已取消'
};

const STATUS_CLASS = {
  unpaid: 'warn',
  unprinted: 'info',
  unreceived: 'info',
  done: 'ok',
  refund: 'danger',
  cancelled: 'warn'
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
    tabs: [
      { key: 'all', name: '全部' },
      { key: 'unpaid', name: '待付款' },
      { key: 'unprinted', name: '待打印' },
      { key: 'unreceived', name: '待收货' },
      { key: 'done', name: '已完成' },
      { key: 'refund', name: '退款/售后' }
    ],
    active: 'all',
    orders: [],
    loading: false
  },

  onShow() {
    this.load();
  },

  switchTab(e) {
    const key = e.currentTarget.dataset.key;
    if (key === this.data.active) return;
    this.setData({ active: key }, () => this.load());
  },

  // 从本地读取订单并按当前页签过滤
  load() {
    this.setData({ loading: true });
    const all = storage.read('printOrders', []) || [];
    const active = this.data.active;
    const filtered = active === 'all' ? all : all.filter(o => o.status === active);

    const orders = filtered.map(o => Object.assign({}, o, {
      statusText: STATUS_TEXT[o.status] || '未知状态',
      statusClass: STATUS_CLASS[o.status] || 'warn',
      timeText: formatTime(o.createdAt),
      amountText: Number(o.amount || 0).toFixed(2)
    }));

    this.setData({ orders, loading: false });
  },

  openDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: '/pages/order-detail/order-detail?id=' + id });
  },

  // 联系客服：跳转到客服二维码页（和帮助中心里的入口一致）
  contactService() {
    wx.navigateTo({ url: '/pages/service/service' });
  },

  // 去打印：进入云打印介绍页
  goPrint() {
    wx.navigateTo({ url: '/pages/cloud-print/cloud-print' });
  }
});
