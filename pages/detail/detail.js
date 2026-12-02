const taskService = require('../../utils/services/task');
const noticeService = require('../../utils/services/notice');
const checkinService = require('../../utils/services/checkin');
const collectService = require('../../utils/services/collect');
const examService = require('../../utils/services/exam');
const scoreService = require('../../utils/services/score');
const classService = require('../../utils/services/class');
const studentService = require('../../utils/services/student');
const userService = require('../../utils/services/user');
const auth = require('../../utils/services/auth');
const { tasks: DEMO_TASKS } = require('../../utils/data');

function isTeacherRole(role) {
  return ['教师', '老师', '普通老师', '学校管理员'].indexOf(role) > -1;
}

const SUB_STATUS_TEXT = {
  submitted: '待批',
  graded: '已批改',
  returned: '已打回',
  corrected: '已订正'
};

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
    children: [],
    scopeText: '全班',
    attachments: [],
    answer: '',
    needSubmit: true,
    showSign: false,
    submitImages: [],
    submitVideos: [],
    submitAudios: [],
    submitFiles: [],
    submitSignature: '',
    readCount: 0,
    unreadCount: 0,
    unreadNames: [],
    unreadText: '',
    receipts: [],
    comments: [],
    likeCount: 0,
    liked: false,
    commentInput: '',
    myScore: null,
    scoreFull: 100,
    examSession: null,
    isCollect: false,
    collectKindText: '',
    collectTotal: 0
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
          task.classId ? classService.getMembers(task.classId).catch(() => []) : Promise.resolve([]),
          noticeService.get(task.id).catch(() => ({ comments: [], likes: [] })),
          task.type === 'score' ? scoreService.getMy(task.id, studentKey, studentName).catch(() => null) : Promise.resolve(null),
          task.type === 'exam' ? examService.getMySession(task.id, studentKey).catch(() => null) : Promise.resolve(null)
        ]).then(result => {
          const subs = result[0] || [];
          this.members = result[1] || [];
          const totalStudents = countStudents(result[1]);
          const interaction = result[2] || {};
          const unreadNames = [];
          (this.members || []).forEach(m => {
            if (m.role === 'teacher') return;
            const name = m.studentName || m.name;
            if (name && !subs.some(s => s.studentName === name)) unreadNames.push(name);
          });
          const receipts = subs.map(s => Object.assign({}, s, {
            timeText: s.submittedAt ? new Date(s.submittedAt).toLocaleString('zh-CN') : ''
          }));

          const mySubRaw = subs.find(s =>
            (s.studentId && s.studentId === studentKey) || s.studentName === studentName
          ) || null;
          const mySub = mySubRaw ? Object.assign({}, mySubRaw, {
            statusText: SUB_STATUS_TEXT[mySubRaw.status] || '待批',
            scoreText: mySubRaw.score === null || mySubRaw.score === undefined ? '' : mySubRaw.score + ' 分',
            hasScore: mySubRaw.score !== null && mySubRaw.score !== undefined
          }) : null;

          const decoratedSubs = subs.slice()
            .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0))
            .map(s => Object.assign({}, s, {
              statusText: SUB_STATUS_TEXT[s.status] || '待批',
              scoreText: s.score === null || s.score === undefined ? '未打分' : s.score + ' 分'
            }));

          const graded = subs.filter(s => s.status === 'graded').length;
          const excellent = subs.filter(s => s.isExcellent).length;
          const expired = deadlineTime(task.deadline) > 0 && deadlineTime(task.deadline) < Date.now();
          const isNotice = task.type === 'notice';
          const collectMine = task.type === 'survey' && task.collect
            ? !!collectService.myResponse(task.id, studentKey, studentName)
            : false;
          const userKey = auth.getUid() || studentKey;
          const likes = interaction.likes || [];
          const comments = (interaction.comments || []).map(c => Object.assign({}, c, {
            timeText: c.createdAt ? new Date(c.createdAt).toLocaleString('zh-CN') : ''
          }));

          let statusText = isTeacher ? (task.statusText || '进行中') : '待提交';
          if (mySubRaw) statusText = isNotice ? '已确认' : (SUB_STATUS_TEXT[mySubRaw.status] || '待批');
          else if (!isTeacher && expired) statusText = '已截止';
          if (task.type === 'survey') statusText = collectMine ? '已填写' : (isTeacher ? (task.statusText || '进行中') : (expired ? '已截止' : '待填写'));

          this.setData({
            loading: false,
            task,
            isTeacher,
            isStudent,
            canSubmit: isStudent && task.needSubmit !== false && !expired &&
              (!task.targets || !task.targets.length || task.targets.indexOf(studentName) > -1) &&
              (!mySubRaw || mySubRaw.status === 'returned' || (task.allowEdit && mySubRaw.status !== 'graded')) &&
              (task.type !== 'survey' || !collectMine || !!task.allowEdit),
            subs: decoratedSubs,
            mySub,
            stats: { submitted: subs.length, graded, excellent },
            totalStudents,
            submitRate: totalStudents ? Math.min(100, Math.round(subs.length / totalStudents * 100)) : 0,
            statusText,
            statusClass: mySub ? 'done' : (!isTeacher && expired ? 'muted' : ''),
            submitLabel: submitLabel(task.type),
            submitPlaceholder: submitPlaceholder(task.type),
            scopeText: task.scopeText || '全班',
            attachments: task.attachments || [],
            answer: task.answer || '',
            needSubmit: task.needSubmit !== false,
            className: (joined && joined.name) || '',
            studentName,
            studentKey,
            children,
            readCount: subs.length,
            unreadCount: unreadNames.length,
            unreadNames,
            unreadText: unreadNames.join('、'),
            receipts,
            comments,
            likeCount: likes.length,
            liked: likes.indexOf(userKey) > -1,
            myScore: result[3] || null,
            scoreFull: Number(task.fullScore) || 100,
            examSession: result[4] || null,
            isCollect: task.type === 'survey' && !!task.collect,
            collectKindText: task.collect ? (collectService.KIND_TEXT[task.collect.kind] || '收集') : '',
            collectTotal: task.type === 'survey' && task.collect ? collectService.listResponses(task.id).length : 0,
            collectMine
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

  chooseMedia(e) {
    const kind = e.currentTarget.dataset.kind;
    if (kind === 'image') {
      wx.chooseImage({
        count: 9,
        success: r => this.appendMedia('submitImages', r.tempFilePaths || [])
      });
    } else if (kind === 'video') {
      if (!wx.chooseMedia) return wx.showToast({ title: '当前环境不支持选择视频', icon: 'none' });
      wx.chooseMedia({
        count: 9,
        mediaType: ['video'],
        success: r => this.appendMedia('submitVideos', (r.tempFiles || []).map(f => f.tempFilePath))
      });
    } else if (kind === 'audio') {
      wx.chooseMessageFile({
        count: 3,
        type: 'file',
        extension: ['mp3', 'm4a', 'wav'],
        success: r => this.appendMedia('submitAudios', (r.tempFiles || []).map(f => f.path))
      });
    } else {
      wx.chooseMessageFile({
        count: 9,
        type: 'file',
        success: r => this.appendMedia('submitFiles', (r.tempFiles || []).map(f => f.path))
      });
    }
  },

  appendMedia(key, list) {
    const items = this.data[key].concat((list || []).filter(Boolean));
    const patch = {};
    patch[key] = items;
    this.setData(patch);
  },

  removeMedia(e) {
    const key = 'submit' + e.currentTarget.dataset.kind + 's';
    const list = (this.data[key] || []).slice();
    list.splice(Number(e.currentTarget.dataset.index), 1);
    const patch = {};
    patch[key] = list;
    this.setData(patch);
  },

  toggleSign() {
    const next = !this.data.showSign;
    this.setData({ showSign: next }, () => { if (next) setTimeout(() => this.initSign(), 50); });
  },

  initSign() {
    if (!wx.createSelectorQuery) return;
    wx.createSelectorQuery().select('#submitSignCanvas').fields({ node: true, size: true }).exec(res => {
      const item = res && res[0];
      if (!item || !item.node) return;
      const canvas = item.node;
      const ctx = canvas.getContext('2d');
      const dpr = (wx.getSystemInfoSync && wx.getSystemInfoSync().pixelRatio) || 1;
      canvas.width = Math.floor(item.width * dpr);
      canvas.height = Math.floor(item.height * dpr);
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, item.width, item.height);
      ctx.strokeStyle = '#1F2937';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      this.signCanvas = canvas;
      this.signCtx = ctx;
      wx.createSelectorQuery().select('#submitSignCanvas').boundingClientRect(rect => {
        this.signRect = rect;
      }).exec();
    });
  },

  signPoint(e) {
    const touch = (e.touches || [])[0];
    if (!touch) return null;
    if (this.signRect && touch.clientX !== undefined) {
      return { x: touch.clientX - this.signRect.left, y: touch.clientY - this.signRect.top };
    }
    return { x: touch.x, y: touch.y };
  },

  onSignStart(e) {
    if (!this.signCtx) return;
    const p = this.signPoint(e);
    if (!p) return;
    this.lastSignPoint = p;
    this.signCtx.beginPath();
    this.signCtx.moveTo(p.x, p.y);
    this.signCtx.lineTo(p.x + 0.1, p.y + 0.1);
    this.signCtx.stroke();
  },

  onSignMove(e) {
    if (!this.signCtx || !this.lastSignPoint) return;
    const p = this.signPoint(e);
    if (!p) return;
    this.signCtx.beginPath();
    this.signCtx.moveTo(this.lastSignPoint.x, this.lastSignPoint.y);
    this.signCtx.lineTo(p.x, p.y);
    this.signCtx.stroke();
    this.lastSignPoint = p;
  },

  onSignEnd() {
    this.lastSignPoint = null;
  },

  clearSign() {
    if (!this.signCtx || !this.signCanvas) return;
    const w = this.signCanvas.width;
    const h = this.signCanvas.height;
    this.signCtx.save();
    this.signCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.signCtx.fillStyle = '#FFFFFF';
    this.signCtx.fillRect(0, 0, w, h);
    this.signCtx.restore();
  },

  saveSign() {
    if (!this.signCanvas) return wx.showToast({ title: '画布未就绪', icon: 'none' });
    wx.canvasToTempFilePath({
      canvas: this.signCanvas,
      fileType: 'png',
      success: res => this.setData({ submitSignature: res.tempFilePath, showSign: false }),
      fail: () => wx.showToast({ title: '生成签名失败', icon: 'none' })
    });
  },

  openShowcase() {
    wx.navigateTo({ url: '/pages/homework-showcase/homework-showcase' });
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
    if (task.type === 'survey') {
      this.openCollectFill();
      return;
    }

    const content = String(this.data.answer || '').trim();
    if (!content && task.type === 'homework') {
      return wx.showToast({ title: '请填写提交内容', icon: 'none' });
    }

    this.setData({ submitting: true });
    taskService.submit(task.id, {
      studentId: this.data.studentKey,
      studentName: this.data.studentName,
      content,
      images: this.data.submitImages,
      videos: this.data.submitVideos,
      audios: this.data.submitAudios,
      files: this.data.submitFiles,
      signature: this.data.submitSignature
    }).then(() => {
      this.setData({
        submitting: false,
        answer: '',
        submitImages: [],
        submitVideos: [],
        submitAudios: [],
        submitFiles: [],
        submitSignature: ''
      });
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

  openSub(e) {
    const s = this.data.subs.find(x => x.id === e.currentTarget.dataset.id);
    if (!s) return;
    wx.showModal({
      title: s.studentName + ' 的提交',
      content: (s.content || '（无文字内容）') + '\n' + (s.comment ? '\n老师评语：' + s.comment : ''),
      showCancel: false
    });
  },

  openReceipt() {
    if (!this.data.task) return;
    wx.navigateTo({ url: '/pages/notice-receipt/notice-receipt?id=' + this.data.task.id });
  },

  openCheckin() {
    if (!this.data.task) return;
    wx.navigateTo({ url: '/pages/checkin/checkin?taskId=' + this.data.task.id });
  },

  openCollectFill() {
    if (!this.data.task) return;
    wx.navigateTo({ url: '/pages/collect-fill/collect-fill?taskId=' + this.data.task.id });
  },

  openCollectStats() {
    if (!this.data.task) return;
    wx.navigateTo({ url: '/pages/collect-stats/collect-stats?taskId=' + this.data.task.id });
  },

  openCollectEdit() {
    const task = this.data.task;
    if (!task) return;
    const kind = (task.collect && task.collect.kind) || 'questionnaire';
    wx.navigateTo({ url: '/pages/collect-create/collect-create?taskId=' + task.id + '&kind=' + kind });
  },

  openCheckinStats() {
    if (!this.data.task) return;
    wx.navigateTo({ url: '/pages/checkin-stats/checkin-stats?taskId=' + this.data.task.id });
  },

  openExam() {
    if (!this.data.task) return;
    wx.navigateTo({ url: '/pages/exam-take/exam-take?taskId=' + this.data.task.id });
  },

  openExamStats() {
    if (!this.data.task) return;
    wx.navigateTo({ url: '/pages/exam-stats/exam-stats?taskId=' + this.data.task.id });
  },

  openScoreEntry() {
    if (!this.data.task) return;
    wx.navigateTo({ url: '/pages/score-entry/score-entry?taskId=' + this.data.task.id });
  },

  openScoreReport() {
    wx.navigateTo({ url: '/pages/score-report/score-report' });
  },

  previewReceipt(e) {
    const src = e.currentTarget.dataset.src;
    if (src) wx.previewImage({ urls: [src], current: src });
  },

  inputComment(e) {
    this.setData({ commentInput: e.detail.value });
  },

  sendComment() {
    if (!this.data.task) return;
    const content = String(this.data.commentInput || '').trim();
    if (!content) return wx.showToast({ title: '请填写评论', icon: 'none' });
    noticeService.addComment(this.data.task.id, {
      name: this.data.studentName || '家长',
      content
    }).then(() => {
      this.setData({ commentInput: '' });
      wx.showToast({ title: '评论已发送', icon: 'success' });
      this.load();
    }).catch(err => wx.showToast({ title: (err && err.message) || '发送失败', icon: 'none' }));
  },

  toggleLike() {
    if (!this.data.task) return;
    const userKey = auth.getUid() || this.data.studentKey || 'guest';
    noticeService.toggleLike(this.data.task.id, userKey).then(res => {
      this.setData({ liked: res.liked, likeCount: (res.likes || []).length });
    }).catch(() => wx.showToast({ title: '操作失败', icon: 'none' }));
  },

  remind() {
    if (!this.data.task) return;
    if (this.data.task.type === 'survey') {
      const done = collectService.listResponses(this.data.task.id).map(r => r.studentName);
      const names = {};
      (this.members || []).forEach(m => {
        if (m.role === 'teacher') return;
        const name = m.studentName || m.name;
        if (name && done.indexOf(name) < 0) names[name] = true;
      });
      const missing = Object.keys(names);
      taskService.markReminded(this.data.task.id).catch(() => {});
      wx.showModal({
        title: '一键提醒未填写家长',
        content: missing.length ? ('还未填写：' + missing.join('、')) : '全班都已填写',
        showCancel: false
      });
      return;
    }
    if (this.data.task.type === 'checkin') {
      return checkinService.list(this.data.task.id).then(records => {
        const done = records.map(r => r.studentName);
        const names = {};
        (this.members || []).forEach(m => {
          if (m.role === 'teacher') return;
          const name = m.studentName || m.name;
          if (name && done.indexOf(name) < 0) names[name] = true;
        });
        const missing = Object.keys(names);
        taskService.markReminded(this.data.task.id).catch(() => {});
        wx.showModal({
          title: '一键提醒未打卡家长',
          content: missing.length ? ('还未参与打卡：' + missing.join('、')) : '全班都已参与打卡',
          showCancel: false
        });
      });
    }
    const isNotice = this.data.task.type === 'notice';
    const missing = isNotice ? (this.data.unreadNames || []) : (() => {
      const done = (this.data.subs || []).map(s => s.studentName);
      const names = {};
      (this.members || []).forEach(m => {
        if (m.role === 'teacher') return;
        const name = m.studentName || m.name;
        if (name && done.indexOf(name) < 0) names[name] = true;
      });
      return Object.keys(names);
    })();
    if (isNotice) {
      noticeService.markReminded(this.data.task.id, missing).catch(() => {});
    } else {
      taskService.markReminded(this.data.task.id).catch(() => {});
    }
    wx.showModal({
      title: isNotice ? '一键提醒未读家长' : '一键提醒未完成家长',
      content: missing.length ? ('未读 / 未完成：' + missing.join('、')) : (isNotice ? '全部家长已确认' : '全班都已提交'),
      showCancel: false
    });
  },

  onShareAppMessage() {
    const task = this.data.task;
    return {
      title: task ? task.title : '班级任务',
      path: task ? '/pages/detail/detail?id=' + task.id : '/pages/task/task'
    };
  },

  goBack() {
    wx.navigateBack();
  }
});
