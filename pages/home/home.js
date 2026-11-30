const subjectItems=[
{name:'普通作业',icon:'▰',color:'cyan'},{name:'打卡',icon:'◈',color:'green'},{name:'发成绩',icon:'A+',color:'blue'},{name:'测验',icon:'100',color:'orange'},{name:'成绩分析',icon:'▥',color:'purple'}
];
const classItems=[
{name:'签到',icon:'☑',color:'blue',badge:'NEW'},{name:'快速登记',icon:'▤',color:'yellow'},{name:'填表统计',icon:'▣',color:'orange'},{name:'收退款',icon:'◆',color:'green'},
{name:'通知',icon:'◀',color:'yellow'},{name:'接龙',icon:'☷',color:'green'},{name:'家长签',icon:'✎',color:'orange'},{name:'展开更多',icon:'▦',color:'cyan'}
];
Page({
 data:{topHeight:20,keyword:'',showTasks:false,taskTab:'all',subjectItems,classItems,
 templates:['课外书阅读打卡','课内阅读打卡','每日作业打卡','亲子阅读打卡','拼音打卡','背诵打卡','语文读书打卡','英语读书打卡'],
 hotItems:['作业反馈统计','学生表现记录','班级通知','班级相册']},
 onLoad(){const i=wx.getSystemInfoSync();this.setData({topHeight:i.statusBarHeight||20});},
 onShow(){const u=getApp().globalData.user||{};this.setData({roleLabel:u.role==='教师'?'老师':(u.role||'老师')});},
 toggleMode(){this.setData({showTasks:!this.data.showTasks});},
 switchSubject(){wx.showActionSheet({itemList:['语文','数学','英语','综合'],success:r=>wx.showToast({title:'已切换学科分类',icon:'none'})});},
 switchTaskTab(e){this.setData({taskTab:e.currentTarget.dataset.tab});},
 onKeyword(e){this.setData({keyword:e.detail.value});},
 search(){wx.showToast({title:this.data.keyword?'搜索：'+this.data.keyword:'请输入搜索内容',icon:'none'});},
 openFeature(e){const name=e.currentTarget.dataset.name;wx.navigateTo({url:'/pages/feature/feature?name='+encodeURIComponent(name)});},
 openTemplate(e){wx.navigateTo({url:'/pages/publish/publish?type=checkin&template='+encodeURIComponent(e.currentTarget.dataset.name)});},
 goPublish(){wx.navigateTo({url:'/pages/publish/publish?type=homework'});},
 filterTasks(){wx.showActionSheet({itemList:['全部任务','作业','打卡','通知','测验'],success:()=>wx.showToast({title:'筛选条件已选择',icon:'none'})});}
});
