const {tasks}=require('../../utils/data');
Page({data:{tasks,shown:tasks,filter:'all'},change(e){const f=e.currentTarget.dataset.filter;this.setData({filter:f,shown:f==='all'?tasks:f==='todo'?tasks.filter(x=>x.status!=='已完成'):tasks.filter(x=>x.status==='已完成')})},open(e){wx.navigateTo({url:'/pages/detail/detail?id='+e.currentTarget.dataset.id})}});
