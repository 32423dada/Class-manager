// pages/class-join/class-join.js 输入口令加入班级
const app = getApp()
const dbm = require('../../utils/db')

Page({
  data: {
    code: '',
    name: '',
    studentName: '',
    studentNo: '',
    role: 'parent',
    submitting: false
  },

  onLoad(query) {
    if (query.code) this.setData({ code: query.code.toUpperCase() })
    const me = app.globalData.me
    if (me && me.name) this.setData({ name: me.name })
  },

  onInput(e) {
    const key = e.currentTarget.dataset.key
    let v = e.detail.value
    if (key === 'code') v = v.toUpperCase().slice(0, 6)
    this.setData({ [key]: v })
  },

  setRole(e) {
    this.setData({ role: e.currentTarget.dataset.role })
  },

  async submit() {
    const d = this.data
    if (d.code.length !== 6) return wx.showToast({ title: '请输入 6 位班级口令', icon: 'none' })
    if (!d.name.trim()) return wx.showToast({ title: '请填写你的姓名', icon: 'none' })
    if (d.role === 'parent' && !d.studentName.trim()) {
      return wx.showToast({ title: '请填写孩子姓名', icon: 'none' })
    }
    if (d.submitting) return

    this.setData({ submitting: true })
    try {
      const r = await dbm.call('joinClass', {
        code: d.code,
        name: d.name.trim(),
        studentName: d.studentName.trim(),
        studentNo: d.studentNo.trim(),
        role: d.role
      }) || {}
      if (!r.ok) {
        wx.showToast({ title: r.msg || '加入失败', icon: 'none' })
        this.setData({ submitting: false })
        return
      }
      app.globalData.classId = r.classId
      app.globalData.role = d.role
      wx.showToast({ title: '已加入' })
      setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 600)
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加入失败，请重试', icon: 'none' })
      this.setData({ submitting: false })
    }
  }
})
