import { BrandLogo } from "@/components/BrandLogo";
import { reconcileForestMap, presentForestMap, type ForestMapLayout } from "../scene/forest/forestMapLayout";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ProximityValues } from "../scene/forest/ForestProximity";
import { useForestHoverSound } from "../scene/forest/useForestHoverSound";
import { Canvas } from "@react-three/fiber";
import {
  Tree,
  List,
  X,
  Plus,
  Crosshair,
  ArrowUpRight,
  SlidersHorizontal,
  Clock,
  MapPin,
  ArrowRight,
  Check,
  Stack,
} from "@phosphor-icons/react";
import {
  PersonalForestScene,
  type ForestStats,
} from "../scene/forest/PersonalForestScene";
import {
  ForestCamera,
  INITIAL_VIEW,
  type CameraCommand,
  type ForestView,
} from "../scene/forest/ForestCamera";
import {
  appendMemory,
  indexMemories,
  queryMemories,
  intersectsForestView,
  memoryDate,
  plotCenter,
  TREE_NAMES,
  TERRAIN_NAMES,
  type ForestMemory,
} from "../scene/forest/forestState";
import { createForestFixtures, demoTask } from "../scene/forest/forestFixtures";
import {
  loadPreview,
  savePreview,
  FOREST_PREVIEW_KEY,
  FOREST_BACKUP_KEY,
  type PreviewState,
} from "./previewStorage";
import {
  IMPACTS,
  IMPACT_STYLE,
  type Impact,
} from "../scene/forest/forestPresentation";
import { useSceneMotion } from "../scene/useSceneMotion";
import { ForestMemoryWheel } from "./ForestMemoryWheel";
import "./forest-preview.css";

class ForestBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="forest-error">
        <Tree size={36} />
        <h2>森林暂时无法显示</h2>
        <p>任务记录仍可从右上角查看，请刷新重试。</p>
        <button onClick={() => location.reload()}>重新加载场景</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function load() {
  try {
    return loadPreview(window.localStorage);
  } catch {
    return {
      state: { records: createForestFixtures(), mode: "sample" as const },
      warning: "浏览器暂时无法保存，当前使用临时样例。",
      writable: false,
    };
  }
}
import type { Companion } from "@/types";


