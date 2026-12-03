const { features } = require('../../utils/data');
const taskService = require('../../utils/services/task');
function safeDecode(value) { try { return decodeURIComponent(value || ''); } catch (e) { return value || ''; } }
const ROUTE_ITEMS = [
  { name: '班级详情', desc: '查看当前班级资料', url: '/pages/class-detail/class-detail' },
  { name: '家庭成员', desc: '管理学生档案与家庭绑定', url: '/pages/family/family' },
  { name: '消息中心', desc: '查看作业、通知和系统消息', url: '/pages/message/message' },
  { name: '个人设置', desc: '账号与消息设置', url: '/pages/settings/settings' },
  { name: '帮助中心', desc: '查看使用帮助', url: '/pages/help/help' }
];
Page({
  onLoad(options) { if (options && options.keyword) { const keyword = safeDecode(options.keyword); this.setData({ keyword }); this.search(); } },
  data: { keyword: '', results: [], searched: false },
  onInput(e) { this.setData({ keyword: e.detail.value }); },
  search() {
    const key = this.data.keyword.trim();
    if (!key) return wx.showToast({ title: '请输入搜索内容', icon: 'none' });
    const results = [];
    features.forEach(x => { if ((x.name + x.desc).indexOf(key) >= 0) results.push({ name: x.name, desc: x.desc, type: 'feature', id: x.id }); });
    ROUTE_ITEMS.forEach(x => { if ((x.name + x.desc).indexOf(key) >= 0) results.push({ name: x.name, desc: x.desc, type: 'route', url: x.url }); });
    taskService.listTasks({}).then(items => {
      (items || []).forEach(x => { if ((x.title + (x.content || '') + (x.subject || '') + (x.typeText || '')).indexOf(key) >= 0) results.push({ name: x.title, desc: x.content || x.typeText || '班级任务', type: 'task', id: x.id }); });
      this.setData({ results, searched: true });
    }).catch(() => this.setData({ results, searched: true }));
  },
  open(e) {
    const item = this.data.results[Number(e.currentTarget.dataset.index)];
    if (!item) return;
    if (item.type === 'feature') wx.navigateTo({ url: '/pages/feature/feature?id=' + item.id });
    else if (item.type === 'task') wx.navigateTo({ url: '/pages/detail/detail?id=' + item.id });
    else wx.navigateTo({ url: item.url });
  }
});
