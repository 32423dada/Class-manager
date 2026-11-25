// pages/task-submit/task-submit.js 家长/学生提交
const app = getApp()
const dbm = require('../../utils/db')
const up = require('../../utils/upload')
const fmt = require('../../utils/format')

Page({
  data: {
    taskId: '',
    task: null,
    content: '',
    existingFiles: [],   // 已提交到云存储的 fileID
    existingUrls: [],    // 对应的临时链接，用于展示
    localImages: [],     // 新选的本地图片
    submissionId: '',
    expired: false,
    submitting: false,
    loading: true
  },

  onLoad(query) {
    this.setData({ taskId: query.id })
    this.load()
  },

  async load() {
    try {
      const openid = await app.ensureOpenid()
      const task = await dbm.get(dbm.C.tasks, this.data.taskId)
      if (!task) {
        this.setData({ loading: false })
        return
      }
      const mine = await dbm.list(dbm.C.submissions, { taskId: this.data.taskId, openid }, 'submitTime', true, 1)
      const sub = mine[0]
      let urls = []
      if (sub && sub.images && sub.images.length) {
        urls = await up.tempUrls(sub.images)
      }
      this.setData({
        task: Object.assign({}, task, {
          typeText: fmt.typeText(task.type),
          deadlineText: fmt.deadlineText(task.deadline)
        }),
        expired: !!task.deadline && task.deadline < Date.now(),
        content: sub ? sub.content : '',
        submissionId: sub ? sub._id : '',
        existingFiles: (sub && sub.images) ? sub.images.slice() : [],
        existingUrls: urls,
        loading: false
      })
      app.globalData.role = 'parent'
    } catch (e) {
      console.error(e)
      this.setData({ loading: false })
    }
  },

  onInput(e) {
    this.setData({ content: e.detail.value })
  },

  async chooseImage() {
    const left = 9 - (this.data.existingFiles.length + this.data.localImages.length)
    if (left <= 0) return
    try {
      const res = await wx.chooseMedia({ count: left, mediaType: ['image'], sizeType: ['compressed'] })
      const files = res.tempFiles.map(f => f.tempFilePath)
      this.setData({ localImages: this.data.localImages.concat(files) })
    } catch (e) { /* 用户取消 */ }
  },

  removeLocal(e) {
    const i = e.currentTarget.dataset.index
    const arr = this.data.localImages.slice()
    arr.splice(i, 1)
    this.setData({ localImages: arr })
  },

  removeExisting(e) {
    const i = e.currentTarget.dataset.index
    const files = this.data.existingFiles.slice()
    const urls = this.data.existingUrls.slice()
    files.splice(i, 1)
    urls.splice(i, 1)
    this.setData({ existingFiles: files, existingUrls: urls })
  },

  preview(e) {
    const { src, urls } = e.currentTarget.dataset
    wx.previewImage({ current: src, urls })
  },

  async submit() {
    const d = this.data
    if (d.expired) return wx.showToast({ title: '已过截止时间', icon: 'none' })
    const total = d.existingFiles.length + d.localImages.length
    if (!d.content.trim() && !total) {
      return wx.showToast({ title: '写点内容或上传图片', icon: 'none' })
    }
    if (d.submitting) return

    this.setData({ submitting: true })
    wx.showLoading({ title: '提交中' })
    try {
      const openid = await app.ensureOpenid()
      const members = await dbm.list(dbm.C.members, { openid, classId: d.task.classId }, 'createdAt', false, 1)
      const me = members[0] || {}

      // 只上传新增图片，保留已有 fileID
      const newFiles = d.localImages.length ? await up.uploadImages(d.localImages, 'submit') : []
      const payload = {
        content: d.content.trim(),
        images: d.existingFiles.concat(newFiles),
        submitTime: Date.now(),
        status: 'submitted',
        studentName: me.studentName || me.name || '',
        studentNo: me.studentNo || ''
      }

      if (d.submissionId) {
        await dbm.update(dbm.C.submissions, d.submissionId, payload)
      } else {
        payload.taskId = d.taskId
        payload.classId = d.task.classId
        payload.openid = openid
        await dbm.add(dbm.C.submissions, payload)
      }

      wx.hideLoading()
      wx.showToast({ title: '提交成功' })
      setTimeout(() => wx.navigateBack(), 600)
    } catch (e) {
      wx.hideLoading()
      console.error(e)
      wx.showToast({ title: '提交失败，请重试', icon: 'none' })
      this.setData({ submitting: false })
    }
  }
})
