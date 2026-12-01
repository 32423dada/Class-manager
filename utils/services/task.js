// utils/services/task.js —— 任务与提交：先存本地，接后端时只改这一层
const storage = require('./storage');
const KEY_TASKS = 'tasks';
const KEY_SUBS = 'submissions';

const TYPE_TEXT = {
  homework: '作业',
  notice: '通知',
  checkin: '打卡',
  survey: '问卷',
  score: '成绩'
};

function newId(prefix) {
  return prefix + '-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
}

function decorate(task) {
  return Object.assign({}, task, {
    typeText: TYPE_TEXT[task.type] || '任务',
    statusText: task.status === 'closed' ? '已截止' : '进行中',
    deadlineText: task.deadline || '不限截止'
  });
}

function listTasks(filter) {
  const f = filter || {};
  const arr = storage.read(KEY_TASKS, []);
  return Promise.resolve(arr
    .filter(t => {
      if (f.classId && t.classId !== f.classId) return false;
      if (f.type && t.type !== f.type) return false;
      return true;
    })
    .map(decorate));
}

function create(payload) {
  const p = payload || {};
  if (!p.title) return Promise.reject(new Error('请填写标题'));
  const task = {
    id: newId('task'),
    classId: p.classId || '',
    type: p.type || 'homework',
    title: p.title,
    content: p.content || '',
    subject: p.subject || '',
    deadline: p.deadline || '',
    creatorName: p.creatorName || '',
    createdAt: Date.now(),
    status: 'open'
  };
  const arr = storage.read(KEY_TASKS, []);
  arr.unshift(task);
  storage.write(KEY_TASKS, arr);
  return Promise.resolve(decorate(task));
}

function getTask(id) {
  const task = storage.read(KEY_TASKS, []).find(t => t.id === id) || null;
  return Promise.resolve(task ? decorate(task) : null);
}

function removeTask(id) {
  storage.write(KEY_TASKS, storage.read(KEY_TASKS, []).filter(t => t.id !== id));
  storage.write(KEY_SUBS, storage.read(KEY_SUBS, []).filter(s => s.taskId !== id));
  return Promise.resolve(true);
}

function listSubmissions(taskId) {
  return Promise.resolve(storage.read(KEY_SUBS, []).filter(s => s.taskId === taskId));
}

// 提交：同一学生对同一任务只保留一条
function submit(taskId, payload) {
  const p = payload || {};
  if (!p.studentName) return Promise.reject(new Error('请先添加学生档案'));
  const subs = storage.read(KEY_SUBS, []);
  let item = subs.find(s => s.taskId === taskId && s.studentId === (p.studentId || ''));
  if (!item) {
    item = { id: newId('sub'), taskId, studentId: p.studentId || '', createdAt: Date.now() };
    subs.push(item);
  }
  Object.assign(item, {
    studentName: p.studentName,
    content: p.content || '',
    images: p.images || [],
    status: 'submitted',
    score: item.score == null ? null : item.score,
    comment: item.comment || '',
    isExcellent: !!item.isExcellent,
    submittedAt: Date.now()
  });
  storage.write(KEY_SUBS, subs);
  return Promise.resolve(item);
}

function grade(submissionId, patch) {
  const p = patch || {};
  const subs = storage.read(KEY_SUBS, []);
  const item = subs.find(s => s.id === submissionId);
  if (!item) return Promise.reject(new Error('提交记录不存在'));
  Object.assign(item, {
    status: 'graded',
    score: p.score === '' || p.score == null ? null : Number(p.score),
    comment: p.comment || '',
    isExcellent: !!p.isExcellent,
    gradedAt: Date.now()
  });
  storage.write(KEY_SUBS, subs);
  return Promise.resolve(item);
}

function stats(taskId) {
  return listSubmissions(taskId).then(subs => ({
    submitted: subs.length,
    graded: subs.filter(s => s.status === 'graded').length,
    excellent: subs.filter(s => s.isExcellent).length
  }));
}

module.exports = { TYPE_TEXT, listTasks, create, getTask, removeTask, listSubmissions, submit, grade, stats };
