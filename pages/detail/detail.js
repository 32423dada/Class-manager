const {tasks}=require('../../utils/data');
Page({data:{task:tasks[0],answer:''},onLoad(o){const task=tasks.find(x=>x.id==Number(o.id))||tasks[0];this.setData({task})},inputAnswer(e){this.setData({answer:e.detail.value})},upload(){wx.showToast({title:'文件选择功能待接入',icon:'none'})},submit(){wx.showModal({title:'提交成功',content:'已模拟提交作业，当前数据不会上传服务器。',showCancel:false})}});
