const taskService = require('../../utils/services/task');
const classService = require('../../utils/services/class');
const studentService = require('../../utils/services/student');
const userService = require('../../utils/services/user');
const { tasks: DEMO_TASKS } = require('../../utils/data');

function isTeacherRole(role) {
  return ['教师', '老师', '普通老师', '学校管理员'].indexOf(role) > -1;
}

function demoTask(demo) {
  return {
    id: demo.id,
    type: 'homework',
    typeText: demo.type,
    title: demo.title,
    content: demo.detail,
    subject: demo.subject,
    deadline: '',
    deadlineText: demo.deadline,
    status: demo.status === '已完成' ? 'closed' : 'open',
    statusText: demo.status,
    creatorName: '林老师',
    submitted: demo.done,
    total: demo.total,
    isDemo: true
  };
}

Page({
  data: {
    tasks: [],
    shown: [],
    filter: 'all',
    isTeacher: false,
    isStudent: false,
    loading: true
  },

  onShow() {
    this.load();
  },

  load() {
    this.setData({ loading: true });

    Promise.all([
      classService.getJoined().catch(() => null),
      userService.getIdentity().catch(() => null),
      studentService.getCurrent().catch(() => null)
    ]).then(res => {
      const joined = res[0] || null;
      const identity = res[1] || {};
      const student = res[2] || null;
      const user = getApp().globalData.user || {};
      const role = user.role || identity.role || '教师';
      const isTeacher = isTeacherRole(role);
      const isStudent = role === '家长/学生';
      const studentName = (student && student.name) || identity.name || user.name || '学生用户';
      const studentKey = (student && student.id) || identity.name || studentName;
      const classId = (joined && joined.id) || '';

      return taskService.listTasks(classId ? { classId } : {}).then(tasks => {
        const list = tasks.length ? tasks : DEMO_TASKS.map(demoTask);
        return Promise.all(list.map(t => this.decorateTask(t, studentKey, studentName)));
      }).then(list => {
        this.allTasks = list;
        this.setData({ loading: false, isTeacher, isStudent });
        this.applyFilter(this.data.filter);
      });
    }).catch(err => {
      this.setData({ loading: false });
      wx.showToast({ title: (err && err.message) || '加载失败', icon: 'none' });
    });
  },

  decorateTask(task, studentKey, studentName) {
    return Promise.all([
      taskService.stats(task.id).catch(() => ({ submitted: 0, graded: 0, excellent: 0 })),
      taskService.listSubmissions(task.id).catch(() => [])
    ]).then(result => {
      const stats = result[0];
      const subs = result[1];
      const mine = subs.find(s =>
        (s.studentId && s.studentId === studentKey) || s.studentName === studentName
      ) || null;
      const total = Number(task.total) || 0;
      const base = task.isDemo ? (Number(task.submitted) || 0) : 0;
      const submitted = base + (stats.submitted || 0);

      return Object.assign({}, task, {
        typeText: task.typeText || task.type || '任务',
        statusText: task.statusText || task.status || '进行中',
        subject: task.subject || '综合',
        content: task.content || task.detail || '',
        deadlineText: task.deadlineText || task.deadline || '不限',
        submitted,
        graded: stats.graded || 0,
        doneByMe: !!mine,
        myStatus: mine ? (mine.status === 'graded' ? '已批改' : '已提交') : '',
        rate: total ? Math.min(100, Math.round(submitted / total * 100)) : 0,
        progressText: total ? ('已提交 ' + submitted + '/' + total) : ('已提交 ' + submitted + ' 人')
      });
    });
  },

  change(e) {
    this.applyFilter(e.currentTarget.dataset.filter);
  },

  applyFilter(filter) {
    const all = this.allTasks || [];
    let shown = all;
    if (filter === 'todo') {
      shown = all.filter(t => !t.doneByMe && t.status !== 'closed');
    } else if (filter === 'done') {
      shown = all.filter(t => t.doneByMe || t.status === 'closed');
    }
    this.setData({ filter, shown });
  },

  open(e) {
    wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id });
  },

  goPublish() {
    wx.navigateTo({ url: '/pages/publish/publish?type=homework' });
  }
});
