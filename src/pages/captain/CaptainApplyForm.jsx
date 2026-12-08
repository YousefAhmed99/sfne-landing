import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Contact,
  Copy,
  Dumbbell,
  Eye,
  EyeOff,
  FolderOpen,
  Info,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { captainsApi, buildCaptainFormData, getApplicationId } from '../../api/captains';
import { getErrorMessage, responseMentions } from '../../api/errorHandler';
import {
  isCaptainPasswordValid,
  validateCaptainName,
  validateEmail,
  validateGender,
  validatePhone,
  validateRequired,
  validateSpecializations,
  validateYearsOfExperience,
} from '../../utils/validation';
import { GENDER_OPTIONS, SPECIALIZATION_OPTIONS } from '../../constants/captainEnums';
import { ImageUploadField, PasswordRules, SpecializationChips, formatLocalizedDate } from './components';
import { WizardStepper } from '../auth/WizardStepper';
import { useWizard } from '../auth/useWizard';

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  city: '',
  gender: '',
  specializations: [],
  bio: '',
  yearsOfExperience: '',
  password: '',
  confirmPassword: '',
  nationalIdImage: null,
  profileImage: null,
};

const STEPS = [
  D.captain.steps.account,
  D.captain.steps.personal,
  D.captain.steps.professional,
  D.captain.steps.documentsReview,
];

const STEP_ICONS = [User, Contact, Dumbbell, FolderOpen];

function toInitial(values = {}) {
  return {
    ...EMPTY_FORM,
    firstName: values.firstName || '',
    lastName: values.lastName || '',
    email: values.email || '',
    phoneNumber: values.phoneNumber || '',
    city: values.city || '',
    gender: values.gender === undefined || values.gender === null || values.gender === '' ? '' : String(values.gender),
    specializations: Array.isArray(values.specializations) ? values.specializations : [],
    bio: values.bio || '',
    yearsOfExperience: values.yearsOfExperience ?? '',
    password: '',
    confirmPassword: '',
    nationalIdImage: null,
    profileImage: null,
  };
}

function fieldToStep(field, isResubmit) {
  const account = isResubmit ? ['firstName', 'lastName'] : ['firstName', 'lastName', 'email', 'password', 'confirmPassword'];
  const map = {
    firstName: 0, lastName: 0, email: 0, password: 0, confirmPassword: 0,
    phoneNumber: 1, city: 1, gender: 1,
    specializations: 2, yearsOfExperience: 2, bio: 2, nationalIdImage: 2, profileImage: 2,
  };
  if (account.includes(field)) return 0;
  return map[field] ?? 0;
}

function collectErrors(step, form, t, isResubmit) {
  const errors = {};

  if (step === 0) {
    const first = validateCaptainName(form.firstName);
    if (first) errors.firstName = t(first === 'large' ? D.captain.nameTooLong : D.auth.nameRequired);
    const last = validateCaptainName(form.lastName);
    if (last) errors.lastName = t(last === 'large' ? D.captain.nameTooLong : D.auth.nameRequired);
    if (!isResubmit) {
      const emailState = validateEmail(form.email);
      if (emailState) errors.email = t(emailState === 'invalid' ? D.auth.emailInvalid : D.auth.emailRequired);
      if (!isCaptainPasswordValid(form.password)) errors.password = t(D.auth.pwRequirementsError);
      if (!form.confirmPassword || form.password !== form.confirmPassword) errors.confirmPassword = t(D.auth.passwordsNoMatchInline);
    }
  }

  if (step === 1) {
    const phoneState = validatePhone(form.phoneNumber);
    if (phoneState) errors.phoneNumber = t(phoneState === 'invalid' ? D.captain.invalidPhone : D.captain.requiredField);
    if (validateRequired(form.city)) errors.city = t(D.captain.requiredField);
    if (validateGender(form.gender)) errors.gender = t(D.captain.requiredField);
  }

  if (step === 2) {
    if (validateSpecializations(form.specializations)) errors.specializations = t(D.captain.requiredSpecializations);
    if (validateYearsOfExperience(form.yearsOfExperience)) errors.yearsOfExperience = t(D.captain.invalidExperience);
    if (!isResubmit && !form.nationalIdImage) errors.nationalIdImage = t(D.captain.nationalIdRequired);
  }

  return errors;
}

