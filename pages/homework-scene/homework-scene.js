const taskService = require('../../utils/services/task');

Page({
  data: { scenes: [] },

  onLoad() {
    taskService.getScenes().then(scenes => this.setData({ scenes }));
  },

  use(e) {
    const s = this.data.scenes.find(x => x.id === e.currentTarget.dataset.id);
    if (!s) return;
    wx.navigateTo({
      url: '/pages/publish/publish?type=homework' +
        '&presetTitle=' + encodeURIComponent(s.title) +
        '&presetContent=' + encodeURIComponent(s.content) +
        '&presetSubject=' + encodeURIComponent(s.subject) +
        '&presetType=homework'
    });
  }
});
