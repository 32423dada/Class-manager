const classService = require('../../utils/services/class');
const studentService = require('../../utils/services/student');
Page({
  data: { cls: null, members: [] },
  onShow() {
    Promise.all([classService.getJoined(), studentService.listStudents()]).then(([cls, students]) => {
      this.setData({ cls, members: (students || []).map(x => ({ name: x.name, avatarChar: (x.name || '生').slice(0, 1), role: x.relation || '学生' })) });
    });
  },
  manage() { wx.navigateTo({ url: '/pages/class-manage/class-manage' }); },
  family() { wx.navigateTo({ url: '/pages/family/family' }); },
  copyInviteCode() {
    const code = this.data.cls && (this.data.cls.inviteCode || this.data.cls.code);
    if (!code) return wx.showToast({ title: '当前班级暂无口令', icon: 'none' });
    wx.setClipboardData({ data: String(code), success: () => wx.showToast({ title: '班级口令已复制', icon: 'success' }) });
  },
  share() { wx.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage'] }); },
  onShareAppMessage() {
    const cls = this.data.cls || {};
    const code = cls.inviteCode || cls.code || '123456';
    return { title: '邀请你加入' + (cls.name || '班级'), path: '/pages/join-class/join-class?code=' + encodeURIComponent(code) };
  }
});
