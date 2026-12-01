const storage = require('./storage');

const WRONG_KEY = 'mental_math_wrong_v1';
const HISTORY_KEY = 'mental_math_history_v1';
const MAX_RECORDS = 200;

let session = null;

const MOCK_TEMPLATE = [
  { expression: '36 + 27', answer: '63', correctAnswer: '63' },
  { expression: '84 - 19', answer: '75', correctAnswer: '65' },
  { expression: '7 × 8', answer: '54', correctAnswer: '56' },
  { expression: '45 ÷ 5', answer: '9', correctAnswer: '9' },
  { expression: '56 + 38', answer: '84', correctAnswer: '94' }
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

function recognize(imagePath) {
  return new Promise(resolve => {
    setTimeout(() => {
      const recognizedAt = Date.now();
      const prefix = String(recognizedAt) + '_' + Math.floor(Math.random() * 10000);
      resolve({
        imagePath: imagePath,
        recognizedAt: recognizedAt,
        timeText: formatTime(recognizedAt),
        items: MOCK_TEMPLATE.map((item, index) => Object.assign({}, item, {
          id: prefix + '_' + index
        }))
      });
    }, 650);
  });
}

function checkAnswers(items) {
  return (items || []).map(item => {
    const answer = String(item.answer === undefined || item.answer === null ? '' : item.answer).trim();
    const correct = String(item.correctAnswer === undefined || item.correctAnswer === null ? '' : item.correctAnswer).trim();
    const isCorrect = answer !== '' && answer === correct;
    return Object.assign({}, item, {
      answer: answer,
      status: isCorrect ? 'correct' : 'wrong',
      statusText: isCorrect ? '正确' : '错误'
    });
  });
}

function summarize(items) {
  const total = (items || []).length;
  const correct = (items || []).filter(item => item.status === 'correct').length;
  const wrong = total - correct;
  const accuracy = total ? Math.round(correct * 100 / total) : 0;
  return { total, correct, wrong, accuracy };
}

function setSession(result) {
  session = result;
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
  return storage.write(key, list.slice(0, MAX_RECORDS));
}

function getWrongList() {
  return readList(WRONG_KEY).sort((a, b) => b.recognizedAt - a.recognizedAt);
}

function saveResult(result, items) {
  if (!result) return { total: 0, correct: 0, wrong: 0, accuracy: 0, savedWrong: 0 };

  const checked = checkAnswers(items);
  const summary = summarize(checked);
  const wrongItems = checked.filter(item => item.status === 'wrong');
  const currentIds = {};
  (result.items || checked).forEach(item => { currentIds[item.id] = true; });
  const wrongList = readList(WRONG_KEY).filter(item => !currentIds[item.id]);
  const byId = {};

  wrongList.forEach(item => { byId[item.id] = item; });
  wrongItems.forEach(item => {
    byId[item.id] = {
      id: item.id,
      expression: item.expression,
      answer: item.answer,
      correctAnswer: item.correctAnswer,
      recognizedAt: result.recognizedAt,
      timeText: result.timeText || formatTime(result.recognizedAt),
      imagePath: result.imagePath
    };
  });

  writeList(WRONG_KEY, Object.keys(byId).map(id => byId[id]));

  const history = readList(HISTORY_KEY);
  history.unshift({
    id: 'h_' + result.recognizedAt + '_' + Math.floor(Math.random() * 10000),
    recognizedAt: result.recognizedAt,
    timeText: result.timeText || formatTime(result.recognizedAt),
    total: summary.total,
    correct: summary.correct,
    wrong: summary.wrong,
    accuracy: summary.accuracy
  });
  writeList(HISTORY_KEY, history);
  clearSession();

  return Object.assign({}, summary, { savedWrong: wrongItems.length });
}

function removeWrong(id) {
  writeList(WRONG_KEY, readList(WRONG_KEY).filter(item => item.id !== id));
}

function clearWrong() {
  writeList(WRONG_KEY, []);
}

function getHistory() {
  return readList(HISTORY_KEY).sort((a, b) => b.recognizedAt - a.recognizedAt);
}

function getStats() {
  const history = getHistory();
  const stats = history.reduce((result, item) => {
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
  recognize,
  checkAnswers,
  summarize,
  setSession,
  getSession,
  clearSession,
  getWrongList,
  saveResult,
  removeWrong,
  clearWrong,
  getHistory,
  getStats
};
