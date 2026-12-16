import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Camera, Check, CheckCircle2, FileText, Image as ImageIcon, X } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { getPasswordChecks, validateGymOwnerDocumentFile, validateGymOwnerImageFile } from '../../utils/validation';
import { GYM_AMENITY_OPTIONS, GYM_GENDER_POLICY_OPTIONS } from '../../constants/gymOwnerEnums';
import { formatLocalizedDate, RejectionReasonBlock, StatusInfoTiles } from '../captain/components';

export { formatLocalizedDate };

export function GymOwnerStatusBadge({ statusKey = 'unknown' }) {
  const t = useT();
  const labels = {
    pending: D.gymOwner.statusPending,
    approved: D.gymOwner.statusApproved,
    rejected: D.gymOwner.statusRejected,
    unknown: D.gymOwner.statusUnknown,
  };
  return (
    <span className={`chip captain-status ${statusKey}`}>
      {statusKey === 'approved' ? <CheckCircle2 size={13} /> : null}
      {statusKey === 'rejected' ? <AlertCircle size={13} /> : null}
      {t(labels[statusKey] || D.gymOwner.statusUnknown)}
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
function formatFileSize(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Document/image picker for gym owner files (20MB, jpg/jpeg/png/webp/pdf; imageOnly for logo). */
export function GymOwnerFileField({
  id,
  label,
  hint,
  required = false,
  accept = 'image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf',
  file = null,
  disabled = false,
  error = '',
  imageOnly = false,
  existingName = '',
  onChange,
}) {
  const t = useT();
  const inputRef = useRef(null);
  const [objectUrl, setObjectUrl] = useState('');
  const [localError, setLocalError] = useState('');
  useLangChangeReset(() => setLocalError(''));

  useEffect(() => {
    if (!file || !isImage(file)) { setObjectUrl(''); return undefined; }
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
    if (!picked) { clear(); return; }
    const state = imageOnly ? validateGymOwnerImageFile(picked) : validateGymOwnerDocumentFile(picked);
    if (state) {
      const typeMsg = imageOnly ? D.gymOwner.imageTypeInvalid : D.gymOwner.fileTypeInvalid;
      setLocalError(t(state === 'large' ? D.gymOwner.fileTooLarge : typeMsg));
      event.target.value = '';
      onChange?.(null);
      return;
    }
    setLocalError('');
    onChange?.(picked);
  };

  const shownError = localError || error;
  const preview = objectUrl || '';
  const fileName = file?.name || (existingName ? t(D.gymOwner.currentFileKept) : t(D.gymOwner.noFileSelected));
  const fileSize = file ? formatFileSize(file.size) : '';
  const showPdf = file ? isPdf(file) : Boolean(existingName && !file);

  return (
    <div className={`form-group captain-upload${shownError ? ' invalid' : ''}`}>
      <div className="label-row">
        <label htmlFor={id}>{t(label)}{required ? <> <span className="req">*</span></> : null}</label>
        <small className="label-hint">{t(hint)}</small>
      </div>
      <div className="captain-upload-inner">
        <div className="captain-upload-preview" aria-hidden="true">
          {preview ? <img src={preview} alt="" /> : (
            <div className="captain-upload-placeholder">
              {showPdf ? <FileText size={28} /> : <ImageIcon size={28} />}
              <span>{file ? file.name : t(existingName ? D.gymOwner.currentFileKept : D.gymOwner.noFileSelected)}</span>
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
            <span>{t(D.gymOwner.chooseFile)}</span>
            <input ref={inputRef} id={id} type="file" accept={accept} className="captain-file-input" aria-label={t(label)} aria-invalid={Boolean(shownError)} aria-required={required || undefined} disabled={disabled} onChange={handleChange} />
          </label>
          {file && !disabled ? <button type="button" className="btn ghost sm" onClick={clear}>{t(D.gymOwner.removeFile)}</button> : null}
        </div>
      </div>
      {shownError && <small className="field-error" role="alert">{shownError}</small>}
    </div>
  );
}

export function GenderPolicySelect({ value = '', onChange, error = '', disabled = false }) {
  const t = useT();
  return (
    <div className={`form-group${error ? ' invalid' : ''}`}>
      <div className="label-row">
        <label htmlFor="gym-gender-policy">{t(D.gymOwner.genderPolicy)} <span className="req">*</span></label>
        <small className="label-hint">{t(D.gymOwner.genderPolicyHint)}</small>
      </div>
      <select id="gym-gender-policy" value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} aria-invalid={Boolean(error)}>
        <option value="">{t(D.gymOwner.genderPolicyHint)}</option>
        {GYM_GENDER_POLICY_OPTIONS.map((opt) => <option key={opt.value} value={String(opt.value)}>{t(opt.label)}</option>)}
      </select>
      {error && <small className="field-error" role="alert">{error}</small>}
    </div>
  );
}

export function AmenityChips({ value = [], onChange, error = '', disabled = false }) {
  const t = useT();
  const selected = Array.isArray(value) ? value : [];
  const toggle = (optionValue) => {
    const next = selected.includes(optionValue) ? selected.filter((v) => v !== optionValue) : [...selected, optionValue];
    onChange(next);
  };
  return (
    <div className="form-group wizard-span">
      <div className="label-row">
        <label id="gym-amenities-label">{t(D.gymOwner.amenities)} <span className="req">*</span></label>
        <small className="label-hint">{t(D.gymOwner.amenitiesHint)}</small>
      </div>
      <div className="captain-chips" role="group" aria-labelledby="gym-amenities-label" aria-invalid={Boolean(error)}>
        {GYM_AMENITY_OPTIONS.map((option) => {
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

export function GymOwnerApplicationStatusCard({ application, showResubmit = true, email = '' }) {
  const t = useT();
  const lang = document.documentElement.lang || 'ar';
  const isPending = application.statusKey === 'pending';
  const applicationEmail = String(email || application?.email || application?.businessEmail || '').trim().toLowerCase();
  const details = [];
  const submittedAt = formatLocalizedDate(application.submittedAt, lang);
  if (submittedAt) details.push([t(D.gymOwner.submittedAt), submittedAt, false]);
  if (!isPending) {
    const reviewedAt = formatLocalizedDate(application.reviewedAt, lang);
    if (reviewedAt) details.push([t(D.gymOwner.reviewedAt), reviewedAt, false]);
    if (application.reviewerName) details.push([t(D.gymOwner.reviewer), application.reviewerName, true]);
  }

  return (
    <div className="captain-status-card">
      <div className="captain-status-head">
        <span className="label-hint">{t(D.gymOwner.statusLabel)}</span>
        <GymOwnerStatusBadge statusKey={application.statusKey} />
      </div>

      {application.statusKey === 'pending' && (
        <div className="auth-helper-text" style={{ marginTop: 12 }}><span>{t(D.gymOwner.pendingMessage)}</span></div>
      )}
      {application.statusKey === 'approved' && (
        <div className="auth-alert success" role="status" style={{ marginTop: 12 }}>
          <CheckCircle2 size={18} />
          <div className="auth-alert-content">
            <span>{t(D.gymOwner.approvedMessage)}</span>
            <Link to="/login" className="btn accent sm">{t(D.ui.login)}</Link>
          </div>
        </div>
      )}
      {application.statusKey === 'rejected' && (
        <RejectionReasonBlock title={t(D.gymOwner.rejectionReason)} reason={application.rejectionReason} />
      )}
      <StatusInfoTiles details={details} />
      {application.statusKey === 'rejected' && showResubmit && application.id && (
        <div className="captain-actions">
          <Link className="btn accent sm" to={`/gym-owner/resubmit/${encodeURIComponent(application.id)}${applicationEmail ? `?email=${encodeURIComponent(applicationEmail)}` : ''}`} state={{ application: { ...application, email: applicationEmail } }}>
            <span>{t(D.gymOwner.editResubmit)}</span>
            <ArrowRight size={16} className="flip" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
