const {getNav}=require('../../utils/nav');
const userService=require('../../utils/services/user');
const storage=require('../../utils/services/storage');
const {label}=require('../../utils/identity-label');

const subjectItems=[
{name:'普通作业',icon:'▰',color:'cyan'},{name:'打卡',icon:'◈',color:'green'},{name:'发成绩',icon:'A+',color:'blue'},{name:'测验',icon:'100',color:'orange'},{name:'成绩分析',icon:'▥',color:'purple'},{name:'发奖状',icon:'❋',color:'red'}
];
const classItems=[
{name:'填表统计',icon:'▤',color:'orange'},{name:'收退款',icon:'◆',color:'green'},{name:'通知',icon:'◀',color:'yellow'},{name:'接龙',icon:'☷',color:'green'},
{name:'信息核发',icon:'▦',color:'blue'},{name:'成绩分析',icon:'▥',color:'purple'},{name:'签到',icon:'☑',color:'blue',badge:'NEW'},{name:'展开更多',icon:'▩',color:'cyan'}
];

Page({
 data:{topHeight:20,capsuleWidth:0,keyword:'',showTasks:true,taskTab:'all',subjectItems,classItems,
 templates:['截图收集','照片收集','考试通知','每日作业打卡','志愿者招募报名','岗位实习日志打卡','姓名接龙','报名接龙','身份证号码统计','查看更多 ›'],
 hotItems:['作业反馈统计','学生表现记录','班级通知','班级相册'],
 isStudent:false,isCommittee:false,roleLabel:'老师',displayName:'林老师',identityLabel:'老师',avatarChar:'林',tipVisible:false,unread:0},
 onLoad(){const {statusBarHeight,capsuleWidth}=getNav();this.setData({topHeight:statusBarHeight,capsuleWidth});},
 onShow(){
   const u=getApp().globalData.user||{};
   this.refreshRole(u);
   this.maybeShowTip();
 },
 // 按身份切换首页形态：老师/班委=常用功能看板，家长学生=任务列表
 refreshRole(u){
   u=u||getApp().globalData.user||{};
   const role=u.role||'教师';
   const isStudent=role==='家长/学生';
   const isCommittee=role==='班委/家委';
   this.setData({
     isStudent,
     isCommittee,
     roleLabel:role==='教师'?'老师':role,
     displayName:u.name||'用户',
     identityLabel:label(u)||'老师',
     avatarChar:(u.name||'用').substring(0,1),
     showTasks:isStudent?true:this.data.showTasks,
     unread:isStudent?1:(isCommittee?2:1)
   });
 },
 maybeShowTip(){
   if(!this.data.isStudent) return;
   if(storage.read('homeTipShown',0)) return;
   storage.write('homeTipShown',1);
   this.setData({tipVisible:true});
   setTimeout(()=>this.setData({tipVisible:false}),4000);
 },
 tapAvatar(){this.setData({tipVisible:false});this.switchIdentity();},
 switchIdentity(){
   const list=['老师','家长/学生','班委/家委','学校管理员'];
   const roles=['教师','家长/学生','班委/家委','学校管理员'];
   wx.showActionSheet({itemList:list,success:r=>{
     if(roles[r.tapIndex]==='学校管理员'){
       wx.navigateTo({url:'/pages/school-version/school-version'});
       return;
     }
     userService.saveIdentity({role:roles[r.tapIndex]}).then(identity=>{
       getApp().applyIdentity(identity);
       this.refreshRole();
       wx.showToast({title:'已切换为'+list[r.tapIndex],icon:'success'});
     }).catch(err=>wx.showToast({title:(err&&err.message)||'切换失败',icon:'none'}));
   }});
 },
 toggleMode(){this.setData({showTasks:!this.data.showTasks});},
 switchSubject(){wx.showActionSheet({itemList:['语文','数学','英语','综合'],success:r=>wx.showToast({title:'已切换学科分类',icon:'none'})});},
 switchTaskTab(e){this.setData({taskTab:e.currentTarget.dataset.tab});},
 onKeyword(e){this.setData({keyword:e.detail.value});},
 search(){wx.showToast({title:this.data.keyword?'搜索：'+this.data.keyword:'请输入搜索内容',icon:'none'});},
 openFeature(e){const name=e.currentTarget.dataset.name;wx.navigateTo({url:'/pages/feature/feature?name='+encodeURIComponent(name)});},
 openTemplate(e){if(this.data.isCommittee){wx.showToast({title:'班委/家委不能发布任务',icon:'none'});return;}const name=e.currentTarget.dataset.name;
   if(name.indexOf('查看更多')>=0){wx.navigateTo({url:'/pages/template-library/template-library'});return;}
   wx.navigateTo({url:'/pages/publish/publish?type=checkin&template='+encodeURIComponent(name)});},
 goPublish(){if(this.data.isCommittee){wx.showToast({title:'班委/家委不能发布任务',icon:'none'});return;}wx.navigateTo({url:'/pages/publish/publish?type=homework'});},
 openMessage(){wx.navigateTo({url:'/pages/message/message'});},
 openTasks(){wx.navigateTo({url:'/pages/task/task'});},
 openVideo(){wx.showToast({title:'快速入门视频待接入',icon:'none'});},
 openHelp(){wx.navigateTo({url:'/pages/help/help'});},
 openFaq(){wx.navigateTo({url:'/pages/help/help'});},
 openService(){wx.showToast({title:'在线客服待接入',icon:'none'});},
 filterTasks(){wx.showActionSheet({itemList:['全部任务','作业','打卡','通知','测验'],success:()=>wx.showToast({title:'筛选条件已选择',icon:'none'})});}
});
