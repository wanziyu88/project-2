import { useEffect, useState } from "react";
import { CaretDown, ClockCounterClockwise, Timer } from "@phosphor-icons/react";
import type { Task } from "@/types";
import { focusHistoryKey, readFocusHistory, type FocusMode, type FocusRecord } from "@/utils/focusHistory";
import { demoEnglish } from "@/services/demoEnglish";

type FocusSession = {
  id: string;
  taskId: string | null;
  title: string;
  mode: FocusMode;
  durationMs: number;
  elapsedMs: number;
  runningSince: number | null;
  finished: boolean;
  finishedAt?: number;
};

const storageKey = "gt-forest-focus";
const other = "__other__";
const recordDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function loadSession(): FocusSession | null {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (raw) {
      const saved = JSON.parse(raw) as FocusSession | null;
      if (
        saved &&
        typeof saved.title === "string" &&
        (saved.mode === "up" || saved.mode === "down") &&
        Number.isFinite(saved.durationMs) &&
        saved.durationMs > 0 &&
        Number.isFinite(saved.elapsedMs) &&
        saved.elapsedMs >= 0 &&
        (saved.runningSince === null || Number.isFinite(saved.runningSince))
      )
        return {
          ...saved,
          id: saved.id ?? crypto.randomUUID(),
          finishedAt: saved.finished
            ? (saved.finishedAt ?? Date.now())
            : undefined,
        };
    }
  } catch {
    // The timer can run for the current page without session storage.
  }
  return null;
}

function elapsedAt(session: FocusSession, now: number) {
  const running =
    session.runningSince === null ? 0 : Math.max(0, now - session.runningSince);
  return Math.min(session.durationMs, session.elapsedMs + running);
}

