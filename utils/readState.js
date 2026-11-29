// utils/readState.js 任务已读状态（本地用户维度，不进业务集合）
const KEY = 'bjgj:reads'

function all() {
  try {
    const raw = wx.getStorageSync(KEY)
    return raw ? JSON.parse(raw) : {}
  } catch (e) {
    return {}
  }
}

function k(openid, taskId) {
  return openid + '|' + taskId
}

function get(openid, taskId) {
  if (!openid || !taskId) return 0
  return all()[k(openid, taskId)] || 0
}

function mark(openid, taskId) {
  if (!openid || !taskId) return
  const map = all()
  map[k(openid, taskId)] = Date.now()
  wx.setStorageSync(KEY, JSON.stringify(map))
}

// 任务被编辑后，重置所有人的已读时间，重新点亮红点
function resetTask(taskId) {
  if (!taskId) return
  const map = all()
  Object.keys(map).forEach(key => {
    if (key.split('|')[1] === taskId) delete map[key]
  })
  wx.setStorageSync(KEY, JSON.stringify(map))
}

module.exports = { get, mark, resetTask }
