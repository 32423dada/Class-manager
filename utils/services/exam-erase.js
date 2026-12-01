const storage = require('./storage');

const HISTORY_KEY = 'exam_erase_history_v1';
const MAX_RECORDS = 30;

let session = null;

function pad(n) {
  return n < 10 ? '0' + n : String(n);
}

function formatTime(ts) {
  const d = new Date(ts || Date.now());
  return (
    pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
    pad(d.getHours()) + ':' + pad(d.getMinutes())
  );
}

function createSession(imagePath) {
  const createdAt = Date.now();
  session = {
    id: 'erase_' + createdAt + '_' + Math.floor(Math.random() * 10000),
    imagePath: imagePath || '',
    cleanedPath: '',
    createdAt,
    timeText: formatTime(createdAt)
  };
  return session;
}

function setSession(value) {
  session = value;
  return session;
}

function getSession() {
  return session;
}

function clearSession() {
  session = null;
}

function readHistory() {
  const value = storage.read(HISTORY_KEY, []);
  return Array.isArray(value) ? value : [];
}

function saveRecord(record) {
  if (!record || !record.id) return [];
  const rest = readHistory().filter(item => item.id !== record.id);
  rest.unshift(record);
  storage.write(HISTORY_KEY, rest.slice(0, MAX_RECORDS));
  return rest;
}

function getHistory() {
  return readHistory().sort((a, b) => b.createdAt - a.createdAt);
}

function openRecord(id) {
  const record = getHistory().find(item => item.id === id);
  if (record) setSession(record);
  return record;
}

function clearRecords() {
  storage.write(HISTORY_KEY, []);
}

module.exports = {
  createSession,
  setSession,
  getSession,
  clearSession,
  saveRecord,
  getHistory,
  openRecord,
  clearRecords
};
