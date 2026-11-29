// utils/childState.js 一个家长绑定多个孩子时的“当前孩子”状态
const KEY = 'bjgj:child'

function all() {
  try {
    const raw = wx.getStorageSync(KEY)
    return raw ? JSON.parse(raw) : {}
  } catch (e) {
    return {}
  }
}

function get(classId) {
  return all()[classId] || ''
}

function set(classId, memberId) {
  if (!classId) return
  const map = all()
  map[classId] = memberId
  wx.setStorageSync(KEY, JSON.stringify(map))
}

// 从班级成员里挑出当前孩子；没选过就取第一个
function pick(openid, members = [], classId = '') {
  const kids = members.filter(m =>
    m.classId === classId && m.openid === openid && m.role !== 'teacher'
  )
  if (!kids.length) return null
  const activeId = get(classId)
  return kids.find(m => m._id === activeId) || kids[0]
}

module.exports = { get, set, pick }
