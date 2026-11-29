import { useCallback, useEffect, useRef, useState } from 'react';

/** Replaces {step}, {total} and {title} tokens in a localized template. */
export function formatStepText(template, { step, total, title = '' }) {
  return String(template || '')
    .split('{step}')
    .join(String(step))
    .split('{total}')
    .join(String(total))
    .split('{title}')
    .join(String(title));
}

const INVALID_SELECTOR = [
  '[aria-invalid="true"]',
  '.invalid input',
  '.invalid select',
  '.invalid textarea',
].join(',');

/**
 * Shared wizard state for the captain and trainee forms.
 *
 * `containerRef` should wrap the rendered step. When `validate(step)` returns
 * a falsy result, the first invalid control inside that container is focused
 * on the next frame (after React has painted its error messages).
 */
export function useWizard({
  steps = [],
  t,
  announcementTemplate = '',
  initialStep = 0,
  containerRef,
}) {
  const [step, setStep] = useState(initialStep);
  const [completedThrough, setCompletedThrough] = useState(initialStep);
  const [announcement, setAnnouncement] = useState('');
  const headingRef = useRef(null);
  const hasMounted = useRef(false);

  const total = steps.length;
  const current = steps[step] || {};
  const title = t ? t(current.title || ['', '']) : '';
  const description = t ? t(current.description || ['', '']) : '';

  // Move focus and announce only after an actual step change, never on mount.
  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    setAnnouncement(
      formatStepText(announcementTemplate, {
        step: step + 1,
        total,
        title,
      })
    );
    headingRef.current?.focus();
  }, [step, total, title, announcementTemplate]);

  const goTo = useCallback(
    (index) => {
      const next = Math.max(0, Math.min(Number(index) || 0, total - 1));
      setStep(next);
      setCompletedThrough((previous) => Math.max(previous, next));
      return next;
    },
    [total]
  );

  const next = useCallback(() => goTo(step + 1), [goTo, step]);
  const back = useCallback(() => goTo(step - 1), [goTo, step]);
  const jump = useCallback((index) => goTo(index), [goTo]);

  const focusFirstInvalid = useCallback(
    (frames = 1) => {
      const root = containerRef?.current;
      if (!root) return;

      const run = () => {
        const invalid = root.querySelector(INVALID_SELECTOR);
        if (invalid && typeof invalid.focus === 'function') {
          invalid.focus();
          if (typeof invalid.scrollIntoView === 'function') {
            invalid.scrollIntoView({ block: 'center', inline: 'nearest' });
          }
        } else {
          headingRef.current?.focus();
        }
      };

      // One frame is enough for same-step errors; two let a step change finish
      // focusing its heading before an invalid field takes focus.
      if (frames > 1) {
        requestAnimationFrame(() => requestAnimationFrame(run));
      } else {
        requestAnimationFrame(run);
      }
    },
    [containerRef]
  );

  const validateAndAdvance = useCallback(
    (validate) => {
      const result = validate(step);
      if (result === false || result?.valid === false) {
        focusFirstInvalid();
        return false;
      }
      return goTo(step + 1);
    },
    [focusFirstInvalid, goTo, step]
  );

  const reset = useCallback(() => {
    setStep(initialStep);
    setCompletedThrough(initialStep);
    setAnnouncement('');
  }, [initialStep]);

  return {
    step,
    completedThrough,
    total,
    title,
    description,
    headingRef,
    announcement,
    goTo,
    next,
    back,
    jump,
    focusFirstInvalid,
    validateAndAdvance,
    reset,
  };
}
