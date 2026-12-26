import { useState } from "react";
import { CopySimple } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { Project, Workspace } from "@/types";
import { workspaceService } from "@/services/workspaceService";
import { projectMembers } from "@/utils/projectMembers";

export function TeamInvitations({ project, data }: { project: Project; data: Workspace }) {
  const invitations = project.membership?.invitations;
  const [copyFallback, setCopyFallback] = useState("");
  if (!invitations?.length) return null;

  async function copy(id: string) {
    const url = new URL(import.meta.env.BASE_URL, location.origin);
    url.searchParams.set("space", "personal");
    url.searchParams.set("invite", id);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopyFallback("");
      toast.success("Invitation link copied.");
    } catch {
      setCopyFallback(url.href);
    }
  }

  return (
    <section className="team-invitations">
      <h3>Team Invitations</h3>
      <p className="form-help">Demo invitations open in the browser where the project was created.</p>
      <ul>
        {invitations.map(item => (
          <li key={item.id}>
            <span>{data.members.find(member => member.id === item.memberId)?.name ?? "Teammate"}
              <small>{item.acceptedAt ? "Joined" : "Pending"}</small>
            </span>
            <button type="button" className="secondary-button" onClick={() => void copy(item.id)}>
              <CopySimple size={15} aria-hidden="true" /> Copy Invite
            </button>
          </li>
        ))}
      </ul>
      {copyFallback && <input aria-label="Invitation link" readOnly value={copyFallback} onFocus={event => event.currentTarget.select()} />}
    </section>
  );
}

export function InvitationDialog({ token, data, onClose, onJoin }: {
  token: string;
  data: Workspace;
  onClose: () => void;
  onJoin: (projectId: string, memberId: string) => void;
}) {
  const project = data.projects.find(item => !item.archived && item.membership?.invitations.some(invite => invite.id === token));
  const invitation = project?.membership?.invitations.find(item => item.id === token);
  const member = data.members.find(item => item.id === invitation?.memberId);
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Team Invitations</DialogTitle>
          <DialogDescription>
            {project && member
              ? `${member.name}, ${project.teamName} invited you to join ${project.name}.`
              : "Invite not found. Open the link in the browser where the project was created."}
          </DialogDescription>
        </DialogHeader>
        {project && member && (
          <>
            <p className="form-help">Accept to enter the team as the invited demo member.</p>
            <button type="button" className="primary-button" onClick={() => {
              try {
                const accepted = workspaceService.acceptProjectInvitation(token);
                onJoin(accepted.projectId, accepted.memberId);
              } catch (error) {
                toast.error((error as Error).message);
              }
            }}>{invitation?.acceptedAt ? "Open Team" : "Accept & Join"}</button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function MemberFeedback({ project, data, reviewerId }: {
  project: Project; data: Workspace; reviewerId: string;
}) {
  const [memberId, setMemberId] = useState("");
  const [score, setScore] = useState(0);
  const members = projectMembers(project, data.members);
  const peers = members.filter(member => member.id !== reviewerId);
  if (!peers.length || !members.some(member => member.id === reviewerId)) return null;
  return (
    <form className="form-body team-member-feedback" onSubmit={event => {
      event.preventDefault();
      try {
        workspaceService.saveMemberFeedback(project.id, reviewerId, memberId, score);
        toast.success("Rating saved.");
      } catch (error) {
        toast.error((error as Error).message);
      }
    }}>
      <h3>Peer Feedback</h3>
      <p className="form-help">Rate your collaboration · Reviewing as {members.find(member => member.id === reviewerId)?.name}</p>
      <label>Teammate<select value={memberId} onChange={event => {
        const id = event.target.value;
        setMemberId(id);
        setScore(data.memberFeedback?.find(item => item.projectId === project.id &&
          item.reviewerId === reviewerId && item.memberId === id)?.score ?? 0);
      }}>
        <option value="">Select a teammate</option>
        {peers.map(peer => <option value={peer.id} key={peer.id}>{peer.name}</option>)}
      </select></label>
      <label>Collaboration Rating<select value={score} onChange={event => setScore(Number(event.target.value))}>
        <option value={0}>Select a rating</option>
        {[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value} / 5</option>)}
      </select></label>
      <button className="primary-button" disabled={!memberId || !score}>Save Rating</button>
    </form>
  );
}
