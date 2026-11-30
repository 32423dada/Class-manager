Page({data:{topHeight:20,sheet:'',sheetTitle:''},
onLoad(){const i=wx.getSystemInfoSync();this.setData({topHeight:i.statusBarHeight||20});},
openCreateJoin(){this.setData({sheet:'createJoin',sheetTitle:'创建/加入班级'});},
chooseSchoolRole(){this.setData({sheet:'schoolRole',sheetTitle:'请选择您的身份'});},
closeSheet(){this.setData({sheet:''});},stop(){},
createClass(){this.setData({sheet:''});wx.showModal({title:'创建班级',editable:true,placeholderText:'请输入班级名称',success:r=>{if(r.confirm)wx.showToast({title:'下一步：完善班级信息',icon:'none'});}});},
joinClass(){this.setData({sheet:''});wx.showModal({title:'加入班级',editable:true,placeholderText:'请输入班级邀请码',success:r=>{if(r.confirm)wx.showToast({title:'已提交加入申请',icon:'success'});}});},
setRole(e){const role=e.currentTarget.dataset.role;getApp().globalData.user={name:role,role,school:'向阳实验小学'};this.setData({sheet:''});wx.showToast({title:'已选择'+role,icon:'success'});},
});
