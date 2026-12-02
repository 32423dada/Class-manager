// utils/services/remote.js —— 把核心 service 的读写切到 PHP 后端。
// 仅在 config.useRemote 且有 token 时生效；否则原样走本地存储。
// 未覆盖的方法（分组、签到、接送、打印等）继续使用本地实现。
const cfg = require('../../config/index');
const request = require('../request');
const storage = require('./storage');

const TYPE_TEXT = { homework: '作业', notice: '通知', checkin: '打卡', survey: '问卷', score: '成绩', exam: '测验' };
const SCOPE_TEXT = { all: '全班', part: '部分学生', multi: '多班级', school: '全校' };
const STATUS_TEXT = { open: '进行中', closed: '已截止', draft: '草稿', scheduled: '定时待发布', withdrawn: '已撤回' };

function enabled() {
  const token = storage.read('token', '');
  // local- 是本机兜底令牌，后端不认，必须直接走本地实现，避免每次调用都 401
  return !!(cfg.useRemote && token && token.indexOf('local-') !== 0);
}

function networkErr(err) {
  return err && err.network;
}

function ts(value) {
  if (!value) return 0;
  const t = new Date(String(value).replace(/-/g, '/')).getTime();
  return isNaN(t) ? 0 : t;
}

function shortDate(value) {
  if (!value) return '';
  return String(value).replace('T', ' ').slice(0, 16);
}

