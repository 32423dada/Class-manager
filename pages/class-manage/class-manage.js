// pages/class-manage —— 班级管理：成员、入班审核、邀请口令、班级设置
const classService = require('../../utils/services/class');

Page({
  data: {
    loading: true,
    cls: null,
    code: '',
    members: [],
    list: [],
    requests: [],
    stats: { total: 0, bound: 0, pending: 0 },
    keyword: ''
  },

  onShow() {
    this.load();
  },

  load() {
    classService.getManageInfo().then(info => {
      this.setData({
        loading: false,
        cls: info.cls,
        code: info.code,
        members: info.members,
        requests: info.requests,
        stats: info.stats
      }, () => this.applyFilter(this.data.keyword));
    }).catch(err => {
      this.setData({ loading: false });
      wx.showToast({ title: (err && err.message) || '加载失败', icon: 'none' });
    });
  },

  applyFilter(kw) {
    const k = String(kw || '').trim();
    const members = this.data.members || [];
    const list = k
      ? members.filter(m => m.name.indexOf(k) >= 0 || (m.parent || '').indexOf(k) >= 0 || String(m.studentNo).indexOf(k) >= 0)
      : members.slice();
    this.setData({ list });
  },

  onKeyword(e) {
    const kw = e.detail.value;
    this.setData({ keyword: kw });
    this.applyFilter(kw);
  },

  // 复制 6 位入班口令
  copyCode() {
    wx.setClipboardData({
      data: this.data.code,
      success: () => wx.showToast({ title: '口令已复制', icon: 'none' })
    });
  },

  // 同意某条入班申请
  approve(e) {
    const id = e.currentTarget.dataset.id;
    classService.approveRequest(id).then(() => {
      wx.showToast({ title: '已同意', icon: 'success' });
      this.load();
    }).catch(err => wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' }));
  },

  // 拒绝某条入班申请
  reject(e) {
    const id = e.currentTarget.dataset.id;
    classService.rejectRequest(id).then(() => {
      wx.showToast({ title: '已拒绝', icon: 'none' });
      this.load();
    }).catch(() => wx.showToast({ title: '操作失败', icon: 'none' }));
  },

  // 查看成员详情
  openMember(e) {
    const item = this.data.members[e.currentTarget.dataset.index];
    if (!item) return;
    wx.showModal({
      title: item.name,
      content: '学号：' + (item.studentNo || '未填') + '\n座位：' + (item.seat || '未填') + '\n家长：' + (item.parentBound ? item.parent : '未绑定'),
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 修改班级名称
  rename() {
    const self = this;
    wx.showModal({
      title: '修改班级名称',
      editable: true,
      placeholderText: '输入新的班级名称',
      success(res) {
        if (!res.confirm) return;
        classService.renameClass(res.content).then(cls => {
          self.setData({ cls });
          wx.showToast({ title: '已修改', icon: 'success' });
        }).catch(err => wx.showToast({ title: (err && err.message) || '修改失败', icon: 'none' }));
      }
    });
  },

  // 解散班级（二次确认）
  dissolve() {
    const self = this;
    wx.showModal({
      title: '解散班级',
      content: '解散后成员、审核与班级设置都会清除，且不可恢复。确定继续吗？',
      confirmText: '解散',
      confirmColor: '#E5484D',
      success(res) {
        if (!res.confirm) return;
        classService.dissolve().then(() => {
          wx.showToast({ title: '班级已解散', icon: 'none' });
          setTimeout(() => wx.switchTab({ url: '/pages/class/class' }), 600);
        }).catch(() => wx.showToast({ title: '操作失败', icon: 'none' }));
      }
    });
  },

  onShareAppMessage() {
    const cls = this.data.cls || {};
    return {
      title: '邀请你加入班级「' + (cls.name || '我的班级') + '」',
      path: '/pages/join-class/join-class?code=' + this.data.code
    };
  }
});