/** Captain application wizard, used by apply and resubmit flows. */
export function CaptainApplyForm({
  mode = 'apply',
  applicationId = '',
  initialValues = null,
  application = null,
  prefillNotice = '',
}) {
  const t = useT();
  const navigate = useNavigate();
  const formRef = useRef(null);
  const isResubmit = mode === 'resubmit';
  const [form, setForm] = useState(() => toInitial(initialValues || application || {}));
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submission, setSubmission] = useState(null);
  const [copied, setCopied] = useState(false);
  const [emailDuplicate, setEmailDuplicate] = useState(false);

  const wizard = useWizard({
    steps: STEPS,
    t,
    announcementTemplate: D.wizard.stepAnnouncement,
    containerRef: formRef,
  });
  const {
    step,
    completedThrough,
    title,
    description,
    headingRef,
    announcement,
    jump,
    back,
    focusFirstInvalid,
    validateAndAdvance,
    reset,
  } = wizard;
  const lastStep = STEPS.length - 1;
  const StepIcon = STEP_ICONS[step] || User;

  useLangChangeReset(() => {
    setFieldErrors({});
    setFormError('');
    setCopied(false);
    setEmailDuplicate(false);
  });

  const setErrorsForStep = (index, errors) => {
    setFieldErrors((previous) => {
      const next = { ...previous };
      ([
        ['firstName', 'lastName', 'email', 'password', 'confirmPassword'],
        ['phoneNumber', 'city', 'gender'],
        ['specializations', 'yearsOfExperience', 'bio', 'nationalIdImage', 'profileImage'],
        [],
      ][index] || []).forEach((key) => { delete next[key]; });
      return { ...next, ...errors };
    });
  };

  const update = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((previous) => ({ ...previous, [key]: '' }));
  };

  const validateStep = (index) => {
    const errors = collectErrors(index, form, t, isResubmit);
    setErrorsForStep(index, errors);
    return errors;
  };

  const handleNext = () => {
    if (isLoading) return;
    validateAndAdvance((index) => {
      const errors = validateStep(index);
      return { valid: Object.keys(errors).length === 0 };
    });
  };

  const handleBack = () => { if (!isLoading) back(); };
  const handleStepClick = (index) => { if (!isLoading) jump(index); };

  const applyServerErrors = (response) => {
    const lang = document.documentElement.lang || 'ar';
    const message = getErrorMessage(response, lang);
    const duplicateEmail =
      response.status === 409 ||
      response.message === 'User.EmailDuplication' ||
      response.message === 'Captain.DuplicateEmail' ||
      response.message === 'User.DuplicateEmail' ||
      responseMentions(response, 'User.EmailDuplication');

    if (duplicateEmail) {
      setEmailDuplicate(true);
      setErrorsForStep(0, { email: message });
      jump(0);
      focusFirstInvalid(2);
      return;
    }

    const passwordIssue =
      response.message === 'Captain.PasswordRequired' ||
      /^Password/i.test(String(response.message || '')) ||
      responseMentions(response, 'password');
    if (passwordIssue && !isResubmit) {
      setErrorsForStep(0, { password: response.message === 'Captain.PasswordRequired' ? message : t(D.auth.pwRequirementsError) });
      jump(0);
      focusFirstInvalid(2);
      return;
    }

    const phoneInvalid = responseMentions(response, 'Invalid phone number format') || responseMentions(response, 'phone');
    if (phoneInvalid) {
      setErrorsForStep(1, { phoneNumber: t(D.captain.invalidPhoneServer) });
      jump(1);
      focusFirstInvalid(2);
      return;
    }

    const nationalIdIssue =
      response.message === 'Captain.NationalIdRequired' ||
      responseMentions(response, 'national id') ||
      responseMentions(response, 'NationalId');
    if (nationalIdIssue) {
      setErrorsForStep(2, { nationalIdImage: message });
      jump(2);
      focusFirstInvalid(2);
      return;
    }

    const blocked = isResubmit && (
      response.message === 'Captain.PendingReview' ||
      response.message === 'Captain.AlreadyApproved' ||
      responseMentions(response, 'pending review') ||
      responseMentions(response, 'already been approved')
    );
    if (blocked) {
      const usedEmail = String(form.email || initialValues?.email || application?.email || '').trim().toLowerCase();
      navigate(`/captain/status${usedEmail ? `?email=${encodeURIComponent(usedEmail)}` : ''}`, {
        replace: true,
        state: { email: usedEmail, message: D.captain.notRejectedError || D.captain.alreadyApprovedResubmit },
      });
      return;
    }

    setFormError(message);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step !== lastStep) { handleNext(); return; }
    if (isLoading) return;

    setFormError('');
    setEmailDuplicate(false);

    for (let index = 0; index < STEPS.length - 1; index += 1) {
      const errors = collectErrors(index, form, t, isResubmit);
      if (Object.keys(errors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...errors }));
        jump(index);
        focusFirstInvalid(2);
        return;
      }
    }
    setFieldErrors({});
    setIsLoading(true);

    try {
      const response = isResubmit
        ? await captainsApi.resubmitApplication(applicationId, buildCaptainFormData(form, 'resubmit'))
        : await captainsApi.applyCaptain(buildCaptainFormData(form, 'apply'));

      if (response.isSuccess) {
        if (isResubmit) {
          const usedEmail = String(form.email || initialValues?.email || application?.email || '').trim().toLowerCase();
          navigate(`/captain/status${usedEmail ? `?email=${encodeURIComponent(usedEmail)}` : ''}`, {
            replace: true,
            state: { email: usedEmail, message: D.captain.resubmitSuccess },
          });
          return;
        }
        const id = getApplicationId(response.object);
        setSubmission({ id, email: form.email.trim() });
        setForm(EMPTY_FORM);
        setFieldErrors({});
        setFormError('');
        setEmailDuplicate(false);
        setCopied(false);
        reset();
        return;
      }

      applyServerErrors(response);
    } catch (error) {
      setFormError(error.message || t(D.auth.genericError));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyId = async () => {
    if (!submission?.id || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(submission.id);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const statusHref = `/captain/status?email=${encodeURIComponent(submission?.email || '')}`;
  const lang = document.documentElement.lang || 'ar';
  const reviewDate = formatLocalizedDate(application?.reviewedAt, lang);
  const rejectionReason = application?.rejectionReason;
  const reviewerName = application?.reviewerName;

  if (submission) {
    return (
      <div className="captain-result captain-success" role="status">
        <span className="captain-success-icon"><Check size={32} strokeWidth={2.5} /></span>
        <div className="auth-header captain-success-head">
          <h3>{t(D.roleChoice.successTitle)}</h3>
          <p>{t(D.roleChoice.successText)}</p>
          <p className="muted">{t(D.roleChoice.successLoginNote)}</p>
        </div>

        <div className="captain-id-box">
          <span className="label-hint">{t(D.captain.applicationIdLabel)}</span>
          <code dir="ltr">{submission.id || t(D.wizard.notProvided)}</code>
          <button type="button" className="btn ghost xs" onClick={handleCopyId} aria-label={t(copied ? D.roleChoice.copied : D.roleChoice.copyId)}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{t(copied ? D.roleChoice.copied : D.roleChoice.copyId)}</span>
          </button>
        </div>

        <div className="captain-actions">
          <Link to={statusHref} state={{ email: submission.email }} className="btn accent sm">{t(D.captain.trackApplication)}</Link>
          <Link to="/" className="btn ghost sm">{t(D.auth.backToHome)}</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="auth-header captain-page-head">
        <h2>{t(isResubmit ? D.captain.resubmitTitle : D.captain.applyTitle)}</h2>
        <p>{t(isResubmit ? D.captain.resubmitSub : D.captain.applySub)}</p>
      </div>

      <WizardStepper
        steps={STEPS}
        current={step}
        completedThrough={completedThrough}
        onStepClick={handleStepClick}
        disabled={isLoading}
      />

      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>

      <div ref={formRef} className="wizard-step-content">
        <form className="wizard-form modern-form" onSubmit={handleSubmit} noValidate>
          <div className="wizard-form-card">
            <div className="wizard-card-head">
              <span className="wizard-badge" aria-hidden="true">
                <StepIcon size={26} />
              </span>
              <div className="auth-header wizard-card-heading">
                <h3 className="wizard-step-heading" ref={headingRef} tabIndex={-1}>{title}</h3>
                <p className="wizard-step-desc">{description}</p>
              </div>
            </div>

            {formError && (
              <div className="auth-alert error" role="alert">
                <AlertCircle size={18} />
                <div className="auth-alert-content">
                  <span>{formError}</span>
                  <Link to="/captain/status" className="auth-alert-action">{t(D.captain.trackApplication)} &larr;</Link>
                </div>
              </div>
            )}

            <div className="wizard-body">
          {step === 0 && isResubmit && (
            <>
              {rejectionReason && (
                <div className="captain-review rejected captain-resubmit-notice" role="alert">
                  <div className="captain-review-title">
                    <AlertCircle size={15} aria-hidden="true" />
                    <b>{t(D.captain.rejectionReason)}</b>
                  </div>
                  <p>{rejectionReason}</p>
                  {(reviewDate || reviewerName) && (
                    <p className="captain-resubmit-meta">
                      {reviewDate && <span>{t(D.captain.reviewedAt)}: <b dir="auto" style={{ unicodeBidi: 'plaintext' }}>{reviewDate}</b></span>}
                      {reviewDate && reviewerName && <span className="captain-resubmit-meta-sep" aria-hidden="true">•</span>}
                      {reviewerName && <span>{t(D.captain.reviewer)}: <b>{reviewerName}</b></span>}
                    </p>
                  )}
                </div>
              )}
              {prefillNotice && (
                <div className="auth-helper-text captain-prefill-note" role="status">
                  <Info size={16} aria-hidden="true" />
                  <span>{prefillNotice}</span>
                </div>
              )}
            </>
          )}

          {step === 0 && (
            <>
              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="cap-first">{t(D.captain.firstName)} <span className="req">*</span></label>
                  <div className={`input-wrap${fieldErrors.firstName ? ' invalid' : ''}`}>
                    <User size={18} className="input-icon" />
                    <input id="cap-first" type="text" value={form.firstName} onChange={(event) => update('firstName', event.target.value)} placeholder={t(D.captain.firstNamePlaceholder)} autoComplete="given-name" aria-invalid={Boolean(fieldErrors.firstName)} />
                  </div>
                  {fieldErrors.firstName && <small className="field-error" role="alert">{fieldErrors.firstName}</small>}
                </div>

                <div className="form-group">
                  <label htmlFor="cap-last">{t(D.captain.lastName)} <span className="req">*</span></label>
                  <div className={`input-wrap${fieldErrors.lastName ? ' invalid' : ''}`}>
                    <User size={18} className="input-icon" />
                    <input id="cap-last" type="text" value={form.lastName} onChange={(event) => update('lastName', event.target.value)} placeholder={t(D.captain.lastNamePlaceholder)} autoComplete="family-name" aria-invalid={Boolean(fieldErrors.lastName)} />
                  </div>
                  {fieldErrors.lastName && <small className="field-error" role="alert">{fieldErrors.lastName}</small>}
                </div>
              </div>

              {!isResubmit && (
                <div className="form-group">
                  <label htmlFor="cap-email">{t(D.captain.email)} <span className="req">*</span></label>
                  <div className={`input-wrap${fieldErrors.email ? ' invalid' : ''}`}>
                    <Mail size={18} className="input-icon" />
                    <input id="cap-email" type="email" dir="ltr" value={form.email} onChange={(event) => update('email', event.target.value)} placeholder={t(D.auth.emailPlaceholder)} autoComplete="email" aria-invalid={Boolean(fieldErrors.email)} />
                  </div>
                  {fieldErrors.email && <small className="field-error" role="alert">{fieldErrors.email}</small>}
                  {emailDuplicate && (
                    <Link to={`/captain/status?email=${encodeURIComponent(form.email.trim())}`} className="field-error-link">
                      {t(D.captain.trackApplication)} &larr;
                    </Link>
                  )}
                </div>
              )}

              {!isResubmit && (
                <>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="cap-password">{t(D.captain.password)} <span className="req">*</span></label>
                      <div className={`input-wrap${fieldErrors.password ? ' invalid' : ''}`}>
                        <Lock size={18} className="input-icon" />
                        <input id="cap-password" type={showPassword ? 'text' : 'password'} dir="ltr" value={form.password} onChange={(event) => update('password', event.target.value)} placeholder={t(D.auth.passwordPlaceholder)} autoComplete="new-password" aria-invalid={Boolean(fieldErrors.password)} />
                        <button type="button" className="input-btn" onClick={() => setShowPassword((value) => !value)} aria-label={t(showPassword ? D.captain.hidePassword : D.captain.showPassword)}>
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                      {fieldErrors.password && <small className="field-error" role="alert">{fieldErrors.password}</small>}
                    </div>

                    <div className="form-group">
                      <label htmlFor="cap-confirm">{t(D.captain.confirmPassword)} <span className="req">*</span></label>
                      <div className={`input-wrap${fieldErrors.confirmPassword ? ' invalid' : ''}`}>
                        <Lock size={18} className="input-icon" />
                        <input id="cap-confirm" type={showConfirmPassword ? 'text' : 'password'} dir="ltr" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} placeholder={t(D.auth.passwordPlaceholder)} autoComplete="new-password" aria-invalid={Boolean(fieldErrors.confirmPassword)} />
                        <button type="button" className="input-btn" onClick={() => setShowConfirmPassword((value) => !value)} aria-label={t(showConfirmPassword ? D.captain.hidePassword : D.captain.showPassword)}>
                          {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                      {fieldErrors.confirmPassword && <small className="field-error" role="alert">{fieldErrors.confirmPassword}</small>}
                    </div>
                  </div>

                  <PasswordRules password={form.password} confirmPassword={form.confirmPassword} />
                </>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <div className="form-row-2">
                <div className="form-group">
                  <div className="label-row">
                    <label htmlFor="cap-phone">{t(D.captain.phoneNumber)} <span className="req">*</span></label>
                    <small className="label-hint">{t(D.captain.phoneHint)}</small>
                  </div>
                  <div className={`input-wrap${fieldErrors.phoneNumber ? ' invalid' : ''}`}>
                    <Phone size={18} className="input-icon" />
                    <input id="cap-phone" type="tel" dir="ltr" value={form.phoneNumber} onChange={(event) => update('phoneNumber', event.target.value)} placeholder={t(D.captain.phonePlaceholder)} autoComplete="tel" aria-invalid={Boolean(fieldErrors.phoneNumber)} />
                  </div>
                  {fieldErrors.phoneNumber && <small className="field-error" role="alert">{fieldErrors.phoneNumber}</small>}
                </div>

                <div className="form-group">
                  <div className="label-row">
                    <label htmlFor="cap-city">{t(D.captain.city)} <span className="req">*</span></label>
                    <small className="label-hint">{t(D.captain.cityHint)}</small>
                  </div>
                  <div className={`input-wrap${fieldErrors.city ? ' invalid' : ''}`}>
                    <MapPin size={18} className="input-icon" />
                    <input id="cap-city" type="text" value={form.city} onChange={(event) => update('city', event.target.value)} placeholder={t(D.captain.cityPlaceholder)} autoComplete="address-level2" aria-invalid={Boolean(fieldErrors.city)} />
                  </div>
                  {fieldErrors.city && <small className="field-error" role="alert">{fieldErrors.city}</small>}
                </div>
              </div>

              <div className="form-group wizard-span">
                <div className="label-row">
                  <label htmlFor="cap-gender">{t(D.captain.gender)} <span className="req">*</span></label>
                  <small className="label-hint">{t(D.captain.genderHint)}</small>
                </div>
                <div className={`input-wrap${fieldErrors.gender ? ' invalid' : ''}`}>
                  <User size={18} className="input-icon" />
                  <select id="cap-gender" value={form.gender} onChange={(event) => update('gender', event.target.value)} aria-invalid={Boolean(fieldErrors.gender)}>
                    <option value="">{t(D.captain.genderHint)}</option>
                    {GENDER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{t(option.label)}</option>
                    ))}
                  </select>
                </div>
                {fieldErrors.gender && <small className="field-error" role="alert">{fieldErrors.gender}</small>}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <SpecializationChips
                value={form.specializations}
                error={fieldErrors.specializations}
                disabled={isLoading}
                onChange={(next) => update('specializations', next)}
              />

              <div className="form-group wizard-span">
                <div className="label-row">
                  <label htmlFor="cap-experience">{t(D.captain.yearsOfExperience)}</label>
                  <small className="label-hint">{t(D.captain.experienceHint)}</small>
                </div>
                <input id="cap-experience" className="captain-plain-input" type="number" min="0" step="1" inputMode="numeric" value={form.yearsOfExperience} onChange={(event) => update('yearsOfExperience', event.target.value)} aria-invalid={Boolean(fieldErrors.yearsOfExperience)} />
                {fieldErrors.yearsOfExperience && <small className="field-error" role="alert">{fieldErrors.yearsOfExperience}</small>}
              </div>

              <div className="form-group wizard-span">
                <div className="label-row">
                  <label htmlFor="cap-bio">{t(D.captain.bio)}</label>
                  <small className="label-hint">{t(D.captain.bioHint)}</small>
                </div>
                <textarea id="cap-bio" className="captain-plain-input" rows="2" value={form.bio} onChange={(event) => update('bio', event.target.value)} placeholder={t(D.captain.bioPlaceholder)} />
              </div>

              <div className="form-row-2 wizard-span">
                <ImageUploadField
                  id="cap-national-id"
                  label={D.captain.nationalIdImage}
                  hint={isResubmit ? D.captain.leaveImageEmptyHint : D.captain.nationalIdHint}
                  required={!isResubmit}
                  disabled={isLoading}
                  error={fieldErrors.nationalIdImage}
                  file={form.nationalIdImage}
                  initialPreview={application?.nationalIdImageUrl || ''}
                  onChange={(file) => update('nationalIdImage', file)}
                />
                <ImageUploadField
                  id="cap-profile-image"
                  label={D.captain.profileImage}
                  hint={isResubmit ? D.captain.leaveImageEmptyHint : D.captain.profileImageHint}
                  disabled={isLoading}
                  file={form.profileImage}
                  initialPreview={application?.profileImageUrl || ''}
                  onChange={(file) => update('profileImage', file)}
                />
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="wizard-summary">
                <b className="wizard-summary-title">{t(D.captain.summary.title)}</b>
                <div className="wizard-summary-grid">
                  <div className="wizard-summary-group">
                    <div className="wizard-summary-head">
                      <b>{t(D.captain.summary.account)}</b>
                      <button type="button" className="wizard-summary-edit" onClick={() => handleStepClick(0)} disabled={isLoading}>{t(D.wizard.edit)}</button>
                    </div>
                    <div className="wizard-summary-line"><span>{t(D.captain.firstName)}</span><b>{form.firstName || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.captain.lastName)}</span><b>{form.lastName || t(D.wizard.notProvided)}</b></div>
                    {!isResubmit && <div className="wizard-summary-line"><span>{t(D.captain.email)}</span><b dir="ltr">{form.email || t(D.wizard.notProvided)}</b></div>}
                  </div>

                  <div className="wizard-summary-group">
                    <div className="wizard-summary-head">
                      <b>{t(D.captain.summary.personal)}</b>
                      <button type="button" className="wizard-summary-edit" onClick={() => handleStepClick(1)} disabled={isLoading}>{t(D.wizard.edit)}</button>
                    </div>
                    <div className="wizard-summary-line"><span>{t(D.captain.phoneNumber)}</span><b dir="ltr">{form.phoneNumber || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.captain.city)}</span><b>{form.city || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.captain.gender)}</span><b>{t(GENDER_OPTIONS.find((option) => String(option.value) === String(form.gender))?.label || D.wizard.notProvided)}</b></div>
                  </div>

                  <div className="wizard-summary-group">
                    <div className="wizard-summary-head">
                      <b>{t(D.captain.summary.professional)}</b>
                      <button type="button" className="wizard-summary-edit" onClick={() => handleStepClick(2)} disabled={isLoading}>{t(D.wizard.edit)}</button>
                    </div>
                    <div className="wizard-summary-line">
                      <span>{t(D.captain.specializations)}</span>
                      <b>{form.specializations.length ? form.specializations.map((value) => t(SPECIALIZATION_OPTIONS.find((option) => String(option.value) === String(value))?.label || D.wizard.notProvided)).join(' ') : t(D.wizard.notProvided)}</b>
                    </div>
                    <div className="wizard-summary-line"><span>{t(D.captain.yearsOfExperience)}</span><b>{form.yearsOfExperience || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.captain.bio)}</span><b>{form.bio || t(D.wizard.notProvided)}</b></div>
                  </div>

                  <div className="wizard-summary-group">
                    <div className="wizard-summary-head">
                      <b>{t(D.captain.summary.documents)}</b>
                      <button type="button" className="wizard-summary-edit" onClick={() => handleStepClick(2)} disabled={isLoading}>{t(D.wizard.edit)}</button>
                    </div>
                    <div className="wizard-summary-line"><span>{t(D.captain.nationalIdImage)}</span><code dir="ltr">{form.nationalIdImage?.name || (isResubmit ? t(D.captain.unchangedFile) : t(D.wizard.notProvided))}</code></div>
                    <div className="wizard-summary-line"><span>{t(D.captain.profileImage)}</span><code dir="ltr">{form.profileImage?.name || (isResubmit ? t(D.captain.unchangedFile) : t(D.wizard.notProvided))}</code></div>
                  </div>
                </div>
              </div>
            </>
          )}
            </div>
          </div>

          <div className="wizard-nav">
            {step > 0 && (
              <button type="button" className="btn ghost" onClick={handleBack} disabled={isLoading}>
                <ArrowLeft size={16} className="flip" />
                <span>{t(D.wizard.back)}</span>
              </button>
            )}

            {step < lastStep ? (
              <button type="button" className="btn accent" onClick={handleNext} disabled={isLoading}>
                <span>{t(D.wizard.next)}</span>
                <ArrowRight size={16} className="flip" />
              </button>
            ) : (
              <button type="submit" className="btn accent" disabled={isLoading}>
                {isLoading ? <span className="mini-spinner" /> : (
                  <>
                    <span>{t(isResubmit ? D.captain.resubmitBtn : D.captain.applyBtn)}</span>
                    <ArrowRight size={16} className="flip" />
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>

      {!isResubmit && (
        <div className="auth-footer-prompt">
          <span>{t(D.captain.statusIntro)}</span>
          <Link to="/captain/status" className="auth-link-bold">{t(D.captain.trackApplication)}</Link>
        </div>
      )}
    </>
  );
}
