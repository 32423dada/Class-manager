// pages/task-publish/task-publish.js 发布通知/作业/打卡
const app = getApp()
const dbm = require('../../utils/db')
const up = require('../../utils/upload')
const fmt = require('../../utils/format')

Page({
  data: {
    classId: '',
    types: [
      { key: 'homework', text: '作业' },
      { key: 'notice', text: '通知' },
      { key: 'checkin', text: '打卡' }
    ],
    typeIndex: 0,
    title: '',
    content: '',
    needDeadline: true,
    deadlineDate: '',
    deadlineTime: '20:00',
    images: [],       // 本地临时路径
    today: '',
    submitting: false
  },

  onLoad(query) {
    const d = new Date()
    this.setData({
      classId: query.classId || app.globalData.classId,
      today: fmt.formatDate(d.getTime()),
      deadlineDate: fmt.formatDate(d.getTime() + 86400000)
    })
  },

  onType(e) {
    this.setData({ typeIndex: Number(e.detail.value) })
  },

  onInput(e) {
    this.setData({ [e.currentTarget.dataset.key]: e.detail.value })
  },

  onDeadlineToggle(e) {
    this.setData({ needDeadline: e.detail.value })
  },

  onDate(e) {
    this.setData({ deadlineDate: e.detail.value })
  },

  onTime(e) {
    this.setData({ deadlineTime: e.detail.value })
  },

  async chooseImage() {
    const left = 9 - this.data.images.length
    if (left <= 0) return
    try {
      const res = await wx.chooseMedia({ count: left, mediaType: ['image'], sizeType: ['compressed'] })
      const files = res.tempFiles.map(f => f.tempFilePath)
      this.setData({ images: this.data.images.concat(files) })
    } catch (e) { /* 用户取消 */ }
  },

  removeImage(e) {
    const i = e.currentTarget.dataset.index
    const images = this.data.images.slice()
    images.splice(i, 1)
    this.setData({ images })
  },

  preview(e) {
    wx.previewImage({ current: e.currentTarget.dataset.src, urls: this.data.images })
  },

  async submit() {
    const d = this.data
    if (!d.title.trim()) return wx.showToast({ title: '请填写标题', icon: 'none' })
    if (d.submitting) return

    let deadline = 0
    if (d.needDeadline) {
      const ts = new Date(d.deadlineDate.replace(/-/g, '/') + ' ' + d.deadlineTime + ':00').getTime()
      if (isNaN(ts) || ts < Date.now()) return wx.showToast({ title: '截止时间要晚于现在', icon: 'none' })
      deadline = ts
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: '发布中' })
    try {
      let fileIDs = []
      if (d.images.length) fileIDs = await up.uploadImages(d.images, 'task')

      const me = app.globalData.me || {}
      const type = d.types[d.typeIndex].key
      const taskId = await dbm.add(dbm.C.tasks, {
        classId: d.classId,
        type,
        title: d.title.trim(),
        content: d.content.trim(),
        images: fileIDs,
        deadline,
        ownerId: app.globalData.openid,
        ownerName: (me.name || '老师')
      })

      wx.hideLoading()
      wx.showToast({ title: '已发布' })
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/task-detail/task-detail?id=' + taskId })
      }, 600)
    } catch (e) {
      wx.hideLoading()
      console.error(e)
      wx.showToast({ title: '发布失败，请重试', icon: 'none' })
      this.setData({ submitting: false })
    }
  }
})
