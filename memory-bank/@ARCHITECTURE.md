# GridTogether Architecture

## 轻量技术架构

> 目标：为零代码基础个人开发者提供一套简单、可理解、可维护、可部署的 GridTogether Web 架构。

---

# 1. 架构原则

GridTogether 当前属于：

- 个人项目
- 小用户规模
- Web-only
- AI Assisted Development
- 可部署产品

因此采用：

**单前端项目 + 云后端 + 托管部署**

不建立独立后端服务器。

总体结构：

    Browser
    ↓
    React + Vite + TypeScript
    ↓
    ┌──────────────────────────┐
    │ UI     State      3D     │
    └──────────────────────────┘
    ↓
    Supabase
    ↓
    GitHub
    ↓
    Vercel
    ↓
    Web

---

# 2. 技术栈选择

| 模块 | 技术 |
| --- | --- |
| Frontend | React |
| Build Tool | Vite |
| Language | TypeScript |
| UI | Tailwind CSS |
| UI Components | shadcn/ui |
| State | Zustand |
| Backend | Supabase |
| Database | PostgreSQL |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| Realtime | Supabase Realtime |
| 3D | React Three Fiber |
| 3D Helpers | Drei |
| 3D Modeling | Blender |
| Model Format | GLB |
| Audio | Browser Audio API |
| Version Control | Git + GitHub |
| Deployment | Vercel |
| AI Development | Claude Code / Cursor |

---

# 3. 技术选择原因

## React + Vite + TypeScript

GridTogether 是登录后使用的 Web App，不依赖 SEO 或服务端渲染。

使用：

    React
    +
    Vite
    +
    TypeScript

可以减少不必要的服务端框架概念。

职责：

- React：页面与组件
- Vite：开发服务器与构建
- TypeScript：类型约束与代码安全

---

## Supabase

负责：

- Auth
- Database
- Storage
- Realtime

避免自己开发：

- Node.js Backend
- Authentication Server
- File Server
- WebSocket Server
- Database API

---

## React Three Fiber + Drei

GridTogether 的 3D 属于：

**Collaboration Visualization Layer**

而不是游戏世界。

React Three Fiber 可以直接与 React 状态、Supabase 数据和组件系统连接。

Drei 提供：

- Camera
- Controls
- Environment
- Model Loader
- Helpers

---

## Blender + GLB

场景提前在 Blender 建模。

流程：

    Blender
    ↓
    GLB
    ↓
    public/models
    ↓
    React Three Fiber

---

## Zustand

仅管理当前界面状态。

例如：

    currentTeamId
    currentProjectId
    currentView
    selectedTaskId
    selectedMemberId
    isTaskDialogOpen

---

## GitHub + Vercel

部署流程：

    Local Project
    ↓
    GitHub
    ↓
    Vercel
    ↓
    Production Web

---

# 4. 项目目录结构

    gridtogether/
    │
    ├── README.md
    ├── PRD.md
    ├── ARCHITECTURE.md
    │
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── .gitignore
    ├── .env.local
    │
    ├── public/
    │   │
    │   ├── models/
    │   │   ├── treehouse.glb
    │   │   ├── dollhouse.glb
    │   │   ├── pond.glb
    │   │   └── accessories/
    │   │
    │   ├── audio/
    │   │   ├── forest.mp3
    │   │   └── ocean.mp3
    │   │
    │   └── images/
    │
    └── src/
        │
        ├── app/
        │   ├── App.tsx
        │   └── router.tsx
        │
        ├── pages/
        │   ├── LoginPage.tsx
        │   ├── HomePage.tsx
        │   ├── ProjectPage.tsx
        │   ├── ScenePage.tsx
        │   ├── FocusPage.tsx
        │   └── ProfilePage.tsx
        │
        ├── components/
        │   ├── ui/
        │   ├── layout/
        │   ├── task/
        │   ├── team/
        │   ├── project/
        │   └── companion/
        │
        ├── features/
        │   ├── auth/
        │   ├── teams/
        │   ├── projects/
        │   ├── tasks/
        │   ├── deliverables/
        │   ├── scene/
        │   ├── companion/
        │   ├── focus/
        │   └── achievements/
        │
        ├── scene/
        │   ├── SceneCanvas.tsx
        │   ├── TreehouseScene.tsx
        │   ├── DollhouseScene.tsx
        │   ├── PondScene.tsx
        │   ├── Companion3D.tsx
        │   └── sceneConfig.ts
        │
        ├── store/
        │   └── useAppStore.ts
        │
        ├── services/
        │   ├── supabase.ts
        │   ├── authService.ts
        │   ├── teamService.ts
        │   ├── projectService.ts
        │   ├── taskService.ts
        │   └── sceneService.ts
        │
        ├── hooks/
        │
        ├── types/
        │   ├── user.ts
        │   ├── team.ts
        │   ├── project.ts
        │   ├── task.ts
        │   ├── scene.ts
        │   └── companion.ts
        │
        ├── utils/
        │
        └── main.tsx

