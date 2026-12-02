// utils/services/school.js —— 学校版：班级授权、全校发布、汇总导出、教职工考勤
const storage = require('./storage');
const classService = require('./class');
const taskService = require('./task');
const messageService = require('./message');
const userService = require('./user');

const KEY_CLASSES = 'schoolClasses';
const KEY_BATCHES = 'schoolPublishBatches';
const KEY_STAFF = 'schoolStaff';
const KEY_ATTENDANCE = 'schoolAttendance';
const KEY_STAFF_LEAVE = 'schoolStaffLeave';

const SEED_CLASSES = [
  { id: 'sc-1', name: '三年级1班', grade: '三年级', teacher: '林老师', studentCount: 42, authorized: true, classId: 'demo-1' },
  { id: 'sc-2', name: '三年级2班', grade: '三年级', teacher: '王老师', studentCount: 40, authorized: true, classId: 'sc-2' },
  { id: 'sc-3', name: '四年级1班', grade: '四年级', teacher: '李老师', studentCount: 38, authorized: false, classId: 'sc-3' },
  { id: 'sc-4', name: '五年级1班', grade: '五年级', teacher: '张老师', studentCount: 45, authorized: false, classId: 'sc-4' }
];

const SEED_STAFF = [
  { id: 'st-1', name: '王建国', role: '校长', phone: '13800001001' },
  { id: 'st-2', name: '李慧', role: '教导主任', phone: '13800001002' },
  { id: 'st-3', name: '张敏', role: '年级主任', phone: '13800001003' },
  { id: 'st-4', name: '陈刚', role: '后勤主任', phone: '13800001004' },
  { id: 'st-5', name: '刘洋', role: '语文教师', phone: '13800001005' }
];

function clone(obj) {
  return Object.assign({}, obj);
}

function readList(key, seed) {
  const current = storage.read(key, null);
  if (Array.isArray(current)) return current;
  const list = (seed || []).map(clone);
  storage.write(key, list);
  return list;
}

function readClasses() {
  return readList(KEY_CLASSES, SEED_CLASSES);
}

function readStaff() {
  return readList(KEY_STAFF, SEED_STAFF);
}

function readBatches() {
  const v = storage.read(KEY_BATCHES, null);
  return Array.isArray(v) ? v : [];
}

function readLeave() {
  const v = storage.read(KEY_STAFF_LEAVE, null);
  return Array.isArray(v) ? v : [];
}

function readAttendance() {
  const v = storage.read(KEY_ATTENDANCE, null);
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}

function pad(n) {
  return n < 10 ? '0' + n : '' + n;
}

