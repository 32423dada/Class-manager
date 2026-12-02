# 班级小管家（微信小程序原型）

> 当前版本：V0.7.7（打包体积优化）
>
> 定位：面向中小学班级的本地数据原型，覆盖作业、通知、打卡、接龙问卷、在线测验、成绩、跟读听写、班级管理、学校版等场景。
>
> 重要说明：项目没有接入后端，所有业务数据通过 `wx.setStorageSync` 保存在本机，key 统一使用 `xgj_` 前缀。清除小程序缓存、卸载或更换设备会丢失数据。

| 文档信息 | 内容 |
| --- | --- |
| 文档版本 | V0.7.7 |
| 最后更新 | 2026-12-02 |
| 适用代码 | 当前工作区 `班级小管家_V0.5.1` |
| 维护方式 | 功能、页面、缓存 key 或版本变化时同步更新本文档 |

---

## 一、项目概览

| 项目 | 当前情况 |
| --- | --- |
| 技术栈 | 原生微信小程序（WXML / WXSS / JS），无 npm 依赖，无强制云开发依赖 |
| 页面数量 | 109 个页面，全部在 `app.json` 注册 |
| 服务数量 | 37 个业务服务，位于 `utils/services/` |
| 底部导航 | 4 个 Tab：首页、班级、发现、我的 |
| 分享接入 | 18 个页面实现 `onShareAppMessage` |
| 图片资源 | 25 张（17 PNG + 8 JPG），已压缩 |
| 功能清单 | 126 条：已实现 94、部分 12、占位 4、未开始 16 |
| 数据方式 | 本地存储，统一前缀 `xgj_`，无远程同步 |
| 主包体积 | 源码目录约 1.6MB，低于微信 2MB 限制 |

功能完成度按以下口径统计：

- **已实现**：页面、交互和本地数据闭环可用。
- **部分**：主流程可用，但缺少后端、系统能力或部分子功能。
- **占位**：有入口或页面，核心能力未完成。
- **未开始**：尚无对应页面或服务。

### 1.1 目标用户与典型场景

| 角色 | 主要场景 |
| --- | --- |
| 老师 / 班主任 | 发布作业、通知、打卡、收集与测验，批改提交，录入成绩，查看统计，管理班级成员 |
| 家长 / 学生 | 查看任务，提交作业，完成打卡，填写接龙/问卷/报名，查看成绩与回执 |
| 班委 / 家委 | 协助签到、值日、通讯录与分组等班级事务 |
| 学校管理员 | 全校发布、全校汇总导出、班级授权与新建、教职工考勤与请假审批 |

### 1.2 角色与权限

| 能力 | 老师 | 家长 / 学生 | 班委 / 家委 | 学校管理员 |
| --- | --- | --- | --- | --- |
| 发布任务 | ● | — | — | ●（全校） |
| 批改与统计 | ● | — | ○（部分查看） | ●（全校汇总） |
| 班级成员管理 | ● | — | ○ | ●（班级授权） |
| 提交 / 填写 | — | ● | ● | — |
| 消息与设置 | ● | ● | ● | ● |
| 教职工考勤 | — | — | — | ● |

> 说明：当前身份控制主要用于入口与页面展示，未做后端权限校验；同一台设备可通过身份切换进入不同角色视图。

---

## 二、技术架构

```text
Page（pages/*）
  ↓ 调用
Service（utils/services/*）
  ↓ 读写
storage.js（xgj_ 前缀）
  ↓
wx.setStorageSync / wx.getStorageSync
```

### 分层约定

- `pages/`：页面状态、交互与 WXML 渲染，不直接拼接存储 key（少量个人设置页除外）。
- `utils/services/`：业务规则、数据读写、统计与导出。
- `utils/format.js`：日期、文本、数字与 CSV 等格式化。
- `utils/nav.js`：底部 Tab 切换与登录态跳转辅助。
- `utils/qrcode.js`：本地演示二维码绘制。
- `utils/data.js`：首页功能卡与演示任务数据。
- `utils/config/ocr-config.js`：百度 OCR / 翻译密钥配置（可选）。
- `utils/identity-label.js`：身份名称与标签映射。

### 使用的微信能力

- 登录：`wx.login` 取 code 后本地留存，未接入 `code2session`。
- 媒体：`wx.chooseMedia`、`wx.chooseImage`、`RecorderManager`、`wx.previewImage`。
- 文件：`wx.chooseMessageFile`、`wx.getFileSystemManager`、`wx.openDocument`。
- 交互：`wx.showModal`、`wx.setClipboardData`、`wx.requestSubscribeMessage`。
- 绘图：Canvas 2D（手写签名、试卷擦除、演示二维码）。
- 可选网络：百度 OCR、百度翻译（未配置密钥时回落到本地模拟）。

### 运行环境与兼容性

| 项目 | 说明 |
| --- | --- |
| 基础库 | `project.config.json` 使用 `3.6.5`，建议不低于 `2.32.0` |
| 开发者工具 | 建议 2.02 及以上；需支持 `editor`、Canvas 2D 与 `wx.chooseMedia` |
| 屏幕适配 | 以手机竖屏 375px 为基准，统一使用 `rpx` |
| Node | 仅回归脚本使用，建议 Node 18+ |
| 网络 | 默认完全本地；OCR/翻译为可选网络能力 |
| 主包 | 低于 2MB，详见「预览上传说明」与「打包限制」 |

---

## 三、快速开始

1. 使用微信开发者工具导入项目根目录。
2. AppID 可使用自己的小程序 AppID；未配置时可用测试号预览。
3. 首次进入 `identity` 页选择身份并勾选隐私协议：
   - 老师：创建班级 → 发布任务 → 查看统计与批改。
   - 家长/学生：口令加入班级 → 查看任务 → 提交/填写。
   - 学校管理员：进入学校版，使用全校发布、汇总、班级授权与教职工考勤。

### 角色操作路径

**老师**

```text
identity 选择老师
→ class 创建/进入班级
→ publish 选择类型并发布
→ task 查看任务
→ detail 查看提交 / grade 批改
→ task-report 查看周报
```

**家长 / 学生**

```text
identity 选择家长·学生
→ join-class 输入口令申请入班
→ task 查看待办
→ detail 提交作业 / 打卡 / 填写收集
→ message 查看提醒
```

**学校管理员**