---

# 5. 目录职责

## pages/

负责页面级结构。

例如：

- HomePage
- ProjectPage
- ScenePage

不直接编写复杂数据库逻辑。

---

## components/

负责可复用 UI。

例如：

- TaskCard
- ProgressBar
- TeamSwitcher
- MemberCard
- ActivityFeed

---

## features/

按照业务领域组织功能。

例如：

    tasks/
    teams/
    projects/
    scene/

---

## services/

统一负责访问 Supabase。

页面和组件不应该到处直接写数据库查询。

例如：

### taskService.ts

提供：

    getTasks()
    createTask()
    updateTask()
    deleteTask()
    completeTask()

---

## store/

负责 Zustand 临时状态。

---

## types/

负责 TypeScript 类型。

---

## scene/

只负责 3D。

避免 3D 逻辑散落到普通页面中。

---

# 6. 核心模块

| Module | Responsibility | Priority |
| --- | --- | --- |
| Auth | 注册、登录、当前用户 | P0 |
| Team | 团队创建、加入、成员关系 | P0 |
| Project | 项目创建、切换、状态 | P0 |
| Task | 待办、负责人、状态、权重、进度 | P0 |
| Deliverable | 成果上传 | P0 |
| Scene | 场景阶段、构件、个性化 | P0 |
| Companion | 精灵名称、颜色、配饰、状态 | P1 |
| Focus | 番茄钟、白噪音 | P1 |
| Achievement | 贡献分析、勋章、场景归档 | P1 |

---

# 7. 核心业务链路

最重要的数据链路：

    Task Done
    ↓
    Deliverable Uploaded
    ↓
    Progress Updated
    ↓
    Scene Stage Updated
    ↓
    Scene Part Unlocked
    ↓
    Member Personalizes Scene

所有核心架构首先服务于这条链路。

---

# 8. Supabase 与 Zustand 的边界

## Supabase

保存刷新网页后仍然必须存在的数据。

包括：

    users
    teams
    team_members
    projects
    tasks
    deliverables
    scenes
    scene_parts
    contributions
    companions
    badges
    focus_sessions

---

## Zustand

仅保存当前界面状态。

例如：

    currentTeamId
    currentProjectId
    currentView
    selectedTaskId
    selectedMemberId
    isTaskDialogOpen

---

## 判断规则

问：

> 刷新网页后，这个数据还应该存在吗？

如果：

**Yes**

→ Supabase

如果：

**No**

→ Zustand

---

# 9. 数据模型

## users

    id
    email
    display_name
    avatar_url
    created_at

---

## teams

    id
    name
    owner_id
    avatar_url
    created_at

---

## team_members

    id
    team_id
    user_id
    role
    joined_at

role：

    member
    owner

---

## projects

    id
    team_id
    name
    description
    start_date
    end_date
    status
    scene_template
    scene_stage
    created_by
    created_at

status：

    active
    completed
    archived

scene_template：

    treehouse
    dollhouse
    pond

---

## tasks

    id
    project_id
    title
    description
    assignee_id
    status
    priority
    weight
    deadline
    created_by
    created_at
    completed_at

status：

    todo
    in_progress
    done

weight：

    1
    2
    3

---

## deliverables

    id
    project_id
    task_id
    user_id
    type
    file_url
    link_url
    text_content
    created_at

type：

    file
    image
    link
    text

---

## scenes

    id
    project_id
    template
    stage
    is_completed
    created_at
    updated_at

---

## scene_parts

    id
    scene_id
    part_key
    owner_id
    material
    color
    element
    unlocked
    updated_at

---

## companions

    id
    user_id
    name
    color
    accessory
    created_at
    updated_at

accessory：

    wizard_hat
    devil_horn
    halo
    cat_ears
    tail

---

## contributions

    id
    project_id
    user_id
    task_id
    deliverable_id
    contribution_type
    weight
    created_at

contribution_type：

    task
    deliverable
    milestone

---

## badges

    id
    project_id
    user_id
    name
    description
    icon_type
    created_at

---

