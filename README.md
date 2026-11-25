# 班级小管家（本地存储测试版）

微信原生小程序，纯本地数据（`wx.setStorageSync`），**不需要 AppID、不需要云开发、不需要服务器**，
导入开发者工具选测试号即可编译运行。

## 目录

```
banji-guanjia/
├─ app.js / app.json / app.wxss        入口、路由、全局样式
├─ project.config.json / sitemap.json
├─ utils/
│  ├─ config.js    模拟登录身份（换 openid 即切换老师/家长）
│  ├─ localdb.js   本地"数据库"：增删改查 + cmd().inc()/in() + 三个本地函数
│  ├─ db.js        统一数据入口，页面只依赖它
│  ├─ seed.js      首次启动灌入示例班级与任务
│  ├─ upload.js    图片拷贝到小程序沙箱目录
│  └─ format.js    日期、姓名脱敏、口令生成等
├─ pages/
│  ├─ index         班级 + 任务列表
│  ├─ class-create  创建班级（生成 6 位口令）
│  ├─ class-join    输口令加入
│  ├─ class-detail  成员列表、邀请、移除
│  ├─ task-publish  发通知 / 作业 / 打卡
│  ├─ task-detail   提交列表、未交名单、批改打分
│  ├─ task-submit   家长提交（图片可增删）
│  ├─ stats         提交率、均分、导出到剪贴板
│  └─ mine          资料、我的班级、重置本地数据
└─ tools/
   └─ test-local.js  Node 跑的数据层测试（22 项断言）
```

## 数据模型（全部存在本地 Storage）

| 集合 | 关键字段 |
| --- | --- |
| classes | `name/school/grade/code/ownerId/ownerName/memberCount` |
| members | `classId/openid/role(teacher,parent,student)/name/studentName/studentNo` |
| tasks | `classId/type(notice,homework,checkin)/title/content/images/deadline` |
| submissions | `taskId/classId/openid/content/images/status/score/comment/submitTime` |
| users | `openid/name/phone` |

Storage key 前缀 `bjgj:`，每集合一个 key，内容为 JSON 数组。

## 跑起来

1. 开发者工具 → 导入项目 → 选 `banji-guanjia` 目录，AppID 用「测试号」，无需勾云开发；
2. 编译后首页即出现示例班级「三年二班」，口令 **888888**，含 3 个任务、1 份提交；
3. 想看家长视角：把 `utils/config.js` 的 `localUser.openid` 改成 `local-parent-1` / `-2` / `-3` 重新编译；
4. 数据乱了：我的 → 重置本地测试数据。

## 测试

```
node tools/test-local.js
```

覆盖种子数据、排序、`in` 查询、口令加入（错误/成功/重复）、`inc` 自增减、提交统计、批改均分、删除、重置。

## 已知限制

- 单向本地存储：换手机、换微信账号数据不互通；清除小程序缓存即清空；
- Storage 单 key 上限约 1MB、整体 10MB，只适合小班测试，量大需换后端；
- 图片存在 `USER_DATA_PATH`，卸载或清缓存会丢；
- 没有订阅消息，老师发任务不会推送，需要真正推送时得接微信订阅消息。
