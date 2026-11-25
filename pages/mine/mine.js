// pages/mine/mine.js 我的：资料、我的班级、入口
const app = getApp()
const dbm = require('../../utils/db')
const config = require('../../utils/config')

Page({
  data: {
    openid: '',
    me: null,
    classes: [],
    editing: false,
    localMode: config.local,
    form: { name: '', phone: '' }
  },

  onShow() {
    this.load()
  },

  async load() {
    try {
      const openid = await app.ensureOpenid()
      const users = await dbm.list(dbm.C.users, { openid }, 'createdAt', false, 1)
      const me = users[0] || app.globalData.me || { name: '', phone: '' }
      const members = await dbm.list(dbm.C.members, { openid }, 'createdAt', false)
      const classes = await dbm.getByIds(dbm.C.classes, members.map(m => m.classId))
      const roleMap = {}
      members.forEach(m => { roleMap[m.classId] = m.role })
      this.setData({
        openid,
        me,
        avatarText: (me.name || '我').slice(0, 1),
        classes: classes.map(c => ({
          _id: c._id,
          name: c.name,
          code: c.code,
          role: roleMap[c._id] === 'teacher' ? '老师' : '家长'
        })),
        form: { name: (me && me.name) || '', phone: (me && me.phone) || '' }
      })
    } catch (e) {
      console.error(e)
    }
  },

  startEdit() {
    this.setData({ editing: true })
  },

  cancelEdit() {
    this.setData({ editing: false })
  },

  onInput(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ ['form.' + key]: e.detail.value })
  },

  async saveProfile() {
    const { name, phone } = this.data.form
    if (!name.trim()) return wx.showToast({ title: '请填姓名', icon: 'none' })
    try {
      await dbm.call('login', { profile: { name: name.trim(), phone: phone.trim() } })
      app.globalData.me = { name: name.trim(), phone: phone.trim() }
      wx.showToast({ title: '已保存' })
      this.setData({ editing: false })
      this.load()
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
  },

  goClass(e) {
    wx.navigateTo({ url: '/pages/class-detail/class-detail?id=' + e.currentTarget.dataset.id })
  },

  goJoin() {
    wx.navigateTo({ url: '/pages/class-join/class-join' })
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/class-create/class-create' })
  },

  about() {
    wx.showModal({
      title: '关于',
      content: '班级小管家（自研版）示例项目：原生小程序 + 云开发。\n学生姓名、成绩等属个人信息，请仅用于本班教学管理。',
      showCancel: false
    })
  },

  // 仅本地模式：清空本地数据并重新灌入种子数据
  resetLocal() {
    wx.showModal({
      title: '重置本地数据',
      content: '会清空当前所有班级、成员、任务与提交，并恢复示例数据。',
      success: res => {
        if (!res.confirm) return
        require('../../utils/localdb').reset()
        require('../../utils/seed').seed(true)
        app.globalData.classId = ''
        wx.showToast({ title: '已重置' })
        this.load()
      }
    })
  },

  copyOpenid() {
    wx.setClipboardData({ data: this.data.openid })
  }
})
