const classService = require('../../utils/services/class');
const userService = require('../../utils/services/user');

const RELATIONS = ['班主任', '任课老师', '家委', '班委', '其他'];
// 创建班级时的"关系"决定身份类型，未选关系则沿用进来时的身份
const ROLE_BY_RELATION = { '班主任': '教师', '任课老师': '教师', '家委': '班委/家委', '班委': '班委/家委' };

Page({
  data: {
    stage: '',
    grade: '',
    classes: [],
    school: '',
    defaultName: '',
    name: '',
    count: '',
    owner: '',
    relation: '',
    relations: RELATIONS,
    saving: false
  },
  onLoad(o) {
    const grade = decodeURIComponent(o.grade || '');
    const classes = decodeURIComponent(o.classes || '').split(',').filter(Boolean);
    const school = decodeURIComponent(o.school || '');
    const defaultName = grade + (classes[0] || '');
    const me = (getApp().globalData.user || {}).name || '';
    this.setData({
      stage: decodeURIComponent(o.stage || ''),
      grade,
      classes,
      school,
      defaultName,
      name: defaultName,
      owner: me
    });
  },
  onName(e) { this.setData({ name: e.detail.value }); },
  onCount(e) { this.setData({ count: e.detail.value }); },
  onOwner(e) { this.setData({ owner: e.detail.value }); },
  onRelation(e) { this.setData({ relation: RELATIONS[e.detail.value] }); },
  save() {
    if (this.data.saving) return;
    const name = this.data.name.trim();
    const owner = this.data.owner.trim();
    if (!name) return wx.showToast({ title: '请填写班级名称', icon: 'none' });
    if (!owner) return wx.showToast({ title: '请填写您的姓名', icon: 'none' });
    const cur = getApp().globalData.user || {};
    const role = ROLE_BY_RELATION[this.data.relation] || cur.role || '班委/家委';
    this.setData({ saving: true });
    // 先定稿身份姓名+角色，班级归属才会写入稳定的身份作用域
    userService.saveIdentity({ role, name: owner }).then(() => {
      return classService.createClass({
        name,
        owner,
        school: this.data.school,
        grade: this.data.grade,
        stage: this.data.stage,
        count: this.data.count
      });
    }).then(cls => {
      return userService.saveIdentity({
        role,
        name: owner,
        className: cls.name,
        relation: this.data.relation || '',
        school: this.data.school || '未填写'
      });
    }).then(identity => {
      getApp().applyIdentity(identity);
      this.setData({ saving: false });
      wx.showToast({ title: '班级创建成功', icon: 'success' });
      setTimeout(() => wx.switchTab({ url: '/pages/home/home' }), 600);
    }).catch(err => {
      this.setData({ saving: false });
      wx.showToast({ title: (err && err.message) || '创建失败，请重试', icon: 'none' });
    });
  },
  openHelp() {
    wx.navigateTo({ url: '/pages/help/help' });
  }
});
