// pages/upload-netdisk/upload-netdisk.js 网盘链接上传（百度 / 夸克共用）
const cart = require('../../utils/services/print-cart');

const CONF = {
  baidu: {
    title: '上传百度网盘文件',
    label: '百度网盘分享链接',
    keyword: 'pan.baidu.com',
    name: '百度网盘文件（待解析）',
    placeholder: '粘贴您复制的分享链接，如：\n链接: https://pan.baidu.com/s/1Y7aAhHK7Cz3iyqFgZq0AAA\n提取码: kb62'
  },
  quark: {
    title: '上传夸克网盘文件',
    label: '夸克网盘分享链接',
    keyword: 'pan.quark.cn',
    name: '夸克网盘文件（待解析）',
    placeholder: '粘贴您复制的分享链接，如：\n我用夸克网盘分享了「夸克网盘使用指南.pdf」，点击链接即可保存。\n链接：https://pan.quark.cn/s/6fe61f8952cc'
  }
};

Page({
  data: {
    type: 'baidu',
    conf: CONF.baidu,
    link: ''
  },

  onLoad(query) {
    const type = query && query.type === 'quark' ? 'quark' : 'baidu';
    const conf = CONF[type];
    this.setData({ type, conf });
    wx.setNavigationBarTitle({ title: conf.title });
  },

  onInput(e) {
    this.setData({ link: e.detail.value });
  },

  next() {
    const conf = this.data.conf;
    const link = (this.data.link || '').trim();

    if (!link) {
      return wx.showToast({ title: '请先粘贴分享链接', icon: 'none' });
    }
    if (link.indexOf(conf.keyword) < 0) {
      return wx.showModal({
        title: '链接不合法',
        content: '请粘贴包含 ' + conf.keyword + ' 的分享链接',
        showCancel: false,
        confirmText: '重新粘贴'
      });
    }

    cart.push([{
      name: conf.name,
      sizeText: '来自分享链接',
      pages: 1,
      copies: 1
    }]);
    wx.showToast({ title: '链接已提交', icon: 'success' });
    setTimeout(() => wx.navigateBack(), 700);
  }
});
