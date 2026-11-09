import { useRef } from "react";
import { useUnsavedChanges } from "@/utils/useUnsavedChanges";
import { useState } from "react";
import { toast } from "sonner";
import {
  UploadSimple,
  FileText,
  ArrowSquareOut,
  DownloadSimple,
} from "@phosphor-icons/react";
import { workspaceService } from "@/services/workspaceService";
import { saveFile, downloadFile } from "@/services/fileService";
import type { Task, Deliverable } from "@/types";
export function DeliverableForm({
  task,
  close,
  onBusy,
}: {
  task: Task;
  close: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const current = task;
  const [error, setError] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"text" | "link" | "file">("text");
  const [busy, setLocalBusy] = useState(false);
  useUnsavedChanges(!!content.trim() || !!file);
  const setBusy = (value: boolean) => {
    setLocalBusy(value);
    onBusy(value);
  };
  async function submit() {
    if (!task) return;
    setError("");
    setBusy(true);
    try {
      let value = content.trim();
      if (mode === "file" && !file) throw Error("请先选择成果文件");
      if (mode !== "file" && !value) throw Error("请填写成果内容");
      if (mode === "link") {
        const u = new URL(value);
        if (!["http:", "https:"].includes(u.protocol))
          throw Error("请输入有效的 http 或 https 链接");
      }
      const id = crypto.randomUUID();
      if (mode === "file" && file) {
        await saveFile(file, id);
        value = id;
      }
      const result: Deliverable = {
        id,
        name:
          mode === "file"
            ? file!.name
            : mode === "link"
              ? "成果链接"
              : "成果说明",
        type: mode,
        content: value,
        createdAt: new Date().toISOString(),
      };
      workspaceService.completeTask(task.id, result);
      toast.success("成果已保存！你的贡献让小世界更完整了。");
      close();
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "请输入完整、有效的成果链接"
          : (e as Error).message,
      );
      (mode === "file" ? fileInput.current : editor.current)?.focus();
      toast.error(
        e instanceof TypeError
          ? "请输入完整、有效的成果链接"
          : (e as Error).message,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="deliver-form">
      <h3>
        <UploadSimple size={20} />
        {current?.status === "done" ? "已提交的成果" : "提交成果，建设小世界"}
      </h3>
      {current?.deliverables.map((d) => (
        <div className="saved-deliverable" key={d.id}>
          <FileText size={18} />
          <div>
            <strong>{d.name}</strong>
            {d.type === "text" &&
              !d.content.endsWith("已完成。示例成果：团队已讨论并确认本阶段方向，下一阶段按项目计划推进。") &&
              <p>{d.content}</p>}
          </div>
          {d.type === "link" && (
            <a
              href={d.content}
              target="_blank"
              rel="noreferrer"
              aria-label="打开成果链接"
            >
              <ArrowSquareOut size={18} />
            </a>
          )}
          {d.type === "file" && (
            <button
              aria-label="下载成果"
              onClick={() =>
                downloadFile(d.content, d.name).catch((e) =>
                  toast.error(e.message),
                )
              }
            >
              <DownloadSimple size={18} />
            </button>
          )}
        </div>
      ))}
      {current?.status !== "done" && (
        <>
          <div className="segmented small-segments">
            {(["text", "link", "file"] as const).map((m) => (
              <button
                key={m}
                className={mode === m ? "selected" : ""}
                onClick={() => setMode(m)}
              >
                {m === "text"
                  ? "文字说明"
                  : m === "link"
                    ? "成果链接"
                    : "上传文件"}
              </button>
            ))}
          </div>
          {mode === "file" ? (
            <label className="file-drop">
              <UploadSimple size={26} />
              <span>{file ? file.name : "选择文件，保存在当前浏览器"}</span>
              <small>支持任意格式 · 最大 20 MB</small>
              <input
                ref={fileInput}
                aria-invalid={!!error}
                aria-describedby={error ? "deliverable-error" : undefined}
                aria-label="选择成果文件"
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          ) : (
            <textarea
              ref={editor}
              aria-invalid={!!error}
              aria-describedby={error ? "deliverable-error" : undefined}
              aria-label="成果内容"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                mode === "link"
                  ? "https://…"
                  : "分享完成了什么，以及希望队友看到的内容…"
              }
              rows={3}
            />
          )}
          {error && (
            <p id="deliverable-error" className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="primary-button full-width"
            onClick={submit}
          >
            <UploadSimple size={16} />
            {busy ? "正在保存…" : "提交成果并完成任务"}
          </button>
          <p className="form-help">提交成功后自动更新加权进度和场景阶段。</p>
        </>
      )}
    </div>
  );
}
