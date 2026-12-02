const leaveService = require('../../utils/services/leave');

const STATUS_TEXT = {
  pending: '待审批',
  approved: '已通过',
  rejected: '已驳回',
  withdrawn: '已撤回',
  canceled: '已销假'
};

const FILTERS = [
  { key: 'all', text: '全部' },
  { key: 'pending', text: '待审批' },
  { key: 'approved', text: '已通过' },
  { key: 'rejected', text: '已驳回' },
  { key: 'canceled', text: '已销假' }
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
    form: { studentName: '', type: '病假', startDate: today(), endDate: today(), reason: '', signature: '' },
    showSign: false,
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

  toggleSign() {
    const next = !this.data.showSign;
    this.setData({ showSign: next }, () => { if (next) setTimeout(() => this.initSign(), 50); });
  },

  initSign() {
    if (!wx.createSelectorQuery) return;
    wx.createSelectorQuery().select('#leaveSignCanvas').fields({ node: true, size: true }).exec(res => {
      const item = res && res[0];
      if (!item || !item.node) return;
      const canvas = item.node;
      const ctx = canvas.getContext('2d');
      const dpr = (wx.getSystemInfoSync && wx.getSystemInfoSync().pixelRatio) || 1;
      canvas.width = Math.floor(item.width * dpr);
      canvas.height = Math.floor(item.height * dpr);
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, item.width, item.height);
      ctx.strokeStyle = '#1F2937';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      this.signCanvas = canvas;
      this.signCtx = ctx;
      wx.createSelectorQuery().select('#leaveSignCanvas').boundingClientRect(rect => {
        this.signRect = rect;
      }).exec();
    });
  },

  signPoint(e) {
    const touch = (e.touches || [])[0];
    if (!touch) return null;
    if (this.signRect && touch.clientX !== undefined) {
      return { x: touch.clientX - this.signRect.left, y: touch.clientY - this.signRect.top };
    }
    return { x: touch.x, y: touch.y };
  },

  onSignStart(e) {
    if (!this.signCtx) return;
    const p = this.signPoint(e);
    if (!p) return;
    this.lastSignPoint = p;
    this.signCtx.beginPath();
    this.signCtx.moveTo(p.x, p.y);
    this.signCtx.lineTo(p.x + 0.1, p.y + 0.1);
    this.signCtx.stroke();
  },

  onSignMove(e) {
    if (!this.signCtx || !this.lastSignPoint) return;
    const p = this.signPoint(e);
    if (!p) return;
    this.signCtx.beginPath();
    this.signCtx.moveTo(this.lastSignPoint.x, this.lastSignPoint.y);
    this.signCtx.lineTo(p.x, p.y);
    this.signCtx.stroke();
    this.lastSignPoint = p;
  },

  onSignEnd() {
    this.lastSignPoint = null;
  },

  clearSign() {
    if (!this.signCtx || !this.signCanvas) return;
    const w = this.signCanvas.width;
    const h = this.signCanvas.height;
    this.signCtx.save();
    this.signCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.signCtx.fillStyle = '#FFFFFF';
    this.signCtx.fillRect(0, 0, w, h);
    this.signCtx.restore();
  },

  saveSign() {
    if (!this.signCanvas) return wx.showToast({ title: '画布未就绪', icon: 'none' });
    wx.canvasToTempFilePath({
      canvas: this.signCanvas,
      fileType: 'png',
      success: res => this.setData({ 'form.signature': res.tempFilePath, showSign: false }),
      fail: () => wx.showToast({ title: '生成签名失败', icon: 'none' })
    });
  },

  previewSign() {
    const path = this.data.form.signature;
    if (path) wx.previewImage({ urls: [path], current: path });
  },

  async submitApply() {
    if (!this.data.canApply) {
      return wx.showToast({ title: '只有学生和家长可以请假', icon: 'none' });
    }
    const f = this.data.form;
    if (!f.studentName.trim()) return wx.showToast({ title: '请填写学生姓名', icon: 'none' });
    if (!f.reason.trim()) return wx.showToast({ title: '请填写请假事由', icon: 'none' });
    if (f.endDate < f.startDate) return wx.showToast({ title: '结束日期不能早于开始日期', icon: 'none' });
    if (!f.signature) return wx.showToast({ title: '请先手写家长签名', icon: 'none' });
    try {
      await leaveService.add({
        studentName: f.studentName.trim(),
        type: f.type,
        startDate: f.startDate,
        endDate: f.endDate,
        reason: f.reason.trim(),
        applicantName: this.data.userName || f.studentName.trim(),
        signature: f.signature
      });
      this.setData({ 'form.reason': '', 'form.signature': '' });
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
  },

  async cancelLeave(e) {
    if (!this.data.canApprove) {
      return wx.showToast({ title: '只有老师可以销假', icon: 'none' });
    }
    const id = e.currentTarget.dataset.id;
    try {
      await leaveService.update(id, {
        status: 'canceled',
        cancelAt: Date.now(),
        comment: '已销假，学生已返校。'
      });
      wx.showToast({ title: '已销假' });
      this.load();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});
