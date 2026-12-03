const ROLES = [
  { key: 'student', name: '我是学生', icon: '学', tone: 'blue' },
  { key: 'parent', name: '我是家长', icon: '家', tone: 'pink' },
  { key: 'teacher', name: '我是老师', icon: '师', tone: 'green' }
];

Page({
  data: { classId: '', className: '', owner: '', banner: '', roles: ROLES },
  onLoad(o) {
    const classId = decodeURIComponent(o.classId || '');
    const className = decodeURIComponent(o.className || '本班');
    const owner = decodeURIComponent(o.owner || '老师');
    const me = (getApp().globalData.user || {}).name || '您';
    this.setData({
      classId,
      className,
      owner,
      banner: (me ? me + '，' : '') + '请选择入班身份'
    });
  },
  choose(e) {
    const key = e.currentTarget.dataset.key;
    wx.navigateTo({
      url: '/pages/join-info/join-info?role=' + key +
           '&classId=' + encodeURIComponent(this.data.classId) +
           '&className=' + encodeURIComponent(this.data.className) +
           '&owner=' + encodeURIComponent(this.data.owner)
    });
  },
  openHelp() {
    wx.navigateTo({ url: '/pages/help/help' });
  },
  goHome() {
    wx.switchTab({ url: '/pages/home/home' });
  }
});
