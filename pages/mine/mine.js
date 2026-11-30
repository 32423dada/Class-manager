Page({
 data:{topHeight:20,roleLabel:'老师',items:[
 {name:'我的打印订单',icon:'▤',color:'blue'},
 {name:'帮助与客服',icon:'?',color:'mint'},
 {name:'推荐给其他老师',icon:'➤',color:'orange'},
 {name:'添加到我的小程序',icon:'∞',color:'yellow'},
 {name:'回收站',icon:'▤',color:'purple'},
 {name:'清除缓存',icon:'▥',color:'mint'},
 {name:'打开作业反馈提醒',icon:'!',color:'orange'},
 {name:'教育部备案公示',icon:'✦',color:'mint'}
 ]},
 onLoad(){const i=wx.getSystemInfoSync();this.setData({topHeight:i.statusBarHeight||20});},
 onShow(){const u=getApp().globalData.user||{};this.setData({roleLabel:u.role==='教师'?'老师':(u.role||'老师')});},
 openProfile(){wx.navigateTo({url:'/pages/personal/personal'});},
 openMenu(e){const n=e.currentTarget.dataset.name;
 if(n==='回收站'){wx.navigateTo({url:'/pages/recycle/recycle'});return;}
 if(n==='帮助与客服'){wx.navigateTo({url:'/pages/help/help'});return;}
 if(n==='清除缓存'){wx.showModal({title:'清除缓存',content:'确定清除本地临时缓存吗？',success:r=>{if(r.confirm)wx.showToast({title:'缓存已清理',icon:'success'});}});return;}
 if(n==='我的打印订单'){wx.showToast({title:'打印订单页面可在后续扩展',icon:'none'});return;}
 wx.showToast({title:n+'功能待接入',icon:'none'});
 }
});
