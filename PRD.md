# GridTogether PRD

## Product Requirements Document

---

# 1. 产品定位

## 产品名称

**GridTogether**

## 产品类型

面向 **3–4 人项目制小团队** 的关系驱动型 Web 团队协作平台。

## 产品形态

完全基于 Web 端运行。

不设置：

- 桌面端
- 移动端
- 独立客户端
- 独立桌面宠物

---

## 一句话产品定义

> 一款通过共同建设微缩 3D 场景，将项目进度、成员协作与团队关系可视化的小团队 Web 协作平台。

---

## 核心用户

3–4 人轻量项目制团队，包括：

- 高校课程项目小组
- 设计项目团队
- 比赛团队
- Hackathon 团队
- 创意协作团队
- 工作室项目组

---

# 2. 产品核心价值

传统项目管理工具主要关注：

    Task
    ↓
    Status
    ↓
    Progress

GridTogether 关注：

    Task
    ↓
    Deliverable
    ↓
    Scene Change
    ↓
    Personalization
    ↓
    Social Feedback
    ↓
    Shared Achievement

产品核心价值：

**Manage Tasks → Build Together**

---

# 3. 核心产品机制

GridTogether 的核心闭环：

    Assign
    ↓
    Focus
    ↓
    Deliver
    ↓
    Progress
    ↓
    Build
    ↓
    Personalize
    ↓
    Recognize
    ↓
    Connect
    ↓
    Archive
    ↓
    Motivate

真正不可替代的核心机制：

    真实任务与成果
    ↓
    3D 场景阶段推进
    ↓
    成员贡献留下个性化痕迹
    ↓
    项目完成后场景与成就被收藏

---

# 4. 核心功能列表

## P0｜核心功能

### F01 创建团队

支持：

- 创建团队
- 设置团队名称
- 上传团队头像
- 邀请成员
- 查看团队成员
- 离开团队

推荐团队人数：

**3–4 人**

---

### F02 创建项目

项目信息：

- 项目名称
- 项目简介
- 项目周期
- 项目成员
- 项目负责人
- 项目目标

---

### F03 选择 3D 场景

项目创建后，从三个场景中选择：

#### Treehouse｜林间树屋

    空地
    →
    搬运木材
    →
    木头框架
    →
    安装木板
    →
    树屋外部完成
    →
    放置家具
    →
    小动物
    →
    完成

#### Dollhouse｜玩偶之家

    桌面
    →
    整理积木
    →
    构建组件
    →
    搭建框架
    →
    完善内部
    →
    安装小人
    →
    完成

#### Pond｜池塘生态

    沙滩
    →
    挖洞引水
    →
    分别挖小洞
    →
    种水草
    →
    外围种棕榈树
    →
    放置鱼 / 虾 / 螃蟹 / 海龟
    →
    完成

场景特征：

- 微缩
- 有明确边界
- 网页中央展示
- 完整场景处于单一主视区
- 不属于开放世界

---

### F04 场景阶段推进

场景不能由用户手动跳级。

推进依据：

- 真实任务完成
- 成果上传
- 加权任务进度
- 项目里程碑

没有新的项目进展时：

> 场景保持当前状态。

达到下一阶段条件后：

    Progress Updated
    ↓
    Construction Animation
    ↓
    Scene Stage Updated

---

### F05 成果上传与场景个性化

成员完成任务并上传 Deliverable 后，可解锁自己负责的 Scene Part。

可自定义：

- Material
- Color
- Element

限制：

- 不允许自由建模
- 不允许随意改变整体结构

目标：

> 相同场景模板 + 不同成员选择 = 不同团队独有场景

---

### F06 Task 任务系统

支持：

- Create Task
- Edit Task
- Delete Task
- Assign Member
- Deadline
- Priority
- Description
- Attachment
- Subtask
- Comment

任务状态：

- To Do
- In Progress
- Done

视图：

- List
- Kanban

---

### F07 项目进度

任务权重：

| Size | Weight |
| --- | ---: |
| Small | 1 |
| Medium | 2 |
| Large | 3 |

计算方式：

    已完成任务权重
    ÷
    所有任务权重
    =
    Project Progress

---

### F08 3D 场景实时反馈

核心反馈链路：

    Task Done
    ↓
    Deliverable Uploaded
    ↓
    Progress Updated
    ↓
    Scene Stage Updated

---

### F09 成员贡献可视化

成员精灵出现在团队项目 3D 场景中。

精灵根据当前状态执行：

- Working
- Carrying
- Building
- Resting
- Celebrating

Hover 精灵显示：

- 成员名称
- 当前任务
- 最近上传成果
- 当前状态

状态示例：

    正在进行「用户访谈整理」

    刚上传完「低保真原型」

    休息中

---

### F10 我的待办

显示用户在所有 Team / Project 中负责的任务。

按：

    Team
    →
    Project
    →
    Task

分组。

个人进度：

    个人已完成待办
    ÷
    个人全部待办

核心问题：

> 我现在应该做什么？

---

### F11 团队待办

显示当前 Team / Project 中：

- 所有成员
- 所有任务
- 分工
- 当前状态
- 项目进度
- 场景阶段
- Team Activity

团队进度：

    团队已完成待办
    ÷
    团队全部待办

核心问题：

> 我们现在进行到哪里了？

