const taskService = require('../../utils/services/task');
const classService = require('../../utils/services/class');
const studentService = require('../../utils/services/student');
const userService = require('../../utils/services/user');
const auth = require('../../utils/services/auth');
const { tasks: DEMO_TASKS } = require('../../utils/data');

function isTeacherRole(role) {
  return ['教师', '老师', '普通老师', '学校管理员'].indexOf(role) > -1;
}

function deadlineTime(text) {
  if (!text) return 0;
  const t = new Date(String(text).replace(/-/g, '/') + ' 23:59:59').getTime();
  return isNaN(t) ? 0 : t;
}

function countStudents(members) {
  const names = {};
  (members || []).forEach(m => {
    if (m.role === 'teacher') return;
    const name = m.studentName || m.name;
    if (name) names[name] = true;
  });
  return Object.keys(names).length;
}

function demoTask(demo) {
  return {
    id: demo.id,
    classId: '',
    type: 'homework',
    typeText: demo.type,
    title: demo.title,
    content: demo.detail,
    subject: demo.subject,
    deadline: '',
    deadlineText: demo.deadline,
    creatorName: '林老师',
    status: demo.status === '已完成' ? 'closed' : 'open',
    statusText: demo.status,
    isDemo: true
  };
}

function submitLabel(type) {
  if (type === 'notice') return '确认收到';
  if (type === 'checkin') return '提交打卡';
  if (type === 'survey') return '提交问卷';
  return '提交作业';
}

function submitPlaceholder(type) {
  if (type === 'notice') return '可填写回复或补充说明（可不填）';
  if (type === 'checkin') return '记录今天的打卡内容，例如：阅读 20 分钟';
  if (type === 'survey') return '填写问卷内容';
  return '填写文字说明，例如：已完成第 1—8 题';
}

Page({
  data: {
    loading: true,
    task: null,
    isTeacher: false,
    isStudent: false,
    canSubmit: false,
    subs: [],
    mySub: null,
    stats: { submitted: 0, graded: 0, excellent: 0 },
    totalStudents: 0,
    submitRate: 0,
    statusText: '待提交',
    statusClass: '',
    answer: '',
    submitting: false,
    submitLabel: '提交作业',
    submitPlaceholder: '填写文字说明',
    children: []
  },

  onLoad(o) {
    this.taskId = o.id || '';
  },

  onShow() {
    this.load();
  },

  load() {
    if (!this.taskId) {
      this.setData({ loading: false, task: null });
      return;
    }
    this.setData({ loading: true });

    Promise.all([
      userService.getIdentity().catch(() => null),
      studentService.getCurrent().catch(() => null),
      classService.getJoined().catch(() => null),
      studentService.listMine(auth.getUid() || '__none__').catch(() => [])
    ]).then(res => {
      const identity = res[0] || {};
      const student = res[1] || null;
      const joined = res[2] || null;
      const user = getApp().globalData.user || {};
      const role = user.role || identity.role || '教师';
      const isTeacher = isTeacherRole(role);
      const isStudent = role === '家长/学生';
      const children = (res[3] || []).map(x => ({
        id: x.id,
        name: x.name,
        current: !!student && x.id === student.id
      }));
      const studentName = (student && student.name) || identity.name || user.name || '学生用户';
      const studentKey = (student && student.id) || identity.name || studentName;

      return this.loadTask(this.taskId).then(task => {
        if (!task) {
          this.setData({ loading: false, task: null, isTeacher, isStudent });
          return;
        }

        return Promise.all([
          taskService.listSubmissions(task.id),
          task.classId ? classService.getMembers(task.classId).catch(() => []) : Promise.resolve([])
        ]).then(result => {
          const subs = result[0] || [];
          const totalStudents = countStudents(result[1]);

          const mySubRaw = subs.find(s =>
            (s.studentId && s.studentId === studentKey) || s.studentName === studentName
          ) || null;
          const mySub = mySubRaw ? Object.assign({}, mySubRaw, {
            statusText: mySubRaw.status === 'graded' ? '已批改' : '已提交',
            scoreText: mySubRaw.score === null || mySubRaw.score === undefined ? '' : mySubRaw.score + ' 分',
            hasScore: mySubRaw.score !== null && mySubRaw.score !== undefined
          }) : null;

          const decoratedSubs = subs.slice()
            .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0))
            .map(s => Object.assign({}, s, {
              statusText: s.status === 'graded' ? '已批改' : '待批改',
              scoreText: s.score === null || s.score === undefined ? '未打分' : s.score + ' 分'
            }));

          const graded = subs.filter(s => s.status === 'graded').length;
          const excellent = subs.filter(s => s.isExcellent).length;
          const expired = deadlineTime(task.deadline) > 0 && deadlineTime(task.deadline) < Date.now();

          let statusText = isTeacher ? (task.statusText || '进行中') : '待提交';
          if (mySubRaw) statusText = mySubRaw.status === 'graded' ? '已批改' : '已提交';
          else if (!isTeacher && expired) statusText = '已截止';

          this.setData({
            loading: false,
            task,
            isTeacher,
            isStudent,
            canSubmit: isStudent && !expired && (!mySubRaw || mySubRaw.status !== 'graded'),
            subs: decoratedSubs,
            mySub,
            stats: { submitted: subs.length, graded, excellent },
            totalStudents,
            submitRate: totalStudents ? Math.min(100, Math.round(subs.length / totalStudents * 100)) : 0,
            statusText,
            statusClass: mySub ? 'done' : (!isTeacher && expired ? 'muted' : ''),
            submitLabel: submitLabel(task.type),
            submitPlaceholder: submitPlaceholder(task.type),
            className: (joined && joined.name) || '',
            studentName,
            studentKey,
            children
          });
        });
      });
    }).catch(err => {
      this.setData({ loading: false, task: null });
      wx.showToast({ title: (err && err.message) || '加载失败', icon: 'none' });
    });
  },

  loadTask(id) {
    return taskService.getTask(id).then(task => {
      if (task) return task;
      const demo = DEMO_TASKS.find(x => String(x.id) === String(id));
      return demo ? demoTask(demo) : null;
    });
  },

  inputAnswer(e) {
    this.setData({ answer: e.detail.value });
  },

  // 二孩/双胞胎：提交前切换是哪个孩子
  switchChild(e) {
    const id = e.currentTarget.dataset.id;
    if (!id || id === this.data.studentKey) return;
    studentService.setCurrent(id).then(() => {
      this.setData({ answer: '' });
      this.load();
    }).catch(() => wx.showToast({ title: '切换失败', icon: 'none' }));
  },

  submit() {
    if (!this.data.canSubmit || this.data.submitting) return;
    const task = this.data.task;
    if (!task) return;

    const content = String(this.data.answer || '').trim();
    if (!content && task.type === 'homework') {
      return wx.showToast({ title: '请填写提交内容', icon: 'none' });
    }

    this.setData({ submitting: true });
    taskService.submit(task.id, {
      studentId: this.data.studentKey,
      studentName: this.data.studentName,
      content,
      images: []
    }).then(() => {
      this.setData({ submitting: false, answer: '' });
      wx.showToast({ title: '提交成功', icon: 'success' });
      this.load();
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '提交失败', icon: 'none' });
    });
  },

  openGrade() {
    if (!this.data.task) return;
    wx.navigateTo({ url: '/pages/grade/grade?taskId=' + this.data.task.id });
  },

  goBack() {
    wx.navigateBack();
  }
});
