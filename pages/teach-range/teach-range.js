const teaching = require('../../utils/services/teaching');

const STAGES = ['幼儿园', '教培机构', '小学', '中学', '大中专院校', '其他'];
const GRADES = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级'];
const SUBJECTS = ['语文', '数学', '英语', '体育', '化学', '物理', '生物', '地理', '品德',
                  '美术', '音乐', '政治', '历史', '信息', '心理', '科学', '其他'];

// 把字符串数组转成带选中状态的列表（WXML 里不能用 indexOf，只能在 JS 里算好）
const toList = (arr, selected) => arr.map(name => ({ name, on: (selected || []).indexOf(name) >= 0 }));
const pick = arr => arr.filter(x => x.on).map(x => x.name);

Page({
  data: {
    stages: STAGES,
    stage: '小学',
    grades: toList(GRADES),
    subjects: toList(SUBJECTS),
    saving: false
  },
  onLoad() {
    teaching.getRange().then(range => {
      if (!range) return;
      this.setData({
        stage: range.stage || '小学',
        grades: toList(GRADES, range.grades),
        subjects: toList(SUBJECTS, range.subjects)
      });
    }).catch(() => {});
  },
  pickStage(e) {
    this.setData({ stage: e.currentTarget.dataset.v });
  },
  toggle(e) {
    const { list, idx } = e.currentTarget.dataset;
    const patch = {};
    patch[list + '[' + idx + '].on'] = !this.data[list][idx].on;
    this.setData(patch);
  },
  finish() {
    if (this.data.saving) return;
    const grades = pick(this.data.grades);
    const subjects = pick(this.data.subjects);
    if (!this.data.stage) return wx.showToast({ title: '请选择学段', icon: 'none' });
    if (!grades.length) return wx.showToast({ title: '请选择年级', icon: 'none' });
    if (!subjects.length) return wx.showToast({ title: '请选择科目', icon: 'none' });
    this.setData({ saving: true });
    teaching.saveRange({ stage: this.data.stage, grades, subjects }).then(() => {
      this.setData({ saving: false });
      wx.switchTab({ url: '/pages/home/home' });
    }).catch(err => {
      this.setData({ saving: false });
      wx.showToast({ title: (err && err.message) || '保存失败，请重试', icon: 'none' });
    });
  }
});