---

## P1｜辅助体验功能

### Companion 精灵

基础形态：

- 3D 渐变圆球
- 两只白色圆眼睛

可设置：

- Name
- Color
- Accessory

配饰：

- 魔法帽
- 恶魔角
- 天使光环
- 猫耳
- 尾巴

定位：

> 精灵是情感陪伴层，不属于不可替代的核心业务功能。

---

### 精灵轻量养成

支持：

- 抚摸
- 喂食
- 简单互动
- 少量动作解锁

不使用：

- 强制签到
- 饥饿惩罚
- 高频养成任务

---

### Focus

提供：

- Pomodoro
- Forest
- Ocean

默认：

    Focus 25 min
    Break 5 min

---

### Team Activity

展示：

- Task Started
- Task Completed
- Deliverable Uploaded
- Scene Stage Changed
- Scene Customized
- Focus Session Completed

---

### Achievement

项目结束后分析：

- 成员完成任务权重
- 关键任务
- 成果上传
- 项目里程碑参与
- 贡献内容重要程度

为每名成员生成：

**Unique Project Badge**

勋章包含：

- 项目名称
- 成员贡献特征
- 勋章名称
- 图形
- 简短纪念说明

不提供公开成员排名。

---

### Project Archive

项目结束后保存：

- 最终 3D Scene
- Material
- Color
- Element
- Member Contribution
- Badge

用户可以从 Profile 回看历史项目。

---

# 5. 首页结构

首页提供：

## 我的待办

任务范围：

> 当前用户在所有 Team / Project 中负责的任务

进度：

    个人已完成待办
    /
    个人全部待办

---

## 团队待办

任务范围：

> 当前 Team / Project 中所有成员的任务

进度：

    团队已完成待办
    /
    团队全部待办

---

## Dashboard

### Left

    Team / Project Navigation

### Center

    Task List
    /
    3D Scene

### Right

    Activity
    Deadline
    Current Tasks

### Top

    My Tasks / Team Tasks Switch
    Current Team
    Current Project
    Progress

---

# 6. 用户使用流程

## Flow A｜首次进入

    Sign Up / Login
    ↓
    Create Team
    ↓
    Invite Members
    ↓
    Create Project
    ↓
    Choose 3D Scene
    ↓
    Preview Final White Model
    ↓
    Start Project

---

## Flow B｜项目建立

    Define Goal
    ↓
    Create Tasks
    ↓
    Assign Members
    ↓
    Set Deadline
    ↓
    Set Weight
    ↓
    Start Collaboration

---

## Flow C｜个人执行任务

    Open Workspace
    ↓
    My Tasks
    ↓
    Select Task
    ↓
    Start Focus
    ↓
    Complete Task
    ↓
    Upload Deliverable

---

## Flow D｜场景推进

    Task Completed
    ↓
    Deliverable Uploaded
    ↓
    Progress Updated
    ↓
    Scene Reaches Threshold
    ↓
    Construction Animation
    ↓
    Scene Stage Updated
    ↓
    Scene Part Unlocked

---

## Flow E｜个性化建设

    Scene Part Unlocked
    ↓
    Select Material
    ↓
    Select Color
    ↓
    Select Element
    ↓
    Save
    ↓
    Team Scene Updated

---

## Flow F｜查看团队

    Team Tasks
    ↓
    Project Progress
    ↓
    3D Scene
    ↓
    Observe Companion Actions
    ↓
    Hover Member
    ↓
    View Member Status
    ↓
    View Team Activity

---

## Flow G｜项目结束

    Project Completed
    ↓
    Analyze Contributions
    ↓
    Generate Badges
    ↓
    Finalize Scene
    ↓
    Archive Scene
    ↓
    Save Badge
    ↓
    Review in Profile

---

# 7. MVP 优先级

## P0

必须实现：

- Auth
- Team
- Project
- Task
- My Tasks / Team Tasks
- Task Progress
- Deliverable Upload
- 3D Scene
- Scene Stage
- Scene Personalization
- Basic Companion
- Member Hover Status
- Team Activity

## P1

第二阶段：

- Pomodoro
- Forest / Ocean
- Companion Customization
- Companion Interaction
- Achievement
- Badge
- Project Archive

---

# 8. 不做的功能

当前版本不开发：

- 桌面客户端
- 移动客户端
- Electron
- 独立桌面宠物
- 企业级组织管理
- CRM
- OKR
- 审批
- 财务
- 云文档
- 完整即时通讯
- 大型开放世界
- 自由 3D 建模
- 自由建造
- 重度宠物养成

---

# 9. 产品设计原则

## Progress Should Be Visible

项目进度不仅由数字表达，也应该能够被看见。

## Contribution Should Be Perceived

成员不仅知道自己做了什么，也能够知道其他成员完成了什么。

## Collaboration Should Feel Human

团队成员不是系统中的资源，而是共同参与项目的人。

## Gamification Serves Collaboration

    真实项目行为
    ↓
    游戏化反馈

而不是：

    游戏行为
    ↓
    游戏奖励

---

# 10. 产品最终目标

GridTogether 希望让用户产生的不是：

> “这个软件让我更快完成任务。”

而是：

> **“我能清楚地看到，我们一起把这个项目做出来了，而且这个结果只属于我们。”**