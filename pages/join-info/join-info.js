const userService = require('../../utils/services/user');
const classService = require('../../utils/services/class');
const storage = require('../../utils/services/storage');

const ROLE_TEXT = { student: '学生', parent: '家长', teacher: '老师' };
const ROLE_MAP = { student: '家长/学生', parent: '家长/学生', teacher: '教师' };
const ROLE_SUB = {
  student: '作为学生加入班级小管家，提高沟通效率',
  parent: '作为家长加入班级小管家，随时了解孩子的表现',
  teacher: '作为老师加入班级小管家，提高沟通效率'
};
const RELATIONS = ['学生本人', '妈妈', '爸爸', '爷爷', '奶奶', '姥姥', '姥爷', '其他'];
const SCHOOLS = ['向阳实验小学', '第二实验小学', '第一中学', '其他'];

Page({
  data: {
    classId: '',
    className: '',
    owner: '',
    banner: '',
    subText: '',
    role: 'student',
    roleText: '学生',
    isParent: false,
    name: '',
    relation: '',
    relations: RELATIONS,
    phone: '',
    school: '',
    schools: SCHOOLS,
    agreed: false,
    saving: false
  },
  onLoad(o) {
    const role = o.role || 'student';
    const classId = decodeURIComponent(o.classId || '');
    const className = decodeURIComponent(o.className || '');
    const owner = decodeURIComponent(o.owner || '老师');
    const me = (getApp().globalData.user || {}).name || '您';
    this.setData({
      classId,
      role,
      roleText: ROLE_TEXT[role] || '学生',
      subText: ROLE_SUB[role] || ROLE_SUB.student,
      isParent: role === 'parent',
      className,
      owner,
      banner: (me ? me + '，' : '') + '正在填写入班信息'
    });
  },
  onName(e) {
    this.setData({ name: e.detail.value });
  },
  onRelation(e) {
    this.setData({ relation: RELATIONS[e.detail.value] });
  },
  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },
  onSchool(e) {
    this.setData({ school: SCHOOLS[e.detail.value] });
  },
  toggleAgree() {
    this.setData({ agreed: !this.data.agreed });
  },
  openPrivacy() {
    wx.navigateTo({ url: '/pages/privacy/privacy' });
  },
  save() {
    if (this.data.saving) return;
    const name = this.data.name.trim();
    const phone = this.data.phone.trim();
    if (!name) return wx.showToast({ title: '请填写学生姓名', icon: 'none' });
    if (this.data.isParent && !this.data.relation) return wx.showToast({ title: '请选择与孩子的关系', icon: 'none' });
    if (!/^1\d{10}$/.test(phone)) return wx.showToast({ title: '请填写正确的手机号', icon: 'none' });
    if (!this.data.agreed) return wx.showToast({ title: '请先同意用户隐私协议', icon: 'none' });

    const cls = {
      id: this.data.classId,
      name: this.data.className || '未加入班级',
      owner: this.data.owner || ''
    };
    this.setData({ saving: true });
    const targetRole = ROLE_MAP[this.data.role] || '家长/学生';
    const subRole = this.data.role === 'student' ? '学生' : (this.data.role === 'parent' ? '家长' : '');
    userService.listIdentities().then(list => {
      // 同角色同子类型已有身份时复用，避免每次入班都新增一个身份
      const hit = (list || []).find(i => i.role === targetRole &&
        (targetRole !== '家长/学生' || (i.subRole || '') === subRole));
      const patch = {
        name,
        role: targetRole,
        subRole,
        school: this.data.school || '未填写',
        relation: this.data.relation || '',
        className: cls.name
      };
      if (hit) patch.id = hit.id;
      return userService.saveIdentity(patch);
    }).then(identity => {
      storage.write('phone', phone);
      getApp().applyIdentity(identity);
      // 老师凭口令直接入班，不再走审核
      if (identity.role === '教师') {
        if (!cls.id) {
          this.setData({ saving: false });
          wx.navigateTo({ url: '/pages/teach-range/teach-range' });
          return;
        }
        return classService.requestJoin(cls, { student: '', role: 'teacher', phone }).then(() => {
          this.setData({ saving: false });
          wx.showToast({ title: '已加入班级', icon: 'success' });
          setTimeout(() => wx.navigateTo({ url: '/pages/teach-range/teach-range' }), 600);
        });
      }
      if (!cls.id) {
        this.setData({ saving: false });
        wx.switchTab({ url: '/pages/home/home' });
        return;
      }
      return classService.requestJoin(cls, {
        student: name,
        relation: this.data.relation,
        phone,
        role: this.data.role
      }).then(res => {
        this.setData({ saving: false });
        const approved = res && res.status === 'approved';
        wx.showToast({
          title: approved ? '已加入班级' : '已提交申请，等待老师同意',
          icon: approved ? 'success' : 'none'
        });
        setTimeout(() => wx.switchTab({ url: '/pages/home/home' }), approved ? 600 : 800);
      });
    }).catch(err => {
      this.setData({ saving: false });
      wx.showToast({ title: (err && err.message) || '保存失败，请重试', icon: 'none' });
    });
  },
  openHelp() {
    wx.navigateTo({ url: '/pages/help/help' });
  },
  goHome() {
    wx.switchTab({ url: '/pages/home/home' });
  }
});
