// utils/services/class.js —— 班级查找/加入：当前用演示数据，接后端时只改这一层
const storage = require('./storage');
const KEY_JOINED = 'joinedClass';

// 演示班级：输入 6-11 位数字口令即可查到
const DEMO = { id: 'demo-1', name: '大三1班', owner: 'hh', daysAgo: 2 };

function dateText(daysAgo) {
  if (daysAgo <= 3) return '最近三天内';
  if (daysAgo <= 30) return daysAgo + '天前';
  return '一个月前';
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

module.exports = { KEY_JOINED, search, join, getJoined, leave, createClass, getMyClasses };
