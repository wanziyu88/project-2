import Dock from "@/components/dock/Dock";
import { useSceneMotion } from "@/scene/useSceneMotion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  FolderSimple,
  User,
  PauseCircle,
  CalendarBlank,
  Users,
  FlowerLotus,
  Tree,
  PushPin,
  X,
} from "@phosphor-icons/react";
import { ForestHomeIcon } from "./ForestHomeIcons";

export type PanelId =
  "projects" | "tasks" | "team" | "results" | "pet" | "settings" | "account";
const commonEntries = [
  { id: "tasks", label: "Calendar", Icon: CalendarBlank },
  { id: "pet", label: "Companion", Icon: PauseCircle },
  { id: "projects", label: "Projects", Icon: FolderSimple },
  { id: "account", label: "Account", Icon: User },
] as const;
export function FloatingWorkspace({
  children,
  active,
  onActive,
  blocked,
  personal = false,
  onPersonal,
}: {
  children: (id: PanelId) => ReactNode;
  active: PanelId | null;
  onActive: (id: PanelId | null) => void;
  blocked: boolean;
  personal?: boolean;
  onPersonal: () => void;
}) {
  const entries = personal
    ? commonEntries
    : ([
        ...commonEntries.slice(0, 3),
        { id: "team", label: "Team Members", Icon: Users },
        { id: "results", label: "Team Deliverables", Icon: FlowerLotus },
        commonEntries[3],
      ] as const);
  const [pinned, setPinned] = useState(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
      undefined,
    ),
    closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const buttons = useRef<Partial<Record<PanelId, HTMLButtonElement | null>>>(
    {},
  );
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const motion = useSceneMotion();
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
    if (fix) {
      setPinned(true);
      requestAnimationFrame(() =>
        panel.current?.focus({ preventScroll: true }),
      );
    }
  }
  function close() {
    cancel();
    const id = current.current.active;
    onActive(null);
    setPinned(false);

    if (id) {
      buttons.current[id]?.focus();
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
    if (!active) setPinned(false);
  }, [active]);
  return (
    <>
      <Dock
        className="workspace-dock"
        label="Workspace navigation"
        baseItemSize={44}
        magnification={motion ? 57 : 44}
        distance={86}
        panelHeight={60}
        gap={6}
        theme="light"
        tiles={false}
        bounce={false}
        showLabels={false}
        showIndicators={false}
        items={(() => {
          const forest = {
            label: "Personal Forest",
            centered: true,
            icon: <Tree size={31.2} weight="duotone" aria-hidden="true" />,
            onClick: onPersonal,
            buttonProps: {
              disabled: blocked,
              "aria-current": personal ? "page" : undefined,
              onPointerEnter: cancel,
              onPointerLeave: leave,
            },
          } as const;
          const items = entries.map(({ id, label, Icon }) => ({
            label,
            className: active === id ? "is-active" : undefined,
            icon: id === "team" || id === "results"
              ? <Icon size={24} weight={active === id ? "duotone" : "regular"} aria-hidden="true" />
              : <ForestHomeIcon id={id} />,
            onClick: () => active === id && (pinned || id === "tasks") ? close() : open(id, true),
            buttonRef: (el: HTMLButtonElement | null) => { buttons.current[id] = el; },
            buttonProps: {
              disabled: blocked,
              "aria-controls": `panel-${id}`,
              "aria-expanded": active === id,
              onPointerEnter: (event: React.PointerEvent<HTMLButtonElement>) => {
                cancel();
                if (!personal && id !== "tasks" && event.pointerType === "mouse")
                  openTimer.current = setTimeout(() => open(id), 180);
              },
              onPointerLeave: leave,
            },
          }));
          const middle = items.length / 2;
          return [...items.slice(0, middle), forest, ...items.slice(middle)];
        })()}
      />
      {active && (
        <div className="mobile-dismiss" onClick={close} aria-hidden="true" />
      )}
      <div
        ref={panel}
        tabIndex={-1}
        role="region"
        aria-label={entries.find((e) => e.id === active)?.label}
        className={`floating-panel forest-home-panel unified-workspace-panel panel-${active || "none"}`}
        hidden={!active}
        onPointerEnter={cancel}
        onPointerLeave={leave}
        onFocusCapture={cancel}
        onBlurCapture={leave}
        onInputCapture={() => setPinned(true)}
      >
        {active !== "tasks" && <header className="floating-heading">
          <h1>

            {entries.find((e) => e.id === active)?.label}
          </h1>
          <div>
            <button
              className={`icon-button ${pinned ? "selected" : ""}`}
              aria-label={pinned ? "Unpin panel" : "Pin panel"}
              aria-pressed={pinned}
              onClick={() => setPinned((v) => !v)}
            >
              <PushPin size={18} weight={pinned ? "fill" : "regular"} />
            </button>
            <button
              className="icon-button"
              aria-label="Close panel"
              onClick={close}
            >
              <X size={20} />
            </button>
          </div>
        </header>}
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
      </div>
    </>
  );
}
