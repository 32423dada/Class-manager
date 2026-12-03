// utils/services/class.js —— 班级查找/加入/详情管理：后端为数据源，本地只做缓存与离线降级
const storage = require('./storage');
const auth = require('./auth');
const KEY_JOINED = 'joinedClass';
const KEY_MY_CLASSES = 'myClasses';
const KEY_CURRENT = 'currentClassId';
const KEY_INFO_PREFIX = 'classInfo:';
const KEY_REMOVED_PREFIX = 'removedMembers:';
const KEY_MEMBERS_PREFIX = 'classMembers:';
const KEY_ROLES_PREFIX = 'classRoles:';
const KEY_GROUPS_PREFIX = 'classGroups:';
const KEY_SIGNATURES_PREFIX = 'classSignatures:';
const KEY_CHECKIN_PREFIX = 'classCheckins:';
const STUDENT_ROLES = ['普通学生', '班长', '家委会', '课代表'];

// 一人多身份：同一设备可能有老师、家长等多个身份，
// 「我的班级 / 当前班级 / 我的入班申请」必须按当前身份隔离，否则会互相串数据
function currentIdentity() {
  const id = storage.read('identity', null);
  return id && id.role ? id : null;
}

function identityScope() {
  const id = currentIdentity();
  return id ? ((id.name || '') + '|' + id.role) : 'guest';
}

function scopedKey(key) {
  return key + '@' + identityScope();
}

function dateText(daysAgo) {
  if (daysAgo <= 3) return '最近三天内';
  if (daysAgo <= 30) return daysAgo + '天前';
  return '一个月前';
}

function genCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/* 班级口令登记表：本机创建/加入过的班级都会登记，search 只认这里 */
const KEY_REGISTRY = 'classRegistry';

function readRegistry() {
  const list = storage.read(KEY_REGISTRY, null);
  if (Array.isArray(list)) return list;
  // 没有任何本地登记时返回空表，不再预置演示班级
  storage.write(KEY_REGISTRY, []);
  return [];
}

function registerClass(cls) {
  if (!cls || !cls.id) return;
  const list = readRegistry();
  const rec = {
    id: cls.id,
    name: cls.name || '',
    owner: cls.owner || '',
    code: cls.code || '',
    school: cls.school || '',
    grade: cls.grade || '',
    createdAt: cls.createdAt || Date.now()
  };
  const i = list.findIndex(c => c.id === cls.id);
  if (i > -1) list[i] = Object.assign({}, list[i], rec);
  else list.push(rec);
  storage.write(KEY_REGISTRY, list);
}

function readRecord(key, fallback) {
  const v = storage.read(key, null);
  return v && typeof v === 'object' ? v : fallback;
}

function readList(key) {
  const v = storage.read(key, null);
  return Array.isArray(v) ? v : [];
}

function maskPhone(phone) {
  const p = String(phone || '');
  return p.length === 11 ? p.slice(0, 3) + '****' + p.slice(7) : p;
}

// 按班级口令查找：只认本机登记过的班级，找不到就明确报错（不再返回演示班级）
function search(keyword) {
  const kw = String(keyword || '').trim();
  if (!kw) return Promise.reject(new Error('请输入班级口令'));
  if (!/^\d{6,11}$/.test(kw)) return Promise.reject(new Error('班级口令为 6-11 位数字'));
  const hit = readRegistry().find(c => String(c.code) === kw);
  if (!hit) return Promise.reject(new Error('没有找到这个班级，请确认口令'));
  const daysAgo = Math.max(0, Math.floor((Date.now() - (hit.createdAt || Date.now())) / 86400000));
  return Promise.resolve({
    id: hit.id,
    name: hit.name,
    owner: hit.owner || '老师',
    code: hit.code,
    dateText: dateText(daysAgo)
  });
}

