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
      if (mode === "file" && !file) throw Error("Choose a file to upload.");
      if (mode !== "file" && !value) throw Error("Enter a deliverable.");
      if (mode === "link") {
        const u = new URL(value);
        if (!["http:", "https:"].includes(u.protocol))
          throw Error("Enter a valid HTTP or HTTPS URL.");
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
              ? "Deliverable Link"
              : "Deliverable Notes",
        type: mode,
        content: value,
        createdAt: new Date().toISOString(),
      };
      workspaceService.completeTask(task.id, result);
      toast.success("Deliverable submitted and task completed.");
      close();
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "Enter a complete, valid deliverable URL."
          : (e as Error).message,
      );
      (mode === "file" ? fileInput.current : editor.current)?.focus();
      toast.error(
        e instanceof TypeError
          ? "Enter a complete, valid deliverable URL."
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
        {current?.status === "done" ? "Submitted Deliverables" : "Submit Deliverable"}
      </h3>
      {current?.deliverables.map((d) => (
        <div className="saved-deliverable" key={d.id}>
          <FileText size={18} />
          <div>
            <strong>{d.name}</strong>
            {d.type === "text" &&
              !d.content.endsWith(demoOutcomeSuffix) &&
              <p>{d.content}</p>}
          </div>
          {d.type === "link" && (
            <a
              href={d.content}
              target="_blank"
              rel="noreferrer"
              aria-label="Open deliverable"
            >
              <ArrowSquareOut size={18} />
            </a>
          )}
          {d.type === "file" && (
            <button
              aria-label="Download deliverable"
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
                  ? "Text"
                  : m === "link"
                    ? "Deliverable Link"
                    : "Upload File"}
              </button>
            ))}
          </div>
          {mode === "file" ? (
            <label className="file-drop">
              <UploadSimple size={26} />
              <span>{file ? file.name : "Choose a file · Stored in this browser"}</span>
              <small>Any format · Up to 20 MB</small>
              <input
                ref={fileInput}
                aria-invalid={!!error}
                aria-describedby={error ? "deliverable-error" : undefined}
                aria-label="Choose a deliverable file"
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          ) : (
            <textarea
              ref={editor}
              aria-invalid={!!error}
              aria-describedby={error ? "deliverable-error" : undefined}
              aria-label="Deliverable content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                mode === "link"
                  ? "https://…"
                  : "Describe what you delivered…"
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
            {busy ? "Saving…" : "Submit & Complete"}
          </button>
          <p className="form-help">Submitting updates project and scene progress.</p>
        </>
      )}
    </div>
  );
}
import { demoOutcomeSuffix } from "@/services/englishWorkspace";
