const taskService = require('../../utils/services/task');

const TYPE_NAMES = { homework: '作业', notice: '通知', checkin: '打卡', survey: '问卷' };

Page({
  data: {
    list: [],
    tabs: [
      { key: 'all', text: '全部' },
      { key: 'homework', text: '作业' },
      { key: 'notice', text: '通知' },
      { key: 'checkin', text: '打卡' }
    ],
    tab: 'all',
    shown: []
  },

  onLoad() {
    taskService.getTemplates().then(list => {
      const decorated = list.map(t => Object.assign({}, t, { typeName: TYPE_NAMES[t.type] || '任务' }));
      this.setData({ list: decorated }, () => this.applyTab());
    });
  },

  changeTab(e) {
    this.setData({ tab: e.currentTarget.dataset.key }, () => this.applyTab());
  },

  applyTab() {
    const tab = this.data.tab;
    this.setData({ shown: tab === 'all' ? this.data.list : this.data.list.filter(t => t.type === tab) });
  },

  use(e) {
    const id = e.currentTarget.dataset.id;
    const t = this.data.list.find(x => x.id === id);
    if (!t) return;
    wx.navigateTo({
      url: '/pages/publish/publish?type=' + t.type + '&template=' + encodeURIComponent(t.name)
    });
  }
});
