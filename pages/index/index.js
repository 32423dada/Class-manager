// pages/index/index.js 首页：班级、待办、任务筛选与多孩子切换
const app = getApp()
const dbm = require('../../utils/db')
const fmt = require('../../utils/format')
const readState = require('../../utils/readState')
const childState = require('../../utils/childState')

const FILTERS = ['全部', '进行中', '已截止', '已归档']

const studentKeys = m => [m._id, m.studentName || m.name, m.openid].filter(Boolean)
const submitKeys = s => [s.memberId, s.studentName, s.openid].filter(Boolean)

Page({
  data: {
    classes: [],
    current: null,
    myMembers: [],
    children: [],
    activeChild: null,
    tasks: [],
    allTasks: [],
    filters: FILTERS,
    filterIndex: 0,
    todo: [],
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
      const members = await dbm.list(dbm.C.members, { openid }, 'createdAt', false, 200)
      const roles = {}
      members.forEach(m => { roles[m.classId] = m.role })

      const classes = await dbm.getByIds(dbm.C.classes, members.map(m => m.classId))
      const decorated = classes.map(c => ({
        _id: c._id,
        name: c.name,
        school: c.school || '',
        grade: c.grade || '',
        code: c.code,
        memberCount: c.memberCount || 0,
        role: roles[c._id] || 'parent'
      }))

      let currentId = app.globalData.classId
      if (!decorated.some(c => c._id === currentId)) {
        currentId = decorated.length ? decorated[0]._id : ''
      }
      const current = decorated.find(c => c._id === currentId) || null
      const children = current
        ? members.filter(m => m.classId === current._id && m.role !== 'teacher')
        : []
      const activeChild = current ? childState.pick(openid, children, current._id) : null

      app.globalData.classId = currentId
      app.globalData.role = current ? current.role : ''
      app.globalData.childId = activeChild ? activeChild._id : ''

      this.setData({
        classes: decorated,
        myMembers: members,
        current,
        children,
        activeChild,
        role: current ? current.role : 'parent',
        loading: false
      })
      if (current) await this.loadTasks(current._id, openid, activeChild, current.role)
    } catch (e) {
      console.error(e)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败，请重试', icon: 'none' })
    }
  },

  async loadTasks(classId, openid, activeChild, role) {
    const tasks = await dbm.list(dbm.C.tasks, { classId }, 'createdAt', true, 100)
    const ids = tasks.map(t => t._id)

    let allSubs = []
    if (ids.length) {
      allSubs = await dbm.list(dbm.C.submissions, {
        taskId: dbm.cmd().in(ids)
      }, 'submitTime', true, 500)
    }
    let classMembers = []
    try {
      classMembers = await dbm.list(dbm.C.members, { classId }, 'createdAt', false, 500)
    } catch (e) { /* 空班级忽略 */ }

    const mySubs = allSubs.filter(s => {
      if (s.openid !== openid) return false
      if (!activeChild) return true
      return !s.memberId || s.memberId === activeChild._id
    })
    const myMap = {}
    mySubs.forEach(s => { myMap[s.taskId] = s })

    const byTask = {}
    allSubs.forEach(s => {
      const set = byTask[s.taskId] || (byTask[s.taskId] = {})
      submitKeys(s).forEach(k => { set[k] = true })
    })

    const now = Date.now()
    const list = tasks.map(t => {
      const s = myMap[t._id]
      const readAt = readState.get(openid, t._id)
      const latestActivity = Math.max(
        t.createdAt || 0,
        t.updatedAt || 0,
        (s && s.gradedAt) || 0
      )
      const teacherActivity = Object.keys(byTask[t._id] || {}).length
        ? allSubs
          .filter(x => x.taskId === t._id)
          .reduce((max, x) => Math.max(max, x.submitTime || 0), 0)
        : 0
      const newSubmission = teacherActivity > readAt
      const editedByOther = !!t.updatedAt && t.updatedAt > readAt && t.ownerId !== openid
      const unread = role === 'teacher'
        ? newSubmission || editedByOther
        : latestActivity > readAt

      return {
        _id: t._id,
        type: t.type,
        typeText: fmt.typeText(t.type),
        title: t.title,
        content: t.content,
        deadlineText: fmt.deadlineText(t.deadline),
        expired: !!t.deadline && t.deadline < now,
        timeText: fmt.fromNow(t.createdAt),
        status: s ? (s.status || 'submitted') : '',
        statusText: s ? fmt.statusText(s.status) : '',
        late: !!(s && (s.late || s.status === 'late')),
        archived: !!t.archived,
        pinned: !!t.pinned,
        unread,
        createdAt: t.createdAt || 0
      }
    })

    // 置顶优先，其次按发布时间倒序
    list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt)

    this.setData({
      allTasks: list,
      tasks: this.applyFilter(list, this.data.filterIndex),
      todo: this.buildTodo(role, list, allSubs, mySubs, classMembers, openid, now)
    })
  },

  applyFilter(list, index) {
    if (index === 1) return list.filter(t => !t.archived && !t.expired)
    if (index === 2) return list.filter(t => !t.archived && t.expired)
    if (index === 3) return list.filter(t => t.archived)
    return list.filter(t => !t.archived)
  },

  setFilter(e) {
    const index = Number(e.currentTarget.dataset.index)
    this.setData({ filterIndex: index, tasks: this.applyFilter(this.data.allTasks, index) })
  },

  buildTodo(role, tasks, allSubs, mySubs, classMembers, openid, now) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const activeTasks = tasks.filter(t => !t.archived)
    const activeIds = {}
    activeTasks.forEach(t => { activeIds[t._id] = true })
    const upcoming = activeTasks.filter(t =>
      t.deadline && t.deadline > now && t.deadline - now <= 86400000
    ).length

    if (role === 'teacher') {
      const pendingGrade = allSubs.filter(s =>
        activeIds[s.taskId] && s.status !== 'graded'
      ).length

      const submittedByTask = {}
      allSubs.forEach(s => {
        if (!activeIds[s.taskId]) return
        const set = submittedByTask[s.taskId] || (submittedByTask[s.taskId] = {})
        submitKeys(s).forEach(k => { set[k] = true })
      })
      const students = classMembers.filter(m => m.role !== 'teacher')
      let missing = 0
      activeTasks.forEach(t => {
        const set = submittedByTask[t._id] || {}
        missing += students.filter(m => !studentKeys(m).some(k => set[k])).length
      })

      return [
        { label: '待批改', value: pendingGrade, tone: 'orange' },
        { label: '未提交', value: missing, tone: 'red' },
        { label: '即将截止', value: upcoming, tone: 'blue' },
        { label: '今日新提交', value: allSubs.filter(s => s.submitTime >= today.getTime()).length, tone: 'green' }
      ]
    }

    const pendingSubmit = activeTasks.filter(t => !mySubs.some(s => s.taskId === t._id)).length
    const feedback = mySubs.filter(s =>
      s.status === 'graded' && (s.gradedAt || 0) > readState.get(openid, s.taskId)
    ).length
    const newNotice = activeTasks.filter(t => t.type === 'notice' && t.unread).length

    return [
      { label: '待提交', value: pendingSubmit, tone: 'orange' },
      { label: '新反馈', value: feedback, tone: 'green' },
      { label: '新通知', value: newNotice, tone: 'blue' },
      { label: '即将截止', value: upcoming, tone: 'red' }
    ]
  },

  switchClass(e) {
    const id = e.currentTarget.dataset.id
    const current = this.data.classes.find(c => c._id === id)
    if (!current) return
    app.globalData.classId = id
    app.globalData.role = current.role

    const children = this.data.myMembers.filter(m => m.classId === id && m.role !== 'teacher')
    const openid = app.globalData.openid
    const activeChild = childState.pick(openid, children, id)
    app.globalData.childId = activeChild ? activeChild._id : ''

    this.setData({
      current,
      role: current.role,
      children,
      activeChild,
      filterIndex: 0
    })
    app.ensureOpenid().then(oid =>
      this.loadTasks(id, oid, activeChild, current.role)
    )
  },

  switchChild() {
    const list = this.data.children
    if (list.length < 2) {
      return wx.showToast({ title: '当前班级没有多个孩子', icon: 'none' })
    }
    const items = list.slice(0, 6).map(m =>
      (m.studentName || m.name) + (m.studentNo ? ' ' + m.studentNo + '号' : '')
    )
    wx.showActionSheet({
      itemList: items,
      success: res => {
        const child = list[res.tapIndex]
        if (!child || !this.data.current) return
        childState.set(this.data.current._id, child._id)
        app.globalData.childId = child._id
        this.setData({ activeChild: child })
        app.ensureOpenid().then(openid =>
          this.loadTasks(this.data.current._id, openid, child, this.data.role)
        )
      },
      fail: () => {}
    })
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
