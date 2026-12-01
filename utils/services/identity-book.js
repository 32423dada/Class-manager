// utils/services/identity-book.js —— 本地身份簿：记录用过的多个身份
const storage = require('./storage');

const KEY = 'identityList';

function list() {
  return storage.read(KEY, []) || [];
}

function save(arr) {
  storage.write(KEY, arr);
}

// 按「姓名 + 角色」去重，返回最新列表
function add(item) {
  const arr = list();
  const idx = arr.findIndex(x => x.name === item.name && x.role === item.role);
  const doc = Object.assign({ id: item.id || ('i' + Date.now()) }, item);
  if (idx >= 0) arr[idx] = Object.assign({}, arr[idx], doc);
  else arr.push(doc);
  save(arr);
  return arr;
}

function remove(id) {
  const arr = list().filter(x => x.id !== id);
  save(arr);
  return arr;
}

module.exports = { KEY, list, add, remove };
