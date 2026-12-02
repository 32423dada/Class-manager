const classService = require('../../utils/services/class');
const taskService = require('../../utils/services/task');

const STATUS_TEXT = { arrived: '已到', leave: '请假', absent: '未到', none: '未登记' };

Page({
  data: {
    cls: null,
    names: [],
    rows: [],
    stats: { arrived: 0, leave: 0, absent: 0, none: 0, total: 0 },
    forms: []
  },

  onShow() {
    this.load();
  },

  load() {
    return classService.getManageInfo().then(info => {
      const cls = info.cls || {};
      const names = (info.members || []).map(m => m.name);
      this.setData({ cls, names }, () => Promise.all([this.loadRoll(), this.loadForms()]));
    }).catch(() => wx.showToast({ title: '加载失败', icon: 'none' }));
  },

  loadRoll() {
    return classService.getCheckinStats((this.data.cls || {}).id, this.data.names).then(stats => {
      const rows = stats.rows.map(r => Object.assign({}, r, { statusText: STATUS_TEXT[r.status] || '未登记' }));
      this.setData({ stats, rows });
    });
  },

  loadForms() {
    const cls = this.data.cls || {};
    return taskService.listTasks({ classId: cls.id }).then(tasks => {
      const forms = tasks.filter(t => t.type === 'checkin' || t.type === 'survey');
      return Promise.all(forms.map(t => taskService.stats(t.id).then(s => Object.assign({}, t, s))));
    }).then(forms => this.setData({ forms }));
  },

  setStatus(e) {
    const name = e.currentTarget.dataset.name;
    const status = e.currentTarget.dataset.status;
    const apply = note => classService.setCheckin((this.data.cls || {}).id, name, status, note || '')
      .then(() => {
        wx.showToast({ title: '已登记', icon: 'success' });
        this.loadRoll();
      }).catch(err => wx.showToast({ title: (err && err.message) || '登记失败', icon: 'none' }));
    if (status === 'leave' || status === 'absent') {
      wx.showModal({
        title: STATUS_TEXT[status],
        content: '可填写备注（选填）',
        editable: true,
        placeholderText: '如：就医 / 迟到',
        success: res => { if (res.confirm) apply(res.content); }
      });
    } else {
      apply('');
    }
  },

  openForm(e) {
    const id = e.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
  }
});
