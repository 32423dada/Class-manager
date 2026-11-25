// pages/class-detail/class-detail.js 班级详情：成员与邀请
const app = getApp()
const dbm = require('../../utils/db')
const fmt = require('../../utils/format')

Page({
  data: {
    classId: '',
    detail: null,
    teachers: [],
    parents: [],
    role: 'parent',
    loading: true
  },

  onLoad(query) {
    this.setData({ classId: query.id })
  },

  onShow() {
    this.load()
  },

  onShareAppMessage() {
    const d = this.data.detail || {}
    return {
      title: (d.name || '班级') + ' 邀请你加入，口令 ' + (d.code || ''),
      path: '/pages/class-join/class-join?code=' + (d.code || '')
    }
  },

  async load() {
    if (!this.data.classId) return
    this.setData({ loading: true })
    try {
      const openid = await app.ensureOpenid()
      const detail = await dbm.get(dbm.C.classes, this.data.classId)
      if (!detail) {
        this.setData({ loading: false, detail: null })
        return
      }
      const members = await dbm.list(dbm.C.members, { classId: this.data.classId }, 'createdAt', false)
      const mine = members.find(m => m.openid === openid)
      const decorate = m => Object.assign({}, m, {
        avatarText: (m.studentName || m.name || '?').slice(0, 1)
      })
      this.setData({
        detail: Object.assign({}, detail, { createdText: fmt.formatDate(detail.createdAt) }),
        teachers: members.filter(m => m.role === 'teacher').map(decorate),
        parents: members.filter(m => m.role !== 'teacher').map(decorate),
        role: mine ? mine.role : 'parent',
        loading: false
      })
      app.globalData.role = mine ? mine.role : 'parent'
    } catch (e) {
      console.error(e)
      this.setData({ loading: false })
    }
  },

  copyCode() {
    const code = (this.data.detail || {}).code
    if (!code) return
    wx.setClipboardData({ data: code, success: () => wx.showToast({ title: '口令已复制' }) })
  },

  goPublish() {
    wx.navigateTo({ url: '/pages/task-publish/task-publish?classId=' + this.data.classId })
  },

  goStats() {
    wx.navigateTo({ url: '/pages/stats/stats?classId=' + this.data.classId })
  },

  // 老师移除成员（自己做不了自己）
  async removeMember(e) {
    const { id, name } = e.currentTarget.dataset
    const confirm = await new Promise(resolve => {
      wx.showModal({
        title: '移除成员',
        content: '确定把「' + name + '」移出班级？',
        success: res => resolve(res.confirm)
      })
    })
    if (!confirm) return
    try {
      await dbm.remove(dbm.C.members, id)
      await dbm.update(dbm.C.classes, this.data.classId, {
        memberCount: dbm.cmd().inc(-1)
      })
      this.load()
    } catch (err) {
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  }
})
