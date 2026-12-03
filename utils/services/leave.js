// utils/services/leave.js —— 请假申请：本地演示数据层，接后端时只改这一层
const storage = require('./storage');

const KEY = 'leaveRequests';

const SEED = [
  {
    id: 'leave-1',
    studentName: '李明',
    studentNo: '01',
    type: '病假',
    startDate: '2026-12-01',
    endDate: '2026-12-02',
    reason: '发烧需要就医，申请请假两天。',
    status: 'pending',
    applicantName: '李妈妈',
    createdAt: 1764556800000,
    decidedAt: '',
    approver: '',
    comment: ''
  },
  {
    id: 'leave-2',
    studentName: '张浩',
    studentNo: '02',
    type: '事假',
    startDate: '2026-11-28',
    endDate: '2026-11-28',
    reason: '参加家庭活动，当天不能到校。',
    status: 'approved',
    applicantName: '张爸爸',
    createdAt: 1764297600000,
    decidedAt: 1764301200000,
    approver: '林老师',
    comment: '已批准，请按时返校。'
  },
  {
    id: 'leave-3',
    studentName: '王小雨',
    studentNo: '03',
    type: '病假',
    startDate: '2026-11-25',
    endDate: '2026-11-26',
    reason: '身体不适需要在家休息。',
    status: 'rejected',
    applicantName: '王爸爸',
    createdAt: 1764038400000,
    decidedAt: 1764045600000,
    approver: '林老师',
    comment: '请补充医院证明后重新提交。'
  }
];

function seed() {
  // 演示数据已停用：数据以后端为准
  return;
  const current = storage.read(KEY, null);
  if (current && Array.isArray(current)) return current;
  storage.write(KEY, SEED);
  return SEED;
}

function list() {
  const rows = seed().slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return Promise.resolve(rows);
}

function add(payload) {
  const p = payload || {};
  const row = Object.assign({}, p, {
    id: 'leave-' + Date.now(),
    status: 'pending',
    createdAt: Date.now(),
    decidedAt: '',
    approver: '',
    comment: ''
  });
  const rows = seed();
  rows.unshift(row);
  if (!storage.write(KEY, rows)) return Promise.reject(new Error('保存失败，请重试'));
  return Promise.resolve(row);
}

function update(id, patch) {
  if (!id) return Promise.reject(new Error('缺少请假记录'));
  const rows = seed().map(row =>
    row.id === id ? Object.assign({}, row, patch || {}) : row
  );
  if (!storage.write(KEY, rows)) return Promise.reject(new Error('更新失败，请重试'));
  return Promise.resolve(true);
}

module.exports = { KEY, list, add, update };
try { require('./remote').applyLeave(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
