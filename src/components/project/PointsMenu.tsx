import { Check, X } from "@phosphor-icons/react";
import { Popover } from "radix-ui";
import { localDay, onlineGoalSeconds, type PetCare } from "@/utils/companionConfig";

function PointIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 34 34" aria-hidden="true">
      <circle cx="17" cy="17" r="17" fill="white" />
      <path
        d="M7 7C14 12 20 12 27 7C22 14 22 20 27 27C20 22 14 22 7 27C12 20 12 14 7 7Z"
        fill="#8ce2d8"
      />
    </svg>
  );
}

export function PointsMenu({ care }: { care?: PetCare }) {
  const today = localDay();
  const points = care?.points ?? 0;
  const seconds = care?.day === today ? Math.min(onlineGoalSeconds, care.seconds) : 0;
  const minutes = Math.floor(seconds / 60);
  const tasks = [
    { label: "Daily check-in", reward: 10, done: care?.loginDay === today },
    { label: "Interact with your companion", reward: 5, done: care?.forestInteractionDay === today },
    { label: "Spend 10 minutes in the workspace", reward: 5, done: seconds >= onlineGoalSeconds },
  ];

  return (
    <Popover.Root>
      <Popover.Trigger className="points-trigger" aria-label={`Points: ${points}`}>
        <PointIcon />
        <span>{points}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="points-menu"
          align="end"
          sideOffset={12}
          collisionPadding={14}
          aria-label="Points and daily goals"
        >
          <header className="points-menu-header">
            <h2>Points <strong>{points}</strong></h2>
            <Popover.Close className="points-close" aria-label="Close points panel">
              <X size={18} />
            </Popover.Close>
          </header>
          <h3>Daily Goals</h3>
          <ul>
            {tasks.map(({ label, reward, done }, index) => (
              <li key={label}>
                <div>
                  <strong>{label}</strong>
                  <small>{done ? "Completed" : index === 2 ? `${minutes} / 10 min` : "Incomplete"}</small>
                </div>
                <span className="points-reward">
                  {done && <Check size={14} aria-hidden="true" />}
                  +{reward}
                </span>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
