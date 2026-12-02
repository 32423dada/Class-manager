// pages/collect/collect.js —— 接龙 / 问卷 / 投票 / 报名 / 填表入口与列表
const collect = require('../../utils/services/collect');

const KINDS = [
  { key: 'chain', name: '接龙', desc: '报名 / 信息接龙', icon: '链' },
  { key: 'questionnaire', name: '问卷', desc: '单选、多选、填空、评分、传图', icon: '问' },
  { key: 'poll', name: '投票', desc: '单选或多选投票', icon: '投' },
  { key: 'signup', name: '活动报名', desc: '名额限制、自动查重', icon: '报' },
  { key: 'form', name: '填表收集', desc: '自定义表单项与顺序', icon: '表' }
];

Page({
  data: {
    kinds: KINDS,
    tasks: [],
    loading: true
  },

  onShow() {
    this.load();
  },

  load() {
    this.setData({ loading: true });
    collect.listCollectTasks().then(tasks => {
      this.setData({ tasks, loading: false });
    }).catch(() => {
      this.setData({ loading: false });
      wx.showToast({ title: '列表加载失败', icon: 'none' });
    });
  },

  create(e) {
    const kind = e.currentTarget.dataset.kind;
    wx.navigateTo({ url: '/pages/collect-create/collect-create?kind=' + (kind || 'questionnaire') });
  },

  openStats(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/collect-stats/collect-stats?taskId=' + id });
  },

  openFill(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/collect-fill/collect-fill?taskId=' + id });
  },

  configure(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/collect-create/collect-create?taskId=' + id + '&kind=questionnaire' });
  }
});
