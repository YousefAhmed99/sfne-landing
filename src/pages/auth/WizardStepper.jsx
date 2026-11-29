import { Check, Contact, Dumbbell, FolderOpen, User } from 'lucide-react';
import { useT } from '../../ctx';
import { D } from '../../data';
import { formatStepText } from './useWizard';

const STEP_ICONS = [User, Contact, Dumbbell, FolderOpen];

/**
 * Ordered step navigation shared by both sign-up wizards.
 * Completed steps are buttons; the current step is highlighted, and steps
 * that have not been reached yet are inert.
 */
export function WizardStepper({
  steps = [],
  current = 0,
  completedThrough = current,
  onStepClick,
  disabled = false,
}) {
  const t = useT();
  const total = steps.length;
  const compactLabel = formatStepText(t(D.wizard.stepCounter), {
    step: current + 1,
    total,
  });

  return (
    <div className="wizard-shell">
      <ol className="wizard-steps" style={{ '--steps': steps.length }}>
        {steps.map((item, index) => {
          const isCurrent = index === current;
          const isComplete = index <= completedThrough && !isCurrent;
          const isUpcoming = index > completedThrough;
          const canClick =
            !disabled && isComplete && typeof onStepClick === 'function';
          const label = t(item.title || ['', '']);
          const Icon = STEP_ICONS[index] || User;

          return (
            <li
              key={index}
              className={`wizard-step${isCurrent ? ' current' : ''}${isComplete ? ' complete' : ''}${isUpcoming ? ' upcoming' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              aria-disabled={isUpcoming ? 'true' : undefined}
            >
              {canClick ? (
                <button
                  type="button"
                  className="wizard-step-btn"
                  onClick={() => onStepClick(index)}
                  disabled={disabled}
                >
                  <span className="wizard-dot">
                    <Check size={16} aria-hidden="true" />
                  </span>
                  <Icon className="wizard-step-icon" size={18} aria-hidden="true" />
                  <span className="wizard-label" title={label}>{label}</span>
                </button>
              ) : (
                <span className="wizard-step-static">
                  <span className="wizard-dot" aria-hidden="true">
                    {isComplete ? <Check size={16} /> : index + 1}
                  </span>
                  <Icon className="wizard-step-icon" size={18} aria-hidden="true" />
                  <span className="wizard-label" title={label}>{label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="wizard-compact" aria-hidden="true">
        <span>{compactLabel}</span>
        <div className="wizard-progress">
          <i style={{ width: `${total ? ((current + 1) / total) * 100 : 0}%` }} />
        </div>
      </div>
    </div>
  );
}
