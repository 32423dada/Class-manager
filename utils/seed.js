// utils/seed.js 本地测试示例数据：1 个班、1 老师、3 家长、3 个任务、1 份提交
const local = require('./localdb')
const config = require('./config')

const SEED_KEY = 'bjgj:seeded'

function seed(force = false) {
  if (!force && wx.getStorageSync(SEED_KEY)) return false
  if (force) local.reset()

  const teacher = config.localUser
  const now = Date.now()

  const classId = local.add(local.C.classes, {
    name: '三年二班',
    school: '阳光小学',
    grade: '三年级',
    code: '888888',
    ownerId: teacher.openid,
    ownerName: teacher.name,
    memberCount: 4,
    createdAt: now - 7 * 86400000
  })

  local.add(local.C.members, {
    classId,
    openid: teacher.openid,
    role: 'teacher',
    name: teacher.name,
    phone: teacher.phone,
    studentName: '',
    studentNo: ''
  })

  const parents = [
    { openid: 'local-parent-1', name: '李妈妈', studentName: '李明', studentNo: '01' },
    { openid: 'local-parent-2', name: '王爸爸', studentName: '王小雨', studentNo: '02' },
    { openid: 'local-parent-3', name: '张妈妈', studentName: '张浩', studentNo: '03' }
  ]
  parents.forEach(p => {
    local.add(local.C.members, Object.assign({ classId, role: 'parent', phone: '' }, p))
  })

  const homeworkId = local.add(local.C.tasks, {
    classId,
    type: 'homework',
    title: '第 8 课单词抄写',
    content: '每个单词抄 3 遍，拍照上传。注意字母占格。',
    images: [],
    deadline: now + 20 * 3600000,
    ownerId: teacher.openid,
    ownerName: teacher.name,
    createdAt: now - 3 * 3600000
  })

  local.add(local.C.tasks, {
    classId,
    type: 'checkin',
    title: '每日朗读 15 分钟',
    content: '朗读课文《秋天的雨》，录音或家长签字即可。',
    images: [],
    deadline: now + 10 * 3600000,
    ownerId: teacher.openid,
    ownerName: teacher.name,
    createdAt: now - 26 * 3600000
  })

  local.add(local.C.tasks, {
    classId,
    type: 'notice',
    title: '周五家长会通知',
    content: '本周五 16:30 在本班教室召开家长会，请准时参加。',
    images: [],
    deadline: 0,
    ownerId: teacher.openid,
    ownerName: teacher.name,
    createdAt: now - 2 * 86400000
  })

  local.add(local.C.submissions, {
    taskId: homeworkId,
    classId,
    openid: 'local-parent-1',
    studentName: '李明',
    studentNo: '01',
    content: '已抄完，第 4 个单词不太会读。',
    images: [],
    status: 'submitted',
    submitTime: now - 2 * 3600000
  })

  local.add(local.C.users, {
    openid: teacher.openid,
    name: teacher.name,
    phone: teacher.phone
  })

  wx.setStorageSync(SEED_KEY, String(now))
  return true
}

module.exports = { seed }
