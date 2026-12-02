// pages/collect-create/collect-create.js —— 创建接龙 / 问卷 / 投票 / 报名 / 填表
const collect = require('../../utils/services/collect');
const taskService = require('../../utils/services/task');
const classService = require('../../utils/services/class');
const messageService = require('../../utils/services/message');

const KINDS = [
  { key: 'chain', name: '接龙', desc: '报名接龙、信息接龙' },
  { key: 'questionnaire', name: '问卷', desc: '单选、多选、填空、评分、传图' },
  { key: 'poll', name: '投票', desc: '单选或多选投票' },
  { key: 'signup', name: '活动报名', desc: '名额限制、自动查重' },
  { key: 'form', name: '填表收集', desc: '自定义表单项与顺序' }
];

const QUESTION_TYPES = [
  { key: 'single', text: '单选' },
  { key: 'multi', text: '多选' },
  { key: 'text', text: '填空' },
  { key: 'rating', text: '评分' },
  { key: 'image', text: '传图' }
];

const FIELD_TYPES = [
  { key: 'text', text: '文本' },
  { key: 'number', text: '数字' },
  { key: 'phone', text: '手机号' },
  { key: 'image', text: '图片' },
  { key: 'rating', text: '评分' },
  { key: 'single', text: '单选' },
  { key: 'multi', text: '多选' }
];