// 我的班级列表：按身份隔离存储；兼容早期只存一个 joinedClass 的缓存
function readMyClasses() {
  const key = scopedKey(KEY_MY_CLASSES);
  const raw = storage.read(key, null);
  let list = Array.isArray(raw) ? raw : [];
  if (raw === null) {
    const legacy = storage.read(KEY_JOINED, null);
    const id = currentIdentity();
    // 旧版本把班级挂在设备上：只有老师/班委身份可继承，家长/学生必须重新申请加入
    if (legacy && legacy.id && id && (id.role === '教师' || id.role === '班委/家委')) {
      list = [Object.assign({}, legacy)];
      storage.write(key, list);
      const curKey = scopedKey(KEY_CURRENT);
      if (!storage.read(curKey, '')) storage.write(curKey, legacy.id);
    }
  }
  return list;
}

function writeMyClasses(list) {
  const list2 = list || [];
  storage.write(scopedKey(KEY_MY_CLASSES), list2);
  // 同步旧的单班级缓存，避免历史读取方拿到过期数据
  const cur = pickCurrent(list2);
  if (cur) storage.write(scopedKey(KEY_JOINED), cur);
  else storage.remove(scopedKey(KEY_JOINED));
}

// 当前班级：没有指定过就回落到列表第一个
function pickCurrent(list) {
  const arr = list || [];
  const curKey = scopedKey(KEY_CURRENT);
  const id = storage.read(curKey, '');
  let cls = arr.find(c => c.id === id);
  if (!cls) cls = arr[0];
  if (cls && cls.id !== id) storage.write(curKey, cls.id);
  return cls || null;
}

// 加入班级：写入我的班级列表并切为当前班级
function join(cls) {
  if (!cls || !cls.id) return Promise.reject(new Error('请先查找班级'));
  registerClass(cls);
  const list = readMyClasses();
  const i = list.findIndex(c => c.id === cls.id);
  const record = i > -1
    ? Object.assign({}, list[i], { name: cls.name || list[i].name, owner: cls.owner || list[i].owner })
    : { id: cls.id, name: cls.name, owner: cls.owner, joinAt: Date.now() };
  if (i > -1) list[i] = record; else list.push(record);
  storage.write(scopedKey(KEY_MY_CLASSES), list);
  storage.write(scopedKey(KEY_CURRENT), record.id);
  storage.write(scopedKey(KEY_JOINED), record);
  return Promise.resolve(record);
}

// 当前正在查看的班级
function getJoined() {
  return Promise.resolve(pickCurrent(readMyClasses()));
}

// 切换当前班级
function setCurrent(classId) {
  const list = readMyClasses();
  const cls = list.find(c => c.id === classId);
  if (!cls) return Promise.reject(new Error('还没有加入该班级'));
  storage.write(scopedKey(KEY_CURRENT), cls.id);
  storage.write(scopedKey(KEY_JOINED), cls);
  return Promise.resolve(cls);
}

// 班级资料：我的班级记录 + 本地编辑覆盖；没有数据就返回 null，不再用演示班级兜底
function getClassInfo(classId) {
  const list = readMyClasses();
  const id = classId || (pickCurrent(list) || {}).id || '';
  if (!id) return Promise.resolve(null);
  const mine = list.find(c => c.id === id);
  const override = storage.read(KEY_INFO_PREFIX + id, null);
  if (!mine && !override) return Promise.resolve(null);
  return Promise.resolve(Object.assign({}, mine || {}, override || {}, { id }));
}

function updateClass(classId, patch) {
  if (!classId) return Promise.reject(new Error('缺少班级信息'));
  const safe = patch || {};
  const current = Object.assign({}, storage.read(KEY_INFO_PREFIX + classId, {}));
  const next = Object.assign(current, safe);
  storage.write(KEY_INFO_PREFIX + classId, next);

  const list = readMyClasses();
  const i = list.findIndex(c => c.id === classId);
  if (i > -1) {
    list[i] = Object.assign({}, list[i], safe);
    writeMyClasses(list);
  }
  return Promise.resolve(next);
}

