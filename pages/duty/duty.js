const dutyService = require('../../utils/services/duty');

const DAYS = dutyService.DAYS;
const TEACHER_ROLES = ['教师', '老师', '普通老师', '学校管理员'];

const TABS = [
  { key: 'roster', text: '本周值日' },
  { key: 'rotation', text: '值日轮换' },
  { key: 'records', text: '值日记录' }
];

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

Page({
  data: {
    roleLabel: '老师',
    canManage: false,
    tabs: TABS,
    tab: 'roster',
    days: DAYS,
    dayIndex: 0,
    form: { students: '', task: '' },
    assignments: [],
    groups: [],
    records: [],
    stats: { total: 0, done: 0, pending: 0, groups: 0 }
  },

  onLoad() {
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
    this.setData({ roleLabel: isTeacher ? '老师' : role, canManage: isTeacher });
  },

  load() {
    return dutyService.listAll().then(data => {
      const assignments = data.assignments.map(a => Object.assign({}, a, {
        dayText: DAYS[a.day - 1] || '未知',
        statusText: a.done ? '已完成' : '待完成'
      })).sort((a, b) => a.day - b.day);
      const records = data.records.map(r => Object.assign({}, r, {
        dayText: DAYS[r.day - 1] || '未知',
        dateText: formatTime(r.createdAt)
      }));
      const stats = {
        total: assignments.length,
        done: assignments.filter(a => a.done).length,
        pending: assignments.filter(a => !a.done).length,
        groups: data.groups.length
      };
      this.setData({ assignments, groups: data.groups, records, stats }, () => this.syncForm());
    }).catch(() => wx.showToast({ title: '加载失败', icon: 'none' }));
  },

  syncForm() {
    const day = this.data.dayIndex + 1;
    const found = this.data.assignments.find(a => a.day === day);
    this.setData({
      form: {
        students: found ? found.students || '' : '',
        task: found ? found.task || '' : ''
      }
    });
  },

  setTab(e) {
    this.setData({ tab: e.currentTarget.dataset.key });
  },

  onDay(e) {
    this.setData({ dayIndex: Number(e.detail.value) }, () => this.syncForm());
  },

  selectDay(e) {
    this.setData({ dayIndex: Number(e.currentTarget.dataset.index) }, () => {
      this.syncForm();
      this.setData({ tab: 'roster' });
    });
  },

  onFormInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['form.' + key]: e.detail.value });
  },

  async saveAssignment() {
    if (!this.data.canManage) return wx.showToast({ title: '只有老师可以编辑', icon: 'none' });
    const f = this.data.form;
    if (!f.students.trim()) return wx.showToast({ title: '请填写值日学生', icon: 'none' });
    try {
      await dutyService.setAssignment(this.data.dayIndex + 1, {
        students: f.students.trim(),
        task: (f.task || '').trim()
      });
      wx.showToast({ title: '安排已保存' });
      this.load();
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  async markDone(e) {
    if (!this.data.canManage) return wx.showToast({ title: '只有老师可以确认', icon: 'none' });
    try {
      await dutyService.markDone(Number(e.currentTarget.dataset.day));
      wx.showToast({ title: '已记录完成' });
      this.load();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});
