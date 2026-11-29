import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { getCaptainPasswordChecks, getPasswordChecks } from '../../utils/validation';
import { validateImageFile } from '../../utils/validation';
import { SPECIALIZATION_OPTIONS } from '../../constants/captainEnums';

/** Formats API timestamps using the current interface language. */
export function formatLocalizedDate(value, lang) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return value;
  }
}

/** Pending / Approved / Rejected chip using the existing variables and chip styling. */
export function StatusBadge({ statusKey = 'unknown' }) {
  const t = useT();
  const labels = {
    pending: D.captain.statusPending,
    approved: D.captain.statusApproved,
    rejected: D.captain.statusRejected,
    unknown: D.captain.statusUnknown,
  };
  const label = labels[statusKey] || D.captain.statusUnknown;

  return (
    <span className={`chip captain-status ${statusKey}`}>
      {statusKey === 'approved' ? <CheckCircle2 size={13} /> : null}
      {statusKey === 'rejected' ? <AlertCircle size={13} /> : null}
      {t(label)}
    </span>
  );
}

/**
 * Image picker with client-side type/size checks and an object-URL preview.
 * The selected File lives in the parent so wizard steps can remount without
 * losing either the file or its preview.
 */
export function ImageUploadField({
  id,
  label,
  hint,
  required = false,
  initialPreview = '',
  file = null,
  disabled = false,
  error = '',
  onChange,
}) {
  const t = useT();
  const inputRef = useRef(null);
  const [objectUrl, setObjectUrl] = useState('');
  const [localError, setLocalError] = useState('');

  useLangChangeReset(() => setLocalError(''));

  useEffect(() => {
    if (!file) {
      setObjectUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const clear = () => {
    setLocalError('');
    if (inputRef.current) inputRef.current.value = '';
    onChange?.(null);
  };

  const handleChange = (event) => {
    const picked = event.target.files?.[0] || null;
    if (!picked) {
      clear();
      return;
    }

    const state = validateImageFile(picked);
    if (state) {
      setLocalError(
        t(state === 'large' ? D.captain.imageTooLarge : D.captain.imageTypeInvalid)
      );
      event.target.value = '';
      onChange?.(null);
      return;
    }

    setLocalError('');
    onChange?.(picked);
  };

  const shownError = localError || error;
  const preview = objectUrl || initialPreview;

  return (
    <div className={`form-group captain-upload${shownError ? ' invalid' : ''}`}>
      <div className="label-row">
        <label htmlFor={id}>
          {t(label)}
          {required ? <> <span className="req">*</span></> : null}
        </label>
        <small className="label-hint">{t(hint)}</small>
      </div>

      <div className="captain-upload-inner">
        <div className="profile-avatar-wrapper captain-preview">
          {preview ? (
            <img src={preview} alt="" className="profile-avatar-img" />
          ) : (
            <div className="profile-avatar-placeholder">
              <ImageIcon size={30} />
            </div>
          )}
          <label className="avatar-upload-btn" htmlFor={id} title={t(D.captain.chooseImage)}>
            <Camera size={16} />
            <input
              ref={inputRef}
              id={id}
              type="file"
              accept="image/*"
              className="captain-file-input"
              aria-label={t(label)}
              aria-invalid={Boolean(shownError)}
              aria-required={required || undefined}
              disabled={disabled}
              onChange={handleChange}
            />
          </label>
        </div>

        <div className="captain-upload-meta">
          <span className="captain-file-name" dir="ltr">
            {file?.name ||
              (initialPreview
                ? t(D.captain.currentImageKept)
                : t(D.captain.noFileSelected))}
          </span>
          {file && !disabled ? (
            <button type="button" className="btn ghost xs" onClick={clear}>
              {t(D.captain.removeImage)}
            </button>
          ) : null}
        </div>
      </div>

      {shownError && (
        <small className="field-error" role="alert">
          {shownError}
        </small>
      )}
    </div>
  );
}

/** Keyboard-friendly multi-select chips for SpecializationType values. */
export function SpecializationChips({ value = [], onChange, error = '', disabled = false }) {
  const t = useT();
  const selected = Array.isArray(value) ? value : [];

  const toggle = (optionValue) => {
    const next = selected.includes(optionValue)
      ? selected.filter((item) => item !== optionValue)
      : [...selected, optionValue];
    onChange(next);
  };

  return (
    <div className="form-group wizard-span">
      <div className="label-row">
        <label id="captain-specializations-label">{t(D.captain.specializations)} <span className="req">*</span></label>
        <small className="label-hint">{t(D.captain.specializationsHint)}</small>
      </div>
      <div
        className="captain-chips"
        role="group"
        aria-labelledby="captain-specializations-label"
        aria-invalid={Boolean(error)}
        tabIndex={error ? -1 : undefined}
      >
        {SPECIALIZATION_OPTIONS.map((option) => {
          const isOn = selected.some((item) => String(item) === String(option.value));
          return (
            <button
              key={option.value}
              type="button"
              className={`chip captain-chip${isOn ? ' on' : ''}`}
              aria-pressed={isOn}
              disabled={disabled}
              onClick={() => toggle(option.value)}
            >
              {isOn ? <Check size={13} /> : null}
              {t(option.label)}
            </button>
          );
        })}
      </div>
      {error && (
        <small className="field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

/** Live password checklist shared by the captain and trainee wizards. */
export function PasswordRules({ password = '', confirmPassword, includeSymbol = false }) {
  const t = useT();
  if (!password) return null;

  const checks = includeSymbol
    ? getPasswordChecks(password)
    : getCaptainPasswordChecks(password);
  const keys = includeSymbol
    ? ['pwLength', 'pwUpper', 'pwLower', 'pwNumber', 'pwSymbol']
    : ['pwLength', 'pwUpper', 'pwLower', 'pwNumber'];
  const showMatch = confirmPassword !== undefined && String(confirmPassword).length > 0;
  const doPasswordsMatch = showMatch && password === confirmPassword;

  return (
    <div className="pw-criteria-box">
      <span className="pw-criteria-title">{t(D.auth.pwRequirements)}</span>
      <div className="pw-criteria-grid">
        {keys.map((key) => (
          <div key={key} className={`pw-check-item ${checks[key] ? 'valid' : ''}`}>
            {checks[key] ? <Check size={14} /> : <X size={14} />}
            <span>{t(D.auth[key])}</span>
          </div>
        ))}
        {showMatch && (
          <div className={`pw-check-item ${doPasswordsMatch ? 'valid' : ''}`}>
            {doPasswordsMatch ? <Check size={14} /> : <X size={14} />}
            <span>{t(doPasswordsMatch ? D.auth.pwMatch : D.auth.pwNoMatch)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** Shared status presentation for public, authenticated and resubmit flows. */
export function ApplicationStatusCard({ application, showResubmit = true, children }) {
  const t = useT();
  const lang = document.documentElement.lang || 'ar';
  const isPending = application.statusKey === 'pending';

  // The server's English `message` is intentionally not rendered; the badge
  // below always uses our localized D.captain status labels.
  const details = [];
  const submittedAt = formatLocalizedDate(application.submittedAt, lang);
  if (submittedAt) details.push([D.captain.submittedAt, submittedAt]);

  if (!isPending) {
    const reviewedAt = formatLocalizedDate(application.reviewedAt, lang);
    if (reviewedAt) details.push([D.captain.reviewedAt, reviewedAt]);
    if (application.reviewerName) {
      details.push([D.captain.reviewer, application.reviewerName]);
    }
  }

  return (
    <div className="captain-status-card">
      <div className="captain-status-head">
        <span className="label-hint">{t(D.captain.statusLabel)}</span>
        <StatusBadge statusKey={application.statusKey} />
      </div>

      {children}

      {application.statusKey === 'rejected' && application.rejectionReason && (
        <div className="captain-review rejected" role="alert">
          <b>{t(D.captain.rejectionReason)}</b>
          <p>{application.rejectionReason}</p>
        </div>
      )}

      {details.length > 0 && (
        <div className="captain-details">
          {details.map(([label, value]) => (
            <div key={label} className="captain-detail">
              <span>{t(label)}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
      )}

      {application.statusKey === 'rejected' && showResubmit && application.id && (
        <div className="captain-actions">
          <Link
            className="btn accent sm"
            to={`/captain/resubmit/${encodeURIComponent(application.id)}`}
            state={{ application }}
          >
            {t(D.captain.editResubmit)}
          </Link>
        </div>
      )}
    </div>
  );
}
