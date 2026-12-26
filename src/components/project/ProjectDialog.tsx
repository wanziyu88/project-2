import { useUnsavedChanges } from "@/utils/useUnsavedChanges";
import { lazy, Suspense, useState } from "react";
import type { SceneTemplate } from "@/types";
import { sceneConfig, sceneTeamSize, sceneTemplates } from "@/scene/sceneConfig";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { useWorkspace, workspaceService } from "@/services/workspaceService";
import { useAppStore } from "@/store/useAppStore";
const TemplatePreview = lazy(() => import("@/scene/TemplatePreview"));

export function ProjectDialog({ open, onClose, onCreated }: {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}) {
  return open ? <ProjectWizard onClose={onClose} onCreated={onCreated} /> : null;
}

function ProjectWizard({ onClose, onCreated }: { onClose: () => void; onCreated?: () => void }) {
  const data = useWorkspace();
  const [step, setStep] = useState(0);
  const [template, setTemplate] = useState<SceneTemplate>();
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  const [invited, setInvited] = useState<string[]>([]);
  const ui = useAppStore();
  const invitationCount = template ? sceneTeamSize[template] - 1 : 0;
  const dirty = Boolean(template || name || team || invited.length);
  useUnsavedChanges(dirty);
  const titles = ["Choose a Scene", "Name Your Project", "Invite Teammates"];
  const canContinue = step === 0 ? !!template : step === 1
    ? !!name.trim() && !!team.trim()
    : invited.length === invitationCount;

  function submit() {
    if (!canContinue || !template) return;
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    try {
      const id = crypto.randomUUID();
      workspaceService.createProject({
        id, name: name.trim(), teamName: team.trim(), description: "",
        deadline: "", colors: {}, sceneStage: 0, sceneTemplate: template,
      }, invited);
      ui.setProject(id);
      onClose();
      onCreated?.();
      toast.success("Project created. Copy invitation links from Team Members.");
    } catch (error) {
      toast.error((error as Error).message);
    }
  }

  return (
    <Dialog open onOpenChange={open => {
      if (!open && (!dirty || window.confirm("Discard this project draft?"))) onClose();
    }}>
      <DialogContent className="project-wizard">
        <DialogHeader>
          <DialogTitle>New Project</DialogTitle>
          <DialogDescription>Step {step + 1} of 3 · {titles[step]}</DialogDescription>
        </DialogHeader>
        <form className="form-body" onSubmit={event => { event.preventDefault(); submit(); }}>
          {step === 0 && (
            <>
              <fieldset aria-label="Scene templates">
                <div className="template-choices">
                  {sceneTemplates.map(choice => (
                    <div key={choice} className={`template-choice${template === choice ? " selected" : ""}`}>
                      <Suspense fallback={<div className="template-preview" aria-hidden="true" />}>
                        <TemplatePreview template={choice} />
                      </Suspense>
                      <button type="button" aria-pressed={template === choice} onClick={() => {
                        if (choice !== template) setInvited([]);
                        setTemplate(choice);
                      }}>
                        <strong>{sceneConfig[choice].name}</strong>
                        <small>{sceneTeamSize[choice]} modules · {sceneTeamSize[choice]} people</small>
                      </button>
                    </div>
                  ))}
                </div>
              </fieldset>
            </>
          )}
          {step === 1 && (
            <>
              <label>Team Name<input required maxLength={60} value={team} onChange={event => setTeam(event.target.value)} /></label>
              <label>Project Name<input required maxLength={60} value={name} onChange={event => setName(event.target.value)} /></label>
            </>
          )}
          {step === 2 && (
            <fieldset className="project-invite-select">
              <legend>{invited.length} / {invitationCount} teammates selected</legend>
              {data.members.filter(member => member.id !== "lin").map(member => (
                <label key={member.id}>
                  <input type="checkbox" checked={invited.includes(member.id)}
                    disabled={!invited.includes(member.id) && invited.length >= invitationCount}
                    onChange={event => setInvited(current => event.target.checked
                      ? [...current, member.id]
                      : current.filter(id => id !== member.id))} />
                  <span>{member.name} <small>{member.role}</small></span>
                </label>
              ))}
              <p className="form-help">You're included in the team size. Invitation links appear under Team Members after setup.</p>
            </fieldset>
          )}
          <div className="form-actions">
            {step > 0 && <button type="button" className="secondary-button" onClick={() => setStep(step - 1)}>Back</button>}
            <button className="primary-button" disabled={!canContinue} type="submit">{step < 2 ? "Next" : "Create Project"}</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
