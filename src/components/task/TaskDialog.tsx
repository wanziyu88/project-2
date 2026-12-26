import { BrandLogo } from "@/components/BrandLogo";
import { dateKey } from "./TaskCalendar";
import { useUnsavedChanges } from "@/utils/useUnsavedChanges";
import { projectMembers } from "@/utils/projectMembers";
import { useState } from "react";
import { toast } from "sonner";
import { Trash } from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useWorkspace, workspaceService } from "@/services/workspaceService";
import { DeliverableForm } from "./DeliverableForm";
import { useAppStore } from "@/store/useAppStore";
import type { Task } from "@/types";
export function TaskDialog({ initialDate = "" }: { initialDate?: string }) {
  const ui = useAppStore();
  const data = useWorkspace();
  const existing = data.tasks.find((t) => t.id === ui.taskId);
  if (!existing && !ui.creatingTask) return null;
  function close() {
    ui.openTask(null);
    ui.setCreatingTask(false);
  }
  if (existing && ui.taskMode === "deliverable") {
    return <TaskSubmission key={existing.id} task={existing} close={close} />;
  }
  return (
    <TaskEditor
      key={existing?.id || "new"}
      task={existing}
      initialDate={initialDate}
      close={close}
    />
  );
}
function TaskSubmission({ task, close }: { task: Task; close: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={open => { if (!open && !busy) close(); }}>
      <DialogContent className="task-dialog" showCloseButton={!busy}>
        <DialogHeader>
          <DialogTitle>Complete Task</DialogTitle>
          <DialogDescription>{task.title}</DialogDescription>
        </DialogHeader>
        <DeliverableForm task={task} close={close} onBusy={setBusy} />
      </DialogContent>
    </Dialog>
  );
}
function TaskEditor({
  task,
  close,
  initialDate,
}: {
  task?: Task;
  close: () => void;
  initialDate: string;
}) {
  const data = useWorkspace();
  const ui = useAppStore();
  const [title, setTitle] = useState(task?.title || "");
  const [projectId, setProjectId] = useState(
    task?.projectId || (ui.space === "personal" ? "" : ui.projectId),
  );
  const [description, setDescription] = useState(task?.description || "");
  const [assignee, setAssignee] = useState(task?.assigneeId || "lin");
  const [weight, setWeight] = useState(task?.weight || 2);
  const [deadline, setDeadline] = useState(
    task?.deadline || dateKey(new Date()),
  );
  const [scheduleStart, setScheduleStart] = useState(
    task?.scheduleStart || initialDate,
  );
  const [scheduleEnd, setScheduleEnd] = useState(
    task?.scheduleEnd || initialDate,
  );
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [hasEdits, setHasEdits] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useUnsavedChanges(hasEdits);

  const project = data.projects.find((p) => p.id === projectId);
  const members = projectMembers(project, data.members);
  const validAssignee = members.some((m) => m.id === assignee)
    ? assignee
    : members[0]?.id || "";
  const current = data.tasks.find((t) => t.id === task?.id) || task;
  function save() {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = "Enter a task name.";
    if (!deadline) next.deadline = "Choose a due date.";
    if (!projectId) next.project = "Choose a project.";
    if (scheduleStart && scheduleEnd && scheduleEnd < scheduleStart)
      next.schedule = "End date must be on or after the start date.";
    setErrors(next);
    if (Object.keys(next).length) {
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    try {
      workspaceService.saveTask({
        ...task,
        id: task?.id || crypto.randomUUID(),
        projectId,
        title: title.trim(),
        description,
        assigneeId: validAssignee,
        weight,
        priority: current?.priority ?? "medium",
        deadline,
        scheduleStart: scheduleStart || undefined,
        scheduleEnd: scheduleStart ? scheduleEnd || scheduleStart : undefined,
        status: task?.status || "todo",
        deliverables: current?.deliverables || [],
        comments: current?.comments || [],
      });
      toast.success(task ? "Task updated." : "Task created.");
      close();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (open || busy) return;
        if (hasEdits) setConfirmDiscard(true);
        else close();
      }}
    >
      <DialogContent className="task-dialog" aria-describedby={undefined}>
        <Dialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Unsaved Changes</DialogTitle>
              <DialogDescription>
                Closing will discard your changes.
              </DialogDescription>
            </DialogHeader>

            <div className="form-actions">
              <button
                className="primary-button"
                onClick={() => setConfirmDiscard(false)}
              >
                Keep Editing
              </button>
              <button className="secondary-button" onClick={close}>
                Discard Changes
              </button>
            </div>
          </DialogContent>
        </Dialog>
        <DialogHeader>
          {!task && <div className="task-dialog-brand"><BrandLogo /></div>}
          <DialogTitle>
            {task ? "Task Details" : "New Task"}
          </DialogTitle>
          {task && <DialogDescription>{project?.name ?? "Unknown Project"}</DialogDescription>}
        </DialogHeader>
        <div
          className="form-body"
          onInputCapture={() => setHasEdits(true)}
          onChangeCapture={() => setHasEdits(true)}
        >
          {!task && ui.space === "personal" ? (
            <label>
              Project
              <select
                aria-invalid={!!errors.project}
                aria-describedby={
                  errors.project ? "task-project-error" : undefined
                }
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
              >
                <option value="" disabled>
                  Choose a project
                </option>
                {data.projects
                  .filter((p) => !p.archived)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.teamName} / {p.name}
                    </option>
                  ))}
              </select>
              {errors.project && (
                <span
                  id="task-project-error"
                  className="form-error"
                  role="alert"
                >
                  {errors.project}
                </span>
              )}
            </label>
          ) : !task ? (
            <p className="form-help">
              Project · {project?.name}
            </p>
          ) : null}
          <div className="form-row">
            <label>
              Schedule Start
              <input
                type="date"
                value={scheduleStart}
                onChange={(e) => setScheduleStart(e.target.value)}
              />
            </label>
            <label>
              Schedule End
              <input
                type="date"
                min={scheduleStart}
                aria-invalid={!!errors.schedule}
                aria-describedby={
                  errors.schedule ? "task-schedule-error" : undefined
                }
                value={scheduleEnd}
                onChange={(e) => setScheduleEnd(e.target.value)}
              />
              {errors.schedule && (
                <span
                  id="task-schedule-error"
                  className="form-error"
                  role="alert"
                >
                  {errors.schedule}
                </span>
              )}
            </label>
          </div>
          <label>
            Task Name
            <input
              id="task-title"
              name="title"
              autoComplete="off"
              aria-invalid={!!errors.title}
              aria-describedby={errors.title ? "task-title-error" : undefined}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a task name"
              maxLength={100}
            />
            {errors.title && (
              <span id="task-title-error" className="form-error" role="alert">
                {errors.title}
              </span>
            )}
          </label>
          <label>
            Description
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add goals, requirements, or references"
              rows={2}
            />
          </label>
          <div className="form-grid">
            <label>
              Assignee
              <select
                value={validAssignee}
                onChange={(e) => setAssignee(e.target.value)}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.id === "lin" ? " (you)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Due Date
              <input
                type="date"
                name="deadline"
                aria-invalid={!!errors.deadline}
                aria-describedby={
                  errors.deadline ? "task-deadline-error" : undefined
                }
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
              {errors.deadline && (
                <span
                  id="task-deadline-error"
                  className="form-error"
                  role="alert"
                >
                  {errors.deadline}
                </span>
              )}
            </label>
            <label>
              Effort
              <select
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value) as 1 | 2 | 3)}
              >
                <option value={1}>Small · 1</option>
                <option value={2}>Medium · 2</option>
                <option value={3}>Large · 3</option>
              </select>
            </label>
          </div>
          <div className="form-actions">
            {task && current?.status !== "done" && (
              <button
                className="secondary-button"
                onClick={() => {
                  try {
                    workspaceService.setStatus(
                      task.id,
                      current?.status === "in_progress"
                        ? "todo"
                        : "in_progress",
                    );
                    toast.success("Status updated.");
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              >
                {current?.status === "in_progress" ? "Move to To Do" : "Start Task"}
              </button>
            )}
            <button className="primary-button" onClick={save}>
              {task ? "Save Changes" : "Create Task"}
            </button>
          </div>
          {task && (
            <>
              <DeliverableForm task={current!} close={close} onBusy={setBusy} />
              <div className="delete-row">
                {confirmDelete ? (
                  <>
                    <span>Delete this task?</span>
                    <button onClick={() => setConfirmDelete(false)}>
                      Cancel
                    </button>
                    <button
                      className="danger"
                      onClick={() => {
                        try {
                          workspaceService.deleteTask(task.id);
                          toast.success("Task deleted.", {
                            action: {
                              label: "Undo",
                              onClick: () => {
                                try {
                                  workspaceService.saveTask(task);
                                } catch (e) {
                                  toast.error((e as Error).message);
                                }
                              },
                            },
                          });
                          close();
                        } catch (e) {
                          toast.error((e as Error).message);
                        }
                      }}
                    >
                      Delete Task
                    </button>
                  </>
                ) : (
                  <button onClick={() => setConfirmDelete(true)}>
                    <Trash size={15} />
                    Delete Task
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
