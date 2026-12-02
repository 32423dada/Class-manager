# 班级小管家 · 微信小程序前端原型

> 当前版本：V0.7.6（完成接龙、问卷、投票、报名与填表收集模块）
> 本项目是基于公开功能介绍、以及用户提供的截图与录屏制作的**独立前端演示原型**，不是班级小管家的官方产品，不包含其私有源码、接口或资源。视觉与交互为独立原创实现。

## 一、技术栈与运行环境

- Windows 10/11 + 微信开发者工具
- 微信小程序原生语法（WXML / WXSS / JavaScript），无第三方框架
- 基础库 3.6.5（`project.config.json` 中 `libVersion`）
- 不依赖 Node.js、Java、MySQL，也不需要网络环境

## 二、快速开始

1. 打开微信开发者工具，选择「导入项目」。
2. 项目目录选择本文件夹。
3. 可直接使用 `project.config.json` 中的 AppID，或选择测试号 / 游客模式。
4. 点击「编译」运行。

首次运行建议先做一次性清理，避免旧编译产物干扰：

- 工具栏「清缓存」→「全部清除」，再点「编译」。
- 若出现整页点击无响应，先确认没有开启「真机调试」（开启时模拟器画面只做展示，不接收点击）。
- 通用工具页的拍照识字 / 翻译需要 OCR 能力；未配置密钥时会提示粘贴或开通服务，配置方式见 `utils/config/ocr-config.js`（**不要提交真实密钥**）。

## 三、目录结构

```
班级小管家_V0.5.1/
├─ app.js               全局实例：冷启动恢复身份、applyIdentity 统一回写
├─ app.json             页面注册表 + 四栏 tabBar
├─ app.wxss             全局变量与通用样式
├─ assets/              tabBar 图标、身份页插画、OCR 示例图（17 个 png + 8 个 jpg）
├─ data/                静态文案数据（app-guide.js、filing.js）
├─ pages/               页面，每页统一 js / json / wxml / wxss 四件套（共 74 个目录）
│  ├─ discover/         发现页：按身份展示「简洁列表」或「服务 + 工具箱」
│  ├─ identity-switch/  一人多身份切换 / 添加身份
│  ├─ tool/             通用工具页：口算检查助手、拍照识字、拍照翻译
│  ├─ leave/ growth/ timetable/ ledger/ duty/ drive/  班级工具六页（请假、成长记录、课表、记账、值日、相册）
│  └─ ...
└─ utils/
   ├─ data.js           首页功能分类、演示任务
   ├─ nav.js            顶部安全区与胶囊尺寸计算（唯一系统信息入口）
   ├─ identity-label.js 身份显示名称映射
   ├─ config/
   │  └─ ocr-config.js  百度 OCR 密钥模板（真实密钥仅本地生效，勿提交）
   └─ services/         业务数据层，页面不直接读写缓存（33 个服务）
      ├─ storage.js     本地缓存统一出口（前缀 xgj_）
      ├─ user.js        当前身份档案：getIdentity / saveIdentity / clearIdentity
      ├─ identity-book.js 身份簿：一人多身份列表（V0.6 新增）
      ├─ class.js       班级：搜索、加入、入班申请审核、创建、我的班级（多班级切换）
      ├─ task.js        任务：发布、列表、提交、批改、统计
     ├─ exam.js        在线测验：题库、组卷、答题、判分、统计
     ├─ score.js       成绩：录入、私密读取、成绩单、分析、导出
     ├─ reading.js     跟读听写：单元词表、听写生成、练习记录
      ├─ leave.js / growth.js / timetable.js / finance.js / duty.js / drive.js  班级工具数据（请假、成长、课表、记账、值日、相册）
      ├─ message.js     消息中心（作业 / 通知 / 系统）
      ├─ teaching.js    任教范围
      ├─ student.js     学生档案与家长绑定
      ├─ auth.js        登录态（当前为本地模拟 uid）
      ├─ calc-check.js  口算检查：算式提取与判错（V0.6 新增）
      ├─ ocr.js / ocr-baidu.js  文字识别门面与百度通道（V0.6 新增）
      ├─ translate.js   拍照翻译（V0.6 新增）
      ├─ print-cart.js  打印下单流程的上下文传递
      └─ print-price.js 打印计价规则
```

## 四、页面地图

`app.json` 当前注册 109 个页面，`pages/` 下共 109 个目录，已全部注册，无遗漏页面。

| 模块 | 页面 |
| --- | --- |
| 身份与登录 | identity、school-version（小管家学校版：校级管理员身份）、identity-switch（一人多身份切换）、wechat-auth |
| 学校版 | school-publish（全校发布）、school-summary（汇总导出）、school-classes（班级授权）、school-attendance（教职工考勤） |
| 班级 | class、join-class、join-role、join-info、create-class、create-class-form、pick-school、teach-range、class-manage（成员与入班审核）、class-import、class-contacts、class-signature、class-checkin、class-group、class-qr |
| 主框架 | home（首页）、discover（发现）、mine（我的）、message（消息） |
| 教学任务 | task、publish、task-drafts、task-report、template-library、homework-scene、homework-showcase、annotation、notice-receipt、checkin、checkin-stats、exam-bank、exam-take、exam-stats、score-entry、score-report、reading-practice、feature、detail、grade |
| 接龙与收集 | collect（入口与列表）、collect-create（题目 / 表单项配置）、collect-fill（参与填写）、collect-stats（汇总导出） |
| 家长与学生 | family（家长绑定与邀请）、student-profile（学生档案） |
| 班级工具 | leave（请假）、growth（成长记录）、timetable（课表）、ledger（记账）、duty（值日）、drive（相册 / 网盘） |
| 发现与工具 | tool、mental-check、mental-check-result、mental-check-wrong、mental-check-guide、photo-ocr、photo-ocr-result、photo-translate、photo-translate-result、exam-erase、exam-erase-result、essay-review、essay-review-result、math-study、math-practice、math-result、math-study-wrong、coupon |
| 打印服务 | print-orders、cloud-print、print-list、upload-local、upload-image、upload-netdisk、preview、print-settings、batch-settings、pay、address、order-detail、refund |
| 个人中心与消息 | personal、profile-detail、settings、reminder-settings、visibility-settings、account-management、recycle、help、service、feedback、filing、app-guide、privacy、message-detail |

## 五、功能全景与实现状态

官方宣传口径为「16+ 模块、60+ 功能」。本节按模块归纳功能边界，并标注本原型当前的落地程度。**功能名称仅作业务对照，页面文案、图标与视觉均为本项目独立实现，不照搬官方素材。** 小节编号沿用需求文档的 2.x 编号，便于逐条对照。

