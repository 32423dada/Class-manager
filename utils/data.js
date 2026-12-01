const features = [
  {id:'homework',name:'作业通知',icon:'📝',color:'#EAF2FF',desc:'发布作业、提交反馈、批改统计'},
  {id:'notice',name:'班级通知',icon:'📢',color:'#FFF2E8',desc:'通知发布、阅读反馈、评论互动'},
  {id:'checkin',name:'每日打卡',icon:'📅',color:'#E8F8F1',desc:'习惯打卡、每日记录、完成统计'},
  {id:'survey',name:'接龙问卷',icon:'📋',color:'#F1ECFF',desc:'信息收集、活动报名、投票问卷'},
  {id:'exam',name:'在线测验',icon:'✏️',color:'#FFF0F2',desc:'在线答题、自动判分、答题统计'},
  {id:'score',name:'成绩管理',icon:'📊',color:'#E9F7FA',desc:'成绩录入、私密发布、成绩分析'},
  {id:'drive',name:'班级网盘',icon:'📁',color:'#FFF7E6',desc:'资料共享、文件存储、班级相册'},
  {id:'growth',name:'成长记录',icon:'🌱',color:'#EAF7EF',desc:'成长档案、奖励记录、阶段报告'},
  {id:'flower',name:'红花奖励',icon:'🌸',color:'#FFF0F5',desc:'奖励点评、积分排行、电子奖状'},
  {id:'reading',name:'跟读听写',icon:'🎧',color:'#EAF7FF',desc:'跟读练习、听写任务、录音提交'},
  {id:'toolbox',name:'工具箱',icon:'🧰',color:'#F0F3F8',desc:'点名、口算、拍照识字等工具'},
  {id:'calendar',name:'课程表',icon:'🗓️',color:'#F1F7E9',desc:'班级课程安排与日历查看'},
  {id:'duty',name:'值日表',icon:'🧹',color:'#E8F7F0',desc:'值日安排、轮换记录、完成情况'},
  {id:'payment',name:'班级缴费',icon:'💳',color:'#FDEFE8',desc:'费用项目、缴费登记与统计'}
];
const tasks = [
  {id:1,title:'数学练习册第 32 页',subject:'数学',type:'作业',deadline:'今天 20:00',status:'待提交',detail:'完成练习册第 32 页第 1—8 题，拍照上传作业。',done:26,total:42},
  {id:2,title:'英语 Unit 4 单词跟读',subject:'英语',type:'跟读',deadline:'明天 18:00',status:'进行中',detail:'完成 Unit 4 单词跟读，提交一段朗读录音。',done:31,total:42},
  {id:3,title:'周末阅读打卡',subject:'语文',type:'打卡',deadline:'周日 21:00',status:'进行中',detail:'阅读课外书 20 分钟，上传阅读照片并写一句感受。',done:18,total:42}
];
module.exports={features,tasks};
