const { getNav } = require('../../utils/nav');
const classService = require('../../utils/services/class');
const taskService = require('../../utils/services/task');
const { label } = require('../../utils/identity-label');
const fmt = require('../../utils/format');
const { tasks: DEMO_TASKS } = require('../../utils/data');

const TOOL_ROUTES = {
  album: '/pages/drive/drive',
  growth: '/pages/growth/growth',
  leave: '/pages/leave/leave',
  stat: '/pages/task/task',
  timetable: '/pages/timetable/timetable',
  duty: '/pages/duty/duty',
  ledger: '/pages/ledger/ledger',
  checkin: '/pages/publish/publish?type=checkin',
  contacts: '/pages/class-contacts/class-contacts',
  checkinRegister: '/pages/class-checkin/class-checkin',
  group: '/pages/class-group/class-group',
  signature: '/pages/class-signature/class-signature',
  qr: '/pages/class-qr/class-qr'
};

// 学生/家长看到的班级功能
const TOOLS_STUDENT = [
  { key: 'invite', name: '邀请亲属', icon: '邀' },
  { key: 'album', name: '相册网盘', icon: '相' },
  { key: 'growth', name: '成长记录', icon: '成' },
  { key: 'leave', name: '请假管理', icon: '假' },
  { key: 'timetable', name: '班级课表', icon: '课' },
  { key: 'duty', name: '值日表', icon: '值' },
  { key: 'ledger', name: '记账本', icon: '账' },
  { key: 'contacts', name: '通讯录', icon: '讯' },
  { key: 'signature', name: '家长签', icon: '签' }
];

// 老师/班委看到的班级功能
const TOOLS_MANAGER = [
  { key: 'growth', name: '成长记录', icon: '成' },
  { key: 'album', name: '相册网盘', icon: '相' },
  { key: 'leave', name: '请假管理', icon: '假' },
  { key: 'stat', name: '班级统计', icon: '统' },
  { key: 'timetable', name: '班级课表', icon: '课' },
  { key: 'duty', name: '值日表', icon: '值' },
  { key: 'ledger', name: '记账本', icon: '账' },
  { key: 'manage', name: '管理', icon: '管' },
  { key: 'checkin', name: '发起打卡', icon: '打' },
  { key: 'checkinRegister', name: '快速登记', icon: '登' },
  { key: 'contacts', name: '通讯录', icon: '讯' },
  { key: 'group', name: '小组分组', icon: '组' },
  { key: 'signature', name: '家长签', icon: '签' },
  { key: 'qr', name: '班级二维码', icon: '码' }
];

// 班委/家委：可查看和协助组织，但不能发布作业、编辑班级资料
const TOOLS_COMMITTEE = [
  { key: 'growth', name: '成长记录', icon: '成' },
  { key: 'album', name: '相册网盘', icon: '相' },
  { key: 'leave', name: '请假管理', icon: '假' },
  { key: 'stat', name: '班级统计', icon: '统' },
  { key: 'timetable', name: '班级课表', icon: '课' },
  { key: 'duty', name: '值日表', icon: '值' },
  { key: 'ledger', name: '记账本', icon: '账' },
  { key: 'checkinRegister', name: '快速登记', icon: '登' },
  { key: 'contacts', name: '通讯录', icon: '讯' },
  { key: 'group', name: '小组分组', icon: '组' },
  { key: 'invite', name: '邀请亲属', icon: '邀' }
];

const GRADES = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级', '初一', '初二', '初三', '高一', '高二', '高三'];

function decorateMember(m, canMgr) {
  return Object.assign({}, m, {
    avatarText: (m.studentName || m.name || '?').slice(0, 1),
    phoneText: canMgr ? (m.phone || '未填手机号') : (fmt.maskPhone(m.phone) || '未填手机号'),
    relationText: m.role === 'student' ? '学生' : '家长'
  });
}