状态图例：

- `已实现`：有独立页面，且本地数据闭环（增删改查可用）
- `部分`：主链路已通，但清单中的子项（附件、签名、导出、多端等）未做
- `占位`：有页面或入口，交互为本地模拟、静态数据或仅有 UI
- `未开始`：无对应页面或服务，仅在规划中

当前文档共 126 条功能项（含清单之外的少量原型功能），其中：**已实现 89 条、部分 13 条、占位 4 条、未开始 16 条**（合计 122 条），另有 4 条为多入口说明（工具双入口、发布统一入口）。

### 2.1 账号与身份

对应页面/服务：`identity`、`school-version`、`identity-switch`、`student-profile`、`family`、`account-management`、`privacy`、`services/user.js`、`services/auth.js`、`services/student.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 微信一键登录（code2session，无注册） | P0 | 部分（`auth.ensureLogin()` 调 `wx.login` 取 code 并留存，token 本地生成；`code2session` 换票与 openid 需后端） |
| 身份选择：老师 / 家长·学生 / 班委·家委 | P0 | 已实现（`identity` 页身份卡，首次使用需勾选隐私协议） |
| 身份选择：学校管理员 | P0 | 部分（学校版页面可选职务并保存为「学校管理员」身份，主身份页不再单独建；校级管理功能待接） |
| 一人多身份（可切换） | P0 | 已实现（`identity-switch` 已注册，`identity-book.js` 保存身份簿，`user.js` 读写当前身份） |
| 一人多班级（当前班级切换） | P0 | 已实现（`myClasses` 存列表，`currentClassId` 记当前班级，班级页可切换） |
| 一个孩子多个家长绑定 | P0 | 部分（`family` 页按 userId 隔离绑定、展示家长列表，`open-type="share"` 分享邀请，对方打开 `student-profile?bind=` 绑定同一档案） |
| 一个家长多个孩子 | P0 | 部分（档案页可切换/新增孩子，作业详情提交前可选「为哪个孩子提交」） |
| 学生档案（姓名、学号、头像、座位号） | P0 | 已实现（头像转存本地、学号/座位号/关系可编辑，支持解除绑定） |
| 注销账号、隐私保护指引 | P0 | 部分（`account-management` 二次确认后清空本机 `xgj_` 缓存并回身份页；`privacy` 记录同意时间并跳官方指引） |
| 手机号绑定 / 换绑 | P1 | 部分（本地校验 11 位手机号后保存，支持换绑/解绑，无短信校验与后端手机号解密） |

### 2.2 班级管理

对应页面/服务：`class`、`class-manage`、`class-import`、`class-contacts`、`class-signature`、`class-checkin`、`class-group`、`class-qr`、`create-class`、`create-class-form`、`pick-school`、`join-class`、`join-role`、`join-info`、`services/class.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 创建班级（名称、学校、年级、学科） | P0 | 已实现（写入本地并设为当前班级） |
| 邀请码 / 二维码 / 分享加入 + 老师审核 | P0 | 已实现（口令查找 → 申请 → 审核 → 自动入班；分享带 `code` 直达，`class-qr` 本地生成演示二维码，真实小程序码需后端） |
| 成员列表（按角色、学号排序，显示家长绑定） | P0 | 已实现（演示名册 + 审核通过的家长，按学号/姓名排序，显示角色、家长绑定与小组） |
| 家委会 / 班长 / 课代表设置 | P1 | 已实现（管理页点成员角色标签即可设置，数据落 `classRoles:`） |
| 管理员转让、解散班级 | P1 | 已实现（二次确认转让同步班级资料，解散清理全部本班缓存） |
| 学生名单 Excel 导入 / 批量添加 | P1 | 已实现（`class-import` 支持 Excel 复制粘贴、CSV/TXT 选文件，按姓名+学号去重） |
| 班级通讯录 | P1 | 已实现（`class-contacts` 展示成员关系与手机号，支持复制/拨打） |
| 家长签（手写签名 + 导出） | P1 | 已实现（`class-signature` Canvas 手写、保存、预览、删除与导出相册） |
| 签到 / 快速登记 / 填表统计 | P1 | 已实现（`class-checkin` 登记已到/请假/未到并汇总，同时汇总打卡与问卷提交数据） |
| 小组分组、按组统计 | P2 | 已实现（`class-group` 建组/选人/删组，按任务提交计算组内完成率） |
| 请假管理（申请 → 签名 → 审批 → 销假） | P2 | 已实现（`leave` 页家长手写签名后提交，老师审批/驳回/销假，申请人可撤回，数据落 `leaveRequests`） |

### 2.3 任务通用能力

