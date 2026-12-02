// pages/school-attendance/school-attendance.js —— 教职工请假与考勤
const school = require('../../utils/services/school');

const LEAVE_TYPES = ['事假', '病假', '公假', '调休'];

Page({
  data: {
    tab: 'attendance',
    staff: [],
    leaveList: [],
    leaveTypes: LEAVE_TYPES,
    stats: { staffCount: 0, present: 0, onLeave: 0, absent: 0 },
    showAdd: false,
    addForm: { name: '', role: '', phone: '' },
    showLeave: false,
    leaveForm: { staffIndex: 0, typeIndex: 0, startDate: '', endDate: '', reason: '' },
    submitting: false
  },

  onShow() {
    this.load();
  },

  load() {
    Promise.all([
      school.listStaff(),
      school.listStaffLeave(),
      school.summary()
    ]).then(res => {
      const staff = res[0];
      const leaveList = res[1];
      const s = res[2];
      this.setData({
        staff,
        leaveList,
        stats: {
          staffCount: s.staffCount,
          present: s.present,
          onLeave: s.onLeave,
          absent: s.absent
        },
        'leaveForm.staffIndex': Math.min(this.data.leaveForm.staffIndex, Math.max(0, staff.length - 1))
      });
    }).catch(() => {});
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab });
  },

  punch(e) {
    const id = e.currentTarget.dataset.id;
    const type = e.currentTarget.dataset.type;
    school.punch(id, type).then(() => {
      wx.showToast({ title: type === 'out' ? '签退成功' : '签到成功', icon: 'success' });
      this.load();
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' });
    });
  },

  toggleAdd() {
    this.setData({ showAdd: !this.data.showAdd });
  },

  onAddInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['addForm.' + key]: e.detail.value });
  },

  submitAdd() {
    if (this.data.submitting) return;
    if (!String(this.data.addForm.name || '').trim()) {
      wx.showToast({ title: '请填写姓名', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    school.addStaff(this.data.addForm).then(() => {
      this.setData({ submitting: false, showAdd: false, addForm: { name: '', role: '', phone: '' } });
      wx.showToast({ title: '已添加教职工', icon: 'success' });
      this.load();
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '添加失败', icon: 'none' });
    });
  },

  toggleLeave() {
    this.setData({ showLeave: !this.data.showLeave });
  },

  onLeavePicker(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['leaveForm.' + key]: Number(e.detail.value) || 0 });
  },

  onLeaveInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['leaveForm.' + key]: e.detail.value });
  },

  submitLeave() {
    if (this.data.submitting) return;
    const staff = this.data.staff[this.data.leaveForm.staffIndex];
    if (!staff) {
      wx.showToast({ title: '请先添加教职工', icon: 'none' });
      return;
    }
    const type = LEAVE_TYPES[this.data.leaveForm.typeIndex] || LEAVE_TYPES[0];
    this.setData({ submitting: true });
    school.applyStaffLeave({
      staffId: staff.id,
      type,
      startDate: this.data.leaveForm.startDate,
      endDate: this.data.leaveForm.endDate,
      reason: this.data.leaveForm.reason
    }).then(() => {
      this.setData({
        submitting: false,
        showLeave: false,
        leaveForm: { staffIndex: 0, typeIndex: 0, startDate: '', endDate: '', reason: '' }
      });
      wx.showToast({ title: '请假申请已提交', icon: 'success' });
      this.load();
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '提交失败', icon: 'none' });
    });
  },

  decide(e) {
    const id = e.currentTarget.dataset.id;
    const approved = e.currentTarget.dataset.approved === '1';
    school.decideStaffLeave(id, approved).then(() => {
      wx.showToast({ title: approved ? '已通过请假' : '已驳回申请', icon: 'none' });
      this.load();
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' });
    });
  }
});
