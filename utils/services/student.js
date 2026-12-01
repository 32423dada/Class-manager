// utils/services/student.js —— 学生档案与家长绑定：先存本地，接后端时只改这一层
const storage = require('./storage');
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

// 当前正在查看/提交的孩子
function getCurrent() {
  const id = storage.read(KEY_CURRENT, '');
  return Promise.all([listStudents(), listBindings()]).then(res => {
    const students = res[0] || [];
    const bindings = res[1] || [];
    let s = students.find(x => x.id === id) || students[0];
    if (!s) return null;
    const b = bindings.find(x => x.studentId === s.id) || {};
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
    let binding = bindings.find(b => b.studentId === student.id);
    if (!binding) {
      binding = { id: newBindingId(), studentId: student.id, userId: opts.userId || '', relation: p.relation || '', createdAt: Date.now() };
      bindings.push(binding);
    } else if (p.relation) {
      binding.relation = p.relation;
    }
    storage.write(KEY_STUDENTS, students);
    storage.write(KEY_BINDINGS, bindings);
    storage.write(KEY_CURRENT, student.id);
    return Object.assign({}, student, { relation: binding.relation || '' });
  });
}

// 一个孩子绑定了哪些家长
function listParents(studentId) {
  return listBindings().then(list => list.filter(b => b.studentId === studentId));
}

function removeStudent(studentId) {
  return Promise.all([listStudents(), listBindings()]).then(res => {
    const students = (res[0] || []).filter(x => x.id !== studentId);
    const bindings = (res[1] || []).filter(x => x.studentId !== studentId);
    storage.write(KEY_STUDENTS, students);
    storage.write(KEY_BINDINGS, bindings);
    if (storage.read(KEY_CURRENT, '') === studentId) storage.write(KEY_CURRENT, '');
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
  listParents,
  removeStudent
};
