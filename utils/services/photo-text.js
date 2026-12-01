const storage = require('./storage');

const HISTORY_KEY = 'photo_text_history_v1';
const MAX_RECORDS = 50;

let session = null;

const OCR_SAMPLE = [
  '班级通知',
  '明天上午九点在小会议室召开家长会，请各位老师准时参加。',
  '请提前准备好学生的阶段练习记录和评语。'
].join('\n');

const TRANSLATE_SAMPLES = {
  zh2en: {
    source: '学习英语可以打开一扇了解世界的窗户。每天练习，你的进步会让你惊讶。',
    translated: 'Learning English opens a window to the world. Practice every day, and your progress will surprise you.'
  },
  en2zh: {
    source: 'Learning English opens a window to the world. Practice every day, and your progress will surprise you.',
    translated: '学习英语可以打开一扇了解世界的窗户。每天练习，你的进步会让你惊讶。'
  }
};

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

function createId(prefix) {
  return prefix + '_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
}

function recognize(imagePath, options) {
  const type = (options && options.type) || 'ocr';
  const mode = (options && options.mode) || 'zh2en';

  return new Promise(resolve => {
    setTimeout(() => {
      const createdAt = Date.now();
      const sample = type === 'translate'
        ? (TRANSLATE_SAMPLES[mode] || TRANSLATE_SAMPLES.zh2en)
        : { source: OCR_SAMPLE, translated: '' };

      resolve({
        id: createId('p'),
        type,
        mode,
        imagePath: imagePath || '',
        createdAt,
        timeText: formatTime(createdAt),
        sourceText: sample.source,
        translatedText: sample.translated
      });
    }, 600);
  });
}

function translateText(text, mode) {
  const source = String(text || '');
  const rules = mode === 'en2zh'
    ? [
      [/Learning/g, '学习'], [/English/g, '英语'], [/opens a window/g, '打开一扇窗户'],
      [/world/g, '世界'], [/Practice every day/g, '每天练习'], [/progress/g, '进步'],
      [/surprise you/g, '让你惊讶'], [/tomorrow/g, '明天'], [/morning/g, '上午'],
      [/meeting room/g, '会议室'], [/parents meeting/g, '家长会'], [/teachers/g, '老师'],
      [/students/g, '学生'], [/records/g, '记录'], [/comments/g, '评语']
    ]
    : [
      [/明天/g, 'tomorrow'], [/上午/g, 'morning'], [/九点/g, '9:00'],
      [/小会议室/g, 'the meeting room'], [/召开/g, 'hold'], [/家长会/g, 'parents meeting'],
      [/老师/g, 'teachers'], [/学生/g, 'students'], [/阶段练习记录/g, 'term practice records'],
      [/评语/g, 'comments'], [/学习英语/g, 'Learning English'], [/世界/g, 'the world'],
      [/每天练习/g, 'Practice every day'], [/进步/g, 'progress'], [/你/g, 'you']
    ];

  let result = source;
  rules.forEach(pair => { result = result.replace(pair[0], pair[1]); });
  return Promise.resolve(result);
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

function writeHistory(list) {
  storage.write(HISTORY_KEY, list.slice(0, MAX_RECORDS));
}

function saveRecord(record) {
  if (!record || !record.id) return [];
  const rest = readHistory().filter(item => item.id !== record.id);
  rest.unshift(record);
  writeHistory(rest);
  return rest;
}

function getHistory(type) {
  const list = readHistory().sort((a, b) => b.createdAt - a.createdAt);
  return type ? list.filter(item => item.type === type) : list;
}

function openRecord(id) {
  const record = getHistory().find(item => item.id === id);
  if (record) setSession(record);
  return record;
}

function removeRecord(id) {
  writeHistory(readHistory().filter(item => item.id !== id));
}

function clearRecords(type) {
  writeHistory(type ? readHistory().filter(item => item.type !== type) : []);
}

module.exports = {
  recognize,
  translateText,
  setSession,
  getSession,
  clearSession,
  saveRecord,
  getHistory,
  openRecord,
  removeRecord,
  clearRecords
};