const FOREST_HOME: [number, number] = [2, 8];
const HOME: [number, number] = [0.5, 0.5];
export default function ForestPreview({
  embedded = false,
  pet,
  interactionBlocked = false,
  workspaceRecords = [],
  onRecordsChange,
  onCreateTask,
  reset = 0,
}: {
  embedded?: boolean;
  pet?: Companion;
  interactionBlocked?: boolean;
  workspaceRecords?: ForestMemory[];
  onRecordsChange?: (records: ForestMemory[]) => void;
  onCreateTask?: () => void;
  reset?: number;
}) {
  const [exploreHintVisible, setExploreHintVisible] = useState(true);
  const home = embedded ? FOREST_HOME : HOME;
  const [loaded] = useState(() =>
      embedded
        ? {
            state: { records: [] as ForestMemory[], mode: "empty" as const },
            warning: null,
            writable: true,
          }
        : load(),
    ),
    [saved, setSaved] = useState<PreviewState>(loaded.state);
  const [warning, setWarning] = useState(loaded.warning),
    [stress, setStress] = useState(false),
    [listOpen, setListOpen] = useState(false),
    [toolsOpen, setToolsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null),
    [hoveredId, setHoveredId] = useState<string | null>(null),
    [bornId, setBornId] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState(""),
    [search, setSearch] = useState(""),
    [outcomeOpen, setOutcomeOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState(""),
    [dateTo, setDateTo] = useState("");
  const [, setClickAnchor] = useState<[number, number] | null>(null);
  const [editing, setEditing] = useState(false),
    [draftImpact, setDraftImpact] = useState<Impact>(3);
  const introCancelled = useRef(false);
  const proximityValues = useRef<ProximityValues>(new Map());
  const [sceneEpoch, setSceneEpoch] = useState(0);
  const [view, setView] = useState<ForestView>(INITIAL_VIEW),
    [command, setCommand] = useState<CameraCommand>({
      serial: 0,
      type: "home",
      point: home,
    });
  useForestHoverSound(
    hoveredId,
    view.mode === "overview" &&
      !selectedId &&
      !listOpen &&
      !toolsOpen &&
      !interactionBlocked,
  );
  const [stats, setStats] = useState<ForestStats>({
      fps: 0,
      calls: 0,
      triangles: 0,
      visible: 0,
    }),
    [notice, setNotice] = useState("");
  const [pageVisible, setPageVisible] = useState(!document.hidden),
    [viewport, setViewport] = useState({
      width: window.innerWidth,
      height: window.innerHeight,
    });
  const motion = useSceneMotion(),
    card = useRef<HTMLElement>(null),
    canvasHost = useRef<HTMLDivElement>(null);
  const stressRecords = useMemo(
    () => (stress ? createForestFixtures(500) : []),
    [stress],
  );
  const sourceRecords = embedded
    ? workspaceRecords
    : stress
      ? stressRecords
      : saved.records;
  const mapKey = `gridtogether:forest-map:v3:${embedded ? "workspace" : "preview"}`;
  const mapState = useRef<ForestMapLayout | undefined>(undefined);
  const records = useMemo(() => {
    if (!mapState.current && !stress) {
      try { mapState.current = JSON.parse(localStorage.getItem(mapKey) ?? "null") ?? undefined; } catch { /* Old records remain untouched if layout cache is invalid. */ }
    }
    const layout = reconcileForestMap(sourceRecords, stress ? undefined : mapState.current);
    if (!stress) mapState.current = layout;
    return presentForestMap(sourceRecords, layout);
  }, [sourceRecords, stress, mapKey]);
  useEffect(() => {
    if (stress || !mapState.current) return;
    try { localStorage.setItem(mapKey, JSON.stringify(mapState.current)); } catch {
      setWarning("地图位置暂未保存；历史任务不受影响。");
    }
  }, [records, stress, mapKey]);
  const currentState = embedded
    ? { records: workspaceRecords, mode: "empty" as const }
    : saved;
  const previousRecords = useRef(records);
  useEffect(() => {
    if (embedded && records.length > previousRecords.current.length)
      setBornId(records.at(-1)?.id ?? null);
    previousRecords.current = records;
  }, [records, embedded]);
  useEffect(() => {
    if (embedded) {
      choose(null);
      issue("home", home);
    }
  }, [reset]);
  const index = useMemo(() => indexMemories(records), [records]);
  const visible = useMemo(
    () =>
      queryMemories(index, view.bounds).filter((r) =>
        intersectsForestView(
          r,
          view.center,
          view.width,
          viewport.width / viewport.height,
          view.yaw,
          view.elevation,
          view.targetY,
        ),
      ),
    [index, view, viewport],
  );
  const selected = records.find((r) => r.id === selectedId) ?? null;
  const listed = useMemo(
    () =>
      records
        .filter((r) => {
          const day = r.completedAt
            ? new Date(r.completedAt).toLocaleDateString("sv-SE", {
                timeZone: "Asia/Shanghai",
              })
            : "";
          return (
            (!projectFilter || r.projectId === projectFilter) &&
            (!search || `${r.taskTitle} ${r.projectName}`.includes(search)) &&
            (!dateFrom || day >= dateFrom) &&
            (!dateTo || (Boolean(day) && day <= dateTo))
          );
        })
        .slice()
        .reverse(),
    [records, projectFilter, search, dateFrom, dateTo],
  );
  const highlightIds = useMemo(
    () =>
      projectFilter || search || dateFrom || dateTo
        ? new Set(listed.map((r) => r.id))
        : undefined,
    [listed, projectFilter, search, dateFrom, dateTo],
  );
  const projects = useMemo(
    () => [
      ...new Map(records.map((r) => [r.projectId, r.projectName])).entries(),
    ],
    [records],
  );
  const issue = useCallback(
    (type: CameraCommand["type"], point?: [number, number]) =>
      setCommand((c) => ({ serial: c.serial + 1, type, point })),
    [],
  );
  const choose = useCallback((id: string | null, anchor?: [number, number]) => {
    setSelectedId(id);
    setOutcomeOpen(false);
    setEditing(false);
    if (id) introCancelled.current = true;
    setClickAnchor(anchor ?? null);
  }, []);
  const locate = (r: ForestMemory) => {
    choose(r.id);
    setListOpen(false);
    setToolsOpen(false);
  };
  useEffect(() => {
    if (!embedded && loaded.writable)
      try {
        savePreview(localStorage, loaded.state);
      } catch {
        setWarning("无法保存预览数据；请检查浏览器存储空间。原存档未覆盖。");
      }
  }, [loaded]);
  useEffect(() => {
    const resize = () =>
      setViewport({ width: innerWidth, height: innerHeight });
    const visibility = () => setPageVisible(!document.hidden);
    const escape = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !interactionBlocked &&
        !document.querySelector('[data-slot="dialog-content"]') &&
        (selectedId || listOpen || toolsOpen)
      ) {
        choose(null);
        setToolsOpen(false);
        setListOpen(false);
        canvasHost.current?.querySelector("canvas")?.focus();
      }
    };
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("keydown", escape);
    };
  }, [choose, interactionBlocked, selectedId, listOpen, toolsOpen]);
  useEffect(() => {
    if (selectedId) card.current?.focus({ preventScroll: true });
  }, [selectedId]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(t);
  }, [notice]);
  function commit(next: PreviewState) {
    if (embedded) {
      try {
        onRecordsChange?.(next.records);
        return true;
      } catch (e) {
        setWarning((e as Error).message);
        return false;
      }
    }
    if (!loaded.writable) {
      setNotice("原预览存档无法读取，已保留原数据；本次不覆盖保存。");
      return false;
    }
    try {
      savePreview(localStorage, next);
      setSaved(next);
      setWarning(null);
      return true;
    } catch {
      setWarning("保存失败，刚才的改动未生效；原预览数据仍保留。");
      return false;
    }
  }
  function preset(empty: boolean) {
    try {
      const raw = localStorage.getItem(FOREST_PREVIEW_KEY);
      if (raw && !localStorage.getItem(FOREST_BACKUP_KEY + "-preset"))
        localStorage.setItem(FOREST_BACKUP_KEY + "-preset", raw);
    } catch {
      setNotice("无法备份当前预览，本次保留原记录。");
      return;
    }
    if (
      !commit({
        mode: empty ? "empty" : "sample",
        records: empty ? [] : createForestFixtures(),
      })
    )
      return;
    setStress(false);
    choose(null);
    setBornId(null);
    setProjectFilter("");
    setSearch("");
    setDateFrom("");
    setDateTo("");
    issue("home", HOME);
    introCancelled.current = false;
    setSceneEpoch((v) => v + 1);
  }
  function add() {
    let n = saved.records.length;
    while (saved.records.some((r) => r.taskId === demoTask(n).taskId)) n++;
    const task = demoTask(n);
    task.completedAt = new Date().toISOString();
    task.taskTitle = `完成新的森林观察 · ${n + 1}`;
    const next = appendMemory(saved.records, task);
    if (commit({ ...saved, records: next })) {
      const r = next[next.length - 1];
      setBornId(r.id);
      setNotice("一份新的记忆已长成，可以点击“定位最新”查看。");
    }
  }
  function updateImpact() {
    if (!selected || stress) return;
    if (
      commit({
        ...currentState,
        records: currentState.records.map((r) =>
          r.id === selected.id
            ? { ...r, impact: draftImpact, visualVersion: 2 }
            : r,
        ),
      })
    ) {
      setEditing(false);
      setNotice("影响因子已保存，地块位置保持不变。");
    }
  }
  const cardStyle =
    viewport.width > 650
      ? {
          left: viewport.width - 326,
          top: Math.max(16, (viewport.height - 520) / 2),
        }
      : {};
  return (
    <div className={`forest-preview ${embedded ? "forest-embedded" : ""}`}>
      {embedded && exploreHintVisible && (
        <p className="forest-fixed-title" style={{ opacity: view.mode === "overview" ? 1 : 0, visibility: view.mode === "overview" ? "visible" : "hidden", transition: "opacity 120ms" }} aria-hidden={view.mode !== "overview"}><button type="button" className="forest-hint-text" aria-label="Drag to Explore Past Projects，点击隐藏提示" onClick={() => setExploreHintVisible(false)}>Drag to Explore Past Projects</button></p>
      )}
      <div
        className="forest-canvas"
        ref={canvasHost}
        data-records={records.length}
        data-visible-plots={visible.length}
        data-world-x={view.center[0].toFixed(2)}
        data-world-z={view.center[1].toFixed(2)}
        data-view-width={view.width.toFixed(2)}
        data-view-mode={view.mode}
        data-view-yaw={view.yaw.toFixed(3)}
        onPointerDownCapture={() => {
          introCancelled.current = true;
        }}
      >
        <ForestBoundary>
          <Canvas
            orthographic
            camera={{
              position: [24, 24.45, 24],
              zoom: 75,
              near: 0.1,
              far: 180,
            }}
            shadows
            dpr={[1, viewport.width < 650 ? 1.25 : 1.6]}
            frameloop={pageVisible ? "always" : "demand"}
            gl={{
              antialias: true,
              alpha: embedded,
              powerPreference: "high-performance",
            }}
          >
            <ForestCamera
              command={command}
              proximityValues={proximityValues}
              home={home}
              selected={selected}
              visible={visible}
              onView={setView}
              onSelect={choose}
              onHover={setHoveredId}
              motion={motion}
            />
            <PersonalForestScene allRecords={records}
              embedded={embedded}
              pet={embedded ? pet : undefined}
              petPaused={
                interactionBlocked ||
                listOpen ||
                toolsOpen ||
                view.mode !== "overview"
              }
              key={sceneEpoch}
              records={visible}
              origin={view.origin}
              center={view.center}
              viewWidth={view.width}
              proximityValues={proximityValues}
              overviewActive={view.mode === "overview"}
              detailActive={view.mode === "detail"}
              selectedId={selectedId}
              hoveredId={hoveredId}
              bornId={bornId}
              motion={motion}
              highlightIds={highlightIds}
              onStats={setStats}
              introCancelled={introCancelled}
            />
          </Canvas>
        </ForestBoundary>
      </div>
      {embedded ? (
        <header className="forest-heading">
          <a className="world-brand workspace-brand-link" href={import.meta.env.BASE_URL} aria-label="GridTogether，返回落地页" title="返回落地页">
            <BrandLogo />
          </a>
        </header>
      ) : (
        <header className="forest-heading">
          <div className="forest-brand">
            <BrandLogo />
            <span>/ 个人空间</span>
          </div>
          <h1>
            我的森林<span>。</span>
          </h1>
          <p>每一份完成，都在这里生长。</p>
        </header>
      )}
      {embedded ? (
        records.length > 0 && (
          <ForestMemoryWheel
            key={records.map(({ id }) => id).join(",")}
            records={records}
            hidden={interactionBlocked || !!selected}
            onOpen={locate}
          />
        )
      ) : (
        <div className="forest-top-actions">
          <span className="forest-preview-label">独立场景预览</span>
          <button
            className={`forest-record-button ${listOpen ? "active" : ""}`}
            aria-expanded={listOpen}
            aria-controls="forest-record-list"
            onClick={() => {
              setListOpen(!listOpen);
              setToolsOpen(false);
              choose(null);
            }}
          >
            <List size={18} />
            <span>任务记忆</span>
            <b>{records.length}</b>
          </button>
        </div>
      )}
      {!records.length && (
        <div className="forest-empty">
          <Tree size={32} weight="light" />
          <h2>森林，从第一份完成开始</h2>
          <p>完成一项任务，就会长出一块属于它的森林。</p>
          <button onClick={embedded ? onCreateTask : add}>
            {embedded ? "创建我的任务" : "试着留下第一份记忆"}{" "}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
      {!embedded && (
        <>
          <div className="forest-place-label">
            <span className="forest-dot" />{" "}
            {embedded
              ? "个人森林"
              : stress
                ? "性能验收森林"
                : "林小满的示例森林"}
            <span>
              {projects.length} 个项目 · {records.length} 份记忆
            </span>
          </div>
          <nav className="forest-dock" aria-label="森林浏览工具">
            <button
              title="回到起点"
              aria-label="回到起点"
              onClick={() => issue("home", HOME)}
            >
              <Crosshair size={19} />
            </button>
            <button
              className="forest-latest"
              disabled={!records.length}
              onClick={() => {
                if (records.length) {
                  choose(null);
                  issue("focus", plotCenter(records[records.length - 1]));
                }
              }}
            >
              <ArrowUpRight size={18} />
              <span>定位最新</span>
            </button>
            {!embedded && (
              <>
                {" "}
                <i />
                <button
                  aria-label="预览设置"
                  title="预览设置"
                  aria-expanded={toolsOpen}
                  onClick={() => {
                    setToolsOpen(!toolsOpen);
                    setListOpen(false);
                  }}
                >
                  <SlidersHorizontal size={19} />
                </button>
              </>
            )}
          </nav>
          <p className="forest-gesture-hint">
            <span>拖动平移</span>
            <span>{selected ? "关闭卡片返回总览" : "固定浏览尺度"}</span>
            <span>点击地块查看</span>
          </p>
        </>
      )}
      {listOpen && (
        <aside
          id="forest-record-list"
          className="forest-panel forest-list"
          aria-label="任务记忆列表"
        >
          <div className="forest-panel-heading">
            <div>
              <small>FOREST ARCHIVE</small>
              <h2>
                任务记忆 <span>{records.length}</span>
              </h2>
            </div>
            <button
              className="forest-icon-button"
              aria-label="关闭任务记忆"
              onClick={() => setListOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
          <div className="forest-filters">
            <input
              aria-label="搜索任务记忆"
              placeholder="寻找一份记忆…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="按项目筛选"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="">全部项目</option>
              {projects.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <details className="forest-date-filter">
              <summary>按完成日期筛选</summary>
              <div>
                <label>
                  开始日期
                  <input
                    type="date"
                    value={dateFrom}
                    aria-label="开始日期"
                    onInput={(e) => setDateFrom(e.currentTarget.value)}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </label>
                <label>
                  结束日期
                  <input
                    type="date"
                    value={dateTo}
                    aria-label="结束日期"
                    onInput={(e) => setDateTo(e.currentTarget.value)}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </label>
              </div>
              <button
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
              >
                清除日期筛选
              </button>
            </details>
          </div>
          <div className="forest-records">
            {listed.slice(0, 100).map((r) => (
              <button
                className="forest-record-row"
                key={r.id}
                onClick={() => locate(r)}
              >
                <span className={`forest-tree-symbol ${r.recipe.terrain}`}>
                  <Tree size={20} weight="duotone" />
                </span>
                <span>
                  <strong>{r.taskTitle}</strong>
                  <small>
                    {r.projectName} · {memoryDate(r)} · 影响 {r.impact ?? 3}
                  </small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            ))}
            {!listed.length && (
              <p className="forest-muted">还没有符合条件的记录。</p>
            )}
            {listed.length > 100 && (
              <p className="forest-muted">
                当前展示最近 100 条，可搜索定位其他记录。
              </p>
            )}
          </div>
          <div className="forest-list-footer">
            <Check size={14} /> 选择记录可定位到对应地块
          </div>
        </aside>
      )}
      {selected && (
        <aside
          className="forest-panel forest-task-card"
          style={cardStyle}
          ref={card}
          tabIndex={-1}
          role="dialog"
          aria-labelledby="forest-task-title"
          data-task-id={selected.taskId}
        >
          <div className="forest-card-top">
            <span>
              <span className="forest-dot" />
              {selected.source === "demo" ? "演示记录" : "完成记录"}
            </span>
            <button
              className="forest-icon-button"
              aria-label="关闭任务详情"
              onClick={() => choose(null)}
            >
              <X size={18} />
            </button>
          </div>
          <div className="forest-card-tree">
            <Tree size={28} weight="duotone" />
            <span>
              {TREE_NAMES[selected.recipe.tree]}
              <small>{TERRAIN_NAMES[selected.recipe.terrain]}</small>
            </span>
          </div>
          <h2 id="forest-task-title">{selected.taskTitle}</h2>
          <div className="forest-task-meta">
            <p>
              <MapPin size={15} />
              {selected.projectName}
              <span>团队项目</span>
            </p>
            <p>
              <Clock size={15} />
              <span>
                {selected.dateSource === "deliverable"
                  ? "成果记录时间"
                  : "完成时间"}
              </span>
            </p>
            <strong>{memoryDate(selected)}</strong>
          </div>
          <button
            className="forest-outcome-button"
            aria-expanded={outcomeOpen}
            onClick={() => setOutcomeOpen(!outcomeOpen)}
          >
            查看成果记录 <ArrowRight size={16} />
          </button>
          {outcomeOpen && <p className="forest-outcome">{selected.outcome}</p>}
          <div className="forest-impact" data-impact={selected.impact ?? 3}>
            <div>
              <span>
                影响因子 <b>{selected.impact ?? 3}</b>
              </span>
              <button
                disabled={stress}
                onClick={() => {
                  setDraftImpact(selected.impact ?? 3);
                  setEditing(!editing);
                }}
              >
                调整影响因子
              </button>
            </div>
            {editing && (
              <>
                <div
                  className="forest-impact-levels"
                  role="group"
                  aria-label="选择影响因子"
                >
                  {IMPACTS.map((level) => (
                    <button
                      key={level}
                      aria-label={`影响因子 ${level}`}
                      aria-pressed={draftImpact === level}
                      onClick={() => setDraftImpact(level)}
                      style={
                        {
                          "--impact-color": IMPACT_STYLE[level].leaf,
                        } as React.CSSProperties
                      }
                    >
                      {level}
                    </button>
                  ))}
                </div>
                <p>调整地台与树木的体量和色阶，位置保持固定。</p>
                <button className="forest-impact-save" onClick={updateImpact}>
                  保存影响因子
                </button>
              </>
            )}
          </div>
          <p className="forest-card-caption">
            由 {selected.ownerAtCompletion} 留下的第{" "}
            {records.indexOf(selected) + 1} 份记忆
          </p>
        </aside>
      )}
      {!embedded && toolsOpen && (
        <aside className="forest-panel forest-tools" aria-label="独立预览设置">
          <div className="forest-panel-heading">
            <div>
              <small>SCENE PREVIEW</small>
              <h2>预览设置</h2>
            </div>
            <button
              className="forest-icon-button"
              aria-label="关闭预览设置"
              onClick={() => setToolsOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
          <p>此页面使用独立示例数据，不影响主网页。</p>
          <div className="forest-preset-buttons">
            <button onClick={() => preset(true)}>空场景</button>
            <button onClick={() => preset(false)}>载入紧凑示例</button>
            <button
              aria-pressed={stress}
              onClick={() => {
                setStress(!stress);
                choose(null);
                setBornId(null);
                setProjectFilter("");
                issue("home", HOME);
              }}
            >
              {stress ? "退出压力预览" : "500 条压力预览"}
            </button>
          </div>
          <button className="forest-add" disabled={stress} onClick={add}>
            <Plus size={17} /> 模拟完成一项任务
          </button>
          <p className="forest-muted">
            新增地块自动保存，刷新后位置不变。压力预览只在内存中运行。
          </p>
          <details className="forest-diagnostics">
            <summary>
              <Stack size={14} /> 性能信息
            </summary>
            <dl>
              <div>
                <dt>当前帧率</dt>
                <dd>{stats.fps} FPS</dd>
              </div>
              <div>
                <dt>已加载地块</dt>
                <dd>
                  {visible.length} / {records.length}
                </dd>
              </div>
              <div>
                <dt>渲染调用</dt>
                <dd>{stats.calls}</dd>
              </div>
              <div>
                <dt>三角面</dt>
                <dd>{stats.triangles.toLocaleString()}</dd>
              </div>
            </dl>
          </details>
        </aside>
      )}
      {warning && (
        <div className="forest-warning" role="alert">
          {warning}
        </div>
      )}
      <div
        className={`forest-notice ${notice ? "shown" : ""}`}
        role="status"
        aria-live="polite"
      >
        {notice}
      </div>
    </div>
  );
}
