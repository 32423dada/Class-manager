const storage = require('../../utils/services/storage');
function safeDecode(value) { try { return decodeURIComponent(value || ''); } catch (e) { return value || ''; } }
const MODULES = {
  album: { title: '班级相册与网盘', desc: '整理班级照片和学习资料。当前为本地文件管理入口。', actions: [{ label: '从本机选择文件', path: '/pages/upload-local/upload-local' }, { label: '从相册添加图片', path: '/pages/upload-image/upload-image' }, { label: '查看家庭成员', path: '/pages/family/family' }] },
  growth: { title: '成长记录', desc: '记录学生的日常表现、表扬与成长事项。', actions: [{ label: '添加成长记录' }, { label: '查看学生档案', path: '/pages/family/family' }, { label: '查看班级任务', path: '/pages/task/task' }] },
  leave: { title: '请假管理', desc: '登记请假事项并在本机查看记录。真实审批及通知需要后端服务支持。', actions: [{ label: '登记请假记录' }, { label: '查看班级成员', path: '/pages/family/family' }] },
  stat: { title: '班级统计', desc: '汇总当前原型中的班级、任务与本地档案信息。', actions: [{ label: '查看任务列表', path: '/pages/task/task' }, { label: '查看班级档案', path: '/pages/class-detail/class-detail' }, { label: '添加统计备注' }] },
  timetable: { title: '班级课表', desc: '维护本机课表备忘。', actions: [{ label: '添加课程安排' }, { label: '查看班级信息', path: '/pages/class-detail/class-detail' }] },
  duty: { title: '值日表', desc: '维护班级值日安排备忘。', actions: [{ label: '添加值日安排' }, { label: '查看学生档案', path: '/pages/family/family' }] },
  ledger: { title: '班级记账本', desc: '记录班级日常收支备忘，不涉及真实收款或支付。', actions: [{ label: '登记收支' }, { label: '查看班级信息', path: '/pages/class-detail/class-detail' }] },
  quick: { title: '快速登记', desc: '快速记录班级日常事项。', actions: [{ label: '新增登记' }, { label: '查看任务列表', path: '/pages/task/task' }] },
  checkin: { title: '签到', desc: '发起签到任务，并在任务列表中查看。', actions: [{ label: '发起签到', path: '/pages/publish/publish?type=checkin' }, { label: '查看任务', path: '/pages/task/task' }] },
  math: { title: '数学自主学', desc: '数学练习服务入口。当前工程不包含在线题库服务。', actions: [{ label: '创建练习任务', path: '/pages/publish/publish?type=exam' }, { label: '查看任务', path: '/pages/task/task' }] },
  coupon: { title: '优惠服务', desc: '第三方优惠服务未接入，本原型不提供领取或兑换。', actions: [{ label: '返回发现页', path: '/pages/discover/discover' }] },
  erase: { title: '试卷擦除', desc: '试卷图片处理需要图像算法或云服务，目前提供本地图片选择入口。', actions: [{ label: '选择试卷图片', path: '/pages/upload-image/upload-image' }] },
  essay: { title: '作文批改', desc: '智能批改需要独立算法服务，当前可先创建作文提交任务。', actions: [{ label: '创建作文任务', path: '/pages/publish/publish?type=homework' }, { label: '查看任务', path: '/pages/task/task' }] },
  calc: { title: '口算检查', desc: '拍照识别与自动判错服务未接入。', actions: [{ label: '选择口算图片', path: '/pages/upload-image/upload-image' }, { label: '创建练习任务', path: '/pages/publish/publish?type=exam' }] },
  translate: { title: '拍照翻译', desc: '在线 OCR 翻译服务未接入，可先选择待处理图片。', actions: [{ label: '选择图片', path: '/pages/upload-image/upload-image' }] },
  ocr: { title: '拍照识字', desc: '文字识别需要 OCR 服务，目前可选择图片并保存到本地打印/资料流程。', actions: [{ label: '选择图片', path: '/pages/upload-image/upload-image' }] },
  points: { title: '我的积分', desc: '当前版本没有积分服务器，可在本机记录成长事项。', actions: [{ label: '添加成长记录' }, { label: '查看成长档案', path: '/pages/family/family' }] },
  school: { title: '学校管理', desc: '学校级组织、教职工与全校数据需要学校版服务端支持。', actions: [{ label: '查看班级', path: '/pages/class-detail/class-detail' }, { label: '创建班级', path: '/pages/create-class/create-class' }] },
  info: { title: '信息核查', desc: '通过本地记录模拟信息收集。Excel 导入、多人协同确认需要后端支持。', actions: [{ label: '创建信息收集任务', path: '/pages/collect-create/collect-create?kind=form' }, { label: '查看收集列表', path: '/pages/collect/collect' }] },
  registration: { title: '活动报名与接龙', desc: '创建报名/接龙任务并在本地记录。', actions: [{ label: '创建报名接龙', path: '/pages/collect-create/collect-create?kind=chain' }, { label: '查看收集列表', path: '/pages/collect/collect' }] },
  statistics: { title: '统计与报表', desc: '查看当前本地任务数据，导出报表功能需要后续接入。', actions: [{ label: '查看任务', path: '/pages/task/task' }, { label: '添加统计备注' }] },
  calendar: { title: '课程表', desc: '维护课程安排备忘。', actions: [{ label: '添加课程安排' }, { label: '查看班级', path: '/pages/class-detail/class-detail' }] },
  payment: { title: '费用管理', desc: '真实收款、退款和对账需要微信支付商户及服务端，本原型只记录费用事项。', actions: [{ label: '登记费用事项' }, { label: '查看帮助', path: '/pages/help/help' }] }
};
Page({
  data: { id: '', title: '功能中心', desc: '', actions: [], records: [], inputValue: '' },
  onLoad(options) {
    const id = options.id || 'statistics';
    const name = safeDecode(options.name || '');
    const config = MODULES[id] || { title: name || '功能中心', desc: '该入口已接通本地功能中心。需要服务器、支付或第三方算法的能力仍需单独接入。', actions: [{ label: '查看任务', path: '/pages/task/task' }, { label: '查看班级', path: '/pages/class-detail/class-detail' }] };
    this.setData({ id, title: name || config.title, desc: config.desc, actions: config.actions });
  },
  onShow() { this.loadRecords(); },
  loadRecords() { this.setData({ records: storage.read('moduleRecords_' + this.data.id, []) || [] }); },
  openAction(e) {
    const index = Number(e.currentTarget.dataset.index);
    const action = this.data.actions[index];
    if (!action) return;
    if (action.path) { wx.navigateTo({ url: action.path }); return; }
    this.addRecord(action.label);
  },
  onInput(e) { this.setData({ inputValue: e.detail.value }); },
  addRecord(defaultTitle) {
    wx.showModal({ title: defaultTitle || '新增记录', editable: true, placeholderText: '请输入记录内容', confirmText: '保存', success: r => {
      if (!r.confirm || !String(r.content || '').trim()) return;
      const records = storage.read('moduleRecords_' + this.data.id, []) || [];
      records.unshift({ id: 'r-' + Date.now(), title: defaultTitle || this.data.title, content: String(r.content).trim(), createdAt: Date.now() });
      storage.write('moduleRecords_' + this.data.id, records);
      this.loadRecords(); wx.showToast({ title: '已保存到本机', icon: 'success' });
    }});
  },
  removeRecord(e) {
    const id = e.currentTarget.dataset.id;
    const records = (storage.read('moduleRecords_' + this.data.id, []) || []).filter(x => x.id !== id);
    storage.write('moduleRecords_' + this.data.id, records); this.loadRecords();
  }
});
