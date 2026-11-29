// pages/task-submit/task-submit.js 家长/学生提交（迟交、补充说明、历史版本、语音视频）
const app = getApp()
const dbm = require('../../utils/db')
const up = require('../../utils/upload')
const fmt = require('../../utils/format')
const childState = require('../../utils/childState')

const MAX_MEDIA = 9
const MAX_VIDEO_SIZE = 20 * 1024 * 1024
const MAX_AUDIO_SIZE = 5 * 1024 * 1024

function cleanMedia(list = []) {
  return list.map(x => ({
    path: x.path,
    thumb: x.thumb || '',
    duration: x.duration || 0,
    size: x.size || 0
  }))
}

Page({
  data: {
    taskId: '',
    task: null,
    content: '',
    note: '',
    existingFiles: [],
    existingUrls: [],
    localImages: [],
    existingVideos: [],
    newVideos: [],
    existingAudios: [],
    newAudios: [],
    existingHistory: [],
    oldContent: '',
    oldNote: '',
    oldSubmitTime: 0,
    submissionId: '',
    memberId: '',
    activeChild: null,
    expired: false,
    archived: false,
    isCheckin: false,
    submitting: false,
    loading: true,
    recording: false,
    recordSeconds: 0
  },

  async onLoad(query) {
    this.setData({ taskId: query.id })
    await this.load()
  },

  onUnload() {
    if (this.recordTimer) clearInterval(this.recordTimer)
    if (this.recorder) {
      try { this.recorder.stop() } catch (e) { /* 忽略 */ }
    }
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
        this.setData({ loading: false })
        return
      }

      const members = await dbm.list(dbm.C.members, { openid, classId: task.classId }, 'createdAt', false, 200)
      const activeChild = childState.pick(openid, members, task.classId)
      const all = await dbm.list(dbm.C.submissions, { taskId: this.data.taskId }, 'submitTime', true, 300)
      let sub = null
      if (activeChild) {
        sub = all.find(s => s.openid === openid && s.memberId === activeChild._id) ||
          all.find(s => s.openid === openid && !s.memberId)
      } else {
        sub = all.find(s => s.openid === openid) || null
      }

      let urls = []
      if (sub && sub.images && sub.images.length) urls = await up.tempUrls(sub.images)
      const decorate = list => (list || []).map(x => Object.assign({}, x, {
        durationText: fmt.formatDuration(x.duration || 0)
      }))

      this.setData({
        task: Object.assign({}, task, {
          typeText: fmt.typeText(task.type),
          deadlineText: fmt.deadlineText(task.deadline)
        }),
        expired: !!task.deadline && task.deadline < Date.now(),
        archived: !!task.archived,
        isCheckin: task.type === 'checkin',
        content: sub ? sub.content || '' : '',
        note: sub ? sub.note || '' : '',
        submissionId: sub ? sub._id : '',
        memberId: activeChild ? activeChild._id : '',
        activeChild,
        existingFiles: sub && sub.images ? sub.images.slice() : [],
        existingUrls: urls,
        existingVideos: decorate(sub && sub.videos),
        existingAudios: decorate(sub && sub.audios),
        existingHistory: sub && sub.history ? sub.history.slice() : [],
        oldContent: sub ? sub.content || '' : '',
        oldNote: sub ? sub.note || '' : '',
        oldSubmitTime: sub ? sub.submitTime || 0 : 0,
        loading: false
      })
      app.globalData.role = 'parent'
      app.globalData.childId = activeChild ? activeChild._id : ''
    } catch (e) {
      console.error(e)
      this.setData({ loading: false })
    }
  },

  onInput(e) {
    this.setData({ [e.currentTarget.dataset.key]: e.detail.value })
  },

  mediaCount() {
    const d = this.data
    return d.existingFiles.length + d.localImages.length +
      d.existingVideos.length + d.newVideos.length +
      d.existingAudios.length + d.newAudios.length
  },

  async chooseImage() {
    const left = MAX_MEDIA - this.mediaCount()
    if (left <= 0) return wx.showToast({ title: '最多 9 个文件', icon: 'none' })
    try {
      const res = await wx.chooseMedia({ count: left, mediaType: ['image'], sizeType: ['compressed'] })
      const files = res.tempFiles.map(f => f.tempFilePath)
      this.setData({ localImages: this.data.localImages.concat(files) })
    } catch (e) { /* 用户取消 */ }
  },

  async chooseVideo() {
    if (!this.data.isCheckin) return
    const left = MAX_MEDIA - this.mediaCount()
    if (left <= 0) return wx.showToast({ title: '最多 9 个文件', icon: 'none' })
    try {
      const res = await wx.chooseMedia({
        count: left,
        mediaType: ['video'],
        sourceType: ['album', 'camera'],
        maxDuration: 60
      })
      const picked = []
      let tooLarge = 0
      res.tempFiles.forEach(f => {
        const size = f.size || up.fileSize(f.tempFilePath)
        if (size > MAX_VIDEO_SIZE) { tooLarge++; return }
        picked.push({
          path: f.tempFilePath,
          thumb: f.thumbTempFilePath || '',
          duration: Math.round(f.duration || 0),
          size
        })
      })
      this.setData({
        newVideos: this.data.newVideos.concat(picked).map(x => Object.assign({}, x, {
          durationText: fmt.formatDuration(x.duration)
        }))
      })
      if (tooLarge) wx.showToast({ title: '视频超过 20MB 已跳过', icon: 'none' })
    } catch (e) { /* 用户取消 */ }
  },

  ensureRecordAuth() {
    return new Promise(resolve => {
      wx.getSetting({
        success: res => {
          if (res.authSetting['scope.record']) return resolve(true)
          wx.authorize({
            scope: 'scope.record',
            success: () => resolve(true),
            fail: () => {
              wx.showModal({
                title: '需要录音权限',
                content: '请在设置中允许使用麦克风后重试。',
                success: r => {
                  if (!r.confirm) return resolve(false)
                  wx.openSetting({
                    success: s => resolve(!!s.authSetting['scope.record']),
                    fail: () => resolve(false)
                  })
                },
                fail: () => resolve(false)
              })
            }
          })
        },
        fail: () => resolve(false)
      })
    })
  },

  async startRecord() {
    const d = this.data
    if (!d.isCheckin || d.recording) return
    if (this.mediaCount() >= MAX_MEDIA) return wx.showToast({ title: '最多 9 个文件', icon: 'none' })
    const allowed = await this.ensureRecordAuth()
    if (!allowed) return wx.showToast({ title: '未获得录音权限', icon: 'none' })

    const mgr = wx.getRecorderManager()
    this.recorder = mgr
    mgr.onStop(res => {
      if (this.recordTimer) clearInterval(this.recordTimer)
      this.recordTimer = null
      const size = up.fileSize(res.tempFilePath)
      if (size > MAX_AUDIO_SIZE) {
        wx.showToast({ title: '录音超过 5MB 已跳过', icon: 'none' })
      } else {
        const item = {
          path: res.tempFilePath,
          thumb: '',
          duration: Math.round((res.duration || 0) / 1000),
          size
        }
        this.setData({
          newAudios: this.data.newAudios.concat(Object.assign({}, item, {
            durationText: fmt.formatDuration(item.duration)
          }))
        })
      }
      this.setData({ recording: false, recordSeconds: 0 })
    })
    mgr.onError(() => {
      if (this.recordTimer) clearInterval(this.recordTimer)
      this.setData({ recording: false, recordSeconds: 0 })
      wx.showToast({ title: '录音失败', icon: 'none' })
    })
    mgr.start({
      duration: 60000,
      sampleRate: 44100,
      numberOfChannels: 1,
      encodeBitRate: 48000,
      format: 'mp3'
    })
    this.setData({ recording: true, recordSeconds: 0 })
    this.recordTimer = setInterval(() => {
      this.setData({ recordSeconds: this.data.recordSeconds + 1 })
    }, 1000)
  },

  stopRecord() {
    if (this.recorder && this.data.recording) this.recorder.stop()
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

  removeLocal(e) {
    const i = Number(e.currentTarget.dataset.index)
    const arr = this.data.localImages.slice()
    arr.splice(i, 1)
    this.setData({ localImages: arr })
  },

  removeExisting(e) {
    const i = Number(e.currentTarget.dataset.index)
    const files = this.data.existingFiles.slice()
    const urls = this.data.existingUrls.slice()
    files.splice(i, 1)
    urls.splice(i, 1)
    this.setData({ existingFiles: files, existingUrls: urls })
  },

  removeVideo(e) {
    const { group, index } = e.currentTarget.dataset
    const i = Number(index)
    const key = group === 'existing' ? 'existingVideos' : 'newVideos'
    const arr = this.data[key].slice()
    arr.splice(i, 1)
    this.setData({ [key]: arr })
  },

  removeAudio(e) {
    const { group, index } = e.currentTarget.dataset
    const i = Number(index)
    const key = group === 'existing' ? 'existingAudios' : 'newAudios'
    const arr = this.data[key].slice()
    arr.splice(i, 1)
    this.setData({ [key]: arr })
  },

  preview(e) {
    const { src, urls } = e.currentTarget.dataset
    wx.previewImage({ current: src, urls })
  },

  async submit() {
    const d = this.data
    if (d.archived) return wx.showToast({ title: '任务已归档', icon: 'none' })
    if (!d.content.trim() && !d.note.trim() && this.mediaCount() === 0) {
      return wx.showToast({ title: '写点内容或上传文件', icon: 'none' })
    }
    if (d.submitting) return

    this.setData({ submitting: true })
    wx.showLoading({ title: '提交中' })
    try {
      const openid = await app.ensureOpenid()
      const newImages = d.localImages.length ? await up.uploadImages(d.localImages, 'submit') : []
      const newVideos = d.newVideos.length ? await up.uploadMedias(cleanMedia(d.newVideos), 'submit-video') : []
      const newAudios = d.newAudios.length ? await up.uploadMedias(cleanMedia(d.newAudios), 'submit-audio') : []

      const history = d.submissionId ? d.existingHistory.concat([{
        content: d.oldContent,
        note: d.oldNote,
        images: d.existingFiles.slice(),
        videos: cleanMedia(d.existingVideos),
        audios: cleanMedia(d.existingAudios),
        submitTime: d.oldSubmitTime || Date.now()
      }]).slice(-10) : []

      const payload = {
        content: d.content.trim(),
        note: d.note.trim(),
        images: d.existingFiles.concat(newImages),
        videos: cleanMedia(d.existingVideos).concat(newVideos),
        audios: cleanMedia(d.existingAudios).concat(newAudios),
        history,
        submitTime: Date.now(),
        status: d.expired ? 'late' : 'submitted',
        late: d.expired,
        studentName: d.activeChild
          ? (d.activeChild.studentName || d.activeChild.name)
          : (app.globalData.me && app.globalData.me.name) || '',
        studentNo: d.activeChild ? d.activeChild.studentNo || '' : '',
        memberId: d.memberId || ''
      }

      if (d.submissionId) {
        await dbm.update(dbm.C.submissions, d.submissionId, payload)
      } else {
        await dbm.add(dbm.C.submissions, Object.assign(payload, {
          taskId: d.taskId,
          classId: d.task.classId,
          openid
        }))
      }

      wx.hideLoading()
      wx.showToast({ title: d.expired ? '迟交成功' : '提交成功' })
      setTimeout(() => wx.navigateBack(), 600)
    } catch (e) {
      wx.hideLoading()
      console.error(e)
      wx.showToast({ title: '提交失败，请重试', icon: 'none' })
      this.setData({ submitting: false })
    }
  }
})
