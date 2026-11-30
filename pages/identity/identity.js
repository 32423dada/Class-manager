const { getNav } = require('../../utils/nav');
const userService = require('../../utils/services/user');
const classService = require('../../utils/services/class');
Page({
  data:{statusBarHeight:20,navHeight:44,activeRole:'',submitting:false},
  onLoad(){
    const {statusBarHeight,navHeight}=getNav();
    this.setData({statusBarHeight,navHeight});
  },
  onShow(){userService.getIdentity().then(identity=>{this.setData({activeRole:identity?identity.role:''});}).catch(()=>{});},
  chooseRole(e){
    if(this.data.submitting)return;
    const {role,name}=e.currentTarget.dataset;
    this.setData({submitting:true});
    userService.saveIdentity({name,role,school:'向阳实验小学'}).then(identity=>{
      getApp().applyIdentity(identity);
      this.setData({activeRole:identity.role,submitting:false});
      // 老师：先设置教授范围；班委/家委：直接创建班级；家长学生：先查找加入班级
      if (identity.role === '教师') {
        wx.navigateTo({url:'/pages/teach-range/teach-range'});
      } else if (identity.role === '班委/家委') {
        // 班委/家委：还没有班级就直接创建，已有班级回首页
        classService.getJoined().then(joined=>{
          if (joined) wx.switchTab({url:'/pages/home/home'});
          else wx.navigateTo({url:'/pages/create-class/create-class'});
        }).catch(()=>wx.navigateTo({url:'/pages/create-class/create-class'}));
      } else if (identity.role === '家长/学生') {
        wx.navigateTo({url:'/pages/join-class/join-class'});
      } else {
        wx.switchTab({url:'/pages/home/home'});
      }
    }).catch(err=>{
      this.setData({submitting:false});
      wx.showToast({title:(err&&err.message)||'身份保存失败，请重试',icon:'none'});
    });
  },
  goHome(){wx.switchTab({url:'/pages/home/home'});},
  schoolVersion(){wx.showToast({title:'学校版入口暂未接入',icon:'none'});},
  introVideo(){wx.showToast({title:'介绍视频暂未接入',icon:'none'});},
  learnMore(){wx.showToast({title:'介绍页面暂未接入',icon:'none'});}
});
