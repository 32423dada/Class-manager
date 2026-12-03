// utils/services/timetable.js —— 班级课程表：本地演示数据层
const storage = require('./storage');

const KEY = 'timetable';

const DAYS = ['周一', '周二', '周三', '周四', '周五'];
const PERIODS = [
  { no: 1, time: '08:00-08:45' },
  { no: 2, time: '08:55-09:40' },
  { no: 3, time: '10:00-10:45' },
  { no: 4, time: '10:55-11:40' },
  { no: 5, time: '14:00-14:45' },
  { no: 6, time: '14:55-15:40' },
  { no: 7, time: '16:00-16:45' }
];

const SEED_MAP = {
  '1-1': { subject: '语文', teacher: '林老师', room: '三年级（2）班' },
  '1-2': { subject: '数学', teacher: '陈老师', room: '三年级（2）班' },
  '1-3': { subject: '英语', teacher: '王老师', room: '英语教室' },
  '1-4': { subject: '体育', teacher: '刘老师', room: '操场' },
  '1-5': { subject: '语文', teacher: '林老师', room: '三年级（2）班' },
  '1-6': { subject: '班会', teacher: '林老师', room: '三年级（2）班' },
  '2-1': { subject: '数学', teacher: '陈老师', room: '三年级（2）班' },
  '2-2': { subject: '语文', teacher: '林老师', room: '三年级（2）班' },
  '2-3': { subject: '科学', teacher: '赵老师', room: '科学教室' },
  '2-4': { subject: '音乐', teacher: '周老师', room: '音乐教室' },
  '2-5': { subject: '数学', teacher: '陈老师', room: '三年级（2）班' },
  '2-6': { subject: '语文', teacher: '林老师', room: '三年级（2）班' },
  '3-1': { subject: '英语', teacher: '王老师', room: '英语教室' },
  '3-2': { subject: '数学', teacher: '陈老师', room: '三年级（2）班' },
  '3-3': { subject: '语文', teacher: '林老师', room: '三年级（2）班' },
  '3-4': { subject: '美术', teacher: '孙老师', room: '美术教室' },
  '3-5': { subject: '英语', teacher: '王老师', room: '英语教室' },
  '3-6': { subject: '自习', teacher: '林老师', room: '三年级（2）班' },
  '4-1': { subject: '语文', teacher: '林老师', room: '三年级（2）班' },
  '4-2': { subject: '英语', teacher: '王老师', room: '英语教室' },
  '4-3': { subject: '数学', teacher: '陈老师', room: '三年级（2）班' },
  '4-4': { subject: '体育', teacher: '刘老师', room: '操场' },
  '4-5': { subject: '科学', teacher: '赵老师', room: '科学教室' },
  '4-6': { subject: '语文', teacher: '林老师', room: '三年级（2）班' },
  '5-1': { subject: '数学', teacher: '陈老师', room: '三年级（2）班' },
  '5-2': { subject: '语文', teacher: '林老师', room: '三年级（2）班' },
  '5-3': { subject: '英语', teacher: '王老师', room: '英语教室' },
  '5-4': { subject: '道德与法治', teacher: '林老师', room: '三年级（2）班' },
  '5-5': { subject: '音乐', teacher: '周老师', room: '音乐教室' },
  '5-6': { subject: '劳动', teacher: '林老师', room: '劳动教室' }
};

function seedRows() {
  return Object.keys(SEED_MAP).map(key => {
    const parts = key.split('-').map(Number);
    return Object.assign({ id: 'tt-' + key, day: parts[0], period: parts[1] }, SEED_MAP[key]);
  });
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
  return Promise.resolve(seed().slice());
}

function setCourse(day, period, payload) {
  const rows = seed().filter(r => !(r.day === Number(day) && r.period === Number(period)));
  const row = Object.assign({
    id: 'tt-' + day + '-' + period + '-' + Date.now(),
    day: Number(day),
    period: Number(period)
  }, payload || {});
  rows.push(row);
  if (!storage.write(KEY, rows)) return Promise.reject(new Error('保存失败，请重试'));
  return Promise.resolve(row);
}

function removeCourse(id) {
  if (!id) return Promise.reject(new Error('缺少课程信息'));
  const rows = seed().filter(r => r.id !== id);
  if (!storage.write(KEY, rows)) return Promise.reject(new Error('删除失败，请重试'));
  return Promise.resolve(true);
}

module.exports = { KEY, DAYS, PERIODS, list, setCourse, removeCourse };