function resetCode(classId) {
  return updateClass(classId, { code: genCode() });
}

// 成员表：只读真实成员，审批通过的家长会追加进来；不再预置演示名册
function readMembers(classId) {
  const list = storage.read(KEY_MEMBERS_PREFIX + classId, null);
  return Array.isArray(list) ? list : [];
}

function getMembers(classId) {
  const removed = storage.read(KEY_REMOVED_PREFIX + classId, []);
  return Promise.resolve(
    readMembers(classId)
      .filter(m => removed.indexOf(m._id) < 0)
      .map(m => Object.assign({}, m))
  );
}

function removeMember(classId, memberId) {
  if (!memberId) return Promise.reject(new Error('缺少成员信息'));
  const removed = storage.read(KEY_REMOVED_PREFIX + classId, []);
  if (removed.indexOf(memberId) < 0) removed.push(memberId);
  storage.write(KEY_REMOVED_PREFIX + classId, removed);
  return Promise.resolve(true);
}

// 创建班级：写入我的班级列表，并设为当前班级
function createClass(payload) {
  const p = payload || {};
  if (!p.name) return Promise.reject(new Error('请填写班级名称'));
  const cls = {
    id: 'c-' + Date.now(),
    name: p.name,
    owner: p.owner || '',
    school: p.school || '',
    grade: p.grade || '',
    stage: p.stage || '',
    count: Number(p.count) || 0,
    code: genCode(),
    createdAt: Date.now()
  };
  registerClass(cls);
  const list = readMyClasses();
  list.unshift(cls);
  storage.write(scopedKey(KEY_MY_CLASSES), list);
  storage.write(scopedKey(KEY_CURRENT), cls.id);
  storage.write(scopedKey(KEY_JOINED), { id: cls.id, name: cls.name, owner: cls.owner, joinAt: Date.now() });
  return Promise.resolve(cls);
}

// 我的班级列表，带「当前班级」标记，供切换面板使用
function getMyClasses() {
  const list = readMyClasses();
  const cur = pickCurrent(list);
  return Promise.resolve(list.map(c => Object.assign({}, c, { current: !!cur && cur.id === c.id })));
}

// 退出班级（默认退出当前班级），有其它班级时自动切过去
function leave(classId) {
  const list = readMyClasses();
  const cur = pickCurrent(list);
  const id = classId || (cur && cur.id);
  const rest = list.filter(c => c.id !== id);
  storage.write(scopedKey(KEY_MY_CLASSES), rest);
  if (rest.length) {
    storage.write(scopedKey(KEY_CURRENT), rest[0].id);
    storage.write(scopedKey(KEY_JOINED), rest[0]);
  } else {
    storage.remove(scopedKey(KEY_CURRENT));
    storage.remove(scopedKey(KEY_JOINED));
  }
  return Promise.resolve(true);
}

/* ===== 班级管理（班级管理页） ===== */
const KEY_REQUESTS_PREFIX = 'joinRequests:';

// 当前班级：没有加入任何班级时返回 null，不再回落到演示班级
function currentClass() {
  const cur = pickCurrent(readMyClasses());
  return cur && cur.id ? cur : null;
}

function readRequests(classId) {
  const list = storage.read(KEY_REQUESTS_PREFIX + classId, null);
  return Array.isArray(list) ? list : [];
}

/* 本人申请记录：按身份区分，同设备切换身份不会串「待审核 / 已通过」状态 */
const KEY_MY_REQUEST = 'myJoinRequest:';

function myRequestKey(scope) {
  return KEY_MY_REQUEST + (scope || identityScope());
}

function getNameByInfo(info) {
  const student = String((info && info.student) || '').trim();
  const relation = (info && info.relation) || '';
  if (!relation || relation === '学生本人') return student;
  return student + relation;
}

