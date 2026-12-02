const classService = require('../../utils/services/class');

function parseLine(line) {
  const cells = String(line || '').split(/[\t,，;；]/).map(c => c.trim()).filter(c => c !== '');
  if (!cells.length) return null;
  if (/^(姓名|学生姓名|name)$/i.test(cells[0])) return null;
  return { name: cells[0], studentNo: cells[1] || '', phone: cells[2] || '', seat: cells[3] || '' };
}

Page({
  data: {
    raw: '',
    rows: [],
    cls: null,
    importing: false
  },

  onLoad() {
    classService.getManageInfo().then(info => this.setData({ cls: info.cls })).catch(() => {});
  },

  onInput(e) {
    this.setData({ raw: e.detail.value });
  },

  parse(e) {
    const text = e && e.currentTarget && e.currentTarget.dataset.raw !== undefined
      ? e.currentTarget.dataset.raw
      : this.data.raw;
    const rows = String(text || '').split(/\r?\n/).map(parseLine).filter(Boolean);
    this.setData({ rows });
    if (!rows.length) wx.showToast({ title: '未识别到学生，请检查格式', icon: 'none' });
  },

  chooseFile() {
    if (!wx.chooseMessageFile) return wx.showToast({ title: '当前环境不支持选文件', icon: 'none' });
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['csv', 'txt'],
      success: res => {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file) return;
        try {
          const text = wx.getFileSystemManager().readFileSync(file.path, 'utf8');
          this.setData({ raw: text });
          this.parse({ currentTarget: { dataset: { raw: text } } });
        } catch (e) {
          wx.showToast({ title: '文件读取失败', icon: 'none' });
        }
      }
    });
  },

  confirm() {
    if (this.data.importing) return;
    if (!this.data.rows.length) return wx.showToast({ title: '请先解析名单', icon: 'none' });
    this.setData({ importing: true });
    classService.importStudents((this.data.cls || {}).id, this.data.rows).then(res => {
      this.setData({ importing: false });
      wx.showToast({ title: '新增 ' + res.added + ' 人，跳过 ' + res.skipped + ' 人', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 700);
    }).catch(err => {
      this.setData({ importing: false });
      wx.showToast({ title: (err && err.message) || '导入失败', icon: 'none' });
    });
  }
});