```text
identity 选择小管家学校版
→ school-version 选择职务并保存
→ school-classes 授权或新建班级
→ school-publish 全校发布
→ school-summary 汇总导出
→ school-attendance 教职工考勤
```

4. 可选：运行本地 Node 回归脚本（仅开发使用，不参与小程序上传）：

```bash
node tmp-27-test.js     # 接龙 / 问卷 / 投票 / 报名 / 填表
node tmp-216-test.js    # 消息与订阅设置
node tmp-217-test.js    # 学校版
```

脚本会输出 `COLLECT_MODULE_OK`、`MESSAGE_SETTINGS_OK`、`SCHOOL_MODULE_OK`。

### 预览上传说明

- `project.config.json` 已开启 `minified`、关闭 `uploadWithSourceMap`。
- `packOptions.ignore` 已排除 `README.md`、`docs/`、`tmp-*.js`、`.gitignore`。
- 若仍提示 `80051 source size exceed max limit 2MB`，先在开发者工具执行「清除缓存 → 全部清除」，再重新预览。
- 新增图片、音频、视频时注意主包体积，优先使用压缩后的资源或网络地址。

---

## 四、目录结构

```text
.
├─ app.js
├─ app.json                  # 109 个页面与 4 个 Tab 配置
├─ app.wxss
├─ project.config.json       # 压缩、SourceMap、上传排除配置
├─ sitemap.json
├─ README.md
├─ assets/                   # 25 张演示图片
├─ pages/                    # 109 个页面，每个页面含 js/wxml/wxss/json
├─ utils/
│  ├─ data.js                # 首页功能卡与演示数据
│  ├─ format.js              # 日期 / 文本 / CSV 工具
│  ├─ nav.js                 # Tab 与登录跳转
│  ├─ qrcode.js              # 本地二维码
│  ├─ identity-label.js
│  ├─ config/
│  │  └─ ocr-config.js       # 百度 OCR / 翻译密钥
│  └─ services/              # 37 个业务服务
└─ tmp-*.js                  # 本地回归脚本（不参与上传）
```

---

## 五、页面地图（109 页）

| 模块 | 数量 | 页面 |
| --- | --- | --- |
| 身份与登录 | 4 | `identity`、`school-version`、`identity-switch`、`wechat-auth` |
| 学校版 | 4 | `school-publish`、`school-summary`、`school-classes`、`school-attendance` |
| 班级 | 16 | `class`、`class-detail`、`join-class`、`join-role`、`join-info`、`create-class`、`create-class-form`、`pick-school`、`teach-range`、`class-manage`、`class-import`、`class-contacts`、`class-signature`、`class-checkin`、`class-group`、`class-qr` |
| 主框架 | 6 | `home`、`discover`、`mine`、`message`、`search`、`module-center` |
| 教学任务 | 20 | `task`、`publish`、`task-drafts`、`task-report`、`template-library`、`homework-scene`、`homework-showcase`、`annotation`、`notice-receipt`、`checkin`、`checkin-stats`、`exam-bank`、`exam-take`、`exam-stats`、`score-entry`、`score-report`、`reading-practice`、`feature`、`detail`、`grade` |
| 接龙与收集 | 4 | `collect`、`collect-create`、`collect-fill`、`collect-stats` |
| 家庭与学生 | 2 | `family`、`student-profile` |
| 班级工具 | 6 | `leave`、`growth`、`timetable`、`ledger`、`duty`、`drive` |
| 发现与工具 | 18 | `tool`、`mental-check`、`mental-check-result`、`mental-check-wrong`、`mental-check-guide`、`photo-ocr`、`photo-ocr-result`、`photo-translate`、`photo-translate-result`、`exam-erase`、`exam-erase-result`、`essay-review`、`essay-review-result`、`math-study`、`math-practice`、`math-result`、`math-study-wrong`、`coupon` |
| 打印服务 | 13 | `print-orders`、`cloud-print`、`print-list`、`upload-local`、`upload-image`、`upload-netdisk`、`preview`、`print-settings`、`batch-settings`、`pay`、`address`、`order-detail`、`refund` |
| 个人中心与消息 | 16 | `personal`、`profile-detail`、`settings`、`reminder-settings`、`visibility-settings`、`account-management`、`recycle`、`help`、`service`、`feedback`、`filing`、`app-guide`、`privacy`、`message-detail`、`subscription-settings`、`widget-guide` |
| **合计** | **109** | 已与 `app.json` 注册页面逐项核对 |

---

## 六、功能清单

### 2.1 账号与身份

