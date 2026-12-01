const ITEMS = [
  { key: 'calc', name: '口算检查助手', tone: 'red', icon: '算' },
  { key: 'ocr', name: '拍照识字', tone: 'orange', icon: '识' },
  { key: 'trans', name: '拍照翻译', tone: 'purple', icon: 'A' }
];

Page({
  data: { items: ITEMS },

  openItem(e) {
    const key = e.currentTarget.dataset.key;
    wx.navigateTo({ url: '/pages/tool/tool?type=' + key });
  }
});
