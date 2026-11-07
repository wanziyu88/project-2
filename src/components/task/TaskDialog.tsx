import { dateKey } from "./TaskCalendar";
import { useUnsavedChanges } from "@/utils/useUnsavedChanges";
import { projectMembers } from "@/utils/projectMembers";
import { useState } from "react";
import { toast } from "sonner";
import { Trash, PaperPlaneTilt } from "@phosphor-icons/react";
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
  return (
    <TaskEditor
      key={existing?.id || "new"}
      task={existing}
      initialDate={initialDate}
      close={() => {
        ui.openTask(null);
        ui.setCreatingTask(false);
      }}
    />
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
  const [priority, setPriority] = useState(task?.priority || "medium");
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
  const [comment, setComment] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [hasEdits, setHasEdits] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useUnsavedChanges(hasEdits);

  const members = projectMembers(
    data.projects.find((p) => p.id === projectId),
    data.members,
  );
  const validAssignee = members.some((m) => m.id === assignee)
    ? assignee
    : members[0]?.id || "";
  const current = data.tasks.find((t) => t.id === task?.id) || task;
  function save() {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = "请填写任务名称";
    if (!deadline) next.deadline = "请选择截止日期";
    if (!projectId) next.project = "请选择所属项目";
    if (scheduleStart && scheduleEnd && scheduleEnd < scheduleStart)
      next.schedule = "结束日期不能早于开始日期";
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
        priority,
        deadline,
        scheduleStart: scheduleStart || undefined,
        scheduleEnd: scheduleStart ? scheduleEnd || scheduleStart : undefined,
        status: task?.status || "todo",
        deliverables: current?.deliverables || [],
        comments: current?.comments || [],
      });
      toast.success(task ? "任务已更新" : "新的小目标已添加");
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
      <DialogContent className="task-dialog">
        <Dialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>还有未保存的内容</DialogTitle>
              <DialogDescription>
                可以继续编辑，或放弃本次输入后关闭任务。
              </DialogDescription>
            </DialogHeader>

            <div className="form-actions">
              <button
                className="primary-button"
                onClick={() => setConfirmDiscard(false)}
              >
                继续编辑
              </button>
              <button className="secondary-button" onClick={close}>
                放弃输入并关闭
              </button>
            </div>
          </DialogContent>
        </Dialog>
        <DialogHeader>
          <DialogTitle>
            {task ? "每一步，都算数" : "添加一个小目标"}
          </DialogTitle>
          <DialogDescription>
            {task
              ? "记录进展，分享成果，让团队看见你的贡献。"
              : "把大大的想法，拆成可以一起完成的小小行动。"}
          </DialogDescription>
        </DialogHeader>
        <div
          className="form-body"
          onInputCapture={() => setHasEdits(true)}
          onChangeCapture={() => setHasEdits(true)}
        >
          {!task && ui.space === "personal" ? (
            <label>
              所属团队项目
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
                  请选择任务所属项目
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
          ) : (
            <p className="form-help">
              所属项目：{data.projects.find((p) => p.id === projectId)?.name}
            </p>
          )}
          <div className="form-row">
            <label>
              日程开始
              <input
                type="date"
                value={scheduleStart}
                onChange={(e) => setScheduleStart(e.target.value)}
              />
            </label>
            <label>
              日程结束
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
            任务名称
            <input
              id="task-title"
              name="title"
              autoComplete="off"
              aria-invalid={!!errors.title}
              aria-describedby={errors.title ? "task-title-error" : undefined}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="我们接下来要做什么？"
              maxLength={100}
            />
            {errors.title && (
              <span id="task-title-error" className="form-error" role="alert">
                {errors.title}
              </span>
            )}
          </label>
          <label>
            任务说明
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="写下目标、要求或参考资料…"
              rows={2}
            />
          </label>
          <div className="form-grid">
            <label>
              负责人
              <select
                value={validAssignee}
                onChange={(e) => setAssignee(e.target.value)}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.id === "lin" ? "（我）" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label>
              截止日期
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
              任务大小
              <select
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value) as 1 | 2 | 3)}
              >
                <option value={1}>Small · 权重 1</option>
                <option value={2}>Medium · 权重 2</option>
                <option value={3}>Large · 权重 3</option>
              </select>
            </label>
            <label>
              优先级
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as Task["priority"])
                }
              >
                <option value="low">低优先级</option>
                <option value="medium">中优先级</option>
                <option value="high">高优先级</option>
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
                    toast.success("任务状态已更新");
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              >
                {current?.status === "in_progress" ? "移回待开始" : "开始任务"}
              </button>
            )}
            <button className="primary-button" onClick={save}>
              保存{task ? "修改" : "任务"}
            </button>
          </div>
          {task && (
            <>
              <DeliverableForm task={current!} close={close} onBusy={setBusy} />
              <div className="comments">
                <h3>
                  一起讨论 <span>{current?.comments.length}</span>
                </h3>
                {current?.comments.map((c) => (
                  <p key={c.id}>
                    <strong>{c.author}</strong>
                    {c.text}
                  </p>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!comment.trim()) return;
                    try {
                      workspaceService.addComment(task.id, comment.trim());
                      setComment("");
                    } catch (e) {
                      toast.error((e as Error).message);
                    }
                  }}
                >
                  <input
                    aria-label="添加评论"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="留下一点想法…"
                  />
                  <button aria-label="发送评论">
                    <PaperPlaneTilt size={19} />
                  </button>
                </form>
              </div>
              <div className="delete-row">
                {confirmDelete ? (
                  <>
                    <span>确定删除这项任务？</span>
                    <button onClick={() => setConfirmDelete(false)}>
                      取消
                    </button>
                    <button
                      className="danger"
                      onClick={() => {
                        try {
                          workspaceService.deleteTask(task.id);
                          toast.success("任务已删除", {
                            action: {
                              label: "撤销",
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
                      确认删除
                    </button>
                  </>
                ) : (
                  <button onClick={() => setConfirmDelete(true)}>
                    <Trash size={15} />
                    删除任务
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
