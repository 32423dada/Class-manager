// pages/filing/filing.js 教育部备案公示
// 备案信息全部来自 data/filing.js，页面只负责渲染
const filingData = require('../../data/filing');

Page({
  data: {
    sections: filingData.sections,
    image: filingData.image
  },

  // 点击备案号复制
  copyCode(e) {
    const code = e.currentTarget.dataset.code || '';
    if (!code) return;
    wx.setClipboardData({
      data: code,
      success: () => wx.showToast({ title: '备案号已复制', icon: 'none' })
    });
  }
});
