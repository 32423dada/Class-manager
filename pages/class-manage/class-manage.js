const classService = require('../../utils/services/class');
Page({
  data: { cls: null, name: '', owner: '', school: '' },
  onShow() { classService.getJoined().then(cls => this.setData({ cls, name: cls ? cls.name : '', owner: cls ? cls.owner : '', school: cls ? cls.school : '' })); },
  input(e) { this.setData({ [e.currentTarget.dataset.key]: e.detail.value }); },
  save() {
    if (!this.data.cls) return wx.showToast({ title: '当前没有班级', icon: 'none' });
    if (!this.data.name.trim()) return wx.showToast({ title: '班级名称不能为空', icon: 'none' });
    classService.updateClass(this.data.cls.id, { name: this.data.name.trim(), owner: this.data.owner.trim(), school: this.data.school.trim() }).then(cls => {
      this.setData({ cls }); wx.showToast({ title: '班级资料已保存', icon: 'success' });
    }).catch(err => wx.showToast({ title: err.message || '保存失败', icon: 'none' }));
  },
  members() { wx.navigateTo({ url: '/pages/family/family' }); },
  share() { wx.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage'] }); },
  onShareAppMessage() {
    const cls = this.data.cls || {};
    const code = cls.inviteCode || cls.code || '123456';
    return { title: '邀请你加入' + (cls.name || '班级'), path: '/pages/join-class/join-class?code=' + encodeURIComponent(code) };
  },
  leave() {
    if (!this.data.cls) return;
    wx.showModal({ title: '退出当前班级', content: '退出后本机当前班级会切换到其他班级（如有）。', success: r => {
      if (!r.confirm) return;
      classService.leave(this.data.cls.id).then(() => { wx.showToast({ title: '已退出班级', icon: 'success' }); wx.switchTab({ url: '/pages/class/class' }); });
    }});
  }
});