对应页面/服务：`publish`、`task`、`task-drafts`、`task-report`、`detail`、`grade`、`template-library`、`feature`、`recycle`、`home`、`services/task.js`、`services/message.js`、`utils/data.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 统一发布入口，先选类型再出表单 | P0 | 已接通（`publish` 支持作业/通知/打卡/问卷/成绩/测验，调用 `taskService.create` 落库） |
| 发布对象：全班 / 部分学生 / 多班级 / 全校 | P0 | 已实现（`publish` 可选四种范围，部分学生按姓名指定且家长侧按名单过滤；多班级/全校范围写入任务字段，实际下发需后端） |
| 内容类型：富文本、图片、视频、语音、文件、链接 | P0 | 已实现（`publish` 可添加图片、视频、语音、文件与链接附件；正文为富文本式长文本，真实富文本渲染需后端/编辑器） |
| 一键分享到微信群 | P0 | 已实现（`publish` 与 `detail` 均接入 `onShareAppMessage`，分享卡片直达任务详情） |
| 发布后订阅消息推送 | P0 | 部分（发布后写入本地站内消息并提示未读；微信订阅消息推送需后端与用户授权） |
| 统计下钻：完成率 → 名单 → 单个学生 | P0 | 已实现（`detail` 完成率 → 提交名单 → 点击单条查看内容与评语，`grade` 可逐份批改） |
| 截止时间、定时发布、草稿箱 | P1 | 已实现（`task-drafts` 管理草稿与定时任务，可编辑、立即发布、删除） |
| 是否需提交、是否允许补交/修改 | P1 | 已实现（`publish` 开关写入任务，提交服务按截止与补交/改稿开关校验） |
| 参考答案 | P1 | 已实现（`publish` 可填写，学生提交后或老师可在 `detail` 查看） |
| 模板库（阅读打卡、背诵、听写、通知模板） | P1 | 已实现（`template-library` 提供四类模板，点击带入发布表单；首页「查看更多」直达） |
| 首页「学科常用 / 班级常用 / 热门模板 / 热门功能」 | P1 | 已实现（`home` 四区） |
| 一键提醒未完成家长 | P1 | 已实现（`task` 管理菜单与 `detail` 按钮列出未完成名单并记提醒时间） |
| 导出 Excel / 导出签名文件 | P1 | 已实现（CSV 明细可粘贴到 Excel 或打开文件，批改页可批量预览签名图片） |
| 置顶、编辑、撤回、删除 | P1 | 已实现（`task` 管理菜单支持置顶/取消、编辑、撤回、删除，删除进回收站） |
| 作业周报 | P2 | 已实现（`task-report` 汇总近 7 天任务、提交、批改与优秀，并支持单任务导出） |
| 回收站（按类型筛选、恢复） | P2 | 已实现（`recycle` 按类型筛选、恢复和彻底删除任务，数据落 `tasks` 删除标记） |

### 2.4 作业

对应页面：`publish`（发布）、`homework-scene`（情景化出题）、`task`（列表）、`detail`（详情与多形式提交）、`grade`（多维批改与点评）、`annotation`（圈画批注）、`homework-showcase`（优秀作业展示）

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 发布作业（学科、标题、要求、附件） | P0 | 已实现（`publish` 接通 `taskService.create`，支持学科、标题、要求与多类型附件） |
| 提交形式：文字、图片、拍照、录音、视频、文件、签名 | P0 | 已实现（`detail` 支持文字、图片、视频、录音、文件与手写签名提交） |
| 状态流转：未交 / 待批 / 已批 / 已订正 | P0 | 已实现（提交 → 待批 → 已批，打回 → 订正后重新提交，状态写入提交记录） |
| 涂鸦圈画批改 | P1 | 已实现（`annotation` 页在作业图片上圈画，图片路径附到批改记录） |
| 语音点评 / 文字点评 | P1 | 已实现（`grade` 可填写文字评语或选择语音文件作为点评） |
| 多维度打分 | P1 | 已实现（准确率/书写/完成度三维评分，留空总分时自动取平均分） |
| 优秀作业展示、公开表扬 | P1 | 已实现（`homework-showcase` 展示优秀作业与老师点评，支持点赞表扬） |
| 打回重做、重新提交 | P1 | 已实现（老师打回后学生可修改重交，状态变为「已订正」） |
| 完成明细导出 | P1 | 已实现（2.3 的 CSV 导出已覆盖状态、维度评分、语音点评与圈画批注） |
| 情景化作业 | P2 | 已实现（`homework-scene` 提供超市购物/公园观察/家庭劳动/亲子阅读场景，一键带入发布表单） |

### 2.5 通知

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 发布通知（模板 + 富文本） | P0 | 已实现（`publish` 通知类型使用 `editor` 富文本编辑，模板库新增放假/家长会/安全提醒模板） |
| 已读 / 未读名单 | P0 | 已实现（`detail` 按班级名册减回执计算已确认/未读，展示未读名单与回执时间） |
| 家长确认回执 + 家长签 | P1 | 已实现（`notice-receipt` 手写签名后提交回执，教师侧可查看签名图片） |
| 一键提醒未读 | P1 | 已实现（详情页按未读名单提醒，并记录提醒次数与时间） |
| 评论、点赞 | P2 | 已实现（`notice` 服务本地保存评论与点赞，详情页可发送评论、切换点赞） |

对应页面/服务：`publish`（富文本发布）、`detail`（已读统计、提醒、评论点赞）、`notice-receipt`（家长签名回执）、`template-library`、`utils/services/notice.js`、`utils/services/task.js`

### 2.6 打卡

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 每日打卡 / 固定周期交作业 | P0 | 已实现（`checkin` 页面按开始/结束日期持续打卡，任务列表显示今日待打卡/已打卡） |
| 打卡模式：每天 / 每周 / 指定日期 | P0 | 已实现（发布页可选每天、每周选星期、指定多个日期） |
| 提交：图片、文字、语音、视频 | P0 | 已实现（打卡页支持文字、图片、视频、录音） |
| 打卡主题、打卡小任务 | P1 | 已实现（发布页填写主题与小任务清单，打卡时勾选完成项） |
| 日历视图、连续天数、补卡 | P1 | 已实现（月历标记已打卡/漏卡/今天/非打卡日，统计连续天数，过期日期可补卡） |
| 打卡统计、导出 Excel | P1 | 已实现（`checkin-stats` 按学生统计完成率、连续天数、补卡次数并导出 CSV） |
| 填表式打卡 | P1 | 已实现（发布页按「名称,类型,选项」配置文本/数字/单选/多选/评分字段，打卡时动态渲染） |

对应页面/服务：`publish`（周期、主题、小任务、表单配置）、`checkin`（日历与打卡提交）、`checkin-stats`（统计与导出）、`detail`（入口）、`services/checkin.js`

### 2.7 接龙 / 问卷 / 填表 / 投票

对应页面/服务：`collect`（入口与列表）、`collect-create`（题目 / 表单项配置）、`collect-fill`（参与填写）、`collect-stats`（汇总与导出）、`services/collect.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 接龙（报名接龙、信息接龙） | P1 | 已实现（自定义表单项，家长逐条接龙，列表按提交顺序展示） |
| 问卷（单选、多选、填空、评分、传图） | P1 | 已实现（`collect-create` 可视化题目编辑、必填与排序，`collect-fill` 按题型渲染） |
| 投票 | P1 | 已实现（单选 / 多选，结果按选项计数并显示占比） |
| 活动报名（名额限制、自动查重） | P1 | 已实现（按学生去重，名额满后拒绝新报名） |
| 填表收集（表单项可命名、可排序） | P1 | 已实现（文本、数字、手机号、图片、评分、单选、多选，支持上下移动） |
| 结果汇总、导出 Excel | P1 | 已实现（逐题统计、投票占比、名单表格，CSV 导出或复制到 Excel） |
| 信息核查（Excel 导入 → 家长确认 → 汇总） | P2 | 部分（填表收集与 CSV 导出已通，Excel 导入与逐项确认需后端） |

### 2.8 在线测验 / 答题卡

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 答题卡（选择题自动判分） | P2 | 已实现（`exam-take` 支持单选/多选/判断/填空自动判分，交卷后即时出分） |
| 在线测验（限时、答案解析） | P2 | 已实现（按试卷时长倒计时，时间到自动交卷，结果页展示答案与解析） |
| 共享题库、组卷 | P2 | 已实现（`exam-bank` 预置题库可新增题目，勾选题目生成试卷并带去发布） |
| 测验记录与统计 | P2 | 已实现（`exam-stats` 展示平均分、最高/最低、逐题正确率与答题记录） |
| 主观题人工批改 | P2 | 已实现（`exam-stats` 展开学生主观题逐题给分与评语，重新合分） |

