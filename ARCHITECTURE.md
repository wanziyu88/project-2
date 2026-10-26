# GridTogether 架构说明

> 本文描述 2026-10-26 本地演示的实际代码，包含枫眠谷、方寸之间和椰风屿主网页接入。Supabase、多人协作、Blender/GLB 和公网托管是后续方向，不属于当前运行依赖。产品范围见 [PRD.md](PRD.md)，启动和体验方法见 [README.md](README.md) 与 [DEMO.md](DEMO.md)。

## 1. 当前结构

```text
浏览器
  ├─ React + Vite + TypeScript：界面与交互
  ├─ React Three Fiber + Drei：个人城市与团队 3D 场景
  ├─ Zustand：临时界面状态
  ├─ localStorage：项目、任务、成果索引、场景阶段、精灵
  └─ IndexedDB：上传文件本体
```

前端同时承担演示数据的读取与保存。没有独立服务端、登录服务或多人数据同步。项目发布到 GitHub 只同步源码，不会带走浏览器中的演示数据。

主要依赖：React 19、Vite 7、TypeScript 5、Tailwind CSS 4、Radix UI、Zustand 5、Three.js、React Three Fiber、Drei、Vitest。3D 场景由代码生成几何体，没有 `public/models` 下的 GLB 文件。

## 2. 文件位置与职责

| 位置                                                                                   | 当前职责                                            |
| -------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `src/app/ImmersiveApp.tsx`                                                             | 页面主入口，协调个人/团队空间、六个悬浮栏目与对话框 |
| `src/app/world.css`、`src/index.css`                                                   | 全屏画布、浅色视觉、悬浮面板和任务组件样式          |
| `src/components/layout/FloatingWorkspace.tsx`                                          | 边缘入口、悬停/固定、键盘关闭与手机抽屉             |
| `src/components/project/WorkspaceMenu.tsx`                                             | “我的城市”与团队项目导航、本人参与项目列表          |
| `src/components/project/PersonalProgress.tsx`、`WorldProgress.tsx`                     | 个人城市与团队项目的进度/阶段说明                   |
| `src/components/project/CompanionPanel.tsx`                                            | 精灵互动、昵称、颜色和配件编辑                      |
| `src/components/task/TaskList.tsx`、`TaskDialog.tsx`、`DeliverableForm.tsx`            | 任务浏览、编辑、评论与成果提交                      |
| `src/pages/SecondaryPages.tsx`                                                         | 成果收藏与团队成员内容                              |
| `src/scene/WorldCanvas.tsx`                                                            | 当前 3D 主入口：相机、光照、切换与阶段动画          |
| `src/scene/CityScene.tsx`、`TreehouseScene.tsx`、`DollhouseScene.tsx`、`PondScene.tsx` | 四种程序化场景模型；后三者是团队模板                |
| `src/scene/SceneResidents.tsx`、`CompanionBody.tsx`、`PetPreview.tsx`                  | 场景精灵、工程帽视觉覆盖、面板预览和动作            |
| `src/scene/sceneConfig.ts`、`cameraScale.ts`                                           | 团队模板阶段与相机显示比例                          |
| `src/services/workspaceService.ts`、`seed.ts`                                          | 演示资料、迁移、保存事务、示例数据                  |
| `src/services/fileService.ts`                                                          | IndexedDB 文件写入和下载                            |
| `src/store/useAppStore.ts`、`useCompanionUI.ts`                                        | 空间、面板、任务对话框及瞬时精灵动作                |
| `src/types/index.ts`、`src/utils/progress.ts`、`personalProgress.ts`                   | 业务类型、团队/个人加权计算与个人任务范围           |

`src/scene/SceneCanvas.tsx`、`src/components/project/ScenePanel.tsx` 等旧组件仍在仓库中；当前页面的 3D 主入口是 `WorldCanvas`。新功能应接入当前入口。

## 3. 数据模型与边界

`Workspace` 以 `version: 1` 和 `schemaRevision: 7` 标记当前浏览器数据。主要字段如下：

| 字段                       | 含义                                                          |
| -------------------------- | ------------------------------------------------------------- |
| `projects[]`               | 项目名称、团队名、所选模板、最高 `sceneStage`、成员构件颜色   |
| `tasks[]`                  | `projectId`、`assigneeId`、状态、权重 1/2/3、日期、成果和评论 |
| `members[]`                | 5 位演示成员资料；当前操作者固定为 `lin`                      |
| `activities[]`             | 项目内的任务与建设记录                                        |
| `companions[memberId]`     | 精灵昵称、颜色、普通配件、互动及已完成任务 ID                 |
| `personalScenes[memberId]` | 个人城市最高阶段和用于触发施工表现的 `completionSerial`       |

每项任务只保存一次，并始终指向原团队项目。个人空间没有单独的项目或复制的任务。`personalTasks` 按负责人筛选有效项目中的任务，并按任务 ID 去重；个人任务列表、成果收藏及城市进度共用这个范围。团队空间只使用当前项目的任务。

