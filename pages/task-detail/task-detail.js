// pages/task-detail/task-detail.js 任务详情：提交列表、未交名单、批改
const app = getApp()
const dbm = require('../../utils/db')
const up = require('../../utils/upload')
const fmt = require('../../utils/format')

Page({
  data: {
    taskId: '',
    task: null,
    role: 'parent',
    submissions: [],
    missing: [],
    stat: { total: 0, submitted: 0, graded: 0, avg: 0 },
    mySubmission: null,
    loading: true
  },

  onLoad(query) {
    this.setData({ taskId: query.id })
  },

  onShow() {
    this.load()
  },

  async load() {
    try {
      const openid = await app.ensureOpenid()
      const task = await dbm.get(dbm.C.tasks, this.data.taskId)
      if (!task) {
        this.setData({ loading: false, task: null })
        return
      }

      const members = await dbm.list(dbm.C.members, { classId: task.classId }, 'createdAt', false)
      const mine = members.find(m => m.openid === openid)
      const role = mine ? mine.role : 'parent'

      const subs = await dbm.list(dbm.C.submissions, { taskId: this.data.taskId }, 'submitTime', true, 200)
      const decorated = []
      for (const s of subs) {
        let urls = []
        if (s.images && s.images.length) urls = await up.tempUrls(s.images)
        decorated.push(Object.assign({}, s, {
          imageUrls: urls,
          timeText: fmt.formatDateTime(s.submitTime),
          statusText: fmt.statusText(s.status),
          hasScore: s.score !== null && s.score !== undefined,
          editing: false,
          editScore: s.score == null ? '' : String(s.score),
          editComment: s.comment || ''
        }))
      }

      const submittedOpenids = {}
      subs.forEach(s => { submittedOpenids[s.openid] = true })
      const students = members.filter(m => m.role !== 'teacher')
      const missing = students
        .filter(m => !submittedOpenids[m.openid])
        .map(m => ({ _id: m._id, name: m.studentName || m.name, studentNo: m.studentNo || '' }))

      const graded = decorated.filter(s => s.status === 'graded' && s.score != null)
      const avg = graded.length
        ? (graded.reduce((sum, s) => sum + Number(s.score), 0) / graded.length).toFixed(1)
        : 0

      this.setData({
        task: Object.assign({}, task, {
          typeText: fmt.typeText(task.type),
          deadlineText: fmt.deadlineText(task.deadline),
          expired: !!task.deadline && task.deadline < Date.now(),
          timeText: fmt.formatDateTime(task.createdAt)
        }),
        role,
        submissions: decorated,
        missing,
        mySubmission: decorated.find(s => s.openid === openid) || null,
        stat: { total: students.length, submitted: subs.length, graded: graded.length, avg },
        loading: false
      })
      app.globalData.role = role
      app.globalData.classId = task.classId
    } catch (e) {
      console.error(e)
      this.setData({ loading: false })
    }
  },

  goSubmit() {
    wx.navigateTo({ url: '/pages/task-submit/task-submit?id=' + this.data.taskId })
  },

  goStats() {
    wx.navigateTo({ url: '/pages/stats/stats?classId=' + (this.data.task ? this.data.task.classId : '') })
  },

  preview(e) {
    const { urls, src } = e.currentTarget.dataset
    wx.previewImage({ current: src, urls })
  },

  // 展开/收起批改面板
  toggleEdit(e) {
    const id = e.currentTarget.dataset.id
    const submissions = this.data.submissions.map(s => {
      if (s._id !== id) return s
      return Object.assign({}, s, { editing: !s.editing })
    })
    this.setData({ submissions })
  },

  onEditInput(e) {
    const { id, field } = e.currentTarget.dataset
    const submissions = this.data.submissions.map(s => {
      if (s._id !== id) return s
      return Object.assign({}, s, { [field]: e.detail.value })
    })
    this.setData({ submissions })
  },

  async saveGrade(e) {
    const id = e.currentTarget.dataset.id
    const item = this.data.submissions.find(s => s._id === id)
    if (!item) return
    const score = Number(item.editScore)
    if (item.editScore !== '' && (isNaN(score) || score < 0 || score > 100)) {
      return wx.showToast({ title: '分数需在 0-100', icon: 'none' })
    }
    try {
      await dbm.update(dbm.C.submissions, id, {
        score: item.editScore === '' ? null : score,
        comment: item.editComment || '',
        status: 'graded',
        gradedAt: Date.now(),
        gradedBy: app.globalData.openid
      })
      wx.showToast({ title: '已保存' })
      this.load()
    } catch (err) {
      console.error(err)
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  },

  // 提醒未交：复制名单，实际推送需接订阅消息
  remind() {
    const names = this.data.missing.map(m => m.name).join('、')
    if (!names) return wx.showToast({ title: '全部已交', icon: 'none' })
    wx.setClipboardData({ data: '未提交名单：' + names })
  }
})