function today() {
  const d = new Date();
  const p = n => (n < 10 ? '0' + n : '' + n);
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function decorateQuestions(list) {
  return (list || []).map(q => {
    const ti = Math.max(0, QUESTION_TYPES.findIndex(t => t.key === q.type));
    return Object.assign({}, q, {
      typeIndex: ti,
      typeText: QUESTION_TYPES[ti].text,
      options: (q.options || []).slice()
    });
  });
}

function decorateFields(list) {
  return (list || []).map(f => {
    const ti = Math.max(0, FIELD_TYPES.findIndex(t => t.key === f.type));
    return Object.assign({}, f, {
      typeIndex: ti,
      typeText: FIELD_TYPES[ti].text,
      options: (f.options || []).slice()
    });
  });
}

Page({
  data: {
    kinds: KINDS,
    kindIndex: 0,
    kindKey: KINDS[0].key,
    kindText: KINDS[0].name,
    kindDesc: KINDS[0].desc,
    questionTypes: QUESTION_TYPES,
    fieldTypes: FIELD_TYPES,
    title: '',
    content: '',
    deadline: '',
    limit: 20,
    multiple: false,
    questions: [],
    fields: [],
    taskId: '',
    submitting: false
  },

  onLoad(o) {
    const options = o || {};
    const kind = KINDS.some(k => k.key === options.kind) ? options.kind : 'questionnaire';
    const idx = Math.max(0, KINDS.findIndex(k => k.key === kind));
    this.setKind(idx);
    if (options.taskId) {
      this.setData({ taskId: options.taskId });
      taskService.getTask(options.taskId).then(task => {
        if (!task) return;
        const cfg = collect.normalizeCollect(task) || { kind, questions: [], fields: [], limit: 0 };
        const i = Math.max(0, KINDS.findIndex(k => k.key === cfg.kind));
        this.setData({
          kindIndex: i,
          kindKey: KINDS[i].key,
          kindText: KINDS[i].name,
          kindDesc: KINDS[i].desc,
          title: task.title || '',
          content: cfg.description || task.content || '',
          deadline: task.deadline || '',
          limit: cfg.limit || 20,
          multiple: !!cfg.multiple,
          questions: decorateQuestions(cfg.questions),
          fields: decorateFields(cfg.fields)
        });
      }).catch(() => {});
    }
  },

  setKind(index) {
    const item = KINDS[index] || KINDS[0];
    const preset = collect.defaults(item.key);
    this.setData({
      kindIndex: index,
      kindKey: item.key,
      kindText: item.name,
      kindDesc: item.desc,
      questions: decorateQuestions(preset.questions),
      fields: decorateFields(preset.fields)
    });
  },

  changeKind(e) {
    const index = Number(e.detail.value) || 0;
    if (index === this.data.kindIndex) return;
    wx.showModal({
      title: '切换收集类型',
      content: '切换后会重置当前题目 / 表单项，是否继续？',
      success: r => { if (r.confirm) this.setKind(index); }
    });
  },

  inputTitle(e) { this.setData({ title: e.detail.value }); },
  inputContent(e) { this.setData({ content: e.detail.value }); },
  changeDeadline(e) { this.setData({ deadline: e.detail.value }); },
  changeLimit(e) { this.setData({ limit: Number(e.detail.value) || 0 }); },
  changeMultiple(e) { this.setData({ multiple: !!e.detail.value }); },

  /* ===== 题目 ===== */
  addQuestion() {
    if (this.data.kinds[this.data.kindIndex].key === 'poll' && this.data.questions.length >= 1) {
      wx.showToast({ title: '投票只能设置一个题目', icon: 'none' });
      return;
    }
    const list = this.data.questions.slice();
    list.push({
      id: 'q-' + Date.now(),
      title: '',
      type: 'single',
      typeIndex: 0,
      typeText: '单选',
      required: true,
      options: ['选项一', '选项二']
    });
    this.setData({ questions: list });
  },

  removeQuestion(e) {
    const list = this.data.questions.slice();
    list.splice(Number(e.currentTarget.dataset.index), 1);
    this.setData({ questions: list });
  },

  moveQuestion(e) {
    const index = Number(e.currentTarget.dataset.index);
    const dir = Number(e.currentTarget.dataset.dir);
    const list = this.data.questions.slice();
    const to = index + dir;
    if (to < 0 || to >= list.length) return;
    const tmp = list[index];
    list[index] = list[to];
    list[to] = tmp;
    this.setData({ questions: list });
  },

  inputQuestionTitle(e) {
    const index = Number(e.currentTarget.dataset.index);
    const list = this.data.questions.slice();
    list[index] = Object.assign({}, list[index], { title: e.detail.value });
    this.setData({ questions: list });
  },

  changeQuestionType(e) {
    const index = Number(e.currentTarget.dataset.index);
    const type = QUESTION_TYPES[Number(e.detail.value) || 0];
    const list = this.data.questions.slice();
    const needOptions = type.key === 'single' || type.key === 'multi';
    list[index] = Object.assign({}, list[index], {
      type: type.key,
      typeIndex: Number(e.detail.value) || 0,
      typeText: type.text,
      options: needOptions && !(list[index].options || []).length ? ['选项一', '选项二'] : (list[index].options || [])
    });
    this.setData({ questions: list });
  },

  toggleQuestionRequired(e) {
    const index = Number(e.currentTarget.dataset.index);
    const list = this.data.questions.slice();
    list[index] = Object.assign({}, list[index], { required: !!e.detail.value });
    this.setData({ questions: list });
  },

  addOption(e) {
    const index = Number(e.currentTarget.dataset.index);
    const list = this.data.questions.slice();
    const options = (list[index].options || []).slice();
    options.push('选项' + (options.length + 1));
    list[index] = Object.assign({}, list[index], { options });
    this.setData({ questions: list });
  },

  removeOption(e) {
    const index = Number(e.currentTarget.dataset.index);
    const oIndex = Number(e.currentTarget.dataset.oindex);
    const list = this.data.questions.slice();
    const options = (list[index].options || []).slice();
    if (options.length <= 2) {
      wx.showToast({ title: '至少保留两个选项', icon: 'none' });
      return;
    }
    options.splice(oIndex, 1);
    list[index] = Object.assign({}, list[index], { options });
    this.setData({ questions: list });
  },

  inputOption(e) {
    const index = Number(e.currentTarget.dataset.index);
    const oIndex = Number(e.currentTarget.dataset.oindex);
    const list = this.data.questions.slice();
    const options = (list[index].options || []).slice();
    options[oIndex] = e.detail.value;
    list[index] = Object.assign({}, list[index], { options });
    this.setData({ questions: list });
  },

  /* ===== 表单项 ===== */
  addField() {
    const list = this.data.fields.slice();
    list.push({
      id: 'f-' + Date.now(),
      name: '',
      type: 'text',
      typeIndex: 0,
      typeText: '文本',
      required: false,
      options: []
    });
    this.setData({ fields: list });
  },

  removeField(e) {
    const list = this.data.fields.slice();
    list.splice(Number(e.currentTarget.dataset.index), 1);
    this.setData({ fields: list });
  },

  moveField(e) {
    const index = Number(e.currentTarget.dataset.index);
    const dir = Number(e.currentTarget.dataset.dir);
    const list = this.data.fields.slice();
    const to = index + dir;
    if (to < 0 || to >= list.length) return;
    const tmp = list[index];
    list[index] = list[to];
    list[to] = tmp;
    this.setData({ fields: list });
  },

  inputFieldName(e) {
    const index = Number(e.currentTarget.dataset.index);
    const list = this.data.fields.slice();
    list[index] = Object.assign({}, list[index], { name: e.detail.value });
    this.setData({ fields: list });
  },

  changeFieldType(e) {
    const index = Number(e.currentTarget.dataset.index);
    const type = FIELD_TYPES[Number(e.detail.value) || 0];
    const list = this.data.fields.slice();
    const needOptions = type.key === 'single' || type.key === 'multi';
    const options = needOptions && !(list[index].options || []).length ? ['选项一', '选项二'] : (list[index].options || []);
    list[index] = Object.assign({}, list[index], {
      type: type.key,
      typeIndex: Number(e.detail.value) || 0,
      typeText: type.text,
      options
    });
    this.setData({ fields: list });
  },

  toggleFieldRequired(e) {
    const index = Number(e.currentTarget.dataset.index);
    const list = this.data.fields.slice();
    list[index] = Object.assign({}, list[index], { required: !!e.detail.value });
    this.setData({ fields: list });
  },

  addFieldOption(e) {
    const index = Number(e.currentTarget.dataset.index);
    const list = this.data.fields.slice();
    const options = (list[index].options || []).slice();
    options.push('选项' + (options.length + 1));
    list[index] = Object.assign({}, list[index], { options });
    this.setData({ fields: list });
  },

  inputFieldOption(e) {
    const index = Number(e.currentTarget.dataset.index);
    const oIndex = Number(e.currentTarget.dataset.oindex);
    const list = this.data.fields.slice();
    const options = (list[index].options || []).slice();
    options[oIndex] = e.detail.value;
    list[index] = Object.assign({}, list[index], { options });
    this.setData({ fields: list });
  },

  buildConfig() {
    const kind = this.data.kinds[this.data.kindIndex].key;
    const questions = this.data.questions
      .map(q => Object.assign({}, q, {
        title: String(q.title || '').trim(),
        options: (q.options || []).map(o => String(o || '').trim()).filter(Boolean)
      }))
      .filter(q => q.title);
    const fields = this.data.fields
      .map((f, i) => Object.assign({}, f, {
        name: String(f.name || '').trim(),
        order: i,
        options: (f.options || []).map(o => String(o || '').trim()).filter(Boolean)
      }))
      .filter(f => f.name);
    if ((kind === 'questionnaire' || kind === 'poll') && !questions.length) {
      return { error: '请至少添加一道题目' };
    }
    if (kind === 'questionnaire') {
      const bad = questions.find(q => (q.type === 'single' || q.type === 'multi') && q.options.length < 2);
      if (bad) return { error: '选择题至少需要两个选项' };
    }
    if (kind === 'poll') {
      if (questions[0].options.length < 2) return { error: '投票至少需要两个选项' };
      questions[0].type = this.data.multiple ? 'multi' : 'single';
    }
    if ((kind === 'chain' || kind === 'signup' || kind === 'form') && !fields.length) {
      return { error: '请至少添加一个表单项' };
    }
    return {
      config: {
        kind,
        description: String(this.data.content || '').trim(),
        limit: kind === 'signup' ? (Number(this.data.limit) || 0) : 0,
        multiple: kind === 'poll' ? !!this.data.multiple : false,
        questions,
        fields
      }
    };
  },

  submit() {
    if (this.data.submitting) return;
    const title = String(this.data.title || '').trim();
    if (!title) {
      wx.showToast({ title: '请填写标题', icon: 'none' });
      return;
    }
    const built = this.buildConfig();
    if (built.error) {
      wx.showToast({ title: built.error, icon: 'none' });
      return;
    }
    const cfg = built.config;
    if (this.data.taskId) {
      this.setData({ submitting: true });
      taskService.updateTask(this.data.taskId, {
        title,
        content: cfg.description,
        deadline: this.data.deadline || '',
        collect: cfg
      }).then(() => {
        this.setData({ submitting: false });
        wx.showToast({ title: '收集设置已保存', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 600);
      }).catch(err => {
        this.setData({ submitting: false });
        wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' });
      });
      return;
    }
    this.setData({ submitting: true });
    classService.getJoined().then(joined => {
      if (!joined || !joined.id) throw new Error('请先创建或加入班级');
      const user = getApp().globalData.user || {};
      return taskService.create({
        classId: joined.id,
        type: 'survey',
        title,
        content: cfg.description,
        subject: '综合',
        deadline: this.data.deadline || '',
        scope: 'all',
        collect: cfg,
        creatorName: user.name || '老师'
      }).then(task => {
        messageService.add({
          type: 'survey',
          title: task.title,
          desc: cfg.description || '老师发布了新的收集任务，请及时填写。',
          from: (joined.name || '班级') + ' · ' + (user.name || '老师')
        }).catch(() => {});
        this.setData({ submitting: false });
        wx.showToast({ title: '发布成功', icon: 'success' });
        setTimeout(() => {
          wx.redirectTo({ url: '/pages/collect-stats/collect-stats?taskId=' + task.id });
        }, 600);
        return task;
      });
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '发布失败', icon: 'none' });
    });
  },

  cancel() {
    wx.navigateBack();
  }
});
