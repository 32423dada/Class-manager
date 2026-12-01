const leaveService = require('../../utils/services/leave');

const STATUS_TEXT = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  withdrawn: '已撤回'
};

const FILTERS = [
  { key: 'all', text: '全部' },
  { key: 'pending', text: '待审批' },
  { key: 'approved', text: '已通过' },
  { key: 'rejected', text: '已驳回' }
];

const TYPES = ['病假', '事假', '其他'];
const TEACHER_ROLES = ['教师', '老师', '普通老师', '学校管理员'];

function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function dateText(row) {
  if (!row.startDate) return '';
  if (!row.endDate || row.startDate === row.endDate) return row.startDate;
  return row.startDate + ' 至 ' + row.endDate;
}

Page({
  data: {
    roleLabel: '老师',
    userName: '',
    canApply: false,
    canApprove: false,
    filters: FILTERS,
    types: TYPES,
    filter: 'all',
    form: { studentName: '', type: '病假', startDate: today(), endDate: today(), reason: '' },
    requests: [],
    shown: [],
    counts: { pending: 0, approved: 0, rejected: 0, total: 0 }
  },

  onLoad() {
    this.setData({ 'form.startDate': today(), 'form.endDate': today() });
    this.refreshRole();
    this.load();
  },

  onShow() {
    this.refreshRole();
    this.load();
  },

  refreshRole() {
    const u = getApp().globalData.user || {};
    const role = u.role || '教师';
    const isTeacher = TEACHER_ROLES.indexOf(role) > -1;
    const isStudent = role === '家长/学生';
    this.setData({
      roleLabel: isTeacher ? '老师' : role,
      userName: u.name || '',
      canApply: isStudent,
      canApprove: isTeacher,
      'form.studentName': isStudent ? (u.name || '') : this.data.form.studentName
    });
  },

  load() {
    return leaveService.list().then(rows => {
      const mine = this.data.canApply
        ? rows.filter(r => r.applicantName === this.data.userName || r.studentName === this.data.userName)
        : rows;
      const decorated = mine.map(r => Object.assign({}, r, {
        statusText: STATUS_TEXT[r.status] || '待审批',
        dateText: dateText(r),
        canWithdraw: !!this.data.canApply && r.status === 'pending' &&
          (r.applicantName === this.data.userName || r.studentName === this.data.userName)
      }));
      const counts = {
        pending: decorated.filter(r => r.status === 'pending').length,
        approved: decorated.filter(r => r.status === 'approved').length,
        rejected: decorated.filter(r => r.status === 'rejected').length,
        total: decorated.length
      };
      this.setData({
        requests: decorated,
        shown: this.applyFilter(decorated, this.data.filter),
        counts
      });
    }).catch(() => {
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  applyFilter(rows, key) {
    if (key === 'all') return rows;
    return rows.filter(r => r.status === key);
  },

  setFilter(e) {
    const filter = e.currentTarget.dataset.key;
    this.setData({ filter, shown: this.applyFilter(this.data.requests, filter) });
  },

  onFormInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['form.' + key]: e.detail.value });
  },

  onType(e) {
    this.setData({ 'form.type': TYPES[Number(e.detail.value)] });
  },

  async submitApply() {
    if (!this.data.canApply) {
      return wx.showToast({ title: '只有学生和家长可以请假', icon: 'none' });
    }
    const f = this.data.form;
    if (!f.studentName.trim()) return wx.showToast({ title: '请填写学生姓名', icon: 'none' });
    if (!f.reason.trim()) return wx.showToast({ title: '请填写请假事由', icon: 'none' });
    if (f.endDate < f.startDate) return wx.showToast({ title: '结束日期不能早于开始日期', icon: 'none' });
    try {
      await leaveService.add({
        studentName: f.studentName.trim(),
        type: f.type,
        startDate: f.startDate,
        endDate: f.endDate,
        reason: f.reason.trim(),
        applicantName: this.data.userName || f.studentName.trim()
      });
      this.setData({ 'form.reason': '' });
      wx.showToast({ title: '请假已提交' });
      this.load();
    } catch (e) {
      wx.showToast({ title: '提交失败', icon: 'none' });
    }
  },

  async approve(e) {
    if (!this.data.canApprove) {
      return wx.showToast({ title: '只有老师可以审批', icon: 'none' });
    }
    try {
      await leaveService.update(e.currentTarget.dataset.id, {
        status: 'approved',
        approver: this.data.userName || '老师',
        decidedAt: Date.now(),
        comment: '同意请假，请按时返校。'
      });
      wx.showToast({ title: '已批准' });
      this.load();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  reject(e) {
    if (!this.data.canApprove) {
      return wx.showToast({ title: '只有老师可以审批', icon: 'none' });
    }
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '驳回请假',
      content: '请填写驳回原因',
      editable: true,
      placeholderText: '如：请补充医院证明',
      success: res => {
        if (!res.confirm) return;
        leaveService.update(id, {
          status: 'rejected',
          approver: this.data.userName || '老师',
          decidedAt: Date.now(),
          comment: res.content || '请假申请已驳回。'
        }).then(() => {
          wx.showToast({ title: '已驳回' });
          this.load();
        }).catch(() => wx.showToast({ title: '操作失败', icon: 'none' }));
      }
    });
  },

  async withdraw(e) {
    if (!this.data.canApply) {
      return wx.showToast({ title: '只有申请人可以撤回', icon: 'none' });
    }
    const row = this.data.requests.find(r => r.id === e.currentTarget.dataset.id);
    if (!row || !row.canWithdraw) {
      return wx.showToast({ title: '该申请不能撤回', icon: 'none' });
    }
    try {
      await leaveService.update(row.id, { status: 'withdrawn', decidedAt: Date.now() });
      wx.showToast({ title: '已撤回' });
      this.load();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});