function dateKey(ts) {
  const d = ts ? new Date(ts) : new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function timeText(ts) {
  const d = ts ? new Date(ts) : new Date();
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function csvCell(v) {
  const s = String(v == null ? '' : v).replace(/"/g, '""');
  return '"' + s + '"';
}

// 当前校级身份，未登录时回落到演示学校
function getSchoolInfo() {
  return userService.getIdentity().then(identity => ({
    name: (identity && identity.name) || '校管理员',
    school: (identity && identity.school) || '向阳实验小学',
    relation: (identity && identity.relation) || '校级管理员'
  }));
}

function decorateClass(c) {
  return Object.assign({}, c, {
    effectiveId: c.classId || c.id,
    statusText: c.authorized ? '已授权' : '未授权'
  });
}

function listClasses() {
  return Promise.resolve(readClasses().map(decorateClass));
}

// 可授权接入的「我的班级」，排除已挂到学校的
function listAvailableClasses() {
  return classService.getMyClasses().then(list => {
    const used = readClasses().map(c => c.classId).filter(Boolean);
    return list
      .filter(c => used.indexOf(c.id) < 0)
      .map(c => ({ id: c.id, name: c.name, owner: c.owner || '' }));
  });
}

function authorizeClass(id, authorized) {
  if (!id) return Promise.reject(new Error('缺少班级信息'));
  const list = readClasses();
  const item = list.find(c => c.id === id);
  if (!item) return Promise.reject(new Error('学校班级不存在'));
  item.authorized = !!authorized;
  if (!item.classId) item.classId = item.id;
  storage.write(KEY_CLASSES, list);
  return Promise.resolve(decorateClass(item));
}

// 授权已有班级：把「我的班级」挂到学校名下，并带出成员数
function bindClass(classId) {
  if (!classId) return Promise.reject(new Error('请选择班级'));
  return classService.getMyClasses().then(list => {
    const cls = list.find(c => c.id === classId);
    if (!cls) return Promise.reject(new Error('还没有加入该班级'));
    const classes = readClasses();
    const exist = classes.find(c => c.classId === cls.id);
    if (exist) {
      exist.authorized = true;
      storage.write(KEY_CLASSES, classes);
      return decorateClass(exist);
    }
    return classService.getMembers(cls.id).then(members => {
      const item = {
        id: 'sc-' + Date.now(),
        name: cls.name,
        grade: cls.grade || '',
        teacher: cls.owner || '',
        studentCount: (members || []).filter(m => m.role !== 'teacher').length,
        authorized: true,
        classId: cls.id
      };
      classes.push(item);
      storage.write(KEY_CLASSES, classes);
      return decorateClass(item);
    });
  });
}

// 新建班级：同步在班级服务里建班，学校名册里直接授权
function addClass(payload) {
  const p = payload || {};
  const name = String(p.name || '').trim();
  if (!name) return Promise.reject(new Error('请填写班级名称'));
  return classService.createClass({
    name,
    owner: p.teacher || '',
    grade: p.grade || '',
    school: p.school || '',
    count: Number(p.studentCount) || 0
  }).then(cls => {
    const classes = readClasses();
    classes.push({
      id: 'sc-' + Date.now(),
      name: cls.name,
      grade: cls.grade || '',
      teacher: cls.owner || '',
      studentCount: Number(p.studentCount) || 0,
      authorized: true,
      classId: cls.id
    });
    storage.write(KEY_CLASSES, classes);
    return cls;
  });
}

// 全校一键发布：给每个已授权班级各建一条任务，并写入一条站内消息
function publish(payload) {
  const p = payload || {};
  const title = String(p.title || '').trim();
  if (!title) return Promise.reject(new Error('请填写发布标题'));
  const classes = readClasses().filter(c => c.authorized);
  if (!classes.length) return Promise.reject(new Error('请先授权至少一个班级'));
  const type = p.type || 'notice';
  return getSchoolInfo().then(info => {
    return Promise.all(classes.map(c => taskService.create({
      classId: c.classId || c.id,
      type,
      title,
      content: p.content || '',
      deadline: p.deadline || '',
      scope: 'school',
      creatorName: info.name
    }))).then(tasks => {
      const all = readClasses();
      classes.forEach(c => {
        const hit = all.find(x => x.id === c.id);
        if (hit) hit.lastPublishAt = Date.now();
      });
      storage.write(KEY_CLASSES, all);
      const batch = {
        id: 'batch-' + Date.now(),
        title,
        type,
        typeText: taskService.TYPE_TEXT[type] || '任务',
        count: tasks.length,
        classNames: classes.map(c => c.name),
        school: info.school,
        creator: info.name,
        createdAt: Date.now()
      };
      const batches = readBatches();
      batches.unshift(batch);
      storage.write(KEY_BATCHES, batches);
      return messageService.add({
        type: type === 'notice' ? 'notice' : 'task',
        title,
        desc: p.content || '',
        from: info.school + ' · 全校发布'
      }).then(() => Object.assign({}, batch, {
        timeText: batch.createdAt ? dateKey(batch.createdAt) + ' ' + timeText(batch.createdAt) : ''
      }));
    });
  });
}

function listBatches() {
  return Promise.resolve(readBatches().map(b => Object.assign({}, b, {
    timeText: b.createdAt ? dateKey(b.createdAt) + ' ' + timeText(b.createdAt) : ''
  })));
}

/* ===== 全校数据汇总 ===== */
function summary() {
  const authorized = readClasses().filter(c => c.authorized);
  const today = dateKey();
  const attendance = readAttendance()[today] || {};
  const leave = readLeave().filter(l => l.status === 'approved' && l.startDate <= today && l.endDate >= today);
  const staff = readStaff();
  return Promise.all([taskService.listTasks({ all: true }), taskService.listSubmissions()]).then(res => {
    const tasks = res[0].filter(t => !t.deleted);
    const subs = res[1];
    const rows = authorized.map(c => {
      const cid = c.classId || c.id;
      const classTasks = tasks.filter(t => t.classId === cid);
      const ids = classTasks.map(t => t.id);
      const classSubs = subs.filter(s => ids.indexOf(s.taskId) > -1);
      const total = classTasks.length * (Number(c.studentCount) || 0);
      return {
        id: c.id,
        name: c.name,
        teacher: c.teacher || '—',
        students: Number(c.studentCount) || 0,
        taskCount: classTasks.length,
        submitCount: classSubs.length,
        rate: total ? Math.min(100, Math.round(classSubs.length / total * 100)) : 0
      };
    });
    const present = staff.filter(s => attendance[s.id] && attendance[s.id].in).length;
    const onLeave = staff.filter(s => !(attendance[s.id] && attendance[s.id].in) && leave.some(l => l.staffId === s.id)).length;
    return {
      dateText: today,
      classCount: authorized.length,
      studentCount: authorized.reduce((n, c) => n + (Number(c.studentCount) || 0), 0),
      teacherCount: authorized.filter(c => c.teacher).length,
      taskCount: tasks.filter(t => t.scope === 'school').length,
      submitCount: subs.length,
      staffCount: staff.length,
      present,
      onLeave,
      absent: Math.max(0, staff.length - present - onLeave),
      rows
    };
  });
}

function exportSummary() {
  return Promise.all([getSchoolInfo(), summary()]).then(res => {
    const info = res[0];
    const s = res[1];
    const lines = [
      '全校数据汇总',
      ['学校', '统计日期', '授权班级数', '学生数', '任课教师数', '全校发布任务数', '累计提交数'].map(csvCell).join(','),
      [info.school, s.dateText, s.classCount, s.studentCount, s.teacherCount, s.taskCount, s.submitCount].map(csvCell).join(','),
      '',
      ['班级', '班主任', '学生数', '任务数', '提交数', '完成率'].map(csvCell).join(',')
    ];
    s.rows.forEach(r => lines.push([r.name, r.teacher, r.students, r.taskCount, r.submitCount, r.rate + '%'].map(csvCell).join(',')));
    lines.push('');
    lines.push(['姓名', '职务', '状态', '签到时间', '签退时间'].map(csvCell).join(','));
    const today = s.dateText;
    const attendance = readAttendance()[today] || {};
    const leave = readLeave().filter(l => l.status === 'approved' && l.startDate <= today && l.endDate >= today);
    readStaff().forEach(st => {
      const rec = attendance[st.id] || {};
      const onLeave = leave.some(l => l.staffId === st.id);
      const state = onLeave ? '请假' : (rec.in && rec.out ? '已签退' : (rec.in ? '已签到' : '未签到'));
      lines.push([st.name, st.role, state, rec.in || '', rec.out || ''].map(csvCell).join(','));
    });
    return {
      csv: lines.join('\r\n'),
      filename: '全校汇总-' + today + '.csv'
    };
  });
}

/* ===== 教职工请假与考勤 ===== */
function listStaff() {
  const today = dateKey();
  const attendance = readAttendance()[today] || {};
  const leave = readLeave().filter(l => l.status === 'approved' && l.startDate <= today && l.endDate >= today);
  return Promise.resolve(readStaff().map(st => {
    const rec = attendance[st.id] || {};
    const onLeave = leave.some(l => l.staffId === st.id);
    let status = 'none';
    let statusText = '未签到';
    if (onLeave) {
      status = 'leave';
      statusText = '请假';
    } else if (rec.in && rec.out) {
      status = 'out';
      statusText = '已签退';
    } else if (rec.in) {
      status = 'in';
      statusText = '已签到';
    }
    return Object.assign({}, st, {
      inTime: rec.in || '',
      outTime: rec.out || '',
      status,
      statusText,
      onLeave
    });
  }));
}

function addStaff(payload) {
  const p = payload || {};
  const name = String(p.name || '').trim();
  if (!name) return Promise.reject(new Error('请填写教职工姓名'));
  const list = readStaff();
  if (list.some(s => s.name === name)) return Promise.reject(new Error('该教职工已存在'));
  const item = {
    id: 'st-' + Date.now(),
    name,
    role: String(p.role || '').trim() || '教师',
    phone: String(p.phone || '').trim()
  };
  list.push(item);
  storage.write(KEY_STAFF, list);
  return Promise.resolve(item);
}

function punch(staffId, type) {
  if (!staffId) return Promise.reject(new Error('缺少教职工信息'));
  const staff = readStaff().find(s => s.id === staffId);
  if (!staff) return Promise.reject(new Error('教职工不存在'));
  const today = dateKey();
  const map = readAttendance();
  const day = map[today] || {};
  const rec = day[staffId] || {};
  const now = timeText();
  if (type === 'out') {
    if (!rec.in) return Promise.reject(new Error('请先签到'));
    if (rec.out) return Promise.reject(new Error('今天已签退'));
    rec.out = now;
  } else {
    if (rec.in) return Promise.reject(new Error('今天已签到'));
    rec.in = now;
  }
  day[staffId] = rec;
  map[today] = day;
  storage.write(KEY_ATTENDANCE, map);
  return Promise.resolve(Object.assign({ staffId, date: today }, rec));
}

function listStaffLeave() {
  const statusText = { pending: '待审批', approved: '已通过', rejected: '已驳回' };
  return Promise.resolve(readLeave().slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).map(l => Object.assign({}, l, {
    statusText: statusText[l.status] || '待审批',
    rangeText: l.startDate === l.endDate ? l.startDate : l.startDate + ' 至 ' + l.endDate
  })));
}

function applyStaffLeave(payload) {
  const p = payload || {};
  if (!p.staffId) return Promise.reject(new Error('请选择请假教职工'));
  if (!p.startDate || !p.endDate) return Promise.reject(new Error('请选择请假时间'));
  if (p.endDate < p.startDate) return Promise.reject(new Error('结束日期不能早于开始日期'));
  const staff = readStaff().find(s => s.id === p.staffId);
  if (!staff) return Promise.reject(new Error('教职工不存在'));
  const row = {
    id: 'sl-' + Date.now(),
    staffId: staff.id,
    name: staff.name,
    role: staff.role,
    type: p.type || '事假',
    startDate: p.startDate,
    endDate: p.endDate,
    reason: String(p.reason || '').trim(),
    status: 'pending',
    createdAt: Date.now(),
    decidedAt: 0,
    approver: '',
    comment: ''
  };
  const list = readLeave();
  list.unshift(row);
  storage.write(KEY_STAFF_LEAVE, list);
  return Promise.resolve(row);
}

function decideStaffLeave(id, approved) {
  if (!id) return Promise.reject(new Error('缺少请假记录'));
  const list = readLeave();
  const row = list.find(l => l.id === id);
  if (!row) return Promise.reject(new Error('请假记录不存在'));
  if (row.status !== 'pending') return Promise.reject(new Error('该申请已处理'));
  return getSchoolInfo().then(info => {
    row.status = approved ? 'approved' : 'rejected';
    row.decidedAt = Date.now();
    row.approver = info.name;
    row.comment = approved ? '同意请假，请安排好工作交接。' : '暂不批准，请补充说明。';
    storage.write(KEY_STAFF_LEAVE, list);
    return row;
  });
}

module.exports = {
  KEY_CLASSES,
  KEY_BATCHES,
  KEY_STAFF,
  KEY_ATTENDANCE,
  KEY_STAFF_LEAVE,
  getSchoolInfo,
  listClasses,
  listAvailableClasses,
  authorizeClass,
  bindClass,
  addClass,
  publish,
  listBatches,
  summary,
  exportSummary,
  listStaff,
  addStaff,
  punch,
  listStaffLeave,
  applyStaffLeave,
  decideStaffLeave
};