## focus_sessions

    id
    user_id
    task_id
    duration
    started_at
    ended_at

---

# 10. 数据关系

    User
    │
    ├── Team Member
    │       │
    │       ▼
    │      Team
    │       │
    │       ▼
    │    Project
    │       │
    │       ├── Task
    │       │    └── Deliverable
    │       │
    │       ├── Scene
    │       │    └── Scene Parts
    │       │
    │       ├── Contribution
    │       │
    │       └── Badge
    │
    ├── Companion
    │
    └── Focus Session

---

# 11. Service Layer

页面不直接访问 Supabase。

错误方式：

    HomePage
    ↓
    Supabase Query

正确方式：

    HomePage
    ↓
    taskService
    ↓
    Supabase

例如：

    services/
    ├── authService.ts
    ├── teamService.ts
    ├── projectService.ts
    ├── taskService.ts
    └── sceneService.ts

---

# 12. 3D 模块结构

    scene/
    ├── SceneCanvas.tsx
    ├── TreehouseScene.tsx
    ├── DollhouseScene.tsx
    ├── PondScene.tsx
    ├── Companion3D.tsx
    └── sceneConfig.ts

---

## SceneCanvas

只负责：

- Canvas
- Camera
- Lights
- Controls
- Environment

---

## Scene Components

分别负责：

- Treehouse
- Dollhouse
- Pond

---

## sceneConfig

记录：

    Stage
    ↓
    Visible Parts

例如：

    Stage 0
    → Ground

    Stage 1
    → Ground + WoodPile

    Stage 2
    → Ground + WoodPile + Frame

---

# 13. TypeScript 类型

核心业务对象都应定义 TypeScript Type。

示例：

    export type Task = {
      id: string
      projectId: string
      title: string
      status: "todo" | "in_progress" | "done"
      weight: 1 | 2 | 3
      assigneeId: string | null
      deadline: string | null
    }

不要使用大量：

    any

---

# 14. 命名规范

## React Component

使用：

**PascalCase**

例如：

    TaskCard.tsx
    TeamSwitcher.tsx
    SceneCanvas.tsx

---

## Hook

使用：

    useXxx

例如：

    useTasks.ts
    useProject.ts
    useCurrentTeam.ts

---

## Service

使用：

    xxxService.ts

例如：

    taskService.ts
    projectService.ts
    sceneService.ts

---

## 普通变量

使用：

**camelCase**

例如：

    currentProject
    currentTeam
    selectedTask
    sceneStage

---

## Boolean

使用：

    is
    has
    can
    should

例如：

    isLoading
    isCompleted
    hasPermission
    canEditScene

---

# 15. 组件规范

一个组件尽量只负责一件事。

避免：

    ProjectPage.tsx

同时包含：

- Task
- Database
- 3D
- Focus
- Upload
- Member
- Dialog

推荐：

    ProjectPage
    ├── ProjectHeader
    ├── ProgressOverview
    ├── TaskList
    ├── MemberList
    └── ActivityFeed

---

# 16. 文件大小

React Component：

建议：

    < 200 lines

如果超过：

    300 lines

优先检查是否应该拆分。

---

# 17. 环境变量

创建：

    .env.local

内容：

    VITE_SUPABASE_URL=
    VITE_SUPABASE_ANON_KEY=

`.env.local` 必须加入：

    .gitignore

不要将环境变量提交到 GitHub。

---

# 18. 不要提前引入的架构

当前不要使用：

- Microservices
- Clean Architecture 全套分层
- DDD
- 自建 WebSocket
- Docker 集群
- Kubernetes
- 复杂缓存
- 企业权限体系
- 自由 3D 编辑器
- 自建 Auth
- 自建文件服务器

当前保持：

    pages
    components
    features
    services
    store
    types
    scene

即可。

---

# 19. 开发顺序

    UI
    ↓
    Auth + Database
    ↓
    Team / Project / Task
    ↓
    Deliverable
    ↓
    Single 3D Scene
    ↓
    Task → Scene
    ↓
    Scene Personalization
    ↓
    Companion
    ↓
    Achievement

---

# 20. AI Vibe Coding 规则

Claude Code / Cursor 开发时遵守：

