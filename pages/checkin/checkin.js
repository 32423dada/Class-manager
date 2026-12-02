const taskService = require('../../utils/services/task');
const checkinService = require('../../utils/services/checkin');
const studentService = require('../../utils/services/student');
const userService = require('../../utils/services/user');

const WEEK_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

function pad(n) { return n < 10 ? '0' + n : String(n); }
function monthText(month) {
  const p = month.split('-');
  return p[0] + ' 年 ' + Number(p[1]) + ' 月';
}
function shiftMonth(month, n) {
  const p = month.split('-').map(Number);
  const d = new Date(p[0], p[1] - 1 + n, 1);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1);
}
function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
function isTeacherRole(role) {
  return ['教师', '老师', '普通老师', '学校管理员'].indexOf(role) > -1;
}

Page({
  data: {
    loading: true,
    task: null,
    isTeacher: false,
    studentName: '',
    studentKey: '',
    month: '',
    monthText: '',
    weekLabels: WEEK_LABELS,
    cells: [],
    selectedDate: '',
    selectedText: '',
    selectedRecord: null,
    canEdit: false,
    makeup: false,
    content: '',
    images: [],
    videos: [],
    audios: [],
    formData: {},
    tasksDone: [],
    streak: 0,
    doneCount: 0,
    submitting: false
  },

  onLoad(o) {
    this.taskId = (o && o.taskId) || '';
    const d = new Date();
    this.setData({ month: d.getFullYear() + '-' + pad(d.getMonth() + 1) });
  },

  onShow() {
    this.load();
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
      this.setData({
        loading: false,
        task,
        isTeacher: isTeacherRole(role),
        studentName: name,
        studentKey: key,
        monthText: monthText(this.data.month)
      }, () => this.loadMonth());
    }).catch(() => this.setData({ loading: false }));
  },

  loadMonth() {
    const task = this.data.task;
    if (!task) return;
    Promise.all([
      checkinService.calendar(task.id, this.data.studentKey, this.data.month),
      checkinService.list(task.id, this.data.studentKey)
    ]).then(res => {
      const days = res[0] || [];
      const records = res[1] || [];
      const cells = this.buildCells(days);
      const today = todayStr();
      const kept = days.find(d => d.date === this.data.selectedDate && d.required);
      const pick = kept ? kept.date : ((days.find(d => d.date === today && d.required) || days.find(d => d.required) || {}).date || '');
      this.setData({
        cells,
        streak: checkinService.streakOf(records),
        doneCount: records.length,
        monthText: monthText(this.data.month)
      }, () => { if (pick) this.selectDayByDate(pick); });
    });
  },

  buildCells(days) {
    if (!days.length) return [];
    const first = new Date(days[0].date.replace(/-/g, '/')).getDay();
    const cells = [];
    for (let i = 0; i < first; i++) cells.push({ blank: true });
    days.forEach(d => cells.push(d));
    return cells;
  },

  prevMonth() {
    this.setData({ month: shiftMonth(this.data.month, -1), selectedDate: '' }, () => this.loadMonth());
  },

  nextMonth() {
    this.setData({ month: shiftMonth(this.data.month, 1), selectedDate: '' }, () => this.loadMonth());
  },

  selectDay(e) {
    const date = e.currentTarget.dataset.date;
    if (!date) return;
    this.selectDayByDate(date);
  },

  selectDayByDate(date) {
    checkinService.list(this.taskId, this.data.studentKey).then(records => {
      const record = records.find(r => r.date === date) || null;
      const task = this.data.task || {};
      const required = checkinService.isRequired(task, date);
      if (!required) {
        wx.showToast({ title: '该日期不是打卡日', icon: 'none' });
        return;
      }
      if (date > todayStr()) {
        wx.showToast({ title: '还没到这一天', icon: 'none' });
        return;
      }
      const makeup = date < todayStr();
      const canEdit = !record && (!makeup || task.allowMakeup !== false);
      const formData = record ? (record.formData || {}) : {};
      (task.checkinForm || []).forEach(f => {
        if (f.type === 'multi' && !Array.isArray(formData[f.id])) formData[f.id] = [];
      });
      this.setData({
        selectedDate: date,
        selectedText: date + (makeup ? '（补卡）' : ''),
        selectedRecord: record,
        canEdit,
        makeup,
        content: record ? record.content : '',
        images: record ? (record.images || []) : [],
        videos: record ? (record.videos || []) : [],
        audios: record ? (record.audios || []) : [],
        formData: record ? (record.formData || {}) : {},
        tasksDone: record ? (record.tasksDone || []) : []
      });
    });
  },

  updateField(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['formData.' + key]: e.detail.value });
  },

  updateContent(e) {
    this.setData({ content: e.detail.value });
  },

  chooseOption(e) {
    const key = e.currentTarget.dataset.key;
    const value = e.currentTarget.dataset.value;
    this.setData({ ['formData.' + key]: value });
  },

  toggleMulti(e) {
    const key = e.currentTarget.dataset.key;
    const value = e.currentTarget.dataset.value;
    const current = (this.data.formData[key] || []).slice();
    const i = current.indexOf(value);
    if (i > -1) current.splice(i, 1); else current.push(value);
    this.setData({ ['formData.' + key]: current });
  },

  toggleTask(e) {
    const name = e.currentTarget.dataset.name;
    const list = this.data.tasksDone.slice();
    const i = list.indexOf(name);
    if (i > -1) list.splice(i, 1); else list.push(name);
    this.setData({ tasksDone: list });
  },

  chooseMedia(e) {
    const kind = e.currentTarget.dataset.kind;
    if (kind === 'image') {
      wx.chooseImage({ count: 9, success: r => this.setData({ images: this.data.images.concat(r.tempFilePaths || []) }) });
    } else if (kind === 'video') {
      if (!wx.chooseMedia) return wx.showToast({ title: '当前环境不支持视频', icon: 'none' });
      wx.chooseMedia({
        count: 3,
        mediaType: ['video'],
        success: r => this.setData({ videos: this.data.videos.concat((r.tempFiles || []).map(f => f.tempFilePath)) })
      });
    } else {
      wx.chooseMessageFile({
        count: 3,
        type: 'file',
        extension: ['mp3', 'm4a', 'wav'],
        success: r => this.setData({ audios: this.data.audios.concat((r.tempFiles || []).map(f => f.path)) })
      });
    }
  },

  removeMedia(e) {
    const key = e.currentTarget.dataset.kind;
    const index = Number(e.currentTarget.dataset.index);
    const list = this.data[key].slice();
    list.splice(index, 1);
    this.setData({ [key]: list });
  },

  previewImage(e) {
    const urls = e.currentTarget.dataset.urls || [];
    if (urls.length) wx.previewImage({ urls, current: urls[0] });
  },

  submit() {
    if (!this.data.canEdit || this.data.submitting) return;
    const task = this.data.task;
    const content = String(this.data.content || '').trim();
    const hasForm = Object.keys(this.data.formData || {}).some(k => {
      const v = this.data.formData[k];
      return Array.isArray(v) ? v.length : v !== '' && v != null;
    });
    if (!content && !this.data.images.length && !this.data.videos.length && !this.data.audios.length && !hasForm && !this.data.tasksDone.length) {
      return wx.showToast({ title: '请填写打卡内容', icon: 'none' });
    }
    this.setData({ submitting: true });
    checkinService.save(task.id, {
      studentId: this.data.studentKey,
      studentName: this.data.studentName,
      date: this.data.selectedDate,
      content,
      images: this.data.images,
      videos: this.data.videos,
      audios: this.data.audios,
      formData: this.data.formData,
      tasksDone: this.data.tasksDone
    }).then(() => {
      this.setData({ submitting: false });
      wx.showToast({ title: this.data.makeup ? '补卡成功' : '打卡成功', icon: 'success' });
      this.loadMonth();
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '打卡失败', icon: 'none' });
    });
  },

  openStats() {
    wx.navigateTo({ url: '/pages/checkin-stats/checkin-stats?taskId=' + this.taskId });
  }
});
