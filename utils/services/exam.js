// utils/services/exam.js —— 在线测验：题库、组卷、答题、判分、统计
const storage = require('./storage');

const KEY_Q = 'exam_questions';
const KEY_P = 'exam_papers';
const KEY_S = 'exam_sessions';

const TYPE_TEXT = {
  single: '单选',
  multiple: '多选',
  judge: '判断',
  fill: '填空',
  subjective: '主观'
};

const SEED = [
  { id: 'q1', subject: '语文', type: 'single', stem: '“春眠不觉晓”的下一句是？', options: ['处处闻啼鸟', '床前明月光', '白日依山尽', '锄禾日当午'], answer: '处处闻啼鸟', analysis: '出自孟浩然《春晓》。' },
  { id: 'q2', subject: '数学', type: 'single', stem: '36 + 48 = ?', options: ['74', '84', '82', '86'], answer: '84', analysis: '36 + 48 = 84。' },
  { id: 'q3', subject: '英语', type: 'judge', stem: '“apple”的意思是苹果。', options: ['对', '错'], answer: '对', analysis: 'apple 是苹果。' },
  { id: 'q4', subject: '语文', type: 'multiple', stem: '下列属于春天的景物有？', options: ['桃花', '荷花', '燕子', '柳树'], answer: ['桃花', '燕子', '柳树'], analysis: '荷花是夏天。' },
  { id: 'q5', subject: '数学', type: 'fill', stem: '7 × 8 = ____', options: [], answer: '56', analysis: '七八五十六。' },
  { id: 'q6', subject: '语文', type: 'subjective', stem: '用一两句话写一写你喜欢的季节。', options: [], answer: '', analysis: '言之有理即可。' }
];

function read(key, fallback) {
  const v = storage.read(key, fallback);
  return v == null ? fallback : v;
}

function ensureQuestions() {
  let list = read(KEY_Q, null);
  if (!Array.isArray(list) || !list.length) {
    list = SEED.slice();
    storage.write(KEY_Q, list);
  }
  return list;
}

function newId(prefix) {
  return prefix + '-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
}

function listQuestions() {
  return Promise.resolve(ensureQuestions().map(q => Object.assign({}, q, {
    typeText: TYPE_TEXT[q.type] || '题目'
  })));
}

function addQuestion(payload) {
  const p = payload || {};
  if (!p.stem) return Promise.reject(new Error('请填写题干'));
  const type = TYPE_TEXT[p.type] ? p.type : 'single';
  const q = {
    id: newId('q'),
    subject: p.subject || '综合',
    type,
    stem: p.stem,
    options: p.options || [],
    answer: p.answer == null ? '' : p.answer,
    analysis: p.analysis || ''
  };
  const list = ensureQuestions();
  list.unshift(q);
  storage.write(KEY_Q, list);
  return Promise.resolve(q);
}

function removeQuestion(id) {
  storage.write(KEY_Q, ensureQuestions().filter(q => q.id !== id));
  return Promise.resolve(true);
}

function listPapers() {
  return Promise.resolve(read(KEY_P, []));
}

function getPaper(id) {
  const p = read(KEY_P, []).find(x => x.id === id) || null;
  if (!p) return Promise.resolve(null);
  const questions = ensureQuestions();
  const rows = (p.questions || []).map(item => {
    const q = questions.find(x => x.id === item.qid);
    return q ? Object.assign({}, q, { score: item.score || 5, typeText: TYPE_TEXT[q.type] || '题目' }) : null;
  }).filter(Boolean);
  return Promise.resolve(Object.assign({}, p, { rows, totalScore: rows.reduce((s, q) => s + q.score, 0) }));
}

function savePaper(payload) {
  const p = payload || {};
  if (!p.title) return Promise.reject(new Error('请填写试卷名称'));
  if (!p.questions || !p.questions.length) return Promise.reject(new Error('请选择题目'));
  const paper = {
    id: newId('paper'),
    title: p.title,
    subject: p.subject || '综合',
    duration: Number(p.duration) || 20,
    questions: p.questions.map(q => ({ qid: q.qid || q.id, score: Number(q.score) || 5 })),
    createdAt: Date.now()
  };
  const list = read(KEY_P, []);
  list.unshift(paper);
  storage.write(KEY_P, list);
  return Promise.resolve(paper);
}

function answerOf(q) {
  return q.answer == null ? '' : q.answer;
}

function isCorrect(q, answer) {
  if (q.type === 'multiple') {
    const a = Array.isArray(answer) ? answer.slice().sort() : [];
    const b = (Array.isArray(q.answer) ? q.answer : []).slice().sort();
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }
  if (q.type === 'fill') {
    const norm = v => String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, '');
    const accept = String(answerOf(q)).split('/').map(norm);
    return accept.indexOf(norm(answer)) > -1;
  }
  return String(answer == null ? '' : answer).trim() === String(answerOf(q)).trim();
}

function autoScore(paper, answers) {
  let objective = 0;
  let total = 0;
  const detail = (paper.rows || []).map(q => {
    total += q.score;
    if (q.type === 'subjective') return { qid: q.id, correct: null, score: null };
    const correct = isCorrect(q, answers ? answers[q.id] : '');
    if (correct) objective += q.score;
    return { qid: q.id, correct, score: correct ? q.score : 0 };
  });
  return { objective, total, detail };
}

