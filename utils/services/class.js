// utils/services/class.js —— 班级查找/加入/详情管理：当前用演示数据，接后端时只改这一层
const storage = require('./storage');
const KEY_JOINED = 'joinedClass';
const KEY_INFO_PREFIX = 'classInfo:';
const KEY_REMOVED_PREFIX = 'removedMembers:';

// 演示班级：输入 6-11 位数字口令即可查到
const DEMO = {
  id: 'demo-1',
  name: '大三1班',
  owner: '林老师',
  daysAgo: 2,
  code: '123456',
  school: '向阳实验小学',
  grade: '三年级'
};

const DEMO_MEMBERS = [
  { _id: 'm-teacher', classId: 'demo-1', openid: 't-1', name: '王老师', role: 'teacher', phone: '13800000000', studentName: '', studentNo: '' },
  { _id: 'm-1', classId: 'demo-1', openid: 'p-1', name: '李妈妈', role: 'parent', phone: '13900000001', studentName: '李明', studentNo: '01' },
  { _id: 'm-2', classId: 'demo-1', openid: 'p-2', name: '张爸爸', role: 'parent', phone: '13900000002', studentName: '张浩', studentNo: '02' },
  { _id: 'm-3', classId: 'demo-1', openid: 'p-3', name: '李爸爸', role: 'parent', phone: '13900000003', studentName: '李明', studentNo: '01' }
];

function dateText(daysAgo) {
  if (daysAgo <= 3) return '最近三天内';
  if (daysAgo <= 30) return daysAgo + '天前';
  return '一个月前';
}

function genCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// 按班级口令 / 老师手机号查找
function search(keyword) {
  const kw = String(keyword || '').trim();
  if (!kw) return Promise.reject(new Error('请输入班级口令'));
  if (!/^\d{6,11}$/.test(kw)) return Promise.reject(new Error('班级口令为 6-11 位数字'));
  return Promise.resolve({
    id: DEMO.id,
    name: DEMO.name,
    owner: DEMO.owner,
    dateText: dateText(DEMO.daysAgo)
  });
}

// 加入班级，记录到本地
function join(cls) {
  if (!cls || !cls.id) return Promise.reject(new Error('请先查找班级'));
  const record = { id: cls.id, name: cls.name, owner: cls.owner, joinAt: Date.now() };
  if (!storage.write(KEY_JOINED, record)) return Promise.reject(new Error('加入失败，请重试'));
  return Promise.resolve(record);
}

function getJoined() {
  return Promise.resolve(storage.read(KEY_JOINED, null));
}

// 班级资料：演示数据 + 本地编辑覆盖
function getClassInfo(classId) {
  const joined = storage.read(KEY_JOINED, null);
  const override = storage.read(KEY_INFO_PREFIX + classId, {});
  const base = Object.assign({}, DEMO, joined && joined.id === classId ? joined : {}, override);
  if (classId === DEMO.id) base.owner = DEMO.owner;
  return Promise.resolve(Object.assign(base, { id: classId || DEMO.id }));
}

function updateClass(classId, patch) {
  if (!classId) return Promise.reject(new Error('缺少班级信息'));
  const safe = patch || {};
  const current = Object.assign({}, DEMO, storage.read(KEY_INFO_PREFIX + classId, {}));
  const next = Object.assign(current, safe);
  storage.write(KEY_INFO_PREFIX + classId, next);

  const joined = storage.read(KEY_JOINED, null);
  if (joined && joined.id === classId) {
    storage.write(KEY_JOINED, Object.assign({}, joined, safe));
  }
  const list = storage.read('myClasses', []);
  const i = list.findIndex(c => c.id === classId);
  if (i > -1) {
    list[i] = Object.assign({}, list[i], safe);
    storage.write('myClasses', list);
  }
  return Promise.resolve(next);
}

function resetCode(classId) {
  return updateClass(classId, { code: genCode() });
}

function getMembers(classId) {
  const removed = storage.read(KEY_REMOVED_PREFIX + classId, []);
  return Promise.resolve(
    DEMO_MEMBERS
      .filter(m => m.classId === classId && removed.indexOf(m._id) < 0)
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
  const list = storage.read('myClasses', []);
  list.unshift(cls);
  storage.write('myClasses', list);
  storage.write(KEY_JOINED, { id: cls.id, name: cls.name, owner: cls.owner, joinAt: Date.now() });
  return Promise.resolve(cls);
}

function getMyClasses() {
  return Promise.resolve(storage.read('myClasses', []));
}

function leave() {
  storage.remove(KEY_JOINED);
  return Promise.resolve(true);
}

module.exports = {
  KEY_JOINED,
  search,
  join,
  getJoined,
  leave,
  createClass,
  getMyClasses,
  getClassInfo,
  updateClass,
  resetCode,
  getMembers,
  removeMember
};