function formatTime(milliseconds: number, roundUp = false) {
  const seconds = (roundUp ? Math.ceil : Math.floor)(milliseconds / 1_000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function ForestFocusTimer({
  tasks,
  onSubmit,
}: {
  tasks: Task[];
  onSubmit: (id: string) => void;
}) {
  const [taskId, setTaskId] = useState("");
  const [mode, setMode] = useState<FocusMode>("down");
  const [minutes, setMinutes] = useState("25");
  const [session, setSession] = useState(loadSession);
  const [now, setNow] = useState(Date.now);
  const [records, setRecords] = useState(() => {
    try {
      return readFocusHistory();
    } catch {
      return [];
    }
  });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState<string>();
  const [noteStatus, setNoteStatus] = useState("");
  const runningSince = session?.runningSince ?? null;
  const elapsed = session ? elapsedAt(session, now) : 0;
  const recordedNote =
    records.find((record) => record.id === session?.id)?.note ?? "";

  function saveRecord(finishedSession: FocusSession, note?: string) {
    const previous = readFocusHistory();
    const existing = previous.find(
      (record) => record.id === finishedSession.id,
    );
    if (existing && note === undefined) return previous;
    const record: FocusRecord = {
      id: finishedSession.id,
      title: finishedSession.title,
      mode: finishedSession.mode,
      elapsedMs: finishedSession.elapsedMs,
      finishedAt: finishedSession.finishedAt ?? Date.now(),
      note: note ?? "",
    };
    const next = [
      record,
      ...previous.filter((item) => item.id !== record.id),
    ].sort((a, b) => b.finishedAt - a.finishedAt);
    localStorage.setItem(focusHistoryKey, JSON.stringify(next));
    return next;
  }

  useEffect(() => {
    if (!session?.finished) return;
    try {
      setRecords(saveRecord(session));
    } catch {
      setNoteStatus("Couldn't save this session. Try again.");
    }
  }, [session]);

  useEffect(() => {
    try {
      if (session) sessionStorage.setItem(storageKey, JSON.stringify(session));
      else sessionStorage.removeItem(storageKey);
    } catch {
      /* Session persistence is optional. */
    }
  }, [session]);

  useEffect(() => {
    if (runningSince === null) return;
    const update = () => {
      const time = Date.now();
      setNow(time);
      setSession((current) => {
        if (
          !current ||
          current.runningSince === null ||
          elapsedAt(current, time) < current.durationMs
        )
          return current;
        return {
          ...current,
          elapsedMs: current.durationMs,
          runningSince: null,
          finished: true,
          finishedAt:
            current.runningSince + current.durationMs - current.elapsedMs,
        };
      });
    };
    update();
    const tick = window.setInterval(update, 250);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", update);
    };
  }, [runningSince]);

  const target = tasks.find((task) => task.id === taskId);
  const duration = Number(minutes);
  const canStart =
    (Boolean(target) || taskId === other) &&
    Number.isInteger(duration) &&
    duration >= 1 &&
    duration <= 240;
  const linkedTask = tasks.find((task) => task.id === session?.taskId);

  function start() {
    if (!canStart) return;
    const time = Date.now();
    setNow(time);
    setSession({
      id: crypto.randomUUID(),
      taskId: target?.id ?? null,
      title: target?.title ?? "Other",
      mode,
      durationMs: duration * 60_000,
      elapsedMs: 0,
      runningSince: time,
      finished: false,
    });
  }

  function pauseOrFinish(finish: boolean) {
    const time = Date.now();
    setNow(time);
    setSession((current) => {
      if (!current || current.finished) return current;
      const spent = elapsedAt(current, time);
      return {
        ...current,
        elapsedMs: spent,
        runningSince:
          !finish && current.runningSince === null && spent < current.durationMs
            ? time
            : null,
        finished: finish || spent >= current.durationMs,
        finishedAt: finish || spent >= current.durationMs ? time : undefined,
      };
    });
  }

  function saveNote(startAgain = false) {
    if (!session?.finished) return;
    try {
      setRecords(saveRecord(session, noteDraft?.trim()));
      setNoteStatus(startAgain ? "" : "Note saved.");
      setNoteDraft(undefined);
      if (startAgain) setSession(null);
    } catch {
      setNoteStatus("Couldn't save this session. Try again.");
    }
  }

  return (
    <>
      <section className="forest-focus" aria-labelledby="forest-focus-heading">
        <h3 id="forest-focus-heading">
          <Timer size={18} aria-hidden="true" /> Start Focus
        </h3>
        {!session ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              start();
            }}
          >
            <label>
              Task
              <select
                value={target || taskId === other ? taskId : ""}
                onChange={(event) => setTaskId(event.target.value)}
                required
              >
                <option value="" disabled>
                  Select a task
                </option>
                {tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
                <option value={other}>Other</option>
              </select>
            </label>
            <div className="forest-focus-fields">
              <label>
                Timer Mode
                <select
                  value={mode}
                  onChange={(event) => setMode(event.target.value as FocusMode)}
                >
                  <option value="down">Countdown</option>
                  <option value="up">Count Up</option>
                </select>
              </label>
              <label>
                Duration (min)
                <input
                  type="number"
                  min={1}
                  max={240}
                  step={1}
                  value={minutes}
                  onChange={(event) => setMinutes(event.target.value)}
                  required
                />
              </label>
            </div>
            <button className="primary-button" disabled={!canStart}>
              Start Timer
            </button>
          </form>
        ) : (
          <div className="forest-focus-session">
            <strong className="forest-focus-task">{demoEnglish(session.title)}</strong>
            <span role="status">
              {session.finished
                ? elapsed === session.durationMs
                  ? "Focus goal reached"
                  : "Session complete"
                : runningSince === null
                  ? "Paused"
                  : "Focusing"}
            </span>
            <div className="forest-focus-clock" role="timer">
              {formatTime(
                !session.finished && session.mode === "down"
                  ? session.durationMs - elapsed
                  : elapsed,
                !session.finished && session.mode === "down",
              )}
            </div>
            <small>
              {session.finished
                ? "Session duration"
                : `Goal: ${session.durationMs / 60_000} min`}
            </small>
            {session.finished && (
              <div className="forest-focus-note">
                <label>
                  Add a session note
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="Note your progress or next steps"
                    value={noteDraft ?? recordedNote}
                    onChange={(event) => {
                      setNoteDraft(event.target.value);
                      setNoteStatus("");
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => saveNote()}
                >
                  Save Note
                </button>
                {noteStatus && <p role="status">{noteStatus}</p>}
              </div>
            )}
            <div className="forest-focus-actions">
              {session.finished ? (
                <>
                  {linkedTask && (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => onSubmit(linkedTask.id)}
                    >
                      Complete / Upload
                    </button>
                  )}
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => saveNote(true)}
                  >
                    New Session
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => pauseOrFinish(false)}
                  >
                    {runningSince === null ? "Resume" : "Pause"}
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => pauseOrFinish(true)}
                  >
                    End Session
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </section>
      <section
        className="forest-focus forest-focus-history"
        aria-labelledby="forest-focus-history-heading"
      >
        <h3 id="forest-focus-history-heading">
          <button
            type="button"
            aria-expanded={historyOpen}
            aria-controls="forest-focus-records"
            onClick={() => setHistoryOpen((open) => !open)}
          >
            <ClockCounterClockwise size={18} aria-hidden="true" />
            Focus History{" "}
            <span className="forest-today-count">{records.length}</span>
            <CaretDown size={13} aria-hidden="true" />
          </button>
        </h3>
        <div id="forest-focus-records" hidden={!historyOpen}>
          {!records.length ? (
            <p className="forest-today-empty">No focus sessions yet</p>
          ) : (
            <ul className="forest-today-list">
              {records.map((record) => (
                <li key={record.id}>
                  <strong>{demoEnglish(record.title)}</strong>
                  <small>
                    {recordDate.format(record.finishedAt)} ·{" "}
                    {record.mode === "up" ? "Count Up" : "Countdown"} ·{" "}
                    {formatTime(record.elapsedMs)}
                  </small>
                  {record.note && <p>{record.note}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