function buildGroups(members = [], canMgr = false) {
  const map = {};
  members.filter(m => m.role !== 'teacher').forEach(m => {
    const key = m.studentName || m.name || '未命名学生';
    if (!map[key]) {
      map[key] = {
        key,
        studentName: key,
        studentNo: m.studentNo || '',
        avatarText: key.slice(0, 1),
        members: [],
        expanded: false
      };
    }
    if (m.studentNo && !map[key].studentNo) map[key].studentNo = m.studentNo;
    map[key].members.push(decorateMember(m, canMgr));
  });
  return Object.keys(map).map(k => map[k]).sort((a, b) => {
    const no = (a.studentNo || '').localeCompare(b.studentNo || '');
    return no || a.studentName.localeCompare(b.studentName);
  });
}

function filterGroups(groups = [], keyword = '') {
  const k = String(keyword || '').trim().toLowerCase();
  if (!k) return groups;
  return groups.filter(g =>
    g.studentName.toLowerCase().indexOf(k) > -1 ||
    (g.studentNo || '').indexOf(k) > -1 ||
    g.members.some(m => (m.name || '').toLowerCase().indexOf(k) > -1)
  );
}

function taskRate(done, total) {
  if (!total) return 0;
  return Math.min(100, Math.round((Number(done) || 0) / Number(total) * 100));
}

function demoCards() {
  return DEMO_TASKS.map(t => Object.assign({}, t, {
    isDemo: true,
    typeText: t.type,
    statusText: t.status,
    deadlineText: t.deadline,
    content: t.detail,
    submitted: t.done,
    total: t.total
  }));
}

function buildTaskCards(list, fallbackTotal) {
  return (list || []).map(t => {
    const total = Number(t.total) || Number(fallbackTotal) || 0;
    const done = Number(t.submitted) || 0;
    return Object.assign({}, t, {
      type: t.typeText || t.type || '任务',
      status: t.statusText || t.status || '进行中',
      subject: t.subject || '综合',
      deadline: t.deadlineText || t.deadline || '不限',
      content: t.content || t.detail || '',
      done,
      total,
      rate: taskRate(done, total),
      detail: t.content || t.detail || '',
      progressText: total ? ('完成 ' + done + '/' + total) : ('已提交 ' + done + ' 人')
    });
  });
}

function buildStaticOverview() {
  const checkin = DEMO_TASKS.find(t => t.type === '打卡') || DEMO_TASKS[0];
  return {
    studentCount: 0,
    teacherCount: 0,
    pending: DEMO_TASKS.filter(t => t.status !== '已完成').length,
    checkinRate: checkin ? taskRate(checkin.done, checkin.total) : 0
  };
}

