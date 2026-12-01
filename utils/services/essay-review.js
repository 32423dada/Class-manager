const storage = require('./storage');

const HISTORY_KEY = 'essay_review_history_v1';
const MAX_RECORDS = 30;

let session = null;

const SAMPLES = {
  chinese: {
    title: '那一次，我懂得了坚持',
    text: '那次运动会前的训练，我差点放弃。每天放学后，操场上只剩夕阳和我一起奔跑。脚酸得像灌了铅，可我告诉自己，再坚持一圈就好。\n比赛那天，我听起来发抖，却在最后一棒咬紧牙关冲向终点。冲过红线的那一刻，我忽然懂得：坚持不是不累，而是累了还愿意再多走一步。',
    score: 86,
    dimensions: [
      { name: '内容', score: 26, max: 30 },
      { name: '表达', score: 25, max: 30 },
      { name: '结构', score: 18, max: 20 },
      { name: '书写', score: 17, max: 20 }
    ],
    strengths: [
      '选材贴近生活，训练与比赛两个场景形成清晰对比。',
      '结尾点题自然，能把具体经历上升到“坚持”的理解。'
    ],
    suggestions: [
      '可以增加一处动作或心理细节，例如“手心冒汗”“耳边全是加油声”。',
      '部分句子较短，可适当合并，让行文节奏更连贯。'
    ]
  },
  english: {
    title: 'A Meaningful Day',
    text: 'Last Saturday, I joined a volunteer activity at a community library. I helped young children find books and read simple stories with them. At first, I was a little nervous because my spoken English was not very good. However, their smiles made me relaxed. From this experience, I learned that helping others is also a way to improve myself.',
    score: 88,
    dimensions: [
      { name: 'Content', score: 27, max: 30 },
      { name: 'Language', score: 26, max: 30 },
      { name: 'Structure', score: 18, max: 20 },
      { name: 'Writing', score: 17, max: 20 }
    ],
    strengths: [
      'The story has a clear beginning, middle and ending.',
      'The sentence “their smiles made me relaxed” is natural and warm.'
    ],
    suggestions: [
      'Try to add one more example to make the experience more specific.',
      'Use “spoken English was not very good” → “my spoken English was not very fluent” for a better expression.'
    ]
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

function withPercent(dimensions) {
  return (dimensions || []).map(item => Object.assign({}, item, {
    percent: Math.round(item.score * 100 / item.max)
  }));
}

function analyze(text, mode) {
  const content = String(text || '');
  const length = content.replace(/\s/g, '').length;
  const bonus = Math.min(12, Math.floor(length / 18));
  const baseScore = (mode === 'english' ? 74 : 72) + bonus;
  const score = Math.min(96, baseScore);

  const dimensions = mode === 'english'
    ? [
      { name: 'Content', score: Math.min(30, 22 + Math.floor(bonus * 0.8)), max: 30 },
      { name: 'Language', score: Math.min(30, 21 + Math.floor(bonus * 0.9)), max: 30 },
      { name: 'Structure', score: 18, max: 20 },
      { name: 'Writing', score: 17, max: 20 }
    ]
    : [
      { name: '内容', score: Math.min(30, 21 + Math.floor(bonus * 0.8)), max: 30 },
      { name: '表达', score: Math.min(30, 20 + Math.floor(bonus * 0.9)), max: 30 },
      { name: '结构', score: 18, max: 20 },
      { name: '书写', score: 17, max: 20 }
    ];

  const strengths = mode === 'english'
    ? [
      'The main idea is clear and easy to follow.',
      'You used past tense correctly in most sentences.'
    ]
    : [
      '文章有明确的中心事件，能围绕主题展开。',
      '段落层次比较清楚，读起来完整连贯。'
    ];

  const suggestions = mode === 'english'
    ? [
      'Add one specific detail, such as a conversation or a small action.',
      'Replace simple words with more precise ones where possible.'
    ]
    : [
      '补充一两处细节描写，让内容更生动。',
      '注意长短句搭配，增强文章的节奏感。'
    ];

  return {
    score,
    dimensions: withPercent(dimensions),
    strengths,
    suggestions
  };
}

function review(imagePath, mode) {
  const type = mode === 'english' ? 'english' : 'chinese';
  const sample = SAMPLES[type];
  const createdAt = Date.now();

  return Promise.resolve({
    id: 'essay_' + createdAt + '_' + Math.floor(Math.random() * 10000),
    imagePath: imagePath || '',
    mode: type,
    title: sample.title,
    text: sample.text,
    score: sample.score,
    dimensions: withPercent(sample.dimensions),
    strengths: sample.strengths.slice(),
    suggestions: sample.suggestions.slice(),
    createdAt,
    timeText: formatTime(createdAt)
  });
}

function reReview(text, mode) {
  return Promise.resolve(analyze(text, mode));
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
  review,
  reReview,
  setSession,
  getSession,
  clearSession,
  saveRecord,
  getHistory,
  openRecord,
  clearRecords
};
