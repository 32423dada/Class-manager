// utils/services/task.js —— 任务与提交：先存本地，接后端时只改这一层
const storage = require('./storage');
const KEY_TASKS = 'tasks';
const KEY_SUBS = 'submissions';

const TYPE_TEXT = {
  homework: '作业',
  notice: '通知',
  checkin: '打卡',
  survey: '问卷',
  score: '成绩',
  exam: '测验'
};
const SCOPE_TEXT = { all: '全班', part: '部分学生', multi: '多班级', school: '全校' };
const STATUS_TEXT = { draft: '草稿', scheduled: '定时待发布', open: '进行中', closed: '已截止', withdrawn: '已撤回' };
const CHECKIN_MODE_TEXT = { daily: '每天', weekly: '每周', dates: '指定日期' };
const SCENES = [
  { id: 'market', name: '超市购物', subject: '数学', title: '超市购物小能手', content: '和家长一起逛超市，记录 3 件商品的价格并计算总价，拍下小票提交。' },
  { id: 'park', name: '公园观察', subject: '语文', title: '公园里的发现', content: '观察公园里的植物或小动物，用 5 句话写下你的发现，可配一张照片。' },
  { id: 'cook', name: '家庭劳动', subject: '综合', title: '今天我当家', content: '参与一次家庭劳动（做饭/整理/洗碗），记录过程和感受，提交文字或照片。' },
  { id: 'reading', name: '亲子阅读', subject: '语文', title: '亲子共读时光', content: '和家长共读一本书，摘录喜欢的句子并说说为什么喜欢。' }
];

const TEMPLATES = [
  { id: 'reading', name: '阅读打卡', type: 'checkin', title: '每日阅读打卡', content: '阅读 20 分钟，记录书名和页数。', subject: '语文' },
  { id: 'recite', name: '背诵任务', type: 'homework', title: '古诗背诵', content: '背诵并录制古诗，提交文字或语音。', subject: '语文' },
  { id: 'dictation', name: '听写练习', type: 'homework', title: '词语听写', content: '完成本单元词语听写，错题订正三遍。', subject: '语文' },
  { id: 'notice', name: '班级通知', type: 'notice', title: '班会通知', content: '本周五下午召开主题班会，请准时参加。', subject: '综合' },
  { id: 'notice-holiday', name: '放假通知', type: 'notice', title: '节假日放假安排', content: '根据学校安排，放假期间请家长做好安全监护，按时完成实践作业，返校当天正常上课。', subject: '综合' },
  { id: 'notice-meeting', name: '家长会通知', type: 'notice', title: '家长会邀请', content: '诚邀您参加本学期家长会，请提前十分钟到场签到，会议期间请将手机调至静音。', subject: '综合' },
  { id: 'notice-safety', name: '安全提醒', type: 'notice', title: '周末安全提醒', content: '请家长关注孩子出行、用电与网络安全，合理安排作息，如有特殊情况及时与老师联系。', subject: '综合' }
];

function newId(prefix) {
  return prefix + '-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
}

function rawTasks() {
  const arr = storage.read(KEY_TASKS, []);
  return Array.isArray(arr) ? arr : [];
}

function isVisible(t) {
  return !t.deleted && t.status !== 'draft' && t.status !== 'scheduled' && t.status !== 'withdrawn';
}

function deadlineTime(text) {
  if (!text) return 0;
  const raw = String(text).replace(/-/g, '/');
  // 只给日期时按当天 23:59:59 截止，和详情页显示口径保持一致
  const t = new Date(raw.length <= 10 ? raw + ' 23:59:59' : raw).getTime();
  return isNaN(t) ? 0 : t;
}

// 定时发布到点自动开闸：scheduled -> open（读列表/详情时顺带检查）
function publishDue() {
  const arr = rawTasks();
  let changed = false;
  const now = Date.now();
  arr.forEach(t => {
    if (t.status !== 'scheduled') return;
    const at = deadlineTime(t.scheduledAt || t.publishAt || '');
    if (at && at <= now) {
      t.status = 'open';
      changed = true;
    }
  });
  if (changed) saveTasks(arr);
  return changed;
}

