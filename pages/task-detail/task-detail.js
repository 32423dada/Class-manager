// pages/task-detail/task-detail.js 任务详情：批改、编辑归档置顶、媒体提交展示
const app = getApp()
const dbm = require('../../utils/db')
const up = require('../../utils/upload')
const fmt = require('../../utils/format')
const readState = require('../../utils/readState')
const childState = require('../../utils/childState')

const studentKeys = m => [m._id, m.studentName || m.name, m.openid].filter(Boolean)
const submitKeys = s => [s.memberId, s.studentName, s.openid].filter(Boolean)

Page({
  data: {
    taskId: '',
    task: null,
    role: 'parent',
    submissions: [],
    missing: [],
    stat: { total: 0, submitted: 0, graded: 0, avg: 0 },
    mySubmission: null,
    activeChild: null,
    loading: true
  },

  onLoad(query) {
    this.setData({ taskId: query.id })
  },

  onShow() {
    this.load()
  },

  onUnload() {
    if (this.audioCtx) {
      try { this.audioCtx.destroy() } catch (e) { /* 忽略 */ }
      this.audioCtx = null
    }
  },

  async load() {
    try {
      const openid = await app.ensureOpenid()
      const task = await dbm.get(dbm.C.tasks, this.data.taskId)
      if (!task) {
        this.setData({ loading: false, task: null })
        return
      }

      const members = await dbm.list(dbm.C.members, { classId: task.classId }, 'createdAt', false, 500)
      const role = members.some(m => m.openid === openid && m.role === 'teacher') ? 'teacher' : 'parent'
      const activeChild = childState.pick(openid, members, task.classId)

      const subs = await dbm.list(dbm.C.submissions, { taskId: this.data.taskId }, 'submitTime', true, 300)
      const decorated = []
      for (const s of subs) {
        let urls = []
        if (s.images && s.images.length) urls = await up.tempUrls(s.images)
        const videos = (s.videos || []).map(v => Object.assign({}, v, {
          durationText: fmt.formatDuration(v.duration || 0)
        }))
        const audios = (s.audios || []).map(a => Object.assign({}, a, {
          durationText: fmt.formatDuration(a.duration || 0)
        }))
        const history = (s.history || []).slice().reverse().map(h => Object.assign({}, h, {
          timeText: fmt.formatDateTime(h.submitTime),
          imageCount: (h.images || []).length,
          mediaCount: (h.videos || []).length + (h.audios || []).length
        }))
        decorated.push(Object.assign({}, s, {
          imageUrls: urls,
          videos,
          audios,
          history,
          historyOpen: false,
          isLate: !!(s.late || s.status === 'late'),
          timeText: fmt.formatDateTime(s.submitTime),
          statusText: fmt.statusText(s.status),
          hasScore: s.score !== null && s.score !== undefined,
          editing: false,
          editScore: s.score == null ? '' : String(s.score),
          editComment: s.comment || ''
        }))
      }

      const submitted = {}
      subs.forEach(s => submitKeys(s).forEach(k => { submitted[k] = true }))
      const students = members.filter(m => m.role !== 'teacher')
      const missing = students
        .filter(m => !studentKeys(m).some(k => submitted[k]))
        .map(m => ({ _id: m._id, name: m.studentName || m.name, studentNo: m.studentNo || '' }))

      const graded = decorated.filter(s => s.status === 'graded' && s.score != null)
      const avg = graded.length
        ? (graded.reduce((sum, s) => sum + Number(s.score), 0) / graded.length).toFixed(1)
        : 0

      let mine = null
      if (activeChild) {
        mine = decorated.find(s => s.openid === openid && s.memberId === activeChild._id) ||
          decorated.find(s => s.openid === openid && !s.memberId)
      } else {
        mine = decorated.find(s => s.openid === openid) || null
      }

      this.setData({
        task: Object.assign({}, task, {
          typeText: fmt.typeText(task.type),
          deadlineText: fmt.deadlineText(task.deadline),
          expired: !!task.deadline && task.deadline < Date.now(),
          timeText: fmt.formatDateTime(task.createdAt),
          editedText: task.updatedAt ? ' · 编辑于 ' + fmt.formatDateTime(task.updatedAt) : ''
        }),
        role,
        activeChild,
        submissions: decorated,
        missing,
        mySubmission: mine,
        stat: { total: students.length, submitted: students.length - missing.length, graded: graded.length, avg },
        loading: false
      })

      app.globalData.role = role
      app.globalData.classId = task.classId
      app.globalData.childId = activeChild ? activeChild._id : ''
      readState.mark(openid, task._id)
    } catch (e) {
      console.error(e)
      this.setData({ loading: false })
    }
  },

  goSubmit() {
    if (this.data.task && this.data.task.archived) {
      return wx.showToast({ title: '任务已归档，不能提交', icon: 'none' })
    }
    wx.navigateTo({ url: '/pages/task-submit/task-submit?id=' + this.data.taskId })
  },

  goEdit() {
    wx.navigateTo({ url: '/pages/task-publish/task-publish?id=' + this.data.taskId })
  },

  async togglePin() {
    const task = this.data.task
    if (!task) return
    try {
      await dbm.update(dbm.C.tasks, task._id, { pinned: !task.pinned, updatedAt: Date.now() })
      wx.showToast({ title: task.pinned ? '已取消置顶' : '已置顶' })
      this.load()
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  async toggleArchive() {
    const task = this.data.task
    if (!task) return
    const confirm = await new Promise(resolve => {
      wx.showModal({
        title: task.archived ? '恢复任务' : '归档任务',
        content: task.archived
          ? '恢复后会重新出现在任务列表，提交记录保留。'
          : '归档后从列表隐藏，提交记录和统计保留，可随时恢复。',
        success: res => resolve(res.confirm),
        fail: () => resolve(false)
      })
    })
    if (!confirm) return
    try {
      await dbm.update(dbm.C.tasks, task._id, { archived: !task.archived, updatedAt: Date.now() })
      wx.showToast({ title: task.archived ? '已恢复' : '已归档' })
      this.load()
    } catch (e) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },

  async removeTask() {
    const task = this.data.task
    if (!task || task.archived) return
    const confirm = await new Promise(resolve => {
      wx.showModal({
        title: '删除任务',
        content: '删除后会移到「已归档」，提交记录仍保留；可在归档中恢复。',
        success: res => resolve(res.confirm),
        fail: () => resolve(false)
      })
    })
    if (!confirm) return
    try {
      await dbm.update(dbm.C.tasks, task._id, {
        archived: true,
        pinned: false,
        deletedAt: Date.now(),
        updatedAt: Date.now()
      })
      wx.showToast({ title: '已删除并归档' })
      setTimeout(() => wx.navigateBack(), 600)
    } catch (e) {
      wx.showToast({ title: '删除失败', icon: 'none' })
    }
  },

  goStats() {
    wx.navigateTo({ url: '/pages/stats/stats?classId=' + (this.data.task ? this.data.task.classId : '') })
  },

  preview(e) {
    const { urls, src } = e.currentTarget.dataset
    wx.previewImage({ current: src, urls })
  },

  playAudio(e) {
    const src = e.currentTarget.dataset.src
    if (!src) return
    if (this.audioCtx) {
      try { this.audioCtx.destroy() } catch (err) { /* 忽略 */ }
    }
    const ctx = wx.createInnerAudioContext()
    ctx.src = src
    ctx.play()
    ctx.onEnded(() => {
      ctx.destroy()
      if (this.audioCtx === ctx) this.audioCtx = null
    })
    this.audioCtx = ctx
  },

  toggleHistory(e) {
    const id = e.currentTarget.dataset.id
    const submissions = this.data.submissions.map(s => {
      if (s._id !== id) return s
      return Object.assign({}, s, { historyOpen: !s.historyOpen })
    })
    const my = this.data.mySubmission
    const mySubmission = my && my._id === id
      ? Object.assign({}, my, { historyOpen: !my.historyOpen })
      : my
    this.setData({ submissions, mySubmission })
  },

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

  remind() {
    const names = this.data.missing.map(m => m.name).join('、')
    if (!names) return wx.showToast({ title: '全部已交', icon: 'none' })
    wx.setClipboardData({ data: '未提交名单：' + names })
  }
})
