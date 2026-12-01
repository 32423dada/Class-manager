const growthService = require('../../utils/services/growth');

const TEACHER_ROLES = ['教师', '老师', '普通老师', '学校管理员'];
const TYPES = ['成长记录', '奖励记录'];

const FILTERS = [
  { key: 'all', text: '全部' },
  { key: 'growth', text: '成长档案' },
  { key: 'reward', text: '奖励记录' },
  { key: 'report', text: '成长报告' }
];

const TYPE_TEXT = { growth: '成长记录', reward: '奖励记录', report: '成长报告' };
const TYPE_ICON = { growth: '🌱', reward: '🌸', report: '📄' };

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

Page({
  data: {
    roleLabel: '老师',
    canAdd: false,
    filters: FILTERS,
    types: TYPES,
    typeIndex: 0,
    filter: 'all',
    form: { studentName: '', title: '', content: '', flowers: 1 },
    records: [],
    shown: [],
    counts: { total: 0, growth: 0, reward: 0, report: 0, flowers: 0 }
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
    this.setData({
      roleLabel: isTeacher ? '老师' : role,
      canAdd: isTeacher
    });
  },

  load() {
    return growthService.list().then(rows => {
      const records = rows.map(r => Object.assign({}, r, {
        typeText: TYPE_TEXT[r.type] || '成长记录',
        typeIcon: TYPE_ICON[r.type] || '🌱',
        dateText: formatTime(r.createdAt)
      }));
      const counts = {
        total: records.length,
        growth: records.filter(r => r.type === 'growth').length,
        reward: records.filter(r => r.type === 'reward').length,
        report: records.filter(r => r.type === 'report').length,
        flowers: records.reduce((sum, r) => sum + (Number(r.flowers) || 0), 0)
      };
      this.setData({
        records,
        shown: this.applyFilter(records, this.data.filter),
        counts
      });
    }).catch(() => {
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  applyFilter(rows, key) {
    if (key === 'all') return rows;
    return rows.filter(r => r.type === key);
  },

  setFilter(e) {
    const filter = e.currentTarget.dataset.key;
    this.setData({ filter, shown: this.applyFilter(this.data.records, filter) });
  },

  onFormInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['form.' + key]: e.detail.value });
  },

  onType(e) {
    const typeIndex = Number(e.detail.value);
    this.setData({ typeIndex, 'form.type': TYPES[typeIndex] });
  },

  async addRecord() {
    if (!this.data.canAdd) {
      return wx.showToast({ title: '只有老师可以添加记录', icon: 'none' });
    }
    const f = this.data.form;
    if (!f.studentName.trim()) return wx.showToast({ title: '请填写学生姓名', icon: 'none' });
    if (!f.title.trim()) return wx.showToast({ title: '请填写记录标题', icon: 'none' });
    const type = this.data.typeIndex === 1 ? 'reward' : 'growth';
    try {
      await growthService.add({
        studentName: f.studentName.trim(),
        type,
        title: f.title.trim(),
        content: f.content.trim(),
        flowers: type === 'reward' ? Math.max(1, Number(f.flowers) || 1) : 0,
        author: getApp().globalData.user && getApp().globalData.user.name || '老师'
      });
      this.setData({ 'form.title': '', 'form.content': '' });
      wx.showToast({ title: '记录已添加' });
      this.load();
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  async generateReport() {
    if (!this.data.canAdd) {
      return wx.showToast({ title: '只有老师可以生成报告', icon: 'none' });
    }
    const name = this.data.form.studentName.trim();
    if (!name) return wx.showToast({ title: '请填写学生姓名', icon: 'none' });
    try {
      await growthService.generateReport(name);
      wx.showToast({ title: '报告已生成' });
      this.setData({ filter: 'report', shown: this.applyFilter(this.data.records, 'report') });
      this.load();
    } catch (e) {
      wx.showToast({ title: '生成失败', icon: 'none' });
    }
  }
});
