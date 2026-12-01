// data/app-guide.js
// APP 版下载指引（内容来自「如何下载使用APP」说明图）
// 以后改文案只改这个文件，页面不用动。

const download = {
  title: '如何下载使用 APP？',
  subtitle: '装到手机上，批改和上传更快',
  groups: [
    {
      key: 'notInstalled',
      title: '未安装 APP',
      steps: [
        { no: '01', text: '打开手机【应用商店】' },
        { no: '02', text: '搜索【班级小管家】' },
        { no: '03', text: '安装并使用' }
      ]
    },
    {
      key: 'installed',
      title: '已安装 APP',
      steps: [
        { no: '01', text: '在手机桌面中找到【班级小管家】' },
        { no: '02', text: '打开并使用' }
      ]
    }
  ]
};

const advantages = [
  {
    icon: '◉',
    title: '稳定流畅',
    items: ['运行稳定', '体验流畅', '兼容性好']
  },
  {
    icon: '↑',
    title: '极速上传',
    items: ['上传快速', '超长视频', '超长录音']
  },
  {
    icon: '↗',
    title: '高效批改',
    items: ['个性贴纸', '快速筛选', '稳定连批']
  },
  {
    icon: '✦',
    title: '数据互通',
    items: ['与小程序数据完全同步', '支持微信或手机登录', '作业提醒及时通知']
  }
];

module.exports = { download, advantages };
