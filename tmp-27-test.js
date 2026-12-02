const assert = require('assert');
const store = {};
const navs = [];
const toasts = [];
global.wx = {
  getStorageInfoSync: () => ({ keys: Object.keys(store), currentSize: 123 }),
  getStorageSync: k => store[k],
  setStorageSync: (k, v) => { store[k] = v; },
  removeStorageSync: k => { delete store[k]; },
  getSystemInfoSync: () => ({ pixelRatio: 1, platform: 'android', statusBarHeight: 20, windowWidth: 375 }),
  showToast: o => toasts.push(o.title),
  showModal: o => { if (o.success) o.success({ confirm: true, content: '' }); },
  navigateTo: o => navs.push('navigate:' + o.url),
  redirectTo: o => navs.push('redirect:' + o.url),
  navigateBack: () => navs.push('back'),
  setClipboardData: o => { if (o.success) o.success(); },
  setTabBarBadge: () => {},
  removeTabBarBadge: () => {},
  createSelectorQuery: () => ({ select: () => ({ context: () => ({ exec: () => {} }), fields: () => ({ exec: cb => cb([null]) }) }), exec: () => {} })
};
const app = { globalData: { user: { name: '林老师', role: '教师' }, uid: 'u-teacher' } };
global.getApp = () => app;
let captured = null;
global.Page = o => { captured = o; };
function setPath(obj, path, value) {
  const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let cur = obj;
  parts.forEach((p, i) => {
    if (i === parts.length - 1) cur[p] = value;
    else { cur[p] = cur[p] || {}; cur = cur[p]; }
  });
}
function mount(p) {
  captured = null;
  const r = require.resolve(p);
  delete require.cache[r];
  require(p);
  captured.setData = function (o, cb) {
    Object.keys(o || {}).forEach(k => setPath(this.data, k, o[k]));
    if (cb) cb.call(this);
  };
  return captured;
}
const wait = (ms = 80) => new Promise(r => setTimeout(r, ms));

