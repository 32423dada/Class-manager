// utils/services/drive.js —— 班级相册/网盘：本地演示数据层
const storage = require('./storage');

const KEY = 'driveFiles';

function seedRows() {
  const now = Date.now();
  return [
    { id: 'file-1', name: '秋游合影 01.jpg', type: 'image', category: '相册', uploader: '林老师', sizeText: '1.2MB', createdAt: now - 86400000, path: '' },
    { id: 'file-2', name: '秋游合影 02.jpg', type: 'image', category: '相册', uploader: '林老师', sizeText: '1.1MB', createdAt: now - 86400000, path: '' },
    { id: 'file-3', name: '班级活动照片.jpg', type: 'image', category: '相册', uploader: '李妈妈', sizeText: '980KB', createdAt: now - 2 * 86400000, path: '' },
    { id: 'file-4', name: '三年级数学复习资料.pdf', type: 'pdf', category: '资料', uploader: '陈老师', sizeText: '2.4MB', createdAt: now - 3 * 86400000, path: '' },
    { id: 'file-5', name: '英语单词表.docx', type: 'doc', category: '资料', uploader: '王老师', sizeText: '320KB', createdAt: now - 4 * 86400000, path: '' }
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
  return Promise.resolve(seed().slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
}

function add(payload) {
  const p = payload || {};
  const row = Object.assign({
    id: 'file-' + Date.now(),
    category: p.type === 'image' ? '相册' : '资料',
    sizeText: '',
    createdAt: Date.now(),
    path: ''
  }, p);
  const rows = seed();
  rows.unshift(row);
  if (!storage.write(KEY, rows)) return Promise.reject(new Error('保存失败，请重试'));
  return Promise.resolve(row);
}

function remove(id) {
  if (!id) return Promise.reject(new Error('缺少文件信息'));
  const rows = seed().filter(r => r.id !== id);
  if (!storage.write(KEY, rows)) return Promise.reject(new Error('删除失败，请重试'));
  return Promise.resolve(true);
}

module.exports = { KEY, list, add, remove };