对应页面/服务：`exam-bank`（题库与组卷）、`exam-take`（限时答题与解析）、`exam-stats`（统计与主观题批改）、`publish`、`detail`、`services/exam.js`

### 2.9 成绩

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 私密发布（家长只能看自己孩子） | P0 | 已实现（`detail` 成绩任务只按当前孩子读取 `score.getMy`，家长看不到其他学生；教师侧可见全部） |
| 成绩录入：手动 / Excel 导入 | P1 | 已实现（`score-entry` 逐人录入，支持粘贴 Excel 文本或选择 CSV/TXT 解析） |
| 成绩单（各科、总分、排名） | P1 | 已实现（`score-report` 聚合多次成绩，展示各科分数、总分与排名） |
| 成绩分析（平均分、优良率、趋势） | P1 | 已实现（平均/最高/最低、优良率、及格率、分数段与多次考试趋势） |
| 教师评语 | P1 | 已实现（录入页逐人填写评语，成绩单与家长侧可见） |
| 成绩导出、多次考试对比 | P1 | 已实现（导出班级成绩单或单次明细 CSV，趋势区对比多次考试平均分） |

对应页面/服务：`score-entry`（手动/导入与评语）、`score-report`（成绩单、分析、趋势、导出）、`publish`、`detail`、`services/score.js`

### 2.10 跟读 / 听写

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 跟读（文字或拍照生成内容） | P2 | 已实现（`reading-practice` 支持粘贴文字或拍照 OCR 生成逐句跟读内容，OCR 未配置时提示手动粘贴） |
| 听写（智能生成、自定义词表） | P2 | 已实现（内置语文/英语单元词表随机生成，也支持自定义词表与词数） |
| 录音提交、逐句对比 | P2 | 已实现（逐句录音/重录/播放，按已录句数计分提交；听写逐词自动判分对比） |
| 课前听、听口练习、单元卷 | P2 | 已实现（课前听支持选择课文音频播放，听口练习按提示逐题录音，单元卷按单元词表生成听写） |

对应页面/服务：`reading-practice`（跟读/听写/课前听/听口/单元卷）、`feature`（入口）、`services/reading.js`、`services/ocr.js`

### 2.11 网盘 / 相册 / 资源

对应页面/服务：`drive`、`services/drive.js`；打印流程中的 `upload-netdisk` 只服务于云打印上传。

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 班级网盘（文件夹、上传、下载、分享） | P1 | 占位（`drive` 页「文件」区可添加本地文件、预览与删除，数据落 `driveFiles`；无真实存储、文件夹与分享） |
| 班级相册 | P1 | 部分（`drive` 页「相册」区可添加图片、预览、删除，本地模拟；视频未接） |
| 群资源共享、附件上传下载 | P1 | 占位（同上，仅本地记录） |
| 音乐相册 | P2 | 未开始 |
| 学习资料 1v1 分发 | P2 | 未开始 |

### 2.12 红花 / 积分 / 成长记录

对应页面/服务：`growth`、`services/growth.js`（成长记录与报告）；红花、积分、排行榜尚无页面。

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 红花奖励（选学生、写理由、发数量） | P1 | 未开始 |
| 排行榜（个人榜 / 小组榜） | P1 | 未开始 |
| 红花统计 | P1 | 未开始 |
| 电子奖状（模板、批量生成、下载） | P1 | 未开始 |
| 课堂表现点评 | P1 | 未开始 |
| 成长记录时间轴 | P2 | 部分（`growth` 页按学生添加记录、按类型筛选并生成成长报告，数据落 `growthRecords`；红花/积分未并入） |
| 成长宠物 | P2 | 未开始 |

### 2.13 课程表 / 班级工具

对应页面/服务：`timetable`（课表）、`duty`（值日表）、`services/timetable.js`、`services/duty.js`。

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 课程表（周课表、单双周） | P1 | 部分（`timetable` 页按天/节次点选设置与删除课程，数据落 `timetable`；单双周未做） |
| 课程日历、上课提醒 | P2 | 未开始 |
| 班级倒计时 | P2 | 未开始 |
| 食谱发布、绘本发布 | P2 | 未开始 |

清单之外另有两个班级工具页已落地：`duty`（值日表，按天排班并标记完成，落 `dutyRoster`）、`ledger`（记账本，见 2.14）。

### 2.14 缴费 / 收款

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 收班费（费用项目、金额、截止） | P2 | 部分（`ledger` 记账本：老师添加费用项与金额，家长端勾选已交，数据落 `financeLedger`，无在线支付） |
| 收款登记 | P2 | 部分（按学生标记已交/未交并汇总金额；无截止提醒与导出） |
| 退款、活动报名费、对账导出 | P2 | 未开始 |

线上收款依赖微信支付商户号（个人主体无法开通），当前记账本只做本地登记。项目中的 `pay`、`refund`、`order-detail` 属于云打印订单流程，不是班费收款。

### 2.15 工具箱（发现页）

对应页面：`discover`、`tool`（通用工具页）、`math-study`、`math-practice`、`math-result`、`math-study-wrong`、`coupon`、`exam-erase`、`exam-erase-result`、`essay-review`、`essay-review-result`、`mental-check`、`mental-check-result`、`mental-check-wrong`、`mental-check-guide`、`photo-ocr`、`photo-ocr-result`、`photo-translate`、`photo-translate-result`、`print-orders`、`cloud-print`、`print-list`、`upload-local`、`upload-image`、`upload-netdisk`、`preview`、`print-settings`、`batch-settings`、`pay`、`address`、`order-detail`、`refund`

