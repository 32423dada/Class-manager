const taskService = require('../../utils/services/task');
const examService = require('../../utils/services/exam');
const studentService = require('../../utils/services/student');
const userService = require('../../utils/services/user');

function isTeacherRole(role) {
  return ['教师', '老师', '普通老师', '学校管理员'].indexOf(role) > -1;
}
function answerText(q) {
  if (q.type === 'multiple') return (q.answer || []).join('、');
  return q.answer == null || q.answer === '' ? '略' : String(q.answer);
}

Page({
  data: {
    loading: true,
    task: null,
    paper: null,
    isTeacher: false,
    studentName: '',
    studentKey: '',
    session: null,
    status: 'ready',
    questions: [],
    remainingText: '',
    submitting: false
  },

  onLoad(o) {
    this.taskId = (o && o.taskId) || '';
    this.load();
  },

  onUnload() {
    if (this.timer) clearInterval(this.timer);
  },

  load() {
    if (!this.taskId) return this.setData({ loading: false });
    Promise.all([
      taskService.getTask(this.taskId),
      studentService.getCurrent().catch(() => null),
      userService.getIdentity().catch(() => null)
    ]).then(res => {
      const task = res[0];
      if (!task) return this.setData({ loading: false });
      const user = getApp().globalData.user || {};
      const role = user.role || (res[2] || {}).role || '教师';
      const student = res[1] || {};
      const identity = res[2] || {};
      const name = student.name || identity.name || user.name || '学生';
      const key = student.id || identity.name || name;
      const isTeacher = isTeacherRole(role);
      if (isTeacher) {
        this.setData({ loading: false, task, isTeacher, studentName: name, studentKey: key });
        return;
      }
      if (!task.examPaperId) {
        this.setData({ loading: false, task, isTeacher, studentName: name, studentKey: key });
        return;
      }
      examService.getPaper(task.examPaperId).then(paper => {
        if (!paper) return this.setData({ loading: false, task, isTeacher });
        examService.getMySession(task.id, key).then(existing => {
          this.paper = paper;
          this.studentKey = key;
          this.studentName = name;
          this.setData({ loading: false, task, paper, isTeacher, studentName: name, studentKey: key });
          if (existing && existing.status !== 'doing') this.showResult(existing);
          else if (existing) this.resume(existing);
          else this.setData({ status: 'ready', questions: this.decorate(paper, {}) });
        });
      }).catch(() => this.setData({ loading: false, task, isTeacher }));
    }).catch(() => this.setData({ loading: false }));
  },

  decorate(paper, answers, session) {
    const detail = session ? (session.detail || []) : [];
    return (paper.rows || []).map(q => {
      const a = answers ? answers[q.id] : undefined;
      const d = detail.find(x => x.qid === q.id);
      const options = q.type === 'judge' && (!q.options || !q.options.length) ? ['对', '错'] : (q.options || []);
      return Object.assign({}, q, {
        options,
        userAnswer: a == null ? (q.type === 'multiple' ? [] : '') : a,
        result: !!session,
        isCorrect: d ? d.correct : null,
        gotScore: d ? d.score : null,
        correctAnswer: answerText(q)
      });
    });
  },

  startExam() {
    const task = this.data.task;
    if (!task || !this.paper) return;
    examService.start(task.id, this.paper.id, {
      studentId: this.data.studentKey,
      studentName: this.data.studentName
    }).then(session => {
      this.setData({ session });
      this.resume(session);
    });
  },

  resume(session) {
    this.setData({
      session,
      status: 'doing',
      questions: this.decorate(this.paper, session.answers || {}, null)
    }, () => this.startTimer(session));
  },

  startTimer(session) {
    if (this.timer) clearInterval(this.timer);
    const duration = (this.paper.duration || 20) * 60 * 1000;
    const end = (session.startedAt || Date.now()) + duration;
    const tick = () => {
      const left = Math.max(0, end - Date.now());
      const m = Math.floor(left / 60000);
      const s = Math.floor((left % 60000) / 1000);
      this.setData({ remainingText: (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' + s : s) });
      if (left <= 0) {
        clearInterval(this.timer);
        this.timer = null;
        this.doSubmit(true);
      }
    };
    tick();
    this.timer = setInterval(tick, 1000);
  },

  save(qid, value) {
    if (!this.data.session) return;
    examService.saveAnswer(this.data.session.id, qid, value).catch(() => {});
    this.setData({ ['questions[' + this.data.questions.findIndex(q => q.id === qid) + '].userAnswer']: value });
  },

  pick(e) {
    const qid = e.currentTarget.dataset.qid;
    const value = e.currentTarget.dataset.value;
    const q = this.data.questions.find(x => x.id === qid);
    if (!q) return;
    if (q.type === 'multiple') {
      const list = (q.userAnswer || []).slice();
      const i = list.indexOf(value);
      if (i > -1) list.splice(i, 1); else list.push(value);
      this.save(qid, list);
    } else {
      this.save(qid, value);
    }
  },

  input(e) {
    this.save(e.currentTarget.dataset.qid, e.detail.value);
  },

  submit() {
    this.doSubmit(false);
  },

  doSubmit(auto) {
    if (!this.data.session || this.data.submitting || this.data.status !== 'doing') return;
    const go = () => {
      this.setData({ submitting: true });
      examService.submit(this.data.session.id).then(session => {
        if (this.timer) { clearInterval(this.timer); this.timer = null; }
        this.setData({ submitting: false });
        this.showResult(session);
        wx.showToast({ title: auto ? '时间到，已自动交卷' : '交卷成功', icon: 'success' });
      }).catch(err => {
        this.setData({ submitting: false });
        wx.showToast({ title: (err && err.message) || '交卷失败', icon: 'none' });
      });
    };
    if (auto) return go();
    wx.showModal({
      title: '确认交卷',
      content: '交卷后不能修改答案，确定提交吗？',
      success: res => { if (res.confirm) go(); }
    });
  },

  showResult(session) {
    examService.getPaper(session.paperId || (this.paper && this.paper.id)).then(paper => {
      if (paper) this.paper = paper;
      this.setData({
        session,
        status: 'result',
        paper: this.paper,
        questions: this.decorate(this.paper, session.answers || {}, session),
        remainingText: ''
      });
    });
  },

  openStats() {
    wx.navigateTo({ url: '/pages/exam-stats/exam-stats?taskId=' + this.taskId });
  },

  openBank() {
    wx.navigateTo({ url: '/pages/exam-bank/exam-bank' });
  }
});
