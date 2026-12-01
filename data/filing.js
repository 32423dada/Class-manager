// data/filing.js
// 教育部备案公示数据（内容来自备案平台截图）
// 以后要改备案信息，只改这个文件，页面不用动。

const sections = [
  {
    key: 'miniProgram',
    title: '小程序备案',
    badge: '已备案',
    badgeType: 'green',
    rows: [
      { k: '应用名称', v: '班级小管家' },
      { k: '公司名称', v: '北京校萌科技有限公司' },
      { k: '类型', v: '小程序' },
      { k: '服务类目', v: '教育_教育信息服务' },
      { k: '来源', v: '腾讯' }
    ]
  },
  {
    key: 'app',
    title: 'APP 备案',
    badge: '教APP备1102311号',
    badgeType: 'blue',
    badgeCode: '教APP备1102311号',
    rows: [
      { k: '应用名称', v: '班级小管家-手机端-通用版' },
      { k: '应用提供者', v: '北京校萌科技有限公司' },
      { k: '终端类型', v: '手机端' },
      { k: '操作系统', v: 'iOS 端、安卓端' },
      { k: '使用人群', v: '老师、学生、家长' }
    ],
    tags: ['ICP 备案', '安全等保']
  }
];

const image = {
  title: '备案查询截图',
  tag: '平台截图',
  src: '/assets/filing-record.jpg',
  tip: '截图仅供备案信息展示',
  note: '以上信息来源于教育移动互联网应用程序备案管理平台，可在平台中搜索「班级小管家」核对。本页仅用于展示该应用的备案信息。'
};

module.exports = { sections, image };
