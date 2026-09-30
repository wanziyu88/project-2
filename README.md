# GridTogether

> Relationship-centered Collaboration Tool  
> 关系驱动型小团队协作 Web 应用

## 项目简介

GridTogether 是一款面向 **3–4 人项目制小团队** 的 Web 协作工具。

传统效率工具通常关注任务、进度和执行效率，而 GridTogether 进一步关注团队成员之间的关系、贡献感知和共同记忆。

产品通过将真实项目进度映射为一个团队共同建设的 **微缩 3D 场景**，让成员不仅能够管理任务，也能直观看到：

- 项目正在发生什么
- 自己完成了什么
- 队友完成了什么
- 团队共同建设出了什么

核心体验：

    真实任务
    ↓
    成果上传
    ↓
    项目进度更新
    ↓
    3D 场景推进
    ↓
    成员个性化场景
    ↓
    团队共同成果
    ↓
    项目场景与成就留存

GridTogether 的目标不是成为大型企业协作软件，而是服务于：

- 高校课程项目
- 设计项目
- 比赛团队
- Hackathon
- 工作室项目
- 创意协作小组

---

# 产品核心特点

## 1. 项目与任务协作

支持：

- 创建团队
- 创建项目
- 邀请成员
- 创建任务
- 分配任务
- 设置 Deadline
- 设置任务优先级
- 设置任务权重
- 查看个人待办
- 查看团队待办
- 上传阶段成果
- 查看项目进度

---

## 2. 微缩 3D 场景

每个项目绑定一个小型、有边界的 3D 场景。

当前预设：

- 林间树屋 Treehouse
- 玩偶之家 Dollhouse
- 池塘生态 Pond

场景不会自动随时间推进。

只有真实项目取得进展后：

    Task Done
    ↓
    Deliverable Uploaded
    ↓
    Progress Updated
    ↓
    Scene Stage Updated

场景才进入下一个建设阶段。

---

## 3. 场景个性化

成员完成任务并上传成果后，可以获得对应场景部分的编辑权限。

允许修改：

- Material
- Color
- Element

不同成员的选择会共同构成项目最终场景，因此即使使用相同场景模板，不同团队的最终结果也会不同。

---

## 4. Companion 精灵

每位成员拥有一个 3D 精灵。

精灵基础形态：

- 圆形渐变球体
- 一双白色圆眼睛
- 可修改颜色
- 可命名

配饰：

- 魔法帽
- 恶魔角
- 天使光环
- 猫耳
- 尾巴

精灵主要承担：

- 情感陪伴
- 成员辨识
- 状态展示
- 场景建设动画
- 轻量消息反馈

精灵是辅助功能，不承担核心任务逻辑。

---

## 5. Focus 专注工具

支持：

- 番茄钟
- Forest 森林白噪音
- Ocean 海洋白噪音

专注记录可绑定具体任务。

---

## 6. 成就与项目留存

项目结束后：

- 分析成员贡献
- 为成员生成项目纪念勋章
- 保存团队最终 3D 场景
- 将历史项目加入 Project Archive

---

# 技术栈

## Frontend

- React
- Vite
- TypeScript

## UI

- Tailwind CSS
- shadcn/ui

## State Management

- Zustand

## Backend

- Supabase

包含：

- Supabase Auth
- Supabase PostgreSQL
- Supabase Storage
- Supabase Realtime

## 3D

- React Three Fiber
- Drei
- Blender
- GLB

## Audio

- Browser Audio API

## Version Control

- Git
- GitHub

## Deployment

- Vercel

## AI Assisted Development

- Claude Code
- Cursor

---

# 项目架构

    Browser
        │
        ▼
    React + Vite + TypeScript
        │
        ├── UI Layer
        │   ├── Tailwind CSS
        │   └── shadcn/ui
        │
        ├── State Layer
        │   └── Zustand
        │
        ├── 3D Layer
        │   ├── React Three Fiber
        │   ├── Drei
        │   └── GLB
        │
        └── Supabase
            ├── Auth
            ├── PostgreSQL
            ├── Storage
            └── Realtime

---

# 如何运行

## Windows 一键启动

双击项目根目录的 `启动网页.bat`。首次运行会自动安装依赖，随后打开网页。

> 使用网页期间，请保留弹出的“GridTogether 本地服务”窗口。关闭该窗口后，本地网址会停止访问；再次双击启动文件即可恢复。

> 以下命令按照 React + Vite 项目的标准运行方式配置。

## 1. 克隆项目

```bash
git clone <repository-url>
cd gridtogether
```

---

## 2. 安装依赖

```bash
npm install
```

---

## 3. 配置环境变量

在项目根目录创建：

```text
.env.local
```

加入：

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

不要将 `.env.local` 上传到 GitHub。

确保 `.gitignore` 包含：

```text
.env.local
```

---

## 4. 启动开发环境

```bash
npm run dev
```

启动完成后，根据终端显示的本地地址在浏览器打开项目。

通常为：

```text
http://localhost:5173
```

---

## 5. 构建生产版本

```bash
npm run build
```

---

## 6. 本地预览生产版本

```bash
npm run preview
```

---

# 部署

项目使用：

    GitHub
    ↓
    Vercel
    ↓
    Web

部署流程：

1. 将代码提交到 GitHub
2. 在 Vercel 导入 GitHub Repository
3. 在 Vercel 配置环境变量
4. 执行 Deploy
5. 后续 GitHub Push 自动触发重新部署

---

# 项目文档

项目根目录包含：

```text
README.md
PRD.md
ARCHITECTURE.md
```

用途：

### README.md

用于说明：

- 项目是什么
- 如何运行
- 使用哪些技术

### PRD.md

用于说明：

- 产品定位
- 核心功能
- 用户流程

### ARCHITECTURE.md

用于说明：

- 技术架构
- 项目目录
- 数据模型
- 模块职责
- 代码规范

---

# 当前开发原则

GridTogether 是个人项目。

开发优先级：

    能运行
    ↓
    核心功能成立
    ↓
    数据真实可用
    ↓
    3D 联动
    ↓
    体验优化

避免：

- 过度工程化
- 微服务
- 大型开放世界
- 自建复杂后端
- 自由 3D 编辑器
- 企业级权限系统

核心原则：

> 简单 > 高级  
> 清楚 > 抽象  
> 能跑 > 完美  
> 可维护 > 炫技
