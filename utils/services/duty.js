// utils/services/duty.js —— 值日表：本地演示数据层
const storage = require('./storage');

const KEY = 'dutyRoster';
const DAYS = ['周一', '周二', '周三', '周四', '周五'];

function seedData() {
  const now = Date.now();
  return {
    assignments: [
      { id: 'duty-1', day: 1, students: '李明、张浩', task: '教室卫生', done: false },
      { id: 'duty-2', day: 2, students: '王小雨、陈思', task: '擦黑板 + 整理图书角', done: false },
      { id: 'duty-3', day: 3, students: '赵一诺、周子涵', task: '扫地 + 倒垃圾', done: false },
      { id: 'duty-4', day: 4, students: '刘洋、孙悦', task: '教室卫生', done: false },
      { id: 'duty-5', day: 5, students: '李明、王小雨', task: '整理桌椅 + 关窗', done: false }
    ],
    groups: [
      { id: 'group-1', name: '第一组', members: '李明、张浩', order: 1 },
      { id: 'group-2', name: '第二组', members: '王小雨、陈思', order: 2 },
      { id: 'group-3', name: '第三组', members: '赵一诺、周子涵', order: 3 },
      { id: 'group-4', name: '第四组', members: '刘洋、孙悦', order: 4 }
    ],
    records: [
      { id: 'rec-1', day: 1, students: '李明、张浩', task: '教室卫生', status: 'done', checkedBy: '林老师', createdAt: now - 7 * 86400000 },
      { id: 'rec-2', day: 2, students: '王小雨、陈思', task: '擦黑板 + 整理图书角', status: 'done', checkedBy: '林老师', createdAt: now - 6 * 86400000 }
    ]
  };
}

function seed() {
  // 演示数据已停用：数据以后端为准
  return;
  const current = storage.read(KEY, null);
  if (current && current.assignments && current.groups && current.records) return current;
  const data = seedData();
  storage.write(KEY, data);
  return data;
}

function save(data) {
  return storage.write(KEY, data);
}

function listAll() {
  return Promise.resolve(seed());
}

function setAssignment(day, payload) {
  const data = seed();
  const p = payload || {};
  const found = data.assignments.find(a => a.day === Number(day));
  if (found) {
    Object.assign(found, { students: p.students || '', task: p.task || '', done: false });
  } else {
    data.assignments.push({
      id: 'duty-' + Date.now(),
      day: Number(day),
      students: p.students || '',
      task: p.task || '',
      done: false
    });
  }
  if (!save(data)) return Promise.reject(new Error('保存失败，请重试'));
  return Promise.resolve(true);
}

function markDone(day) {
  const data = seed();
  const assignment = data.assignments.find(a => a.day === Number(day));
  if (!assignment) return Promise.reject(new Error('该日没有值日安排'));
  assignment.done = true;
  data.records.unshift({
    id: 'rec-' + Date.now(),
    day: assignment.day,
    students: assignment.students,
    task: assignment.task,
    status: 'done',
    checkedBy: '林老师',
    createdAt: Date.now()
  });
  if (!save(data)) return Promise.reject(new Error('更新失败，请重试'));
  return Promise.resolve(true);
}

module.exports = { KEY, DAYS, listAll, setAssignment, markDone };
