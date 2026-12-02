// 本地任务服务：合并演示种子数据与用户创建的数据。
const storage = require('./storage');
const seed = require('../data').tasks;
const KEY = 'tasks';
function all() {
  const saved = storage.read(KEY, null);
  if (Array.isArray(saved)) return saved;
  storage.write(KEY, seed.map(x => Object.assign({}, x)));
  return seed.map(x => Object.assign({}, x));
}
function list() { return Promise.resolve(all().slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))); }
function get(id) { return Promise.resolve(all().find(x => String(x.id) === String(id)) || null); }
function create(payload) {
  const p = payload || {};
  if (!String(p.title || '').trim()) return Promise.reject(new Error('请填写标题'));
  const item = {
    id: 'task-' + Date.now(), title: String(p.title).trim(), subject: p.subject || '综合',
    type: p.typeName || '作业', taskType: p.type || 'homework',
    deadline: p.date || '未设置', status: '进行中', detail: p.content || '暂无详细说明',
    done: 0, total: 1, className: p.className || '当前班级', attachments: p.attachments || [],
    template: p.template || '', createdAt: Date.now(), createdBy: p.createdBy || '当前用户'
  };
  const items = all(); items.unshift(item); storage.write(KEY, items);
  return Promise.resolve(item);
}
function saveSubmission(id, data) {
  const list = storage.read('taskSubmissions', []) || [];
  const record = { id: 'submission-' + Date.now(), taskId: id, content: (data && data.content) || '', attachments: (data && data.attachments) || [], createdAt: Date.now() };
  list.unshift(record); storage.write('taskSubmissions', list);
  const items = all().map(x => String(x.id) === String(id) ? Object.assign({}, x, { status: '已提交', done: Math.min((x.done || 0) + 1, x.total || 1) }) : x);
  storage.write(KEY, items);
  return Promise.resolve(record);
}
module.exports = { KEY, all, list, get, create, saveSubmission };
