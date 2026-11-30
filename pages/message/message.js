const all=[
{id:1,type:'task',kind:'task',icon:'📝',title:'数学练习册第 32 页',desc:'请在今天 20:00 前提交作业，完成后拍照上传。',from:'三年级（2）班 · 林老师',time:'14:20',unread:true},
{id:2,type:'notice',kind:'notice',icon:'📢',title:'关于周五班会的通知',desc:'本周五下午召开主题班会，请同学们准时参加。',from:'三年级（2）班 · 林老师',time:'10:05',unread:true},
{id:3,type:'task',kind:'task',icon:'🎧',title:'英语 Unit 4 单词跟读',desc:'完成单词跟读并提交录音。',from:'三年级（2）班 · 林老师',time:'昨天',unread:false},
{id:4,type:'system',kind:'system',icon:'🔔',title:'欢迎使用班级小管家',desc:'这里将集中展示作业、通知和班级动态。',from:'系统消息',time:'周一',unread:false}
];
Page({data:{tab:'all',all,shown:all},switchTab(e){const tab=e.currentTarget.dataset.tab;this.setData({tab,shown:tab==='all'?all:all.filter(x=>x.type===tab)})},openMsg(e){wx.showToast({title:'消息详情待完善',icon:'none'})}});
