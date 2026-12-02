const {
  features
} = require('../../utils/data');
const config = {
  homework: [
    ['发布作业', '创建新的作业任务', '＋'],
    ['作业列表', '查看全部作业与提交情况', '📝'],
    ['批改作业', '查看待批改的学生提交', '✓'],
    ['作业统计', '按学生查看完成情况', '📊']
  ],
  notice: [
    ['发布通知', '向班级成员发布重要通知', '＋'],
    ['通知列表', '查看已发布通知', '📢'],
    ['阅读统计', '查看已读与未读成员', '👁']
  ],
  checkin: [
    ['发起打卡', '创建每日或周期打卡', '＋'],
    ['今日打卡', '查看今日打卡情况', '📅'],
    ['打卡统计', '查看连续打卡与完成率', '📈']
  ],
  survey: [
    ['创建问卷', '单选、多选、填空、评分、传图', '＋'],
    ['发起接龙', '报名接龙、信息接龙', '🔗'],
    ['发起投票', '单选或多选投票', '🗳'],
    ['活动报名', '名额限制、自动查重', '📝'],
    ['填表收集', '自定义表单项与顺序', '▤'],
    ['问卷列表', '查看已发布问卷与收集', '📋'],
    ['结果统计', '查看并导出填写结果', '📊']
  ],
  exam: [
    ['创建测验', '组卷并设置答题时间', '＋'],
    ['题库管理', '管理选择题和填空题', '📚'],
    ['测验记录', '查看答题和判分结果', '📝']
  ],
  score: [
    ['录入成绩', '新增考试成绩', '＋'],
    ['成绩列表', '查看历史成绩', '📊'],
    ['成绩分析', '查看平均分与分布', '📈']
  ],
  drive: [
    ['文件列表', '浏览班级共享文件', '📁'],
    ['上传文件', '添加学习资料', '⬆'],
    ['班级相册', '查看班级照片', '🖼']
  ],
  flower: [
    ['奖励记录', '查看红花发放记录', '🌸'],
    ['奖励学生', '给学生发放奖励', '＋'],
    ['排行榜', '查看班级积分排行', '🏆']
  ],
  growth: [
    ['成长档案', '查看学生成长档案', '🌱'],
    ['奖励记录', '查看红花与表扬记录', '🌸'],
    ['成长报告', '生成阶段性成长总结', '📄']
  ],
  reading: [
    ['发布跟读', '创建跟读任务', '＋'],
    ['发布听写', '创建听写任务', '🎧'],
    ['提交记录', '查看学生录音与内容', '📄']
  ],
  toolbox: [
    ['随机点名', '随机抽取班级成员', '🎲'],
    ['口算练习', '生成口算练习', '➗'],
    ['拍照识字', '识别图片中的文字', '🔎']
  ],
  calendar: [
    ['班级课程表', '查看每周课程安排', '🗓'],
    ['编辑课程', '调整课程安排', '＋']
  ],
  duty: [
    ['本周值日', '查看本周值日安排', '🗓'],
    ['值日轮换', '查看轮换分组与顺序', '🔄'],
    ['值日记录', '查看每日完成情况', '✓']
  ],
  payment: [
    ['费用项目', '创建班级费用项目', '＋'],
    ['缴费记录', '查看登记与统计', '💳']
  ]
};
// 首页入口只带 name，这里把中文名映射回模块 id
const NAME_TO_ID = {
  '普通作业': 'homework', '打卡': 'checkin', '发成绩': 'score', '测验': 'exam',
  '成绩分析': 'score', '签到': 'checkin', '填表统计': 'survey',
  '收退款': 'payment', '通知': 'notice', '接龙': 'survey', '家长签': 'survey',
  '展开更多': 'toolbox', '作业反馈统计': 'homework', '学生表现记录': 'flower',
  '班级通知': 'notice', '班级相册': 'drive',
  '相册网盘': 'drive', '班级课表': 'calendar', '记账本': 'payment',
  '值日表': 'duty', '成长记录': 'growth'
};
// 各模块「发布/创建」跳发布页时使用的 type
const PUBLISH_TYPE = {
  homework: 'homework',
  notice: 'notice',
  checkin: 'checkin',
  survey: 'survey',
  score: 'score'
};
Page({
  data: {
    id: 'homework',
    name: '',
    desc: '',
    icon: '📚',
    entries: [],
    recentTitle: '暂无记录',
    recentDesc: '创建内容后，最近记录会显示在这里。'
  },
  onLoad(o) {
    const name = decodeURIComponent(o.name || '');
    const id = o.id || NAME_TO_ID[name] || '';
    const f = features.find(x => x.id === id);
    const configured = config[id];
    this.setData({
      id,
      name: name || (f && f.name) || '功能',
      desc: f ? f.desc : '该功能页面正在建设中',
      icon: f ? f.icon : '🛠',
      entries: (configured || []).map(x => ({
        label: x[0],
        desc: x[1],
        icon: x[2]
      })),
      recentTitle: configured ? (id === 'homework' ? '数学练习册第 32 页' : '最近一次班级活动') : '暂无记录',
      recentDesc: configured ? '演示数据 · 三年级（2）班' : '该功能尚未接入演示数据。'
    })
  },
  openEntry(e) {
    const label = e.currentTarget.dataset.label;
    const id = this.data.id;
    if (id === 'exam') {
      if (label.indexOf('题库') >= 0) return wx.navigateTo({ url: '/pages/exam-bank/exam-bank' });
      if (label.indexOf('记录') >= 0) return wx.navigateTo({ url: '/pages/task/task' });
      return wx.navigateTo({ url: '/pages/publish/publish?type=exam' });
    }
    if (id === 'score') {
      if (label.indexOf('录入') >= 0) return wx.navigateTo({ url: '/pages/score-entry/score-entry' });
      if (label.indexOf('分析') >= 0 || label.indexOf('列表') >= 0) return wx.navigateTo({ url: '/pages/score-report/score-report' });
      return wx.navigateTo({ url: '/pages/publish/publish?type=score' });
    }
    if (id === 'reading') {
      return wx.navigateTo({ url: '/pages/reading-practice/reading-practice' });
    }
    if (id === 'survey') {
      if (label.indexOf('接龙') >= 0) return wx.navigateTo({ url: '/pages/collect-create/collect-create?kind=chain' });
      if (label.indexOf('投票') >= 0) return wx.navigateTo({ url: '/pages/collect-create/collect-create?kind=poll' });
      if (label.indexOf('报名') >= 0) return wx.navigateTo({ url: '/pages/collect-create/collect-create?kind=signup' });
      if (label.indexOf('填表') >= 0) return wx.navigateTo({ url: '/pages/collect-create/collect-create?kind=form' });
      if (label.indexOf('创建问卷') >= 0) return wx.navigateTo({ url: '/pages/collect-create/collect-create?kind=questionnaire' });
      return wx.navigateTo({ url: '/pages/collect/collect' });
    }
    if (label.indexOf('发布') >= 0 || label.indexOf('创建') >= 0 || label.indexOf('发起') >= 0 || label.indexOf('录入') >= 0 || label.indexOf('上传') >= 0 || label.indexOf('奖励学生') >= 0) {
      wx.navigateTo({
        url: '/pages/publish/publish?type=' + (PUBLISH_TYPE[this.data.id] || 'homework')
      });
      return
    }
    wx.showToast({
      title: label + '页面待细化',
      icon: 'none'
    })
  }
});
