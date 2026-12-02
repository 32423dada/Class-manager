// utils/services/notice.js —— 通知互动：评论、点赞、回执提醒记录
const storage = require('./storage');

const KEY = 'notice_interactions';

function readAll() {
  const data = storage.read(KEY, {});
  return data && typeof data === 'object' ? data : {};
}

function get(taskId) {
  const item = readAll()[taskId] || {};
  return Promise.resolve({
    comments: item.comments || [],
    likes: item.likes || [],
    remindedAt: item.remindedAt || 0,
    remindCount: item.remindCount || 0,
    lastRemindedNames: item.lastRemindedNames || []
  });
}

function addComment(taskId, payload) {
  if (!taskId) return Promise.reject(new Error('缺少通知'));
  const p = payload || {};
  const content = String(p.content || '').trim();
  if (!content) return Promise.reject(new Error('请填写评论'));
  const all = readAll();
  const item = all[taskId] || { comments: [], likes: [] };
  item.comments = item.comments || [];
  item.comments.unshift({
    id: 'c-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    name: p.name || '家长',
    content,
    createdAt: Date.now()
  });
  all[taskId] = item;
  storage.write(KEY, all);
  return Promise.resolve(item.comments);
}

function toggleLike(taskId, userKey) {
  if (!taskId || !userKey) return Promise.reject(new Error('缺少点赞信息'));
  const all = readAll();
  const item = all[taskId] || { comments: [], likes: [] };
  item.likes = item.likes || [];
  const i = item.likes.indexOf(userKey);
  if (i > -1) item.likes.splice(i, 1); else item.likes.push(userKey);
  all[taskId] = item;
  storage.write(KEY, all);
  return Promise.resolve({ liked: i < 0, likes: item.likes });
}

function markReminded(taskId, names) {
  if (!taskId) return Promise.reject(new Error('缺少通知'));
  const all = readAll();
  const item = all[taskId] || { comments: [], likes: [] };
  item.remindedAt = Date.now();
  item.remindCount = (item.remindCount || 0) + 1;
  item.lastRemindedNames = names || [];
  all[taskId] = item;
  storage.write(KEY, all);
  return Promise.resolve(item);
}

module.exports = { get, addComment, toggleLike, markReminded };
