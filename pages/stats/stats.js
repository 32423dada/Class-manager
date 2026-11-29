// pages/stats/stats.js 班级统计：每个任务的提交率、未交名单、导出
const app = getApp()
const dbm = require('../../utils/db')
const fmt = require('../../utils/format')

const studentKeys = m => [m._id, m.studentName || m.name, m.openid].filter(Boolean)
const submitKeys = s => [s.memberId, s.studentName, s.openid].filter(Boolean)

Page({
  data: {
    classId: '',
    classInfo: null,
    rows: [],
    loading: true
  },

  onLoad(query) {
    this.setData({ classId: query.classId || app.globalData.classId })
  },

  onShow() {
    this.load()
  },

  async load() {
    if (!this.data.classId) return
    this.setData({ loading: true })
    try {
      const classInfo = await dbm.get(dbm.C.classes, this.data.classId)
      const members = await dbm.list(dbm.C.members, { classId: this.data.classId }, 'createdAt', false)
      const students = members.filter(m => m.role !== 'teacher')
      const tasks = await dbm.list(dbm.C.tasks, { classId: this.data.classId }, 'createdAt', true, 50)

      const rows = []
      for (const t of tasks) {
        const subs = await dbm.list(dbm.C.submissions, { taskId: t._id }, 'submitTime', true, 300)
        const submittedKeys = {}
        subs.forEach(s => submitKeys(s).forEach(k => { submittedKeys[k] = true }))
        const submittedStudents = students.filter(m =>
          studentKeys(m).some(k => submittedKeys[k])
        )
        const missing = students
          .filter(m => !studentKeys(m).some(k => submittedKeys[k]))
          .map(m => m.studentName || m.name)
        const graded = subs.filter(s => s.status === 'graded' && s.score != null)
        rows.push({
          _id: t._id,
          title: t.title,
          typeText: fmt.typeText(t.type),
          deadlineText: fmt.deadlineText(t.deadline),
          total: students.length,
          submitted: submittedStudents.length,
          rate: students.length ? Math.round(submittedStudents.length / students.length * 100) : 0,
          avg: graded.length
            ? (graded.reduce((sum, s) => sum + Number(s.score), 0) / graded.length).toFixed(1)
            : '-',
          missing
        })
      }

      this.setData({
        classInfo: classInfo ? Object.assign({}, classInfo, { studentCount: students.length }) : null,
        rows,
        loading: false
      })
    } catch (e) {
      console.error(e)
      this.setData({ loading: false })
    }
  },

  goTask(e) {
    wx.navigateTo({ url: '/pages/task-detail/task-detail?id=' + e.currentTarget.dataset.id })
  },

  // 导出 CSV：剪贴板方案，粘贴到 Excel 即可
  exportCsv() {
    const rows = this.data.rows
    if (!rows.length) return wx.showToast({ title: '暂无数据', icon: 'none' })
    const head = '任务,类型,应交,已交,提交率,平均分,未交名单'
    const lines = rows.map(r => [
      r.title, r.typeText, r.total, r.submitted, r.rate + '%', r.avg,
      r.missing.length ? r.missing.join(' ') : '无'
    ].join(','))
    wx.setClipboardData({
      data: [head].concat(lines).join('\n'),
      success: () => wx.showToast({ title: '已复制，可粘贴到 Excel' })
    })
  }
})
