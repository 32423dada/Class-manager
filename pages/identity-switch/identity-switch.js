// pages/identity-switch/identity-switch.js 切换（添加）身份
const userService = require('../../utils/services/user');
const book = require('../../utils/services/identity-book');

const ROLE_META = {
  '教师': { label: '老师', emoji: '🧑‍🏫', tag: 'teacher' },
  '家长/学生': { label: '家长', emoji: '👔', tag: 'parent' },
  '班委/家委': { label: '家委', emoji: '🧑‍💼', tag: 'committee' },
  '学校管理员': { label: '管理员', emoji: '🏫', tag: 'admin' }
};

function displayNameFor(item) {
  if (item.name && item.name !== '未命名') return item.name;
  if (item.role === '教师') return '老师';
  if (item.role === '家长/学生') return item.relation || '家长';
  if (item.role === '班委/家委') return (item.className || '') + '班委';
  if (item.role === '学校管理员') return '管理员';
  return '身份';
}

function decorate(item, activeKey) {
  const meta = ROLE_META[item.role] || { label: item.role || '身份', emoji: '🙂', tag: 'parent' };
  const name = displayNameFor(item);
  return Object.assign({}, item, {
    name,
    roleLabel: meta.label,
    emoji: meta.emoji,
    tag: meta.tag,
    active: (item.name + '|' + item.role) === activeKey
  });
}

Page({
  data: {
    list: [],
    activeKey: ''
  },

  onShow() {
    this.load();
  },

  load() {
    userService.getIdentity().then(cur => {
      let arr = book.list();

      // 把当前身份补进身份簿（首次进入或刚新建完身份时）
      if (cur) {
        const exists = arr.some(x => x.name === cur.name && x.role === cur.role);
        if (!exists) {
          arr = book.add({
            name: cur.name,
            role: cur.role,
            school: cur.school,
            className: cur.className,
            relation: cur.relation
          });
        }
      }

      const activeKey = cur ? (cur.name + '|' + cur.role) : '';
      this.setData({
        activeKey,
        list: arr.map(it => decorate(it, activeKey))
      });
    }).catch(() => {});
  },

  pick(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.list.find(x => x.id === id);
    if (!item) return;

    const chosenName = displayNameFor(item);
    if (chosenName !== item.name) {
      book.remove(item.id);
      book.add(Object.assign({}, item, { name: chosenName }));
    }

    userService.saveIdentity({
      name: chosenName,
      role: item.role,
      school: item.school,
      className: item.className,
      relation: item.relation
    }).then(identity => {
      const switched = Object.assign({}, identity, { name: chosenName });
      getApp().applyIdentity(switched);
      wx.showToast({ title: '已切换为' + chosenName, icon: 'success' });
      // 切身份后按角色回到对应入口，避免停留在上一身份的功能页
      setTimeout(() => {
        if (identity.role === '学校管理员') {
          wx.redirectTo({
            url: '/pages/school-version/school-version',
            fail: () => wx.switchTab({ url: '/pages/home/home' })
          });
        } else if (identity.role === '班委/家委') {
          wx.switchTab({ url: '/pages/class/class' });
        } else {
          wx.switchTab({ url: '/pages/home/home' });
        }
      }, 600);
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '切换失败', icon: 'none' });
    });
  },

  addIdentity() {
    wx.navigateTo({ url: '/pages/identity/identity' });
  }
});