Zustand 只保留刷新后可重置的界面状态，例如当前个人/团队空间、被选中的项目、任务对话框与精灵动作。`useAppStore` 初始化为个人空间，选择项目后进入团队空间；页面刷新重新显示个人城市，不影响已保存数据。

### 本地持久化

`workspaceService` 通过 `useSyncExternalStore` 通知 React 更新。保存时先克隆工作区并写入 `localStorage` 的 `gridtogether-demo-v1`，写入成功才替换内存快照并通知订阅者。因此任务、成果索引、团队/个人阶段与活动在同一 JSON 提交中更新；存储失败时保持此前工作区状态。

文件本体单独存于 IndexedDB 的 `gridtogether-files/files`，单个文件限制 20 MB；任务成果里保存文件 ID、名称与类型。文件先写入 IndexedDB，再提交工作区 JSON，两种浏览器存储不是同一事务；若后一阶段失败，可能留下未被任务引用的本地文件。导出的 JSON 包含文件索引，不包含文件本体，文件需分别下载。

浏览器会按来源地址隔离存储。因此 `http://127.0.0.1:5173/` 与 `http://localhost:5173/` 的演示资料互不相通，清除站点数据也会删除对应地址下的演示内容。

### 旧数据迁移

载入旧 `version: 1` 工作区时，缺失的项目模板默认树屋，精灵与个人城市场景字段会补齐。升级个人城市时，按既有有效任务成果计算每位成员的初始阶段，并尝试把原始 JSON 备份为 `gridtogether-before-personal-city`。更早版本也会尝试保存 `gridtogether-before-immersive`。备份失败会给出警告，仍优先载入用户现有资料；不能因为迁移备份失败而覆盖为种子数据。

## 4. 进度与场景事务

```text
实际完成比例 = 已完成且有成果的任务权重之和 / 范围内全部任务权重之和
候选阶段     = floor(实际完成比例 × (场景阶段数 - 1))
保存最高阶段 = max(此前保存的阶段, 候选阶段)
```

没有任务时比例为 0。个人城市使用当前成员跨项目任务，共 8 个阶段；三个团队模板分别按负责人驱动 4/3/5 个建设模块。界面百分比可四舍五入，解锁计算必须使用真实比例。椰风屿另由成员在当前项目中的独立比例驱动五个模块。

`completeTask` 是主要建设入口。它验证成果、拒绝重复完成，随后在一次工作区提交中保存任务状态与成果、所属团队场景阶段、负责人个人城市阶段、精灵成长 ID 和活动。个人阶段以 `personalScenes` 记录历史最高值；建造视觉反馈由 `completionSerial` 触发。其他成员完成任务不会推进当前成员的城市。

新增、修改、转派、删除或重开任务可改变当前统计，但不直接写高场景阶段；新一次有效成果提交才可触发提升。团队构件颜色必须先有该成员在该项目内完成且有成果的任务，当前只开放有限颜色选择。

## 5. 3D 与界面

`WorldCanvas` 的画布覆盖窗口；`cameraScale` 维持旧版微缩模型在屏幕中的视觉大小。`CityScene` 采用当前网页的薄荷绿、浅粉、米白色系，参考图仅提供高低建筑、道路与广场的构成思路。枫眠谷、方寸之间和椰风屿分别使用四、三、五个成员模块节点，个人城市继续采用八阶段。精灵在个人空间仅显示本人并临时戴工程帽；普通配件仍保存在 `companions`，切换到团队场景时恢复。减少动态效果设置会减少场景动画。

六个悬浮面板复用同一 `FloatingWorkspace`，面板内数据由主入口按个人/团队空间提供。窗口较窄时变为手机抽屉。表单与任务对话框使用 Radix，关闭未保存任务编辑时需确认。

### 椰风屿接入

保留 `pond` 持久化键兼容旧项目，对外显示椰风屿。`Project.islandConstruction` 保存五模块 `owners` 成员 ID 与历史 `built` 节点。`utils/islandProgress.ts` 按本项目和负责人过滤、去重、按权重累计有效成果，使用整数权重比较 30% / 60% / 100% 阈值。`finishTask` 供提交成果、状态菜单与编辑器共用，原子保存任务、模块、城市和精灵；`rewardedTaskIds` 防止重开或转派后重复奖励。

迁移到 revision 4 前保存 `gridtogether-before-yefeng-isle`，幂等补齐第五位成员、精灵、城市和模块归属；不转派原任务，不以旧整体阶段推断五人历史。`IslandProgress` 面板只读，主站不引入验收页 CSS、滑块或第二个 Canvas。`WorldCanvas` 复用岛屿光照和手势，以 `useSceneMotion` 响应页面可见性和减少动态偏好；五位精灵按模块稳定放置在干沙面。独立验收页继续保留。

## 6. 后续接入方向

