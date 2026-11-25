// pages/class-create/class-create.js 创建班级
const app = getApp()
const dbm = require('../../utils/db')
const fmt = require('../../utils/format')

Page({
  data: {
    name: '',
    school: '',
    gradeIndex: 0,
    grades: ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级', '初一', '初二', '初三', '高一', '高二', '高三'],
    teacherName: '',
    phone: '',
    code: fmt.genCode(),
    submitting: false
  },

  onLoad() {
    const me = app.globalData.me
    if (me && me.name) this.setData({ teacherName: me.name, phone: me.phone || '' })
  },

  onInput(e) {
    const key = e.currentTarget.dataset.key
    this.setData({ [key]: e.detail.value })
  },

  onGrade(e) {
    this.setData({ gradeIndex: Number(e.detail.value) })
  },

  refreshCode() {
    this.setData({ code: fmt.genCode() })
  },

  async submit() {
    const d = this.data
    if (!d.name.trim()) return wx.showToast({ title: '请填写班级名称', icon: 'none' })
    if (!d.teacherName.trim()) return wx.showToast({ title: '请填写你的姓名', icon: 'none' })
    if (d.submitting) return

    this.setData({ submitting: true })
    try {
      const openid = await app.ensureOpenid()
      const classId = await dbm.add(dbm.C.classes, {
        name: d.name.trim(),
        school: d.school.trim(),
        grade: d.grades[d.gradeIndex],
        code: d.code,
        ownerId: openid,
        ownerName: d.teacherName.trim(),
        memberCount: 1
      })

      // 创建者自动成为老师成员
      await dbm.add(dbm.C.members, {
        classId,
        openid,
        role: 'teacher',
        name: d.teacherName.trim(),
        phone: d.phone.trim(),
        studentName: '',
        studentNo: ''
      })

      // 记录用户资料，供下次自动填充
      const me = { name: d.teacherName.trim(), phone: d.phone.trim(), role: 'teacher' }
      app.globalData.me = me
      await dbm.call('login', { profile: me }).catch(() => {})

      app.globalData.classId = classId
      app.globalData.role = 'teacher'
      wx.showToast({ title: '班级已创建' })
      setTimeout(() => {
        wx.redirectTo({ url: '/pages/class-detail/class-detail?id=' + classId })
      }, 600)
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '创建失败：' + (e.errMsg || e.message || ''), icon: 'none' })
    }
    this.setData({ submitting: false })
  }
})
