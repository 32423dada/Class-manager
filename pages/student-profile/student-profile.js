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
    parents: [],
    parentCount: 0,
    bindId: '',
    bindName: '',
    saving: false
  },
  onLoad(o) {
    // 家人通过分享卡片进入：带上要绑定的学生 id
    if (o && o.bind) {
      this.setData({
        bindId: decodeURIComponent(o.bind),
        bindName: decodeURIComponent(o.name || '')
      });
    }
  },
  onShow() {
    this.load();
  },
  load() {
    if (this.data.bindId) return this.loadBind();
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
        children: mine.map(x => ({ id: x.id, name: x.name, relation: x.relation, avatar: x.avatar || '' })),
        currentId: cur ? cur.id : ''
      });
      this.fill(cur);
      this.loadParents(cur && cur.id);
    }).catch(() => {});
  },
  loadBind() {
    studentService.getStudent(this.data.bindId).then(s => {
      if (!s) {
        this.setData({ bindId: '', bindName: '' });
        wx.showToast({ title: '邀请已失效，请让家人重新分享', icon: 'none' });
        return this.load();
      }
      this.setData({ bindName: this.data.bindName || s.name });
      this.loadParents(s.id);
    }).catch(() => {});
  },
  loadParents(studentId) {
    if (!studentId) return this.setData({ parents: [], parentCount: 0 });
    studentService.listParents(studentId).then(list => {
      const uid = auth.getUid();
      this.setData({
        parents: list.map(b => ({
          id: b.id,
          name: b.userName || (b.userId === uid ? '我' : '家人'),
          relation: b.relation || '家长',
          self: !!uid && b.userId === uid
        })),
        parentCount: list.length
      });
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
    }).then(s => {
      this.fill(s);
      this.loadParents(s && s.id);
    }).catch(() => {});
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
    const user = getApp().globalData.user || {};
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
      // 顺手补上绑定人称呼，方便家庭成员页展示（失败不影响档案已保存）
      return studentService.bindExisting(stu.id, {
        relation: this.data.relation || '家长',
        userName: user.name || ''
      }).catch(() => {});
    }).then(() => this.load()).catch(err => {
      this.setData({ saving: false });
      wx.showToast({ title: (err && err.message) || '保存失败，请重试', icon: 'none' });
    });
  },

  /* ===== 家人邀请绑定 ===== */
  confirmBind() {
    const id = this.data.bindId;
    if (!id) return;
    const user = getApp().globalData.user || {};
    studentService.bindExisting(id, {
      relation: this.data.relation || '家长',
      userName: user.name || ''
    }).then(() => {
      wx.showToast({ title: '已绑定该学生', icon: 'success' });
      this.setData({ bindId: '', bindName: '' });
      this.load();
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '绑定失败', icon: 'none' });
    });
  },
  cancelBind() {
    this.setData({ bindId: '', bindName: '' });
    this.load();
    wx.navigateBack({ fail: () => {} });
  },

  /* ===== 解除绑定 ===== */
  unbind() {
    const id = this.data.editingId;
    if (!id) return;
    wx.showModal({
      title: '解除绑定',
      content: '仅解除你与该学生的绑定，其他家长不受影响；若已没有其他家长绑定，档案会一并删除。',
      confirmColor: '#F04438',
      success: r => {
        if (!r.confirm) return;
        studentService.removeStudent(id).then(() => {
          wx.showToast({ title: '已解除绑定', icon: 'success' });
          this.setData({ editingId: '', name: '', studentNo: '', seat: '', avatar: '', relation: '', parents: [], parentCount: 0 });
          this.load();
        }).catch(() => wx.showToast({ title: '操作失败', icon: 'none' }));
      }
    });
  }
});
