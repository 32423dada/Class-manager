const classService = require('../../utils/services/class');
const studentService = require('../../utils/services/student');
const auth = require('../../utils/services/auth');

const RELATIONS = ['学生本人', '妈妈', '爸爸', '爷爷', '奶奶', '姥姥', '姥爷', '其他'];

Page({
  data: {
    className: '未加入班级',
    children: [],
    currentId: '',
    editingId: '',
    name: '',
    studentNo: '',
    seat: '',
    avatar: '',
    relation: '',
    relations: RELATIONS,
    saving: false
  },
  onShow() {
    this.load();
  },
  load() {
    Promise.all([
      classService.getJoined(),
      studentService.listMine(auth.getUid()),
      studentService.getCurrent()
    ]).then(res => {
      const cls = res[0];
      const mine = res[1] || [];
      const cur = res[2];
      this.setData({
        className: cls ? cls.name : '未加入班级',
        children: mine.map(x => ({ id: x.id, name: x.name, relation: x.relation })),
        currentId: cur ? cur.id : ''
      });
      this.fill(cur);
    }).catch(() => {});
  },
  fill(s) {
    if (!s) {
      return this.setData({ editingId: '', name: '', studentNo: '', seat: '', avatar: '', relation: '' });
    }
    this.setData({
      editingId: s.id || '',
      name: s.name || '',
      studentNo: s.studentNo || '',
      seat: s.seat || '',
      avatar: s.avatar || '',
      relation: s.relation || ''
    });
  },
  pickChild(e) {
    const id = e.currentTarget.dataset.id;
    if (!id || id === this.data.editingId) return;
    studentService.setCurrent(id).then(() => {
      this.setData({ currentId: id });
      return studentService.getCurrent();
    }).then(s => this.fill(s)).catch(() => {});
  },
  addChild() {
    this.setData({ editingId: '', name: '', studentNo: '', seat: '', avatar: '', relation: '' });
    wx.showToast({ title: '填写新孩子的信息后保存', icon: 'none' });
  },
  onInput(e) {
    const key = e.currentTarget.dataset.key;
    const patch = {};
    patch[key] = e.detail.value;
    this.setData(patch);
  },
  onRelation(e) {
    this.setData({ relation: RELATIONS[e.detail.value] });
  },
  chooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: r => {
        const temp = r.tempFiles && r.tempFiles[0] ? r.tempFiles[0].tempFilePath : '';
        if (!temp) return;
        // 临时路径重启后失效，转存到本地用户目录
        wx.getFileSystemManager().saveFile({
          tempFilePath: temp,
          success: res => this.setData({ avatar: res.savedFilePath }),
          fail: () => this.setData({ avatar: temp })
        });
      }
    });
  },
  save() {
    if (this.data.saving) return;
    const name = this.data.name.trim();
    if (!name) return wx.showToast({ title: '请填写学生姓名', icon: 'none' });
    this.setData({ saving: true });
    classService.getJoined().then(cls => {
      return studentService.save({
        id: this.data.editingId || undefined,
        classId: cls ? cls.id : '',
        name,
        studentNo: this.data.studentNo.trim(),
        seat: this.data.seat.trim(),
        avatar: this.data.avatar,
        relation: this.data.relation
      }, { userId: auth.getUid() });
    }).then(stu => {
      this.setData({ saving: false, editingId: stu.id, currentId: stu.id });
      wx.showToast({ title: '已保存', icon: 'success' });
      this.load();
    }).catch(err => {
      this.setData({ saving: false });
      wx.showToast({ title: (err && err.message) || '保存失败，请重试', icon: 'none' });
    });
  }
});
