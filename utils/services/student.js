// utils/services/student.js —— 学生档案与家长绑定：先存本地，接后端时只改这一层
const storage = require('./storage');
const auth = require('./auth');
const KEY_STUDENTS = 'students';
const KEY_BINDINGS = 'bindings';
const KEY_CURRENT = 'currentStudent';

function newStudentId() { return 'stu-' + Date.now() + '-' + Math.floor(Math.random() * 1000); }
function newBindingId() { return 'bd-' + Date.now() + '-' + Math.floor(Math.random() * 1000); }

function listStudents() { return Promise.resolve(storage.read(KEY_STUDENTS, [])); }
function listBindings() { return Promise.resolve(storage.read(KEY_BINDINGS, [])); }

// 我的孩子（一个家长可绑定多个）
function listMine(userId) {
  return Promise.all([listStudents(), listBindings()]).then(res => {
    const students = res[0] || [];
    const bindings = res[1] || [];
    return bindings
      .filter(b => !userId || b.userId === userId)
      .map(b => {
        const s = students.find(x => x.id === b.studentId);
        if (!s) return null;
        return Object.assign({}, s, { bindingId: b.id, relation: b.relation || '', userId: b.userId });
      })
      .filter(Boolean);
  });
}

// 当前正在查看/提交的孩子：只取自己绑定的，避免看到其他家长的孩子
function getCurrent() {
  const id = storage.read(KEY_CURRENT, '');
  const uid = auth.getUid();
  return Promise.all([listStudents(), listBindings()]).then(res => {
    const students = res[0] || [];
    const bindings = res[1] || [];
    let pool = uid ? bindings.filter(b => b.userId === uid) : bindings;
    // 兼容历史数据：早期绑定没有 userId，视为当前用户所有
    if (uid && !pool.length) pool = bindings.filter(b => !b.userId);
    const allowed = pool.map(b => b.studentId);
    let s = students.find(x => x.id === id && allowed.indexOf(x.id) >= 0);
    if (!s && allowed.length) s = students.find(x => x.id === allowed[0]);
    if (!s) return null;
    const b = pool.find(x => x.studentId === s.id) || {};
    return Object.assign({}, s, { relation: b.relation || '', bindingId: b.id || '' });
  });
}

function setCurrent(studentId) {
  storage.write(KEY_CURRENT, studentId);
  return Promise.resolve(true);
}

// 保存档案：带 id 为编辑，不带 id 为新增；同时建立家长绑定
function save(profile, options) {
  const p = profile || {};
  const opts = options || {};
  if (!p.name) return Promise.reject(new Error('请填写学生姓名'));
  return Promise.all([listStudents(), listBindings()]).then(res => {
    const students = res[0] || [];
    const bindings = res[1] || [];
    let student;
    if (p.id) {
      const i = students.findIndex(x => x.id === p.id);
      student = Object.assign({}, students[i] || {}, p);
      if (i >= 0) students[i] = student; else students.push(student);
    } else {
      // 同名同班视为同一个孩子，避免重复加入产生多份档案
      const exist = students.find(x => x.name === p.name && (x.classId || '') === (p.classId || ''));
      if (exist) {
        student = Object.assign({}, exist, p, { id: exist.id });
        const i = students.findIndex(x => x.id === exist.id);
        students[i] = student;
      } else {
        student = Object.assign({ id: newStudentId(), createdAt: Date.now() }, p);
        students.push(student);
      }
    }
    // 绑定的归属人：同一孩子可由多位家长分别绑定，互不覆盖
    const myUid = opts.userId || auth.getUid();
    let binding = bindings.find(b => b.studentId === student.id
      && ((b.userId || '') === (myUid || '') || !b.userId));
    if (!binding) {
      binding = { id: newBindingId(), studentId: student.id, userId: myUid || '', relation: p.relation || '', createdAt: Date.now() };
      bindings.push(binding);
    } else {
      if (myUid && !binding.userId) binding.userId = myUid;
      if (p.relation) binding.relation = p.relation;
    }
    storage.write(KEY_STUDENTS, students);
    storage.write(KEY_BINDINGS, bindings);
    storage.write(KEY_CURRENT, student.id);
    return Object.assign({}, student, { relation: binding.relation || '' });
  });
}

function getStudent(studentId) {
  return listStudents().then(list => list.find(x => x.id === studentId) || null);
}

// 一个孩子绑定了哪些家长（userName 是绑定人自己填的称呼，可能为空）
function listParents(studentId) {
  return listBindings().then(list => list
    .filter(b => b.studentId === studentId)
    .map(b => Object.assign({}, b, { userName: b.userName || '' })));
}

// 接受家人邀请：把当前用户绑定到已存在的孩子档案（同一用户重复绑定只更新关系）
function bindExisting(studentId, options) {
  const o = options || {};
  const uid = o.userId || auth.getUid();
  if (!uid) return Promise.reject(new Error('请先登录'));
  if (!studentId) return Promise.reject(new Error('邀请信息不完整'));
  return Promise.all([listStudents(), listBindings()]).then(res => {
    const student = (res[0] || []).find(x => x.id === studentId);
    if (!student) return Promise.reject(new Error('该学生档案已不存在'));
    const bindings = res[1] || [];
    let binding = bindings.find(b => b.studentId === studentId && b.userId === uid);
    if (!binding) {
      binding = { id: newBindingId(), studentId, userId: uid, createdAt: Date.now() };
      bindings.push(binding);
    }
    binding.relation = o.relation || binding.relation || '家长';
    if (o.userName) binding.userName = o.userName;
    storage.write(KEY_BINDINGS, bindings);
    storage.write(KEY_CURRENT, studentId);
    return Object.assign({}, student, { relation: binding.relation, bindingId: binding.id });
  });
}

// 解除自己与孩子的绑定；还有其他家长绑定时只删自己这条，没人绑了才删档案
function removeStudent(studentId, userId) {
  const uid = userId || auth.getUid();
  return Promise.all([listStudents(), listBindings()]).then(res => {
    const rest = (res[1] || []).filter(b => {
      if (b.studentId !== studentId) return true;
      return !!uid && !!b.userId && b.userId !== uid;
    });
    const stillBound = rest.some(b => b.studentId === studentId);
    const students = stillBound ? (res[0] || []) : (res[0] || []).filter(x => x.id !== studentId);
    storage.write(KEY_STUDENTS, students);
    storage.write(KEY_BINDINGS, rest);
    if (!stillBound && storage.read(KEY_CURRENT, '') === studentId) storage.write(KEY_CURRENT, '');
    return true;
  });
}

module.exports = {
  listStudents,
  listBindings,
  listMine,
  getCurrent,
  setCurrent,
  save,
  getStudent,
  listParents,
  bindExisting,
  removeStudent
};
try { require('./remote').applyStudent(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
