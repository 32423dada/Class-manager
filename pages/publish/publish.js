Page({
  data: { pageTitle: '发布作业', type: 'homework', title: '', content: '', date: '' },

  onLoad(o) {
    const role = (getApp().globalData.user || {}).role || '教师';
    const isTeacher = role === '教师' || role === '老师' || role === '普通老师' || role === '学校管理员';
    if (!isTeacher) {
      wx.showToast({ title: '只有老师可以发布', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }
    const type = o.type || 'homework';
    const map = { homework: '发布作业', notice: '发布通知', checkin: '发起打卡', survey: '创建问卷' };
    this.setData({ type, pageTitle: map[type] || '发布内容' });
  },

  inputTitle(e) {
    this.setData({ title: e.detail.value });
  },

  inputContent(e) {
    this.setData({ content: e.detail.value });
  },

  dateChange(e) {
    this.setData({ date: e.detail.value });
  },

  chooseClass() {
    wx.showToast({ title: '当前仅有一个演示班级', icon: 'none' });
  },

  addAttachment() {
    wx.showToast({ title: '附件上传将在后续版本实现', icon: 'none' });
  },

  submit() {
    if (!this.data.title.trim()) {
      wx.showToast({ title: '请先填写标题', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '发布成功',
      content: '已在本地原型中模拟发布。后续接入后端后将保存到数据库。',
      showCancel: false,
      success: () => wx.navigateBack()
    });
  }
});
