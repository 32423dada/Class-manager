// utils/services/reading.js —— 跟读 / 听写 / 课前听 / 听口练习 / 单元卷
const storage = require('./storage');
const ocr = require('./ocr');

const KEY = 'reading_records';

const UNITS = [
  { id: 'cn-g3-1', name: '语文三年级上 · 第一单元', subject: '语文', words: ['早晨', '鲜艳', '打扮', '敬爱', '招引', '安静', '好奇', '粗壮'], sentences: ['早晨，从山坡上，从坪坝里，从一条条开着绒球花和太阳花的小路上，走来了许多小学生。', '大家穿戴不同，来到学校，都成了好朋友。'] },
  { id: 'cn-g3-2', name: '语文三年级上 · 第二单元', subject: '语文', words: ['菊花', '残疾', '准备', '赠送', '邮票', '灿烂', '高粱', '橙子'], sentences: ['秋天的雨，是一把钥匙。', '它带着清凉和温柔，轻轻地，轻轻地，趁你没留意，把秋天的大门打开了。'] },
  { id: 'en-g3-1', name: '英语三年级上 · Unit 1', subject: '英语', words: ['apple', 'banana', 'orange', 'grape', 'pear', 'milk', 'bread', 'cake'], sentences: ['I like apples. They are sweet.', 'Would you like some milk?'] },
  { id: 'en-g3-2', name: '英语三年级上 · Unit 2', subject: '英语', words: ['red', 'yellow', 'blue', 'green', 'black', 'white', 'brown', 'pink'], sentences: ['What colour is your bag?', 'It is blue and white.'] }
];

const PROMPTS = [
  { id: 'p1', text: '用英语介绍你最喜欢的颜色。', tip: 'My favourite colour is ...' },
  { id: 'p2', text: '用英语说一说你早餐吃了什么。', tip: 'I had ... for breakfast.' },
  { id: 'p3', text: '用一两句话介绍你的家庭。', tip: 'There are ... people in my family.' }
];

function readAll() {
  const v = storage.read(KEY, []);
  return Array.isArray(v) ? v : [];
}

function getUnits() { return Promise.resolve(UNITS.slice()); }
function getPrompts() { return Promise.resolve(PROMPTS.slice()); }
function getUnit(id) { return UNITS.find(u => u.id === id) || UNITS[0]; }

function generateWords(unitId, count, custom) {
  const customWords = String(custom || '').split(/[\n,，、]/).map(s => s.trim()).filter(Boolean);
  const source = customWords.length ? customWords : (getUnit(unitId).words || []);
  const list = source.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = list[i]; list[i] = list[j]; list[j] = t;
  }
  return Promise.resolve(list.slice(0, Math.max(1, Number(count) || list.length)));
}

function splitSentences(text) {
  return String(text || '')
    .split(/[\n。！？!?；;]+/)
    .map(s => s.trim())
    .filter(Boolean);
}

function checkDictation(words, answers) {
  const rows = (words || []).map((w, i) => {
    const answer = String((answers || {})[i] == null ? '' : answers[i]).trim();
    return { index: i, word: w, answer, correct: answer.toLowerCase() === String(w).toLowerCase() };
  });
  const correct = rows.filter(r => r.correct).length;
  return { rows, correct, total: rows.length, score: rows.length ? Math.round(correct / rows.length * 100) : 0 };
}

function ocrText(path) {
  return ocr.recognize(path).then(res => (res.lines || []).join('\n'));
}

function saveRecord(payload) {
  const p = payload || {};
  const record = {
    id: 'rd-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    mode: p.mode || 'read',
    content: p.content || '',
    sentences: p.sentences || [],
    recordings: p.recordings || [],
    words: p.words || [],
    answers: p.answers || {},
    score: p.score == null ? null : p.score,
    correct: p.correct == null ? null : p.correct,
    total: p.total == null ? null : p.total,
    audioPath: p.audioPath || '',
    createdAt: Date.now()
  };
  const list = readAll();
  list.unshift(record);
  storage.write(KEY, list);
  return Promise.resolve(record);
}

function listRecords() { return Promise.resolve(readAll().slice(0, 20)); }

module.exports = { UNITS, PROMPTS, getUnits, getPrompts, getUnit, generateWords, splitSentences, checkDictation, ocrText, saveRecord, listRecords };
