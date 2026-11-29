// utils/localdb.js
// 用 wx.setStorageSync 模拟云数据库，接口与 utils/db.js 对齐，
// 目的：没有 AppID / 没开云开发时也能把整套业务流程跑通。
// 注意：单 key 上限约 1MB，总量 10MB，仅适合本地测试，不要当生产存储。

const PREFIX = 'bjgj:'

const C = {
  users: 'users',
  classes: 'classes',
  members: 'members',
  tasks: 'tasks',
  submissions: 'submissions'
}

const ALL_COLS = Object.keys(C).map(k => C[k])

function read(col) {
  try {
    const raw = wx.getStorageSync(PREFIX + col)
    return raw ? JSON.parse(raw) : []
  } catch (e) {
    return []
  }
}

function write(col, rows) {
  wx.setStorageSync(PREFIX + col, JSON.stringify(rows))
}

function clone(o) {
  return o === undefined ? o : JSON.parse(JSON.stringify(o))
}

function uid(col) {
  return col + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

function isOp(v) {
  return v && typeof v === 'object' && typeof v.__op === 'string'
}

// 只实现本项目用到的查询：等值、in、neq
function match(row, cond) {
  if (!cond) return true
  return Object.keys(cond).every(k => {
    const c = cond[k]
    const v = row[k]
    if (isOp(c)) {
      if (c.__op === 'in') return c.v.indexOf(v) > -1
      if (c.__op === 'nin') return c.v.indexOf(v) === -1
      if (c.__op === 'eq') return v === c.v
      if (c.__op === 'neq') return v !== c.v
      return true
    }
    return v === c
  })
}

function cmd() {
  return {
    inc: v => ({ __op: 'inc', v }),
    in: v => ({ __op: 'in', v }),
    eq: v => ({ __op: 'eq', v }),
    neq: v => ({ __op: 'neq', v })
  }
}

function list(col, cond = {}, order = 'createdAt', desc = true, limit = 100) {
  const rows = read(col).filter(r => match(r, cond))
  if (order) {
    rows.sort((a, b) => {
      const x = a[order] || 0
      const y = b[order] || 0
      return desc ? y - x : x - y
    })
  }
  return clone(rows.slice(0, limit))
}

function get(col, id) {
  const row = read(col).find(r => r._id === id)
  return row ? clone(row) : null
}

function add(col, data) {
  const rows = read(col)
  const doc = Object.assign({ _id: uid(col), createdAt: Date.now() }, data)
  rows.push(doc)
  write(col, rows)
  return doc._id
}

function update(col, id, data) {
  const rows = read(col)
  const i = rows.findIndex(r => r._id === id)
  if (i < 0) return false
  Object.keys(data).forEach(k => {
    const v = data[k]
    if (isOp(v) && v.__op === 'inc') {
      rows[i][k] = (Number(rows[i][k]) || 0) + v.v
    } else {
      rows[i][k] = v
    }
  })
  rows[i].updatedAt = Date.now()
  write(col, rows)
  return true
}

function remove(col, id) {
  write(col, read(col).filter(r => r._id !== id))
  return true
}

function count(col, cond = {}) {
  return read(col).filter(r => match(r, cond)).length
}

function getByIds(col, ids = []) {
  if (!ids || !ids.length) return []
  return clone(read(col).filter(r => ids.indexOf(r._id) > -1))
}

function reset() {
  ALL_COLS.forEach(col => wx.removeStorageSync(PREFIX + col))
  wx.removeStorageSync('bjgj:seeded')
  wx.removeStorageSync('bjgj:reads')
  wx.removeStorageSync('bjgj:child')
}

// ------- 本地版"云函数" -------

function getOpenid() {
  return require('./config').localUser.openid
}

function login(data = {}) {
  const openid = getOpenid()
  if (data.profile) {
    const rows = read(C.users)
    const i = rows.findIndex(u => u.openid === openid)
    const doc = {
      name: data.profile.name || '',
      phone: data.profile.phone || '',
      updatedAt: Date.now()
    }
    if (i > -1) rows[i] = Object.assign(rows[i], doc)
    else rows.push(Object.assign({ _id: uid(C.users), openid, createdAt: Date.now() }, doc))
    write(C.users, rows)
  }
  return { openid }
}

function joinClass(data = {}) {
  const openid = getOpenid()
  const code = String(data.code || '').trim().toUpperCase()
  const role = data.role === 'student' ? 'student' : 'parent'
  const name = String(data.name || '').trim()
  const studentName = String(data.studentName || '').trim()
  const studentNo = String(data.studentNo || '').trim()

  if (code.length !== 6) return { ok: false, msg: '口令格式不对' }
  if (!name) return { ok: false, msg: '请填写姓名' }
  if (role === 'parent' && !studentName) return { ok: false, msg: '请填写孩子姓名' }

  const cls = read(C.classes).find(c => c.code === code)
  if (!cls) return { ok: false, msg: '没有找到该口令对应的班级' }

  const childKey = role === 'parent' ? studentName : name
  const member = read(C.members).find(m =>
    m.classId === cls._id && m.openid === openid && m.role === role &&
    (m.studentName || m.name) === childKey
  )
  if (member) return { ok: true, classId: cls._id, already: true, msg: '这个孩子已在该班级中' }

  add(C.members, {
    classId: cls._id,
    openid,
    role,
    name,
    studentName: role === 'parent' ? studentName : name,
    studentNo,
    phone: ''
  })
  update(C.classes, cls._id, { memberCount: cmd().inc(1) })

  return { ok: true, classId: cls._id, className: cls.name }
}

function taskStats(data = {}) {
  const task = get(C.tasks, data.taskId)
  if (!task) return { ok: false, msg: '任务不存在' }

  const students = read(C.members).filter(m => m.classId === task.classId && m.role !== 'teacher')
  const submissions = read(C.submissions).filter(s => s.taskId === task._id)
  const studentKeys = m => [m._id, m.studentName || m.name, m.openid].filter(Boolean)
  const submitKeys = s => [s.memberId, s.studentName, s.openid].filter(Boolean)
  const submitted = {}
  submissions.forEach(s => submitKeys(s).forEach(k => { submitted[k] = true }))

  const missing = students
    .filter(m => !studentKeys(m).some(k => submitted[k]))
    .map(m => ({ name: m.studentName || m.name, studentNo: m.studentNo || '' }))

  const graded = submissions.filter(s => s.status === 'graded' && s.score != null)
  const avg = graded.length
    ? Number((graded.reduce((sum, s) => sum + Number(s.score), 0) / graded.length).toFixed(1))
    : 0

  return {
    ok: true,
    title: task.title,
    total: students.length,
    submittedCount: submissions.length,
    missingCount: missing.length,
    missing,
    gradedCount: graded.length,
    avgScore: avg,
    rate: students.length ? Math.round(submissions.length / students.length * 100) : 0
  }
}

async function call(name, data = {}) {
  if (name === 'login') return login(data)
  if (name === 'joinClass') return joinClass(data)
  if (name === 'taskStats') return taskStats(data)
  throw new Error('本地模式未实现该云函数：' + name)
}

module.exports = {
  C, cmd, list, get, add, update, remove, count, getByIds, reset, call, getOpenid
}