(async () => {
  const taskService = require('./utils/services/task');
  const collect = require('./utils/services/collect');
  const classService = require('./utils/services/class');
  const userService = require('./utils/services/user');

  await classService.createClass({ name: '三年级2班', owner: '林老师', grade: '三年级', count: 40 });
  app.globalData.user = { name: '林老师', role: '教师' };

  // 问卷：单选 / 多选 / 填空 / 评分
  const qTask = await taskService.create({
    classId: (await classService.getJoined()).id,
    type: 'survey',
    title: '春游意向问卷',
    collect: {
      kind: 'questionnaire',
      limit: 0,
      questions: [
        { id: 'q1', title: '是否参加', type: 'single', required: true, options: ['参加', '不参加'] },
        { id: 'q2', title: '喜欢的活动', type: 'multi', required: false, options: ['徒步', '野餐', '游戏'] },
        { id: 'q3', title: '备注', type: 'text', required: false, options: [] },
        { id: 'q4', title: '满意度', type: 'rating', required: true, options: [] }
      ],
      fields: []
    }
  });
  assert(qTask.collectKind === 'questionnaire', '任务保存收集类型');

  await collect.submit(qTask.id, { studentId: 's1', studentName: '李明', answers: { q1: '参加', q2: ['徒步', '游戏'], q3: '想带零食', q4: 5 } });
  await collect.submit(qTask.id, { studentId: 's2', studentName: '张浩', answers: { q1: '参加', q2: ['野餐'], q4: 3 } });
  let dup = null;
  try { await collect.submit(qTask.id, { studentId: 's1', studentName: '李明', answers: { q1: '不参加', q4: 1 } }); } catch (e) { dup = e; }
  assert(dup && dup.message.indexOf('已提交') > -1, '未开启修改时阻止重复提交');

  await taskService.updateTask(qTask.id, { allowEdit: true });
  await collect.submit(qTask.id, { studentId: 's1', studentName: '李明', answers: { q1: '不参加', q2: ['野餐'], q4: 4 } });
  assert(collect.listResponses(qTask.id).length === 2, '开启修改后更新原记录');

  const qStats = await collect.stats(qTask.id);
  assert(qStats.kind === 'questionnaire' && qStats.total === 2, '问卷统计条数');
  assert(qStats.questions[0].options.find(o => o.text === '参加').count === 1, '单选题选项计数');
  assert(qStats.questions[1].options.find(o => o.text === '野餐').count === 2, '多选题选项计数');
  assert(qStats.questions[3].average === '3.5', '评分平均分');
  const qCsv = await collect.exportCsv(qTask.id);
  assert(qCsv.csv.indexOf('是否参加') > -1 && qCsv.csv.indexOf('李明') > -1, '问卷导出 CSV');

  // 投票
  const pTask = await taskService.create({
    classId: qTask.classId,
    type: 'survey',
    title: '秋游地点投票',
    collect: {
      kind: 'poll',
      multiple: false,
      questions: [{ id: 'p1', title: '选择地点', type: 'single', required: true, options: ['植物园', '动物园'] }],
      fields: []
    }
  });
  await collect.submit(pTask.id, { studentId: 's1', studentName: '李明', answers: { p1: '植物园' } });
  await collect.submit(pTask.id, { studentId: 's2', studentName: '张浩', answers: { p1: '动物园' } });
  const pStats = await collect.stats(pTask.id);
  assert(pStats.options[0].count === 1 && pStats.options[0].percent === 50, '投票结果统计');

  // 接龙
  const cTask = await taskService.create({
    classId: qTask.classId,
    type: 'survey',
    title: '家长志愿者接龙',
    collect: {
      kind: 'chain',
      questions: [],
      fields: [
        { id: 'f1', name: '姓名', type: 'text', required: true, options: [] },
        { id: 'f2', name: '联系电话', type: 'phone', required: true, options: [] }
      ]
    }
  });
  await collect.submit(cTask.id, { studentId: 's1', studentName: '李明', fields: { f1: '李妈妈', f2: '13900000001' } });
  const cStats = await collect.stats(cTask.id);
  assert(cStats.columns.length === 2 && cStats.rows[0].cells[0] === '李妈妈', '接龙按表头出行');
  assert(cStats.rows[0].cells[1] === '13900000001', '接龙字段值');

  // 报名名额与查重
  const sTask = await taskService.create({
    classId: qTask.classId,
    type: 'survey',
    title: '运动会报名',
    collect: {
      kind: 'signup',
      limit: 1,
      questions: [],
      fields: [{ id: 'f1', name: '学生姓名', type: 'text', required: true, options: [] }]
    }
  });
  await collect.submit(sTask.id, { studentId: 's1', studentName: '李明', fields: { f1: '李明' } });
  let full = null;
  try { await collect.submit(sTask.id, { studentId: 's2', studentName: '张浩', fields: { f1: '张浩' } }); } catch (e) { full = e; }
  assert(full && full.message.indexOf('名额已满') > -1, '报名名额限制');
  let badPhone = null;
  try {
    await collect.submit(cTask.id, { studentId: 's3', studentName: '王小雨', fields: { f1: '王爸爸', f2: '123' } });
  } catch (e) { badPhone = e; }
  assert(badPhone && badPhone.message.indexOf('格式不正确') > -1, '手机号格式校验');

  // 填表与导出
  const fTask = await taskService.create({
    classId: qTask.classId,
    type: 'survey',
    title: '学生信息收集',
    collect: {
      kind: 'form',
      questions: [],
      fields: [
        { id: 'f1', name: '姓名', type: 'text', required: true, options: [] },
        { id: 'f2', name: '是否乘车', type: 'single', required: true, options: ['是', '否'] }
      ]
    }
  });
  await collect.submit(fTask.id, { studentId: 's1', studentName: '李明', fields: { f1: '李明', f2: '是' } });
  const fCsv = await collect.exportCsv(fTask.id);
  assert(fCsv.csv.indexOf('是否乘车') > -1 && fCsv.csv.indexOf('李明') > -1, '填表导出 CSV');

  // 页面：收集中心
  const hub = mount('./pages/collect/collect.js');
  hub.onShow();
  await wait();
  assert(hub.data.tasks.length === 5, '收集中心列出 5 个任务');
  hub.create({ currentTarget: { dataset: { kind: 'poll' } } });
  assert(navs.some(u => u.indexOf('collect-create?kind=poll') > -1), '收集中心进入新建');

  // 页面：新建问卷
  const createPage = mount('./pages/collect-create/collect-create.js');
  createPage.onLoad({ kind: 'questionnaire' });
  createPage.inputTitle({ detail: { value: '课后服务意向' } });
  createPage.inputContent({ detail: { value: '请选择是否参加课后服务' } });
  createPage.submit();
  await wait(150);
  const created = (await collect.listCollectTasks()).find(t => t.title === '课后服务意向');
  assert(created && created.kind === 'questionnaire', '页面创建问卷任务');
  assert(toasts.some(t => t.indexOf('发布成功') > -1), '创建成功提示');

  // 页面：家长填写
  app.globalData.user = { name: '李妈妈', role: '家长/学生' };
  await userService.saveIdentity({ name: '李妈妈', role: '家长/学生', className: '三年级2班' });
  const fillPage = mount('./pages/collect-fill/collect-fill.js');
  fillPage.onLoad({ taskId: created.id });
  fillPage.onShow();
  await wait();
  assert(fillPage.data.canSubmit, '家长可填写');
  const qid = created.collect.questions[0].id;
  fillPage.onRadio({ currentTarget: { dataset: { qid } }, detail: { value: created.collect.questions[0].options[0] } });
  fillPage.submit();
  await wait();
  assert(collect.listResponses(created.id).length === 1, '填写页提交成功');
  assert(toasts.some(t => t.indexOf('提交成功') > -1), '填写成功提示');

  // 页面：汇总导出
  app.globalData.user = { name: '林老师', role: '教师' };
  const statsPage = mount('./pages/collect-stats/collect-stats.js');
  statsPage.onLoad({ taskId: created.id });
  statsPage.onShow();
  await wait();
  assert(statsPage.data.stats.total === 1, '汇总页读取结果');
  statsPage.exportCsv();
  await wait();
  assert(toasts.some(t => t.indexOf('结果已复制') > -1), '汇总页导出');

  console.log('COLLECT_MODULE_OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