对应页面/服务：`identity`、`school-version`、`identity-switch`、`wechat-auth`、`utils/services/auth.js`、`utils/services/user.js`、`utils/services/identity-book.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 微信一键登录（code2session，无注册） | P0 | 部分（`auth.ensureLogin()` 调 `wx.login` 取 code 并本地留存，token 本地生成；换票与 openid 需后端） |
| 身份选择：老师 / 家长·学生 / 班委·家委 | P0 | 已实现（`identity` 页身份卡，首次使用需勾选隐私协议） |
| 身份选择：学校管理员 | P0 | 已实现（`school-version` 页可选择校长/副校长/教导主任/年级主任/后勤主任等职务，保存为学校管理员身份并支持切换） |
| 一人多身份（可切换） | P0 | 已实现（`identity-switch` 管理身份簿，`user.js` 读写当前身份） |
| 一人多班级（当前班级切换） | P0 | 已实现（`myClasses` 存列表，`currentClassId` 记当前班级，班级页可切换） |
| 一个孩子多个家长绑定 | P0 | 部分（`family` 页按 userId 隔离绑定、展示家长列表，分享邀请后可在 `student-profile?bind=` 绑定同一档案） |
| 一个家长多个孩子 | P0 | 部分（档案页可切换/新增孩子，作业详情提交前可选「为哪个孩子提交」） |
| 学生档案（姓名、学号、头像、座位号） | P0 | 已实现（头像转存本地，学号/座位号/关系可编辑，支持解除绑定） |
| 注销账号、隐私保护指引 | P0 | 部分（`account-management` 二次确认后清空本机 `xgj_` 缓存并回身份页；`privacy` 记录同意时间并跳官方指引） |
| 手机号绑定 / 换绑 | P1 | 部分（本地校验 11 位手机号后保存，支持换绑/解绑，无短信校验与后端手机号解密） |

### 2.2 班级管理

对应页面/服务：`join-class`、`create-class`、`create-class-form`、`class-manage`、`class-import`、`class-contacts`、`class-signature`、`class-checkin`、`class-group`、`class-qr`、`class-detail`、`leave`、`utils/services/class.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 创建班级（名称、学校、年级、学科） | P0 | 已实现（写入 `myClasses` 并设为当前班级） |
| 邀请码 / 二维码 / 分享加入 + 老师审核 | P0 | 已实现（口令查找 → 申请 → 审核 → 自动入班；分享带 `code` 直达，`class-qr` 为本地演示二维码，真实小程序码需后端） |
| 成员列表（按角色、学号排序，显示家长绑定） | P0 | 已实现（演示名册 + 审核通过的家长，按学号/姓名排序，显示角色、家长绑定与小组） |
| 家委会 / 班长 / 课代表设置 | P1 | 已实现（管理页点成员角色标签即可设置，数据落 `classRoles:`） |
| 管理员转让、解散班级 | P1 | 已实现（二次确认转让同步班级资料，解散清理全部本班缓存） |
| 学生名单 Excel 导入 / 批量添加 | P1 | 已实现（`class-import` 支持 Excel 复制粘贴、CSV/TXT 选文件，按姓名+学号去重） |
| 班级通讯录 | P1 | 已实现（`class-contacts` 展示成员关系与手机号，支持复制/拨打） |
| 家长签（手写签名 + 导出） | P1 | 已实现（`class-signature` Canvas 手写、保存、预览、删除与导出相册） |
| 签到 / 快速登记 / 填表统计 | P1 | 已实现（`class-checkin` 登记已到/请假/未到并汇总；可查看打卡与问卷任务入口） |
| 小组分组、按组统计 | P2 | 已实现（`class-group` 建组/选人/删组，按任务提交计算组内完成率） |
| 请假管理（申请 → 签名 → 审批 → 销假） | P2 | 已实现（`leave` 页家长手写签名后提交，老师审批/驳回/销假，申请人可撤回，数据落 `leaveRequests`） |

### 2.3 任务通用能力

对应页面/服务：`publish`、`task`、`task-drafts`、`task-report`、`detail`、`grade`、`template-library`、`feature`、`recycle`、`home`、`utils/services/task.js`、`utils/services/message.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 统一发布入口，先选类型再出表单 | P0 | 已实现（`publish` 支持作业/通知/打卡/问卷/成绩/测验，调用 `taskService.create` 落库） |
| 发布对象：全班 / 部分学生 / 多班级 / 全校 | P0 | 已实现（`publish` 可选四种范围，部分学生按姓名指定且家长侧按名单过滤；多班级/全校范围写入任务字段，真实批量下发需后端） |
| 内容类型：富文本、图片、视频、语音、文件、链接 | P0 | 已实现（通知类型使用 `editor` 富文本，其他类型为多行文本；支持图片、视频、语音、文件与链接附件） |
| 一键分享到微信群 | P0 | 已实现（`publish` 与 `detail` 接入 `onShareAppMessage`，分享卡片直达任务详情） |
| 发布后订阅消息推送 | P0 | 部分（发布后写入本地站内消息并提示未读；微信订阅消息真实下发需后端模板与用户授权） |
| 统计下钻：完成率 → 名单 → 单个学生 | P0 | 已实现（`detail` 完成率 → 提交名单 → 查看内容与评语，`grade` 可逐份批改） |
| 截止时间、定时发布、草稿箱 | P1 | 已实现（`task-drafts` 管理草稿与定时任务，可编辑、立即发布、删除） |
| 是否需提交、是否允许补交/修改 | P1 | 已实现（`publish` 开关写入任务，提交服务按截止与补交/改稿开关校验） |
| 参考答案 | P1 | 已实现（`publish` 可填写，学生提交后或老师可在 `detail` 查看） |
| 模板库（阅读打卡、背诵、听写、通知模板） | P1 | 已实现（`template-library` 提供四类模板，点击带入发布表单；首页「查看更多」直达） |
| 首页「学科常用 / 班级常用 / 热门模板 / 热门功能」 | P1 | 已实现（`home` 四区） |
| 一键提醒未完成家长 | P1 | 已实现（`task` 管理菜单与 `detail` 按钮列出未完成名单并记录提醒时间） |
| 导出 Excel / 导出签名文件 | P1 | 已实现（CSV 明细可粘贴到 Excel 或打开文件，批改页可批量预览签名图片） |
| 置顶、编辑、撤回、删除 | P1 | 已实现（`task` 管理菜单支持置顶/取消、编辑、撤回、删除，删除进回收站） |
| 作业周报 | P2 | 已实现（`task-report` 汇总近 7 天任务、提交、批改与优秀，并支持单任务导出） |
| 回收站（按类型筛选、恢复） | P2 | 已实现（`recycle` 按类型筛选、恢复和彻底删除任务，数据落 `tasks` 删除标记） |

### 2.4 作业

对应页面：`publish`、`homework-scene`、`task`、`detail`、`grade`、`annotation`、`homework-showcase`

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

对应页面/服务：`publish`、`detail`、`notice-receipt`、`template-library`、`utils/services/notice.js`、`utils/services/task.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 发布通知（模板 + 富文本） | P0 | 已实现（`publish` 通知类型使用 `editor` 富文本编辑，模板库新增放假/家长会/安全提醒模板） |
| 已读 / 未读名单 | P0 | 已实现（`detail` 按班级名册减回执计算已确认/未读，展示未读名单与回执时间） |
| 家长确认回执 + 家长签 | P1 | 已实现（`notice-receipt` 手写签名后提交回执，教师侧可查看签名图片） |
| 一键提醒未读 | P1 | 已实现（详情页按未读名单提醒，并记录提醒次数与时间） |
| 评论、点赞 | P2 | 已实现（`notice.js` 本地保存评论与点赞，详情页可发送评论、切换点赞） |

### 2.6 打卡