function timeText(value) {
  const t = ts(value);
  if (!t) return '';
  const d = new Date(t);
  const now = new Date();
  const pad = n => (n < 10 ? '0' + n : '' + n);
  if (d.toDateString() === now.toDateString()) return pad(d.getHours()) + ':' + pad(d.getMinutes());
  return (d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

// 包装：开启后端时先确保登录，再走 impl；否则用原实现
function wrap(svc, name, impl) {
  const original = svc[name];
  svc[name] = function () {
    if (!cfg.useRemote) return original.apply(svc, arguments);
    const args = arguments;
    const auth = require('./auth');
    return auth.ensureLogin().then(() => {
      if (!enabled()) return original.apply(svc, args);
      return impl.apply(null, args).catch(err => {
        // 后端不可达时退回本地实现，避免整页报错
        if (err && err.network) return original.apply(svc, args);
        throw err;
      });
    });
  };
}

function rememberClassNames(list) {
  const map = storage.read('classNames', {}) || {};
  (list || []).forEach(c => { if (c && c.id && c.name) map[c.id] = c.name; });
  storage.write('classNames', map);
}

function classNameOf(classId) {
  if (!classId) return '';
  const map = storage.read('classNames', {}) || {};
  return map[classId] || '';
}

/* ---------------- 任务映射 ---------------- */

function mapTask(t) {
  if (!t) return null;
  return {
    id: t.id,
    classId: t.classId,
    type: t.type,
    typeText: TYPE_TEXT[t.type] || '任务',
    title: t.title,
    content: t.content || '',
    contentHtml: '',
    subject: t.subject || '',
    deadline: shortDate(t.deadline),
    deadlineText: shortDate(t.deadline) || '不限截止',
    scheduledAt: shortDate(t.scheduledAt),
    scope: t.scope || 'all',
    scopeText: SCOPE_TEXT[t.scope] || '全班',
    needSubmit: t.needSubmit !== false,
    allowLate: !!t.allowLate,
    allowEdit: !!t.allowEdit,
    fullScore: Number(t.fullScore) || 100,
    answer: t.answer || '',
    template: t.template || '',
    creatorId: t.creatorId,
    creatorName: t.creatorName || '',
    createdAt: ts(t.createdAt),
    status: t.status || 'open',
    statusText: STATUS_TEXT[t.status] || '进行中',
    pinned: !!t.pinned,
    deleted: false,
    submissionCount: t.submissionCount,
    gradedCount: t.gradedCount,
    studentCount: t.studentCount,
    attachments: [],
    targets: [],
    collect: null,
    checkinMode: 'daily',
    checkinForm: [],
    needSubmitText: t.needSubmit === false ? '无需提交' : '需提交'
  };
}

function mapSubmission(s) {
  const media = s.media || [];
  return {
    id: s.id,
    taskId: s.taskId,
    studentId: s.studentId,
    studentName: s.studentName || '',
    content: s.content || '',
    images: media.filter(m => m.kind === 'image').map(m => m.url),
    videos: media.filter(m => m.kind === 'video').map(m => m.url),
    audios: media.filter(m => m.kind === 'audio').map(m => m.url),
    files: media.filter(m => m.kind !== 'image' && m.kind !== 'video' && m.kind !== 'audio').map(m => m.url),
    status: s.status,
    score: s.score === null || s.score === undefined ? null : Number(s.score),
    comment: s.comment || '',
    isExcellent: !!s.isExcellent,
    submittedAt: ts(s.submittedAt),
    gradedAt: ts(s.gradedAt)
  };
}

/* ---------------- 用户 / 身份 ---------------- */

function applyUser(svc) {
  wrap(svc, 'getIdentity', function () {
    return request.post('auth/me', {}).then(res => {
      const list = res.identities || [];
      const cur = list.find(i => i.isCurrent) || list[0];
      if (!cur) return null;
      const identity = {
        name: cur.name,
        role: cur.role,
        className: classNameOf(cur.classId),
        relation: cur.relation || '',
        school: '',
        createTime: ts(cur.createdAt),
        id: cur.id
      };
      storage.write('identity', identity);
      return identity;
    });
  });

  wrap(svc, 'saveIdentity', function (patch) {
    const p = patch || {};
    const body = {
      role: p.role || '家长/学生',
      name: p.name || '',
      relation: p.relation || ''
    };
    return Promise.resolve(resolveClassId(p.className)).then(classId => {
      if (classId) body.classId = classId;
      return request.post('user/saveIdentity', body);
    }).then(cur => {
      const identity = {
        name: cur.name,
        role: cur.role,
        className: classNameOf(cur.classId) || p.className || '',
        relation: cur.relation || '',
        school: '',
        createTime: ts(cur.createdAt),
        id: cur.id
      };
      storage.write('identity', identity);
      return identity;
    });
  });

  wrap(svc, 'clearIdentity', function () {
    storage.remove('identity');
    const auth = require('./auth');
    return auth.logout().then(() => true);
  });
}

function resolveClassId(className) {
  if (!className) return Promise.resolve(null);
  const classService = require('./class');
  return classService.getMyClasses().then(list => {
    const hit = (list || []).find(c => c.name === className);
    return hit ? hit.id : null;
  }).catch(() => null);
}

/* ---------------- 班级 ---------------- */

function mapClass(c) {
  return {
    id: c.id,
    name: c.name,
    stage: c.stage || '',
    grade: c.grade || '',
    subject: c.subject || '',
    code: c.code || '',
    owner: c.ownerName || '',
    ownerName: c.ownerName || '',
    studentCount: c.studentCount || 0,
    needApprove: c.needApprove !== false,
    role: c.role || '',
    isAdmin: !!c.isAdmin,
    joinedAt: c.joinedAt || '',
    createdAt: c.createdAt || '',
    current: false
  };
}

function currentClassId() {
  return storage.read('currentClassId', '');
}

function applyClass(svc) {
  wrap(svc, 'getMyClasses', function () {
    return request.post('class/list', {}).then(list => {
      const mapped = (list || []).map(mapClass);
      rememberClassNames(mapped);
      storage.write('myClasses', mapped);
      const curId = currentClassId();
      return mapped.map(c => Object.assign({}, c, { current: !!curId && c.id === curId }));
    });
  });

  wrap(svc, 'getJoined', function () {
    const classService = require('./class');
    return classService.getMyClasses().then(list => {
      if (!list.length) {
        storage.remove('joinedClass');
        return null;
      }
      const id = currentClassId();
      const cls = list.find(c => c.id === id) || list[0];
      storage.write('currentClassId', cls.id);
      storage.write('joinedClass', cls);
      return cls;
    });
  });

  wrap(svc, 'setCurrent', function (classId) {
    const classService = require('./class');
    return classService.getMyClasses().then(list => {
      const cls = list.find(c => String(c.id) === String(classId));
      if (!cls) throw new Error('还没有加入该班级');
      storage.write('currentClassId', cls.id);
      storage.write('joinedClass', cls);
      return cls;
    });
  });

  wrap(svc, 'search', function (keyword) {
    const code = String(keyword || '').trim();
    return request.post('class/search', { code: code }).then(c => {
      const result = {
        id: c.id,
        name: c.name,
        owner: c.ownerName,
        dateText: '本班已创建',
        code: code,
        needApprove: c.needApprove !== false,
        studentCount: c.studentCount
      };
      // 加入页只带 id/name/owner，口令在这里缓存给 requestJoin 用
      storage.write('lastSearchClass', result);
      return result;
    });
  });

  wrap(svc, 'requestJoin', function (cls, info) {
    const i = info || {};
    const cached = storage.read('lastSearchClass', {}) || {};
    const code = (cls && cls.code) || cached.code || '';
    return request.post('class/join', {
      code: code,
      role: 'parent',
      name: i.name || '',
      relation: i.relation || '',
      studentName: i.student || '',
      studentNo: i.studentNo || '',
      phone: i.phone || ''
    }).then(res => {
      const record = {
        classId: res.classId,
        className: res.className,
        requestId: res.requestId,
        status: res.status,
        at: Date.now()
      };
      storage.write('myJoinRequest:' + (storage.read('uid', '') || 'guest'), record);
      return record;
    });
  });

  // 老师直接入班
  wrap(svc, 'join', function (cls) {
    const cached = storage.read('lastSearchClass', {}) || {};
    return request.post('class/join', {
      code: (cls && cls.code) || cached.code || '',
      role: 'teacher',
      name: (storage.read('identity', {}) || {}).name || '',
      relation: '老师',
      studentName: ''
    }).then(res => {
      if (res.classId) {
        storage.write('currentClassId', res.classId);
      }
      return res;
    });
  });

  wrap(svc, 'getJoinStatus', function () {
    const uid = storage.read('uid', '') || 'guest';
    const local = storage.read('myJoinRequest:' + uid, null);
    if (!local || !local.classId) return Promise.resolve(local);
    return request.post('class/joinStatus', { classId: local.classId }).then(res => {
      if (!res) return local;
      const record = {
        classId: res.classId,
        className: res.className,
        requestId: res.requestId,
        status: res.status,
        at: ts(res.createdAt) || local.at
      };
      storage.write('myJoinRequest:' + uid, record);
      return record;
    }).catch(() => local);
  });

  wrap(svc, 'approveRequest', function (id) {
    return request.post('class/approve', { id: id });
  });

  wrap(svc, 'rejectRequest', function (id) {
    return request.post('class/reject', { id: id });
  });

  wrap(svc, 'createClass', function (payload) {
    const p = payload || {};
    return request.post('class/create', {
      name: p.name,
      stage: p.stage || '',
      grade: p.grade || '',
      subject: p.subject || '',
      studentCount: p.count || p.studentCount || 0,
      needApprove: p.needApprove !== false
    }).then(c => {
      rememberClassNames([c]);
      storage.write('currentClassId', c.id);
      const mapped = mapClass(c);
      storage.write('joinedClass', mapped);
      return mapped;
    });
  });

  wrap(svc, 'updateClass', function (classId, patch) {
    const p = patch || {};
    const body = { id: classId };
    if (p.name !== undefined) body.name = p.name;
    if (p.needApprove !== undefined) body.needApprove = p.needApprove;
    if (p.stage !== undefined) body.stage = p.stage;
    if (p.grade !== undefined) body.grade = p.grade;
    if (p.subject !== undefined) body.subject = p.subject;
    return request.post('class/update', body).then(mapClass);
  });

  wrap(svc, 'getClassInfo', function (classId) {
    const id = classId || currentClassId();
    return request.post('class/detail', { id: id }).then(mapClass);
  });

  wrap(svc, 'getMembers', function (classId) {
    const id = classId || currentClassId();
    return request.post('class/members', { id: id }).then(list => (list || []).map(m => ({
      _id: 'm-' + m.id,
      classId: id,
      openid: String(m.userId),
      name: m.name || '',
      role: m.role || 'parent',
      phone: m.phone || '',
      studentName: m.studentName || '',
      studentNo: ''
    })));
  });

  wrap(svc, 'getManageInfo', function () {
    const id = currentClassId();
    const classService = require('./class');
    return Promise.all([
      classService.getClassInfo(id),
      classService.getMembers(id),
      request.post('class/students', { id: id }).catch(() => []),
      request.post('class/applyList', { id: id }).catch(() => [])
    ]).then(res => {
      const cls = res[0];
      const members = res[1];
      const students = (res[2] || []).map(s => ({
        id: s.id,
        name: s.name,
        studentNo: s.studentNo || '',
        seat: s.seatNo || '',
        parent: s.parentCount ? (s.parentCount + ' 位家长') : '',
        parentBound: !!s.parentCount,
        studentRole: '普通学生',
        groupName: ''
      }));
      const requests = (res[3] || []).map(r => ({
        id: r.id,
        name: r.name,
        relation: r.relation,
        student: r.studentName,
        phone: r.phone,
        role: r.role
      }));
      return {
        cls: cls,
        code: cls.code,
        members: students,
        requests: requests,
        groups: [],
        roleOptions: ['普通学生', '班长', '家委会', '课代表'],
        stats: {
          total: students.length,
          bound: students.filter(s => s.parentBound).length,
          pending: requests.length
        }
      };
    });
  });

  wrap(svc, 'getContacts', function (classId) {
    const classService = require('./class');
    return classService.getMembers(classId).then(members => members.map(m => ({
      id: m._id,
      name: m.name,
      roleText: m.role === 'teacher' ? '老师' : (m.role === 'student' ? '学生' : '家长'),
      studentName: m.studentName || '',
      studentNo: m.studentNo || '',
      phone: m.phone || '',
      phoneText: m.phone || ''
    })));
  });

  wrap(svc, 'renameClass', function (name) {
    const classService = require('./class');
    return classService.updateClass(currentClassId(), { name: name });
  });

  wrap(svc, 'dissolve', function () {
    return request.post('class/remove', { id: currentClassId() }).then(() => {
      storage.remove('currentClassId');
      return true;
    });
  });
}

/* ---------------- 任务 / 提交 ---------------- */

function currentClass() {
  const classService = require('./class');
  return classService.getJoined();
}

function applyTask(svc) {
  wrap(svc, 'listTasks', function (filter) {
    const f = filter || {};
    const run = classId => request.post('task/list', {
      classId: classId,
      type: f.type || '',
      status: f.status || '',
      page: 1,
      pageSize: 100
    });
    return Promise.resolve(f.classId || currentClass().then(c => c && c.id)).then(res => {
      const classId = f.classId || res;
      if (!classId) return [];
      return run(classId);
    }).then(data => {
      if (!data) return [];
      return (data.list || []).map(mapTask);
    });
  });

  wrap(svc, 'create', function (payload) {
    const p = payload || {};
    return Promise.resolve(p.classId || currentClass().then(c => c && c.id)).then(classId => request.post('task/create', {
      classId: classId,
      type: p.type || 'homework',
      title: p.title,
      content: p.content || '',
      subject: p.subject || '',
      deadline: p.deadline || '',
      scope: p.scope || 'all',
      needSubmit: p.needSubmit !== false,
      allowLate: !!p.allowLate,
      allowEdit: !!p.allowEdit,
      fullScore: p.fullScore || 100,
      answer: p.answer || '',
      template: p.template || '',
      studentIds: p.targets || []
    })).then(mapTask);
  });

  wrap(svc, 'getTask', function (id) {
    return request.post('task/detail', { id: id }).then(t => {
      const task = mapTask(t);
      if (task && t.stats) {
        task.stats = t.stats;
        task.totalStudents = t.stats.total;
      }
      return task;
    });
  });

  wrap(svc, 'updateTask', function (id, patch) {
    const p = patch || {};
    const body = { id: id };
    if (p.title !== undefined) body.title = p.title;
    if (p.content !== undefined) body.content = p.content;
    if (p.subject !== undefined) body.subject = p.subject;
    if (p.deadline !== undefined) body.deadline = p.deadline;
    if (p.status !== undefined) body.status = p.status;
    return request.post('task/update', body).then(mapTask);
  });

  wrap(svc, 'removeTask', function (id) {
    return request.post('task/delete', { id: id }).then(() => true);
  });

  wrap(svc, 'listSubmissions', function (taskId) {
    if (!taskId) return Promise.resolve([]);
    return request.post('submission/list', { taskId: taskId }).then(list => (list || []).map(mapSubmission));
  });

  wrap(svc, 'submit', function (taskId, payload) {
    const p = payload || {};
    if (!p.studentId) return Promise.reject(new Error('请先添加学生档案'));
    const media = [].concat(p.images || [], p.videos || [], p.audios || [], p.files || []);
    const uploads = media.map(path => request.upload('file/upload', path, { bizType: 'submission' })
      .then(file => file.id)
      .catch(() => null));
    return Promise.all(uploads).then(ids => {
      const fileIds = ids.filter(Boolean);
      return request.post('submission/submit', {
        taskId: taskId,
        studentId: p.studentId,
        content: p.content || '',
        fileIds: fileIds
      });
    }).then(sub => mapSubmission({
      id: sub.id,
      taskId: sub.taskId,
      studentId: sub.studentId,
      studentName: p.studentName,
      content: p.content,
      status: sub.status,
      submittedAt: sub.submittedAt,
      media: []
    }));
  });

  wrap(svc, 'grade', function (submissionId, patch) {
    const p = patch || {};
    return request.post('submission/grade', {
      id: submissionId,
      score: p.score === '' ? null : p.score,
      comment: p.comment || '',
      isExcellent: !!p.isExcellent
    }).then(mapSubmission);
  });

  wrap(svc, 'stats', function (taskId) {
    return request.post('task/stats', { id: taskId }).then(s => ({
      submitted: s.submitted || 0,
      graded: s.graded || 0,
      excellent: s.excellent || 0,
      returned: 0,
      corrected: 0,
      total: s.total || 0
    }));
  });

  wrap(svc, 'getTemplates', function () {
    return request.post('task/templates', {}).then(list => (list || []).map(t => ({
      id: t.code,
      name: t.name,
      title: t.title,
      content: t.content,
      type: t.type,
      subject: t.subject
    })));
  });
}

/* ---------------- 学生 / 家长绑定 ---------------- */

function mapStudent(s) {
  return {
    id: s.id,
    classId: s.classId,
    name: s.name,
    studentNo: s.studentNo || '',
    seat: s.seatNo || '',
    seatNo: s.seatNo || '',
    avatar: '',
    relation: s.relation || '',
    userId: s.userId,
    parentCount: s.parentCount || 0
  };
}

function applyStudent(svc) {
  wrap(svc, 'listMine', function () {
    return request.post('class/myStudents', {}).then(list => (list || []).map(mapStudent));
  });

  wrap(svc, 'getCurrent', function () {
    const classService = require('./class');
    return classService.getJoined().then(cls => {
      return request.post('class/myStudents', { classId: cls ? cls.id : '' }).then(list => {
        const students = (list || []).map(mapStudent);
        if (!students.length) return null;
        const id = storage.read('currentStudent', '');
        return students.find(s => String(s.id) === String(id)) || students[0];
      });
    });
  });

  wrap(svc, 'setCurrent', function (studentId) {
    storage.write('currentStudent', studentId);
    return Promise.resolve(true);
  });

  wrap(svc, 'listParents', function (studentId) {
    return request.post('class/parents', { studentId: studentId }).then(list => (list || []).map(p => ({
      id: p.id,
      studentId: studentId,
      userId: p.userId,
      relation: p.relation,
      userName: p.name,
      isPrimary: !!p.isPrimary
    })));
  });

  wrap(svc, 'listStudents', function () {
    const classService = require('./class');
    return classService.getJoined().then(cls => request.post('class/students', { id: cls ? cls.id : '' })
      .then(list => (list || []).map(mapStudent)));
  });

  wrap(svc, 'save', function (profile) {
    const p = profile || {};
    if (!p.name) return Promise.reject(new Error('请填写学生姓名'));
    const identity = storage.read('identity', {}) || {};
    const classService = require('./class');

    // 家长新增孩子：走「申请加入同一个班」，由老师审核通过后生成学生档案
    if (!p.id && identity.role === '家长/学生') {
      return classService.getJoined().then(cls => {
        if (!cls || !cls.code) throw new Error('请先在「加入班级」里查找到班级，再添加孩子');
        return request.post('class/join', {
          code: cls.code,
          role: 'parent',
          name: identity.name || '',
          relation: p.relation || '',
          studentName: p.name,
          studentNo: p.studentNo || '',
          phone: storage.read('phone', '')
        });
      }).then(() => {
        const err = new Error('已提交申请，老师同意后即可看到孩子');
        err.pending = true;
        throw err;
      });
    }

    if (p.id) {
      return request.post('class/updateStudent', {
        id: p.id,
        name: p.name,
        studentNo: p.studentNo || '',
        seatNo: p.seat || p.seatNo || ''
      }).then(mapStudent);
    }
    return classService.getJoined().then(cls => request.post('class/addStudent', {
      classId: cls ? cls.id : '',
      name: p.name,
      studentNo: p.studentNo || '',
      seatNo: p.seat || ''
    })).then(mapStudent);
  });

  wrap(svc, 'removeStudent', function (studentId) {
    return request.post('class/removeStudent', { id: studentId }).then(() => true);
  });
}

/* ---------------- 消息 ---------------- */

function applyMessage(svc) {
  wrap(svc, 'list', function () {
    return request.post('message/list', { pageSize: 50 }).then(data => (data.list || []).map(m => ({
      id: m.id,
      type: m.type,
      title: m.title,
      desc: m.description,
      from: m.from,
      time: timeText(m.createdAt),
      createdAt: ts(m.createdAt),
      readAt: m.read ? ts(m.createdAt) : 0,
      read: !!m.read
    })));
  });

  wrap(svc, 'get', function (id) {
    return svc.list().then(list => (list || []).find(m => String(m.id) === String(id)) || null);
  });

  wrap(svc, 'unreadCount', function () {
    return request.post('message/unreadCount', {}).then(res => res.count || 0).catch(() => 0);
  });

  wrap(svc, 'markRead', function (id) {
    return request.post('message/read', { id: id }).then(() => true);
  });

  wrap(svc, 'markAll', function () {
    return request.post('message/readAll', {}).then(() => true);
  });
}

module.exports = {
  enabled,
  applyUser,
  applyClass,
  applyTask,
  applyStudent,
  applyMessage
};