function start(taskId, paperId, student) {
  const s = student || {};
  const list = read(KEY_S, []);
  let session = list.find(x => x.taskId === taskId && x.studentId === s.studentId && x.paperId === paperId);
  if (!session) {
    session = {
      id: newId('es'),
      taskId,
      paperId,
      studentId: s.studentId,
      studentName: s.studentName,
      answers: {},
      startedAt: Date.now(),
      submittedAt: 0,
      status: 'doing',
      objectiveScore: 0,
      subjectiveScore: 0,
      totalScore: null,
      detail: []
    };
    list.unshift(session);
    storage.write(KEY_S, list);
  }
  return Promise.resolve(session);
}

function getSession(id) {
  return Promise.resolve(read(KEY_S, []).find(x => x.id === id) || null);
}

function getMySession(taskId, studentId) {
  return Promise.resolve(read(KEY_S, []).find(x => x.taskId === taskId && x.studentId === studentId) || null);
}

function saveAnswer(sessionId, qid, value) {
  const list = read(KEY_S, []);
  const s = list.find(x => x.id === sessionId);
  if (!s || s.status !== 'doing') return Promise.reject(new Error('答题已结束'));
  s.answers = s.answers || {};
  s.answers[qid] = value;
  storage.write(KEY_S, list);
  return Promise.resolve(s);
}

function submit(sessionId) {
  const list = read(KEY_S, []);
  const s = list.find(x => x.id === sessionId);
  if (!s) return Promise.reject(new Error('答题记录不存在'));
  return getPaper(s.paperId).then(paper => {
    if (!paper) throw new Error('试卷不存在');
    const result = autoScore(paper, s.answers);
    s.status = 'submitted';
    s.submittedAt = Date.now();
    s.objectiveScore = result.objective;
    s.totalScore = result.objective;
    s.detail = result.detail;
    s.paperTitle = paper.title;
    s.totalPossible = result.total;
    storage.write(KEY_S, list);
    return s;
  });
}

function gradeSubjective(sessionId, scores, comments) {
  const list = read(KEY_S, []);
  const s = list.find(x => x.id === sessionId);
  if (!s) return Promise.reject(new Error('答题记录不存在'));
  return getPaper(s.paperId).then(paper => {
    if (!paper) throw new Error('试卷不存在');
    let subjective = 0;
    let pending = 0;
    (paper.rows || []).forEach(q => {
      if (q.type !== 'subjective') return;
      const sc = scores && scores[q.id] != null && scores[q.id] !== '' ? Number(scores[q.id]) : null;
      if (sc == null) pending++;
      else subjective += Math.max(0, Math.min(q.score, sc));
      const row = (s.detail || []).find(d => d.qid === q.id);
      if (row) {
        row.score = sc;
        row.correct = sc != null ? sc >= q.score * 0.6 : null;
        row.comment = (comments && comments[q.id]) || row.comment || '';
      }
    });
    s.subjectiveScore = subjective;
    s.totalScore = s.objectiveScore + subjective;
    s.status = pending ? 'submitted' : 'graded';
    s.gradedAt = pending ? 0 : Date.now();
    storage.write(KEY_S, list);
    return s;
  });
}

function listSessions(taskId) {
  return Promise.resolve(read(KEY_S, []).filter(s => s.taskId === taskId));
}

function stats(taskId) {
  return Promise.all([listSessions(taskId), taskId ? require('./task').getTask(taskId) : null]).then(res => {
    const subs = res[0].filter(s => s.status !== 'doing');
    const task = res[1];
    return getPaper(task && task.examPaperId).then(paper => {
      const totals = subs.map(s => Number(s.totalScore) || 0);
      const questionStats = [];
      if (paper) {
        (paper.rows || []).forEach(q => {
          if (q.type === 'subjective') return;
          let answered = 0;
          let correct = 0;
          subs.forEach(s => {
            const d = (s.detail || []).find(x => x.qid === q.id);
            if (!d) return;
            answered++;
            if (d.correct) correct++;
          });
          questionStats.push({
            id: q.id, stem: q.stem, typeText: q.typeText,
            answered, correct,
            rate: answered ? Math.round(correct / answered * 100) : 0
          });
        });
      }
      return {
        total: subs.length,
        graded: subs.filter(s => s.status === 'graded').length,
        pending: subs.filter(s => s.status === 'submitted').length,
        avg: totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length * 10) / 10 : 0,
        highest: totals.length ? Math.max.apply(null, totals) : 0,
        lowest: totals.length ? Math.min.apply(null, totals) : 0,
        questionStats,
        paperTitle: paper ? paper.title : ''
      };
    });
  });
}

function listRecords(taskId) {
  return listSessions(taskId).then(list => list.filter(s => s.status !== 'doing')
    .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0)));
}

module.exports = {
  TYPE_TEXT, listQuestions, addQuestion, removeQuestion, listPapers, getPaper, savePaper,
  start, getSession, getMySession, saveAnswer, submit, gradeSubjective, listSessions, listRecords, stats, isCorrect
};