// 家长/学生/老师提交入班申请，等老师审核（老师也不再直接入班）
function requestJoin(cls, info) {
  if (!cls || !cls.id) return Promise.reject(new Error('请先查找班级'));
  const i = info || {};
  const student = String(i.student || '').trim();
  const isTeacher = i.role === 'teacher' || i.role === '教师';
  if (!student && !isTeacher) return Promise.reject(new Error('请填写学生姓名'));
  const uid = auth.getUid();
  const scope = identityScope();
  const list = readRequests(cls.id);
  let item = list.find(r => (r.scope ? r.scope === scope : (!!uid && r.userId === uid)));
  if (!item) {
    item = {
      id: 'r-' + Date.now(),
      classId: cls.id,
      className: cls.name || '',
      userId: uid,
      scope,
      name: getNameByInfo(i),
      relation: i.relation || (isTeacher ? '老师' : ''),
      role: i.role || (isTeacher ? 'teacher' : 'parent'),
      student,
      phone: i.phone || '',
      at: Date.now()
    };
    list.push(item);
    storage.write(KEY_REQUESTS_PREFIX + cls.id, list);
  }
  const role = i.role || (isTeacher ? 'teacher' : 'parent');

  // 所有角色凭口令直接入班，不再进入审核
  join(cls);
  addMemberFromRequest(cls.id, {
    id: item.id,
    userId: uid,
    scope: scope,
    name: item.name,
    relation: item.relation,
    role: role,
    student: item.student,
    phone: item.phone
  });
  storage.write(myRequestKey(scope), {
    classId: cls.id,
    className: cls.name || '',
    requestId: item.id,
    status: 'approved',
    at: item.at
  });
  return Promise.resolve({ status: 'approved', classId: cls.id, className: cls.name });
}

// 查询本人的入班申请状态：null / pending / approved / rejected
function getJoinStatus() {
  const rec = storage.read(myRequestKey(), null);
  return Promise.resolve(rec);
}

function clearJoinStatus() {
  storage.remove(myRequestKey());
  return Promise.resolve(true);
}

// 把通过审核的申请追加为班级成员
function addMemberFromRequest(classId, request) {
  const members = readMembers(classId);
  const _id = 'm-' + request.id;
  if (members.some(m => m._id === _id)) return;
  members.push({
    _id,
    classId,
    openid: request.userId || '',
    userId: request.userId || '',
    scope: request.scope || '',
    name: request.name || '家长',
    role: request.role || 'parent',
    phone: request.phone || '',
    studentName: request.student || '',
    studentNo: request.studentNo || ''
  });
  storage.write(KEY_MEMBERS_PREFIX + classId, members);
}

// 把家长成员按学生聚合，得到管理页所需的名册结构
function buildStudents(members) {
  const map = {};
  const order = [];
  (members || []).forEach(m => {
    if (m.role === 'teacher') return;
    const name = m.studentName || m.name;
    if (!name) return;
    if (!map[name]) {
      map[name] = { id: m._id, name, studentNo: m.studentNo || '', seat: m.seat || '', parents: [] };
      order.push(name);
    }
    const s = map[name];
    if (m.name && m.name !== name && s.parents.indexOf(m.name) < 0) s.parents.push(m.name);
    if (!s.studentNo && m.studentNo) s.studentNo = m.studentNo;
    if (!s.seat && m.seat) s.seat = m.seat;
  });
  return order.map(name => {
    const s = map[name];
    return {
      id: s.id,
      name: s.name,
      studentNo: s.studentNo,
      seat: s.seat,
      parent: s.parents.join('、'),
      parentBound: s.parents.length > 0
    };
  }).sort((a, b) => {
    const no = (a.studentNo || '9999').localeCompare(b.studentNo || '9999');
    return no || a.name.localeCompare(b.name);
  });
}

