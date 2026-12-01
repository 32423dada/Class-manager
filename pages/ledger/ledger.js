const financeService = require('../../utils/services/finance');

const TEACHER_ROLES = ['教师', '老师', '普通老师', '学校管理员'];
const FILTERS = [
  { key: 'all', text: '全部' },
  { key: 'paid', text: '已缴' },
  { key: 'unpaid', text: '待缴' }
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
    canPay: false,
    filters: FILTERS,
    filter: 'all',
    items: [],
    records: [],
    shown: [],
    stats: { items: 0, paid: 0, unpaid: 0, amount: 0 },
    teacherForm: { title: '', amount: '', deadline: '', desc: '' },
    parentForm: { itemIndex: 0, studentName: '' }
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
      canManage: isTeacher,
      canPay: role === '家长/学生',
      'parentForm.studentName': u.relation || u.name || this.data.parentForm.studentName || ''
    });
  },

  load() {
    return Promise.all([financeService.listItems(), financeService.listRecords()])
      .then(([items, records]) => {
        const itemMap = {};
        items.forEach(i => { itemMap[i.id] = i; });
        const decorated = records.map(r => Object.assign({}, r, {
          itemTitle: itemMap[r.itemId] ? itemMap[r.itemId].title : '已删除项目',
          statusText: r.status === 'paid' ? '已缴' : '待缴',
          dateText: formatTime(r.paidAt)
        }));
        const stats = {
          items: items.length,
          paid: decorated.filter(r => r.status === 'paid').length,
          unpaid: decorated.filter(r => r.status === 'unpaid').length,
          amount: decorated.filter(r => r.status === 'paid').reduce((s, r) => s + Number(r.amount || 0), 0)
        };
        this.setData({
          items,
          records: decorated,
          stats,
          shown: this.applyFilter(decorated, this.data.filter),
          'parentForm.itemIndex': Math.min(this.data.parentForm.itemIndex, Math.max(0, items.length - 1))
        });
      })
      .catch(() => wx.showToast({ title: '加载失败', icon: 'none' }));
  },

  applyFilter(rows, key) {
    if (key === 'all') return rows;
    return rows.filter(r => r.status === key);
  },

  setFilter(e) {
    const filter = e.currentTarget.dataset.key;
    this.setData({ filter, shown: this.applyFilter(this.data.records, filter) });
  },

  onTeacherInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['teacherForm.' + key]: e.detail.value });
  },

  onParentInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['parentForm.' + key]: e.detail.value });
  },

  onParentItem(e) {
    this.setData({ 'parentForm.itemIndex': Number(e.detail.value) });
  },

  async addItem() {
    if (!this.data.canManage) return wx.showToast({ title: '只有老师可以创建费用', icon: 'none' });
    const f = this.data.teacherForm;
    const amount = Number(f.amount);
    if (!f.title.trim()) return wx.showToast({ title: '请填写项目名称', icon: 'none' });
    if (!amount || amount <= 0) return wx.showToast({ title: '请填写正确金额', icon: 'none' });
    try {
      await financeService.addItem({
        title: f.title.trim(),
        amount,
        deadline: f.deadline,
        desc: (f.desc || '').trim()
      });
      this.setData({ 'teacherForm.title': '', 'teacherForm.amount': '', 'teacherForm.desc': '' });
      wx.showToast({ title: '项目已创建' });
      this.load();
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  async toggleRecord(e) {
    if (!this.data.canManage) return wx.showToast({ title: '只有老师可以修改', icon: 'none' });
    const { id, status } = e.currentTarget.dataset;
    const record = this.data.records.find(r => r.id === id);
    if (!record) return;
    try {
      await financeService.setRecord(record.itemId, record.studentName, status === 'paid' ? 'unpaid' : 'paid');
      wx.showToast({ title: status === 'paid' ? '已改为待缴' : '已标记缴清' });
      this.load();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  async pay() {
    if (!this.data.canPay) return wx.showToast({ title: '只有学生家长可以缴费', icon: 'none' });
    const f = this.data.parentForm;
    const item = this.data.items[f.itemIndex];
    if (!item) return wx.showToast({ title: '暂无缴费项目', icon: 'none' });
    if (!f.studentName.trim()) return wx.showToast({ title: '请填写学生姓名', icon: 'none' });
    try {
      await financeService.setRecord(item.id, f.studentName.trim(), 'paid');
      wx.showToast({ title: '缴费成功' });
      this.load();
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});
