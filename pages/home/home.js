const {getNav}=require('../../utils/nav');
const userService=require('../../utils/services/user');
const classService=require('../../utils/services/class');
const taskService=require('../../utils/services/task');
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
 isStudent:false,roleLabel:'',displayName:'',identityLabel:'',avatarChar:'',tipVisible:false,unread:0,
 hasClass:false,className:'',taskList:[],letterVisible:true},
 onLoad(){const {statusBarHeight,capsuleWidth}=getNav();this.setData({topHeight:statusBarHeight,capsuleWidth});},
 onShow(){
   // 用户可通过信封右上角「···」删除这封信，删除状态保存在本机
   this.setData({letterVisible:storage.read('letterDismissed',false)!==true});
   const app=getApp();
   // 身份以后端为准，未取到身份时回身份页，不再按默认老师渲染
   (app.globalData.userReady||Promise.resolve()).then(()=>{
     const u=app.globalData.user;
     if(!u||!u.role){wx.reLaunch({url:'/pages/identity/identity'});return;}
     this.refreshRole(u);
     this.syncClass();
     this.loadTasks();
     this.maybeShowTip();
   });
 },
 // 老师/班委没有班级时，在首页给出创建入口，由用户自己决定
 syncClass(){
   classService.getJoined().then(cls=>this.setData({hasClass:!!cls,className:(cls&&cls.name)||''}))
     .catch(()=>this.setData({hasClass:false,className:''}));
 },
 createClass(){wx.navigateTo({url:'/pages/create-class/create-class'});},
 // 信封右上角「···」：用户自行决定是否删除
 moreLetter(){
   wx.showActionSheet({
     itemList:['不再显示这封信'],
     success:res=>{
       if(res.tapIndex!==0) return;
       storage.write('letterDismissed',true);
       this.setData({letterVisible:false});
       wx.showToast({title:'已删除',icon:'success'});
     }
   });
 },
 // 首页任务列表：读当前班级的真实任务
 loadTasks(){
   classService.getJoined()
     .then(cls=>taskService.listTasks(cls&&cls.id?{classId:cls.id}:{}))
     .then(list=>{
       this.allTasks=(list||[]).map(t=>({
         id:t.id,
         title:t.title||'未命名任务',
         typeText:t.typeText||'任务',
         statusText:t.statusText||'',
         subject:t.subject||'综合',
         deadlineText:t.deadlineText||'',
         creatorName:t.creatorName||'',
         total:Number(t.studentCount||t.total||0),
         submitted:Number(t.submissionCount||0)
       }));
       this.applyTaskTab();
     })
     .catch(()=>{this.allTasks=[];this.setData({taskList:[]});});
 },
 applyTaskTab(){
   const all=this.allTasks||[];
   const u=getApp().globalData.user||{};
   const list=this.data.taskTab==='mine'&&u.name?all.filter(t=>t.creatorName===u.name):all;
   this.setData({taskList:list});
 },
 openTask(e){const id=e.currentTarget.dataset.id;if(id)wx.navigateTo({url:'/pages/detail/detail?id='+id});},
 // 按身份切换首页形态：老师/班委=常用功能看板，家长学生=任务列表
 refreshRole(u){
   u=u||getApp().globalData.user||{};
   const role=u.role||'';
   const isStudent=role==='家长/学生';
   this.setData({
     isStudent,
     roleLabel:role==='教师'?'老师':role,
     displayName:u.name||'',
     identityLabel:label(u)||'',
     avatarChar:(u.name||'').substring(0,1),
     showTasks:isStudent?true:this.data.showTasks,
     // 未读数量来自消息服务，页面不再假造 1/2 条
     unread:0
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
       this.syncClass();
       wx.showToast({title:'已切换为'+list[r.tapIndex],icon:'success'});
     }).catch(err=>wx.showToast({title:(err&&err.message)||'切换失败',icon:'none'}));
   }});
 },
 toggleMode(){this.setData({showTasks:!this.data.showTasks});},
 switchSubject(){wx.showActionSheet({itemList:['语文','数学','英语','综合'],success:r=>wx.showToast({title:'已切换学科分类',icon:'none'})});},
 switchTaskTab(e){this.setData({taskTab:e.currentTarget.dataset.tab},()=>this.applyTaskTab());},
 onKeyword(e){this.setData({keyword:e.detail.value});},
 search(){wx.showToast({title:this.data.keyword?'搜索：'+this.data.keyword:'请输入搜索内容',icon:'none'});},
 openFeature(e){const name=e.currentTarget.dataset.name;wx.navigateTo({url:'/pages/feature/feature?name='+encodeURIComponent(name)});},
 openTemplate(e){const name=e.currentTarget.dataset.name;
   if(name.indexOf('查看更多')>=0){wx.navigateTo({url:'/pages/template-library/template-library'});return;}
   wx.navigateTo({url:'/pages/publish/publish?type=checkin&template='+encodeURIComponent(name)});},
 goPublish(){wx.navigateTo({url:'/pages/publish/publish?type=homework'});},
 openMessage(){wx.navigateTo({url:'/pages/message/message'});},
 openTasks(){wx.navigateTo({url:'/pages/task/task'});},
 openVideo(){wx.showToast({title:'快速入门视频待接入',icon:'none'});},
 openHelp(){wx.navigateTo({url:'/pages/help/help'});},
 openFaq(){wx.navigateTo({url:'/pages/help/help'});},
 openService(){wx.showToast({title:'在线客服待接入',icon:'none'});},
 filterTasks(){wx.showActionSheet({itemList:['全部任务','作业','打卡','通知','测验'],success:()=>wx.showToast({title:'筛选条件已选择',icon:'none'})});}
});
