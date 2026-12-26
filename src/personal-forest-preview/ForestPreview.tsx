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
  type ForestTreeHover,
} from "../scene/forest/ForestCamera";
import {
  appendMemory,
  indexMemories,
  queryMemories,
  intersectsForestView,
  memoryDate,
  plotCenter,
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
import { ForestMemoryImage } from "./ForestMemoryImage";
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
        <h2>Couldn't load the forest</h2>
        <p>Open your task history or reload the scene.</p>
        <button onClick={() => location.reload()}>Reload Scene</button>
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
      warning: "Local storage is unavailable. This preview is temporary.",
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
  onPetInteraction,
  reset = 0,
}: {
  embedded?: boolean;
  pet?: Companion;
  interactionBlocked?: boolean;
  workspaceRecords?: ForestMemory[];
  onRecordsChange?: (records: ForestMemory[]) => void;
  onCreateTask?: () => void;
  onPetInteraction?: () => void;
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
    [treeHover, setTreeHover] = useState<ForestTreeHover | null>(null),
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
  const petInteraction = useRef<import("@/scene/forest/ForestCamera").ForestPetInteraction | null>(null);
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
    return presentForestMap(sourceRecords, layout).map(record => {
      if (record.source !== "demo" || !record.taskId.startsWith("forest-demo-")) return record;
      const suffix = / · 记录 (\d+)$/.exec(record.taskTitle);
      const taskTitle = demoEnglish(suffix ? record.taskTitle.slice(0, suffix.index) : record.taskTitle);
      return {
        ...record,
        taskTitle: suffix ? `${taskTitle} · Record ${suffix[1]}` : taskTitle,
        projectName: demoEnglish(record.projectName),
        ownerAtCompletion: demoEnglish(record.ownerAtCompletion),
        outcome: record.outcome.includes("此内容为独立森林预览的演示成果")
          ? `Demo deliverable for “${taskTitle}.” Available only in the standalone forest preview.`
          : record.outcome,
      };
    });
  }, [sourceRecords, stress, mapKey]);
  useEffect(() => {
    if (stress || !mapState.current) return;
    try { localStorage.setItem(mapKey, JSON.stringify(mapState.current)); } catch {
      setWarning("Couldn't save the map position.");
    }
  }, [records, stress, mapKey]);
  const currentState = embedded
    ? { records: workspaceRecords, mode: "empty" as const }
    : saved;
  const hoveredTree = embedded && treeHover && view.mode === "overview" &&
    !selectedId && !listOpen && !toolsOpen && !interactionBlocked
    ? records.find((record) => record.id === treeHover.id)
    : undefined;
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
        setWarning("Couldn't save the preview. Check browser storage.");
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
      setNotice("Couldn't read the preview. Saved data is intact.");
      return false;
    }
    try {
      savePreview(localStorage, next);
      setSaved(next);
      setWarning(null);
      return true;
    } catch {
      setWarning("Couldn't save. Existing data is intact.");
      return false;
    }
  }
  function preset(empty: boolean) {
    try {
      const raw = localStorage.getItem(FOREST_PREVIEW_KEY);
      if (raw && !localStorage.getItem(FOREST_BACKUP_KEY + "-preset"))
        localStorage.setItem(FOREST_BACKUP_KEY + "-preset", raw);
    } catch {
      setNotice("Backup failed. Existing records are intact.");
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
    task.taskTitle = `Complete a forest observation · ${n + 1}`;
    const next = appendMemory(saved.records, task);
    if (commit({ ...saved, records: next })) {
      const r = next[next.length - 1];
      setBornId(r.id);
      setNotice("Record added. Select Show Latest to find its plot.");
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
      setNotice("Impact updated.");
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
        <p className="forest-fixed-title" style={{ opacity: view.mode === "overview" ? 1 : 0, visibility: view.mode === "overview" ? "visible" : "hidden", transition: "opacity 120ms" }} aria-hidden={view.mode !== "overview"}><button type="button" className="forest-hint-text" aria-label="Drag to pan. Scroll to zoom. Click to dismiss." onClick={() => setExploreHintVisible(false)}>Drag to pan · Scroll to zoom</button></p>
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
              onTreeHover={embedded ? setTreeHover : undefined}
              petInteraction={embedded ? petInteraction : undefined}
              onPetInteraction={onPetInteraction}
              wheelZoom={embedded}
              motion={motion}
            />
            <PersonalForestScene allRecords={records}
              embedded={embedded}
              pet={embedded ? pet : undefined}
              petInteraction={embedded ? petInteraction : undefined}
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
      {hoveredTree && treeHover && (
        <ForestMemoryImage
          record={hoveredTree}
          hover={treeHover}
          width={viewport.width}
          height={viewport.height}
        />
      )}
      {embedded ? (
        <header className="forest-heading">
          <a className="world-brand workspace-brand-link" href={import.meta.env.BASE_URL} aria-label="GridTogether home" title="Back to home">
            <BrandLogo />
          </a>
        </header>
      ) : (
        <header className="forest-heading">
          <div className="forest-brand">
            <BrandLogo />
            <span>/ Personal Workspace</span>
          </div>
          <h1>
            Personal Forest
          </h1>
          <p>Browse completed work by project.</p>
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
          <span className="forest-preview-label">Standalone Scene Preview</span>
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
            <span>Task History</span>
            <b>{records.length}</b>
          </button>
        </div>
      )}
      {!records.length && (
        <div className="forest-empty">
          <Tree size={32} weight="light" />
          <h2>No task history yet</h2>
          <p>Complete a task with a deliverable to add its plot to the forest.</p>
          <button onClick={embedded ? onCreateTask : add}>
            {embedded ? "New Task" : "Simulate Completion"}{" "}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
      {!embedded && (
        <>
          <div className="forest-place-label">
            <span className="forest-dot" />{" "}
            {embedded
              ? "Personal Forest"
              : stress
                ? "Forest Performance Test"
                : "Demo Forest"}
            <span>
              {projects.length} projects · {records.length} records
            </span>
          </div>
          <nav className="forest-dock" aria-label="Forest navigation">
            <button
              title="Reset view"
              aria-label="Reset view"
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
              <span>Show Latest</span>
            </button>
            {!embedded && (
              <>
                {" "}
                <i />
                <button
                  aria-label="Preview Settings"
                  title="Preview Settings"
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
            <span>Drag to pan</span>
            <span>{selected ? "Close details to return to the overview" : "Scroll to zoom"}</span>
            <span>Select a plot for details</span>
          </p>
        </>
      )}
      {listOpen && (
        <aside
          id="forest-record-list"
          className="forest-panel forest-list"
          aria-label="Task history list"
        >
          <div className="forest-panel-heading">
            <div>
              <small>FOREST ARCHIVE</small>
              <h2>
                Task History <span>{records.length}</span>
              </h2>
            </div>
            <button
              className="forest-icon-button"
              aria-label="Close task history"
              onClick={() => setListOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
          <div className="forest-filters">
            <input
              aria-label="Search task history"
              placeholder="Search task history…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter by project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="">All Projects</option>
              {projects.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <details className="forest-date-filter">
              <summary>Filter by completion date</summary>
              <div>
                <label>
                  Start date
                  <input
                    type="date"
                    value={dateFrom}
                    aria-label="Start date"
                    onInput={(e) => setDateFrom(e.currentTarget.value)}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </label>
                <label>
                  End date
                  <input
                    type="date"
                    value={dateTo}
                    aria-label="End date"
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
                Clear Dates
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
                    {r.projectName} · {memoryDate(r)} · Impact {r.impact ?? 3}
                  </small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            ))}
            {!listed.length && (
              <p className="forest-muted">No matching records</p>
            )}
            {listed.length > 100 && (
              <p className="forest-muted">
                Showing the 100 most recent records. Search to find older ones.
              </p>
            )}
          </div>
          <div className="forest-list-footer">
            <Check size={14} /> Select a record to find its plot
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
            <h2 id="forest-task-title">{selected.taskTitle}</h2>
            <button
              className="forest-icon-button"
              aria-label="Close task details"
              onClick={() => choose(null)}
            >
              <X size={18} />
            </button>
          </div>
          <div className="forest-task-meta">
            <p>
              <MapPin size={15} />
              {selected.projectName}
              <span>Team Projects</span>
            </p>
            <p className="forest-task-date">
              <Clock size={15} />
              <span>
                {selected.dateSource === "deliverable"
                  ? "Submitted"
                  : "Completed"}
              </span>
              <strong>{memoryDate(selected)}</strong>
            </p>
          </div>
          <button
            className="forest-outcome-button"
            aria-expanded={outcomeOpen}
            onClick={() => setOutcomeOpen(!outcomeOpen)}
          >
            View Deliverables <ArrowRight size={16} />
          </button>
          {outcomeOpen && <p className="forest-outcome">{selected.outcome}</p>}
          <div className="forest-impact" data-impact={selected.impact ?? 3}>
            <div>
              <span>
                Impact <b>{selected.impact ?? 3}</b>
              </span>
              <button
                disabled={stress}
                onClick={() => {
                  setDraftImpact(selected.impact ?? 3);
                  setEditing(!editing);
                }}
              >
                Edit Impact
              </button>
            </div>
            {editing && (
              <>
                <div
                  className="forest-impact-levels"
                  role="group"
                  aria-label="Select impact"
                >
                  {IMPACTS.map((level) => (
                    <button
                      key={level}
                      aria-label={`Impact ${level}`}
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
                <p>Impact controls the size and color of the plot and its tree.</p>
                <button className="forest-impact-save" onClick={updateImpact}>
                  Save Impact
                </button>
              </>
            )}
          </div>
        </aside>
      )}
      {!embedded && toolsOpen && (
        <aside className="forest-panel forest-tools" aria-label="Standalone preview settings">
          <div className="forest-panel-heading">
            <div>
              <small>SCENE PREVIEW</small>
              <h2>Preview Settings</h2>
            </div>
            <button
              className="forest-icon-button"
              aria-label="Close preview settings"
              onClick={() => setToolsOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
          <p>This preview uses a separate data set.</p>
          <div className="forest-preset-buttons">
            <button onClick={() => preset(true)}>Empty Scene</button>
            <button onClick={() => preset(false)}>Load Compact Demo</button>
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
              {stress ? "Exit Stress Test" : "Stress Test · 500 Records"}
            </button>
          </div>
          <button className="forest-add" disabled={stress} onClick={add}>
            <Plus size={17} /> Simulate Completion
          </button>
          <p className="forest-muted">
            New plots save automatically. Stress tests are session-only.
          </p>
          <details className="forest-diagnostics">
            <summary>
              <Stack size={14} /> Performance
            </summary>
            <dl>
              <div>
                <dt>Frame Rate</dt>
                <dd>{stats.fps} FPS</dd>
              </div>
              <div>
                <dt>Loaded Plots</dt>
                <dd>
                  {visible.length} / {records.length}
                </dd>
              </div>
              <div>
                <dt>Draw Calls</dt>
                <dd>{stats.calls}</dd>
              </div>
              <div>
                <dt>Triangles</dt>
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
import { demoEnglish } from "@/services/demoEnglish";
