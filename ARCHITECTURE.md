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