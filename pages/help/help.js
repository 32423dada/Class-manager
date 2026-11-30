Page({
  data: {
    faq: ['双胞胎/多个孩子同一个微信如何加入班级', '收款功能入门教程'],
    categories: [{
        name: '使用入门',
        icon: '➤',
        color: 'yellow'
      }, {
        name: '使用场景',
        icon: '✿',
        color: ''
      }, {
        name: '作业类',
        icon: '▤',
        color: ''
      }, {
        name: '打卡类',
        icon: '✓',
        color: 'green'
      },
      {
        name: '成绩类',
        icon: 'A+',
        color: ''
      }, {
        name: '云打印',
        icon: '▣',
        color: ''
      }, {
        name: '收款类',
        icon: '◆',
        color: 'green'
      }, {
        name: '家长签',
        icon: '✎',
        color: 'orange'
      },
      {
        name: '填表收集',
        icon: '▣',
        color: 'orange'
      }, {
        name: '信息核查',
        icon: '▤',
        color: ''
      }, {
        name: '选课',
        icon: '◷',
        color: ''
      }, {
        name: '学校管理',
        icon: '♟',
        color: 'purple'
      },
      {
        name: '接龙&报名',
        icon: '☷',
        color: 'green'
      }, {
        name: '网盘&相册',
        icon: '▣',
        color: 'yellow'
      }, {
        name: '成长记录',
        icon: '▣',
        color: ''
      }, {
        name: '通知类',
        icon: '◀',
        color: 'yellow'
      },
      {
        name: '制作奖状',
        icon: '▤',
        color: 'orange'
      }, {
        name: '班级管理',
        icon: '♣',
        color: 'yellow'
      }, {
        name: '设置与安全',
        icon: '⚙',
        color: ''
      }
    ]
  },
  open(e) {
    wx.showToast({
      title: e.currentTarget.dataset.name + '帮助内容待补充',
      icon: 'none'
    });
  },
  feedback() {
    wx.showToast({
      title: '反馈入口待接入',
      icon: 'none'
    });
  },
  service() {
    wx.showToast({
      title: '本地版不接入在线客服',
      icon: 'none'
    });
  }
});