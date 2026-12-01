Page({
  data: {
    steps: [
      { id: 1, no: '1', title: '拍题上传', desc: '点击首页的“点击拍题”，现场拍照或从相册选择口算作业。' },
      { id: 2, no: '2', title: '核对题目', desc: '查看识别出的算式和答案，如有出入可直接在答案框中修改。' },
      { id: 3, no: '3', title: '检查并保存', desc: '系统标出答错的题目，确认后保存，错题会自动进入错题集。' }
    ]
  },

  goCheck() {
    wx.reLaunch({ url: '/pages/mental-check/mental-check' });
  }
});
