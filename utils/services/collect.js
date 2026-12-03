// utils/services/collect.js —— 接龙 / 问卷 / 投票 / 报名 / 填表：本地收集与统计
const storage = require('./storage');
const taskService = require('./task');

const KEY_RESPONSES = 'collectResponses';

const KIND_TEXT = {
  chain: '接龙',
  questionnaire: '问卷',
  poll: '投票',
  signup: '活动报名',
  form: '填表收集'
};

const QUESTION_TYPES = {
  single: '单选',
  multi: '多选',
  text: '填空',
  rating: '评分',
  image: '传图'
};

const FIELD_TYPES = {
  text: '文本',
  number: '数字',
  phone: '手机号',
  image: '图片',
  rating: '评分',
  single: '单选',
  multi: '多选'
};

function genId(prefix) {
  return prefix + '-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
}

function readAll() {
  const list = storage.read(KEY_RESPONSES, []);
  return Array.isArray(list) ? list : [];
}

function writeAll(list) {
  storage.write(KEY_RESPONSES, list || []);
}

function isEmpty(v) {
  if (Array.isArray(v)) return v.length === 0;
  return String(v == null ? '' : v).trim() === '';
}

function listResponses(taskId) {
  return readAll()
    .filter(r => r.taskId === taskId)
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

function myResponse(taskId, studentId, studentName) {
  const list = listResponses(taskId);
  return list.find(r =>
    (studentId && r.studentId && r.studentId === studentId) ||
    (studentName && r.studentName === studentName)
  ) || null;
}

function normalizeCollect(task) {
  if (!task || !task.collect) return null;
  const cfg = task.collect;
  return {
    kind: cfg.kind || 'questionnaire',
    description: cfg.description || '',
    limit: Number(cfg.limit) || 0,
    multiple: !!cfg.multiple,
    questions: (cfg.questions || []).map(q => Object.assign({}, q, {
      required: q.required !== false,
      options: (q.options || []).slice()
    })),
    fields: (cfg.fields || []).map(f => Object.assign({}, f, {
      required: !!f.required,
      options: (f.options || []).slice()
    }))
  };
}

function validate(task, payload) {
  const cfg = normalizeCollect(task);
  if (!cfg) throw new Error('该任务还没有配置收集内容');
  if (cfg.kind === 'questionnaire') {
    const questions = cfg.questions;
    if (!questions.length) throw new Error('问卷还没有题目');
    questions.forEach(q => {
      const v = (payload.answers || {})[q.id];
      if (q.required && isEmpty(v)) throw new Error('请填写：' + (q.title || '题目'));
      if (q.type === 'rating' && !isEmpty(v)) {
        const n = Number(v);
        if (isNaN(n) || n < 1 || n > 5) throw new Error('评分需为 1-5 分');
      }
    });
  } else if (cfg.kind === 'poll') {
    const q = cfg.questions[0];
    if (!q) throw new Error('投票还没有选项');
    const v = (payload.answers || {})[q.id];
    if (isEmpty(v)) throw new Error('请选择投票选项');
    const values = Array.isArray(v) ? v : [v];
    const valid = values.every(x => (q.options || []).indexOf(x) > -1);
    if (!valid) throw new Error('投票选项已变化，请刷新后重试');
  } else {
    (cfg.fields || []).forEach(f => {
      const v = (payload.fields || {})[f.id];
      if (f.required && isEmpty(v)) throw new Error('请填写：' + f.name);
      if (f.type === 'phone' && !isEmpty(v) && !/^1\d{10}$/.test(String(v))) {
        throw new Error(f.name + '格式不正确');
      }
    });
  }
}

// 提交 / 修改：按学生去重，报名限制名额，任务未开启修改时不允许重复提交
function submit(taskId, payload) {
  const p = payload || {};
  return taskService.getTask(taskId).then(task => {
    if (!task) throw new Error('任务不存在或已被删除');
    if (!task.collect) throw new Error('该任务还没有配置收集内容');
    if (task.status !== 'open') throw new Error('任务未发布或已截止');
    const cfg = normalizeCollect(task);
    const all = readAll();
    const item = all.find(r => r.taskId === taskId && (
      (p.studentId && r.studentId && r.studentId === p.studentId) ||
      (p.studentName && r.studentName === p.studentName)
    ));
    if (item && !task.allowEdit) throw new Error('你已提交过，老师未开启修改');
    if (cfg.kind === 'signup' && cfg.limit > 0 && !item) {
      const joined = all.filter(r => r.taskId === taskId).length;
      if (joined >= cfg.limit) throw new Error('报名名额已满');
    }
    validate(task, p);
    if (!item) {
      const row = {
        id: genId('cr'),
        taskId,
        studentId: p.studentId || '',
        studentName: p.studentName || '家长',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      all.push(row);
      Object.assign(row, {
        answers: p.answers || {},
        fields: p.fields || {}
      });
      writeAll(all);
      return row;
    }
    item.answers = p.answers || {};
    item.fields = p.fields || {};
    item.studentName = p.studentName || item.studentName;
    item.updatedAt = Date.now();
    writeAll(all);
    return item;
  });
}

// 各类型的结果汇总：问卷逐题、投票按选项、其它按表头出行
function stats(taskId) {
  return taskService.getTask(taskId).then(task => {
    const cfg = normalizeCollect(task) || { kind: 'questionnaire', questions: [], fields: [], limit: 0 };
    const responses = listResponses(taskId);
    const base = {
      kind: cfg.kind,
      kindText: KIND_TEXT[cfg.kind] || '收集',
      total: responses.length,
      limit: cfg.limit,
      responses
    };
    if (cfg.kind === 'questionnaire') {
      base.questions = cfg.questions.map(q => {
        const values = responses.map(r => (r.answers || {})[q.id]).filter(v => !isEmpty(v));
        const item = {
          id: q.id,
          title: q.title,
          type: q.type,
          typeText: QUESTION_TYPES[q.type] || '填空',
          count: values.length
        };
        if (q.type === 'single' || q.type === 'multi') {
          item.options = q.options.map(o => ({
            text: o,
            count: values.filter(v => (Array.isArray(v) ? v.indexOf(o) > -1 : v === o)).length
          })).map(o => Object.assign({}, o, {
            percent: values.length ? Math.round(o.count / values.length * 100) : 0
          }));
        } else if (q.type === 'rating') {
          const nums = values.map(Number).filter(n => !isNaN(n));
          item.average = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : '—';
        } else if (q.type === 'image') {
          item.images = values.reduce((arr, v) => arr.concat(Array.isArray(v) ? v : [v]), []).filter(Boolean);
        } else {
          item.texts = values.map(v => String(v));
        }
        return item;
      });
    } else if (cfg.kind === 'poll') {
      const q = cfg.questions[0] || { id: 'poll', title: '投票', options: [] };
      const values = responses.map(r => (r.answers || {})[q.id]).filter(v => !isEmpty(v));
      base.title = q.title || '投票';
      base.multiple = cfg.multiple;
      base.options = (q.options || []).map(o => ({
        text: o,
        count: values.filter(v => (Array.isArray(v) ? v.indexOf(o) > -1 : v === o)).length
      })).map(o => Object.assign({}, o, {
        percent: values.length ? Math.round(o.count / values.length * 100) : 0
      }));
    } else {
      base.columns = (cfg.fields || []).map(f => ({ id: f.id, name: f.name, type: f.type, typeText: FIELD_TYPES[f.type] || '文本' }));
      base.rows = responses.map(r => ({
        id: r.id,
        studentName: r.studentName,
        timeText: r.updatedAt ? new Date(r.updatedAt).toLocaleString('zh-CN') : '',
        cells: (cfg.fields || []).map(f => {
          const v = (r.fields || {})[f.id];
          return Array.isArray(v) ? v.join('、') : (v == null ? '' : String(v));
        })
      }));
    }
    return base;
  });
}

function csvCell(v) {
  const s = String(v == null ? '' : v).replace(/"/g, '""');
  return '"' + s + '"';
}

function exportCsv(taskId) {
  return Promise.all([taskService.getTask(taskId), stats(taskId)]).then(res => {
    const task = res[0];
    const s = res[1];
    const lines = [];
    if (s.kind === 'questionnaire') {
      lines.push(['提交人', '提交时间'].concat((s.questions || []).map(q => q.title)).map(csvCell).join(','));
      (s.responses || []).forEach(r => {
        const cells = (s.questions || []).map(q => {
          const v = (r.answers || {})[q.id];
          return Array.isArray(v) ? v.join('、') : (v == null ? '' : v);
        });
        const time = r.updatedAt ? new Date(r.updatedAt).toLocaleString('zh-CN') : '';
        lines.push([r.studentName, time].concat(cells).map(csvCell).join(','));
      });
    } else if (s.kind === 'poll') {
      lines.push(['提交人', '提交时间', s.title || '投票'].map(csvCell).join(','));
      (s.responses || []).forEach(r => {
        const q = ((task && task.collect && task.collect.questions) || [])[0] || {};
        const v = (r.answers || {})[q.id];
        lines.push([r.studentName, r.updatedAt ? new Date(r.updatedAt).toLocaleString('zh-CN') : '', Array.isArray(v) ? v.join('、') : (v || '')].map(csvCell).join(','));
      });
    } else {
      lines.push(['提交人'].concat((s.columns || []).map(c => c.name)).map(csvCell).join(','));
      (s.rows || []).forEach(row => {
        lines.push([row.studentName].concat(row.cells).map(csvCell).join(','));
      });
    }
    const name = (task && task.title) || '收集结果';
    return {
      title: name,
      csv: lines.join('\r\n'),
      filename: name + '-结果.csv'
    };
  });
}

function listCollectTasks() {
  return taskService.listTasks({ type: 'survey' }).then(tasks => {
    const all = readAll();
    return tasks.map(t => Object.assign({}, t, {
      kind: t.collect ? t.collect.kind : '',
      kindText: t.collect ? (KIND_TEXT[t.collect.kind] || '收集') : '未配置',
      responseCount: all.filter(r => r.taskId === t.id).length
    }));
  });
}

// 新建时的默认字段 / 题目模板
function defaults(kind) {
  const now = Date.now();
  if (kind === 'poll') {
    return {
      questions: [{
        id: 'q-' + now,
        title: '请选择',
        type: 'single',
        required: true,
        options: ['选项一', '选项二']
      }],
      fields: []
    };
  }
  if (kind === 'questionnaire') {
    return {
      questions: [{
        id: 'q-' + now,
        title: '请填写题目',
        type: 'single',
        required: true,
        options: ['选项一', '选项二']
      }],
      fields: []
    };
  }
  const preset = {
    chain: ['姓名', '联系电话', '备注'],
    signup: ['学生姓名', '联系电话', '备注'],
    form: ['姓名', '手机号', '备注']
  }[kind] || ['姓名', '备注'];
  return {
    questions: [],
    fields: preset.map((name, i) => ({
      id: 'f-' + now + '-' + i,
      name,
      type: name.indexOf('电话') > -1 || name.indexOf('手机') > -1 ? 'phone' : 'text',
      required: i === 0,
      options: []
    }))
  };
}

module.exports = {
  KEY_RESPONSES,
  KIND_TEXT,
  QUESTION_TYPES,
  FIELD_TYPES,
  listResponses,
  myResponse,
  normalizeCollect,
  submit,
  stats,
  exportCsv,
  listCollectTasks,
  defaults
};
try { require('./remote').applyCollect(module.exports); } catch (e) { console.warn('remote 未加载，使用本地数据', e && e.message); }
