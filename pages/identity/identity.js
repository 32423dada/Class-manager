const { getNav } = require('../../utils/nav');
const userService = require('../../utils/services/user');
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
    const {role}=e.currentTarget.dataset;
    if(!storage.read('privacyAgreed',0)){
      wx.showModal({
        title:'隐私保护指引',
        content:'创建身份前需要先阅读并同意《隐私保护指引》，你的身份与班级信息将保存到服务端。',
        confirmText:'去查看',
        success:r=>{if(r.confirm)this.openPrivacy();}
      });
      return;
    }
    // 家长/学生、班委/家委要先选具体身份，避免直接生成“家长”身份
    if(role==='家长/学生'){
      wx.showActionSheet({itemList:['学生','家长'],success:r=>this.doChoose(role,r.tapIndex===0?'学生':'家长')});
      return;
    }
    if(role==='班委/家委'){
      wx.showActionSheet({itemList:['班委','家委'],success:r=>this.doChoose(role,r.tapIndex===0?'班委':'家委')});
      return;
    }
    this.doChoose(role,'');
  },
  doChoose(role,subRole){
    this.setData({submitting:true});
    userService.listIdentities().then(list=>{
      const hit=(list||[]).find(i=>i.role===role && (role!=='家长/学生' || (i.subRole||'')===subRole) && (role!=='班委/家委' || (i.subRole||'')===subRole));
      const patch={role};
      if(subRole)patch.subRole=subRole;
      if(hit){
        patch.id=hit.id;
        patch.name=hit.name;
      }
      return userService.saveIdentity(patch);
    }).then(identity=>{
      getApp().applyIdentity(identity);
      this.setData({activeRole:identity.role,submitting:false});
      // 老师/班委先回首页，是否创建班级由用户自己决定；家长学生：先查找加入班级
      if (identity.role === '教师' || identity.role === '班委/家委') {
        wx.switchTab({url:'/pages/home/home'});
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
