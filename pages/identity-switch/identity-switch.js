// pages/identity-switch/identity-switch.js 切换（添加）身份
const userService = require('../../utils/services/user');
const book = require('../../utils/services/identity-book');

const ROLE_META = {
  '教师': { label: '老师', emoji: '🧑‍🏫', tag: 'teacher' },
  '家长/学生': { label: '家长', emoji: '👔', tag: 'parent' },
  '班委/家委': { label: '家委', emoji: '🧑‍💼', tag: 'committee' },
  '学校管理员': { label: '管理员', emoji: '🏫', tag: 'admin' }
};

function decorate(item, activeKey) {
  const meta = ROLE_META[item.role] || { label: item.role || '身份', emoji: '🙂', tag: 'parent' };
  let label = meta.label;
  if (item.role === '家长/学生') {
    label = item.subRole || (item.relation === '学生本人' ? '学生' : '家长');
  } else if (item.role === '班委/家委') {
    label = item.subRole || '家委';
  }
  return Object.assign({}, item, {
    roleLabel: label,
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
    Promise.all([userService.getIdentity(), userService.listIdentities()]).then(res => {
      const cur = res[0];
      let arr = (res[1] && res[1].length) ? res[1] : book.list();

      // 当前身份不在列表里时补进去（首次使用或离线兜底）
      if (cur && !arr.some(x => x.name === cur.name && x.role === cur.role)) {
        arr = arr.concat([{
          id: 'local',
          name: cur.name,
          role: cur.role,
          school: cur.school,
          className: cur.className,
          relation: cur.relation
        }]);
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
    const item = this.data.list.find(x => String(x.id) === String(id));
    if (!item) return;

    const done = identity => {
      getApp().applyIdentity(identity);
      wx.showToast({ title: '已切换为' + identity.name, icon: 'success' });
      setTimeout(() => wx.navigateBack(), 600);
    };
    const fail = err => {
      wx.showToast({ title: (err && err.message) || '切换失败', icon: 'none' });
    };

    // 服务端已有身份：直接切；离线/新增身份：保存后即当前
    if (item.id && item.id !== 'local') {
      userService.setCurrentIdentity(item.id).then(done).catch(fail);
    } else {
      userService.saveIdentity({
        name: item.name,
        role: item.role,
        school: item.school,
        className: item.className,
        relation: item.relation
      }).then(done).catch(fail);
    }
  },

  addIdentity() {
    wx.navigateTo({ url: '/pages/identity/identity' });
  }
});