发现页按身份分流：`教师` / `班委/家委` 等非学生身份显示三项简洁列表（口算检查助手、拍照识字、拍照翻译），点击跳 `tool` 通用工具页；`家长/学生` 显示「服务 + 工具箱」两区，点击跳各自独立页面。

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 点兵点将（随机点名） | P1 | 占位（`feature` 页有「随机点名」入口，点击提示「页面待细化」） |
| 数学自主学 | P2 | 已实现完整流程（本地出题、判题、记录与错题集） |
| 0元优惠券 | P2 | 已实现完整流程（本地模拟领券，每日重置） |
| 试卷擦除 | P2 | 已实现完整流程（Canvas 手动擦除 + 本地记录） |
| 作文批改 | P2 | 已实现完整流程（本地模拟批改，接口已封装在 `essay-review.js`） |
| 口算检查助手（拍照检测） | P2 | 双入口：学生版 `mental-check`（本地模拟识别）；非学生版 `tool`（`calc-check.js` 本地判题） |
| 拍照识字 | P2 | 双入口：学生版 `photo-ocr`（本地模拟识别）；非学生版 `tool`（`ocr.js` 可接百度 OCR 或微信服务市场） |
| 拍照翻译 | P2 | 双入口：学生版 `photo-translate`（本地模拟翻译）；非学生版 `tool`（`translate.js`） |
| 免费课件教案 | P2 | 未开始 |
| 云打印 | P2 | 占位（13 个页面覆盖上传 → 预览 → 设置 → 下单 → 支付 → 退款全流程 UI，计价规则在 `print-price.js`，无真实供应链） |

### 2.16 消息与设置

对应页面：`message`、`personal`、`profile-detail`、`settings`、`wechat-auth`、`reminder-settings`、`visibility-settings`、`recycle`、`help`、`service`、`feedback`、`filing`、`app-guide`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 订阅消息推送 | P0 | 已实现（`subscription-settings` 调用客户端订阅授权，支持四类提醒开关、测试推送与站内消息；真实微信下发需后端模板） |
| 消息中心（作业 / 通知 / 系统 + 未读角标） | P0 | 已实现（分类筛选、未读计数、全部已读、详情已读回写，并在「我的」Tab 同步未读角标） |
| 一键提醒 | P1 | 已实现（作业/通知/打卡在详情与任务管理按未完成/未读名单提醒，并记录提醒时间） |
| 个人信息、微信授权、消息提醒、可见性及可批改设置 | P1 | 已实现（本地开关并持久化） |
| 缓存清理、回收站、帮助中心、客服、反馈 | P1 | 已实现（临时缓存统计与清理、回收站恢复、帮助问答、客服二维码、反馈本地保存） |
| 打印订单、添加到我的小程序、推荐给老师、备案公示 | P2 | 已实现（打印订单列表、添加引导、分享引导、备案公示页） |
| 桌面小组件 | P2 | 已实现（`widget-guide` 提供桌面快捷入口、提醒偏好与添加指引；系统级桌面卡片受微信/系统能力限制） |

### 2.17 学校版（独立产品线）

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 校级管理员角色 | P2 | 已实现（`school-version` 页可选校长/副校长/教导主任/年级主任/后勤主任等职务，同意隐私后保存为学校管理员身份并支持切换） |
| 全校一键发布 | P2 | 已实现（`school-publish` 选择通知/作业/打卡，一次发送到全部已授权班级，按班级生成任务并写入站内消息） |
| 全校数据汇总导出 | P2 | 已实现（`school-summary` 汇总班级、学生、任务、提交与今日考勤，导出 CSV 或复制到 Excel） |
| 授权已有班级 / 新建班级 | P2 | 已实现（`school-classes` 可接入「我的班级」、取消授权，并支持新建班级后自动授权） |
| 教职工请假与考勤 | P2 | 已实现（`school-attendance` 提供签到/签退、添加教职工、请假申请与审批） |

身份页「小管家学校版」、班级页「学校版」和首页身份切换中的学校管理员均进入 `school-version` 页；进入校级身份后可使用全校发布、数据汇总、班级授权与教职工考勤。`pick-school`、`teach-range` 属于创建班级的选校与任教范围流程，与学校版管理端无关。

### 2.18 多端

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 微信小程序（主入口） | P0 | 已实现（本项目） |
| 电脑网页版 | P1 | 未开始 |
| 手机 / 平板 / 电脑自适应 | P1 | 未开始（当前以手机竖屏为基准） |
| iOS / Android App | P2 | 未开始 |

## 六、数据与服务层

所有业务数据先落在本地缓存，接入后端时只需替换 `utils/services/*` 一层，页面代码不动。

| 缓存 key（实际带 `xgj_` 前缀） | 用途 | 定义位置 |
| --- | --- | --- |
| `identity` | 当前身份档案 | `services/user.js` |
| `identityList` | 身份簿：一人多身份列表 | `services/identity-book.js`（V0.6 新增） |
| `myClasses`、`currentClassId` | 我的班级列表与当前班级 | `services/class.js`（V0.6.4 新增，`joinedClass` 作为兼容镜像保留） |
| `classInfo:`、`classMembers:`、`joinRequests:`、`myJoinRequest:` | 班级资料覆盖、成员名册、入班申请、本人申请状态 | `services/class.js` |
| `tasks`、`submissions` | 任务与提交 / 批改结果 | `services/task.js` |
| `collectResponses` | 接龙 / 问卷 / 投票 / 报名 / 填表的填写记录 | `services/collect.js` |
| `leaveRequests` | 请假申请与审批状态 | `services/leave.js` |
| `growthRecords` | 成长记录 | `services/growth.js` |
| `timetable` | 周课表 | `services/timetable.js` |
| `financeLedger` | 记账本费用项与缴纳记录 | `services/finance.js` |
| `dutyRoster` | 值日排班 | `services/duty.js` |
| `driveFiles` | 班级相册与网盘文件 | `services/drive.js` |
| `messages`、`messagesSeeded` | 消息中心与未读状态 | `services/message.js` |
| `teachRange` | 任教范围 | `services/teaching.js` |
| `schoolClasses`、`schoolPublishBatches` | 学校班级名册与全校发布批次 | `services/school.js` |
| `schoolStaff`、`schoolAttendance`、`schoolStaffLeave` | 教职工名单、每日签到签退、请假审批 | `services/school.js` |
| `uid`、`token` | 登录态，当前为本地生成 | `services/auth.js` |
| `students`、`bindings`、`currentStudent` | 学生档案、家长绑定、当前查看的孩子 | `services/student.js` |

## 七、开发约定

- **图标**：功能图标一律使用 `assets/` 位图或 WXSS 线框绘制，禁止用字符箭头、emoji 充当导航图标（`utils/data.js` 中功能分类色块使用的 emoji 属既有的分类视觉，不在改造范围内）。
- **系统信息**：不直接调用 `wx.getSystemInfoSync`，统一使用 `utils/nav.js`（优先 `wx.getWindowInfo`，低版本回退 `getSystemInfoSync`，均带 `try/catch`）。
- **身份回写**：保存身份后调用 `getApp().applyIdentity(identity)`，页面不直接修改 `globalData.user`。
- **本地缓存**：统一走 `services/storage.js` 的 `read / write / remove`，页面不直接调用 `wx.setStorageSync`。
- **跳转**：tabBar 页面用 `wx.switchTab`，其余用 `wx.navigateTo`；`navigateTo` 必须在 `app.json` 中已注册，否则会静默失败。
- **OCR 密钥**：百度 OCR 密钥只放在 `utils/config/ocr-config.js` 本地，仓库保留空白模板；不要提交真实密钥，正式上线改为后端代理调用。

