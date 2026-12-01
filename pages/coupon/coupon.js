const couponService = require('../../utils/services/coupon');

const CATEGORIES = [
  { key: 'takeout', name: '外卖' },
  { key: 'taxi', name: '打车' },
  { key: 'ticket', name: '门票' },
  { key: 'mine', name: '我的' }
];

Page({
  data: {
    categories: CATEGORIES,
    current: 'takeout',
    list: []
  },

  onLoad() {
    this.refresh();
  },

  onShow() {
    this.refresh();
  },

  switchCategory(e) {
    this.setData({ current: e.currentTarget.dataset.key }, () => this.refresh());
  },

  refresh() {
    const claimed = couponService.getClaimedMap();
    let list = [];

    if (this.data.current === 'mine') {
      list = couponService.getMyCoupons().map(item => Object.assign({}, item, { claimed: true }));
    } else {
      list = couponService.getCoupons(this.data.current).map(item => Object.assign({}, item, {
        claimed: !!claimed[item.id]
      }));
    }

    this.setData({ list });
  },

  claim(e) {
    const id = e.currentTarget.dataset.id;
    const claimed = couponService.claim(id);
    wx.showToast({
      title: claimed ? '领取成功' : '今日已领取',
      icon: claimed ? 'success' : 'none'
    });
    this.refresh();
  },

  useCoupon() {
    wx.showModal({
      title: '使用优惠券',
      content: '当前为演示优惠券，实际使用需跳转对应平台。',
      showCancel: false
    });
  },

  onShareAppMessage() {
    return {
      title: '0元优惠券：外卖、打车、门票每天可领',
      path: '/pages/coupon/coupon'
    };
  }
});
