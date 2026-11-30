const {getNav}=require('../../utils/nav');
const classService=require('../../utils/services/class');
const {label}=require('../../utils/identity-label');

// 学生/家长看到的班级功能
const TOOLS_STUDENT=[
 {key:'invite',name:'邀请亲属',icon:'邀'},
 {key:'album',name:'相册网盘',icon:'相'},
 {key:'growth',name:'成长记录',icon:'成'},
 {key:'leave',name:'请假管理',icon:'假'},
 {key:'timetable',name:'班级课表',icon:'课'},
 {key:'duty',name:'值日表',icon:'值'},
 {key:'ledger',name:'记账本',icon:'账'}
];

// 老师/班委看到的班级功能
const TOOLS_MANAGER=[
 {key:'growth',name:'成长记录',icon:'成'},
 {key:'album',name:'相册网盘',icon:'相'},
 {key:'leave',name:'请假管理',icon:'假'},
 {key:'stat',name:'班级统计',icon:'统'},
 {key:'timetable',name:'班级课表',icon:'课'},
 {key:'duty',name:'值日表',icon:'值'},
 {key:'ledger',name:'记账本',icon:'账'},
 {key:'quick',name:'快速登记',icon:'登'},
 {key:'checkin',name:'签到',icon:'签'}
];

Page({
 data:{topHeight:20,capsuleWidth:0,sheet:'',sheetTitle:'',joined:null,collapsed:false,
   tools:TOOLS_STUDENT,roleLabel:'老师',identityLabel:'老师',showCreateCards:true,showMgr:false},
 onLoad(){const {statusBarHeight,capsuleWidth}=getNav();this.setData({topHeight:statusBarHeight,capsuleWidth});},
 onShow(){
   const u=getApp().globalData.user||{};
   const isStudent=u.role==='家长/学生';
   this.setData({
     roleLabel:u.role==='教师'?'老师':(u.role||'老师'),
     identityLabel:label(u)||'老师',
     tools:isStudent?TOOLS_STUDENT:TOOLS_MANAGER,
     showCreateCards:!isStudent,
     showMgr:!isStudent
   });
   classService.getJoined().then(joined=>this.setData({joined:joined||null})).catch(()=>{});
 },
 toggleTools(){this.setData({collapsed:!this.data.collapsed});},
 openClass(){wx.showToast({title:'班级详情待接入',icon:'none'});},
 openClassMgr(){wx.showToast({title:'班级管理待接入',icon:'none'});},
 openTool(e){wx.showToast({title:e.currentTarget.dataset.name+'待接入',icon:'none'});},
 openProfile(){wx.navigateTo({url:'/pages/personal/personal'});},
 openCreateJoin(){this.setData({sheet:'createJoin',sheetTitle:'添加班级'});},
 chooseSchoolRole(){this.setData({sheet:'schoolRole',sheetTitle:'请选择您的身份'});},
 closeSheet(){this.setData({sheet:''});},stop(){},
 createClass(){this.setData({sheet:''});wx.navigateTo({url:'/pages/create-class/create-class'});},
 joinClass(){this.setData({sheet:''});wx.navigateTo({url:'/pages/join-class/join-class'});},
 setRole(e){const role=e.currentTarget.dataset.role;getApp().globalData.user={name:role,role,school:'向阳实验小学'};this.setData({sheet:''});wx.showToast({title:'已选择'+role,icon:'success'});},
});
