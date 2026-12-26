import { useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { workspaceService } from "@/services/workspaceService";
import { projectMembers } from "@/utils/projectMembers";
import { companionOf } from "@/utils/companion";
import { threadKey } from "@/utils/companionConfig";
import type { Project, Workspace } from "@/types";
import { playPet } from "./CompanionPanel";

export function PetMessages({
  project,
  data,
  target,
  onTarget,
  drafts,
  onDraft,
}: {
  project: Project;
  data: Workspace;
  target: string;
  onTarget: (target: string | null) => void;
  drafts: Record<string, string>;
  onDraft: (key: string, value: string) => void;
}) {
  const peers = projectMembers(project, data.members).filter(
    (member) => member.id !== "lin",
  );
  const peer = peers.find((member) => member.id === target);
  const key = threadKey(project.id, target);
  const thread = data.petThreads?.[key];
  const draft = drafts[key] ?? "";
  const list = useRef<HTMLDivElement>(null);
  const firstUnread = useRef<HTMLDivElement>(null);
  const retry = useRef<{ key: string; text: string; id: string } | null>(null);
  useEffect(() => {
    if (!list.current) return;
    if (firstUnread.current)
      list.current.scrollTop =
        firstUnread.current.offsetTop - list.current.offsetTop;
    else list.current.scrollTop = list.current.scrollHeight;
  }, [key]);
  useEffect(() => {
    if (!peer || !thread || !list.current) return;
    const root = list.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (document.hidden || !document.hasFocus()) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => Number((entry.target as HTMLElement).dataset.index));
        if (!visible.length) return;
        try {
          workspaceService.readPetThread(
            project.id,
            peer.id,
            Math.max(...visible),
          );
        } catch (error) {
          toast.error((error as Error).message);
        }
      },
      { root, threshold: 0.5 },
    );
    root
      .querySelectorAll("[data-index]")
      .forEach((entry) => observer.observe(entry));
    return () => observer.disconnect();
  }, [project.id, peer, thread]);
  function send() {
    if (!draft.trim()) return;
    const attempt = retry.current;
    const id =
      attempt?.key === key && attempt.text === draft
        ? attempt.id
        : crypto.randomUUID();
    retry.current = { key, text: draft, id };
    try {
      workspaceService.sendPetMessage(project.id, target, draft, id);
      onDraft(key, "");
      retry.current = null;
      requestAnimationFrame(() => {
        if (list.current) list.current.scrollTop = list.current.scrollHeight;
      });
    } catch (error) {
      toast.error((error as Error).message);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onTarget(null);
      }}
    >
      <DialogContent className="pet-chat">
        <DialogTitle>
          {peer ? `${peer.name} · ${companionOf(data, peer).name}` : "Team Messages"}
        </DialogTitle>
        <DialogDescription>{project.name} · Local demo</DialogDescription>
        {peer ? (
          <>
            <div className="pet-chat-tools">
              <button onClick={() => onTarget("lin")}>Back to Messages</button>
              <button
                onClick={() => {
                  playPet("pet", false, peer.id);
                  onTarget(null);
                }}
              >
                Pet Companion
              </button>
            </div>
            <div ref={list} className="pet-chat-log" aria-label="Message history">
              {!thread?.messages.length && <p>No messages yet</p>}
              {thread?.messages.map((message, index) => (
                <div
                  key={message.id}
                  ref={index === thread.read ? firstUnread : undefined}
                  data-index={
                    message.from !== "lin" && index >= thread.read
                      ? index + 1
                      : undefined
                  }
                  className={`pet-chat-message ${message.from === "lin" ? "own" : ""}`}
                >
                  <small>
                    {message.from === "lin" ? "You" : peer.name} ·{" "}
                    {new Date(message.at).toLocaleString("en-US")}
                  </small>
                  <p>{message.text}</p>
                </div>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                send();
              }}
            >
              <textarea
                aria-label="Messages"
                placeholder="Write a message…"
                rows={3}
                maxLength={500}
                value={draft}
                onChange={(event) => onDraft(key, event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing &&
                    event.keyCode !== 229
                  ) {
                    event.preventDefault();
                    send();
                  }
                }}
              />
              <button className="primary-button" disabled={!draft.trim()}>
                Send Message
              </button>
            </form>
          </>
        ) : (
          <div className="pet-chat-peers">
            {peers
              .map((member) => ({
                member,
                thread: data.petThreads?.[threadKey(project.id, member.id)],
              }))
              .sort((a, b) =>
                (b.thread?.messages.at(-1)?.at ?? "").localeCompare(
                  a.thread?.messages.at(-1)?.at ?? "",
                ),
              )
              .map(({ member, thread }) => {
                const last = thread?.messages.at(-1);
                const unread =
                  thread?.messages
                    .slice(thread.read)
                    .filter((message) => message.from !== "lin").length ?? 0;
                return (
                  <button key={member.id} onClick={() => onTarget(member.id)}>
                    <strong>
                      {member.name} {unread ? `· ${unread} unread` : ""}
                    </strong>
                    <span>{last?.text ?? "Start Chat"}</span>
                    {last && (
                      <small>{new Date(last.at).toLocaleString("en-US")}</small>
                    )}
                  </button>
                );
              })}
            <button
              onClick={() => {
                playPet("pet");
                onTarget(null);
              }}
            >
              Pet My Companion
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
