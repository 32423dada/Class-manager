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
  navigateBack: () => navs.push('back'),
  setClipboardData: o => { if (o.success) o.success(); },
  setTabBarBadge: () => {},
  removeTabBarBadge: () => {}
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
const wait = (ms = 60) => new Promise(r => setTimeout(r, ms));
function pad(n) { return n < 10 ? '0' + n : '' + n; }
function today() {
  const d = new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

(async () => {
  const school = require('./utils/services/school');
  const message = require('./utils/services/message');

  const classes = await school.listClasses();
  assert(classes.length === 4, '学校班级种子数据');
  assert(classes.filter(c => c.authorized).length === 2, '默认授权两个班级');
  assert(classes[0].statusText === '已授权', '班级授权状态文案');

  await school.authorizeClass('sc-3', true);
  const afterAuth = await school.listClasses();
  assert(afterAuth.filter(c => c.authorized).length === 3, '可授权更多班级');

  const unreadBefore = await message.unreadCount();
  const batch = await school.publish({ type: 'notice', title: '校园安全提醒', content: '请各班开展安全教育。' });
  assert(batch.count === 3 && batch.typeText === '通知', '全校发布覆盖已授权班级');
  assert((await school.listBatches()).length === 1, '发布记录写入');
  assert((await message.unreadCount()) === unreadBefore + 1, '全校发布写入站内消息');

  const taskService = require('./utils/services/task');
  const schoolTasks = (await taskService.listTasks({ all: true })).filter(t => t.scope === 'school');
  assert(schoolTasks.length === 3, '每个授权班级各生成一条任务');

  const summary = await school.summary();
  assert(summary.classCount === 3 && summary.studentCount === 120, '汇总班级与学生数');
  assert(summary.taskCount === 3 && summary.rows.length === 3, '汇总任务与班级明细');

  const exported = await school.exportSummary();
  assert(exported.csv.indexOf('全校数据汇总') > -1 && exported.csv.indexOf('三年级1班') > -1, '导出汇总 CSV');
  assert(exported.filename.indexOf(today()) > -1, '导出文件名带日期');

  const staff = await school.listStaff();
  assert(staff.length === 5, '教职工种子数据');
  await school.punch('st-1', 'in');
  let st1 = (await school.listStaff()).find(s => s.id === 'st-1');
  assert(st1.status === 'in' && st1.statusText === '已签到', '签到更新状态');
  let dup = null;
  try { await school.punch('st-1', 'in'); } catch (e) { dup = e; }
  assert(dup && dup.message.indexOf('已签到') > -1, '重复签到被拦截');
  await school.punch('st-1', 'out');
  st1 = (await school.listStaff()).find(s => s.id === 'st-1');
  assert(st1.status === 'out' && st1.outTime, '签退记录时间');

  const leave = await school.applyStaffLeave({ staffId: 'st-2', type: '病假', startDate: today(), endDate: today(), reason: '身体不适' });
  assert(leave.status === 'pending', '请假申请待审批');
  await school.decideStaffLeave(leave.id, true);
  const leaveList = await school.listStaffLeave();
  assert(leaveList[0].status === 'approved' && leaveList[0].statusText === '已通过', '请假审批通过');

  const s2 = await school.summary();
  assert(s2.present === 1 && s2.onLeave === 1 && s2.absent === 3, '考勤汇总统计');

  const added = await school.addStaff({ name: '赵老师', role: '数学教师' });
  assert(added.id && (await school.listStaff()).length === 6, '添加教职工');

  const created = await school.addClass({ name: '六年级1班', grade: '六年级', teacher: '周老师', studentCount: 39 });
  assert(created.name === '六年级1班', '新建班级');
  const finalClasses = await school.listClasses();
  assert(finalClasses.length === 5 && finalClasses[4].authorized, '新建班级自动授权');
  assert((await school.listAvailableClasses()).length === 0, '已接入班级不再出现在可授权列表');

  const publishPage = mount('./pages/school-publish/school-publish.js');
  publishPage.onShow();
  await wait();
  assert(publishPage.data.authorizedCount === 4, '发布页读取授权班级数');
  publishPage.onTitleInput({ detail: { value: '期末考试安排' } });
  publishPage.onContentInput({ detail: { value: '请各班按安排组织复习。' } });
  publishPage.submit();
  await wait(120);
  assert(publishPage.data.batches.length === 2, '发布页提交成功并刷新记录');
  assert(toasts.some(t => t.indexOf('已发布到') > -1), '发布页提示发送班级数');

  const classesPage = mount('./pages/school-classes/school-classes.js');
  classesPage.onShow();
  await wait();
  classesPage.toggleAuth({ currentTarget: { dataset: { id: 'sc-4' } }, detail: { value: true } });
  await wait();
  assert((await school.listClasses()).filter(c => c.authorized).length === 5, '班级页可切换授权');

  const attendancePage = mount('./pages/school-attendance/school-attendance.js');
  attendancePage.onShow();
  await wait();
  assert(attendancePage.data.staff.length === 6, '考勤页加载教职工');
  attendancePage.punch({ currentTarget: { dataset: { id: 'st-3', type: 'in' } } });
  await wait();
  assert(toasts.some(t => t.indexOf('签到成功') > -1), '考勤页签到');

  const summaryPage = mount('./pages/school-summary/school-summary.js');
  summaryPage.onShow();
  await wait();
  assert(summaryPage.data.summary && summaryPage.data.summary.classCount === 5, '汇总页加载数据');
  summaryPage.exportCsv();
  await wait();
  assert(toasts.some(t => t.indexOf('汇总已复制') > -1), '汇总页导出');

  console.log('SCHOOL_MODULE_OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
