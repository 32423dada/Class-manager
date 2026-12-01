// pages/cloud-print/cloud-print.js 云打印介绍
// 六张长图按顺序上下排列，只读展示，不响应点击放大。
const IMAGES = [
  '/assets/cloud-print-1.jpg',
  '/assets/cloud-print-2.jpg',
  '/assets/cloud-print-3.jpg',
  '/assets/cloud-print-4.jpg',
  '/assets/cloud-print-5.jpg',
  '/assets/cloud-print-6.jpg'
];

Page({
  data: {
    images: IMAGES
  },

  // 我的订单：返回上一页（订单列表）
  goOrders() {
    const pages = getCurrentPages();
    if (pages.length > 1) wx.navigateBack();
    else wx.redirectTo({ url: '/pages/print-orders/print-orders' });
  },

  // 我要打印：进入打印列表
  goPrint() {
    wx.navigateTo({ url: '/pages/print-list/print-list' });
  }
});
