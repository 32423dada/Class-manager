Page({data:{profileVisible:true,phoneVisible:true,taskVisible:true,canCorrect:false},
 onLoad(){const v=wx.getStorageSync('visibilitySettings');if(v)this.setData(v);},
 toggle(e){const k=e.currentTarget.dataset.key;const obj={};obj[k]=e.detail.value;this.setData(obj);wx.setStorageSync('visibilitySettings',{profileVisible:this.data.profileVisible,phoneVisible:this.data.phoneVisible,taskVisible:this.data.taskVisible,canCorrect:this.data.canCorrect});}
});
