// utils/services/finance.js —— 班级记账本：本地演示数据层
const storage = require('./storage');

const KEY = 'financeLedger';

function seedData() {
  const now = Date.now();
  return {
    items: [
      { id: 'fee-1', title: '本学期班费', amount: 200, deadline: '2026-12-10', desc: '用于班级公共物品采购', createdAt: now - 8 * 86400000 },
      { id: 'fee-2', title: '研学活动费用', amount: 350, deadline: '2026-12-20', desc: '含交通、门票及保险', createdAt: now - 5 * 86400000 }
    ],
    records: [
      { id: 'pay-1', itemId: 'fee-1', studentName: '李明', amount: 200, status: 'paid', paidAt: now - 6 * 86400000 },
      { id: 'pay-2', itemId: 'fee-1', studentName: '张浩', amount: 200, status: 'unpaid', paidAt: '' },
      { id: 'pay-3', itemId: 'fee-1', studentName: '王小雨', amount: 200, status: 'unpaid', paidAt: '' },
      { id: 'pay-4', itemId: 'fee-2', studentName: '李明', amount: 350, status: 'paid', paidAt: now - 4 * 86400000 },
      { id: 'pay-5', itemId: 'fee-2', studentName: '张浩', amount: 350, status: 'unpaid', paidAt: '' }
    ]
  };
}

function seed() {
  // 演示数据已停用：数据以后端为准
  return;
  const current = storage.read(KEY, null);
  if (current && current.items && current.records) return current;
  const data = seedData();
  storage.write(KEY, data);
  return data;
}

function save(data) {
  if (!storage.write(KEY, data)) return false;
  return true;
}

function listItems() {
  return Promise.resolve(seed().items.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
}

function listRecords() {
  return Promise.resolve(seed().records.slice().sort((a, b) => (b.paidAt || 0) - (a.paidAt || 0)));
}

function addItem(payload) {
  const p = payload || {};
  const data = seed();
  const item = Object.assign({
    id: 'fee-' + Date.now(),
    createdAt: Date.now()
  }, p);
  data.items.unshift(item);
  if (!save(data)) return Promise.reject(new Error('保存失败，请重试'));
  return Promise.resolve(item);
}

function setRecord(itemId, studentName, status) {
  const data = seed();
  const item = data.items.find(x => x.id === itemId);
  let record = data.records.find(r => r.itemId === itemId && r.studentName === studentName);
  if (!record) {
    record = {
      id: 'pay-' + Date.now(),
      itemId,
      studentName,
      amount: item ? item.amount : 0,
      status: 'unpaid',
      paidAt: ''
    };
    data.records.push(record);
  }
  record.status = status || 'paid';
  record.paidAt = record.status === 'paid' ? Date.now() : '';
  if (!save(data)) return Promise.reject(new Error('更新失败，请重试'));
  return Promise.resolve(record);
}

module.exports = { KEY, listItems, listRecords, addItem, setRecord };