- Read `PRD.md` before changing product behavior.
- Read `ARCHITECTURE.md` before changing architecture.
- Do not introduce new frameworks without explanation.
- Do not introduce Next.js unless necessary.
- Do not introduce Electron.
- Do not introduce Unity or Unreal.
- Do not create a separate backend server.
- Use Supabase for persistent data.
- Use Zustand only for temporary UI state.
- Keep 3D logic inside `scene/`.
- Keep Supabase queries inside `services/`.
- Prefer small reusable components.
- Avoid files larger than 300 lines when possible.
- Avoid unnecessary abstractions.
- Do not implement P1 features before the required P0 foundation works.
- Implement one functional phase at a time.
- Do not rewrite unrelated code when fixing one feature.

---

# 21. 最终架构原则

    简单 > 高级

    清楚 > 抽象

    能跑 > 完美

    可维护 > 炫技

GridTogether 当前最重要的不是构建“高级工程架构”，而是确保：

    Task
    ↓
    Deliverable
    ↓
    Progress
    ↓
    3D Scene

这条核心链路稳定、清楚、可维护。
重要提示：写任何代码前必须完整阅读 memory-bank/@README.md
重要提示：写任何代码前必须完整阅读 memory-bank/@PRD.md
重要提示：每完成一个重大功能或里程碑后，必须更新 memory-bank/@ARCHITECTURE.md
---

# 22. 本地演示里程碑（2026-09-29）

用户确认先实现本地可体验演示，之后接入 Supabase。本轮是 UI 与核心闭环阶段，不代表 PRD 全部完成。

## 已实现

React + Vite + TypeScript、Tailwind CSS v4、shadcn/Radix Dialog、Zustand 界面状态。五个工作区：概览、任务、树屋、成果、成员。项目创建/切换；任务增删改、分配、日期/优先级/权重、评论；个人跨项目任务和团队任务；列表/看板、搜索/筛选；文字/链接/文件成果；活动记录；3D 树屋、精灵成员提示及屋顶颜色。

## 本轮数据层例外

经用户明确同意，本地演示暂用 services/workspaceService.ts 管理 localStorage，services/fileService.ts 管理 IndexedDB 文件。Zustand 仍只管理临时界面状态。后续用 Supabase services 替换本地实现，不能把本地演示当成多人数据库或身份系统。

## 建设约束

任务完成且有成果才计入权重。projects.sceneStage 保存最高建设阶段，只能在新的成果完成事务中提升；删除/编辑任务不能直接推进，新增任务不拆除已建场景。重复完成与空成果会被拒绝。保存失败时不更新内存中的任务状态。

## 3D 资产

scene/ 下使用 React Three Fiber + Drei 的程序化几何树屋，支持 8 阶段、旋转/缩放和精灵悬停。没有 GLB 资产，也没有伪造 Blender 模型。当前仅实现树屋；其他模板后续制作。

## 验证

npm test：16 项规则测试通过（权重、零任务、成果门槛、日历截止日期、原子保存、刷新恢复、删除不可跳级、不可重复完成、权限门槛、文件保存/读取/大小限制）。npm run build：TypeScript 与 Vite 构建通过。浏览器已验证任务创建、空成果拦截、文字成果提交、50%→63% 的进度及阶段变化、刷新保存、屋顶颜色修改和看板。文件存储服务的保存、读取与 20 MB 限制测试已通过；浏览器文件选择器流程受到预览连接中断影响，未宣称完成端到端上传回归。

## 下一阶段

Supabase Auth / RLS / 数据库 / Storage / Realtime、真实团队成员/邀请、子任务、GLB 资产、其他场景、材质与元素。P1 专注/白噪音/勋章/归档未提前实现。

详细启动与演示边界见根目录 DEMO.md。原始三个文档保留，memory-bank 为本轮建立的对应文档副本。

# 23. 沉浸式工作区迭代（2026-10-01）

依据《GridTogether_网页修改计划_20260930》实施；用户补充要求优先：画布覆盖窗口，但模型维持原来的显示大小。

## 界面与场景

App 入口转为 ImmersiveApp，FloatingWorkspace 管理六个悬浮面板、悬停延时、固定、键盘关闭和手机抽屉。输入固定面板；任务编辑器在关闭未保存内容时显示页面内确认，继续编辑保留草稿。world.css 统一作品集薄荷绿／粉色视觉。

WorldCanvas 使用全屏画布，cameraScale 按旧画布高度反推视角，避免全屏后放大模型。sceneConfig 统一树屋 8 阶段、玩偶之家 7 阶段、池塘生态 7 阶段及装饰规则。新增 DollhouseScene、PondScene、ModelParts、TemplatePreview；项目选择场景，老项目默认树屋。共享底座圆角限制在厚度允许范围，避免遮住池塘水面。

## 精灵与兼容

