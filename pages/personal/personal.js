const userService = require('../../utils/services/user');
Page({
 open(e){const p=e.currentTarget.dataset.page;wx.navigateTo({url:'/pages/'+p+'/'+p});},
 switchIdentity(){
  wx.showActionSheet({itemList:['老师','班委/家委','家长/学生','学校管理员'],success:r=>{
    const roles=['教师','班委/家委','家长/学生','学校管理员'];
    const role=roles[r.tapIndex];
    userService.saveIdentity({name:role==='教师'?'林老师':role,role}).then(identity=>{
      getApp().applyIdentity(identity);
      wx.showToast({title:'已切换身份',icon:'success'});
    }).catch(err=>wx.showToast({title:(err&&err.message)||'切换失败，请重试',icon:'none'}));
  }});
 },
 exitMini(){wx.showModal({title:'退出小程序(修复白屏)',content:'本地演示版无法主动关闭微信小程序。你可以返回微信后重新进入。',showCancel:false,confirmText:'知道了'});},
 switchPlayer(){wx.showActionSheet({itemList:['系统默认播放器','兼容播放器'],success:r=>wx.showToast({title:r.tapIndex===0?'已选择系统默认播放器':'已选择兼容播放器',icon:'success'})});}
});