## 八、当前已知限制

以下问题尚未实现或仍是本地模拟，不影响编译和运行：

1. `privacy` 页为本地静态协议文本，底部按钮在支持 `wx.openPrivacyContract` 的基础库上才会打开微信官方指引。
2. 已有 18 个页面接入 `onShareAppMessage`；班级二维码由 `utils/qrcode.js` 本地生成演示码，真实小程序码与朋友圈分享（`onShareTimeline`）需后端接入。
3. 业务数据均为本地缓存模拟；通用工具页的 OCR / 翻译依赖外部密钥，未接入后端。
4. `services/auth.js` 已调用 `wx.login` 留存 code，但 `code2session` 换票、openid 解析与 token 校验需要后端，当前 token 为本地生成的演示值。
5. 入班审核在单机内模拟：家长提交申请、老师同设备审批后，家长侧下次进入班级页自动入班；真实跨设备审批需要后端。
6. 班级工具（请假、成长记录、课表、值日、记账、相册）全部为本地缓存数据：审批、缴纳标记、课程调整都只在本设备生效，换设备或清缓存即丢失。
7. 发布范围、附件、草稿定时与提交开关都写入本地任务字段；多班级/全校实际下发、真实富文本编辑与微信订阅消息推送需要后端和授权。
8. 多家长绑定、多孩子切换依赖本机 `bindings` / `students` 缓存：换设备或换账号看不到别人绑定的孩子，跨端同步需要后端。
9. 批量导入只解析 Excel 复制粘贴出的制表符文本，以及 CSV / TXT 文件；`.xlsx` 原文件需额外解析库。签名图片、签到与小组数据同样只存本机。
10. 作业语音提交 / 点评通过选择本地音频文件实现，未接微信录音组件；视频、音频、文件与圈画批注只保存本地路径。
11. 通知富文本使用小程序 `editor` 保存 HTML，详情用 `rich-text` 渲染；评论、点赞和提醒记录只存本机，未接后端多端同步与订阅消息。
12. 打卡记录、补卡与统计均存本机；周期按本地日期计算，跨设备同步与真实定时提醒需后端。
13. 测验题库、试卷、答题记录与成绩均存本机；倒计时按本地时间计算，防作弊、跨端同步与真实考试发布需后端。
14. 跟读拍照取文依赖已配置的 OCR 服务；录音只统计录制完成度，不做真实发音评测；「课前听」需选择本地课文音频，语音合成需后端或插件。

V0.6.0 已解决：原待注册的 `identity-switch` 已注册，`user.js` 与身份切换页接口已对齐（改用 `getIdentity / saveIdentity` + `identity-book.js`），不再白屏。

V0.6.2 已解决：启动时初始化登录态（`ensureLogin`），家长绑定按 `userId` 隔离，多位家长不再互相覆盖；消息中心与详情页共用同一数据源。

## 九、版本记录

### V0.7.6：完成接龙与收集（2.7）
- 新增 `utils/services/collect.js`：五类收集统一提交、按学生去重、报名名额限制、逐题统计与 CSV 导出。
- 新增 `collect` 收集中心、`collect-create` 可视化配置题目 / 表单项、`collect-fill` 参与填写、`collect-stats` 汇总导出。
- `publish` 发布问卷后自动进入收集配置；`detail` 增加收集入口、已填写状态、汇总与提醒；`task` 管理菜单与导出接入收集结果。
- 发现页问卷入口扩展为问卷、接龙、投票、活动报名、填表收集，并更新帮助中心说明。

### V0.7.5：完成学校版（2.17）
- 新增 `utils/services/school.js`：学校班级授权、全校发布批次、汇总统计、教职工考勤与请假审批。
- 新增 `school-publish`：全校通知/作业/打卡一键发布，按已授权班级生成任务并写入站内消息，保留发布记录。
- 新增 `school-summary`：班级维度汇总学生、任务、提交与完成率，叠加今日教职工考勤，支持 CSV 导出与复制。
- 新增 `school-classes`：学校班级名册、授权开关、接入「我的班级」与新建班级自动授权。
- 新增 `school-attendance`：教职工签到/签退、添加教职工、请假申请与通过/驳回。
- `school-version` 四个功能入口由提示占位改为真实跳转；`app.json` 注册新页面。

### V0.7.4：完成消息与设置（2.16）
- `subscription-settings` 接入客户端订阅授权、四类提醒开关、测试推送与站内消息兜底。
- 消息中心支持分类筛选、未读计数、全部已读与详情已读回写，并把未读数同步到「我的」Tab 角标。
- 补齐一键提醒、缓存清理、回收站、帮助中心、客服、反馈、打印订单、添加引导与备案公示等页面。

### V0.7.3：完成在线测验、成绩与跟读听写（2.8-2.10）
- `services/exam.js`：共享题库、组卷、限时答题、客观题自动判分、主观题人工批改与逐题统计。
- 新增 `exam-bank`、`exam-take`、`exam-stats` 三个页面；`publish` 支持选择试卷发布测验，`detail`/`task` 接入答题与统计入口。
- `services/score.js`：成绩录入、私密读取、成绩单、分析、趋势与 CSV 导出。
- 新增 `score-entry`、`score-report` 两个页面；`detail` 家长侧仅显示自己孩子成绩，教师侧可录入与查看分析。
- `services/reading.js`：单元词表、听写生成、逐句拆分、OCR 取文与练习记录。
- 新增 `reading-practice` 页面，覆盖跟读、听写、课前听、听口练习、单元卷；`feature` 入口已接通。

### V0.7.2：完成打卡模块（2.6）
- `services/checkin.js` 新增周期判断、月历、连续天数、补卡、按学生统计与 CSV 导出。
- `publish` 打卡类型支持每天/每周/指定日期、开始结束日期、主题、小任务与「填表式打卡」字段配置。
- 新增 `checkin` 页面：月历标记已打卡/漏卡/今天/非打卡日，支持文字、图片、视频、录音、动态表单、补卡。
- 新增 `checkin-stats` 页面：学生完成率、连续天数、补卡次数与导出；`detail` 与 `task` 管理菜单接入入口。

