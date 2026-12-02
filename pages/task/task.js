const taskService = require('../../utils/services/task');
const checkinService = require('../../utils/services/checkin');
const collectService = require('../../utils/services/collect');
const examService = require('../../utils/services/exam');
const scoreService = require('../../utils/services/score');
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
        return Promise.all(list.map(t => this.decorateTask(t, studentKey, studentName, isTeacher)))
          .then(rows => rows.filter(Boolean));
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

  decorateTask(task, studentKey, studentName, isTeacher) {
    if (!isTeacher && task.scope === 'part' && (task.targets || []).length && (task.targets || []).indexOf(studentName) < 0) {
      return Promise.resolve(null);
    }
    if (task.type === 'checkin') {
      return checkinService.list(task.id, studentKey).then(records => {
        const today = checkinService.today();
        const todayDone = records.some(r => r.date === today);
        return Object.assign({}, task, {
          typeText: task.typeText || '打卡',
          statusText: task.statusText || '进行中',
          subject: task.subject || '综合',
          content: task.content || '',
          deadlineText: task.checkinEnd || '长期',
          submitted: records.length,
          graded: 0,
          doneByMe: todayDone,
          myStatus: todayDone ? '今日已打卡' : '',
          rate: 0,
          progressText: isTeacher ? ('累计打卡 ' + records.length + ' 人次') : (todayDone ? '今日已打卡' : '今日待打卡'),
          isCheckin: true
        });
      });
    }
    if (task.type === 'exam') {
      return examService.getMySession(task.id, studentKey).then(session => {
        const done = !!session && session.status !== 'doing';
        return Object.assign({}, task, {
          typeText: task.typeText || '测验',
          statusText: task.statusText || '进行中',
          subject: task.subject || '综合',
          content: task.content || '',
          deadlineText: task.deadline || '不限',
          submitted: done ? 1 : 0,
          graded: session && session.status === 'graded' ? 1 : 0,
          doneByMe: done,
          myStatus: done ? '已交卷' : '',
          progressText: isTeacher ? '在线测验' : (done ? (session.totalScore == null ? '待批改' : session.totalScore + ' 分') : '待答题'),
          isExam: true
        });
      });
    }
    if (task.type === 'score') {
      return scoreService.getMy(task.id, studentKey, studentName).then(score => {
        return Object.assign({}, task, {
          typeText: task.typeText || '成绩',
          statusText: task.statusText || '进行中',
          subject: task.subject || '综合',
          content: task.content || '',
          deadlineText: task.deadline || '不限',
          submitted: score ? 1 : 0,
          graded: 0,
          doneByMe: !!score,
          myStatus: score ? '成绩已发布' : '',
          progressText: isTeacher ? '成绩任务' : (score && score.score != null ? '我的成绩 ' + score.score + ' 分' : '成绩待录入'),
          isScore: true
        });
      });
    }
    if (task.type === 'survey') {
      const responses = collectService.listResponses(task.id);
      const mine = task.collect ? collectService.myResponse(task.id, studentKey, studentName) : null;
      return Promise.resolve(Object.assign({}, task, {
        typeText: task.typeText || '问卷',
        statusText: task.statusText || '进行中',
        subject: task.subject || '综合',
        content: task.content || '',
        deadlineText: task.deadlineText || task.deadline || '不限',
        submitted: responses.length,
        graded: 0,
        doneByMe: !!mine,
        myStatus: mine ? '已填写' : '',
        progressText: isTeacher ? (responses.length + ' 人已参与') : (mine ? '已填写' : '待填写')
      }));
    }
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

  manage(e) {
    if (!this.data.isTeacher) return;
    const id = e.currentTarget.dataset.id;
    const task = (this.allTasks || []).find(t => t.id === id);
    if (!task) return;
    const items = [
      task.pinned ? '取消置顶' : '置顶任务',
      '编辑任务',
      '一键提醒未完成'
    ];
    if (task.type === 'checkin') items.push('打卡统计');
    if (task.type === 'survey') items.push('收集统计');
    if (task.type === 'exam') items.push('测验统计');
    if (task.type === 'score') items.push('录入成绩', '成绩单');
    items.push('导出明细', '撤回任务', '删除任务', '查看周报');
    wx.showActionSheet({
      itemList: items,
      success: res => this.runManage(id, task, items[res.tapIndex])
    });
  },

  runManage(id, task, action) {
    if (action === '置顶任务' || action === '取消置顶') {
      taskService.setPinned(id, action === '置顶任务').then(() => {
        wx.showToast({ title: action + '成功', icon: 'success' });
        this.load();
      });
      return;
    }
    if (action === '编辑任务') {
      wx.navigateTo({ url: '/pages/publish/publish?draft=' + id });
      return;
    }
    if (action === '查看周报') {
      wx.navigateTo({ url: '/pages/task-report/task-report' });
      return;
    }
    if (action === '打卡统计') {
      wx.navigateTo({ url: '/pages/checkin-stats/checkin-stats?taskId=' + id });
      return;
    }
    if (action === '收集统计') {
      wx.navigateTo({ url: '/pages/collect-stats/collect-stats?taskId=' + id });
      return;
    }
    if (action === '测验统计') {
      wx.navigateTo({ url: '/pages/exam-stats/exam-stats?taskId=' + id });
      return;
    }
    if (action === '录入成绩') {
      wx.navigateTo({ url: '/pages/score-entry/score-entry?taskId=' + id });
      return;
    }
    if (action === '成绩单') {
      wx.navigateTo({ url: '/pages/score-report/score-report' });
      return;
    }
    if (action === '一键提醒未完成' && task.type === 'checkin') {
      Promise.all([
        checkinService.list(id),
        classService.getMembers(task.classId || '').catch(() => [])
      ]).then(res => {
        const done = (res[0] || []).map(r => r.studentName);
        const names = {};
        (res[1] || []).forEach(m => {
          if (m.role === 'teacher') return;
          const n = m.studentName || m.name;
          if (n) names[n] = true;
        });
        const missing = Object.keys(names).filter(n => done.indexOf(n) < 0);
        taskService.markReminded(id).catch(() => {});
        wx.showModal({
          title: '提醒未打卡家长',
          content: missing.length ? ('还未参与打卡：' + missing.join('、')) : '全班都已参与打卡',
          showCancel: false
        });
      });
      return;
    }
    if (action === '一键提醒未完成') {
      Promise.all([
        taskService.listSubmissions(id),
        classService.getMembers(task.classId || '').catch(() => [])
      ]).then(res => {
        const names = {};
        (res[1] || []).forEach(m => {
          if (m.role === 'teacher') return;
          const n = m.studentName || m.name;
          if (n) names[n] = true;
        });
        const done = (res[0] || []).map(s => s.studentName);
        const missing = Object.keys(names).filter(n => done.indexOf(n) < 0);
        taskService.markReminded(id).catch(() => {});
        wx.showModal({
          title: '提醒未完成家长',
          content: missing.length ? ('未完成：' + missing.join('、')) : '全班都已提交',
          showCancel: false
        });
      });
      return;
    }
    if (action === '导出明细' && task.type === 'score') {
      scoreService.exportTaskCsv(id).then(res => {
        wx.setClipboardData({
          data: res.csv,
          success: () => wx.showToast({ title: '成绩明细已复制', icon: 'none' })
        });
      });
      return;
    }
    if (action === '导出明细' && task.type === 'exam') {
      wx.navigateTo({ url: '/pages/exam-stats/exam-stats?taskId=' + id });
      return;
    }
    if (action === '导出明细' && task.type === 'survey') {
      collectService.exportCsv(id).then(res => {
        wx.setClipboardData({
          data: res.csv,
          success: () => wx.showToast({ title: '收集结果已复制', icon: 'none' })
        });
      }).catch(err => wx.showToast({ title: (err && err.message) || '导出失败', icon: 'none' }));
      return;
    }
    if (action === '导出明细') {
      taskService.exportSubmissions(id).then(res => {
        wx.setClipboardData({
          data: res.csv,
          success: () => wx.showToast({ title: '明细已复制，可粘贴到 Excel', icon: 'none' })
        });
      });
      return;
    }
    if (action === '撤回任务' || action === '删除任务') {
      wx.showModal({
        title: action,
        content: action === '删除任务' ? '删除后可在回收站恢复，确定继续吗？' : '撤回后家长将看不到该任务，确定继续吗？',
        success: res => {
          if (!res.confirm) return;
          const promise = action === '删除任务' ? taskService.removeTask(id) : taskService.withdrawTask(id);
          promise.then(() => {
            wx.showToast({ title: '已' + (action === '删除任务' ? '移入回收站' : '撤回'), icon: 'success' });
            this.load();
          });
        }
      });
    }
  },

  openDrafts() {
    wx.navigateTo({ url: '/pages/task-drafts/task-drafts' });
  },

  openWeekly() {
    wx.navigateTo({ url: '/pages/task-report/task-report' });
  },

  goPublish() {
    wx.navigateTo({ url: '/pages/publish/publish?type=homework' });
  }
});
