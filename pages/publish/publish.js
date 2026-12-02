const taskService = require('../../utils/services/task');
const examService = require('../../utils/services/exam');
const classService = require('../../utils/services/class');
const messageService = require('../../utils/services/message');

const TYPE_META = {
  homework: { title: '发布作业', placeholder: '例如：数学练习册第 32 页' },
  notice: { title: '发布通知', placeholder: '例如：明天下午召开家长会' },
  checkin: { title: '发起打卡', placeholder: '例如：每日阅读 20 分钟' },
  survey: { title: '创建问卷', placeholder: '例如：春游活动报名' },
  score: { title: '发布成绩', placeholder: '例如：第三单元测试成绩' },
  exam: { title: '发布测验', placeholder: '例如：英语 Unit 4 单词测验' }
};
const SCOPES = [
  { key: 'all', text: '全班' },
  { key: 'part', text: '部分学生' },
  { key: 'multi', text: '多班级' },
  { key: 'school', text: '全校' }
];
const CHECKIN_MODES = [
  { key: 'daily', text: '每天' },
  { key: 'weekly', text: '每周' },
  { key: 'dates', text: '指定日期' }
];
const WEEKDAYS = [
  { v: 1, text: '一' }, { v: 2, text: '二' }, { v: 3, text: '三' },
  { v: 4, text: '四' }, { v: 5, text: '五' }, { v: 6, text: '六' }, { v: 0, text: '日' }
];

function pad(n) { return n < 10 ? '0' + n : String(n); }
function fmtDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function plusDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return fmtDate(d);
}

function isTeacherRole(role) {
  return ['教师', '老师', '普通老师', '学校管理员'].indexOf(role) > -1;
}

