const {getNav}=require('../../utils/nav');
const {label}=require('../../utils/identity-label');
const cache=require('../../utils/services/cache');

const TEACHER_ITEMS=[
 {name:'我的打印订单',icon:'▤',color:'blue'},
 {name:'学生档案',icon:'✎',color:'blue'},
 {name:'家庭成员',icon:'♧',color:'mint'},
 {name:'帮助与客服',icon:'?',color:'mint'},
 {name:'推荐给其他老师',icon:'➤',color:'orange'},
 {name:'添加到我的小程序',icon:'∞',color:'yellow'},
 {name:'回收站',icon:'▤',color:'purple'},
 {name:'清除缓存',icon:'▥',color:'mint'},
 {name:'打开作业反馈提醒',icon:'!',color:'orange'},
 {name:'教育部备案公示',icon:'✦',color:'mint'}
];

const STUDENT_ITEMS=[
 {name:'学生档案',icon:'✎',color:'blue'},
 {name:'家庭成员',icon:'♧',color:'mint'},
 {name:'帮助与客服',icon:'?',color:'mint'},
 {name:'推荐给其他老师',icon:'➤',color:'orange'},
 {name:'添加到我的小程序',icon:'∞',color:'yellow'},
 {name:'清除缓存',icon:'▥',color:'mint'},
 {name:'打开作业提醒',icon:'!',color:'orange'}
];

const COMMITTEE_ITEMS=[
 {name:'我的积分',icon:'★',color:'orange',dot:true}
].concat(TEACHER_ITEMS);

Page({
 data:{topHeight:20,roleLabel:'',displayName:'',isStudent:false,items:TEACHER_ITEMS,version:'0.7.3',showAddGuide:false,showShareGuide:false},
 onLoad(){const {statusBarHeight}=getNav();this.setData({topHeight:statusBarHeight});},
 onShow(){
   const app=getApp();
   (app.globalData.userReady||Promise.resolve()).then(()=>{
     const u=app.globalData.user;
     if(!u||!u.role) return wx.reLaunch({url:'/pages/identity/identity'});
     const isStudent=u.role==='家长/学生';
     const isCommittee=u.role==='班委/家委';
     const roleLabel=u.role==='教师'?'老师':u.role;
     this.setData({
       isStudent,
       roleLabel,
       displayName:label(u)||roleLabel,
       items:isStudent?STUDENT_ITEMS:(isCommittee?COMMITTEE_ITEMS:TEACHER_ITEMS)
     });
   });
 },
 openProfile(){wx.navigateTo({url:'/pages/personal/personal'});},

 // 添加到我的小程序：微信没有「一键添加」的 API，只能先查状态再引导
 addToMyMiniProgram(){
   const openGuide=()=>this.setData({showAddGuide:true});
   if(typeof wx.checkIsAddedToMyMiniProgram==='function'){
     wx.checkIsAddedToMyMiniProgram({
       success:res=>{
         if(res&&res.added) wx.showToast({title:'已经添加到我的小程序了',icon:'none'});
         else openGuide();
       },
       fail:openGuide
     });
   }else{
     openGuide();
   }
 },
 closeAddGuide(){this.setData({showAddGuide:false});},

 // 推荐给其他老师：弹分享引导，卡片里用 open-type="share" 的按钮直接唤起转发面板
 recommendToTeacher(){this.setData({showShareGuide:true});},
 closeShareGuide(){this.setData({showShareGuide:false});},
 onShareAppMessage(){
   return {
     title:'班级小管家 · 免费的家校沟通工具',
     path:'/pages/home/home'
   };
 },
 noop(){},
 openMenu(e){const n=e.currentTarget.dataset.name;
 if(n==='学生档案'){wx.navigateTo({url:'/pages/student-profile/student-profile'});return;}
 if(n==='家庭成员'){wx.navigateTo({url:'/pages/family/family'});return;}
 if(n==='回收站'){wx.navigateTo({url:'/pages/recycle/recycle'});return;}
 if(n==='帮助与客服'){wx.navigateTo({url:'/pages/help/help'});return;}
 if(n==='清除缓存'){wx.showModal({title:'清理临时缓存',content:'只会清理搜索记录、草稿和临时文件，不会删除班级、任务与成绩数据。',success:r=>{if(r.confirm){const res=cache.clearTemporary();wx.showToast({title:'已清理 '+res.removed+' 项',icon:'success'});}}});return;}
 if(n==='我的打印订单'){wx.navigateTo({url:'/pages/print-orders/print-orders'});return;}
 if(n==='设置'){wx.navigateTo({url:'/pages/settings/settings'});return;}
 if(n==='打开作业反馈提醒'||n==='打开作业提醒'){wx.navigateTo({url:'/pages/reminder-settings/reminder-settings'});return;}
 if(n==='推荐给其他老师'){this.recommendToTeacher();return;}
 if(n==='我的积分'){wx.showToast({title:'积分明细待接入',icon:'none'});return;}
 if(n==='教育部备案公示'){wx.navigateTo({url:'/pages/filing/filing'});return;}
 if(n==='添加到我的小程序'){this.addToMyMiniProgram();return;}
 if(n==='APP版'){wx.navigateTo({url:'/pages/app-guide/app-guide'});return;}
 wx.showToast({title:n+'功能待接入',icon:'none'});
 }
});
