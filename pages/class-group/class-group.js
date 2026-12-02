const classService = require('../../utils/services/class');

Page({
  data: {
    cls: null,
    students: [],
    groups: [],
    editing: { id: '', name: '', studentIds: [] }
  },

  onShow() {
    this.load();
  },

  load() {
    return classService.getManageInfo().then(info => {
      const cls = info.cls || {};
      this.setData({ cls, students: info.members || [] }, () => Promise.all([
        classService.getGroups(cls.id),
        classService.getGroupStats(cls.id)
      ]).then(res => {
        const stats = {};
        (res[1] || []).forEach(g => { stats[g.id] = g; });
        const groups = (res[0] || []).map(g => Object.assign({}, g, {
          count: (stats[g.id] || {}).count || 0,
          submitted: (stats[g.id] || {}).submitted || 0,
          rate: (stats[g.id] || {}).rate || 0,
          names: (g.studentIds || []).join('、')
        }));
        this.setData({ groups });
      }));
    }).catch(() => wx.showToast({ title: '加载失败', icon: 'none' }));
  },

  startGroup(e) {
    const id = e.currentTarget.dataset.id;
    const group = id ? this.data.groups.find(g => g.id === id) : null;
    this.setData({
      editing: group
        ? { id: group.id, name: group.name, studentIds: (group.studentIds || []).slice() }
        : { id: '', name: '', studentIds: [] }
    });
  },

  onGroupName(e) {
    this.setData({ 'editing.name': e.detail.value });
  },

  toggleStudent(e) {
    const name = e.currentTarget.dataset.name;
    const ids = this.data.editing.studentIds.slice();
    const i = ids.indexOf(name);
    if (i > -1) ids.splice(i, 1); else ids.push(name);
    this.setData({ 'editing.studentIds': ids });
  },

  saveGroup() {
    const editing = this.data.editing;
    const name = String(editing.name || '').trim();
    if (!name) return wx.showToast({ title: '请填写小组名称', icon: 'none' });
    const groups = this.data.groups.slice();
    const dup = groups.find(g => g.name === name && g.id !== editing.id);
    if (dup) return wx.showToast({ title: '小组名称已存在', icon: 'none' });
    const item = {
      id: editing.id || 'g-' + Date.now(),
      name,
      studentIds: editing.studentIds.slice()
    };
    const i = groups.findIndex(g => g.id === item.id);
    if (i > -1) groups[i] = item; else groups.push(item);
    classService.saveGroups((this.data.cls || {}).id, groups).then(() => {
      this.setData({ editing: { id: '', name: '', studentIds: [] } });
      wx.showToast({ title: '已保存', icon: 'success' });
      this.load();
    }).catch(() => wx.showToast({ title: '保存失败', icon: 'none' }));
  },

  deleteGroup(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除小组',
      content: '删除后组内学生将回到未分组，确定继续吗？',
      success: res => {
        if (!res.confirm) return;
        const groups = this.data.groups.filter(g => g.id !== id);
        classService.saveGroups((this.data.cls || {}).id, groups).then(() => {
          wx.showToast({ title: '已删除', icon: 'none' });
          this.load();
        });
      }
    });
  }
});
