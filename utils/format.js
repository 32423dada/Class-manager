// utils/format.js 通用格式化
function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

// 时间戳 -> 2026-11-24
function formatDate(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}

// 时间戳 -> 2026-11-24 20:30
function formatDateTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return formatDate(ts) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}

// 时间戳 -> 3 分钟前
function fromNow(ts) {
  if (!ts) return ''
  const diff = Date.now() - ts
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return Math.floor(diff / 60000) + ' 分钟前'
  if (diff < 24 * 60 * 60 * 1000) return Math.floor(diff / 3600000) + ' 小时前'
  if (diff < 7 * 24 * 60 * 60 * 1000) return Math.floor(diff / 86400000) + ' 天前'
  return formatDate(ts)
}

// 剩余时间文案，deadline 为空表示不限
function deadlineText(deadline) {
  if (!deadline) return '不限截止'
  const diff = deadline - Date.now()
  if (diff <= 0) return '已截止'
  const h = Math.floor(diff / 3600000)
  if (h < 1) return '剩 ' + Math.max(1, Math.floor(diff / 60000)) + ' 分钟'
  if (h < 24) return '剩 ' + h + ' 小时'
  return '剩 ' + Math.floor(h / 24) + ' 天'
}

const TYPE_TEXT = { notice: '通知', homework: '作业', checkin: '打卡' }
const STATUS_TEXT = { submitted: '已提交', graded: '已批改', late: '迟交' }

function typeText(t) { return TYPE_TEXT[t] || '任务' }
function statusText(s) { return STATUS_TEXT[s] || '未提交' }

// 时间戳 -> 20:30
function formatClock(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return pad(d.getHours()) + ':' + pad(d.getMinutes())
}

// 秒 -> 1:23，用于语音/视频时长
function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0))
  return Math.floor(s / 60) + ':' + pad(s % 60)
}

// 生成 6 位班级口令（去掉 0/O/1/I 等易混字符）
function genCode() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
  let s = ''
  for (let i = 0; i < 6; i++) {
    s += chars[Math.floor(Math.random() * chars.length)]
  }
  return s
}

// 姓名脱敏：张三 -> 张*，张小三 -> 张*三
function maskName(name) {
  if (!name) return ''
  if (name.length <= 1) return name
  if (name.length === 2) return name[0] + '*'
  return name[0] + '*'.repeat(name.length - 2) + name[name.length - 1]
}

module.exports = {
  pad, formatDate, formatDateTime, formatClock, formatDuration, fromNow, deadlineText,
  typeText, statusText, genCode, maskName
}
