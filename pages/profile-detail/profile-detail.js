Page({data:{name:'林老师',phone:'未绑定',school:'未填写',phoneVisible:true},
 onLoad(){const u=getApp().globalData.user||{};this.setData({name:u.name||'林老师',school:u.school||'未填写'});},
 edit(e){const key=e.currentTarget.dataset.key;wx.showModal({title:'修改'+key,editable:true,placeholderText:'请输入'+key,success:r=>{if(!r.confirm)return;const v=(r.content||'').trim();if(!v)return;const obj={};obj[key==='姓名'?'name':key==='手机号'?'phone':'school']=v;this.setData(obj);if(key==='姓名'||key==='所在学校'){const u=getApp().globalData.user||{};u[key==='姓名'?'name':'school']=v;getApp().globalData.user=u;}wx.showToast({title:'已保存到本地',icon:'success'});}});},
 togglePhone(e){this.setData({phoneVisible:e.detail.value});wx.setStorageSync('phoneVisible',e.detail.value);}
});
