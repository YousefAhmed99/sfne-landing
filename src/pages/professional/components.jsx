import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Camera, Check, CheckCircle2, FileText, Image as ImageIcon, X } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { getPasswordChecks } from '../../utils/validation';
import { validateDocumentFile, validateProfileImageFile } from '../../utils/validation';
import { NUTRITION_SPECIALIZATION_OPTIONS } from '../../constants/professionalEnums';
import { formatLocalizedDate, RejectionReasonBlock, StatusInfoTiles } from '../captain/components';

/** Formats API timestamps using the current interface language. */
export { formatLocalizedDate };

export function ProfessionalStatusBadge({ statusKey = 'unknown' }) {
  const t = useT();
  const labels = {
    pending: D.professional.statusPending,
    approved: D.professional.statusApproved,
    rejected: D.professional.statusRejected,
    unknown: D.professional.statusUnknown,
  };
  const label = labels[statusKey] || D.professional.statusUnknown;

  return (
    <span className={`chip captain-status ${statusKey}`}>
      {statusKey === 'approved' ? <CheckCircle2 size={13} /> : null}
      {statusKey === 'rejected' ? <AlertCircle size={13} /> : null}
      {t(label)}
    </span>
  );
}

function isPdf(fileOrUrl) {
  if (!fileOrUrl) return false;
  if (typeof fileOrUrl === 'string') return /\.pdf($|\?)/i.test(fileOrUrl);
  return String(fileOrUrl.type || '').toLowerCase() === 'application/pdf' || /\.pdf$/i.test(fileOrUrl.name || '');
}

function isImage(fileOrUrl) {
  if (!fileOrUrl) return false;
  if (typeof fileOrUrl === 'string') return /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(fileOrUrl);
  return String(fileOrUrl.type || '').toLowerCase().startsWith('image/');
}

/**
 * Document picker (image or PDF) with client-side validation and preview.
 * The selected File is owned by the parent so it survives step navigation.
 */
