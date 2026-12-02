const classService = require('../../utils/services/class');
const studentService = require('../../utils/services/student');
const auth = require('../../utils/services/auth');

Page({
  data: { student: null, className: '未加入班级', parents: [] },
  onShow() {
    this.load();
  },
  onShareAppMessage() {
    const s = this.data.student;
    if (!s) {
      return { title: '班级小管家', path: '/pages/home/home' };
    }
    return {
      title: '邀请你一起关注' + s.name + '的学习',
      path: '/pages/student-profile/student-profile?bind='
        + encodeURIComponent(s.id) + '&name=' + encodeURIComponent(s.name)
    };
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
          parents: list.map(b => {
            const name = b.userName || (b.userId === uid ? '我' : '家人');
            return {
              id: b.id,
              name,
              relation: b.relation || '家长',
              initial: name.substring(0, 1),
              self: !!uid && b.userId === uid
            };
          })
        });
      });
    }).catch(() => {});
  },
  addChild() {
    wx.navigateTo({ url: '/pages/student-profile/student-profile' });
  }
});