function decorate(task) {
  return Object.assign({}, task, {
    typeText: TYPE_TEXT[task.type] || '任务',
    statusText: task.deleted ? '已删除' : (STATUS_TEXT[task.status] || '进行中'),
    deadlineText: task.deadline || '不限截止',
    scopeText: SCOPE_TEXT[task.scope] || '全班',
    attachments: task.attachments || [],
    contentHtml: task.contentHtml || '',
    checkinMode: task.checkinMode || 'daily',
    checkinModeText: CHECKIN_MODE_TEXT[task.checkinMode] || '每天',
    checkinWeekdays: task.checkinWeekdays || [1, 2, 3, 4, 5],
    checkinDates: task.checkinDates || [],
    checkinStart: task.checkinStart || '',
    checkinEnd: task.checkinEnd || '',
    checkinTheme: task.checkinTheme || '',
    checkinTasks: task.checkinTasks || [],
    checkinForm: task.checkinForm || [],
    allowMakeup: task.allowMakeup !== false,
    fullScore: Number(task.fullScore) || 100,
    examPaperId: task.examPaperId || '',
    needSubmit: task.needSubmit !== false,
    allowLate: !!task.allowLate,
    allowEdit: !!task.allowEdit,
    pinned: !!task.pinned,
    answer: task.answer || '',
    collect: task.collect || null,
    collectKind: (task.collect && task.collect.kind) || (task.type === 'survey' ? 'questionnaire' : '')
  });
}

function saveTasks(arr) {
  storage.write(KEY_TASKS, arr);
}