对应页面/服务：`publish`、`checkin`、`checkin-stats`、`detail`、`utils/services/checkin.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 每日打卡 / 固定周期交作业 | P0 | 已实现（`checkin` 页面按开始/结束日期持续打卡，任务列表显示今日待打卡/已打卡） |
| 打卡模式：每天 / 每周 / 指定日期 | P0 | 已实现（发布页可选每天、每周选星期、指定多个日期） |
| 提交：图片、文字、语音、视频 | P0 | 已实现（打卡页支持文字、图片、视频、录音） |
| 打卡主题、打卡小任务 | P1 | 已实现（发布页填写主题与小任务清单，打卡时勾选完成项） |
| 日历视图、连续天数、补卡 | P1 | 已实现（月历标记已打卡/漏卡/今天/非打卡日，统计连续天数，过期日期可补卡） |
| 打卡统计、导出 Excel | P1 | 已实现（`checkin-stats` 按学生统计完成率、连续天数、补卡次数并导出 CSV） |
| 填表式打卡 | P1 | 已实现（发布页按「名称,类型,选项」配置文本/数字/单选/多选/评分字段，打卡时动态渲染） |

### 2.7 接龙 / 问卷 / 填表 / 投票

对应页面/服务：`collect`、`collect-create`、`collect-fill`、`collect-stats`、`utils/services/collect.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 接龙（报名接龙、信息接龙） | P1 | 已实现（自定义表单项，家长逐条接龙，列表按提交顺序展示） |
| 问卷（单选、多选、填空、评分、传图） | P1 | 已实现（`collect-create` 可视化题目编辑、必填与排序，`collect-fill` 按题型渲染） |
| 投票 | P1 | 已实现（单选/多选，结果按选项计数并显示占比） |
| 活动报名（名额限制、自动查重） | P1 | 已实现（按学生去重，名额满后拒绝新报名） |
| 填表收集（表单项可命名、可排序） | P1 | 已实现（文本、数字、手机号、图片、评分、单选、多选，支持上下移动） |
| 结果汇总、导出 Excel | P1 | 已实现（逐题统计、投票占比、名单表格，CSV 导出或复制到 Excel） |
| 信息核查（Excel 导入 → 家长确认 → 汇总） | P2 | 部分（填表收集与 CSV 导出已通，Excel 导入与逐项确认需后端） |

### 2.8 在线测验 / 答题卡

对应页面/服务：`exam-bank`、`exam-take`、`exam-stats`、`publish`、`detail`、`utils/services/exam.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 答题卡（选择题自动判分） | P2 | 已实现（`exam-take` 支持单选/多选/判断/填空自动判分，交卷后即时出分） |
| 在线测验（限时、答案解析） | P2 | 已实现（按试卷时长倒计时，时间到自动交卷，结果页展示答案与解析） |
| 共享题库、组卷 | P2 | 已实现（`exam-bank` 预置题库可新增题目，勾选题目生成试卷并带去发布） |
| 测验记录与统计 | P2 | 已实现（`exam-stats` 展示平均分、最高/最低、逐题正确率与答题记录） |
| 主观题人工批改 | P2 | 已实现（`exam-stats` 展开学生主观题逐题给分与评语，重新合分） |

### 2.9 成绩

对应页面/服务：`score-entry`、`score-report`、`publish`、`detail`、`utils/services/score.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 私密发布（家长只能看自己孩子） | P0 | 已实现（`detail` 成绩任务只按当前孩子读取 `score.getMy`，家长看不到其他学生；教师侧可见全部） |
| 成绩录入：手动 / Excel 导入 | P1 | 已实现（`score-entry` 逐人录入，支持粘贴 Excel 文本或选择 CSV/TXT 解析） |
| 成绩单（各科、总分、排名） | P1 | 已实现（`score-report` 聚合多次成绩，展示各科分数、总分与排名） |
| 成绩分析（平均分、优良率、趋势） | P1 | 已实现（平均/最高/最低、优良率、及格率、分数段与多次考试趋势） |
| 教师评语 | P1 | 已实现（录入页逐人填写评语，成绩单与家长侧可见） |
| 成绩导出、多次考试对比 | P1 | 已实现（导出班级成绩单或单次明细 CSV，趋势区对比多次考试平均分） |

### 2.10 跟读 / 听写

对应页面/服务：`reading-practice`、`feature`、`utils/services/reading.js`、`utils/services/ocr.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 跟读（文字或拍照生成内容） | P2 | 已实现（`reading-practice` 支持粘贴文字或拍照 OCR 生成逐句跟读内容，OCR 未配置时提示手动粘贴） |
| 听写（智能生成、自定义词表） | P2 | 已实现（内置语文/英语单元词表随机生成，也支持自定义词表与词数） |
| 录音提交、逐句对比 | P2 | 已实现（逐句录音/重录/播放，按已录句数计分提交；听写逐词自动判分对比） |
| 课前听、听口练习、单元卷 | P2 | 已实现（课前听支持选择课文音频播放，听口练习按提示逐题录音，单元卷按单元词表生成听写） |

### 2.11 网盘 / 相册 / 资源

对应页面/服务：`drive`、`utils/services/drive.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 班级网盘（文件夹、上传、下载、分享） | P1 | 占位（`drive` 页「文件」区可添加本地文件、预览与删除，数据落 `driveFiles`；无真实存储、文件夹与分享） |
| 班级相册 | P1 | 部分（`drive` 页「相册」区可添加图片、预览、删除，本地模拟；视频未接） |
| 群资源共享、附件上传下载 | P1 | 占位（仅本地记录） |
| 音乐相册 | P2 | 未开始 |
| 学习资料 1v1 分发 | P2 | 未开始 |

### 2.12 红花 / 积分 / 成长记录

对应页面/服务：`growth`、`utils/services/growth.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 红花奖励（选学生、写理由、发数量） | P1 | 未开始 |
| 排行榜（个人榜 / 小组榜） | P1 | 未开始 |
| 红花统计 | P1 | 未开始 |
| 电子奖状（模板、批量生成、下载） | P1 | 未开始 |
| 课堂表现点评 | P1 | 未开始 |
| 成长记录时间轴 | P2 | 部分（`growth` 页按学生添加记录、按类型筛选并生成成长报告；红花/积分未并入） |
| 成长宠物 | P2 | 未开始 |

### 2.13 课程表 / 班级工具

对应页面/服务：`timetable`、`utils/services/timetable.js`、`duty`、`utils/services/duty.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 课程表（周课表、单双周） | P1 | 部分（`timetable` 页按天/节次点选设置与删除课程；单双周未做） |
| 课程日历、上课提醒 | P2 | 未开始 |
| 班级倒计时 | P2 | 未开始 |
| 食谱发布、绘本发布 | P2 | 未开始 |