### V0.7.1：完成通知模块（2.5）
- `publish` 通知类型改用 `editor` 富文本编辑，正文同时保存 HTML 与纯文本；模板库新增放假、家长会、安全提醒通知模板。
- 新增 `notice-receipt` 页面：家长手写签名后提交回执，回执复用提交记录并在教师侧展示签名图片。
- `detail` 增加通知已读/未读统计、未读名单、一键提醒、评论与点赞；已读按班级名册减回执计算。
- 新增 `services/notice.js` 保存评论、点赞与提醒记录。

### V0.7.0：完成作业模块（2.4）
- `services/task.js` 提交记录支持图片/视频/录音/文件/签名，新增打回订正状态、多维评分、语音点评与圈画批注字段。
- `detail` 提供多形式提交入口与手写签名画布，老师打回后可重新提交；`grade` 支持三维评分、语音点评、圈画批注入口与打回重做。
- 新增 `homework-scene`、`homework-showcase`、`annotation` 三个页面：情景化出题、优秀作业展示与公开表扬、Canvas 圈画批改。
- CSV 明细同步导出订正状态、维度评分、语音点评与圈画批注路径。

### V0.6.9：完善任务通用能力（2.3）
- `services/task.js` 支持发布范围、附件、草稿/定时、提交开关、参考答案、置顶/编辑/撤回、软删除与恢复、提醒时间与周报；`submit()` 按任务字段校验截止与改稿。
- `publish` 表单补齐范围、图片/视频/语音/文件/链接附件、定时发布、提交开关与参考答案，新增草稿箱、模板库、周报入口，并接入 `onShareAppMessage`。
- 新增 `task-drafts`、`task-report`、`template-library` 三个页面；`task` 管理菜单支持置顶、编辑、提醒、导出、撤回、删除与周报。
- `detail` 完成「完成率 → 名单 → 单个学生」下钻，显示参考答案与附件并可一键提醒；`grade` 可导出明细与批量预览签名；`recycle` 支持真实恢复与彻底删除。

### V0.6.8：完成班级管理（2.2）
- `services/class.js` 新增学生角色、管理员转让、批量导入、通讯录、签名、签到与小组数据层，解散班级时同步清理新 key；成员名册按学号/姓名排序。
- `class-manage` 增加批量导入、通讯录、家长签、签到登记、小组、二维码入口，成员角色可点选班长/家委会/课代表，管理员转让二次确认。
- 新增 `class-import`、`class-contacts`、`class-signature`、`class-checkin`、`class-group`、`class-qr` 六个页面，并注册到 `app.json`；分享入班链接带 `code` 可直接带出口令。
- `leave` 页补齐家长手写签名与老师销假，状态新增「已销假」。

### V0.6.7：学校管理员身份归入学校版
- 新增 `school-version` 页，学校管理员身份改在此页创建：可选校长/副校长/教导主任/年级主任/后勤主任等职务，填写姓名与学校，同意隐私后写入 `services/user.js`，并展示当前身份。
- 身份页移除第四张「学校管理员」身份卡，改为「小管家学校版」入口（当前为该身份时显示标记）；班级页「学校版」入口、首页身份切换中的学校管理员一并指向新页。
- 校级管理功能（全校发布、数据汇总导出、授权班级、教职工考勤）仍为占位入口。

### V0.6.6：完善账号与身份（2.1）
- `services/auth.js` 接入 `wx.login` 留存 code，`ensureLogin()` 同步落 uid 与本地演示 token，新增 `refresh()` / `getSession()` / `logout()`；个人信息页可查看登录状态并刷新登录态。
- `identity` 页新增「学校管理员」身份卡（学校版功能待接入）；首次创建身份前需勾选《隐私保护指引》。
- `privacy` 页记录同意时间（`privacyAgreed`），可跳转 `wx.openPrivacyContract`，并支持「同意并继续」。
- `services/student.js` 新增 `getStudent()` / `bindExisting()`，`listParents()` 返回绑定人称呼；`removeStudent()` 支持只解除自己的绑定。
- `family` 页按 userId 展示家长列表，改用 `open-type="share"` 分享邀请卡片；对方打开 `student-profile?bind=<id>` 确认关系后绑定同一档案，不生重复孩子。
- `student-profile` 页新增邀请绑定模式、已绑定家长列表、解除绑定；保存后自动补绑定人称呼。
- 作业详情页在家长绑定多个孩子时显示「为哪个孩子提交」，切换孩子后刷新提交记录。
- `account-management` 页改为二次确认后清空本机 `xgj_` 缓存并回到身份页；个人信息页新增「账户管理与注销」入口，手机号支持绑定、换绑与解绑。

### V0.6.5：文档回溯与状态校准
- 按 16 模块清单逐条对照代码，补全页面地图：新增「班级工具」6 页与「发现与工具」18 页分组，覆盖全部 74 个页面。
- 修正与代码不符的状态：请假管理、课程表、班级相册、记账本由「未开始」改为「部分」或「已实现」；成绩私密发布、点兵点将改为「占位」。
- 数据层表格补齐 `myClasses` / `currentClassId`、`classMembers`、`leaveRequests`、`growthRecords`、`timetable`、`financeLedger`、`dutyRoster`、`driveFiles`、`messages` 等缓存 key。
- 版本记录改为按时间倒序（原 V0.6.0 排在 V0.6.4 之前）。

### V0.6.4：支持一人多班级
- `services/class.js` 改为维护 `myClasses` 列表 + `currentClassId`，`getJoined()` 返回当前班级；自动迁移旧的单个 `joinedClass` 缓存。
- 新增 `setCurrent(classId)`、`getMyClasses()`（带 `current` 标记），`leave(classId)` 退出后自动切到剩余班级。
- `createClass` 建班后直接设为当前班级；`dissolve` 复用 `leave`，同时清理成员与申请缓存。
- 班级页班级卡片显示「共 N 个班级，可切换」，新增班级切换面板（切换、建班、口令入班）。

### V0.6.3：打通入班申请审核
- `join-class` 的「加入」不再直接入班，改为携带班级 id 进入角色选择与信息填写。
- `join-info` 按身份分流：老师直接入班并前往任教范围；家长/学生调用 `classService.requestJoin` 提交申请，提示「等待老师同意」。
- `services/class.js` 新增 `requestJoin / getJoinStatus / clearJoinStatus`，成员表改为可写入（`classMembers:`），审批通过后追加为家长成员。
- 班级管理页同意申请会写入名册并同步申请人状态；家长侧无班级时显示「等待老师同意」，通过后自动入班，拒绝时提示未通过。

