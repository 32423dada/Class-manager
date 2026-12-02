const classService = require('../../utils/services/class');

Page({
  data: {
    tab: 'code',
    keyword: '',
    result: null,
    loading: false
  },
  onLoad(options) {
    const code = options && options.code;
    if (!code) return;
    this.setData({ tab: 'code', keyword: code });
    this.search();
  },
  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab, keyword: '', result: null });
  },
  onInput(e) {
    this.setData({ keyword: e.detail.value });
  },
  search() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    classService.search(this.data.keyword).then(result => {
      this.setData({ result, loading: false });
    }).catch(err => {
      this.setData({ result: null, loading: false });
      wx.showToast({ title: (err && err.message) || '未找到班级', icon: 'none' });
    });
  },
  // 真实加入 / 提交申请放到「完善信息」之后，按身份区分
  join() {
    const r = this.data.result;
    if (!r) return;
    wx.navigateTo({
      url: '/pages/join-role/join-role?classId=' + encodeURIComponent(r.id) +
           '&className=' + encodeURIComponent(r.name) +
           '&owner=' + encodeURIComponent(r.owner)
    });
  },
  noCode() {
    wx.showModal({
      title: '不知道班级口令？',
      content: '请向班主任或家委索取班级口令；也可以切换到「老师手机号」，用老师的手机号查找。',
      showCancel: false
    });
  },
  createClass() {
    wx.navigateBack();
  },
  openHelp() {
    wx.navigateTo({ url: '/pages/help/help' });
  }
});
