// pages/collect-fill/collect-fill.js —— 参与接龙 / 问卷 / 投票 / 报名 / 填表
const collect = require('../../utils/services/collect');
const taskService = require('../../utils/services/task');
const userService = require('../../utils/services/user');
const studentService = require('../../utils/services/student');

function isTeacherRole(role) {
  return ['教师', '老师', '普通老师', '学校管理员'].indexOf(role) > -1;
}

Page({
  data: {
    loading: true,
    task: null,
    cfg: null,
    kind: '',
    kindText: '',
    poll: null,
    entries: [],
    myResponse: null,
    submittedRows: [],
    total: 0,
    remaining: 0,
    canSubmit: false,
    isTeacher: false,
    submitting: false,
    answers: {},
    fields: {},
    checks: {},
    ratings: [1, 2, 3, 4, 5]
  },

  onLoad(o) {
    this.taskId = (o && o.taskId) || '';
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
      taskService.getTask(this.taskId),
      userService.getIdentity().catch(() => null),
      studentService.getCurrent().catch(() => null)
    ]).then(res => {
      const task = res[0];
      if (!task) {
        this.setData({ loading: false, task: null });
        return;
      }
      const identity = res[1] || {};
      const student = res[2] || null;
      const user = getApp().globalData.user || {};
      const role = user.role || identity.role || '教师';
      const isTeacher = isTeacherRole(role);
      const studentName = (student && student.name) || identity.name || user.name || '学生用户';
      const studentKey = (student && student.id) || identity.name || studentName;
      const cfg = collect.normalizeCollect(task) || { kind: 'questionnaire', questions: [], fields: [], limit: 0 };
      const responses = collect.listResponses(task.id);
      const mine = collect.myResponse(task.id, studentKey, studentName);
      const entries = responses.map(r => ({
        id: r.id,
        name: r.studentName,
        timeText: r.createdAt ? new Date(r.createdAt).toLocaleString('zh-CN') : '',
        text: (cfg.fields || []).map(f => {
          const v = (r.fields || {})[f.id];
          return Array.isArray(v) ? v.join('、') : (v == null ? '' : String(v));
        }).filter(Boolean).join(' · ')
      }));
      const remaining = cfg.kind === 'signup' && cfg.limit > 0 ? Math.max(0, cfg.limit - responses.length) : 0;
      const canSubmit = !isTeacher && task.status === 'open' &&
        (!mine || (!!task.allowEdit && mine.studentName === studentName));
      const submittedRows = mine && cfg.kind !== 'questionnaire' && cfg.kind !== 'poll'
        ? (cfg.fields || []).map(f => {
          const v = (mine.fields || {})[f.id];
          return { id: f.id, name: f.name, value: Array.isArray(v) ? v.join('、') : (v == null ? '' : String(v)) };
        })
        : [];
      const checks = {};
      (cfg.questions || []).forEach(q => {
        if (q.type !== 'multi') return;
        const vals = (mine && mine.answers && mine.answers[q.id]) || [];
        (q.options || []).forEach(o => { checks[q.id + '|' + o] = vals.indexOf(o) > -1; });
      });
      (cfg.fields || []).forEach(f => {
        if (f.type !== 'multi') return;
        const vals = (mine && mine.fields && mine.fields[f.id]) || [];
        (f.options || []).forEach(o => { checks[f.id + '|' + o] = vals.indexOf(o) > -1; });
      });

      this.setData({
        loading: false,
        task,
        cfg,
        kind: cfg.kind,
        kindText: collect.KIND_TEXT[cfg.kind] || '收集',
        poll: cfg.kind === 'poll' ? (cfg.questions[0] || null) : null,
        entries,
        myResponse: mine,
        submittedRows,
        total: responses.length,
        remaining,
        canSubmit,
        isTeacher,
        studentName,
        studentKey,
        answers: mine ? Object.assign({}, mine.answers || {}) : {},
        fields: mine ? Object.assign({}, mine.fields || {}) : {},
        checks
      });
    }).catch(() => {
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  onRadio(e) {
    const qid = e.currentTarget.dataset.qid;
    const fid = e.currentTarget.dataset.fid;
    if (fid) this.setData({ ['fields.' + fid]: e.detail.value });
    else this.setData({ ['answers.' + qid]: e.detail.value });
  },

  onCheckbox(e) {
    const qid = e.currentTarget.dataset.qid;
    const fid = e.currentTarget.dataset.fid;
    const key = fid || qid;
    const values = e.detail.value || [];
    const defs = fid ? this.data.cfg.fields : this.data.cfg.questions;
    const def = (defs || []).find(x => x.id === key);
    const checks = Object.assign({}, this.data.checks);
    ((def && def.options) || []).forEach(o => { checks[key + '|' + o] = values.indexOf(o) > -1; });
    const patch = { checks };
    patch[(fid ? 'fields.' : 'answers.') + key] = values;
    this.setData(patch);
  },

  inputAnswer(e) {
    const qid = e.currentTarget.dataset.qid;
    this.setData({ ['answers.' + qid]: e.detail.value });
  },

  inputField(e) {
    const fid = e.currentTarget.dataset.fid;
    this.setData({ ['fields.' + fid]: e.detail.value });
  },

  rate(e) {
    const qid = e.currentTarget.dataset.qid;
    const value = Number(e.currentTarget.dataset.value);
    this.setData({ ['answers.' + qid]: value });
  },

  rateField(e) {
    const fid = e.currentTarget.dataset.fid;
    const value = Number(e.currentTarget.dataset.value);
    this.setData({ ['fields.' + fid]: value });
  },

  chooseImage(e) {
    const qid = e.currentTarget.dataset.qid;
    const fid = e.currentTarget.dataset.fid;
    wx.chooseImage({
      count: 3,
      success: r => {
        const paths = r.tempFilePaths || [];
        if (qid) {
          const list = (this.data.answers[qid] || []).concat(paths);
          this.setData({ ['answers.' + qid]: list });
        } else {
          const list = (this.data.fields[fid] || []).concat(paths);
          this.setData({ ['fields.' + fid]: list });
        }
      }
    });
  },

  removeImage(e) {
    const qid = e.currentTarget.dataset.qid;
    const fid = e.currentTarget.dataset.fid;
    const index = Number(e.currentTarget.dataset.index);
    if (qid) {
      const list = (this.data.answers[qid] || []).slice();
      list.splice(index, 1);
      this.setData({ ['answers.' + qid]: list });
    } else {
      const list = (this.data.fields[fid] || []).slice();
      list.splice(index, 1);
      this.setData({ ['fields.' + fid]: list });
    }
  },

  previewImage(e) {
    const src = e.currentTarget.dataset.src;
    if (src) wx.previewImage({ urls: [src], current: src });
  },

  submit() {
    if (!this.data.canSubmit || this.data.submitting) return;
    this.setData({ submitting: true });
    collect.submit(this.taskId, {
      studentId: this.data.studentKey,
      studentName: this.data.studentName,
      answers: this.data.answers,
      fields: this.data.fields
    }).then(() => {
      this.setData({ submitting: false });
      wx.showToast({ title: '提交成功', icon: 'success' });
      this.load();
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '提交失败', icon: 'none' });
    });
  },

  openStats() {
    wx.navigateTo({ url: '/pages/collect-stats/collect-stats?taskId=' + this.taskId });
  },

  editAgain() {
    this.setData({ canSubmit: true });
  },

  goBack() {
    wx.navigateBack();
  }
});
