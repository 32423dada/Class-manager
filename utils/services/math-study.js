const storage = require('./storage');

const WRONG_KEY = 'math_study_wrong_v1';
const HISTORY_KEY = 'math_study_history_v1';
const MAX_RECORDS = 100;

let session = null;

const GRADES = [
  { key: 'g1', name: '一年级', desc: '100以内加减法' },
  { key: 'g2', name: '二年级', desc: '表内乘除法' },
  { key: 'g3', name: '三年级', desc: '两位数乘除' },
  { key: 'g4', name: '四年级', desc: '四则混合运算' }
];

const MODES = [
  { key: 'oral', name: '口算练习', desc: '快速作答，提升计算速度' },
  { key: 'book', name: '教材同步', desc: '按年级知识点巩固练习' }
];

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

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getGradeName(key) {
  const grade = GRADES.find(item => item.key === key);
  return grade ? grade.name : '一年级';
}

function getModeName(key) {
  const mode = MODES.find(item => item.key === key);
  return mode ? mode.name : '口算练习';
}

function makeQuestion(index, grade, mode) {
  let expression = '';
  let answer = 0;
  let topic = '';

  if (grade === 'g1') {
    const a = randInt(10, 80);
    const b = randInt(1, 100 - a);
    if (index % 2 === 0) {
      expression = a + ' + ' + b;
      answer = a + b;
      topic = '两位数加法';
    } else {
      expression = (a + b) + ' - ' + b;
      answer = a;
      topic = '两位数减法';
    }
  } else if (grade === 'g2') {
    if (index % 2 === 0) {
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      expression = a + ' × ' + b;
      answer = a * b;
      topic = '表内乘法';
    } else {
      const b = randInt(2, 9);
      const answerValue = randInt(2, 9);
      expression = (b * answerValue) + ' ÷ ' + b;
      answer = answerValue;
      topic = '表内除法';
    }
  } else if (grade === 'g3') {
    if (index % 2 === 0) {
      const a = randInt(12, 49);
      const b = randInt(2, 9);
      expression = a + ' × ' + b;
      answer = a * b;
      topic = '两位数乘一位数';
    } else {
      const b = randInt(2, 9);
      const answerValue = randInt(12, 49);
      expression = (b * answerValue) + ' ÷ ' + b;
      answer = answerValue;
      topic = '两位数除以一位数';
    }
  } else {
    const a = randInt(6, 20);
    const b = randInt(2, 9);
    const c = randInt(10, 60);
    expression = a + ' × ' + b + ' + ' + c;
    answer = a * b + c;
    topic = '乘加混合运算';
  }

  return {
    id: 'q_' + index + '_' + Math.floor(Math.random() * 100000),
    expression,
    answer,
    topic: mode === 'book' ? '同步练习 · ' + topic : topic
  };
}

function generateQuestions(grade, mode, count) {
  const total = count || 10;
  const result = [];
  for (let i = 0; i < total; i++) {
    result.push(makeQuestion(i, grade, mode));
  }
  return result;
}

function checkAnswers(items) {
  return (items || []).map(item => {
    const userAnswer = String(item.userAnswer === undefined || item.userAnswer === null ? '' : item.userAnswer).trim();
    const correctAnswer = String(item.answer === undefined || item.answer === null ? '' : item.answer).trim();
    const isCorrect = userAnswer !== '' && userAnswer === correctAnswer;
    return Object.assign({}, item, {
      userAnswer,
      correctAnswer,
      status: isCorrect ? 'correct' : 'wrong',
      statusText: isCorrect ? '正确' : '错误'
    });
  });
}

function summarize(items) {
  const total = (items || []).length;
  const correct = (items || []).filter(item => item.status === 'correct').length;
  const wrong = total - correct;
  return {
    total,
    correct,
    wrong,
    accuracy: total ? Math.round(correct * 100 / total) : 0
  };
}

function startSession(grade, mode, questions) {
  const createdAt = Date.now();
  session = {
    id: 'study_' + createdAt + '_' + Math.floor(Math.random() * 10000),
    grade,
    mode,
    questions: questions || [],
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

function readList(key) {
  const value = storage.read(key, []);
  return Array.isArray(value) ? value : [];
}

function writeList(key, list) {
  storage.write(key, list.slice(0, MAX_RECORDS));
}

function saveResult(items) {
  if (!session) return { total: 0, correct: 0, wrong: 0, accuracy: 0, savedWrong: 0 };

  const checked = checkAnswers(items);
  const summary = summarize(checked);
  const currentIds = {};
  (session.questions || []).forEach(item => { currentIds[item.id] = true; });

  const wrongList = readList(WRONG_KEY).filter(item => !currentIds[item.questionId]);
  const byId = {};
  wrongList.forEach(item => { byId[item.wrongId] = item; });

  checked.filter(item => item.status === 'wrong').forEach(item => {
    const wrongId = session.id + '_' + item.id;
    byId[wrongId] = {
      wrongId,
      questionId: item.id,
      expression: item.expression,
      userAnswer: item.userAnswer,
      correctAnswer: item.correctAnswer,
      topic: item.topic,
      grade: session.grade,
      mode: session.mode,
      createdAt: session.createdAt,
      timeText: session.timeText
    };
  });

  writeList(WRONG_KEY, Object.keys(byId).map(id => byId[id]));

  const history = readList(HISTORY_KEY);
  history.unshift({
    id: session.id,
    grade: session.grade,
    mode: session.mode,
    total: summary.total,
    correct: summary.correct,
    wrong: summary.wrong,
    accuracy: summary.accuracy,
    createdAt: session.createdAt,
    timeText: session.timeText
  });
  writeList(HISTORY_KEY, history);
  clearSession();

  return Object.assign({}, summary, { savedWrong: summary.wrong });
}

function getWrongList() {
  return readList(WRONG_KEY).sort((a, b) => b.createdAt - a.createdAt);
}

function removeWrong(wrongId) {
  writeList(WRONG_KEY, readList(WRONG_KEY).filter(item => item.wrongId !== wrongId));
}

function clearWrong() {
  writeList(WRONG_KEY, []);
}

function getHistory() {
  return readList(HISTORY_KEY).sort((a, b) => b.createdAt - a.createdAt);
}

function getStats() {
  const stats = getHistory().reduce((result, item) => {
    result.checks += 1;
    result.total += Number(item.total) || 0;
    result.correct += Number(item.correct) || 0;
    result.wrong += Number(item.wrong) || 0;
    return result;
  }, { checks: 0, total: 0, correct: 0, wrong: 0, accuracy: 0 });

  stats.accuracy = stats.total ? Math.round(stats.correct * 100 / stats.total) : 0;
  return stats;
}

module.exports = {
  GRADES,
  MODES,
  getGradeName,
  getModeName,
  generateQuestions,
  checkAnswers,
  summarize,
  startSession,
  setSession,
  getSession,
  clearSession,
  saveResult,
  getWrongList,
  removeWrong,
  clearWrong,
  getHistory,
  getStats
};