### 2.14 缴费 / 收款

对应页面/服务：`ledger`、`utils/services/finance.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 收班费（费用项目、金额、截止） | P2 | 部分（`ledger` 记账本：老师添加费用项与金额，家长端勾选已交，数据落 `financeLedger`，无在线支付） |
| 收款登记 | P2 | 部分（按学生标记已交/未交并汇总金额；无截止提醒与导出） |
| 退款、活动报名费、对账导出 | P2 | 未开始 |

### 2.15 工具箱（发现页）

对应页面/服务：`tool`、`feature`、`mental-check*`、`photo-ocr*`、`photo-translate*`、`exam-erase*`、`essay-review*`、`math-*`、`coupon`、`utils/services/calc-check.js`、`utils/services/ocr.js`、`utils/services/translate.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 点兵点将（随机点名） | P1 | 占位（`feature` 页有「随机点名」入口，点击提示「页面待细化」） |
| 数学自主学 | P2 | 已实现（本地出题、判题、记录与错题集） |
| 0 元优惠券 | P2 | 已实现（本地模拟领券，每日重置） |
| 试卷擦除 | P2 | 已实现（Canvas 手动擦除 + 本地记录） |
| 作文批改 | P2 | 已实现（本地模拟批改，接口封装在 `essay-review.js`） |
| 口算检查助手（拍照检测） | P2 | 已实现（双入口：学生版 `mental-check` 本地模拟识别；非学生版 `tool` 走 `calc-check.js` 本地判题） |
| 拍照识字 | P2 | 已实现（双入口：学生版 `photo-ocr` 本地模拟识别；非学生版 `tool` 可接百度 OCR 或微信服务市场） |
| 拍照翻译 | P2 | 已实现（双入口：学生版 `photo-translate` 本地模拟翻译；非学生版 `tool` 走 `translate.js`） |
| 免费课件教案 | P2 | 未开始 |
| 云打印 | P2 | 占位（13 个页面覆盖上传 → 预览 → 设置 → 下单 → 支付 → 退款全流程 UI，计价规则在 `print-price.js`，无真实供应链） |

### 2.16 消息与设置

