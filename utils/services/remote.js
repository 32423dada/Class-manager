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
  return !!(cfg.useRemote && token);
}

function networkErr(err) {
  return err && err.network;
}

// 与 class.js 使用同一套「身份作用域」键，避免远程/本地两套缓存分叉
function identityScope() {
  const id = storage.read('identity', null);
  return id && id.role ? ((id.name || '') + '|' + id.role) : 'guest';
}

function scopedKey(key) {
  return key + '@' + identityScope();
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
      if (!enabled()) throw new Error('未连接到服务器，请检查网络后重试');
      return impl.apply(null, args);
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
    collect: t.collect || null,
    checkinMode: (t.checkin && t.checkin.mode) || 'daily',
    checkinWeekdays: (t.checkin && t.checkin.weekdays) || [1, 2, 3, 4, 5],
    checkinDates: (t.checkin && t.checkin.dates) || [],
    checkinStart: (t.checkin && t.checkin.start) || '',
    checkinEnd: (t.checkin && t.checkin.end) || '',
    checkinTheme: (t.checkin && t.checkin.theme) || '',
    checkinTasks: (t.checkin && t.checkin.tasks) || [],
    checkinForm: (t.checkin && t.checkin.form) || [],
    checkinModeText: '',
    allowMakeup: t.checkin ? t.checkin.allowMakeup !== false : true,
    needSubmitText: t.needSubmit === false ? '无需提交' : '需提交'
  };
}

