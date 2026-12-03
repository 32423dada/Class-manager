// utils/services/score.js —— 成绩：录入、私密查看、成绩单、分析、导出
const storage = require('./storage');
const taskService = require('./task');

const KEY = 'score_records';

function readAll() {
  const v = storage.read(KEY, []);
  return Array.isArray(v) ? v : [];
}

function saveScores(taskId, rows) {
  if (!taskId) return Promise.reject(new Error('缺少成绩任务'));
  const list = readAll();
  (rows || []).forEach(r => {
    if (!r || (!r.studentName && !r.studentId)) return;
    // 有 studentId 才按 id 匹配；否则按姓名匹配，避免 '' === '' 把所有人当成同一条
    const idx = list.findIndex(x => x.taskId === taskId && (
      (r.studentId && x.studentId === r.studentId) ||
      (!r.studentId && x.studentName === r.studentName)
    ));
    const item = {
      id: idx > -1 ? list[idx].id : 'sc-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      taskId,
      studentId: r.studentId || '',
      studentName: r.studentName,
      score: r.score === '' || r.score == null ? null : Number(r.score),
      comment: r.comment || '',
      updatedAt: Date.now()
    };
    if (idx > -1) list[idx] = item; else list.unshift(item);
  });
  storage.write(KEY, list);
  return Promise.resolve(true);
}

function list(taskId) {
  return Promise.resolve(readAll().filter(r => r.taskId === taskId));
}

function getMy(taskId, studentId, studentName) {
  return Promise.resolve(readAll().find(r =>
    r.taskId === taskId && ((studentId && r.studentId === studentId) || r.studentName === studentName)
  ) || null);
}

function analysis(taskId) {
  return taskService.getTask(taskId).then(task => {
    if (!task) throw new Error('成绩任务不存在');
    const full = Number(task.fullScore) || 100;
    const rows = readAll().filter(r => r.taskId === taskId && r.score != null);
    const scores = rows.map(r => Number(r.score));
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) / 10 : 0;
    const excellent = scores.filter(s => s >= full * 0.85).length;
    const pass = scores.filter(s => s >= full * 0.6).length;
    const buckets = [
      { label: '90% 以上', min: 0.9, count: 0 },
      { label: '80% - 89%', min: 0.8, max: 0.9, count: 0 },
      { label: '70% - 79%', min: 0.7, max: 0.8, count: 0 },
      { label: '60% - 69%', min: 0.6, max: 0.7, count: 0 },
      { label: '60% 以下', max: 0.6, count: 0 }
    ];
    scores.forEach(s => {
      const p = s / full;
      const b = buckets.find(x => (x.min == null || p >= x.min) && (x.max == null || p < x.max));
      if (b) b.count++;
    });
    return {
      task,
      fullScore: full,
      count: scores.length,
      avg,
      max: scores.length ? Math.max.apply(null, scores) : 0,
      min: scores.length ? Math.min.apply(null, scores) : 0,
      excellentRate: scores.length ? Math.round(excellent / scores.length * 100) : 0,
      passRate: scores.length ? Math.round(pass / scores.length * 100) : 0,
      buckets
    };
  });
}

function report(classId) {
  return taskService.listTasks(classId ? { classId } : {}).then(tasks => {
    const scoreTasks = tasks.filter(t => t.type === 'score' && !t.deleted)
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    const records = readAll();
    const names = [];
    scoreTasks.forEach(t => records.filter(r => r.taskId === t.id).forEach(r => {
      if (r.studentName && names.indexOf(r.studentName) < 0) names.push(r.studentName);
    }));
    const subjects = scoreTasks.map(t => ({
      id: t.id, title: t.title, subject: t.subject || '综合',
      fullScore: Number(t.fullScore) || 100, date: t.deadline || ''
    }));
    const rows = names.map(name => {
      let total = 0;
      let has = 0;
      let comment = '';
      const scores = scoreTasks.map(t => {
        const r = records.find(x => x.taskId === t.id && x.studentName === name);
        if (r && r.score != null) { total += Number(r.score); has++; }
        if (r && r.comment) comment = r.comment;
        return {
          taskId: t.id,
          title: t.title,
          subject: t.subject || '综合',
          score: r && r.score != null ? Number(r.score) : null,
          fullScore: Number(t.fullScore) || 100
        };
      });
      return { name, scores, total, hasScore: has, comment };
    }).filter(r => r.hasScore > 0).sort((a, b) => b.total - a.total);
    rows.forEach((r, i) => {
      const prev = rows[i - 1];
      r.rank = prev && prev.total === r.total ? prev.rank : i + 1;
    });
    return { subjects, rows, studentCount: rows.length };
  });
}

function trend(classId) {
  return taskService.listTasks(classId ? { classId } : {}).then(tasks => {
    const scoreTasks = tasks.filter(t => t.type === 'score' && !t.deleted)
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return scoreTasks.map(t => {
      const rows = readAll().filter(r => r.taskId === t.id && r.score != null);
      const full = Number(t.fullScore) || 100;
      const avg = rows.length ? rows.reduce((s, r) => s + Number(r.score), 0) / rows.length : 0;
      return {
        id: t.id, title: t.title, subject: t.subject || '综合', fullScore: full,
        count: rows.length,
        avg: Math.round(avg * 10) / 10,
        rate: Math.round(avg / full * 100)
      };
    });
  });
}

function exportTaskCsv(taskId) {
  return taskService.getTask(taskId).then(task => {
    const rows = readAll().filter(r => r.taskId === taskId)
      .sort((a, b) => (b.score || 0) - (a.score || 0));
    const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = ['学生姓名,分数,满分,教师评语,更新时间'];
    rows.forEach(r => lines.push([
      esc(r.studentName), esc(r.score == null ? '' : r.score),
      esc(task ? (task.fullScore || 100) : 100), esc(r.comment),
      esc(new Date(r.updatedAt).toLocaleString('zh-CN'))
    ].join(',')));
    return { title: (task ? task.title : '成绩') + '-成绩明细', csv: lines.join('\r\n') };
  });
}

function exportReportCsv(classId) {
  return report(classId).then(data => {
    const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const head = ['学生', ...data.subjects.map(s => s.subject + '(' + s.fullScore + ')'), '总分', '排名', '评语'];
    const lines = [head.join(',')];
    data.rows.forEach(r => lines.push([
      esc(r.name), ...r.scores.map(s => esc(s.score == null ? '' : s.score)),
      esc(r.total), esc(r.rank), esc(r.comment)
    ].join(',')));
    return { title: '班级成绩单', csv: lines.join('\r\n') };
  });
}

module.exports = { saveScores, list, getMy, analysis, report, trend, exportTaskCsv, exportReportCsv };
try { require('./remote').applyScore(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
