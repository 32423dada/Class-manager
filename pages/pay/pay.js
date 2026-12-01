// pages/pay/pay.js 确认支付
const cart = require('../../utils/services/print-cart');
const price = require('../../utils/services/print-price');
const storage = require('../../utils/services/storage');

const SHIP_FEE = 3;      // 元
const FREE_LIMIT = 15;   // 满 15 包邮

function pad(n) { return n < 10 ? '0' + n : '' + n; }

function formatTime(ts) {
  const d = new Date(ts);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

Page({
  data: {
    items: [],
    count: 0,
    printFee: '0.00',
    shipFee: '0.00',
    amount: '0.00',
    freeShip: false,
    address: null,
    paying: false
  },

  onLoad() {
    const ctx = cart.peekPay();
    if (!ctx || !ctx.items || !ctx.items.length) {
      wx.showToast({ title: '没有待支付的内容', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }

    const items = ctx.items;
    const printFee = items.reduce((s, it) => s + price.priceOf(it.settings, it.pages), 0);
    const freeShip = printFee >= FREE_LIMIT;
    const shipFee = freeShip ? 0 : SHIP_FEE;
    const amount = printFee + shipFee;

    this.setData({
      items,
      count: items.length,
      printFee: printFee.toFixed(2),
      shipFee: shipFee.toFixed(2),
      freeShip,
      amount: amount.toFixed(2)
    });
  },

  // 从地址页返回时刷新地址
  onShow() {
    const addr = storage.read('printAddress', null);
    this.setData({ address: addr || null });
  },

  editAddress() {
    wx.navigateTo({ url: '/pages/address/address' });
  },

  pay() {
    if (this.data.paying) return;

    // 没有收货地址不能支付
    if (!this.data.address) {
      return wx.showModal({
        title: '请先添加收货地址',
        content: '打印好的资料需要邮寄，添加地址后才能支付',
        confirmText: '去添加',
        success: r => { if (r.confirm) this.editAddress(); }
      });
    }

    wx.showModal({
      title: '确认支付',
      content: '应付 ¥' + this.data.amount + '\n当前为演示环境，不会真实扣款',
      confirmText: '确认支付',
      cancelText: '取消支付',
      success: r => {
        if (r.confirm) {
          this.finish('unprinted');   // 支付成功 → 待打印
        } else if (r.cancel) {
          this.finish('unpaid');      // 取消支付 → 待付款
        }
      }
    });
  },

  finish(status) {
    this.setData({ paying: true });
    const paid = status === 'unprinted';
    wx.showLoading({ title: paid ? '支付中…' : '提交中…', mask: true });

    // 无后端，模拟一次支付/下单
    setTimeout(() => {
      wx.hideLoading();
      this.createOrder(status);
      cart.setResult({ paidIds: this.data.items.map(it => it.id) });
      wx.showToast({ title: paid ? '支付成功' : '已加入待付款', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    }, 800);
  },

  createOrder(status) {
    const items = this.data.items;
    const order = {
      id: 'o' + Date.now(),
      orderNo: String(Date.now()) + ('00000' + Math.floor(Math.random() * 100000)).slice(-5),
      title: items[0].name || '打印文件',
      count: items.length,
      amount: this.data.amount,
      status,
      address: this.data.address,
      createdAt: Date.now()
    };

    const list = storage.read('printOrders', []) || [];
    list.unshift(order);
    storage.write('printOrders', list.slice(0, 100));
  }
});