function listTasks(filter) {
  publishDue();
  const f = filter || {};
  let arr = f.all ? rawTasks() : rawTasks().filter(isVisible);
  if (f.classId) arr = arr.filter(t => t.classId === f.classId);
  if (f.type) arr = arr.filter(t => t.type === f.type);
  if (f.status) arr = arr.filter(t => t.status === f.status);
  arr.sort((a, b) => {
    if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
  return Promise.resolve(arr.map(decorate));
}

function create(payload) {
  const p = payload || {};
  if (!p.title) return Promise.reject(new Error('请填写标题'));
  let status = p.status || 'open';
  const schedule = deadlineTime(p.scheduledAt);
  if (status === 'open' && schedule > Date.now()) status = 'scheduled';
  const task = {
    id: newId('task'),
    classId: p.classId || '',
    type: p.type || 'homework',
    title: p.title,
    content: p.content || '',
    contentHtml: p.contentHtml || '',
    subject: p.subject || '',
    checkinMode: p.checkinMode || 'daily',
    checkinWeekdays: p.checkinWeekdays || [1, 2, 3, 4, 5],
    checkinDates: p.checkinDates || [],
    checkinStart: p.checkinStart || '',
    checkinEnd: p.checkinEnd || '',
    checkinTheme: p.checkinTheme || '',
    checkinTasks: p.checkinTasks || [],
    checkinForm: p.checkinForm || [],
    allowMakeup: p.allowMakeup !== false,
    fullScore: Number(p.fullScore) || 100,
    examPaperId: p.examPaperId || '',
    deadline: p.deadline || '',
    scheduledAt: p.scheduledAt || '',
    scope: p.scope || 'all',
    targets: p.targets || [],
    attachments: p.attachments || [],
    needSubmit: p.needSubmit !== false,
    allowLate: !!p.allowLate,
    allowEdit: !!p.allowEdit,
    answer: p.answer || '',
    collect: p.collect || null,
    template: p.template || '',
    creatorName: p.creatorName || '',
    createdAt: Date.now(),
    status,
    pinned: false,
    deleted: false,
    remindedAt: 0
  };
  const arr = rawTasks();
  arr.unshift(task);
  saveTasks(arr);
  return Promise.resolve(decorate(task));
}

function saveDraft(payload) {
  return create(Object.assign({}, payload || {}, { status: 'draft' }));
}

function getTask(id) {
  publishDue();
  const task = rawTasks().find(t => t.id === id) || null;
  return Promise.resolve(task ? decorate(task) : null);
}

function getRawTask(id) {
  publishDue();
  return rawTasks().find(t => t.id === id) || null;
}

function updateTask(id, patch) {
  if (!id) return Promise.reject(new Error('缺少任务'));
  let found = null;
  const arr = rawTasks().map(t => {
    if (t.id !== id) return t;
    found = Object.assign({}, t, patch || {});
    return found;
  });
  if (!found) return Promise.reject(new Error('任务不存在'));
  saveTasks(arr);
  return Promise.resolve(decorate(found));
}

function publishDraft(id, patch) {
  return updateTask(id, Object.assign({}, patch || {}, { status: 'open' }));
}

function setPinned(id, pinned) {
  return updateTask(id, { pinned: !!pinned });
}

function withdrawTask(id) {
  return updateTask(id, { status: 'withdrawn' });
}

// 删除先进回收站；恢复与彻底删除都从同一处取
function removeTask(id) {
  return updateTask(id, { deleted: true, deletedAt: Date.now() });
}

function restoreTask(id) {
  return updateTask(id, { deleted: false, deletedAt: 0 });
}

function permanentRemove(id) {
  saveTasks(rawTasks().filter(t => t.id !== id));
  const subs = storage.read(KEY_SUBS, []);
  storage.write(KEY_SUBS, subs.filter(s => s.taskId !== id));
  return Promise.resolve(true);
}

function listDrafts() {
  return listTasks({ all: true, status: 'draft' });
}

function listScheduled() {
  return listTasks({ all: true, status: 'scheduled' });
}

function listRecycle() {
  return Promise.resolve(rawTasks().filter(t => t.deleted).map(decorate));
}

function listSubmissions(taskId) {
  const subs = storage.read(KEY_SUBS, []);
  return Promise.resolve(taskId ? subs.filter(s => s.taskId === taskId) : subs);
}

// 提交：同一学生对同一任务只保留一条；按任务开关校验截止时间与改稿
function submit(taskId, payload) {
  const p = payload || {};
  if (!p.studentName) return Promise.reject(new Error('请先添加学生档案'));
  const task = getRawTask(taskId);
  if (task && task.status !== 'open') return Promise.reject(new Error('任务未发布或已截止'));
  const due = task ? deadlineTime(task.deadline) : 0;
  if (due && due < Date.now() && !(task && task.allowLate)) return Promise.reject(new Error('已过截止时间，不能提交'));
  const subs = storage.read(KEY_SUBS, []);
  let item = subs.find(s => s.taskId === taskId && s.studentId === (p.studentId || ''));
  const returned = !!item && item.status === 'returned';
  if (item && task && !task.allowEdit && !returned) return Promise.reject(new Error('该任务不允许修改后重新提交'));
  if (!item) {
    item = { id: newId('sub'), taskId, studentId: p.studentId || '', createdAt: Date.now() };
    subs.push(item);
  }
  Object.assign(item, {
    studentName: p.studentName,
    content: p.content || '',
    images: p.images || [],
    videos: p.videos || [],
    audios: p.audios || [],
    files: p.files || [],
    signature: p.signature || '',
    status: returned ? 'corrected' : 'submitted',
    score: returned ? null : (item.score == null ? null : item.score),
    comment: returned ? '' : (item.comment || ''),
    isExcellent: returned ? false : !!item.isExcellent,
    submittedAt: Date.now(),
    correctedAt: returned ? Date.now() : 0
  });
  storage.write(KEY_SUBS, subs);
  return Promise.resolve(item);
}

function grade(submissionId, patch) {
  const p = patch || {};
  const subs = storage.read(KEY_SUBS, []);
  const item = subs.find(s => s.id === submissionId);
  if (!item) return Promise.reject(new Error('提交记录不存在'));
  let score = p.score;
  const dimensions = p.dimensions || null;
  if (dimensions && (score === '' || score == null)) {
    // 只统计真正填了数字的维度，空串不能当 0 分参与平均
    const values = Object.keys(dimensions)
      .map(k => dimensions[k])
      .filter(v => v !== '' && v !== null && v !== undefined && !isNaN(Number(v)))
      .map(Number);
    if (values.length) score = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  }
  const hasScore = score !== '' && score !== null && score !== undefined;
  const hasComment = !!(p.comment || '').trim();
  if (!hasScore && !hasComment && !dimensions) {
    return Promise.reject(new Error('请填写分数或评语'));
  }
  Object.assign(item, {
    status: p.status === 'returned' ? 'returned' : 'graded',
    score: hasScore ? Number(score) : null,
    comment: p.comment || '',
    dimensions: dimensions || null,
    voiceComment: p.voiceComment || '',
    annotation: p.annotation || item.annotation || '',
    isExcellent: p.status === 'returned' ? false : !!p.isExcellent,
    gradedAt: Date.now()
  });
  storage.write(KEY_SUBS, subs);
  return Promise.resolve(item);
}

function updateSubmission(id, patch) {
  if (!id) return Promise.reject(new Error('缺少提交记录'));
  const subs = storage.read(KEY_SUBS, []);
  const item = subs.find(s => s.id === id);
  if (!item) return Promise.reject(new Error('提交记录不存在'));
  Object.assign(item, patch || {});
  storage.write(KEY_SUBS, subs);
  return Promise.resolve(item);
}

function addPraise(id) {
  return updateSubmission(id, { praise: (getSubmission(id).praise || 0) + 1 });
}

function getSubmission(id) {
  return storage.read(KEY_SUBS, []).find(s => s.id === id) || {};
}

function listExcellent() {
  const tasks = rawTasks();
  const names = {};
  tasks.forEach(t => { names[t.id] = t.title; });
  return Promise.resolve(storage.read(KEY_SUBS, [])
    .filter(s => s.isExcellent)
    .map(s => Object.assign({}, s, {
      taskTitle: names[s.taskId] || '任务',
      praise: s.praise || 0
    }))
    .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0)));
}

