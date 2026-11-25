// tools/test-local.js
// 在 Node 里跑本地数据层的核心流程，不需要微信开发者工具：
//   node tools/test-local.js

const path = require('path')
const store = {}

global.wx = {
  env: { USER_DATA_PATH: '/tmp' },
  getStorageSync: k => (k in store ? store[k] : ''),
  setStorageSync: (k, v) => { store[k] = v },
  removeStorageSync: k => { delete store[k] }
}

const root = path.join(__dirname, '..')
const local = require(path.join(root, 'utils/localdb.js'))
const seedMod = require(path.join(root, 'utils/seed.js'))
const dbm = require(path.join(root, 'utils/db.js'))
const config = require(path.join(root, 'utils/config.js'))

let passed = 0
let failed = 0

function ok(cond, msg) {
  if (cond) { passed++; console.log('  ✓ ' + msg) }
  else { failed++; console.log('  ✗ ' + msg) }
}

async function main() {
  console.log('1. 种子数据')
  seedMod.seed(true)
  const classes = await dbm.list(local.C.classes, {}, 'createdAt', false)
  ok(classes.length === 1, '生成 1 个班级')
  const cls = classes[0]
  ok(cls.code === '888888', '班级口令为 888888')
  const members = await dbm.list(local.C.members, { classId: cls._id }, 'createdAt', false)
  ok(members.length === 4, '班级成员 4 人（1 老师 + 3 家长）')
  ok(members.filter(m => m.role === 'teacher').length === 1, '老师成员 1 人')

  console.log('2. 查询与排序')
  const tasks = await dbm.list(dbm.C.tasks, { classId: cls._id }, 'createdAt', true, 10)
  ok(tasks.length === 3, '任务 3 个')
  ok(tasks[0].createdAt >= tasks[1].createdAt, '按 createdAt 倒序')
  const hw = tasks.find(t => t.type === 'homework')
  const one = await dbm.get(dbm.C.tasks, hw._id)
  ok(one && one.title === hw.title, '按 _id 取单条')

  console.log('3. cmd().in 批量查询')
  const byIds = await dbm.getByIds(dbm.C.members, [members[0]._id, members[1]._id])
  ok(byIds.length === 2, 'getByIds 命中 2 条')
  const subs = await dbm.list(dbm.C.submissions, { taskId: dbm.cmd().in([hw._id]) })
  ok(subs.length === 1, 'in 条件筛选提交记录')

  console.log('4. 口令加入班级')
  const originalOpenid = config.localUser.openid
  config.localUser.openid = 'local-parent-4'
  const bad = await dbm.call('joinClass', { code: 'ABC123', name: '测试', studentName: '小测' })
  ok(bad.ok === false, '错误口令被拒绝')
  const joined = await dbm.call('joinClass', { code: '888888', name: '赵爸爸', studentName: '赵一', studentNo: '04' })
  ok(joined.ok === true && joined.classId === cls._id, '正确口令加入成功')
  const again = await dbm.call('joinClass', { code: '888888', name: '赵爸爸', studentName: '赵一' })
  ok(again.already === true, '重复加入被识别')
  config.localUser.openid = originalOpenid
  const after = await dbm.get(dbm.C.classes, cls._id)
  ok(after.memberCount === 5, 'memberCount 自增到 5')

  console.log('5. cmd().inc 更新')
  await dbm.update(dbm.C.classes, cls._id, { memberCount: dbm.cmd().inc(-1) })
  ok((await dbm.get(dbm.C.classes, cls._id)).memberCount === 4, '自减后回到 4')

  console.log('6. 提交与统计')
  await dbm.add(dbm.C.submissions, {
    taskId: hw._id, classId: cls._id, openid: 'local-parent-2', studentName: '王小雨',
    content: '测试提交', images: [], status: 'submitted', submitTime: Date.now()
  })
  const stat = await dbm.call('taskStats', { taskId: hw._id })
  ok(stat.ok === true, 'taskStats 返回成功')
  ok(stat.total === 4, '应交 4 人')
  ok(stat.submittedCount === 2, '已交 2 份')
  ok(stat.missingCount === 2, '未交 2 人')
  ok(stat.rate === 50, '提交率 50%')

  console.log('7. 批改与平均分')
  const list = await dbm.list(local.C.submissions, { taskId: hw._id }, 'submitTime', true)
  await dbm.update(local.C.submissions, list[0]._id, { score: 90, comment: '不错', status: 'graded' })
  await dbm.update(local.C.submissions, list[1]._id, { score: 80, comment: '订正第 2 题', status: 'graded' })
  const stat2 = await dbm.call('taskStats', { taskId: hw._id })
  ok(stat2.avgScore === 85, '平均分 85')
  ok(stat2.gradedCount === 2, '已批改 2 份')

  console.log('8. 删除与重置')
  const tmpId = await dbm.add(local.C.members, {
    classId: cls._id, openid: 'tmp-user', role: 'parent', name: '临时', studentName: '临时'
  })
  await dbm.remove(local.C.members, tmpId)
  ok(local.count(local.C.members, { openid: 'tmp-user' }) === 0, '删除成员后查不到')
  local.reset()
  ok(local.count(local.C.classes) === 0, 'reset 清空所有集合')

  console.log('\n结果：' + passed + ' 通过，' + failed + ' 失败')
  process.exit(failed ? 1 : 0)
}

main().catch(e => {
  console.error('测试异常：', e)
  process.exit(1)
})
