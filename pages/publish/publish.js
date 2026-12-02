const taskService = require('../../utils/services/task');
const classService = require('../../utils/services/class');

const TYPE_META = {
  homework: { title: '发布作业', placeholder: '例如：数学练习册第 32 页' },
  notice: { title: '发布通知', placeholder: '例如：明天下午召开家长会' },
  checkin: { title: '发起打卡', placeholder: '例如：每日阅读 20 分钟' },
  survey: { title: '创建问卷', placeholder: '例如：春游活动报名' },
  score: { title: '发布成绩', placeholder: '例如：第三单元测试成绩' },
  exam: { title: '发布测验', placeholder: '例如：英语 Unit 4 单词测验' }
};

function isTeacherRole(role) {
  return ['教师', '老师', '普通老师', '学校管理员'].indexOf(role) > -1;
}

Page({
  data: {
    pageTitle: '发布作业',
    type: 'homework',
    title: '',
    content: '',
    subject: '',
    date: '',
    className: '',
    classId: '',
    submitting: false
  },

  onLoad(o) {
    const role = (getApp().globalData.user || {}).role || '教师';
    if (!isTeacherRole(role)) {
      wx.showToast({ title: '只有老师可以发布', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }

    const type = TYPE_META[o.type] ? o.type : 'homework';
    this.setData({ type, pageTitle: TYPE_META[type].title });
    this.loadClass();
  },

  loadClass() {
    classService.getJoined().then(joined => {
      if (!joined || !joined.id) {
        wx.showModal({
          title: '还没有班级',
          content: '请先创建或加入班级，再发布内容。',
          confirmText: '去班级',
          success: r => {
            if (r.confirm) wx.switchTab({ url: '/pages/class/class' });
            else wx.navigateBack();
          }
        });
        return;
      }
      this.setData({ classId: joined.id, className: joined.name || '我的班级' });
      classService.getClassInfo(joined.id).then(info => {
        if (info && info.name) this.setData({ className: info.name });
      }).catch(() => {});
    }).catch(() => {
      wx.showToast({ title: '班级信息加载失败', icon: 'none' });
    });
  },

  inputTitle(e) {
    this.setData({ title: e.detail.value });
  },

  inputContent(e) {
    this.setData({ content: e.detail.value });
  },

  inputSubject(e) {
    this.setData({ subject: e.detail.value });
  },

  dateChange(e) {
    this.setData({ date: e.detail.value });
  },

  chooseClass() {
    wx.showToast({ title: this.data.className || '暂无班级', icon: 'none' });
  },

  addAttachment() {
    wx.showToast({ title: '附件上传将在后续版本实现', icon: 'none' });
  },

  submit() {
    if (this.data.submitting) return;

    const title = String(this.data.title || '').trim();
    if (!title) {
      wx.showToast({ title: '请先填写标题', icon: 'none' });
      return;
    }
    if (!this.data.classId) {
      wx.showToast({ title: '请先创建或加入班级', icon: 'none' });
      return;
    }

    const user = getApp().globalData.user || {};
    this.setData({ submitting: true });

    taskService.create({
      classId: this.data.classId,
      type: this.data.type,
      title,
      content: String(this.data.content || '').trim(),
      subject: String(this.data.subject || '').trim() || '综合',
      deadline: this.data.date || '',
      creatorName: user.name || '老师'
    }).then(task => {
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/detail/detail?id=' + task.id });
      }, 500);
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '发布失败', icon: 'none' });
    });
  }
});
