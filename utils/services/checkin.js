// utils/services/checkin.js —— 打卡：周期、日历、连续天数、补卡、统计
const storage = require('./storage');
const taskService = require('./task');

const KEY = 'checkin_records';

function pad(n) { return n < 10 ? '0' + n : String(n); }
function dateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function parseDate(s) {
  const p = String(s || '').split('-').map(Number);
  return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
}
function addDays(s, n) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return dateStr(d);
}
function today() { return dateStr(new Date()); }
function monthStart(month) { return month + '-01'; }
function monthEnd(month) {
  const p = month.split('-').map(Number);
  return dateStr(new Date(p[0], p[1], 0));
}

function readAll() {
  const data = storage.read(KEY, []);
  return Array.isArray(data) ? data : [];
}

function isRequired(task, date) {
  if (!task || !date) return false;
  const start = task.checkinStart || (task.createdAt ? dateStr(new Date(task.createdAt)) : today());
  const end = task.checkinEnd || addDays(start, 30);
  if (date < start || date > end) return false;
  const mode = task.checkinMode || 'daily';
  if (mode === 'weekly') {
    const weekdays = task.checkinWeekdays || [1, 2, 3, 4, 5];
    return weekdays.indexOf(parseDate(date).getDay()) > -1;
  }
  if (mode === 'dates') return (task.checkinDates || []).indexOf(date) > -1;
  return true;
}

function requiredDates(task, from, to) {
  const start = task.checkinStart || (task.createdAt ? dateStr(new Date(task.createdAt)) : today());
  const end = task.checkinEnd || addDays(start, 30);
  let a = from < start ? start : from;
  const b = to > end ? end : to;
  const list = [];
  let guard = 0;
  while (a <= b && guard < 400) {
    if (isRequired(task, a)) list.push(a);
    a = addDays(a, 1);
    guard++;
  }
  return list;
}

function list(taskId, studentId) {
  return Promise.resolve(readAll().filter(r =>
    r.taskId === taskId && (!studentId || r.studentId === studentId)
  ));
}

function find(taskId, studentId, date) {
  return readAll().find(r => r.taskId === taskId && r.studentId === studentId && r.date === date) || null;
}

function save(taskId, payload) {
  const p = payload || {};
  return taskService.getTask(taskId).then(task => {
    if (!task) throw new Error('打卡任务不存在');
    if (!p.studentId) throw new Error('缺少打卡人');
    const date = p.date || today();
    if (date > today()) throw new Error('不能提前打卡');
    if (!isRequired(task, date)) throw new Error('该日期不在打卡周期内');
    const all = readAll();
    const idx = all.findIndex(r => r.taskId === taskId && r.studentId === p.studentId && r.date === date);
    const record = {
      id: idx > -1 ? all[idx].id : 'ck-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      taskId,
      studentId: p.studentId,
      studentName: p.studentName || '',
      date,
      content: p.content || '',
      images: p.images || [],
      videos: p.videos || [],
      audios: p.audios || [],
      formData: p.formData || {},
      tasksDone: p.tasksDone || [],
      makeup: date < today(),
      createdAt: Date.now()
    };
    if (idx > -1) all[idx] = record; else all.unshift(record);
    storage.write(KEY, all);
    return record;
  });
}

function calendar(taskId, studentId, month) {
  const m = month || today().slice(0, 7);
  const end = monthEnd(m);
  const start = monthStart(m);
  return taskService.getTask(taskId).then(task => {
    const records = readAll().filter(r => r.taskId === taskId && r.studentId === studentId);
    const days = [];
    let date = start;
    while (date <= end) {
      const rec = records.find(r => r.date === date);
      const required = isRequired(task, date);
      let status = 'off';
      if (required) {
        if (rec) status = rec.makeup ? 'makeup' : 'done';
        else if (date > today()) status = 'future';
        else if (date === today()) status = 'today';
        else status = 'missed';
      }
      days.push({ date, day: Number(date.slice(-2)), required, done: !!rec, status });
      date = addDays(date, 1);
    }
    return days;
  });
}

function streakOf(records) {
  if (!records || !records.length) return 0;
  const set = {};
  records.forEach(r => { set[r.date] = true; });
  let cursor = today();
  if (!set[cursor]) cursor = addDays(cursor, -1);
  let n = 0;
  while (set[cursor] && n < 400) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

function streak(taskId, studentId) {
  return list(taskId, studentId).then(records => streakOf(records));
}

function stats(taskId, members) {
  return taskService.getTask(taskId).then(task => {
    if (!task) throw new Error('打卡任务不存在');
    const names = (members || []).map(m => typeof m === 'string' ? m : (m.studentName || m.name)).filter(Boolean);
    const unique = [];
    names.forEach(n => { if (unique.indexOf(n) < 0) unique.push(n); });
    const records = readAll().filter(r => r.taskId === taskId);
    const required = requiredDates(task, task.checkinStart || today(), today() < (task.checkinEnd || today()) ? today() : (task.checkinEnd || today()));
    const rows = unique.map(name => {
      const mine = records.filter(r => r.studentName === name);
      const done = mine.length;
      const rate = required.length ? Math.min(100, Math.round(done / required.length * 100)) : 0;
      const last = mine.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
      return {
        name,
        done,
        required: required.length,
        rate,
        streak: streakOf(mine),
        lastDate: last ? last.date : '',
        makeup: mine.filter(r => r.makeup).length
      };
    });
    const participants = rows.filter(r => r.done > 0).length;
    const totalDone = records.length;
    const avgRate = rows.length ? Math.round(rows.reduce((s, r) => s + r.rate, 0) / rows.length) : 0;
    return {
      rows,
      studentCount: rows.length,
      participants,
      totalDone,
      avgRate,
      requiredCount: required.length,
      start: task.checkinStart || '',
      end: task.checkinEnd || ''
    };
  });
}

function exportCsv(taskId) {
  return taskService.getTask(taskId).then(task => {
    const records = readAll().filter(r => r.taskId === taskId)
      .sort((a, b) => a.date.localeCompare(b.date) || String(a.studentName).localeCompare(String(b.studentName)));
    const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = ['学生姓名,日期,打卡内容,图片,视频,录音,表单内容,完成小任务,补卡,提交时间'];
    records.forEach(r => lines.push([
      esc(r.studentName), esc(r.date), esc(r.content),
      esc((r.images || []).join(' ')), esc((r.videos || []).join(' ')), esc((r.audios || []).join(' ')),
      esc(JSON.stringify(r.formData || {})), esc((r.tasksDone || []).join('/')),
      esc(r.makeup ? '是' : '否'),
      esc(new Date(r.createdAt).toLocaleString('zh-CN'))
    ].join(',')));
    return { title: task ? task.title + ' 打卡明细' : '打卡明细', csv: lines.join('\r\n') };
  });
}

module.exports = { today, isRequired, requiredDates, list, find, save, calendar, streak, streakOf, stats, exportCsv };
try { require('./remote').applyCheckin(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
