// pages/index/index.js 首页：我的班级 + 当前班级任务
const app = getApp()
const dbm = require('../../utils/db')
const fmt = require('../../utils/format')

Page({
  data: {
    classes: [],
    current: null,
    tasks: [],
    loading: true,
    role: 'parent'
  },

  onShow() {
    this.load()
  },

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh())
  },

  async load() {
    this.setData({ loading: true })
    try {
      const openid = await app.ensureOpenid()
      const members = await dbm.list(dbm.C.members, { openid }, 'createdAt', false)
      const roles = {}
      members.forEach(m => { roles[m.classId] = m })

      const classes = await dbm.getByIds(dbm.C.classes, members.map(m => m.classId))
      const decorated = classes.map(c => ({
        _id: c._id,
        name: c.name,
        school: c.school || '',
        grade: c.grade || '',
        code: c.code,
        memberCount: c.memberCount || 0,
        role: (roles[c._id] || {}).role || 'parent'
      }))

      // 恢复上次选中班级，否则取第一个
      let currentId = app.globalData.classId
      if (!decorated.some(c => c._id === currentId)) {
        currentId = decorated.length ? decorated[0]._id : ''
      }
      const current = decorated.find(c => c._id === currentId) || null
      app.globalData.classId = currentId
      app.globalData.role = current ? current.role : ''

      this.setData({ classes: decorated, current, role: current ? current.role : 'parent', loading: false })
      if (current) await this.loadTasks(current._id, openid)
    } catch (e) {
      console.error(e)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败，请检查云环境', icon: 'none' })
    }
  },

  async loadTasks(classId, openid) {
    const tasks = await dbm.list(dbm.C.tasks, { classId }, 'createdAt', true, 30)
    const ids = tasks.map(t => t._id)
    let mine = []
    if (ids.length) {
      mine = await dbm.list(dbm.C.submissions, {
        taskId: dbm.cmd().in(ids),
        openid
      }, 'submitTime', true, 50)
    }
    const statusMap = {}
    mine.forEach(s => { statusMap[s.taskId] = s })

    const list = tasks.map(t => {
      const s = statusMap[t._id]
      return {
        _id: t._id,
        type: t.type,
        typeText: fmt.typeText(t.type),
        title: t.title,
        content: t.content,
        deadlineText: fmt.deadlineText(t.deadline),
        expired: !!t.deadline && t.deadline < Date.now(),
        timeText: fmt.fromNow(t.createdAt),
        status: s ? (s.status || 'submitted') : '',
        statusText: s ? fmt.statusText(s.status) : ''
      }
    })
    this.setData({ tasks: list })
  },

  switchClass(e) {
    const id = e.currentTarget.dataset.id
    const current = this.data.classes.find(c => c._id === id)
    app.globalData.classId = id
    app.globalData.role = current.role
    this.setData({ current, role: current.role })
    app.ensureOpenid().then(openid => this.loadTasks(id, openid))
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/class-create/class-create' })
  },

  goJoin() {
    wx.navigateTo({ url: '/pages/class-join/class-join' })
  },

  goClass() {
    if (!this.data.current) return
    wx.navigateTo({ url: '/pages/class-detail/class-detail?id=' + this.data.current._id })
  },

  goTask(e) {
    wx.navigateTo({ url: '/pages/task-detail/task-detail?id=' + e.currentTarget.dataset.id })
  },

  goPublish() {
    if (!this.data.current) return
    wx.navigateTo({ url: '/pages/task-publish/task-publish?classId=' + this.data.current._id })
  }
})
