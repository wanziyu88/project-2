import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  FolderSimple,
  ListChecks,
  Users,
  FlowerLotus,
  Sparkle,
  SlidersHorizontal,
  PushPin,
  X,
  ArrowsOut,
  ArrowsIn,
} from "@phosphor-icons/react";
export type PanelId =
  "projects" | "tasks" | "team" | "results" | "pet" | "settings";
const baseEntries = [
  { id: "projects", label: "项目与场景", Icon: FolderSimple },
  { id: "tasks", label: "任务空间", Icon: ListChecks },
  { id: "team", label: "团队成员", Icon: Users },
  { id: "results", label: "团队成果", Icon: FlowerLotus },
  { id: "pet", label: "我的精灵", Icon: Sparkle },
  { id: "settings", label: "视角与设置", Icon: SlidersHorizontal },
] as const;
export function FloatingWorkspace({
  children,
  active,
  onActive,
  blocked,
  projectName,
  personal = false,
}: {
  children: (id: PanelId) => ReactNode;
  active: PanelId | null;
  onActive: (id: PanelId | null) => void;
  blocked: boolean;
  projectName: string;
  personal?: boolean;
}) {
  const entries = baseEntries.map((e) => ({
    ...e,
    label: personal
      ? (
          {
            tasks: "我的全部任务",
            team: "我的团队项目",
            results: "我的成果与进度",
          } as Partial<Record<PanelId, string>>
        )[e.id] || e.label
      : e.label,
  }));
  const [pinned, setPinned] = useState(false),
    [wide, setWide] = useState(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
      undefined,
    ),
    closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const buttons = useRef<Partial<Record<PanelId, HTMLButtonElement | null>>>(
    {},
  );
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const ignoreFocus = useRef(false);
  const current = useRef({ active, pinned, blocked });
  current.current = { active, pinned, blocked };
  const cancel = () => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
  };
  function open(id: PanelId, fix = false) {
    cancel();
    if (current.current.blocked) return;
    if (!fix && current.current.pinned && current.current.active !== id) return;
    onActive(id);
    if (fix) setPinned(true);
  }
  function close() {
    cancel();
    const id = current.current.active;
    onActive(null);
    setPinned(false);
    setWide(false);
    if (id) {
      ignoreFocus.current = true;
      buttons.current[id]?.focus();
      ignoreFocus.current = false;
    }
  }
  function leave() {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      const s = current.current;
      if (
        !s.pinned &&
        !s.blocked &&
        !panel.current?.contains(document.activeElement) &&
        !document.querySelector('[data-slot="dialog-content"]')
      )
        onActive(null);
    }, 450);
  }
  useEffect(
    () => () => {
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
    },
    [],
  );
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !document.querySelector('[data-slot="dialog-content"]') &&
        !blocked
      ) {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  });
  useEffect(() => {
    if (content.current) content.current.scrollTop = 0;
    if (!active) {
      setPinned(false);
      setWide(false);
    }
  }, [active]);
  return (
    <>
      <nav className="world-navigation" aria-label="工作区工具">
        {entries.map(({ id, label, Icon }) => (
          <div
            key={id}
            className={`edge-zone edge-${id}`}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              cancel();
              openTimer.current = setTimeout(() => open(id), 180);
            }}
            onPointerLeave={leave}
          >
            <button
              ref={(el) => {
                buttons.current[id] = el;
              }}
              className={`edge-trigger ${active === id ? "is-active" : ""}`}
              aria-label={label}
              aria-controls={`panel-${id}`}
              aria-expanded={active === id}
              onFocus={() => {
                if (!ignoreFocus.current) open(id);
              }}
              onClick={() => open(id, true)}
            >
              <Icon size={22} weight={active === id ? "duotone" : "regular"} />
              <span>{label}</span>
              {id === "projects" && <small>{projectName}</small>}
            </button>
          </div>
        ))}
      </nav>
      {active && (
        <div className="mobile-dismiss" onClick={close} aria-hidden="true" />
      )}
      <div
        ref={panel}
        className={`floating-panel panel-${active || "none"} ${wide ? "panel-wide" : ""}`}
        hidden={!active}
        onPointerEnter={cancel}
        onPointerLeave={leave}
        onFocusCapture={cancel}
        onBlurCapture={leave}
        onInputCapture={() => setPinned(true)}
      >
        <header className="floating-heading">
          <h1>
            <small className="space-caption">
              {personal ? "个人空间" : "团队项目"}
            </small>
            {entries.find((e) => e.id === active)?.label}
          </h1>
          <div>
            {active === "tasks" && (
              <button
                className="icon-button"
                aria-label={wide ? "收起工作区" : "展开工作区"}
                onClick={() => {
                  setWide((v) => !v);
                  setPinned(true);
                }}
              >
                {wide ? <ArrowsIn size={18} /> : <ArrowsOut size={18} />}
              </button>
            )}
            <button
              className={`icon-button ${pinned ? "selected" : ""}`}
              aria-label={pinned ? "取消固定面板" : "固定面板"}
              aria-pressed={pinned}
              onClick={() => setPinned((v) => !v)}
            >
              <PushPin size={18} weight={pinned ? "fill" : "regular"} />
            </button>
            <button
              className="icon-button"
              aria-label="关闭面板"
              onClick={close}
            >
              <X size={20} />
            </button>
          </div>
        </header>
        <div className="floating-content" ref={content}>
          {entries.map(({ id }) => (
            <section
              key={id}
              id={`panel-${id}`}
              aria-label={entries.find((e) => e.id === id)!.label}
              hidden={active !== id}
            >
              {children(id)}
            </section>
          ))}
        </div>
        <footer className="floating-footer" hidden={active === "projects"}>
          {pinned ? "已固定，可安心操作" : "移开收起 · 点击图钉固定"}
        </footer>
      </div>
    </>
  );
}
