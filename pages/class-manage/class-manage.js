const classService = require('../../utils/services/class');
Page({
  data: {
    loading: true,
    cls: null,
    code: '',
    name: '',
    owner: '',
    school: '',
    members: [],
    list: [],
    requests: [],
    stats: { total: 0, bound: 0, pending: 0 },
    keyword: '',
    roleOptions: [],
    groups: [],
    quickActions: [
      { key: 'import', name: '批量导入', icon: '导', url: '/pages/class-import/class-import' },
      { key: 'contacts', name: '通讯录', icon: '讯', url: '/pages/class-contacts/class-contacts' },
      { key: 'signature', name: '家长签', icon: '签', url: '/pages/class-signature/class-signature' },
      { key: 'checkin', name: '签到登记', icon: '到', url: '/pages/class-checkin/class-checkin' },
      { key: 'group', name: '小组分组', icon: '组', url: '/pages/class-group/class-group' },
      { key: 'qr', name: '班级二维码', icon: '码', url: '/pages/class-qr/class-qr' }
    ]
  },

  onShow() {
    this.load();
  },

  load() {
    classService.getManageInfo().then(info => {
      // 权限门禁：非管理员直接退回，避免家长/家委打开页面就能审批、改资料
      if (!classService.isClassAdmin(info.cls)) {
        this.setData({ loading: false });
        wx.showToast({ title: '只有班级管理员可以进入', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 600);
        return;
      }
      this.setData({
        loading: false,
        cls: info.cls,
        code: info.code,
        name: info.cls ? info.cls.name : '',
        owner: info.cls ? (info.cls.owner || '') : '',
        school: info.cls ? (info.cls.school || '') : '',
        members: info.members,
        requests: info.requests,
        stats: info.stats,
        groups: info.groups || [],
        roleOptions: info.roleOptions || []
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

  // 批量导入 / 通讯录 / 签名 / 签到 / 小组 / 二维码
  openTool(e) {
    const url = e.currentTarget.dataset.url;
    if (url) wx.navigateTo({ url });
  },

  // 设置班长 / 家委会 / 课代表
  setRole(e) {
    const name = e.currentTarget.dataset.name;
    const options = this.data.roleOptions || [];
    if (!name || !options.length) return;
    wx.showActionSheet({
      itemList: options,
      success: res => {
        if (res.tapIndex < 0) return;
        classService.setStudentRole(name, options[res.tapIndex]).then(() => {
          wx.showToast({ title: '已设置', icon: 'success' });
          this.load();
        }).catch(err => wx.showToast({ title: (err && err.message) || '设置失败', icon: 'none' }));
      }
    });
  },

  // 编辑班级资料：名称 / 管理员 / 学校（V0.8.0 整合）
  input(e) {
    this.setData({ [e.currentTarget.dataset.key]: e.detail.value });
  },
  save() {
    if (!this.data.cls) return wx.showToast({ title: '当前没有班级', icon: 'none' });
    if (!this.data.name.trim()) return wx.showToast({ title: '班级名称不能为空', icon: 'none' });
    classService.updateClass(this.data.cls.id, {
      name: this.data.name.trim(),
      owner: this.data.owner.trim(),
      school: this.data.school.trim()
    }).then(cls => {
      this.setData({ cls });
      wx.showToast({ title: '班级资料已保存', icon: 'success' });
    }).catch(err => wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' }));
  },

  // 成员与家庭档案
  members() {
    wx.navigateTo({ url: '/pages/family/family' });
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

  // 管理员转让（二次确认）
  transfer() {
    const self = this;
    wx.showModal({
      title: '管理员转让',
      content: '请输入新管理员姓名，转让后由对方管理班级。',
      editable: true,
      placeholderText: '新管理员姓名',
      success(res) {
        if (!res.confirm || !res.content) return;
        wx.showModal({
          title: '确认转让',
          content: '确定把管理员转让给「' + res.content.trim() + '」吗？',
          success: confirm => {
            if (!confirm.confirm) return;
            classService.transferOwner(res.content).then(cls => {
              self.setData({ cls });
              wx.showToast({ title: '已转让', icon: 'success' });
            }).catch(err => wx.showToast({ title: (err && err.message) || '转让失败', icon: 'none' }));
          }
        });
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
