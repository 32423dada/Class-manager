// utils/services/growth.js —— 成长记录：本地演示数据层
const storage = require('./storage');

const KEY = 'growthRecords';

function seedRows() {
  const now = Date.now();
  return [
    {
      id: 'growth-1', studentName: '李明', studentNo: '01', type: 'growth',
      title: '课堂发言进步明显', content: '本周语文课主动举手回答 3 次，表达比上月更完整。',
      flowers: 0, author: '林老师', createdAt: now - 86400000
    },
    {
      id: 'growth-2', studentName: '李明', studentNo: '01', type: 'reward',
      title: '获得红花 2 朵', content: '作业连续三天获得优秀评价。',
      flowers: 2, author: '林老师', createdAt: now - 2 * 86400000
    },
    {
      id: 'growth-3', studentName: '张浩', studentNo: '02', type: 'growth',
      title: '值日认真负责', content: '主动整理图书角，得到同学一致好评。',
      flowers: 0, author: '林老师', createdAt: now - 3 * 86400000
    },
    {
      id: 'growth-4', studentName: '王小雨', studentNo: '03', type: 'reward',
      title: '朗读打卡表扬', content: '英语跟读连续一周按时完成。',
      flowers: 1, author: '林老师', createdAt: now - 4 * 86400000
    }
  ];
}

function seed() {
  // 演示数据已停用：数据以后端为准
  return;
  const current = storage.read(KEY, null);
  if (current && Array.isArray(current)) return current;
  const rows = seedRows();
  storage.write(KEY, rows);
  return rows;
}

function list() {
  const rows = seed().slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return Promise.resolve(rows);
}

function add(payload) {
  const p = payload || {};
  const row = Object.assign({}, p, {
    id: 'growth-' + Date.now(),
    createdAt: Date.now()
  });
  const rows = seed();
  rows.unshift(row);
  if (!storage.write(KEY, rows)) return Promise.reject(new Error('保存失败，请重试'));
  return Promise.resolve(row);
}

function generateReport(studentName) {
  const name = String(studentName || '').trim();
  if (!name) return Promise.reject(new Error('请填写学生姓名'));
  const rows = seed().filter(r => r.studentName === name);
  const growthCount = rows.filter(r => r.type === 'growth').length;
  const flowers = rows.reduce((sum, r) => sum + (Number(r.flowers) || 0), 0);
  const highlights = rows
    .filter(r => r.type === 'growth')
    .map(r => r.title)
    .slice(0, 3);
  const content = '本学期共记录 ' + rows.length + ' 条，其中成长记录 ' + growthCount +
    ' 条，累计红花 ' + flowers + ' 朵。近期亮点：' +
    (highlights.length ? highlights.join('、') : '持续参与班级活动');
  return add({
    studentName: name,
    type: 'report',
    title: name + ' · 阶段成长报告',
    content,
    flowers: 0,
    author: '林老师'
  });
}

module.exports = { KEY, list, add, generateReport };