function getManageInfo() {
  const cls = currentClass();
  if (!cls) return Promise.reject(new Error('还没有加入班级'));
  return getClassInfo(cls.id).then(info => {
    if (!info) throw new Error('班级信息不存在');
    return getMembers(info.id).then(members => {
      const roles = readRecord(KEY_ROLES_PREFIX + info.id, {});
      const groups = readList(KEY_GROUPS_PREFIX + info.id);
      const students = buildStudents(members).map(s => {
        const group = groups.find(g => (g.studentIds || []).indexOf(s.name) > -1);
        return Object.assign({}, s, {
          studentRole: roles[s.name] || STUDENT_ROLES[0],
          groupName: group ? group.name : ''
        });
      });
      const requests = readRequests(info.id);
      return {
        cls: info,
        code: info.code || '',
        members: students,
        requests,
        groups,
        roleOptions: STUDENT_ROLES.slice(),
        stats: {
          total: students.length,
          bound: students.filter(s => s.parentBound).length,
          pending: requests.length
        }
      };
    });
  });
}

function handleRequest(id, approved) {
  if (!id) return Promise.reject(new Error('缺少申请信息'));
  const cls = currentClass();
  if (!cls) return Promise.reject(new Error('还没有加入班级'));
  const list = readRequests(cls.id);
  const item = list.find(r => r.id === id);
  if (!item) return Promise.reject(new Error('该申请已处理'));
  storage.write(KEY_REQUESTS_PREFIX + cls.id, list.filter(r => r.id !== id));
  if (approved) addMemberFromRequest(cls.id, item);
  // 同步申请人（按身份作用域）的本地状态，切回该身份即可看到结果
  if (item.scope || item.userId) {
    storage.write(myRequestKey(item.scope || item.userId), {
      classId: cls.id,
      className: item.className || cls.name || '',
      requestId: id,
      status: approved ? 'approved' : 'rejected',
      at: item.at || Date.now()
    });
  }
  return Promise.resolve({ approved: !!approved, request: item });
}

function approveRequest(id) { return handleRequest(id, true); }
function rejectRequest(id) { return handleRequest(id, false); }

function renameClass(name) {
  const cls = currentClass();
  const n = String(name || '').trim();
  if (!n) return Promise.reject(new Error('班级名称不能为空'));
  if (!cls) return Promise.reject(new Error('还没有加入班级'));
  return updateClass(cls.id, { name: n }).then(() => getClassInfo(cls.id));
}

// 学生干部角色：班长 / 家委会 / 课代表
function setStudentRole(name, role) {
  const student = String(name || '').trim();
  if (!student) return Promise.reject(new Error('请选择学生'));
  if (STUDENT_ROLES.indexOf(role) < 0) return Promise.reject(new Error('不支持的角色'));
  const cls = currentClass();
  if (!cls) return Promise.reject(new Error('还没有加入班级'));
  const id = cls.id;
  const key = KEY_ROLES_PREFIX + id;
  const roles = readRecord(key, {});
  if (role === STUDENT_ROLES[0]) delete roles[student];
  else roles[student] = role;
  storage.write(key, roles);
  return Promise.resolve(role);
}

function getGroups(classId) {
  const id = classId || (currentClass() || {}).id;
  if (!id) return Promise.resolve([]);
  return Promise.resolve(readList(KEY_GROUPS_PREFIX + id).map(g => Object.assign({}, g)));
}

function saveGroups(classId, groups) {
  const id = classId || (currentClass() || {}).id;
  if (!id) return Promise.reject(new Error('还没有加入班级'));
  const list = Array.isArray(groups) ? groups : [];
  storage.write(KEY_GROUPS_PREFIX + id, list);
  return Promise.resolve(list);
}

