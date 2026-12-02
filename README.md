# 班级小管家 · 微信小程序前端原型

> 当前版本：V0.7.0（多分支整合完成）
> 本项目是基于公开功能介绍、以及用户提供的截图与录屏制作的**独立前端演示原型**，不是班级小管家的官方产品，不包含其私有源码、接口或资源。视觉与交互为独立原创实现。

## 一、技术栈与运行环境

- Windows 10/11 + 微信开发者工具
- 微信小程序原生语法（WXML / WXSS / JavaScript），无第三方框架
- 基础库 3.6.5（`project.config.json` 中 `libVersion`）
- 不依赖 Node.js、Java、MySQL

**网络依赖说明**：绝大多数功能为纯本地演示，离线可跑。但「拍照识字」「拍照翻译」调用了百度 OCR 在线接口，**需要联网**；断网时这两项会提示识别失败，其余功能不受影响。

## 二、快速开始

1. 微信开发者工具选择「导入项目」，目录指向本文件夹。
2. AppID 可用测试号或自己的小程序 AppID。
3. 「清缓存」→「全部清除」，再点「编译」。
4. 首次启动进入「创建身份」，选择老师 / 家长·学生 / 班委·家委后进入首页。

### OCR 功能的两项配置

拍照识字与拍照翻译走 `aip.baidubce.com`，需满足其一：

- **本地调试**：开发者工具「详情 → 本地设置」勾选「不校验合法域名、web-view、TLS 版本以及 HTTPS 证书」（本项目 `project.private.config.json` 已置 `urlCheck: false`）。
- **真机 / 上线**：小程序后台 → 开发管理 → 开发设置 → 服务器域名 → request 合法域名添加 `https://aip.baidubce.com`（每月仅可修改 5 次）。

密钥在 `utils/config/ocr-config.js`，已内置可直接使用，详见第七节。

## 三、目录结构

```
班级小管家/
├─ app.js                  全局实例：冷启动恢复身份、applyIdentity 统一回写
├─ app.json                页面注册表（68 个）+ 四栏 tabBar
├─ app.wxss                全局变量与通用样式
├─ assets/                 17 个 png + 8 个 jpg（tabBar 图标、身份插画、云打印、OCR 头图）
├─ data/                   静态文案（app-guide.js、filing.js）
├─ pages/                  74 个页面目录，每页统一 js / json / wxml / wxss
└─ utils/
   ├─ data.js              首页功能分类、演示任务
   ├─ nav.js               顶部安全区与胶囊尺寸（唯一系统信息入口）
   ├─ format.js            时间 / 数字格式化
   ├─ identity-label.js    身份显示名称映射
   ├─ photo-hero.wxss      识字 / 翻译页共用样式
   ├─ photo-result.wxss    识别结果卡共用样式
   ├─ config/
   │  └─ ocr-config.js     百度 OCR 密钥配置
   └─ services/            27 个业务模块，页面不直接读写缓存
      ├─ storage.js        本地缓存统一出口（前缀 xgj_）
      ├─ user.js           身份档案：getIdentity / saveIdentity / clearIdentity
      ├─ identity-book.js  本地身份簿：多身份登记与去重
      ├─ auth.js           登录态（当前为本地模拟 uid）
      ├─ class.js          班级：搜索、加入、退出、创建、我的班级
      ├─ teaching.js       任教范围
      ├─ student.js        学生档案与家长绑定
      ├─ task.js           任务数据
      ├─ message.js        消息中心数据
      ├─ print-cart.js     打印下单流程的上下文传递
      ├─ print-price.js    打印计价规则（尺寸 / 色彩 / 纸张 / 装订）
      ├─ calc-check.js     算式解析与判错引擎（纯本地，无网络）
      ├─ mental-math.js    速算检查（本地模拟识别 + 错题记录）
      ├─ photo-text.js     拍照识字 / 翻译（本地模拟，供家长端页面使用）
      ├─ ocr.js            OCR 门面：百度 → 微信服务市场 → 降级
      ├─ ocr-baidu.js      百度通用文字识别封装
      ├─ translate.js      百度图片翻译封装（中英互译）
      ├─ math-study.js     数学自主学：出题、判题、错题集
      ├─ exam-erase.js     试卷擦除记录
      ├─ essay-review.js   作文批改（本地模拟，接口已封装）
      ├─ coupon.js         0 元优惠券
      ├─ leave.js          请假管理
      ├─ growth.js         成长记录
      ├─ timetable.js      班级课程表
      ├─ duty.js           值日表
      ├─ drive.js          班级相册
      └─ finance.js        记账本
```