### V0.6.2：登录态与家长绑定隔离
- `app.js` 启动时调用 `auth.ensureLogin()`，设备 uid 写入 `globalData.uid`，`getUid()` 不再恒为空。
- `services/student.js` 的绑定按 `userId` 区分：同一孩子可由多位家长各自绑定，不再互相覆盖 `relation`；无主的历史绑定自动归属当前用户。
- `removeStudent` 改为只解除自己的绑定，还有其他家长绑定时保留孩子档案。
- 消息中心 `pages/message` 改为读取 `services/message.js`，与详情页共用 `m1—m4`，并新增「全部已读」。

### V0.6.1：补齐剩余页面注册
- 注册 `class-manage`、`family`、`message-detail`、`privacy`、`student-profile`，`app.json` 共 74 个页面，与 `pages/` 目录数一致。
- `services/class.js` 新增 `getManageInfo / approveRequest / rejectRequest / renameClass / dissolve`，班级管理页的成员名册、入班审核、改名与解散可用。
- 入口接线：班级页「班级管理」跳独立管理页；消息列表点击进详情；我的页面新增「学生档案」「家庭成员」；设置页、个人信息页、入班信息页的隐私链接统一指向 `privacy`。

### V0.6.0：整合 feature/19616-tgq
- 发现页按身份分流：老师 / 班委家委等身份显示简洁三项列表，学生显示「服务 + 工具箱」。
- 新增通用工具页 `pages/tool/tool`（口算检查助手、拍照识字、拍照翻译），并接入 OCR / 翻译服务层。
- 新增身份簿 `utils/services/identity-book.js` 与 `pages/identity-switch`，支持一人多身份切换。
- 老师创建身份后的流程与班委一致：没有班级时进入 `create-class` 创建班级。
- 打通作业主链路：`publish` 调用 `taskService.create`，`detail` 读取任务/提交/统计，`grade` 批改，并注册 `pages/grade/grade`。
- 解决合并冲突并补齐页面注册，`app.json` 共注册 69 个页面。

### V0.5.1：创建身份页面图标精修
- 补齐三个身份卡片的原创透明底人物插画资源，避免缺少图片资源导致头像空白。
- 顶部首页按钮改为独立绘制的线框房屋图标。
- 三个身份入口的右侧箭头改为线框箭头，去除文本字符箭头的字体差异。
- 「介绍视频」改为摄像机线框图标；「了解更多」改为四宫格线框图标。
- 保留原页面布局与点击逻辑。

### V0.5.0：按老师演示视频完善个人信息与设置
依据视频约 70–80 秒可见界面：
- 个人信息页按原界面布局实现：个人信息、账户管理、微信授权设置、消息提醒设置、他人可见性及可批改设置。
- 增加「切换(添加)身份」「退出小程序」「切换播放器」三个按钮。
- 个人资料页支持本地修改姓名、手机号、学校，及手机号对家长可见开关。
- 账户管理页展示注销账号及不可恢复提示；仅本地演示，不执行真实注销。
- 微信授权、消息提醒、他人可见性及批改权限页面提供本地开关并持久化到本地缓存。

说明：视频清晰展示了个人信息入口列表与账户注销页面；各设置子项的详细选项未在录屏中完整展示，因此子项内容采用可操作的本地模拟，不宣称与正版内部逻辑完全一致。

### V0.4.0：按老师角色演示视频补充交互
基于约 90 秒演示录屏：
- 教师首页学科常用、班级常用、热门模板、热门功能区；可切换到全部/我发布的任务空状态。
- 班级页创建/加入班级操作面板、创建/加入流程入口、学校版身份选择入口。
- 发现页保留口算检查助手、拍照识字、拍照翻译入口。
- 个人中心增加个人信息入口、回收站、帮助中心导航。
- 回收站增加分类筛选和展开更多分类；个人信息页增加账户管理、微信授权、消息提醒、可见性设置、切换身份等入口。
- 个人资料页增加姓名、手机号、学校、手机号可见开关；设置页增加位置权限与权限使用记录；帮助中心增加问题分类和常见问题入口。

说明：手机号授权、微信系统权限、真实客服、打印、外部文章、订阅消息和云端数据需要微信平台或后端支持，目前不伪装成已真实接通。

### V0.3.0：根据正版截图更新教师端主界面
- 首页改为「全部 / 我发布的」任务列表空状态，增加筛选、消息、底部发布按钮。
- 底部导航改为「首页 / 班级 / 发现 / 我的」。
- 班级页增加「创建班级 / 加入班级」和「学校版」入口及空班级状态。
- 发现页增加口算检查助手、拍照识字、拍照翻译。
- 我的页面按截图增加 APP 版、打印订单、帮助客服、推荐、添加小程序、回收站、清除缓存、作业反馈提醒、备案公示、设置等入口。

### V0.2.0：新增创建身份页面
- 新增启动后的「创建身份」页面，提供老师、家长/学生、班委/家委三个身份入口。
- 选择身份后进入首页，身份名称显示在首页问候语中。
- 「小管家学校版」「介绍视频」「了解更多」暂时为交互占位。

### V0.1.0：初始原型
- 首页、班级、消息、我的四个主页面，作业列表、发布表单、功能入口页、作业详情与模拟提交。
- 全部为本地演示数据，无后端、无微信登录、无真实推送与上传。

## 十、后续计划

1. 红花 / 积分与排行榜：选学生、写理由、发数量，并入成长记录时间轴。
2. 成员角色设置：把家委、班长、课代表写入成员表并在班级页/名册展示。
3. 发布对象支持「部分学生 / 多班级」与附件上传（图片、视频、语音、文件）。
4. 接入后端 `code2session` 换票并校验 token（`wx.login` 取 code 已就绪）。
5. 补齐分享卡片：班级邀请码/二维码、作业详情缩略图、学生档案绑定入口的封面文案。
6. 配置 `__usePrivacyCheck__` 并接入 `wx.requirePrivacyAuthorize`（当前为页面内勾选 + 同意时间记录）。
7. 以真实截图逐页校正视觉细节，再逐步替换本地数据为后端接口。

## V0.8.0 整合说明

本整合版以仓库现有版本为基础，保留原有业务页面、服务与资源，补入 V0.8.0 新增页面（班级详情、功能中心、搜索）和任务服务，并注册新增页面路由。班级管理页在完整成员管理能力之上补入本地资料编辑；隐私说明页整合本地数据说明与用户协议。其余原有页面优先保留仓库版本，避免覆盖既有功能。详见 `docs/V0.8.0-整合报告.md`。