function formatFileSize(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentUploadField({
  id,
  label,
  hint,
  required = false,
  accept = 'image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf',
  initialPreview = '',
  file = null,
  disabled = false,
  error = '',
  imageOnly = false,
  onChange,
}) {
  const t = useT();
  const inputRef = useRef(null);
  const [objectUrl, setObjectUrl] = useState('');
  const [localError, setLocalError] = useState('');

  useLangChangeReset(() => setLocalError(''));

  useEffect(() => {
    if (!file || !isImage(file)) {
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
    const state = imageOnly ? validateProfileImageFile(picked) : validateDocumentFile(picked);
    if (state) {
      const typeMsg = imageOnly ? D.professional.profileImageTypeInvalid : D.professional.fileTypeInvalid;
      setLocalError(t(state === 'large' ? D.professional.fileTooLarge : typeMsg));
      event.target.value = '';
      onChange?.(null);
      return;
    }
    setLocalError('');
    onChange?.(picked);
  };

  const shownError = localError || error;
  const preview = objectUrl || (isImage(initialPreview) ? initialPreview : '');
  const fileName = file?.name || (initialPreview ? t(D.professional.currentFileKept) : t(D.professional.noFileSelected));
  const fileSize = file ? formatFileSize(file.size) : '';
  const isPdfFile = file ? isPdf(file) : isPdf(initialPreview);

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
        <div className="captain-upload-preview" aria-hidden="true">
          {preview ? (
            <img src={preview} alt="" />
          ) : (
            <div className="captain-upload-placeholder">
              {isPdfFile ? <FileText size={28} /> : <ImageIcon size={28} />}
              <span>{file ? file.name : t(D.professional.noFileSelected)}</span>
            </div>
          )}
        </div>

        <div className="captain-upload-file-meta">
          <span className="captain-file-name" dir="auto" title={fileName}>{fileName}</span>
          {fileSize ? <span className="captain-file-size" dir="ltr">{fileSize}</span> : null}
        </div>

        <div className="captain-upload-actions">
          <label className={`btn ghost sm${disabled ? ' is-disabled' : ''}`} htmlFor={id}>
            <Camera size={15} aria-hidden="true" />
            <span>{t(D.professional.chooseFile)}</span>
            <input
              ref={inputRef}
              id={id}
              type="file"
              accept={accept}
              className="captain-file-input"
              aria-label={t(label)}
              aria-invalid={Boolean(shownError)}
              aria-required={required || undefined}
              disabled={disabled}
              onChange={handleChange}
            />
          </label>
          {file && !disabled ? (
            <button type="button" className="btn ghost sm" onClick={clear}>
              {t(D.professional.removeFile)}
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

/** Multiple additional documents picker. */
export function AdditionalDocumentsField({ id, files = [], onChange, disabled = false, error = '' }) {
  const t = useT();
  const inputRef = useRef(null);
  const [localError, setLocalError] = useState('');
  useLangChangeReset(() => setLocalError(''));

  const handleChange = (event) => {
    const picked = Array.from(event.target.files || []);
    if (picked.length === 0) return;
    const next = [...files];
    for (const f of picked) {
      const state = validateDocumentFile(f);
      if (state) {
        setLocalError(t(state === 'large' ? D.professional.fileTooLarge : D.professional.fileTypeInvalid));
        event.target.value = '';
        return;
      }
      next.push(f);
    }
    setLocalError('');
    if (inputRef.current) inputRef.current.value = '';
    onChange(next);
  };

  const removeAt = (index) => {
    onChange(files.filter((_, i) => i !== index));
  };

  const shownError = localError || error;
  return (
    <div className="form-group wizard-span">
      <div className="label-row">
        <label htmlFor={id}>{t(D.professional.additionalDocuments)}</label>
        <small className="label-hint">{t(D.professional.additionalDocsHint)}</small>
      </div>
      <div className={`input-wrap${shownError ? ' invalid' : ''}`} style={{ padding: '10px 12px' }}>
        <input
          ref={inputRef}
          id={id}
          type="file"
          multiple
          accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf"
          disabled={disabled}
          onChange={handleChange}
          aria-invalid={Boolean(shownError)}
        />
      </div>
      {files.length > 0 && (
        <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} className="chip line" style={{ justifyContent: 'space-between', gap: 8 }}>
              <span dir="ltr" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
              {!disabled && (
                <button type="button" className="btn ghost xs" onClick={() => removeAt(i)} aria-label={t(D.professional.removeFile)}>
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {shownError && <small className="field-error" role="alert">{shownError}</small>}
    </div>
  );
}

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
        <label id="pro-specializations-label">{t(D.professional.specializations)} <span className="req">*</span></label>
        <small className="label-hint">{t(D.professional.specializationsHint)}</small>
      </div>
      <div className="captain-chips" role="group" aria-labelledby="pro-specializations-label" aria-invalid={Boolean(error)}>
        {NUTRITION_SPECIALIZATION_OPTIONS.map((option) => {
          const isOn = selected.some((item) => String(item) === String(option.value));
          return (
            <button key={option.value} type="button" className={`chip captain-chip${isOn ? ' on' : ''}`} aria-pressed={isOn} disabled={disabled} onClick={() => toggle(option.value)}>
              {isOn ? <Check size={13} /> : null}
              {t(option.label)}
            </button>
          );
        })}
      </div>
      {error && <small className="field-error" role="alert">{error}</small>}
    </div>
  );
}

/** Live password checklist (reuses same rules as register; includes symbol per auth rules). */
export function PasswordRules({ password = '', confirmPassword }) {
  const t = useT();
  if (!password) return null;
  const checks = getPasswordChecks(password);
  const keys = ['pwLength', 'pwUpper', 'pwLower', 'pwNumber', 'pwSymbol'];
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

export function ProfessionalApplicationStatusCard({ application, showResubmit = true, email = '' }) {
  const t = useT();
  const lang = document.documentElement.lang || 'ar';
  const isPending = application.statusKey === 'pending';
  const details = [];
  if (application.referenceNumber) details.push([t(D.professional.referenceNumber), application.referenceNumber, true]);
  const submittedAt = formatLocalizedDate(application.submittedAt, lang);
  if (submittedAt) details.push([t(D.professional.submittedAt), submittedAt, false]);
  if (!isPending) {
    const reviewedAt = formatLocalizedDate(application.reviewedAt, lang);
    if (reviewedAt) details.push([t(D.professional.reviewedAt), reviewedAt, false]);
    if (application.reviewerName) details.push([t(D.professional.reviewer), application.reviewerName, true]);
  }

  return (
    <div className="captain-status-card">
      <div className="captain-status-head">
        <span className="label-hint">{t(D.professional.statusLabel)}</span>
        <ProfessionalStatusBadge statusKey={application.statusKey} />
      </div>

      {application.statusKey === 'pending' && (
        <div className="auth-helper-text" style={{ marginTop: 12 }}>
          <span>{t(D.professional.pendingMessage)}</span>
        </div>
      )}

      {application.statusKey === 'approved' && (
        <div className="auth-alert success" role="status" style={{ marginTop: 12 }}>
          <CheckCircle2 size={18} />
          <div className="auth-alert-content">
            <span>{t(D.professional.approvedMessage)}</span>
            <Link to="/login" className="btn accent sm">{t(D.ui.login)}</Link>
          </div>
        </div>
      )}

      {application.statusKey === 'rejected' && (
        <RejectionReasonBlock title={t(D.professional.rejectionReason)} reason={application.rejectionReason} />
      )}

      <StatusInfoTiles details={details} />

      {application.statusKey === 'rejected' && showResubmit && application.id && (
        <div className="captain-actions">
          <Link
            className="btn accent sm"
            to={`/professional/resubmit/${encodeURIComponent(application.id)}${(application.email || email) ? `?email=${encodeURIComponent(application.email || email)}` : ''}`}
            state={{ application: { ...application, email: application.email || email } }}
          >
            <span>{t(D.professional.editResubmit)}</span>
            <ArrowRight size={16} className="flip" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