## 四、页面地图

`app.json` 注册 68 个页面；`pages/` 下有 74 个目录，差额 6 个为尚未注册的页面（见第八节）。

| 模块 | 页面 |
| --- | --- |
| 身份与登录 | identity、identity-switch、wechat-auth、account-management、privacy（未注册） |
| 主框架 | home（首页）、class（班级）、discover（发现）、mine（我的）、message（消息）、message-detail（未注册） |
| 班级管理 | create-class、create-class-form、join-class、join-role、join-info、pick-school、teach-range、class-manage（未注册）、family（未注册）、student-profile（未注册）、grade（未注册） |
| 教学任务 | task、publish、feature、detail、recycle |
| 工具箱（通用） | tool、mental-check、mental-check-result、mental-check-wrong、mental-check-guide |
| 工具箱（家长·学生） | math-study、math-practice、math-result、math-study-wrong、exam-erase、exam-erase-result、essay-review、essay-review-result、coupon、photo-ocr、photo-ocr-result、photo-translate、photo-translate-result |
| 班级工具 | leave（请假管理）、growth（成长记录）、timetable（课程表）、ledger（记账本）、duty（值日表）、drive（班级相册） |
| 云打印 | cloud-print、print-orders、print-list、upload-local、upload-image、upload-netdisk、preview、print-settings、batch-settings、pay、address、order-detail、refund |
| 个人中心 | personal、profile-detail、settings、reminder-settings、visibility-settings、help、service、feedback、filing、app-guide |

## 五、功能全景与实现状态

官方宣传口径为「16+ 模块、60+ 功能」。本节按模块归纳功能边界，并标注本原型当前的落地程度。**功能名称仅作业务对照，页面文案、图标与视觉均为本项目独立实现，不照搬官方素材。**

状态图例：

- `已实现`：有独立页面，且本地数据闭环（增删改查可用）
- `占位`：有页面或入口，交互为本地模拟、静态数据或仅有 UI
- `未开始`：无对应页面或服务，仅在规划中

### 2.1 账号与身份

对应页面/服务：`identity`、`identity-switch`、`account-management`、`privacy`、`services/user.js`、`services/identity-book.js`、`services/auth.js`、`services/student.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 微信一键登录（code2session，无注册） | P0 | 未开始（`auth.js` 为本地生成 uid 的模拟登录） |
| 身份选择：老师 / 家长·学生 / 班委·家委 | P0 | 已实现（`identity` 页三张身份卡） |
| 身份选择：学校管理员 | P0 | 未开始 |
| 一人多身份（可切换） | P0 | 已实现（`identity-switch` 列出本地身份簿，点击即切换并回写全局） |
| 一人多班级（当前班级切换） | P0 | 未开始（`class.js` 仅支持单个已加入班级） |
| 一个孩子多个家长绑定 | P0 | 占位（`family` 页 + `bindings` 数据，未按用户隔离） |
| 一个家长多个孩子 | P0 | 占位（`student-profile` 支持多孩子切换） |
| 学生档案（姓名、学号、头像、座位号） | P0 | 占位（字段齐全，存本地缓存） |
| 注销账号、隐私保护指引 | P0 | 占位（`account-management` 仅展示提示，`privacy` 页只有一条 toast） |
| 手机号绑定 / 换绑 | P1 | 未开始 |

### 2.2 班级管理

对应页面/服务：`class`、`create-class`、`create-class-form`、`pick-school`、`join-class`、`join-role`、`join-info`、`class-manage`（未注册）、`services/class.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 创建班级（名称、学校、年级、学科） | P0 | 占位（表单完整，写入本地缓存） |
| 邀请码 / 二维码 / 分享加入 + 老师审核 | P0 | 占位（加入流程有页面，无二维码与审核） |
| 成员列表（按角色、学号排序，显示家长绑定） | P0 | 占位（演示数据） |
| 家委会 / 班长 / 课代表设置 | P1 | 未开始 |
| 管理员转让、解散班级 | P1 | 未开始 |
| 学生名单 Excel 导入 / 批量添加 | P1 | 未开始 |
| 班级通讯录 | P1 | 未开始 |
| 家长签（手写签名 + 导出） | P1 | 未开始 |
| 签到 / 快速登记 / 填表统计 | P1 | 未开始 |
| 小组分组、按组统计 | P2 | 未开始 |
| 请假管理 | P2 | 已实现（`leave` 页，本地提交与列表） |

