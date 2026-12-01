const classService = require('../../utils/services/class');
const studentService = require('../../utils/services/student');
const auth = require('../../utils/services/auth');

Page({
  data: { student: null, className: '未加入班级', parents: [] },
  onShow() {
    this.load();
  },
  load() {
    Promise.all([classService.getJoined(), studentService.getCurrent()]).then(res => {
      const cls = res[0];
      const stu = res[1];
      this.setData({ className: cls ? cls.name : '未加入班级', student: stu });
      if (!stu) return this.setData({ parents: [] });
      return studentService.listParents(stu.id).then(list => {
        const uid = auth.getUid();
        this.setData({
          parents: list.map(b => ({
            id: b.id,
            relation: b.relation || '家长',
            initial: (b.relation || '家').substring(0, 1),
            self: b.userId === uid
          }))
        });
      });
    }).catch(() => {});
  },
  invite() {
    const s = this.data.student;
    if (!s) return wx.showToast({ title: '请先在学生档案里添加孩子', icon: 'none' });
    const link = 'xgj://join?student=' + s.id;
    wx.setClipboardData({
      data: link,
      success: () => {
        wx.showModal({
          title: '邀请链接已复制',
          content: '把链接发给家人，对方加入班级后可以绑定同一个孩子，共同查看作业与通知。',
          showCancel: false
        });
      }
    });
  },
  addChild() {
    wx.navigateTo({ url: '/pages/student-profile/student-profile' });
  }
});