// 按组统计：组内学生数、已提交任务的学生数与完成率
function getGroupStats(classId) {
  const id = classId || (currentClass() || {}).id;
  if (!id) return Promise.resolve([]);
  const taskService = require('./task');
  return Promise.all([
    getMembers(id),
    taskService.listTasks({ classId: id }),
    taskService.listSubmissions()
  ]).then(res => {
    const students = buildStudents(res[0]).map(s => s.name);
    const taskIds = res[1].map(t => t.id);
    const submitted = {};
    (res[2] || []).forEach(s => {
      if (taskIds.indexOf(s.taskId) > -1 && s.studentName) submitted[s.studentName] = true;
    });
    return readList(KEY_GROUPS_PREFIX + id).map(g => {
      const names = (g.studentIds || []).filter(n => students.indexOf(n) > -1);
      const done = names.filter(n => submitted[n]).length;
      return Object.assign({}, g, {
        studentIds: names,
        count: names.length,
        submitted: done,
        rate: names.length ? Math.round(done / names.length * 100) : 0
      });
    });
  });
}

// 班级通讯录：成员、关系、学号与手机号
function getContacts(classId) {
  const id = classId || (currentClass() || {}).id;
  if (!id) return Promise.resolve([]);
  return getMembers(id).then(members => members.map(m => ({
    id: m._id,
    name: m.name,
    roleText: m.role === 'teacher' ? '老师' : (m.role === 'student' ? '学生' : '家长'),
    studentName: m.studentName || '',
    studentNo: m.studentNo || '',
    phone: m.phone || '',
    phoneText: maskPhone(m.phone)
  })).sort((a, b) => {
    if (a.roleText !== b.roleText) return a.roleText === '老师' ? -1 : 1;
    return (a.studentNo || '9999').localeCompare(b.studentNo || '9999');
  }));
}

// 批量导入：接受 { name, studentNo, phone, seat } 数组，按姓名 + 学号去重
function importStudents(classId, rows) {
  const id = classId || (currentClass() || {}).id;
  if (!id) return Promise.reject(new Error('还没有加入班级'));
  const list = (rows || []).filter(r => r && String(r.name || '').trim());
  if (!list.length) return Promise.reject(new Error('没有可导入的学生'));
  const members = readMembers(id);
  let added = 0;
  let skipped = 0;
  list.forEach((r, i) => {
    const name = String(r.name).trim();
    const no = String(r.studentNo || '').trim();
    const dup = members.some(m => (m.studentName || m.name) === name && (!no || m.studentNo === no));
    if (dup) { skipped++; return; }
    members.push({
      _id: 'm-import-' + Date.now() + '-' + i,
      classId: id,
      openid: '',
      name,
      role: 'student',
      phone: String(r.phone || '').trim(),
      studentName: name,
      studentNo: no,
      seat: String(r.seat || '').trim()
    });
    added++;
  });
  if (added) storage.write(KEY_MEMBERS_PREFIX + id, members);
  return Promise.resolve({ added, skipped });
}

function getSignatures(classId) {
  const id = classId || (currentClass() || {}).id;
  if (!id) return Promise.resolve([]);
  return Promise.resolve(readList(KEY_SIGNATURES_PREFIX + id));
}

function addSignature(classId, record) {
  if (!record || !record.path) return Promise.reject(new Error('请先手写签名'));
  const id = classId || (currentClass() || {}).id;
  if (!id) return Promise.reject(new Error('还没有加入班级'));
  const key = KEY_SIGNATURES_PREFIX + id;
  const list = readList(key);
  const item = Object.assign({}, record, { id: 'sig-' + Date.now(), at: Date.now() });
  list.unshift(item);
  storage.write(key, list);
  return Promise.resolve(item);
}

function removeSignature(classId, id) {
  const cid = classId || (currentClass() || {}).id;
  if (!cid) return Promise.reject(new Error('还没有加入班级'));
  const key = KEY_SIGNATURES_PREFIX + cid;
  storage.write(key, readList(key).filter(s => s.id !== id));
  return Promise.resolve(true);
}