### 2.3 任务通用能力

对应页面/服务：`publish`、`task`、`detail`、`feature`、`recycle`、`home`、`utils/data.js`、`services/task.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 统一发布入口，先选类型再出表单 | P0 | 已实现（`publish` 支持作业/通知/打卡/问卷四类表单） |
| 发布对象：全班 / 部分学生 / 多班级 / 全校 | P0 | 占位（仅支持全班） |
| 内容类型：富文本、图片、视频、语音、文件、链接 | P0 | 占位（文字 + 图片入口） |
| 一键分享到微信群 | P0 | 占位（全项目仅 1 处 `onShareAppMessage`） |
| 发布后订阅消息推送 | P0 | 未开始 |
| 统计下钻：完成率 → 名单 → 单个学生 | P0 | 占位（`detail` 只展示完成进度条） |
| 截止时间、定时发布、草稿箱 | P1 | 占位（仅有截止时间字段） |
| 是否需提交、是否允许补交/修改 | P1 | 占位（表单开关） |
| 参考答案 | P1 | 未开始 |
| 模板库（阅读打卡、背诵、听写、通知模板） | P1 | 占位（首页热门模板为静态数据） |
| 首页「学科常用 / 班级常用 / 热门模板 / 热门功能」 | P1 | 已实现（`home` 四区） |
| 一键提醒未完成家长 | P1 | 未开始 |
| 导出 Excel / 导出签名文件 | P1 | 未开始 |
| 置顶、编辑、撤回、删除 | P1 | 未开始 |
| 作业周报 | P2 | 未开始 |
| 回收站（按类型筛选、恢复） | P2 | 占位（`recycle` 分类筛选 + 展开更多，无真实恢复） |

### 2.4 作业

对应页面：`publish`（发布）、`task`（列表）、`detail`（详情与提交）

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 发布作业（学科、标题、要求、附件） | P0 | 占位 |
| 提交形式：文字、图片、拍照、录音、视频、文件、签名 | P0 | 占位（详情页为模拟提交） |
| 状态流转：未交 / 待批 / 已批 / 已订正 | P0 | 占位（列表状态标签） |
| 涂鸦圈画批改 | P1 | 未开始（`grade` 页已建未注册） |
| 语音点评 / 文字点评 | P1 | 未开始 |
| 多维度打分 | P1 | 未开始 |
| 优秀作业展示、公开表扬 | P1 | 未开始 |
| 打回重做、重新提交 | P1 | 未开始 |
| 完成明细导出 | P1 | 未开始 |
| 情景化作业 | P2 | 未开始 |

### 2.5 通知

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 发布通知（模板 + 富文本） | P0 | 占位 |
| 已读 / 未读名单 | P0 | 未开始 |
| 家长确认回执 + 家长签 | P1 | 未开始 |
| 一键提醒未读 | P1 | 未开始 |
| 评论、点赞 | P2 | 未开始 |

### 2.6 打卡

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 每日打卡 / 固定周期交作业 | P0 | 占位（`publish` 有打卡表单） |
| 打卡模式：每天 / 每周 / 指定日期 | P0 | 未开始 |
| 提交：图片、文字、语音、视频 | P0 | 未开始 |
| 打卡主题、打卡小任务 | P1 | 未开始 |
| 日历视图、连续天数、补卡 | P1 | 未开始 |
| 打卡统计、导出 Excel | P1 | 未开始 |
| 填表式打卡 | P1 | 未开始 |

### 2.7 接龙 / 问卷 / 填表 / 投票

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 接龙（报名接龙、信息接龙） | P1 | 未开始 |
| 问卷（单选、多选、填空、评分、传图） | P1 | 占位（`publish` 有问卷类型入口，无题目编辑器） |
| 投票 | P1 | 未开始 |
| 活动报名（名额限制、自动查重） | P1 | 未开始 |
| 填表收集（表单项可命名、可排序） | P1 | 未开始 |
| 结果汇总、导出 Excel | P1 | 未开始 |
| 信息核查（Excel 导入 → 家长确认 → 汇总） | P2 | 未开始 |

### 2.8 在线测验 / 答题卡

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 答题卡（选择题自动判分） | P2 | 未开始 |
| 在线测验（限时、答案解析） | P2 | 未开始 |
| 共享题库、组卷 | P2 | 未开始 |
| 测验记录与统计 | P2 | 未开始 |
| 主观题人工批改 | P2 | 未开始 |

### 2.9 成绩

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 私密发布（家长只能看自己孩子） | P0 | 未开始 |
| 成绩录入：手动 / Excel 导入 | P1 | 未开始 |
| 成绩单（各科、总分、排名） | P1 | 未开始 |
| 成绩分析（平均分、优良率、趋势） | P1 | 未开始 |
| 教师评语 | P1 | 未开始 |
| 成绩导出、多次考试对比 | P1 | 未开始 |

### 2.10 跟读 / 听写

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 跟读（文字或拍照生成内容） | P2 | 未开始 |
| 听写（智能生成、自定义词表） | P2 | 未开始 |
| 录音提交、逐句对比 | P2 | 未开始 |
| 课前听、听口练习、单元卷 | P2 | 未开始 |

### 2.11 网盘 / 相册 / 资源

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 班级网盘（文件夹、上传、下载、分享） | P1 | 未开始（网盘仅作为打印上传入口出现） |
| 班级相册 | P1 | 已实现（`drive` 页，本地图片列表） |
| 群资源共享、附件上传下载 | P1 | 未开始 |
| 音乐相册 | P2 | 未开始 |
| 学习资料 1v1 分发 | P2 | 未开始 |

### 2.12 红花 / 积分 / 成长记录

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 红花奖励（选学生、写理由、发数量） | P1 | 未开始 |
| 排行榜（个人榜 / 小组榜） | P1 | 未开始 |
| 红花统计 | P1 | 未开始 |
| 电子奖状（模板、批量生成、下载） | P1 | 未开始 |
| 课堂表现点评 | P1 | 未开始 |
| 成长记录时间轴 | P2 | 已实现（`growth` 页，本地记录） |
| 成长宠物 | P2 | 未开始 |

> 注：家长·学生身份的「我的」页已按要求移除「我的积分」入口。

### 2.13 课程表 / 班级工具

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 课程表（周课表、单双周） | P1 | 已实现（`timetable` 页，本地课表） |
| 课程日历、上课提醒 | P2 | 未开始 |
| 班级倒计时 | P2 | 未开始 |
| 值日表 | P2 | 已实现（`duty` 页） |
| 食谱发布、绘本发布 | P2 | 未开始 |

### 2.14 缴费 / 收款

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 收班费（费用项目、金额、截止） | P2 | 未开始 |
| 收款登记 | P2 | 占位（`ledger` 记账本，本地流水） |
| 退款、活动报名费、对账导出 | P2 | 未开始 |

依赖微信支付商户号（个人主体无法开通）。项目中的 `pay`、`refund`、`order-detail` 属于云打印订单流程，不是班费收款。

### 2.15 工具箱（发现页）

对应页面/服务：`discover`、`tool`、`mental-check`（含 result / wrong / guide）、`photo-ocr`（含 result）、`photo-translate`（含 result）、`math-study`（含 practice / result / wrong）、`exam-erase`（含 result）、`essay-review`（含 result）、`coupon`、`services/calc-check.js`、`services/ocr.js`、`services/ocr-baidu.js`、`services/translate.js`、`services/photo-text.js`、`services/mental-math.js`

> **发现页按身份分流**：老师 / 班委 / 管理员看到三项入口（`tool` 页，接真实 OCR）；家长·学生看到完整工具箱（`mental-check`、`photo-ocr`、`photo-translate` 等页，识别为本地模拟）。两套界面并存，详见第八节。

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 口算检查助手（拍照识别 + 自动判错） | P2 | **已实现**（`tool?type=calc`：百度 OCR 取算式 → 本地解析判错 → 给出正确答案；另支持粘贴解析与手动输入） |
| 口算检查助手（家长端） | P2 | 占位（`mental-check` 系列，识别为本地模拟） |
| 拍照识字 | P2 | **已实现**（`tool?type=ocr`：百度通用文字识别，结果可复制；家长端 `photo-ocr` 为模拟） |
| 拍照翻译（中英互译） | P2 | **已实现**（`tool?type=trans`：百度图片翻译，双向互译；家长端 `photo-translate` 为模拟） |
| 数学自主学 | P2 | 已实现完整流程（本地出题、判题、记录与错题集） |
| 0元优惠券 | P2 | 已实现完整流程（本地模拟领券，每日重置） |
| 试卷擦除 | P2 | 已实现完整流程（Canvas 手动擦除 + 本地记录） |
| 作文批改 | P2 | 已实现完整流程（本地模拟批改，接口已封装在 `essay-review.js`） |
| 点兵点将（随机点名） | P1 | 未开始 |
| 免费课件教案 | P2 | 未开始 |
| 云打印 | P2 | 占位（13 个页面覆盖上传 → 预览 → 设置 → 下单 → 支付 → 退款全流程 UI，计价规则在 `print-price.js`，无真实供应链） |

**口算检查的三种输入方式**（`tool?type=calc`）：

1. 拍照：百度 OCR 识别后自动填入算式；
2. 粘贴：从剪贴板提取算式，自动清理序号（`1.`、`（1）`、`第1题`）、全角符号、`√ ×` 批改标记、断行；
3. 手写：每行一条直接输入。

判题支持四则运算、括号、小数，有等号的判对错并给出正确答案，无等号的直接算出答案。

### 2.16 消息与设置

对应页面：`message`、`message-detail`（未注册）、`personal`、`profile-detail`、`settings`、`wechat-auth`、`reminder-settings`、`visibility-settings`、`recycle`、`help`、`service`、`feedback`、`filing`、`app-guide`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 订阅消息推送 | P0 | 未开始 |
| 消息中心（作业 / 通知 / 系统 + 未读角标） | P0 | 占位（分类筛选可用，数据为演示数据） |
| 一键提醒 | P1 | 未开始 |
| 个人信息、微信授权、消息提醒、可见性及可批改设置 | P1 | 已实现（个人信息页按参考图改为表单：姓名 / 手机号 / 所在学校 / 手机号对家长可见） |
| 缓存清理、回收站、帮助中心、客服、反馈 | P1 | 占位（页面齐全，操作为本地模拟） |
| 打印订单、添加到我的小程序、推荐给老师、备案公示 | P2 | 占位（`print-orders`、`app-guide`、`filing`） |
| 桌面小组件 | P2 | 未开始 |

### 2.17 学校版（独立产品线）

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 校级管理员角色 | P2 | 未开始 |
| 全校一键发布 | P2 | 未开始 |
| 全校数据汇总导出 | P2 | 未开始 |
| 授权已有班级 / 新建班级 | P2 | 未开始 |
| 教职工请假与考勤 | P2 | 未开始 |

班级页现有「学校版」入口为交互占位；`pick-school`、`teach-range` 属于创建班级的选校与任教范围流程，与学校版管理端无关。

### 2.18 多端

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 微信小程序（主入口） | P0 | 已实现（本项目） |
| 电脑网页版 | P1 | 未开始 |
| 手机 / 平板 / 电脑自适应 | P1 | 未开始（当前以手机竖屏为基准） |
| iOS / Android App | P2 | 未开始 |

## 六、数据与服务层

所有业务数据先落在本地缓存，接入后端时只需替换 `utils/services/*` 一层，页面代码不动。缓存 key 实际带 `xgj_` 前缀。

| 缓存 key | 用途 | 定义位置 |
| --- | --- | --- |
| `identity` | 当前身份档案 | `services/user.js` |
| `identityList` | 本地身份簿：多个身份的去重列表 | `services/identity-book.js` |
| `myClasses` | 已加入的班级 | `services/class.js` |
| `teachRange` | 任教范围 | `services/teaching.js` |
| `uid`、`token` | 登录态，当前为本地生成 | `services/auth.js` |
| `students`、`bindings`、`currentStudent` | 学生档案、家长绑定、当前查看的孩子 | `services/student.js` |
| `messages` | 消息中心 | `services/message.js` |
| `timetable` / `dutyRoster` / `driveFiles` | 课程表 / 值日表 / 班级相册 | 对应 service |
| `leaveRequests` / `growthRecords` / `financeLedger` | 请假 / 成长记录 / 记账本 | 对应 service |
| `math_study_*` / `mental_math_*` / `exam_erase_*` / `essay_review_*` / `photo_text_*` / `coupon_claim_v1` | 各工具的本地记录 | 对应 service |
| `printOrders` | 云打印订单（含状态、地址、退款信息） | `pages/pay`、`pages/print-orders`、`pages/order-detail`、`pages/refund` |
| `printAddress` | 收货地址 | `pages/address`、`pages/pay` |
| `profilePhone` / `phoneVisible` | 个人信息页的手机号与可见性开关 | `pages/personal` |
| `feedbackList` | 反馈记录 | `pages/feedback` |
| `homeTipShown` | 首页提示只显示一次 | `pages/home` |

## 七、开发约定

- **图标**：功能图标一律使用 `assets/` 位图或 WXSS 线框绘制，禁止用字符箭头、emoji 充当导航图标（`utils/data.js` 中功能分类色块使用的 emoji 属既有的分类视觉，不在改造范围内）。
- **系统信息**：不直接调用 `wx.getSystemInfoSync`，统一使用 `utils/nav.js`。
- **身份回写**：保存身份后调用 `getApp().applyIdentity(identity)`，页面不直接修改 `globalData.user`。
- **本地缓存**：统一走 `services/storage.js` 的 `read / write / remove`，页面不直接调用 `wx.setStorageSync`。
- **跳转**：tabBar 页面用 `wx.switchTab`，其余用 `wx.navigateTo`；`navigateTo` 必须在 `app.json` 中已注册，否则静默失败。
- **OCR 接入**：页面只调用 `services/ocr.js` 的 `recognize()` 与 `services/translate.js` 的 `translateImage()`，不直接请求百度接口；密钥集中在 `utils/config/ocr-config.js`，替换服务商时只改这两个 service。
- **密钥管理**：当前为便于他人直接运行，`ocr-config.js` 中的百度 Key 随代码提交。**这是演示项目的取舍**——正式上线必须改为后端代理（前端只传图片，密钥留在服务端），并重置现有 Key。

## 八、当前开发状态（V0.7.0）

### 已完成

- 云打印全流程 13 个页面（上传 → 预览 → 设置 → 批量设置 → 结算 → 支付 → 订单 → 详情 → 退款），计价抽到 `print-price.js` 单点维护。
- 发现页「口算检查助手 / 拍照识字 / 拍照翻译」三项接入百度 OCR 与图片翻译，真实可用。
- 个人信息页改为表单（姓名 / 手机号 / 所在学校 / 手机号对家长可见），切换身份页接入本地身份簿。
- 家长·学生「我的」页移除「我的积分」入口；「创建身份」页「了解更多」跳转帮助与客服。

### 待处理

1. **两套工具页并存**：老师端走 `tool`（真实 OCR），家长·学生端走 `mental-check` / `photo-ocr` / `photo-translate`（本地模拟）。建议统一为 `tool` 一套，删掉重复页面。
2. **6 个页面未注册**：`class-manage`、`family`、`grade`、`message-detail`、`privacy`、`student-profile`。其中 `family.js` 跳转 `student-profile` 会静默失败。
3. **`services/user.js` 仍是单身份接口**：多身份由 `identity-book.js` 旁挂实现，两处数据未合并。
4. **`services/auth.js` 的 `ensureLogin()` 没有调用点**，`getUid()` 恒返回空串，家长绑定的 `userId` 为空，家庭页会把所有家长判定为「自己」。
5. **`services/student.js` 家长绑定只按 `studentId` 匹配**，未区分 `userId`，多位家长绑定同一孩子时会互相覆盖 `relation`。
6. **`privacy` 页只有一条 toast**，无协议正文；建议接入 `wx.openPrivacyContract`。
7. **分享能力仅覆盖 1 处**，班级邀请、学生档案等页面尚未接入 `onShareAppMessage`。
8. **密钥明文随仓库公开**：任何拿到仓库的人都能消耗该应用的 OCR 额度；额度用尽后所有人都会识别失败。

## 九、版本记录

### V0.7.0：多分支整合
- 合并 `feature/19616-tgq`（云打印、工具页、个人信息、身份切换）、`feature/finding`、`feature/class-page-enhancements`、`feature/task-and-submission-enhance`。
- 页面数从 43 增至 68，新增速算检查、拍照识字、拍照翻译、试卷擦除、作文批改、数学自主学、优惠券、请假、成长记录、课程表、记账本、值日表、班级相册等模块。
- 发现页按身份分流：老师端三项工具入口，家长·学生端完整工具箱。
- 新增 `utils/config/ocr-config.js`，内置百度 OCR 密钥，拉取代码后即可直接使用拍照识字与拍照翻译。
- 新增 `services/calc-check.js` 算式解析引擎（四则运算、括号、小数、全角符号、粘贴提取）。
- 新增 `services/translate.js` 图片翻译封装，与 OCR 共用 token 缓存。

### V0.6.0：个人信息与身份切换
- 个人信息页改为表单，支持修改姓名、手机号、学校及手机号可见性。
- 新增切换（添加）身份页，本地身份簿记录多个身份并去重。

### V0.5.1：创建身份页面图标精修
- 补齐三个身份卡片的原创透明底人物插画资源，避免缺少图片资源导致头像空白。
- 顶部首页按钮改为独立绘制的线框房屋图标。
- 三个身份入口的右侧箭头改为线框箭头，去除文本字符箭头的字体差异。
- 「介绍视频」改为摄像机线框图标；「了解更多」改为四宫格线框图标。

### V0.5.0：按老师演示视频完善个人信息与设置
- 个人信息页按原界面布局实现：个人信息、账户管理、微信授权设置、消息提醒设置、他人可见性及可批改设置。
- 增加「切换(添加)身份」「退出小程序」「切换播放器」三个按钮。
- 个人资料页支持本地修改姓名、手机号、学校，及手机号对家长可见开关。
- 账户管理页展示注销账号及不可恢复提示；仅本地演示，不执行真实注销。

说明：视频清晰展示了个人信息入口列表与账户注销页面；各设置子项的详细选项未在录屏中完整展示，因此子项内容采用可操作的本地模拟，不宣称与正版内部逻辑完全一致。

### V0.4.0：按老师角色演示视频补充交互
- 教师首页学科常用、班级常用、热门模板、热门功能区；可切换到全部/我发布的任务空状态。
- 班级页创建/加入班级操作面板、创建/加入流程入口、学校版身份选择入口。
- 发现页保留口算检查助手、拍照识字、拍照翻译入口。
- 个人中心增加个人信息入口、回收站、帮助中心导航。

### V0.3.0：根据正版截图更新教师端主界面
- 首页改为「全部 / 我发布的」任务列表空状态，增加筛选、消息、底部发布按钮。
- 底部导航改为「首页 / 班级 / 发现 / 我的」。
- 班级页增加「创建班级 / 加入班级」和「学校版」入口及空班级状态。
- 我的页面按截图增加 APP 版、打印订单、帮助客服、推荐、添加小程序、回收站、清除缓存、作业反馈提醒、备案公示、设置等入口。

### V0.2.0：新增创建身份页面
- 新增启动后的「创建身份」页面，提供老师、家长/学生、班委/家委三个身份入口。
- 选择身份后进入首页，身份名称显示在首页问候语中。

### V0.1.0：初始原型
- 首页、班级、消息、我的四个主页面，作业列表、发布表单、功能入口页、作业详情与模拟提交。

## 十、后续计划

1. 统一工具页：保留接入真实 OCR 的 `tool`，下线家长端的模拟版本，消除重复实现。
2. 注册剩余 6 个页面，修复 `family → student-profile` 的静默失败。
3. 合并 `user.js` 与 `identity-book.js` 的身份数据，补 `listIdentities / getActive / setActive`。
4. 启动时调用 `ensureLogin()` 初始化登录态，家长绑定按 `userId` 隔离。
5. 隐私协议接入 `wx.openPrivacyContract`，替换占位 toast。
6. 把 OCR 密钥迁到后端代理，仓库只保留配置模板。
7. 以真实截图逐页校正视觉细节，再逐步替换本地数据为后端接口。