function stats(taskId) {
  return listSubmissions(taskId).then(subs => ({
    submitted: subs.length,
    graded: subs.filter(s => s.status === 'graded').length,
    excellent: subs.filter(s => s.isExcellent).length,
    returned: subs.filter(s => s.status === 'returned').length,
    corrected: subs.filter(s => s.status === 'corrected').length
  }));
}

function markReminded(taskId) {
  return updateTask(taskId, { remindedAt: Date.now() });
}

// 作业周报：近 7 天任务与提交汇总
function weeklyReport(classId, studentCount) {
  const since = Date.now() - 7 * 86400 * 1000;
  const tasks = rawTasks().filter(t =>
    isVisible(t) && (!classId || t.classId === classId) && (t.createdAt || 0) >= since
  );
  return Promise.all(tasks.map(t => stats(t.id).then(s => Object.assign({}, decorate(t), s)))).then(rows => {
    const byType = {};
    rows.forEach(r => {
      byType[r.typeText] = (byType[r.typeText] || 0) + 1;
    });
    return {
      rows,
      taskCount: rows.length,
      submitted: rows.reduce((n, r) => n + r.submitted, 0),
      graded: rows.reduce((n, r) => n + r.graded, 0),
      excellent: rows.reduce((n, r) => n + r.excellent, 0),
      studentCount: Number(studentCount) || 0
    };
  });
}

function csvCell(v) {
  const s = String(v == null ? '' : v).replace(/"/g, '""');
  return '"' + s + '"';
}

// 导出完成明细（可用 Excel 直接打开），签名文件路径单独一列
function exportSubmissions(taskId) {
  const task = getRawTask(taskId);
  return listSubmissions(taskId).then(subs => {
    const statusText = { submitted: '待批', graded: '已批', returned: '已打回', corrected: '已订正' };
    const lines = ['学生姓名,提交内容,状态,得分,评语,签名图片,维度评分,语音点评,圈画批注,提交时间'];
    subs.forEach(s => lines.push([
      csvCell(s.studentName),
      csvCell(s.content),
      csvCell(statusText[s.status] || '待批'),
      csvCell(s.score == null ? '' : s.score),
      csvCell(s.comment),
      csvCell(s.signature || ''),
      csvCell(s.dimensions ? JSON.stringify(s.dimensions) : ''),
      csvCell(s.voiceComment || ''),
      csvCell(s.annotation || ''),
      csvCell(s.submittedAt ? new Date(s.submittedAt).toLocaleString('zh-CN') : '')
    ].join(',')));
    return { title: task ? task.title : '任务明细', csv: lines.join('\r\n') };
  });
}

function getTemplates() {
  return Promise.resolve(TEMPLATES.slice());
}

function getScenes() {
  return Promise.resolve(SCENES.slice());
}

module.exports = {
  TYPE_TEXT, SCOPE_TEXT, STATUS_TEXT, CHECKIN_MODE_TEXT, TEMPLATES, SCENES,
  listTasks, create, saveDraft, getTask, updateTask, publishDraft,
  setPinned, withdrawTask, removeTask, restoreTask, permanentRemove,
  listDrafts, listScheduled, listRecycle, listSubmissions, submit, grade,
  updateSubmission, getSubmission, listExcellent, addPraise, stats,
  markReminded, weeklyReport, exportSubmissions, getTemplates, getScenes
};
try { require('./remote').applyTask(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
