const messageService = require('../../utils/services/message');

Page({
  data: { msg: null },
  onLoad(o) {
    this.id = o.id;
    messageService.get(this.id).then(msg => {
      if (!msg) {
        wx.showToast({ title: '消息不存在', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 600);
        return;
      }
      this.setData({ msg });
      return messageService.markRead(this.id);
    }).catch(() => {});
  },
  back() { wx.navigateBack(); }
});