对应页面/服务：`message`、`message-detail`、`subscription-settings`、`settings`、`reminder-settings`、`visibility-settings`、`personal`、`account-management`、`recycle`、`help`、`service`、`feedback`、`print-orders`、`app-guide`、`filing`、`widget-guide`、`utils/services/message.js`、`utils/services/subscription.js`、`utils/services/cache.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 订阅消息推送 | P0 | 已实现（`subscription-settings` 调用客户端订阅授权，支持四类提醒开关、测试推送与站内消息；真实微信下发需后端模板） |
| 消息中心（作业 / 通知 / 系统 + 未读角标） | P0 | 已实现（分类筛选、未读计数、全部已读、详情已读回写，并在「我的」Tab 同步未读角标） |
| 一键提醒 | P1 | 已实现（作业/通知/打卡在详情与任务管理按未完成/未读名单提醒，并记录提醒时间） |
| 个人信息、微信授权、消息提醒、可见性及可批改设置 | P1 | 已实现（本地开关并持久化） |
| 缓存清理、回收站、帮助中心、客服、反馈 | P1 | 已实现（临时缓存统计与清理、回收站恢复、帮助问答、客服二维码、反馈本地保存） |
| 打印订单、添加到我的小程序、推荐给老师、备案公示 | P2 | 已实现（打印订单列表、添加引导、分享引导、备案公示页） |
| 桌面小组件 | P2 | 已实现（`widget-guide` 提供桌面快捷入口、提醒偏好与添加指引；系统级卡片受微信/系统能力限制） |

### 2.17 学校版（独立产品线）

对应页面/服务：`school-version`、`school-publish`、`school-summary`、`school-classes`、`school-attendance`、`utils/services/school.js`

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 校级管理员角色 | P2 | 已实现（职务选择、隐私同意、身份保存与切换） |
| 全校一键发布 | P2 | 已实现（`school-publish` 选择通知/作业/打卡，一次发送到全部已授权班级，按班级生成任务并写入站内消息） |
| 全校数据汇总导出 | P2 | 已实现（`school-summary` 汇总班级、学生、任务、提交与今日考勤，导出 CSV 或复制到 Excel） |
| 授权已有班级 / 新建班级 | P2 | 已实现（`school-classes` 可接入「我的班级」、取消授权，并支持新建班级后自动授权） |
| 教职工请假与考勤 | P2 | 已实现（`school-attendance` 提供签到/签退、添加教职工、请假申请与审批） |

### 2.18 多端

| 功能 | 优先级 | 状态 |
| --- | --- | --- |
| 微信小程序（主入口） | P0 | 已实现（本项目） |
| 电脑网页版 | P1 | 未开始 |
| 手机 / 平板 / 电脑自适应 | P1 | 未开始（当前以手机竖屏为基准） |
| iOS / Android App | P2 | 未开始 |

### 状态统计

| 状态 | 数量 |
| --- | --- |
| 已实现 | 94 |
| 部分 | 12 |
| 占位 | 4 |
| 未开始 | 16 |
| **合计** | **126** |

---

## 七、核心业务流程与状态

### 7.1 任务：发布 → 提交 → 批改

```text
publish 填写表单
→ taskService.create() 写入 tasks（open / scheduled / draft）
→ 家长 detail 读取任务并按 targets 过滤
→ taskService.submit() 写入 submissions（submitted）
→ 老师 grade() 批改（graded）或打回（returned）
→ 学生重交后变为 corrected
```

关键规则：

- `status !== 'open'` 时禁止提交；定时任务由 `scheduledAt` 转为 `open`。
- 截止后是否可交由 `allowLate` 控制；是否可改由 `allowEdit` 控制。
- 打回后允许重交，状态置为 `corrected`，并清空原评分与评语。
- `scope` 支持 `all / part / multi / school`，家长侧按 `targets` 名单过滤。

### 7.2 收集：创建 → 填写 → 汇总

```text
collect-create 配置题目 / 表单项
→ taskService.create({ type: 'survey', collect })
→ collect-fill 按 kind 渲染并校验
→ collect.submit() 写入 collectResponses
→ collect-stats 统计、提醒与 CSV 导出
```

关键规则：

- 所有收集按 `studentId`（缺省用 `studentName`）去重。
- `allowEdit=false` 时禁止重复提交；开启后可覆盖原记录。
- 活动报名在 `limit > 0` 时校验剩余名额。
- 手机号字段校验 11 位；必填项为空时拒绝提交。
- 投票按选项计数并计算占比，问卷按题型分别统计。

### 7.3 消息与订阅

```text
publish / school.publish / collect-create
→ messageService.add() 写入 messages
→ message 列表与未读数
→ mine Tab 角标
→ 详情已读回写 / 全部已读
```

- `subscription` 只保存本地提醒偏好与客户端授权结果。
- 真实微信订阅消息需要后端模板、用户授权与发送接口。

### 7.4 学校版发布

```text
school-publish
→ school.publish()
→ 为每个已授权班级各建一条 scope='school' 任务
→ 写入 schoolPublishBatches
→ 记录站内消息
```

- 全校汇总按已授权班级统计学生数、任务数、提交数与完成率。
- 今日考勤来自 `schoolAttendance`，请假来自 `schoolStaffLeave`。

### 7.5 状态枚举

| 对象 | 状态 | 含义 |
| --- | --- | --- |
| 任务 | `draft` | 草稿，未发布 |
| 任务 | `scheduled` | 定时待发布 |
| 任务 | `open` | 进行中，可提交 |
| 任务 | `closed` | 已截止 |
| 任务 | `withdrawn` | 已撤回 |
| 提交 | `submitted` | 已提交待批 |
| 提交 | `graded` | 已批改 |
| 提交 | `returned` | 已打回 |
| 提交 | `corrected` | 已订正重交 |
| 请假 | `pending` | 待审批 |
| 请假 | `approved` | 已通过 |
| 请假 | `rejected` | 已驳回 |
| 请假 | `withdrawn` | 申请人已撤回 |
| 请假 | `canceled` | 已销假 |

---

## 八、数据与服务层

### 服务分类（37 个）

| 分类 | 服务 |
| --- | --- |
| 存储与基础 | `storage`、`cache`、`user`、`auth`、`identity-book`、`student`、`class`、`teaching` |
| 任务与内容 | `task`、`tasks`（旧版兼容，搜索页使用）、`notice`、`checkin`、`collect`、`exam`、`score`、`reading` |
| 班级工具 | `leave`、`growth`、`timetable`、`finance`、`duty`、`drive`、`school` |
| 打印 | `print-cart`、`print-price` |
| 消息与订阅 | `message`、`subscription` |
| 识别与练习 | `ocr`、`ocr-baidu`、`translate`、`photo-text`、`calc-check`、`essay-review`、`exam-erase`、`mental-math`、`math-study` |
| 其他 | `coupon` |

### 核心服务 API 速查

| 服务 | 常用方法 | 说明 |
| --- | --- | --- |
| `storage` | `read`、`write`、`remove`、`clearAll` | 统一加 `xgj_` 前缀的本地存储 |
| `task` | `create`、`getTask`、`listTasks`、`submit`、`grade`、`stats`、`exportSubmissions` | 任务、提交、批改与统计导出 |
| `collect` | `submit`、`stats`、`exportCsv`、`listCollectTasks`、`myResponse` | 五类收集的提交、统计与导出 |
| `class` | `createClass`、`getMembers`、`requestJoin`、`approveRequest`、`setStudentRole` | 班级、成员、入班审核与角色 |
| `school` | `publish`、`summary`、`exportSummary`、`punch`、`applyStaffLeave`、`decideStaffLeave` | 学校版发布、汇总、考勤与请假 |
| `message` | `add`、`list`、`markRead`、`markAll`、`unreadCount`、`syncTabBadge` | 站内消息与 Tab 未读角标 |
| `checkin` | `save`、`calendar`、`streak`、`stats`、`exportCsv` | 打卡记录、日历、连续天数与统计 |
| `exam` | `start`、`submit`、`gradeSubjective`、`stats`、`listRecords` | 测验作答、主观题批改与统计 |
| `score` | `saveScores`、`report`、`analysis`、`trend`、`exportReportCsv` | 成绩录入、成绩单、分析与导出 |
| `reading` | `generateWords`、`checkDictation`、`saveRecord`、`listRecords` | 跟读/听写内容生成与记录 |

> 详细导出方法见各服务文件末尾的 `module.exports`。

### 数据结构示例

**任务 task**

```json
{
  "id": "task-1764600000000-123",
  "classId": "c-1764500000000",
  "type": "homework",
  "title": "数学练习册第 32 页",
  "content": "完成第 1—8 题",
  "subject": "数学",
  "deadline": "2026-12-05 20:00",
  "scope": "all",
  "targets": [],
  "attachments": [],
  "needSubmit": true,
  "allowLate": false,
  "allowEdit": true,
  "status": "open",
  "pinned": false,
  "deleted": false,
  "collect": null,
  "createdAt": 1764600000000
}
```

**提交 submission**

```json
{
  "id": "sub-1764600000000-123",
  "taskId": "task-1764600000000-123",
  "studentId": "s-1",
  "studentName": "李明",
  "content": "已完成",
  "images": ["wxfile://..."],
  "videos": [],
  "audios": [],
  "files": [],
  "signature": "",
  "status": "submitted",
  "score": null,
  "comment": "",
  "isExcellent": false,
  "submittedAt": 1764600000000
}
```

**收集记录 collectResponse**

```json
{
  "id": "cr-1764600000000-123",
  "taskId": "task-1764600000000-123",
  "studentId": "s-1",
  "studentName": "李明",
  "answers": { "q1": "参加", "q2": ["徒步"], "q4": 5 },
  "fields": {},
  "createdAt": 1764600000000,
  "updatedAt": 1764600000000
}
```

### 内置演示数据

首次打开部分页面会自动写入种子数据，便于直接体验：

| 数据 | 内容 |
| --- | --- |
| 演示班级 | `demo-1`「三年级1班」，王老师，成员含李明、张浩及三位家长 |
| 消息 | 欢迎消息与系统通知种子，用于展示未读角标 |
| 学校版 | 4 个班级（2 个已授权）与 5 名教职工 |
| 请假 | 3 条示例申请，覆盖待审批、已通过、已驳回 |
| 题库 | 预置单选、多选、判断、填空与主观题，可直接组卷 |

种子数据只在对应 key 不存在时写入，删除对应 `xgj_` key 后会重新生成。

### 主要缓存 key

所有 key 由 `utils/services/storage.js` 自动加 `xgj_` 前缀。

| 分组 | key | 说明 |
| --- | --- | --- |
| 身份账号 | `identity`、`identityList`、`uid`、`token`、`loginCode`、`loginAt`、`privacyAgreed` | 当前身份、身份簿、本地登录态、隐私同意 |
| 个人设置 | `phone`、`phoneVisible`、`profilePhone`、`feedbackList` | 手机号、可见性、反馈记录 |
| 学生家庭 | `students`、`bindings`、`currentStudent` | 学生档案、家长绑定、当前孩子 |
| 班级 | `joinedClass`、`myClasses`、`currentClassId`、`classInfo:`、`classMembers:`、`classRoles:`、`classGroups:`、`classSignatures:`、`classCheckins:`、`joinRequests:`、`myJoinRequest:`、`removedMembers:`、`teachRange` | 班级资料、成员、角色、分组、签名、签到、申请与任教范围 |
| 任务内容 | `tasks`、`submissions`、`collectResponses`、`notice_interactions`、`checkin_records`、`exam_questions`、`exam_papers`、`exam_sessions`、`score_records`、`reading_records`、`leaveRequests` | 任务、提交、收集、通知互动、打卡、测验、成绩、跟读、请假 |
| 班级工具 | `growthRecords`、`timetable`、`financeLedger`、`dutyRoster`、`driveFiles` | 成长记录、课表、记账、值日、网盘 |
| 学校版 | `schoolClasses`、`schoolPublishBatches`、`schoolStaff`、`schoolAttendance`、`schoolStaffLeave` | 学校班级、发布批次、教职工、考勤、请假 |
| 打印 | `printOrders`、`printCart`、`printAddress`、`printDraft` | 订单、购物车、地址、草稿 |
| 消息订阅 | `messages`、`messagesSeeded`、`subscription` | 站内消息、种子标记、订阅偏好 |
| 工具历史 | `coupon_claim_v1`、`essay_review_history_v1`、`exam_erase_history_v1`、`math_study_history_v1`、`math_study_wrong_v1`、`mental_math_history_v1`、`mental_math_wrong_v1`、`photo_text_history_v1` | 优惠券与各工具的历史/错题 |
| 临时数据 | `searchHistory`、`moduleRecords_`、`widgetPrefs`、`recentTools` | 搜索、模块访问、桌面偏好、最近使用 |

### 测试脚本

| 脚本 | 覆盖范围 | 预期输出 |
| --- | --- | --- |
| `tmp-27-test.js` | 接龙、问卷、投票、报名名额、填表、统计与导出 | `COLLECT_MODULE_OK` |
| `tmp-216-test.js` | 订阅开关、测试推送、消息未读 | `MESSAGE_SETTINGS_OK` |
| `tmp-217-test.js` | 学校班级授权、全校发布、汇总、考勤、请假 | `SCHOOL_MODULE_OK` |

脚本通过 Node 模拟 `wx`、`Page`、`getApp`，直接调用页面方法，不需要开发者工具。

### 人工验收路径

| 模块 | 操作路径 | 预期结果 |
| --- | --- | --- |
| 身份 | `identity` → 选择老师 | 进入首页，身份持久化 |
| 班级 | `class` → 创建班级 → `class-manage` | 班级写入列表，成员与角色可管理 |
| 作业 | `publish` 选作业 → `detail` 提交 → `grade` 批改 | 状态从 submitted → graded，统计更新 |
| 通知 | `publish` 选通知 → `notice-receipt` 签名 | 已读名单与签名回执可查看 |
| 打卡 | `publish` 选打卡 → `checkin` → `checkin-stats` | 日历、连续天数与 CSV 正常 |
| 收集 | `collect-create` → `collect-fill` → `collect-stats` | 提交去重，统计与导出正常 |
| 测验 | `exam-bank` 组卷 → `publish` → `exam-take` → `exam-stats` | 自动判分，主观题可批改 |
| 成绩 | `score-entry` 录入 → `score-report` | 家长仅见自己孩子，分析正常 |
| 跟读 | `feature` → `reading-practice` | 跟读/听写可录音、判分、保存 |
| 消息 | `message` → `subscription-settings` | 未读角标、订阅开关、测试推送正常 |
| 学校版 | `school-version` → `school-publish` → `school-summary` | 多班级生成任务，汇总含考勤 |
| 工具 | `tool` → 口算/识字/翻译/擦除 | 本地模拟流程可完整走通 |

---

## 九、开发约定

1. 新增页面必须在 `app.json` 注册，并补齐 `.js`、`.wxml`、`.wxss`、`.json` 四个文件。
2. 业务逻辑优先放入 `utils/services/`，页面只保留状态与事件处理。
3. 所有持久化统一走 `utils/services/storage.js`，不要直接拼接 `xgj_` 前缀。
4. 日期、CSV、文本截断等通用逻辑优先复用 `utils/format.js`。
5. 状态文案统一使用「已实现 / 部分 / 占位 / 未开始」，完成功能时同步更新本文档。
6. 新增媒体资源前先评估主包体积；大图先压缩，非运行文件放进 `packOptions.ignore`。
7. 只有真正可分享的页面才接入 `onShareAppMessage`，分享路径需能被未登录用户打开。
8. 修改核心服务后运行对应 `tmp-*.js` 回归脚本。

### 新增功能检查清单

- [ ] 页面已注册到 `app.json`，`.js`、`.wxml`、`.wxss`、`.json` 齐全。
- [ ] 业务逻辑落在 `utils/services/`，页面只处理状态与事件。
- [ ] 新存储 key 有明确语义，统一通过 `storage` 读写。
- [ ] 空数据、加载中、失败与无权限场景有对应 UI。
- [ ] 需要分享的页面已接 `onShareAppMessage`，路径可独立打开。
- [ ] 家长侧按 `targets`、`studentId` 等条件过滤，避免越权展示。
- [ ] 新增媒体资源已压缩，主包仍低于 2MB。
- [ ] 已补充或更新功能表、状态统计与版本记录。
- [ ] 相关 `tmp-*.js` 回归通过，`read_lints` 无新增问题。

---

## 十、已知限制

### 10.1 依赖后端或平台

- 微信登录只拿到 code，`code2session`、openid、手机号解密均未接入。
- 订阅消息只完成客户端授权与本地消息，真实模板下发需要后端。
- 支付、退款、云打印供应链、真实文件存储与分享链接未接入。
- Excel 导入仅支持粘贴文本或本地 CSV/TXT，未做服务端解析。
- 多班级、全校范围的真实下发与跨设备同步需要后端。

### 10.2 本地数据限制

- 所有数据保存在本机缓存，清除缓存、卸载、换设备都会丢失。
- 无账号体系与权限校验，同一台设备切换身份不会隔离全部数据。
- 演示班级、成员、题库等为本地种子数据。

### 10.3 功能限制

- 班级网盘、云打印为本地演示流程，无真实存储与订单。
- 课程表不支持单双周、课程日历与上课提醒。
- 红花奖励、排行榜、电子奖状、课堂点评尚未开始。
- 缴费仅本地记账，无在线支付、截止提醒与对账导出。
- 随机点名仍为入口占位，免费课件教案未开始。
- 桌面小组件仅提供添加指引，系统级卡片受微信/系统能力限制。
- 富文本仅通知类型使用 `editor`，其他正文为多行文本。
- 语音提交通过选择本地音频文件，非长按录音。
- OCR、翻译需在 `utils/config/ocr-config.js` 配置密钥，否则使用本地模拟。

### 10.4 打包限制

- 主包上限 2MB，当前源码约 1.6MB。
- `README.md`、`docs/`、`tmp-*.js` 已从上传包排除。
- 继续新增图片、音频、视频时需先压缩，避免再次触发 `80051`。

### 10.5 常见问题

**预览时报 `80051 source size exceed max limit 2MB`**

1. 开发者工具执行「清除缓存 → 全部清除」。
2. 确认 `project.config.json` 中 `minified` 为 `true`、`uploadWithSourceMap` 为 `false`。
3. 确认 `packOptions.ignore` 仍包含 README、docs 与 `tmp-*.js`。
4. 检查是否新增了大图或音频，先压缩再上传。

**改了代码但页面数据没变化**

- 本地数据可能命中了旧缓存，清除缓存后重新进入。
- 若只想重置业务数据，可在 `account-management` 执行注销，或手动删除对应 `xgj_` key。

**分享卡片打开后找不到任务**

- 分享路径需要带 `id`，例如 `/pages/detail/detail?id=task-xxx`。
- 接收方需要能读取到本机对应的任务数据；本地存储不会跨设备同步。

**订阅开关打开了，但收不到微信通知**

- 客户端只完成授权与本地偏好保存，真实下发依赖后端模板与发送接口。

**OCR / 翻译一直返回模拟结果**

- 在 `utils/config/ocr-config.js` 填入百度 OCR 的 API Key / Secret Key。
- 未配置或网络失败时，服务会回落到本地模拟结果。

**二维码扫描后没有真实小程序页面**

- `class-qr` 使用 `utils/qrcode.js` 在本地绘制演示二维码，不是微信小程序码。
- 真实小程序码需要在后端调用 `wxacode.getUnlimited` 生成。

**切换身份后看到了上一个身份的数据**

- 当前为单机演示，部分业务数据未按身份隔离；正式产品需要账号体系与后端权限。

---

## 十一、后续计划

### 主线

1. 接入后端：登录换票、手机号、订阅消息、文件存储。
2. 补齐 2.1、2.3 中依赖后端的部分。
3. 完善收集结果的班级快速登记联动。

### 低优先级

- 2.11–2.15、2.17 保持现有完成度，不再投入主要开发时间。
- 2.18 多端暂缓，继续以微信小程序手机竖屏为基准。

---

## 十二、版本记录

### V0.7.7：打包体积修复
- 压缩 `service-qr.png`、`filing-record.jpg`、`cloud-print-*.jpg`、`ocr-hero.jpg`。
- `project.config.json` 开启压缩、关闭 SourceMap，并排除 README、docs 与测试脚本。
- 源码体积从约 2.0MB 降到约 1.6MB，解决预览上传 80051 错误。
- README 按代码现状重写，补充角色权限、核心流程、服务 API、数据结构、FAQ 与验收路径。

### V0.7.6：接龙与收集（2.7）
- 新增 `collect`、`collect-create`、`collect-fill`、`collect-stats` 与 `utils/services/collect.js`。
- 支持接龙、问卷、投票、活动报名、填表收集、结果统计与 CSV 导出。
- `publish`、`detail`、`task`、发现页与帮助中心完成入口接入。

### V0.7.5：学校版（2.17）
- 新增全校发布、全校汇总导出、班级授权/新建、教职工考勤与请假审批。
- 新增 `utils/services/school.js`，完善学校管理员身份入口。

### V0.7.4：消息与设置（2.16）
- 订阅授权、四类提醒开关、测试推送与站内消息。
- 消息中心分类、未读角标、全部已读与详情已读回写。
- 补齐一键提醒、缓存清理、回收站、帮助中心、客服、反馈、打印订单、添加引导与备案公示。

### V0.7.3：在线测验、成绩与跟读听写（2.8–2.10）
- 题库组卷、限时答题、自动判分、统计与主观题批改。
- 成绩录入/导入、私密发布、成绩单、分析与导出。
- 跟读、听写、课前听、听口练习与单元卷。

### V0.7.2：作业、通知与打卡（2.4–2.6）
- 作业多形式提交、圈画批注、多维评分、优秀展示与打回订正。
- 通知回执、签名、已读名单、提醒、评论点赞。
- 周期打卡、日历、补卡、填表式打卡与统计导出。

### V0.7.1：班级管理与任务通用能力（2.2–2.3）
- 创建/加入班级、审核、成员角色、导入、通讯录、家长签、签到、分组、请假。
- 统一发布、草稿与定时、附件、提醒、导出、置顶、回收站与周报。

### V0.7.0：账号与身份（2.1）
- 身份选择、多身份、多班级、学生档案、家长绑定、手机号与隐私注销。

### V0.6.x：基础框架与工具原型
- 完成首页、发现、我的、消息、详情、批改、工具箱、云打印 UI、缴费、课表、值日、网盘等基础页面。
- 早期版本以本地演示数据为主，后续逐步补齐服务层与统计能力。