CompanionBody、SceneResidents 和 PetPreview 负责真实 3D 精灵、成员提示、建设和互动动作；CompanionPanel 负责昵称、颜色、配件与成长。首次抚摸解锁挥手，3 项不同任务成果解锁光环，6 项解锁庆祝。个人完成任务 ID 去重后持久化；其他成员的精灵不可修改。useCompanionUI 只保存瞬时动作。

Workspace 保持 version 1，增加 schemaRevision 2 和 companions，Project 增加兼容可选 sceneTemplate。加载老数据时补齐字段并尝试备份；备份写入失败不丢弃原数据。仍沿用用户授权的本地 localStorage／IndexedDB 演示方案。createSceneDemo 创建或复用独立体验项目。

## 验证与边界

浏览器已检查三个场景、玩偶任务成果推进、精灵刷新恢复、未保存输入继续编辑、模板预览、键盘关闭和 390px 手机任务抽屉（页面无横向溢出）。自动测试补充数据迁移、备份失败、两种新增模板完成阶段、精灵奖励去重／权限及相机显示比例。

仍未接入 Supabase、真实邀请或多人协作；未部署公网。旧 ScenePanel／SceneCanvas 保留作历史兼容实现，当前主入口使用 WorldCanvas。启动与体验说明见 DEMO.md。

最终检查：25 项自动测试全部通过，TypeScript 与生产构建通过，git diff --check 无格式错误；浏览器最终页面无控制台错误。构建仍有 3D 依赖包体积提示，相关视图已按需加载。


# 24. 个人主页与城市建设（2026-10-06）

依据用户提供的《GridTogether_个人主页与城市建设修改计划_20261006》迭代，保留本地演示及原有全屏画布、微缩模型比例。

## 空间与任务范围

useAppStore 新增 space（personal/team）和 goPersonal，每次载入默认个人空间。WorkspaceMenu 分组展示「我的城市」与团队项目；PersonalProjects 展示本人任务所在项目。个人任务、成果、城市进度统一使用 utils/personalProgress 中的 personalTasks：按当前成员筛选、排除无效项目、按任务 ID 去重。团队空间保持当前项目范围。

个人创建任务时必须选择原属项目，默认负责人 lin；没有项目时先进入创建项目流程。个人空间只引用原任务，无副本，不创建虚假的个人项目。成果卡片标明来源项目。FloatingWorkspace 按空间调整入口标签与标题，保留固定、编辑保护、键盘与触屏操作。

## 数据与建设事务

Workspace schemaRevision 升级为 3，新增 personalScenes[memberId] = { stage, completionSerial }，与团队 projects.sceneStage 分开存储。迁移按既有本人有效成果和任务权重初始化城市，尝试保存 gridtogether-before-personal-city 原文备份。备份或持久化失败时仍载入原数据，不重置成种子。

completeTask 在一次 commit 中保存原任务成果、团队最高阶段、任务负责人个人最高城市阶段、精灵成长和活动。个人城市候选阶段 floor(实际完成权重比例 × 7)，保存 max(历史阶段, 候选阶段)；显示百分比的四舍五入不用于解锁。新增、修改、删除、转派、重开任务只改变当前统计，不自动升级或拆除城市。存储失败整个事务保持原状。

## 3D 表现

CityScene 实现八阶段程序化城市：场地、道路、基础、街区、公共配套、天际线、景观、完工。薄荷绿、浅粉、米白配色沿用现网页；参考图只提供高低楼群、步道、广场等构成思路。WorldCanvas 复用现有 cameraScale，不因全屏画布放大模型。

个人 SceneResidents 只显示本人精灵；CompanionBody/PetPreview 以 engineer 视觉参数覆盖为工程帽，保存的 accessory 不变，返回团队恢复。工程师平时拿图纸，成果完成时搬运与施工，完工时庆祝；遵循减少动态效果设置。没有引入额外工程师身份、积分或经营规则。

## 验证

33 项自动测试通过，覆盖迁移/备份、跨项目权重与去重、本人/队友范围、双场景原子保存、刷新恢复、编辑与删除不推进、存储失败回退、空任务、完工阈值及默认空间。类型检查和生产构建通过。浏览器验证个人默认主页、团队切换、工程帽预览、个人任务项目必选、成果完成与城市完工、刷新恢复；390px 任务面板无横向溢出，控制台未见错误。测试成果在 localhost 独立演示地址中提交，127.0.0.1 的既有任务数据保留。

仍为本地体验，未接入 Supabase 或多人同步。构建保留已有 3D 依赖体积提示。启动见 DEMO.md。