Page({
  data: {
    topHeight: 20,
    capsuleWidth: 0,
    sheet: '',
    sheetTitle: '',
    detailSheet: '',
    detailTitle: '班级详情',
    detail: null,
    teachers: [],
    allGroups: [],
    groups: [],
    keyword: '',
    isOwner: false,
    editingInfo: false,
    infoForm: { name: '', school: '', grade: '', code: '' },
    gradeIndex: 0,
    grades: GRADES,
    joined: null,
    myClasses: [],
    pendingJoin: '',
    collapsed: false,
    overview: buildStaticOverview(),
    taskCards: buildTaskCards(demoCards(), 0),
    tools: TOOLS_STUDENT,
    roleLabel: '老师',
    identityLabel: '老师',
    showCreateCards: true,
    showMgr: false,
    canPublish: false,
    canManageClass: false,
    canViewPhone: false
  },

  onLoad() {
    const { statusBarHeight, capsuleWidth } = getNav();
    this.setData({ topHeight: statusBarHeight, capsuleWidth });
  },

  onShow() {
    const u = getApp().globalData.user || {};
    const role = u.role || '教师';
    const isStudent = role === '家长/学生';
    const isTeacher = role === '教师' || role === '老师' || role === '普通老师' || role === '学校管理员';
    const isCommittee = role === '班委/家委';
    this.setData({
      roleLabel: isTeacher ? '老师' : role,
      identityLabel: label(u) || '老师',
      tools: isStudent ? TOOLS_STUDENT : (isTeacher ? TOOLS_MANAGER : TOOLS_COMMITTEE),
      showCreateCards: isTeacher,
      showMgr: isTeacher || isCommittee,
      canPublish: isTeacher,
      canManageClass: isTeacher,
      canViewPhone: isTeacher
    });
    classService.getMyClasses()
      .then(list => {
        this.setData({ myClasses: list || [] });
        return classService.getJoined();
      })
      .then(joined => {
        this.setData({ joined: joined || null });
        if (joined) return this.loadDetail(joined);
        this.setData({ taskCards: buildTaskCards(demoCards(), 0), pendingJoin: '' });
        return this.checkJoinStatus();
      })
      .catch(() => {});
  },

  // 一人多班级：打开切换面板 / 切换当前班级
  openSwitcher() {
    if (!this.data.myClasses.length) return;
    this.setData({ sheet: 'switch', sheetTitle: '我的班级' });
  },

  async switchClass(e) {
    const { id, name } = e.currentTarget.dataset;
    const cur = this.data.joined || {};
    if (!id) return;
    if (id === cur.id) return this.closeSheet();
    try {
      const cls = await classService.setCurrent(id);
      this.setData({
        sheet: '',
        joined: cls,
        keyword: '',
        allGroups: [],
        groups: [],
        detailSheet: '',
        collapsed: false
      });
      wx.showToast({ title: '已切换到' + (cls.name || name || '该班级'), icon: 'none' });
      classService.getMyClasses().then(list => this.setData({ myClasses: list || [] }));
      return this.loadDetail(cls);
    } catch (err) {
      return wx.showToast({ title: '切换失败', icon: 'none' });
    }
  },

  // 没有班级时：展示入班申请的审核状态，通过后自动加入
  checkJoinStatus() {
    return classService.getJoinStatus().then(st => {
      if (!st) return;
      if (st.status === 'pending') {
        this.setData({ pendingJoin: st.className || '该班级' });
        return;
      }
      if (st.status === 'approved' && st.classId) {
        return classService.join({ id: st.classId, name: st.className, owner: '' }).then(cls => {
          classService.clearJoinStatus();
          this.setData({ pendingJoin: '', joined: cls });
          wx.showToast({ title: '老师已同意，已加入班级', icon: 'none' });
          classService.getMyClasses().then(list => this.setData({ myClasses: list || [] }));
          return this.loadDetail(cls);
        });
      }
      if (st.status === 'rejected') {
        classService.clearJoinStatus();
        this.setData({ pendingJoin: '' });
        wx.showToast({ title: '入班申请未通过', icon: 'none' });
      }
    }).catch(() => {});
  },

  async loadDetail(joined) {
    const cls = joined || this.data.joined;
    if (!cls || !cls.id) return;
    try {
      const [info, members] = await Promise.all([
        classService.getClassInfo(cls.id),
        classService.getMembers(cls.id)
      ]);
      const u = getApp().globalData.user || {};
      const isOwner = info.owner === u.name ||
        info.owner === u.owner ||
        /管理员/.test(u.role || '');
      const expanded = {};
      this.data.allGroups.forEach(g => { if (g.expanded) expanded[g.key] = true; });
      const groups = buildGroups(members, this.data.canViewPhone);
      groups.forEach(g => { if (expanded[g.key]) g.expanded = true; });

      const teachers = members.filter(m => m.role === 'teacher').map(m => decorateMember(m, this.data.canViewPhone));
      this.setData({
        detail: info,
        teachers,
        allGroups: groups,
        groups: filterGroups(groups, this.data.keyword),
        overview: Object.assign({}, this.data.overview, {
          studentCount: groups.length,
          teacherCount: teachers.length
        }),
        isOwner,
        infoForm: {
          name: info.name || '',
          school: info.school || '',
          grade: info.grade || '三年级',
          code: info.code || ''
        },
        gradeIndex: Math.max(0, GRADES.indexOf(info.grade || '三年级'))
      }, () => {
        this.loadTasks(cls);
      });
    } catch (e) {
      console.warn('[class] 加载详情失败', e);
      this.loadTasks(cls);
    }
  },

  async loadTasks(cls) {
    const classId = cls && cls.id;
    const total = this.data.overview.studentCount || 0;
    try {
      const tasks = await taskService.listTasks(classId ? { classId } : {});
      if (!tasks.length) {
        this.setData({
          taskCards: buildTaskCards(demoCards(), total),
          'overview.pending': DEMO_TASKS.filter(t => t.status !== '已完成').length
        });
        return;
      }
      const withStats = await Promise.all(tasks.map(async t => {
        const stats = await taskService.stats(t.id).catch(() => ({ submitted: 0 }));
        return Object.assign({}, t, { submitted: stats.submitted || 0 });
      }));
      const checkin = withStats.find(t => t.type === 'checkin');
      this.setData({
        taskCards: buildTaskCards(withStats, total),
        'overview.pending': withStats.filter(t => t.status !== 'closed').length,
        'overview.checkinRate': checkin ? taskRate(checkin.submitted, total) : this.data.overview.checkinRate
      });
    } catch (e) {
      this.setData({ taskCards: buildTaskCards(demoCards(), total) });
    }
  },

  toggleTools() {
    this.setData({ collapsed: !this.data.collapsed });
  },

  openClass() {
    this.setData({ detailSheet: 'class', detailTitle: '班级详情', editingInfo: false });
    this.loadDetail();
  },

  openClassMgr() {
    if (!this.data.canManageClass) {
      return wx.showToast({ title: '只有老师可以管理班级', icon: 'none' });
    }
    wx.navigateTo({ url: '/pages/class-manage/class-manage' });
  },

  openTool(e) {
    const key = e.currentTarget.dataset.key;
    if (key === 'invite') return this.openClass();
    if (key === 'manage') {
      if (!this.data.canManageClass) {
        return wx.showToast({ title: '只有老师可以管理班级', icon: 'none' });
      }
      return this.openClassMgr();
    }
    if (!this.data.canPublish && key === 'checkin') {
      return wx.showToast({ title: '只有老师可以发起打卡', icon: 'none' });
    }
    const url = TOOL_ROUTES[key];
    if (url) return wx.navigateTo({ url });
    wx.showToast({ title: e.currentTarget.dataset.name + '待接入', icon: 'none' });
  },

  goUrl(e) {
    const url = e.currentTarget.dataset.url || '';
    if (url.indexOf('/pages/publish/publish') > -1 && !this.data.canPublish) {
      return wx.showToast({ title: '只有老师可以发布', icon: 'none' });
    }
    if (url) wx.navigateTo({ url });
  },

  openTask(e) {
    wx.navigateTo({ url: '/pages/detail/detail?id=' + e.currentTarget.dataset.id });
  },

  openProfile() {
    wx.navigateTo({ url: '/pages/personal/personal' });
  },

  openCreateJoin() {
    this.setData({ sheet: 'createJoin', sheetTitle: '添加班级' });
  },

  chooseSchoolRole() {
    wx.navigateTo({ url: '/pages/school-version/school-version' });
  },

  closeSheet() {
    this.setData({ sheet: '' });
  },

  closeDetail() {
    this.setData({ detailSheet: '', editingInfo: false });
  },

  stop() {},

  createClass() {
    this.setData({ sheet: '' });
    wx.navigateTo({ url: '/pages/create-class/create-class' });
  },

  joinClass() {
    this.setData({ sheet: '' });
    wx.navigateTo({ url: '/pages/join-class/join-class' });
  },

  setRole(e) {
    const role = e.currentTarget.dataset.role;
    getApp().globalData.user = { name: role, role, school: '向阳实验小学' };
    const isTeacher = role === '教师' || role === '老师' || role === '普通老师' || role === '学校管理员';
    const isCommittee = role === '班委/家委';
    this.setData({
      sheet: '',
      roleLabel: role,
      identityLabel: label(getApp().globalData.user) || role,
      tools: isTeacher ? TOOLS_MANAGER : (isCommittee ? TOOLS_COMMITTEE : TOOLS_STUDENT),
      showCreateCards: isTeacher,
      showMgr: isTeacher || isCommittee,
      canPublish: isTeacher,
      canManageClass: isTeacher,
      canViewPhone: isTeacher
    });
    wx.showToast({ title: '已选择' + role, icon: 'success' });
    this.loadDetail();
  },

  startEditInfo() {
    if (!this.data.canManageClass) {
      return wx.showToast({ title: '只有老师可以编辑班级', icon: 'none' });
    }
    const d = this.data.detail || {};
    this.setData({
      editingInfo: true,
      infoForm: {
        name: d.name || '',
        school: d.school || '',
        grade: d.grade || '三年级',
        code: d.code || ''
      },
      gradeIndex: Math.max(0, GRADES.indexOf(d.grade || '三年级'))
    });
  },

  cancelEditInfo() {
    this.setData({ editingInfo: false });
  },

  onInfoInput(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ ['infoForm.' + key]: e.detail.value });
  },

  onGrade(e) {
    const index = Number(e.detail.value);
    this.setData({
      gradeIndex: index,
      'infoForm.grade': this.data.grades[index]
    });
  },

  async saveInfo() {
    if (!this.data.canManageClass) {
      return wx.showToast({ title: '没有编辑权限', icon: 'none' });
    }
    const f = this.data.infoForm;
    if (!f.name.trim()) return wx.showToast({ title: '请填写班级名称', icon: 'none' });
    try {
      await classService.updateClass(this.data.joined.id, {
        name: f.name.trim(),
        school: (f.school || '').trim(),
        grade: f.grade
      });
      this.setData({
        editingInfo: false,
        joined: Object.assign({}, this.data.joined, { name: f.name.trim() }),
        detailTitle: f.name.trim() + ' · 班级管理'
      });
      wx.showToast({ title: '已保存' });
      this.loadDetail();
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  async resetCode() {
    if (!this.data.canManageClass) {
      return wx.showToast({ title: '没有管理权限', icon: 'none' });
    }
    if (!this.data.isOwner) {
      return wx.showToast({ title: '只有班主任可以重置口令', icon: 'none' });
    }
    const confirm = await new Promise(resolve => {
      wx.showModal({
        title: '重置班级口令',
        content: '重置后旧口令立即失效，需要重新通知大家。',
        success: res => resolve(res.confirm),
        fail: () => resolve(false)
      });
    });
    if (!confirm) return;
    try {
      await classService.resetCode(this.data.joined.id);
      wx.showToast({ title: '口令已重置' });
      this.loadDetail();
    } catch (e) {
      wx.showToast({ title: '重置失败', icon: 'none' });
    }
  },

  onMemberSearch(e) {
    const keyword = e.detail.value;
    this.setData({ keyword, groups: filterGroups(this.data.allGroups, keyword) });
  },

  clearMemberSearch() {
    this.setData({ keyword: '', groups: this.data.allGroups });
  },

  toggleGroup(e) {
    const key = e.currentTarget.dataset.key;
    const allGroups = this.data.allGroups.map(g =>
      g.key === key ? Object.assign({}, g, { expanded: !g.expanded }) : g
    );
    const byKey = {};
    allGroups.forEach(g => { byKey[g.key] = g; });
    this.setData({
      allGroups,
      groups: this.data.groups.map(g => byKey[g.key] || g)
    });
  },

  async removeMember(e) {
    if (!this.data.canManageClass) {
      return wx.showToast({ title: '没有管理权限', icon: 'none' });
    }
    const { id, name } = e.currentTarget.dataset;
    const confirm = await new Promise(resolve => {
      wx.showModal({
        title: '移除成员',
        content: '确定把「' + name + '」移出班级？',
        success: res => resolve(res.confirm),
        fail: () => resolve(false)
      });
    });
    if (!confirm) return;
    try {
      await classService.removeMember(this.data.joined.id, id);
      wx.showToast({ title: '已移除' });
      this.loadDetail();
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  }
});