下一阶段先建立真实身份、团队、数据库权限与云文件，再考虑实时协作。迁移到 Supabase 时，仍由 `services/` 封装数据访问，界面与场景不应直接拼接数据库请求；`useAppStore` 继续只管理临时 UI。必须为项目与任务归属、个人可见范围、成果完成事务及云文件授权设计服务端规则，不能把本地演示的固定 `lin` 身份当作权限依据。

完整材质/构件编辑、子任务、专注工具、勋章、项目归档、Blender/GLB 资产和正式部署均为后续工作。保持单前端项目与清楚的模块职责，避免为尚未实现的功能建立空目录或虚构数据表。

## 7. 验证与维护

运行 `npm test` 检查进度、迁移、个人/团队事务、文件存取与相机比例；运行 `npm run build` 检查 TypeScript 和生产构建。重大功能变更后同步更新本文件与对应产品说明。当前已实现的业务链路以代码为准：任务 → 有效成果 → 加权进度 → 团队场景和个人城市。


## 方寸之间主网页接入（2026-10-22）

兼容既有 `dollhouse` 模板标识，显示名改为“方寸之间”；`WorldCanvas` 和 `TemplatePreview` 使用 `BoxHouseScene`，不再渲染旧 `DollhouseScene`。独立验收界面保留，主界面不挂载阶段滑块。

`Project.boxHouseConstruction` 存储 `owners: {shell,furniture,details}` 和 `built` 三模块最高节点；`utils/boxHouseProgress.ts` 维护三人归属、旧任务转交和进度推进。沿用当前项目本人有效成果的权重比例与 0/0.3/0.6/1 阈值，`resolveProgress` 管理箱体与家具依赖，已赚取节点先保留再呈现。`BoxHouseProgress` 只读展示每个模块的当前与下一形态。

Workspace `schemaRevision` 为 5，首次升级备份到 `gridtogether-before-fangcun`；旧任务和成果不复制或删除，额外负责人的箱屋任务转交细节负责人，活动作者和全局成员仍保留。`boxHouseMembers` 统一筛选箱屋任务选择器、成员面板、贡献页和场景精灵为三人，服务层拒绝第四人分配。岛屿五人映射沿用原规则。

任务成果、箱屋最高节点、精灵成长、个人城市与动态通过同一次本地事务保存。对重复完成、任务编辑与删除保持已有去重和不拆建规则；存储失败不更新内存。贴纸位置继续存储在独立贴纸键中，接入后不覆盖。

## 枫眠谷主网页接入（2026-10-26）

主入口 WorldCanvas 与 TemplatePreview 使用 CabinScene 替换旧 TreehouseScene；treehouse 持久化键继续沿用，对外名称为枫眠谷。主场景使用单个 Canvas，按 0.78 比例与 Y=-0.64 接入，保持微缩视觉；CabinLighting、CabinDragInput 衔接光照和原有手势，不导入独立验收页 CSS 或滑轨。

Project.cabinConstruction 保存四模块 owners 与历史最高 built 节点。utils/cabinProgress.ts 复用按项目/成员筛选、去重、有效成果和整数权重阈值，采用 0/30%/60%/100%。finishTask 原子保存任务、模块节点、城市、精灵和动态；重复完成不重复解锁，任务编辑、删除或重开不拆建。

Workspace schemaRevision 为 6。旧数据在 gridtogether-before-fengmian-valley 中备份，迁移缺失或重复归属，按现有成果初始化节点，不从旧 sceneStage 推断四份相同进度；额外第五人任务交给细节负责人，原 ID、成果、活动作者和全局成员保留。projectMembers 统一处理枫眠谷四人、方寸之间三人及椰风屿五人，用于任务选择器、成员面板、贡献页和居民；cabinIntegration 提供固定地面站位，CabinProgress 只读说明已解锁、实际呈现和依赖等待。

useSceneMotion 继续响应页面可见性和减少动态偏好。CabinScene 在隐藏时冻结相位，减少动态时回到静态；主树承重区固定，树体弯曲与鸟的停栖共用同一变形结果。

## 默认三场景体验（2026-10-26）

`services/scenePresets.ts` 在工作区规范化后检查三种模板，补齐缺失的类型，保留已有同类型自定义项目。首次无存档时生成三个项目并保存；旧存档缺少场景时先备份到 `gridtogether-before-scene-presets`，再补齐并升级为版本 7。已有任务、成果、项目归属、个人成长及建设节点继续沿用，不重置或重新复制原项目。

新示例使用原 seed 样例任务和各场景既有的成员/节点初始化规则，并为项目、任务和成果生成不冲突的 ID。已完成样例任务 ID 进入已奖励集合，防止重开后重复奖励；补齐不会主动增加个人城市历史阶段或精灵成长。已有三种场景时不新增内容，刷新不会重复生成或改变已有时间戳。新建项目的 4/3/5 人说明与实际模板保持一致。
