const timetableService = require('../../utils/services/timetable');

const DAYS = timetableService.DAYS;
const PERIODS = timetableService.PERIODS;
const TEACHER_ROLES = ['教师', '老师', '普通老师', '学校管理员'];

function getTodayIndex() {
  const day = new Date().getDay();
  return day >= 1 && day <= 5 ? day - 1 : -1;
}

Page({
  data: {
    roleLabel: '老师',
    canEdit: false,
    days: DAYS,
    periods: PERIODS,
    todayIndex: getTodayIndex(),
    todayText: '',
    courses: [],
    rows: [],
    todayCourses: [],
    dayIndex: 0,
    periodIndex: 0,
    selectedCourseId: '',
    form: { subject: '', teacher: '', room: '' }
  },

  onLoad() {
    this.refreshRole();
    this.load();
  },

  onShow() {
    this.refreshRole();
    this.load();
  },

  refreshRole() {
    const u = getApp().globalData.user || {};
    const role = u.role || '教师';
    const isTeacher = TEACHER_ROLES.indexOf(role) > -1;
    const todayIndex = getTodayIndex();
    this.setData({
      roleLabel: isTeacher ? '老师' : role,
      canEdit: isTeacher,
      todayIndex,
      todayText: todayIndex > -1 ? DAYS[todayIndex] : '周末'
    });
  },

  load() {
    return timetableService.list().then(courses => {
      const rows = PERIODS.map(p => ({
        period: p.no,
        time: p.time,
        cells: DAYS.map((d, i) => {
          const course = courses.find(c => c.day === i + 1 && c.period === p.no);
          return course ? Object.assign({}, course, { empty: false }) : { empty: true };
        })
      }));
      const todayCourses = courses
        .filter(c => c.day === this.data.todayIndex + 1)
        .map(c => Object.assign({}, c, {
          time: (PERIODS[c.period - 1] || {}).time || ''
        }))
        .sort((a, b) => a.period - b.period);
      this.setData({ courses, rows, todayCourses }, () => this.syncForm());
    }).catch(() => {
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },

  syncForm() {
    const day = this.data.dayIndex + 1;
    const period = this.data.periodIndex + 1;
    const found = this.data.courses.find(c => c.day === day && c.period === period);
    this.setData({
      selectedCourseId: found ? found.id : '',
      form: {
        subject: found ? found.subject || '' : '',
        teacher: found ? found.teacher || '' : '',
        room: found ? found.room || '' : ''
      }
    });
  },

  onCellTap(e) {
    const dayIndex = Number(e.currentTarget.dataset.day);
    const periodIndex = Number(e.currentTarget.dataset.period) - 1;
    this.setData({ dayIndex, periodIndex }, () => {
      if (this.data.canEdit) this.syncForm();
    });
  },

  onDay(e) {
    this.setData({ dayIndex: Number(e.detail.value) }, () => this.syncForm());
  },

  onPeriod(e) {
    this.setData({ periodIndex: Number(e.detail.value) }, () => this.syncForm());
  },

  onFormInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['form.' + key]: e.detail.value });
  },

  async saveCourse() {
    if (!this.data.canEdit) {
      return wx.showToast({ title: '只有老师可以编辑课程', icon: 'none' });
    }
    const f = this.data.form;
    if (!f.subject.trim()) return wx.showToast({ title: '请填写课程名称', icon: 'none' });
    try {
      await timetableService.setCourse(this.data.dayIndex + 1, this.data.periodIndex + 1, {
        subject: f.subject.trim(),
        teacher: (f.teacher || '').trim(),
        room: (f.room || '').trim()
      });
      wx.showToast({ title: '课程已保存' });
      this.load();
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  async removeCourse() {
    if (!this.data.canEdit) {
      return wx.showToast({ title: '只有老师可以编辑课程', icon: 'none' });
    }
    if (!this.data.selectedCourseId) {
      return wx.showToast({ title: '该节次没有课程', icon: 'none' });
    }
    try {
      await timetableService.removeCourse(this.data.selectedCourseId);
      wx.showToast({ title: '已清除' });
      this.load();
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});
