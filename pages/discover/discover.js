const userService = require('../../utils/services/user');

const ITEMS = [
  { key: 'calc', name: '口算检查助手', tone: 'red', icon: '算' },
  { key: 'ocr', name: '拍照识字', tone: 'orange', icon: '识' },
  { key: 'trans', name: '拍照翻译', tone: 'purple', icon: 'A' }
];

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

const SIMPLE_ROUTES = {
  calc: '/pages/tool/tool?type=calc',
  ocr: '/pages/tool/tool?type=ocr',
  trans: '/pages/tool/tool?type=trans'
};

const STUDENT_ROUTES = {
  math: '/pages/math-study/math-study',
  coupon: '/pages/coupon/coupon',
  erase: '/pages/exam-erase/exam-erase',
  essay: '/pages/essay-review/essay-review',
  calc: '/pages/mental-check/mental-check',
  ocr: '/pages/photo-ocr/photo-ocr',
  translate: '/pages/photo-translate/photo-translate'
};

Page({
  data: {
    items: ITEMS,
    services: SERVICES,
    tools: TOOLS,
    isStudent: false
  },

  onShow() {
    userService.getIdentity().then(identity => {
      this.setData({ isStudent: !!(identity && identity.role === '家长/学生') });
    }).catch(() => {});
  },

  openItem(e) {
    const { key, name } = e.currentTarget.dataset;
    const routes = this.data.isStudent ? STUDENT_ROUTES : SIMPLE_ROUTES;
    const url = routes[key];
    if (url) {
      wx.navigateTo({ url });
      return;
    }
    wx.showToast({ title: name + '功能待接入', icon: 'none' });
  }
});
