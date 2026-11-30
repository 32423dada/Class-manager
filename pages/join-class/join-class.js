const classService = require('../../utils/services/class');

Page({
  data: {
    tab: 'code',
    keyword: '',
    result: null,
    loading: false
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
  join() {
    const r = this.data.result;
    if (!r) return;
    classService.join(r).then(cls => {
      wx.navigateTo({
        url: '/pages/join-role/join-role?className=' + encodeURIComponent(cls.name) +
             '&owner=' + encodeURIComponent(cls.owner)
      });
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '加入失败', icon: 'none' });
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