/** 前端打卡配置 → 后端 checkin_config */
function checkinConfigOf(p) {
  return {
    mode: p.checkinMode || 'daily',
    weekdays: p.checkinWeekdays || [1, 2, 3, 4, 5],
    dates: p.checkinDates || [],
    start: p.checkinStart || '',
    end: p.checkinEnd || '',
    theme: p.checkinTheme || '',
    tasks: p.checkinTasks || [],
    form: p.checkinForm || [],
    allowMakeup: p.allowMakeup !== false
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
      const cached = storage.read('identity', {}) || {};
      const identity = {
        name: cur.name,
        role: cur.role,
        subRole: cur.subRole || '',
        className: classNameOf(cur.classId) || cached.className || '',
        relation: cur.relation || '',
        school: cached.school || '',
        createTime: ts(cur.createdAt),
        id: cur.id
      };
      storage.write('identity', identity);
      return identity;
    });
  });

  wrap(svc, 'saveIdentity', function (patch) {
    const p = patch || {};
    const current = storage.read('identity', {}) || {};
    // 只改姓名/学校时不能把角色降级成家长，先沿用当前身份
    const role = p.role || current.role;
    if (!role) return Promise.reject(new Error('请选择身份'));
    const body = {
      role: role,
      // 新建身份不传姓名时交给后端默认（老师/学生/家长），不要沿用当前身份的名字
      name: p.name !== undefined ? p.name : (p.id ? (current.name || '') : ''),
      relation: p.relation !== undefined ? p.relation : (current.relation || '')
    };
    if (p.subRole !== undefined) body.subRole = p.subRole;
    // 带 id 表示修改已有身份，后端按 id 原地更新
    if (p.id) body.id = p.id;
    return Promise.resolve(resolveClassId(p.className)).then(classId => {
      if (classId) body.classId = classId;
      return request.post('user/saveIdentity', body);
    }).then(cur => {
      const identity = {
        name: cur.name,
        role: cur.role,
        subRole: cur.subRole || p.subRole || '',
        className: classNameOf(cur.classId) || p.className || current.className || '',
        relation: cur.relation || '',
        // 学校目前只在本地保存（后端没有 users.school 字段）
        school: p.school !== undefined ? p.school : (current.school || ''),
        createTime: ts(cur.createdAt),
        id: cur.id
      };
      storage.write('identity', identity);
      return identity;
    });
  });

  wrap(svc, 'listIdentities', function () {
    return request.post('user/identities', {}).then(list => (list || []).map(i => ({
      id: i.id,
      name: i.name,
      role: i.role,
      subRole: i.subRole || '',
      className: classNameOf(i.classId) || '',
      relation: i.relation || '',
      isCurrent: !!i.isCurrent
    })));
  });

  wrap(svc, 'setCurrentIdentity', function (id) {
    return request.post('user/setCurrentIdentity', { id: id }).then(cur => {
      const identity = {
        name: cur.name,
        role: cur.role,
        subRole: cur.subRole || '',
        className: classNameOf(cur.classId) || '',
        relation: cur.relation || '',
        school: '',
        createTime: ts(cur.createdAt),
        id: cur.id
      };
      storage.write('identity', identity);
      return identity;
    });
  });

  wrap(svc, 'removeIdentity', function (id, options) {
    const o = options || {};
    const body = { id: id };
    if (o.ownedClassAction) body.ownedClassAction = o.ownedClassAction;
    if (o.transferTo) body.transferTo = o.transferTo;
    // 本地缓存的 id 可能过期，带上姓名+角色让后端兜底匹配
    const cur = storage.read('identity', {}) || {};
    if (cur.name && cur.role) {
      body.name = cur.name;
      body.role = cur.role;
    }
    return request.post('user/removeIdentity', body).then(res => res || true);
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
  return storage.read(scopedKey('currentClassId'), '');
}

function applyClass(svc) {
  wrap(svc, 'getMyClasses', function () {
    return request.post('class/list', {}).then(res => {
      // 兼容后端返回裸数组或 { list: [] } 两种结构
      const list = Array.isArray(res) ? res : ((res && (res.list || res.items || res.rows)) || []);
      const mapped = list.map(mapClass);
      rememberClassNames(mapped);
      storage.write(scopedKey('myClasses'), mapped);
      const curId = currentClassId();
      return mapped.map(c => Object.assign({}, c, { current: !!curId && c.id === curId }));
    });
  });

  wrap(svc, 'getJoined', function () {
    const classService = require('./class');
    return classService.getMyClasses().then(list => {
      if (!list.length) {
        storage.remove(scopedKey('joinedClass'));
        return null;
      }
      const id = currentClassId();
      const cls = list.find(c => c.id === id) || list[0];
      storage.write(scopedKey('currentClassId'), cls.id);
      storage.write(scopedKey('joinedClass'), cls);
      return cls;
    });
  });

  wrap(svc, 'setCurrent', function (classId) {
    const classService = require('./class');
    return classService.getMyClasses().then(list => {
      const cls = list.find(c => String(c.id) === String(classId));
      if (!cls) throw new Error('还没有加入该班级');
      storage.write(scopedKey('currentClassId'), cls.id);
      storage.write(scopedKey('joinedClass'), cls);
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
      role: i.role || 'parent',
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
        storage.write(scopedKey('currentClassId'), res.classId);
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
      storage.write(scopedKey('currentClassId'), c.id);
      const mapped = mapClass(c);
      storage.write(scopedKey('joinedClass'), mapped);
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
      storage.remove(scopedKey('currentClassId'));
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
      // 后端可能直接返回数组，也可能返回 { list, total }，两种都要兼容
      const arr = Array.isArray(data) ? data : (data.list || data.items || data.rows || []);
      return arr.map(mapTask);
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
      checkin: p.type === 'checkin' ? checkinConfigOf(p) : null,
      collect: p.collect || null,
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
    if (p.collect !== undefined) body.collect = p.collect;
    const checkinKeys = ['checkinMode', 'checkinWeekdays', 'checkinDates', 'checkinStart', 'checkinEnd', 'checkinTheme', 'checkinTasks', 'checkinForm', 'allowMakeup'];
    if (checkinKeys.some(k => p[k] !== undefined)) body.checkin = checkinConfigOf(p);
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

// ---------- 成绩 ----------

function classIdOf(classId) {
  if (classId) return Promise.resolve(classId);
  const classService = require('./class');
  return classService.getJoined().then(c => {
    if (!c || !c.id) throw new Error('请先选择班级');
    return c.id;
  });
}

function csvCell(v) {
  return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
}

function applyScore(svc) {
  wrap(svc, 'list', function (taskId) {
    return request.post('score/list', { taskId: taskId }).then(rows => (rows || []).map(r => ({
      id: r.id,
      taskId: taskId,
      studentId: r.studentId,
      studentName: r.studentName,
      score: r.score,
      comment: r.comment,
      updatedAt: ts(r.updatedAt)
    })));
  });

  wrap(svc, 'saveScores', function (taskId, rows) {
    if (!taskId) throw new Error('缺少成绩任务');
    const items = (rows || []).filter(r => r && r.studentId).map(r => ({
      studentId: r.studentId,
      score: r.score === '' || r.score == null ? '' : Number(r.score),
      comment: r.comment || ''
    }));
    if (!items.length) throw new Error('没有可保存的成绩');
    return request.post('score/save', { taskId: taskId, items: items }).then(() => true);
  });

  wrap(svc, 'getMy', function (taskId, studentId, studentName) {
    return svc.list(taskId).then(rows => (rows || []).find(r =>
      (studentId && r.studentId === studentId) || r.studentName === studentName
    ) || null);
  });

  wrap(svc, 'analysis', function (taskId) {
    return request.post('score/analysis', { taskId: taskId }).then(d => ({
      task: d.task,
      fullScore: d.fullScore,
      count: d.count,
      avg: d.avg,
      max: d.max,
      min: d.min,
      excellentRate: d.excellentRate,
      passRate: d.passRate,
      buckets: d.buckets
    }));
  });

  wrap(svc, 'report', function (classId) {
    return classIdOf(classId).then(id => request.post('score/report', { classId: id }));
  });

  wrap(svc, 'trend', function (classId) {
    return classIdOf(classId).then(id => request.post('score/trend', { classId: id }));
  });

  wrap(svc, 'exportTaskCsv', function (taskId) {
    return Promise.all([request.post('task/detail', { id: taskId }), svc.list(taskId)]).then(res => {
      const task = res[0];
      const rows = (res[1] || []).slice().sort((a, b) => (b.score || 0) - (a.score || 0));
      const lines = ['学生姓名,分数,满分,教师评语,更新时间'];
      rows.forEach(r => lines.push([
        csvCell(r.studentName),
        csvCell(r.score == null ? '' : r.score),
        csvCell(task ? (task.fullScore || 100) : 100),
        csvCell(r.comment),
        csvCell(new Date(r.updatedAt).toLocaleString('zh-CN'))
      ].join(',')));
      return { title: (task ? task.title : '成绩') + '-成绩明细', csv: lines.join('\r\n') };
    });
  });

  wrap(svc, 'exportReportCsv', function (classId) {
    return svc.report(classId).then(data => {
      const head = ['学生'].concat((data.subjects || []).map(s => s.subject + '(' + s.fullScore + ')'), ['总分', '排名', '评语']);
      const lines = [head.join(',')];
      (data.rows || []).forEach(r => {
        lines.push([csvCell(r.name)]
          .concat(r.scores.map(s => csvCell(s.score == null ? '' : s.score)), [csvCell(r.total), csvCell(r.rank), csvCell(r.comment)])
          .join(','));
      });
      return { title: '班级成绩单', csv: lines.join('\r\n') };
    });
  });
}

// ---------- 请假 ----------

function leaveRow(r) {
  return {
    id: r.id,
    studentName: r.studentName,
    studentNo: r.studentNo || '',
    type: r.type,
    startDate: r.startDate,
    endDate: r.endDate,
    reason: r.reason,
    status: r.status,
    applicantName: r.applicantName || '',
    approver: r.approverName || '',
    comment: r.comment || '',
    createdAt: ts(r.createdAt),
    decidedAt: ts(r.decidedAt)
  };
}

function applyLeave(svc) {
  function currentClass() {
    const classService = require('./class');
    return classService.getJoined().then(c => {
      if (!c || !c.id) throw new Error('请先选择班级');
      return c;
    });
  }

  function studentIdOf(classId, name) {
    return request.post('class/myStudents', { classId: classId }).then(list => {
      const hit = (list || []).find(s => s.name === name);
      if (hit) return hit.id;
      return request.post('class/students', { id: classId }).then(rows => {
        const stu = (rows || []).find(s => s.name === name);
        if (!stu) throw new Error('班级里没有找到学生：' + name);
        return stu.id;
      });
    });
  }

  wrap(svc, 'list', function () {
    return currentClass()
      .then(c => request.post('leave/list', { classId: c.id }))
      .then(rows => (rows || []).map(leaveRow));
  });

  wrap(svc, 'add', function (payload) {
    const p = payload || {};
    return currentClass().then(c =>
      studentIdOf(c.id, p.studentName).then(studentId =>
        request.post('leave/create', {
          classId: c.id,
          studentId: studentId,
          type: p.type || 'sick',
          startDate: p.startDate,
          endDate: p.endDate,
          reason: p.reason || ''
        })
      )
    ).then(res => ({ id: res.id, status: res.status }));
  });

  wrap(svc, 'update', function (id, patch) {
    const p = patch || {};
    if (!p.status) throw new Error('缺少状态');
    return request.post('leave/approve', {
      id: id,
      status: p.status,
      comment: p.comment || ''
    }).then(() => true);
  });
}

// ---------- 打卡 ----------

function applyCheckin(svc) {
  function p2(n) { return n < 10 ? '0' + n : String(n); }

  function mapRecord(r) {
    return {
      id: r.id,
      taskId: r.taskId,
      studentId: r.studentId,
      studentName: r.studentName,
      date: r.date,
      content: r.content || '',
      images: (r.images || []).map(x => x.url || x),
      videos: [],
      audios: [],
      formData: r.formData || {},
      tasksDone: r.tasksDone || [],
      makeup: !!r.makeup,
      createdAt: ts(r.createdAt)
    };
  }

  wrap(svc, 'list', function (taskId, studentId) {
    return request.post('checkin/list', { taskId: taskId }).then(rows =>
      (rows || []).map(mapRecord).filter(r => !studentId || String(r.studentId) === String(studentId))
    );
  });

  wrap(svc, 'find', function (taskId, studentId, date) {
    return svc.list(taskId, studentId).then(rows => rows.find(r => r.date === date) || null);
  });

  wrap(svc, 'save', function (taskId, payload) {
    const p = payload || {};
    if (!p.studentId) return Promise.reject(new Error('缺少打卡人'));
    const uploads = (p.images || []).map(path => {
      if (String(path).indexOf('http') === 0) return Promise.resolve(null);
      return request.upload('file/upload', path, { bizType: 'checkin' })
        .then(file => file.id)
        .catch(() => null);
    });
    return Promise.all(uploads).then(ids => request.post('checkin/save', {
      taskId: taskId,
      studentId: p.studentId,
      date: p.date || svc.today(),
      content: p.content || '',
      formData: p.formData || null,
      tasksDone: p.tasksDone || null,
      makeup: !!p.makeup,
      imageIds: ids.filter(Boolean)
    })).then(res => mapRecord({
      id: res.id,
      taskId: taskId,
      studentId: p.studentId,
      studentName: p.studentName || '',
      date: res.date,
      content: p.content || '',
      images: res.images || [],
      formData: p.formData || {},
      tasksDone: p.tasksDone || [],
      makeup: !!p.makeup,
      createdAt: new Date().toISOString()
    }));
  });

  wrap(svc, 'calendar', function (taskId, studentId, month) {
    const m = month || svc.today().slice(0, 7);
    const y = Number(m.slice(0, 4));
    const mo = Number(m.slice(5, 7));
    const last = new Date(y, mo, 0).getDate();
    const start = m + '-01';
    const end = m + '-' + p2(last);
    return Promise.all([svc.getTask(taskId), svc.list(taskId, studentId)]).then(res => {
      const task = res[0];
      const records = res[1] || [];
      const now = svc.today();
      const days = [];
      let d = new Date(y, mo - 1, 1);
      while (p2(d.getMonth() + 1) <= p2(mo) && d.getFullYear() === y) {
        const date = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
        if (date > end) break;
        const rec = records.find(r => r.date === date);
        const required = svc.isRequired(task, date);
        let status = 'off';
        if (required) {
          if (rec) status = rec.makeup ? 'makeup' : 'done';
          else if (date > now) status = 'future';
          else if (date === now) status = 'today';
          else status = 'missed';
        }
        days.push({ date: date, day: Number(date.slice(-2)), required: required, done: !!rec, status: status });
        d.setDate(d.getDate() + 1);
      }
      return days;
    });
  });

  wrap(svc, 'streak', function (taskId, studentId) {
    return svc.list(taskId, studentId).then(records => svc.streakOf(records));
  });

  wrap(svc, 'stats', function (taskId, members) {
    return Promise.all([svc.getTask(taskId), svc.list(taskId)]).then(res => {
      const task = res[0];
      if (!task) throw new Error('打卡任务不存在');
      const records = res[1] || [];
      const names = (members || []).map(m => typeof m === 'string' ? m : (m.studentName || m.name)).filter(Boolean);
      const unique = [];
      names.forEach(n => { if (unique.indexOf(n) < 0) unique.push(n); });

      const start = task.checkinStart || svc.today();
      const end = svc.today() < (task.checkinEnd || svc.today()) ? svc.today() : (task.checkinEnd || svc.today());
      const required = svc.requiredDates(task, start, end);

      const rows = unique.map(name => {
        const mine = records.filter(r => r.studentName === name);
        const done = mine.length;
        const rate = required.length ? Math.min(100, Math.round(done / required.length * 100)) : 0;
        const last = mine.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
        return {
          name: name,
          done: done,
          required: required.length,
          rate: rate,
          streak: svc.streakOf(mine),
          lastDate: last ? last.date : '',
          makeup: mine.filter(r => r.makeup).length
        };
      });

      return {
        rows: rows,
        studentCount: rows.length,
        participants: rows.filter(r => r.done > 0).length,
        totalDone: records.length,
        avgRate: rows.length ? Math.round(rows.reduce((s, r) => s + r.rate, 0) / rows.length) : 0,
        requiredCount: required.length,
        start: task.checkinStart || '',
        end: task.checkinEnd || ''
      };
    });
  });

  wrap(svc, 'exportCsv', function (taskId) {
    return Promise.all([svc.getTask(taskId), svc.list(taskId)]).then(res => {
      const task = res[0];
      const records = (res[1] || []).slice().sort((a, b) =>
        String(a.date).localeCompare(String(b.date)) || String(a.studentName).localeCompare(String(b.studentName))
      );
      const lines = ['学生姓名,日期,打卡内容,图片,视频,录音,表单内容,完成小任务,补卡,提交时间'];
      records.forEach(r => lines.push([
        csvCell(r.studentName), csvCell(r.date), csvCell(r.content),
        csvCell((r.images || []).join(' ')), '', '',
        csvCell(JSON.stringify(r.formData || {})), csvCell((r.tasksDone || []).join('/')),
        csvCell(r.makeup ? '是' : '否'),
        csvCell(new Date(r.createdAt).toLocaleString('zh-CN'))
      ].join(',')));
      return { title: task ? task.title + ' 打卡明细' : '打卡明细', csv: lines.join('\r\n') };
    });
  });
}

// ---------- 接龙 / 问卷 / 填表 ----------

function applyCollect(svc) {
  function mapResponse(r) {
    return {
      id: r.id,
      taskId: r.taskId,
      studentId: r.studentId,
      studentName: r.studentName,
      answers: r.answers || {},
      fields: r.fields || {},
      submittedBy: r.submittedBy,
      createdAt: ts(r.createdAt),
      updatedAt: ts(r.updatedAt) || ts(r.createdAt)
    };
  }

  wrap(svc, 'listResponses', function (taskId) {
    return request.post('collect/list', { taskId: taskId }).then(rows => (rows || []).map(mapResponse));
  });

  wrap(svc, 'myResponse', function (taskId, studentId, studentName) {
    return svc.listResponses(taskId).then(list => list.find(r =>
      (studentId && String(r.studentId) === String(studentId)) ||
      (studentName && r.studentName === studentName)
    ) || null);
  });

  wrap(svc, 'submit', function (taskId, payload) {
    const p = payload || {};
    if (!p.studentId) return Promise.reject(new Error('请先选择学生'));
    return request.post('collect/save', {
      taskId: taskId,
      studentId: p.studentId,
      answers: p.answers || {},
      fields: p.fields || {}
    }).then(res => mapResponse({
      id: res.id,
      taskId: taskId,
      studentId: p.studentId,
      studentName: p.studentName,
      answers: res.answers,
      fields: res.fields,
      createdAt: res.updatedAt,
      updatedAt: res.updatedAt
    }));
  });

  wrap(svc, 'stats', function (taskId) {
    return Promise.all([svc.getTask(taskId), svc.listResponses(taskId)]).then(res => {
      const task = res[0];
      const responses = res[1] || [];
      const cfg = svc.normalizeCollect(task) || { kind: 'questionnaire', questions: [], fields: [], limit: 0 };
      const base = {
        kind: cfg.kind,
        kindText: svc.KIND_TEXT[cfg.kind] || '收集',
        total: responses.length,
        limit: cfg.limit,
        responses: responses
      };
      const isEmpty = v => Array.isArray(v) ? v.length === 0 : String(v == null ? '' : v).trim() === '';

      if (cfg.kind === 'questionnaire') {
        base.questions = cfg.questions.map(q => {
          const values = responses.map(r => (r.answers || {})[q.id]).filter(v => !isEmpty(v));
          const item = {
            id: q.id,
            title: q.title,
            type: q.type,
            typeText: svc.QUESTION_TYPES[q.type] || '填空',
            count: values.length
          };
          if (q.type === 'single' || q.type === 'multi') {
            item.options = q.options.map(o => ({
              text: o,
              count: values.filter(v => (Array.isArray(v) ? v.indexOf(o) > -1 : v === o)).length
            })).map(o => Object.assign({}, o, {
              percent: values.length ? Math.round(o.count / values.length * 100) : 0
            }));
          } else if (q.type === 'rating') {
            const nums = values.map(Number).filter(n => !isNaN(n));
            item.average = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : '—';
          } else if (q.type === 'image') {
            item.images = values.reduce((arr, v) => arr.concat(Array.isArray(v) ? v : [v]), []).filter(Boolean);
          } else {
            item.texts = values.map(v => String(v));
          }
          return item;
        });
      } else if (cfg.kind === 'poll') {
        const q = cfg.questions[0] || { id: 'poll', title: '投票', options: [] };
        const values = responses.map(r => (r.answers || {})[q.id]).filter(v => !isEmpty(v));
        base.title = q.title || '投票';
        base.multiple = cfg.multiple;
        base.options = (q.options || []).map(o => ({
          text: o,
          count: values.filter(v => (Array.isArray(v) ? v.indexOf(o) > -1 : v === o)).length
        })).map(o => Object.assign({}, o, {
          percent: values.length ? Math.round(o.count / values.length * 100) : 0
        }));
      } else {
        base.columns = (cfg.fields || []).map(f => ({ id: f.id, name: f.name, type: f.type, typeText: svc.FIELD_TYPES[f.type] || '文本' }));
        base.rows = responses.map(r => ({
          id: r.id,
          studentName: r.studentName,
          timeText: r.updatedAt ? new Date(r.updatedAt).toLocaleString('zh-CN') : '',
          cells: (cfg.fields || []).map(f => {
            const v = (r.fields || {})[f.id];
            return Array.isArray(v) ? v.join('、') : (v == null ? '' : String(v));
          })
        }));
      }
      return base;
    });
  });

  wrap(svc, 'exportCsv', function (taskId) {
    return Promise.all([svc.getTask(taskId), svc.stats(taskId)]).then(res => {
      const task = res[0];
      const s = res[1];
      const lines = [];
      if (s.kind === 'questionnaire') {
        lines.push(['提交人', '提交时间'].concat((s.questions || []).map(q => q.title)).map(csvCell).join(','));
        (s.responses || []).forEach(r => {
          const cells = (s.questions || []).map(q => {
            const v = (r.answers || {})[q.id];
            return Array.isArray(v) ? v.join('、') : (v == null ? '' : v);
          });
          const time = r.updatedAt ? new Date(r.updatedAt).toLocaleString('zh-CN') : '';
          lines.push([r.studentName, time].concat(cells).map(csvCell).join(','));
        });
      } else if (s.kind === 'poll') {
        lines.push(['提交人', '提交时间', s.title || '投票'].map(csvCell).join(','));
        (s.responses || []).forEach(r => {
          const q = ((task && task.collect && task.collect.questions) || [])[0] || {};
          const v = (r.answers || {})[q.id];
          lines.push([r.studentName, r.updatedAt ? new Date(r.updatedAt).toLocaleString('zh-CN') : '', Array.isArray(v) ? v.join('、') : (v || '')].map(csvCell).join(','));
        });
      } else {
        lines.push(['提交人'].concat((s.columns || []).map(c => c.name)).map(csvCell).join(','));
        (s.rows || []).forEach(row => {
          lines.push([row.studentName].concat(row.cells).map(csvCell).join(','));
        });
      }
      const name = (task && task.title) || '收集结果';
      return { title: name, csv: lines.join('\r\n'), filename: name + '-结果.csv' };
    });
  });

  wrap(svc, 'listCollectTasks', function () {
    return request.post('task/list', { type: 'survey', pageSize: 100 }).then(res => {
      const tasks = ((res && res.list) || []).map(mapTask);
      return Promise.all(tasks.map(t => svc.listResponses(t.id)
        .then(rows => Object.assign({}, t, {
          kind: t.collect ? t.collect.kind : '',
          kindText: t.collect ? (svc.KIND_TEXT[t.collect.kind] || '收集') : '未配置',
          responseCount: rows.length
        }))
        .catch(() => Object.assign({}, t, { kind: '', kindText: '未配置', responseCount: 0 }))));
    });
  });
}

module.exports = {
  enabled,
  applyUser,
  applyClass,
  applyTask,
  applyStudent,
  applyMessage,
  applyScore,
  applyLeave,
  applyCheckin,
  applyCollect
};
