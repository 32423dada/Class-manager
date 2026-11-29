// pages/task-publish/task-publish.js 发布 / 编辑通知、作业、打卡
const app = getApp()
const dbm = require('../../utils/db')
const up = require('../../utils/upload')
const fmt = require('../../utils/format')
const readState = require('../../utils/readState')

Page({
  data: {
    classId: '',
    editingId: '',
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
    images: [],        // 展示用：已有 + 新选
    originalImages: [], // 已保存到沙箱的旧图
    newImages: [],      // 本次新选的临时图片
    today: '',
    submitting: false
  },

  async onLoad(query) {
    const d = new Date()
    this.setData({
      today: fmt.formatDate(d.getTime()),
      deadlineDate: fmt.formatDate(d.getTime() + 86400000)
    })
    if (query.id) {
      wx.showLoading({ title: '加载中' })
      await this.loadTask(query.id)
      wx.hideLoading()
    } else {
      this.setData({ classId: query.classId || app.globalData.classId })
    }
  },

  async loadTask(id) {
    try {
      const task = await dbm.get(dbm.C.tasks, id)
      if (!task) {
        wx.showToast({ title: '任务不存在', icon: 'none' })
        return
      }
      const index = this.data.types.findIndex(t => t.key === task.type)
      this.setData({
        editingId: task._id,
        classId: task.classId,
        typeIndex: index > -1 ? index : 0,
        title: task.title || '',
        content: task.content || '',
        needDeadline: !!task.deadline,
        deadlineDate: task.deadline
          ? fmt.formatDate(task.deadline)
          : fmt.formatDate(Date.now() + 86400000),
        deadlineTime: task.deadline ? fmt.formatClock(task.deadline) : '20:00',
        images: (task.images || []).slice(),
        originalImages: (task.images || []).slice(),
        newImages: []
      })
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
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
      this.setData({
        images: this.data.images.concat(files),
        newImages: this.data.newImages.concat(files)
      })
    } catch (e) { /* 用户取消 */ }
  },

  removeImage(e) {
    const i = Number(e.currentTarget.dataset.index)
    const path = this.data.images[i]
    const images = this.data.images.slice()
    images.splice(i, 1)
    const newImages = this.data.newImages.filter(p => p !== path)
    const originalImages = this.data.originalImages.filter(p => p !== path)
    this.setData({ images, newImages, originalImages })
  },

  preview(e) {
    const src = e.currentTarget.dataset.src
    wx.previewImage({ current: src, urls: this.data.images })
  },

  async submit() {
    const d = this.data
    if (!d.title.trim()) return wx.showToast({ title: '请填写标题', icon: 'none' })
    if (d.submitting) return

    let deadline = 0
    if (d.needDeadline) {
      const ts = new Date(d.deadlineDate.replace(/-/g, '/') + ' ' + d.deadlineTime + ':00').getTime()
      if (isNaN(ts) || ts < Date.now()) {
        return wx.showToast({ title: '截止时间要晚于现在', icon: 'none' })
      }
      deadline = ts
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: d.editingId ? '保存中' : '发布中' })
    try {
      const newFiles = d.newImages.length ? await up.uploadImages(d.newImages, 'task') : []
      const me = app.globalData.me || {}
      const type = d.types[d.typeIndex].key
      const patch = {
        type,
        title: d.title.trim(),
        content: d.content.trim(),
        images: d.originalImages.concat(newFiles),
        deadline,
        updatedAt: Date.now(),
        edited: true
      }

      let taskId = d.editingId
      if (taskId) {
        await dbm.update(dbm.C.tasks, taskId, patch)
        readState.resetTask(taskId)
      } else {
        taskId = await dbm.add(dbm.C.tasks, Object.assign(patch, {
          classId: d.classId,
          ownerId: app.globalData.openid,
          ownerName: me.name || '老师'
        }))
      }

      wx.hideLoading()
      wx.showToast({ title: taskId && d.editingId ? '已保存' : '已发布' })
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/task-detail/task-detail?id=' + taskId })
      }, 600)
    } catch (e) {
      wx.hideLoading()
      console.error(e)
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
      this.setData({ submitting: false })
    }
  }
})
