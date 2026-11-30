Page({data:{homework:true,notice:true,checkin:true,system:true},
 onLoad(){const v=wx.getStorageSync('reminderSettings');if(v)this.setData(v);},
 toggle(e){const k=e.currentTarget.dataset.key;const obj={};obj[k]=e.detail.value;this.setData(obj);wx.setStorageSync('reminderSettings',{homework:this.data.homework,notice:this.data.notice,checkin:this.data.checkin,system:this.data.system});}
});
