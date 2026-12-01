const SERVICES = [
  { key: 'math', name: '数学自主学', sub: '练口算 | 教材同步', icon: '✖', tone: 'orange' },
  { key: 'coupon', name: '0元优惠券', sub: '外卖/打车/门票超多折扣', icon: '¥', tone: 'orange', badge: '每天可领' }
];

const TOOLS = [
  { key: 'erase', name: '试卷擦除', sub: '擦除手写字迹', icon: '擦', tone: 'teal' },
  { key: 'essay', name: '作文批改', sub: '英语/语文作文 智能批改', icon: '文', tone: 'purple' },
  { key: 'calc', name: '口算检查', sub: '拍照识别 智能判错', icon: '算', tone: 'orange' },
  { key: 'translate', name: '拍照翻译', sub: '拍照识别 中英翻译', icon: 'A', tone: 'purple' },
  { key: 'ocr', name: '拍照识字', sub: '拍照识别 图片文字', icon: '识', tone: 'orange' }
];

Page({
  data: { services: SERVICES, tools: TOOLS },
  openItem(e) {
    const { key, name } = e.currentTarget.dataset;
    const routes = {
      math: '/pages/math-study/math-study',
      coupon: '/pages/coupon/coupon',
      erase: '/pages/exam-erase/exam-erase',
      essay: '/pages/essay-review/essay-review',
      calc: '/pages/mental-check/mental-check',
      ocr: '/pages/photo-ocr/photo-ocr',
      translate: '/pages/photo-translate/photo-translate'
    };
    if (routes[key]) {
      wx.navigateTo({ url: routes[key] });
      return;
    }
    wx.showToast({ title: name + '功能待接入', icon: 'none' });
  }
});
