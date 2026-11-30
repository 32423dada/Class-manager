// utils/services/teaching.js —— 教授范围（学段/年级/科目）：先读本地缓存，接后端时只改这一层
const storage = require('./storage');
const KEY = 'teachRange';

function getRange() {
  return Promise.resolve(storage.read(KEY, null));
}

function saveRange(range) {
  if (!range || !range.stage) return Promise.reject(new Error('请选择学段'));
  if (!range.grades || !range.grades.length) return Promise.reject(new Error('请选择年级'));
  if (!range.subjects || !range.subjects.length) return Promise.reject(new Error('请选择科目'));
  if (!storage.write(KEY, range)) return Promise.reject(new Error('保存失败，请重试'));
  return Promise.resolve(range);
}

module.exports = { KEY, getRange, saveRange };