Page({
  data: {
    pageTitle: '发布作业',
    type: 'homework',
    title: '',
    content: '',
    contentHtml: '',
    subject: '',
    date: '',
    scheduledAt: '',
    scope: 'all',
    scopeText: '全班',
    scopes: SCOPES,
    students: [],
    targets: [],
    attachments: [],
    needSubmit: true,
    allowLate: false,
    allowEdit: false,
    answer: '',
    className: '',
    classId: '',
    draftId: '',
    submitting: false,
    publishedTask: null,
    checkinMode: 'daily',
    checkinModeText: '每天',
    checkinWeekdays: [1, 2, 3, 4, 5],
    weekdays: WEEKDAYS,
    checkinDates: [],
    checkinStart: fmtDate(new Date()),
    checkinEnd: plusDays(30),
    checkinTheme: '',
    checkinTasksText: '',
    checkinTasks: [],
    checkinFormText: '',
    checkinForm: [],
    allowMakeup: true,
    fullScore: 100,
    examPaperId: '',
    examPaperTitle: '',
    examPapers: []
  },

  onLoad(o) {
    const role = (getApp().globalData.user || {}).role || '教师';
    if (!isTeacherRole(role)) {
      wx.showToast({ title: '只有老师可以发布', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }
    const options = o || {};
    const type = TYPE_META[options.type] ? options.type : 'homework';
    this.setData({ type, pageTitle: TYPE_META[type].title });
    this.loadClass();

    if (options.draft) {
      taskService.getTask(options.draft).then(task => {
        if (!task) return;
        this.setData({
          draftId: task.id,
          type: task.type || type,
          pageTitle: (TYPE_META[task.type] || {}).title || '编辑任务',
          title: task.title || '',
          content: task.content || '',
          contentHtml: task.contentHtml || '',
          subject: task.subject || '',
          date: task.deadline || '',
          scheduledAt: task.scheduledAt || '',
          scope: task.scope || 'all',
          scopeText: (task.scopeText || '全班'),
          targets: task.targets || [],
          attachments: task.attachments || [],
          needSubmit: task.needSubmit !== false,
          allowLate: !!task.allowLate,
          allowEdit: !!task.allowEdit,
          answer: task.answer || '',
          checkinMode: task.checkinMode || 'daily',
          checkinModeText: (taskService.CHECKIN_MODE_TEXT || {})[task.checkinMode] || '每天',
          checkinWeekdays: task.checkinWeekdays || [1, 2, 3, 4, 5],
          checkinDates: task.checkinDates || [],
          checkinStart: task.checkinStart || fmtDate(new Date()),
          checkinEnd: task.checkinEnd || plusDays(30),
          checkinTheme: task.checkinTheme || '',
          checkinTasksText: (task.checkinTasks || []).join('\n'),
          checkinTasks: task.checkinTasks || [],
          checkinFormText: (task.checkinForm || []).map(f =>
            f.name + ',' + (f.typeText || '文本') + (f.options && f.options.length ? ',' + f.options.join('/') : '')
          ).join('\n'),
          checkinForm: task.checkinForm || [],
          allowMakeup: task.allowMakeup !== false,
          fullScore: task.fullScore || 100,
          examPaperId: task.examPaperId || '',
          examPaperTitle: ''
        }, () => {
          this.setEditorContent(this.data.contentHtml || this.data.content);
          if (task.examPaperId) this.selectExamPaper(task.examPaperId);
        });
      }).catch(() => {});
    } else if (options.template) {
      taskService.getTemplates().then(list => {
        const tpl = list.find(t => t.name === options.template);
        if (!tpl) return;
        this.setData({
          type: tpl.type,
          pageTitle: TYPE_META[tpl.type] ? TYPE_META[tpl.type].title : '发布任务',
          title: tpl.title,
          content: tpl.content,
          contentHtml: '',
          subject: tpl.subject || '综合'
        }, () => this.setEditorContent(this.data.content));
      }).catch(() => {});
    } else if (options.presetTitle) {
      this.setData({
        title: options.presetTitle,
        content: options.presetContent || '',
        subject: options.presetSubject || '综合',
        type: options.presetType || type,
        pageTitle: (TYPE_META[options.presetType || type] || {}).title || '发布任务'
      });
    }
    this.loadExamPapers();
    if (options.paperId) this.selectExamPaper(options.paperId);
  },

  loadExamPapers() {
    examService.listPapers().then(list => this.setData({ examPapers: list })).catch(() => {});
  },

  selectExamPaper(id) {
    if (!id) return;
    examService.getPaper(id).then(paper => {
      if (!paper) return;
      this.setData({
        examPaperId: paper.id,
        examPaperTitle: paper.title + ' · ' + paper.rows.length + ' 题 / ' + paper.duration + ' 分钟'
      });
    }).catch(() => {});
  },

  chooseExamPaper() {
    if (!this.data.examPapers.length) return this.openExamBank();
    wx.showActionSheet({
      itemList: this.data.examPapers.map(p => p.title),
      success: res => {
        const p = this.data.examPapers[res.tapIndex];
        if (p) this.selectExamPaper(p.id);
      }
    });
  },

  openExamBank() {
    wx.navigateTo({ url: '/pages/exam-bank/exam-bank' });
  },

  inputFullScore(e) {
    this.setData({ fullScore: Number(e.detail.value) || 0 });
  },

  onReady() {
    this.initEditor();
  },

  initEditor() {
    if (this.data.type !== 'notice' || this.editorCtx || !wx.createSelectorQuery) return;
    wx.createSelectorQuery().select('#noticeEditor').context(res => {
      if (!res || !res.context) return;
      this.editorCtx = res.context;
      const html = this.data.contentHtml || this.data.content || '';
      if (html) this.editorCtx.setContents({ html });
    }).exec();
  },

  onEditorInput(e) {
    const d = e.detail || {};
    this.setData({ contentHtml: d.html || '', content: d.text || '' });
  },

  format(e) {
    if (!this.editorCtx) return;
    const name = e.currentTarget.dataset.name;
    if (name === 'header') this.editorCtx.format('header', 'H2');
    else if (name === 'list') this.editorCtx.format('list', 'ordered');
    else if (name === 'clear') this.editorCtx.clear();
    else this.editorCtx.format(name);
  },

  setEditorContent(html) {
    this.initEditor();
    if (this.editorCtx && html) this.editorCtx.setContents({ html });
  },

  loadClass() {
    classService.getJoined().then(joined => {
      if (!joined || !joined.id) {
        wx.showModal({
          title: '还没有班级',
          content: '请先创建或加入班级，再发布内容。',
          confirmText: '去班级',
          success: r => {
            if (r.confirm) wx.switchTab({ url: '/pages/class/class' });
            else wx.navigateBack();
          }
        });
        return;
      }
      this.setData({ classId: joined.id, className: joined.name || '我的班级' });
      classService.getManageInfo().then(info => {
        if (info.cls && info.cls.name) this.setData({ className: info.cls.name });
        this.setData({ students: (info.members || []).map(m => m.name) });
      }).catch(() => {});
    }).catch(() => {
      wx.showToast({ title: '班级信息加载失败', icon: 'none' });
    });
  },

  inputTitle(e) { this.setData({ title: e.detail.value }); },
  inputContent(e) { this.setData({ content: e.detail.value }); },
  inputSubject(e) { this.setData({ subject: e.detail.value }); },
  inputAnswer(e) { this.setData({ answer: e.detail.value }); },
  dateChange(e) { this.setData({ date: e.detail.value }); },
  scheduleChange(e) { this.setData({ scheduledAt: e.detail.value }); },
  changeNeedSubmit(e) { this.setData({ needSubmit: e.detail.value }); },
  changeAllowLate(e) { this.setData({ allowLate: e.detail.value }); },
  changeAllowEdit(e) { this.setData({ allowEdit: e.detail.value }); },
  changeAllowMakeup(e) { this.setData({ allowMakeup: e.detail.value }); },

  chooseCheckinMode() {
    wx.showActionSheet({
      itemList: CHECKIN_MODES.map(m => m.text),
      success: res => {
        const m = CHECKIN_MODES[res.tapIndex];
        if (m) this.setData({ checkinMode: m.key, checkinModeText: m.text });
      }
    });
  },

  toggleWeekday(e) {
    const v = Number(e.currentTarget.dataset.v);
    const list = this.data.checkinWeekdays.slice();
    const i = list.indexOf(v);
    if (i > -1) list.splice(i, 1); else list.push(v);
    this.setData({ checkinWeekdays: list });
  },

  addCheckinDate(e) {
    const d = e.detail.value;
    if (!d) return;
    const list = this.data.checkinDates.slice();
    if (list.indexOf(d) < 0) list.push(d);
    list.sort();
    this.setData({ checkinDates: list });
  },

  removeCheckinDate(e) {
    const list = this.data.checkinDates.slice();
    list.splice(Number(e.currentTarget.dataset.index), 1);
    this.setData({ checkinDates: list });
  },

  checkinStartChange(e) { this.setData({ checkinStart: e.detail.value }); },
  checkinEndChange(e) { this.setData({ checkinEnd: e.detail.value }); },
  inputCheckinTheme(e) { this.setData({ checkinTheme: e.detail.value }); },

  inputCheckinTasks(e) {
    const text = e.detail.value;
    const list = text.split('\n').map(s => s.trim()).filter(Boolean);
    this.setData({ checkinTasksText: text, checkinTasks: list });
  },

  inputCheckinForm(e) {
    const text = e.detail.value;
    const fields = text.split('\n').map(s => s.trim()).filter(Boolean).map((line, i) => {
      const parts = line.split(',').map(s => s.trim());
      const name = parts[0];
      const typeText = parts[1] || '文本';
      let type = 'text';
      if (/数字|number/.test(typeText)) type = 'number';
      else if (/单选|single/.test(typeText)) type = 'single';
      else if (/多选|multi/.test(typeText)) type = 'multi';
      else if (/评分|rating/.test(typeText)) type = 'rating';
      let options = parts[2] ? parts[2].split('/').map(s => s.trim()).filter(Boolean) : [];
      if ((type === 'single' || type === 'multi') && !options.length) options = ['是', '否'];
      return { id: 'cf-' + i, name, type, typeText, options };
    }).filter(f => f.name);
    this.setData({ checkinFormText: text, checkinForm: fields });
  },

  chooseScope() {
    wx.showActionSheet({
      itemList: SCOPES.map(s => s.text),
      success: res => {
        const s = SCOPES[res.tapIndex];
        this.setData({ scope: s.key, scopeText: s.text });
        if (s.key === 'multi' || s.key === 'school') {
          wx.showToast({ title: '范围已记录，实际下发需后端', icon: 'none' });
        }
      }
    });
  },

  toggleTarget(e) {
    const name = e.currentTarget.dataset.name;
    const targets = this.data.targets.slice();
    const i = targets.indexOf(name);
    if (i > -1) targets.splice(i, 1); else targets.push(name);
    this.setData({ targets });
  },

  addAttachment() {
    wx.showActionSheet({
      itemList: ['选择图片', '视频', '语音', '选择文件', '添加链接'],
      success: res => {
        if (res.tapIndex === 0) {
          wx.chooseImage({
            count: 9,
            success: r => this.appendAttachments((r.tempFilePaths || []).map(p => ({ name: '图片', path: p, type: 'image' })))
          });
        } else if (res.tapIndex === 1) {
          if (wx.chooseMedia) {
            wx.chooseMedia({
              count: 9,
              mediaType: ['video'],
              success: r => this.appendAttachments((r.tempFiles || []).map(f => ({ name: '视频', path: f.tempFilePath, type: 'video' })))
            });
          } else {
            wx.showToast({ title: '当前环境不支持选择视频', icon: 'none' });
          }
        } else if (res.tapIndex === 2) {
          wx.chooseMessageFile({
            count: 9,
            type: 'file',
            extension: ['mp3', 'm4a', 'wav'],
            success: r => this.appendAttachments((r.tempFiles || []).map(f => ({ name: f.name || '语音', path: f.path, type: 'audio' })))
          });
        } else if (res.tapIndex === 4) {
          wx.showModal({
            title: '添加链接',
            content: '请输入链接地址',
            editable: true,
            placeholderText: 'https://...',
            success: r => {
              if (!r.confirm || !r.content) return;
              this.appendAttachments([{ name: r.content, path: r.content, type: 'link' }]);
            }
          });
        } else {
          wx.chooseMessageFile({
            count: 9,
            type: 'file',
            success: r => this.appendAttachments((r.tempFiles || []).map(f => ({ name: f.name || '文件', path: f.path, type: 'file' })))
          });
        }
      }
    });
  },

  appendAttachments(list) {
    this.setData({ attachments: this.data.attachments.concat(list) });
  },

  removeAttachment(e) {
    const index = Number(e.currentTarget.dataset.index);
    const attachments = this.data.attachments.slice();
    attachments.splice(index, 1);
    this.setData({ attachments });
  },

  draftPayload() {
    const user = getApp().globalData.user || {};
    return {
      classId: this.data.classId,
      type: this.data.type,
      title: String(this.data.title || '').trim(),
      content: String(this.data.content || '').trim(),
      contentHtml: this.data.type === 'notice' ? this.data.contentHtml : '',
      subject: String(this.data.subject || '').trim() || '综合',
      deadline: this.data.date || '',
      scheduledAt: this.data.scheduledAt || '',
      scope: this.data.scope,
      targets: this.data.targets,
      attachments: this.data.attachments,
      needSubmit: this.data.needSubmit,
      allowLate: this.data.allowLate,
      allowEdit: this.data.allowEdit,
      checkinMode: this.data.checkinMode,
      checkinWeekdays: this.data.checkinWeekdays,
      checkinDates: this.data.checkinDates,
      checkinStart: this.data.checkinStart,
      checkinEnd: this.data.checkinEnd,
      checkinTheme: String(this.data.checkinTheme || '').trim(),
      checkinTasks: this.data.checkinTasks,
      checkinForm: this.data.checkinForm,
      allowMakeup: this.data.allowMakeup,
      fullScore: Number(this.data.fullScore) || 100,
      examPaperId: this.data.examPaperId,
      answer: String(this.data.answer || '').trim(),
      creatorName: user.name || '老师'
    };
  },

  saveDraft() {
    const payload = this.draftPayload();
    if (!payload.title) return wx.showToast({ title: '请先填写标题', icon: 'none' });
    if (this.data.draftId) {
      taskService.updateTask(this.data.draftId, payload).then(() => {
        wx.showToast({ title: '草稿已更新', icon: 'success' });
      }).catch(err => wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' }));
      return;
    }
    taskService.saveDraft(payload).then(task => {
      this.setData({ draftId: task.id });
      wx.showToast({ title: '已存草稿', icon: 'success' });
    }).catch(err => wx.showToast({ title: (err && err.message) || '保存失败', icon: 'none' }));
  },

  openDrafts() {
    wx.navigateTo({ url: '/pages/task-drafts/task-drafts' });
  },

  openTemplates() {
    wx.navigateTo({ url: '/pages/template-library/template-library' });
  },

  openWeekly() {
    wx.navigateTo({ url: '/pages/task-report/task-report' });
  },

  openScenes() {
    wx.navigateTo({ url: '/pages/homework-scene/homework-scene' });
  },

  submit() {
    if (this.data.submitting) return;
    const payload = this.draftPayload();
    if (!payload.title) return wx.showToast({ title: '请先填写标题', icon: 'none' });
    if (!payload.classId) return wx.showToast({ title: '请先创建或加入班级', icon: 'none' });
    if (payload.scope === 'part' && !payload.targets.length) {
      return wx.showToast({ title: '请选择部分学生', icon: 'none' });
    }
    if (payload.type === 'checkin' && payload.checkinMode === 'weekly' && !payload.checkinWeekdays.length) {
      return wx.showToast({ title: '请选择每周打卡日', icon: 'none' });
    }
    if (payload.type === 'checkin' && payload.checkinMode === 'dates' && !payload.checkinDates.length) {
      return wx.showToast({ title: '请选择打卡日期', icon: 'none' });
    }
    if (payload.type === 'exam' && !payload.examPaperId) {
      return wx.showToast({ title: '请先从题库选择试卷', icon: 'none' });
    }
    this.setData({ submitting: true });

    const promise = this.data.draftId
      ? taskService.updateTask(this.data.draftId, payload)
      : taskService.create(payload);

    promise.then(task => {
      if (task.status === 'draft') return taskService.publishDraft(task.id, payload).then(t => {
        wx.showToast({ title: '定时发布已设置', icon: 'success' });
        return t;
      });
      return task;
    }).then(task => {
      if (task.status === 'scheduled') {
        wx.showToast({ title: '定时发布已设置', icon: 'success' });
      } else {
        messageService.add({
          type: task.type,
          title: task.title,
          desc: task.content || '老师发布了新任务，请及时查看。',
          from: (this.data.className || '班级') + ' · ' + (task.creatorName || '老师')
        }).catch(() => {});
        wx.showToast({ title: '发布成功', icon: 'success' });
      }
      this.setData({ submitting: false, publishedTask: task, draftId: '' });
      if (task.type === 'survey' && !task.collect && task.status !== 'scheduled') {
        wx.showToast({ title: '请继续配置收集内容', icon: 'none' });
        setTimeout(() => {
          wx.redirectTo({ url: '/pages/collect-create/collect-create?taskId=' + task.id + '&kind=questionnaire' });
        }, 600);
      }
    }).catch(err => {
      this.setData({ submitting: false });
      wx.showToast({ title: (err && err.message) || '发布失败', icon: 'none' });
    });
  },

  onShareAppMessage() {
    const task = this.data.publishedTask;
    return {
      title: task ? task.title : '班级任务',
      path: task ? '/pages/detail/detail?id=' + task.id : '/pages/task/task'
    };
  }
});
