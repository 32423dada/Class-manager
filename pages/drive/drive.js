const driveService = require('../../utils/services/drive');

const TEACHER_ROLES = ['教师', '老师', '普通老师', '学校管理员'];
const TABS = [
  { key: 'files', text: '文件列表' },
  { key: 'album', text: '班级相册' }
];

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function formatSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + 'B';
  if (n < 1024 * 1024) return Math.round(n / 1024) + 'KB';
  return (n / 1024 / 1024).toFixed(1) + 'MB';
}

function fileType(name) {
  const lower = String(name || '').toLowerCase();
  if (lower.indexOf('.pdf') > -1) return 'pdf';
  if (lower.indexOf('.doc') > -1) return 'doc';
  if (lower.indexOf('.jpg') > -1 || lower.indexOf('.png') > -1 || lower.indexOf('.jpeg') > -1) return 'image';
  return 'file';
}

Page({
  data: {
    roleLabel: '老师',
    userName: '',
    canManage: false,
    tabs: TABS,
    tab: 'files',
    files: [],
    album: [],
    stats: { total: 0, photos: 0, docs: 0 }
  },

  onLoad() {
    this.refreshRole();
    this.load();
  },

  onShow() {
    this.refreshRole();
    this.load();
  },

  refreshRole() {
    const u = getApp().globalData.user || {};
    const role = u.role || '教师';
    const isTeacher = TEACHER_ROLES.indexOf(role) > -1;
    this.setData({
      roleLabel: isTeacher ? '老师' : role,
      userName: u.name || '',
      canManage: isTeacher
    });
  },

  load() {
    return driveService.list().then(rows => {
      const files = rows.map(r => Object.assign({}, r, {
        typeText: r.type === 'image' ? '图片' : (r.type === 'pdf' ? 'PDF' : (r.type === 'doc' ? '文档' : '文件')),
        icon: r.type === 'image' ? '🖼' : (r.type === 'pdf' ? '📕' : (r.type === 'doc' ? '📘' : '📎')),
        dateText: formatTime(r.createdAt)
      }));
      const album = files.filter(f => f.type === 'image');
      this.setData({
        files,
        album,
        stats: {
          total: files.length,
          photos: album.length,
          docs: files.length - album.length
        }
      });
    }).catch(() => wx.showToast({ title: '加载失败', icon: 'none' }));
  },

  setTab(e) {
    this.setData({ tab: e.currentTarget.dataset.key });
  },

  async uploadImage() {
    try {
      const res = await wx.chooseMedia({ count: 1, mediaType: ['image'], sizeType: ['compressed'] });
      const file = res.tempFiles[0];
      await driveService.add({
        name: '班级照片_' + Date.now() + '.jpg',
        type: 'image',
        uploader: this.data.userName || '家长',
        sizeText: formatSize(file.size),
        path: file.tempFilePath
      });
      wx.showToast({ title: '照片已上传' });
      this.load();
    } catch (e) { /* 用户取消 */ }
  },

  async uploadFile() {
    try {
      const res = await wx.chooseMessageFile({ count: 1, type: 'file' });
      const file = res.tempFiles[0];
      await driveService.add({
        name: file.name,
        type: fileType(file.name),
        uploader: this.data.userName || '家长',
        sizeText: formatSize(file.size),
        path: file.path
      });
      wx.showToast({ title: '文件已上传' });
      this.load();
    } catch (e) { /* 用户取消 */ }
  },

  preview(e) {
    const id = e.currentTarget.dataset.id;
    const file = this.data.files.find(f => f.id === id);
    if (!file) return;
    if (file.type === 'image' && file.path) {
      const urls = this.data.album.filter(f => f.path).map(f => f.path);
      wx.previewImage({ current: file.path, urls: urls.length ? urls : [file.path] });
      return;
    }
    wx.showToast({
      title: file.path ? '该格式暂不支持预览' : '演示数据暂无文件实体',
      icon: 'none'
    });
  },

  async removeFile(e) {
    const id = e.currentTarget.dataset.id;
    const file = this.data.files.find(f => f.id === id);
    if (!file) return;
    if (!this.data.canManage && file.uploader !== this.data.userName) {
      return wx.showToast({ title: '只能删除自己上传的文件', icon: 'none' });
    }
    const confirm = await new Promise(resolve => {
      wx.showModal({
        title: '删除文件',
        content: '确定删除「' + file.name + '」？',
        success: res => resolve(res.confirm),
        fail: () => resolve(false)
      });
    });
    if (!confirm) return;
    try {
      await driveService.remove(id);
      wx.showToast({ title: '已删除' });
      this.load();
    } catch (err) {
      wx.showToast({ title: '删除失败', icon: 'none' });
    }
  }
});
