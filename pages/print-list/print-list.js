// pages/print-list/print-list.js 打印列表
// 六个操作：批量设置 / 合并·排序 / 批量删除 / 全选 / 下一步 / 添加(+)
const UNIT_PRICE = 0.07; // 元/页，标准黑白价
const cart = require('../../utils/services/print-cart');

Page({
  data: {
    items: [],
    allSelected: false,
    total: '0.00',
    seq: 0,
    sheetVisible: false
  },

  // 从上传子页面回来时，把暂存的条目接进列表；从预览页回来时，回写方向/角度
  onShow() {
    const draft = cart.take();
    if (draft && draft.length) this.addFiles(draft);

    const res = cart.takeResult();
    if (!res) return;

    // 支付成功：把已支付的文件从列表移除
    if (res.paidIds && res.paidIds.length) {
      const items = this.data.items.filter(it => res.paidIds.indexOf(it.id) < 0);
      this.setData({ items }, () => this.refresh());
      return;
    }

    if (res) {
      const ids = (res.ids && res.ids.length) ? res.ids : (res.id ? [res.id] : []);
      if (ids.length) {
        const items = this.data.items.map(it => {
          if (ids.indexOf(it.id) < 0) return it;
          const next = Object.assign({}, it);
          if (res.landscape !== undefined) next.landscape = !!res.landscape;
          if (res.angle !== undefined) next.angle = res.angle;
          if (res.settings !== undefined) next.settings = res.settings;
          if (res.settingText !== undefined) next.settingText = res.settingText;
          if (res.configured !== undefined) next.configured = res.configured;
          return next;
        });
        this.setData({ items }, () => this.refresh());
      }
    }
  },

  /* ============ 单项操作 ============ */
  removeItem(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ items: this.data.items.filter(it => it.id !== id) }, () => this.refresh());
  },

  previewItem(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.items.find(it => it.id === id);
    if (!item) return;
    cart.setPreview(item);
    wx.navigateTo({ url: '/pages/preview/preview' });
  },

  settingsItem(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.items.find(it => it.id === id);
    if (!item) return;
    cart.setPreview(item);
    wx.navigateTo({ url: '/pages/print-settings/print-settings' });
  },

  /* ============ 上传方式弹层 ============ */
  openSheet() {
    this.setData({ sheetVisible: true });
  },
  closeSheet() {
    this.setData({ sheetVisible: false });
  },
  noop() {},

  // 微信聊天文件：直接调起微信聊天文件选择器
  pickChatFile() {
    this.closeSheet();
    wx.chooseMessageFile({
      count: 9,
      type: 'file',
      success: res => this.addFiles(res.tempFiles || []),
      fail: () => {}
    });
  },

  // 其余四种进各自页面
  goLocal() {
    this.closeSheet();
    wx.navigateTo({ url: '/pages/upload-local/upload-local' });
  },
  goImage() {
    this.closeSheet();
    wx.navigateTo({ url: '/pages/upload-image/upload-image' });
  },
  goBaidu() {
    this.closeSheet();
    wx.navigateTo({ url: '/pages/upload-netdisk/upload-netdisk?type=baidu' });
  },
  goQuark() {
    this.closeSheet();
    wx.navigateTo({ url: '/pages/upload-netdisk/upload-netdisk?type=quark' });
  },

  /* ============ 添加文件 ============ */
  addFiles(files) {
    if (!files || !files.length) return;
    const items = this.data.items.slice();
    let seq = this.data.seq;
    files.forEach(f => {
      seq += 1;
      items.push({
        id: 'f' + seq,
        order: seq,
        name: f.name || ('文件 ' + seq),
        sizeText: f.sizeText || this.formatSize(f.size || 0),
        pages: 1,          // 页数待解析，先按 1 页估算
        copies: 1,
        selected: false,
        merged: false,
        path: f.path || '',
        isImage: !!f.isImage,
        configured: false
      });
    });
    this.setData({ items, seq }, () => this.refresh());
  },

  formatSize(bytes) {
    if (!bytes) return '未知大小';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  },

  /* ============ 勾选 ============ */
  toggleItem(e) {
    const id = e.currentTarget.dataset.id;
    const items = this.data.items.map(it =>
      it.id === id ? Object.assign({}, it, { selected: !it.selected }) : it
    );
    this.setData({ items }, () => this.refresh());
  },

  toggleAll() {
    if (!this.data.items.length) {
      return wx.showToast({ title: '列表还是空的', icon: 'none' });
    }
    const next = !this.data.allSelected;
    const items = this.data.items.map(it => Object.assign({}, it, { selected: next }));
    this.setData({ items }, () => this.refresh());
  },

  /* ============ 批量设置 ============ */
  batchSetting() {
    const picked = this.data.items.filter(it => it.selected);
    if (picked.length < 2) {
      return wx.showToast({ title: '至少选择 2 个文件才能批量设置', icon: 'none' });
    }
    cart.setBatch({ items: picked });
    wx.navigateTo({ url: '/pages/batch-settings/batch-settings' });
  },

  /* ============ 合并 / 排序 ============ */
  mergeOrSort() {
    if (!this.data.items.length) {
      return wx.showToast({ title: '列表还是空的', icon: 'none' });
    }
    wx.showActionSheet({
      itemList: ['合并选中的文件', '按文件名排序', '按添加顺序排序'],
      success: r => {
        if (r.tapIndex === 0) return this.mergeSelected();
        if (r.tapIndex === 1) return this.sortByName();
        return this.sortByOrder();
      }
    });
  },

  mergeSelected() {
    const items = this.data.items;
    const picked = items.filter(it => it.selected);
    if (picked.length < 2) {
      return wx.showToast({ title: '至少勾选 2 个文件才能合并', icon: 'none' });
    }
    const rest = items.filter(it => !it.selected);
    const pages = picked.reduce((sum, it) => sum + it.pages * it.copies, 0);
    const merged = {
      id: 'm' + Date.now(),
      order: Date.now(),
      name: '合并文件（' + picked.length + ' 项）',
      sizeText: '共 ' + pages + ' 页',
      pages,
      copies: 1,
      selected: true,
      merged: true
    };
    this.setData({ items: rest.concat([merged]) }, () => this.refresh());
    wx.showToast({ title: '已合并为 1 个文件', icon: 'none' });
  },

  sortByName() {
    const items = this.data.items.slice().sort((a, b) => a.name.localeCompare(b.name, 'zh'));
    this.setData({ items }, () => wx.showToast({ title: '已按文件名排序', icon: 'none' }));
  },

  sortByOrder() {
    const items = this.data.items.slice().sort((a, b) => a.order - b.order);
    this.setData({ items }, () => wx.showToast({ title: '已按添加顺序排序', icon: 'none' }));
  },

  /* ============ 批量删除 ============ */
  batchDelete() {
    const picked = this.data.items.filter(it => it.selected);
    if (!picked.length) {
      return wx.showToast({ title: '请先勾选要删除的文件', icon: 'none' });
    }
    wx.showModal({
      title: '批量删除',
      content: '确定删除选中的 ' + picked.length + ' 个文件吗？',
      confirmColor: '#F04438',
      success: r => {
        if (!r.confirm) return;
        this.setData({ items: this.data.items.filter(it => !it.selected) }, () => this.refresh());
        wx.showToast({ title: '已删除', icon: 'success' });
      }
    });
  },

  /* ============ 下一步 ============ */
  nextStep() {
    const picked = this.data.items.filter(it => it.selected);
    if (!picked.length) {
      return wx.showToast({ title: '请先勾选要打印的文件', icon: 'none' });
    }
    cart.setPay({ items: picked });
    wx.navigateTo({ url: '/pages/pay/pay' });
  },

  /* ============ 工具 ============ */
  pickSelected(tip) {
    const picked = this.data.items.filter(it => it.selected);
    if (!picked.length) {
      wx.showToast({ title: tip, icon: 'none' });
      return false;
    }
    return true;
  },

  refresh() {
    // 顺手把每项的单价算好给 wxml 用（wxml 里不能调 toFixed）
    const items = this.data.items.map(it => Object.assign({}, it, {
      priceText: (it.pages * it.copies * UNIT_PRICE).toFixed(2)
    }));
    const allSelected = items.length > 0 && items.every(it => it.selected);
    const total = items
      .filter(it => it.selected)
      .reduce((sum, it) => sum + Number(it.priceText), 0);
    this.setData({ items, allSelected, total: total.toFixed(2) });
  }
});
