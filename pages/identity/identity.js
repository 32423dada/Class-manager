const { getNav } = require('../../utils/nav');
const userService = require('../../utils/services/user');
const classService = require('../../utils/services/class');
const storage = require('../../utils/services/storage');
const auth = require('../../utils/services/auth');
Page({
  data:{statusBarHeight:20,navHeight:44,activeRole:'',submitting:false,agreed:false},
  onLoad(){
    const {statusBarHeight,navHeight}=getNav();
    this.setData({statusBarHeight,navHeight,agreed:!!storage.read('privacyAgreed',0)});
    // 注销后重新进入：确保有新会话 uid，后续绑定/提交才有归属
    auth.ensureLogin().catch(()=>{});
  },
  onShow(){
    this.setData({agreed:!!storage.read('privacyAgreed',0)});
    userService.getIdentity().then(identity=>{this.setData({activeRole:identity?identity.role:''});}).catch(()=>{});
  },
  toggleAgree(){
    const next=!this.data.agreed;
    this.setData({agreed:next});
    // 勾选即视为同意，避免再去隐私页点一次
    if(next)storage.write('privacyAgreed',Date.now());
    else storage.remove('privacyAgreed');
  },
  openPrivacy(){wx.navigateTo({url:'/pages/privacy/privacy'});},
  chooseRole(e){
    if(this.data.submitting)return;
    const {role,name}=e.currentTarget.dataset;
    if(!storage.read('privacyAgreed',0)){
      wx.showModal({
        title:'隐私保护指引',
        content:'创建身份前需要先阅读并同意《隐私保护指引》，我们只在本机保存你的身份与班级信息。',
        confirmText:'去查看',
        success:r=>{if(r.confirm)this.openPrivacy();}
      });
      return;
    }
    this.setData({submitting:true});
    userService.saveIdentity({name,role,school:'向阳实验小学'}).then(identity=>{
      getApp().applyIdentity(identity);
      this.setData({activeRole:identity.role,submitting:false});
      // 老师：无班级创建，有班级回首页；班委/家委与家长学生：只能加入已有班级，不创建班级
      if (identity.role === '教师') {
        classService.getJoined().then(joined=>{
          if (joined) wx.switchTab({url:'/pages/home/home'});
          else wx.navigateTo({url:'/pages/create-class/create-class'});
        }).catch(()=>wx.navigateTo({url:'/pages/create-class/create-class'}));
      } else if (identity.role === '班委/家委') {
        classService.getJoined().then(joined=>{
          if (joined) wx.switchTab({url:'/pages/class/class'});
          else wx.navigateTo({url:'/pages/join-class/join-class'});
        }).catch(()=>wx.navigateTo({url:'/pages/join-class/join-class'}));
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
  schoolVersion(){wx.navigateTo({url:'/pages/school-version/school-version'});},
  introVideo(){wx.showToast({title:'介绍视频暂未接入',icon:'none'});},
  learnMore(){wx.navigateTo({url:'/pages/help/help'});}
});