// 快速登记 / 签到：按学生姓名覆盖当天状态
function getCheckins(classId) {
  const id = classId || (currentClass() || {}).id;
  if (!id) return Promise.resolve({});
  return Promise.resolve(readRecord(KEY_CHECKIN_PREFIX + id, {}));
}

function setCheckin(classId, name, status, note) {
  const student = String(name || '').trim();
  if (!student) return Promise.reject(new Error('请选择学生'));
  const id = classId || (currentClass() || {}).id;
  if (!id) return Promise.reject(new Error('还没有加入班级'));
  const key = KEY_CHECKIN_PREFIX + id;
  const map = readRecord(key, {});
  map[student] = { name: student, status: status || 'arrived', note: note || '', at: Date.now() };
  storage.write(key, map);
  return Promise.resolve(map[student]);
}

function getCheckinStats(classId, names) {
  const id = classId || (currentClass() || {}).id;
  const map = id ? readRecord(KEY_CHECKIN_PREFIX + id, {}) : {};
  const rows = (names || []).map(n => map[n] || { name: n, status: 'none', note: '' });
  return Promise.resolve({
    rows,
    arrived: rows.filter(r => r.status === 'arrived').length,
    leave: rows.filter(r => r.status === 'leave').length,
    absent: rows.filter(r => r.status === 'absent').length,
    none: rows.filter(r => r.status === 'none').length,
    total: rows.length
  });
}

// 管理员转让：同步班级资料与我的班级列表
function transferOwner(name) {
  const owner = String(name || '').trim();
  if (!owner) return Promise.reject(new Error('请填写新管理员姓名'));
  const cls = currentClass();
  if (!cls) return Promise.reject(new Error('还没有加入班级'));
  return updateClass(cls.id, { owner });
}

// 解散班级：清掉本班的资料、成员、申请与班级列表记录
function dissolve() {
  const cls = currentClass();
  if (!cls) return Promise.reject(new Error('还没有加入班级'));
  storage.remove(KEY_INFO_PREFIX + cls.id);
  storage.remove(KEY_REMOVED_PREFIX + cls.id);
  storage.remove(KEY_MEMBERS_PREFIX + cls.id);
  storage.remove(KEY_REQUESTS_PREFIX + cls.id);
  storage.remove(KEY_ROLES_PREFIX + cls.id);
  storage.remove(KEY_GROUPS_PREFIX + cls.id);
  storage.remove(KEY_SIGNATURES_PREFIX + cls.id);
  storage.remove(KEY_CHECKIN_PREFIX + cls.id);
  return leave(cls.id);
}

// 是否本班管理员：页面门禁使用，服务端仍会二次校验
function isClassAdmin(cls) {
  if (!cls) return false;
  if (cls.isAdmin) return true;
  const me = currentIdentity() || {};
  const uid = auth.getUid();
  if (cls.ownerUserId && uid && String(cls.ownerUserId) === String(uid)) return true;
  if (cls.owner && me.name && cls.owner === me.name) return true;
  const members = readMembers(cls.id) || [];
  const mine = members.find(m => (m.userId && uid && String(m.userId) === String(uid))
    || (m.scope && m.scope === identityScope()));
  return !!(mine && (mine.isAdmin || mine.role === 'teacher'));
}

module.exports = {
  KEY_JOINED,
  search,
  join,
  getJoined,
  setCurrent,
  leave,
  createClass,
  getMyClasses,
  getClassInfo,
  updateClass,
  resetCode,
  getMembers,
  removeMember,
  getManageInfo,
  approveRequest,
  rejectRequest,
  renameClass,
  dissolve,
  requestJoin,
  getJoinStatus,
  clearJoinStatus,
  STUDENT_ROLES,
  setStudentRole,
  getGroups,
  saveGroups,
  getGroupStats,
  getContacts,
  importStudents,
  getSignatures,
  addSignature,
  removeSignature,
  getCheckins,
  setCheckin,
  getCheckinStats,
  transferOwner,
  isClassAdmin
};
try { require('./remote').applyClass(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
