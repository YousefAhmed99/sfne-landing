import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Building2, CheckCircle2, ClipboardCheck, Eye, EyeOff, Info, Lock, Mail, MapPin, Phone, User } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { gymOwnersApi, buildGymOwnerFormData, getGymOwnerApplicationId, getGymOwnerApiError, getGymOwnerFieldErrorCode } from '../../api/gymOwners';
import { isPasswordValid, validateEmail, validateGymOwnerEgyptianMobile } from '../../utils/validation';
import { GYM_AMENITY_OPTIONS, GYM_GENDER_POLICY_OPTIONS } from '../../constants/gymOwnerEnums';
import { AmenityChips, GenderPolicySelect, GymOwnerFileField, PasswordRules } from './components';
import { WizardStepper } from '../auth/WizardStepper';
import { useWizard } from '../auth/useWizard';

const STORAGE_KEY = 'sfne-gym-owner-prefill';

function savePrefill(values, applicationId) {
  try {
    const payload = {
      applicationId: applicationId || '',
      email: String(values.businessEmail || '').trim().toLowerCase(),
      savedAt: new Date().toISOString(),
      values: {
        firstOwnerName: values.firstOwnerName || '',
        lastOwnerName: values.lastOwnerName || '',
        phoneNumber: values.phoneNumber || '',
        gymCommercialName: values.gymCommercialName || '',
        gymBrandName: values.gymBrandName || '',
        businessPhone: values.businessPhone || '',
        businessEmail: String(values.businessEmail || '').trim().toLowerCase(),
        city: values.city || '',
        district: values.district || '',
        streetAddress: values.streetAddress || '',
        genderPolicy: values.genderPolicy ?? '',
        amenities: Array.isArray(values.amenities) ? values.amenities : [],
      },
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch { /* ignore storage errors */ }
}

export function loadGymOwnerPrefill() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch { return null; }
}

export function clearGymOwnerPrefill() {
  try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore legacy */ }
}

const EMPTY = {
  firstOwnerName: '', lastOwnerName: '', phoneNumber: '', password: '', confirmPassword: '',
  gymCommercialName: '', gymBrandName: '', businessPhone: '', businessEmail: '',
  city: '', district: '', streetAddress: '', genderPolicy: '', amenities: [],
  operatingLicenseImage: null, ownerNationalIdImage: null, logoImage: null, commercialRegistrationImage: null,
};

const STEPS = [D.gymOwner.steps.owner, D.gymOwner.steps.gym, D.gymOwner.steps.location, D.gymOwner.steps.review];
const STEP_ICONS = [User, Building2, MapPin, ClipboardCheck];

function toInitial(values = {}) {
  return {
    ...EMPTY,
    firstOwnerName: values.firstOwnerName || '',
    lastOwnerName: values.lastOwnerName || '',
    phoneNumber: values.phoneNumber || '',
    password: '',
    confirmPassword: '',
    gymCommercialName: values.gymCommercialName || '',
    gymBrandName: values.gymBrandName || '',
    businessPhone: values.businessPhone || '',
    businessEmail: values.businessEmail || values.email || '',
    city: values.city || '',
    district: values.district || '',
    streetAddress: values.streetAddress || '',
    genderPolicy: values.genderPolicy === undefined || values.genderPolicy === null || values.genderPolicy === '' ? '' : String(values.genderPolicy),
    amenities: Array.isArray(values.amenities) ? values.amenities.map((v) => String(v)) : [],
    operatingLicenseImage: null,
    ownerNationalIdImage: null,
    logoImage: null,
    commercialRegistrationImage: null,
  };
}

function digitsOnly(value, max = 11) {
  return String(value || '').replace(/\D/g, '').slice(0, max);
}

function fieldToStep(field, isResubmit) {
  const map = {
    firstOwnerName: 0, lastOwnerName: 0, phoneNumber: 0, password: 0, confirmPassword: 0,
    gymCommercialName: 1, gymBrandName: 1, businessPhone: 1, businessEmail: 1,
    city: 2, district: 2, streetAddress: 2, genderPolicy: 2, amenities: 2,
    operatingLicenseImage: 2, ownerNationalIdImage: 2, logoImage: 2, commercialRegistrationImage: 2,
  };
  if (isResubmit && (field === 'password' || field === 'confirmPassword' || field === 'businessEmail')) return 1;
  return map[field] ?? 0;
}

function validateStep(index, form, t, isResubmit) {
  const errors = {};
  const req = (v) => !String(v ?? '').trim();
  const nameErr = (v, max = 100) => {
    const s = String(v ?? '').trim();
    if (!s) return t(D.gymOwner.requiredField);
    if (s.length > max) return t(D.gymOwner.requiredField);
    return '';
  };
  if (index === 0) {
    const fn = nameErr(form.firstOwnerName, 100); if (fn) errors.firstOwnerName = fn;
    const ln = nameErr(form.lastOwnerName, 100); if (ln) errors.lastOwnerName = ln;
    const ph = validateGymOwnerEgyptianMobile(form.phoneNumber); if (ph) errors.phoneNumber = t(D.gymOwner.invalidPhone);
    if (!isResubmit) {
      if (!isPasswordValid(form.password)) errors.password = t(D.gymOwner.passwordRules);
      if (!form.confirmPassword || form.password !== form.confirmPassword) errors.confirmPassword = t(D.auth.passwordsNoMatchInline);
    }
  }
  if (index === 1) {
    if (req(form.gymCommercialName)) errors.gymCommercialName = t(D.gymOwner.requiredField);
    else if (String(form.gymCommercialName).trim().length > 200) errors.gymCommercialName = t(D.gymOwner.requiredField);
    if (String(form.gymBrandName || '').trim().length > 200) errors.gymBrandName = t(D.gymOwner.requiredField);
    const bp = validateGymOwnerEgyptianMobile(form.businessPhone); if (bp) errors.businessPhone = t(D.gymOwner.invalidPhone);
    if (!isResubmit) {
      const em = validateEmail(form.businessEmail); if (em) errors.businessEmail = t(em === 'invalid' ? D.gymOwner.invalidEmail : D.gymOwner.requiredField);
    }
  }
  if (index === 2) {
    if (req(form.city)) errors.city = t(D.gymOwner.requiredField); else if (String(form.city).trim().length > 100) errors.city = t(D.gymOwner.requiredField);
    if (req(form.district)) errors.district = t(D.gymOwner.requiredField); else if (String(form.district).trim().length > 100) errors.district = t(D.gymOwner.requiredField);
    const streetMax = isResubmit ? 500 : 300;
    if (req(form.streetAddress)) errors.streetAddress = t(D.gymOwner.requiredField); else if (String(form.streetAddress).trim().length > streetMax) errors.streetAddress = t(D.gymOwner.requiredField);
    if (!form.genderPolicy || !['1','2','3','4'].includes(String(form.genderPolicy))) errors.genderPolicy = t(D.gymOwner.genderPolicyRequired);
    if (!Array.isArray(form.amenities) || form.amenities.length < 1) errors.amenities = t(D.gymOwner.amenitiesRequired);
    if (!isResubmit && !form.operatingLicenseImage) errors.operatingLicenseImage = t(D.gymOwner.fileRequired);
    if (!isResubmit && !form.ownerNationalIdImage) errors.ownerNationalIdImage = t(D.gymOwner.fileRequired);
  }
  return errors;
}

function pickLabel(list, value, t) {
  const found = list.find((o) => String(o.value) === String(value));
  return found ? t(found.label) : String(value || '');
}

export function GymOwnerApplyForm({ mode = 'apply', applicationId = '', initialValues = null, application = null, prefillNotice = '' }) {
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

  const wizard = useWizard({ steps: STEPS, t, announcementTemplate: D.wizard.stepAnnouncement, containerRef: formRef });
  const { step, completedThrough, title, description, headingRef, announcement, jump, back, focusFirstInvalid, validateAndAdvance } = wizard;
  const lastStep = STEPS.length - 1;
  const StepIcon = STEP_ICONS[step] || User;

  useLangChangeReset(() => { setFieldErrors({}); setFormError(''); });

  const setErrorsForStep = (index, errors) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      const keys = [
        ['firstOwnerName','lastOwnerName','phoneNumber','password','confirmPassword'],
        ['gymCommercialName','gymBrandName','businessPhone','businessEmail'],
        ['city','district','streetAddress','genderPolicy','amenities','operatingLicenseImage','ownerNationalIdImage','logoImage','commercialRegistrationImage'],
        [],
      ][index] || [];
      keys.forEach((k) => { delete next[k]; });
      return { ...next, ...errors };
    });
  };

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    if (formError) setFormError('');
  };

  const validateStepAndStore = (index) => { const errors = validateStep(index, form, t, isResubmit); setErrorsForStep(index, errors); return errors; };
  const handleNext = () => { if (isLoading) return; validateAndAdvance((index) => ({ valid: Object.keys(validateStepAndStore(index)).length === 0 })); };
  const handleBack = () => { if (!isLoading) back(); };
  const handleStepClick = (index) => { if (!isLoading) jump(index); };

  const applyServerError = (response) => {
    const msg = getGymOwnerApiError(response, t(D.gymOwner.statusLoadError));
    const fieldCode = getGymOwnerFieldErrorCode(response);
    if (fieldCode?.field === 'businessEmail') {
      setErrorsForStep(1, { businessEmail: t(D.gymOwner.duplicateEmail) });
      jump(1); requestAnimationFrame(() => requestAnimationFrame(() => focusFirstInvalid(1)));
      return;
    }
    const hay = JSON.stringify(response?.errors || response?.raw || response || '').toLowerCase() + ' ' + String(response?.message || '').toLowerCase();
    const mappings = [
      ['businessphone', 'businessPhone'], ['phonenumber', 'phoneNumber'], ['firstname', 'firstOwnerName'], ['lastname', 'lastOwnerName'],
      ['gymcommercialname', 'gymCommercialName'], ['gymbrandname', 'gymBrandName'], ['streetaddress', 'streetAddress'], ['city', 'city'], ['district', 'district'],
      ['genderpolicy', 'genderPolicy'], ['amenities', 'amenities'], ['operatinglicense', 'operatingLicenseImage'], ['nationalid', 'ownerNationalIdImage'],
      ['commercialregistration', 'commercialRegistrationImage'], ['logo', 'logoImage'], ['businessemail', 'businessEmail'], ['password', 'password'],
    ];
    for (const [needle, field] of mappings) {
      if (hay.includes(needle)) {
        const idx = fieldToStep(field, isResubmit);
        setFieldErrors((prev) => ({ ...prev, [field]: msg || t(D.gymOwner.requiredField) }));
        jump(idx); requestAnimationFrame(() => requestAnimationFrame(() => focusFirstInvalid(1)));
        return;
      }
    }
    const code = String(response?.message || '');
    if (code === 'GymOwner.PendingReview' || code === 'GymOwner.AlreadyApproved') {
      const email = String(form.businessEmail || '').trim().toLowerCase();
      navigate(`/gym-owner/status${email ? `?email=${encodeURIComponent(email)}` : ''}`, {
        replace: true,
        state: { email, message: code === 'GymOwner.AlreadyApproved' ? D.gymOwner.approvedMessage : D.gymOwner.pendingMessage },
      });
      return;
    }
    setFormError(msg);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    setFormError('');
    for (let i = 0; i < lastStep; i++) {
      const errs = validateStepAndStore(i);
      if (Object.keys(errs).length > 0) { jump(i); focusFirstInvalid(1); return; }
    }
    setIsLoading(true);
    try {
      const fd = buildGymOwnerFormData(form, isResubmit ? 'resubmit' : 'apply');
      const response = isResubmit ? await gymOwnersApi.resubmitGymOwnerApplication(applicationId, fd) : await gymOwnersApi.applyGymOwner(fd);
      if (response.isSuccess) {
        const newId = getGymOwnerApplicationId(response.object) || applicationId || '';
        const email = String(form.businessEmail || initialValues?.email || application?.email || '').trim().toLowerCase();
        savePrefill({ ...form, businessEmail: email }, newId);
        if (isResubmit) {
          navigate(`/gym-owner/status?email=${encodeURIComponent(email)}`, { replace: true, state: { email, message: D.gymOwner.resubmitSuccess } });
        } else {
          setSubmission({ id: newId, email });
        }
        return;
      }
      if (response.status === 409 || getGymOwnerFieldErrorCode(response)?.field === 'businessEmail') {
        setErrorsForStep(1, { businessEmail: t(D.gymOwner.duplicateEmail) }); jump(1); focusFirstInvalid(2); return;
      }
      applyServerError(response);
    } catch (err) {
      setFormError(err?.message || t(D.gymOwner.statusLoadError));
    } finally { setIsLoading(false); }
  };

  if (submission) {
    const normalizedEmail = String(submission.email || '').trim().toLowerCase();
    return (
      <div className="wizard-step-content">
        <div className="wizard-form modern-form">
          <div className="wizard-form-card">
            <div className="wizard-card-head">
              <span className="wizard-badge" aria-hidden="true"><CheckCircle2 size={26} /></span>
              <div className="auth-header wizard-card-heading">
                <h3 className="wizard-step-heading">{t(D.gymOwner.applyTitle)}</h3>
                <p className="wizard-step-desc">{t(D.gymOwner.applySuccess)}</p>
              </div>
            </div>
            <div className="wizard-body">
              <div className="auth-alert success" role="status">
                <CheckCircle2 size={18} />
                <div className="auth-alert-content">
                  <span>{t(D.gymOwner.pendingMessage)}</span>
                  {normalizedEmail && (
                    <small style={{ display: 'block', marginTop: 4, color: 'inherit', overflowWrap: 'anywhere' }}>
                      {t(D.gymOwner.trackEmailLine)}{' '}
                      <bdi dir="ltr" style={{ unicodeBidi: 'plaintext' }}>{normalizedEmail}</bdi>
                    </small>
                  )}
                </div>
              </div>
              <div className="captain-actions">
                <Link to={`/gym-owner/status?email=${encodeURIComponent(normalizedEmail)}`} className="btn accent">{t(D.gymOwner.trackApplication)}</Link>
                <Link to="/" className="btn ghost">{t(D.gymOwner.backToHome)}</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const docStatus = (file, required) => {
    if (file) return file.name;
    if (isResubmit) return t(D.gymOwner.unchangedFile);
    return required ? t(D.gymOwner.requiredField) : t(D.gymOwner.notUploaded);
  };

  return (
    <>
      <div className="auth-header captain-page-head">
        <h2>{t(isResubmit ? D.gymOwner.resubmitTitle : D.gymOwner.applyTitle)}</h2>
        <p>{t(isResubmit ? D.gymOwner.resubmitSub : D.gymOwner.applySub)}</p>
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
              <span className="wizard-badge" aria-hidden="true"><StepIcon size={26} /></span>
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
                <Link to="/gym-owner/status" className="auth-alert-action">{t(D.gymOwner.trackApplication)} &larr;</Link>
              </div>
            </div>
          )}

          <div className="wizard-body">
            {step === 0 && isResubmit && (
              <>
                {application?.statusKey === 'rejected' && application?.rejectionReason && (
                  <div className="captain-review rejected captain-resubmit-notice" role="alert">
                    <div className="captain-review-title"><AlertCircle size={15} aria-hidden="true" /><b>{t(D.gymOwner.rejectionReason)}</b></div>
                    <p>{application.rejectionReason}</p>
                  </div>
                )}
                {prefillNotice && (
                  <div className="auth-helper-text captain-prefill-note" role="status"><Info size={16} aria-hidden="true" /><span>{prefillNotice}</span></div>
                )}
              </>
            )}

            {step === 0 && (
              <>
                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="go-first">{t(D.gymOwner.firstOwnerName)} <span className="req">*</span></label>
                    <div className={`input-wrap${fieldErrors.firstOwnerName ? ' invalid' : ''}`}>
                      <User size={18} className="input-icon" />
                      <input id="go-first" type="text" value={form.firstOwnerName} maxLength={100} onChange={(e) => update('firstOwnerName', e.target.value)} placeholder={t(D.gymOwner.firstOwnerNamePlaceholder)} autoComplete="given-name" aria-invalid={Boolean(fieldErrors.firstOwnerName)} />
                    </div>
                    {fieldErrors.firstOwnerName && <small className="field-error" role="alert">{fieldErrors.firstOwnerName}</small>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="go-last">{t(D.gymOwner.lastOwnerName)} <span className="req">*</span></label>
                    <div className={`input-wrap${fieldErrors.lastOwnerName ? ' invalid' : ''}`}>
                      <User size={18} className="input-icon" />
                      <input id="go-last" type="text" value={form.lastOwnerName} maxLength={100} onChange={(e) => update('lastOwnerName', e.target.value)} placeholder={t(D.gymOwner.lastOwnerNamePlaceholder)} autoComplete="family-name" aria-invalid={Boolean(fieldErrors.lastOwnerName)} />
                    </div>
                    {fieldErrors.lastOwnerName && <small className="field-error" role="alert">{fieldErrors.lastOwnerName}</small>}
                  </div>
                </div>

                <div className="form-group">
                  <div className="label-row">
                    <label htmlFor="go-phone">{t(D.gymOwner.phoneNumber)} <span className="req">*</span></label>
                    <small className="label-hint">{t(D.gymOwner.phoneHint)}</small>
                  </div>
                  <div className={`input-wrap${fieldErrors.phoneNumber ? ' invalid' : ''}`}>
                    <Phone size={18} className="input-icon" />
                    <input id="go-phone" type="tel" dir="ltr" inputMode="numeric" value={form.phoneNumber} onChange={(e) => update('phoneNumber', digitsOnly(e.target.value, 11))} placeholder={t(D.gymOwner.phonePlaceholder)} autoComplete="tel" aria-invalid={Boolean(fieldErrors.phoneNumber)} />
                  </div>
                  {fieldErrors.phoneNumber && <small className="field-error" role="alert">{fieldErrors.phoneNumber}</small>}
                </div>

                {!isResubmit && (
                  <>
                    <div className="form-row-2">
                      <div className="form-group">
                        <label htmlFor="go-pass">{t(D.gymOwner.password)} <span className="req">*</span></label>
                        <div className={`input-wrap${fieldErrors.password ? ' invalid' : ''}`}>
                          <Lock size={18} className="input-icon" />
                          <input id="go-pass" type={showPassword ? 'text' : 'password'} dir="ltr" value={form.password} onChange={(e) => update('password', e.target.value)} placeholder={t(D.auth.passwordPlaceholder)} autoComplete="new-password" aria-invalid={Boolean(fieldErrors.password)} />
                          <button type="button" className="input-btn" onClick={() => setShowPassword((v) => !v)} aria-label={t(showPassword ? D.auth.hidePassword : D.auth.showPassword)}>
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {fieldErrors.password && <small className="field-error" role="alert">{fieldErrors.password}</small>}
                      </div>
                      <div className="form-group">
                        <label htmlFor="go-pass2">{t(D.gymOwner.confirmPassword)} <span className="req">*</span></label>
                        <div className={`input-wrap${fieldErrors.confirmPassword ? ' invalid' : ''}`}>
                          <Lock size={18} className="input-icon" />
                          <input id="go-pass2" type={showConfirmPassword ? 'text' : 'password'} dir="ltr" value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} placeholder={t(D.auth.passwordPlaceholder)} autoComplete="new-password" aria-invalid={Boolean(fieldErrors.confirmPassword)} />
                          <button type="button" className="input-btn" onClick={() => setShowConfirmPassword((v) => !v)} aria-label={t(showConfirmPassword ? D.auth.hidePassword : D.auth.showPassword)}>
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
                    <label htmlFor="go-gymname">{t(D.gymOwner.gymCommercialName)} <span className="req">*</span></label>
                    <div className={`input-wrap${fieldErrors.gymCommercialName ? ' invalid' : ''}`}>
                      <Building2 size={18} className="input-icon" />
                      <input id="go-gymname" type="text" value={form.gymCommercialName} maxLength={200} onChange={(e) => update('gymCommercialName', e.target.value)} placeholder={t(D.gymOwner.gymCommercialNamePlaceholder)} aria-invalid={Boolean(fieldErrors.gymCommercialName)} />
                    </div>
                    {fieldErrors.gymCommercialName && <small className="field-error" role="alert">{fieldErrors.gymCommercialName}</small>}
                  </div>
                  <div className="form-group">
                    <div className="label-row">
                      <label htmlFor="go-brand">{t(D.gymOwner.gymBrandName)}</label>
                      <small className="label-hint">{t(D.gymOwner.optionalHint)}</small>
                    </div>
                    <div className={`input-wrap${fieldErrors.gymBrandName ? ' invalid' : ''}`}>
                      <Building2 size={18} className="input-icon" />
                      <input id="go-brand" type="text" value={form.gymBrandName} maxLength={200} onChange={(e) => update('gymBrandName', e.target.value)} placeholder={t(D.gymOwner.gymBrandNamePlaceholder)} />
                    </div>
                    {fieldErrors.gymBrandName && <small className="field-error" role="alert">{fieldErrors.gymBrandName}</small>}
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <div className="label-row">
                      <label htmlFor="go-bphone">{t(D.gymOwner.businessPhone)} <span className="req">*</span></label>
                      <small className="label-hint">{t(D.gymOwner.phoneHint)}</small>
                    </div>
                    <div className={`input-wrap${fieldErrors.businessPhone ? ' invalid' : ''}`}>
                      <Phone size={18} className="input-icon" />
                      <input id="go-bphone" type="tel" dir="ltr" inputMode="numeric" value={form.businessPhone} onChange={(e) => update('businessPhone', digitsOnly(e.target.value, 11))} placeholder={t(D.gymOwner.businessPhonePlaceholder)} autoComplete="tel" aria-invalid={Boolean(fieldErrors.businessPhone)} />
                    </div>
                    {fieldErrors.businessPhone && <small className="field-error" role="alert">{fieldErrors.businessPhone}</small>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="go-bemail">{t(D.gymOwner.businessEmail)} <span className="req">*</span></label>
                    <div className={`input-wrap${fieldErrors.businessEmail ? ' invalid' : ''}`}>
                      <Mail size={18} className="input-icon" />
                      <input id="go-bemail" type="email" dir="ltr" value={form.businessEmail} onChange={(e) => update('businessEmail', e.target.value)} placeholder={t(D.gymOwner.businessEmailPlaceholder)} autoComplete="email" disabled={isResubmit} aria-invalid={Boolean(fieldErrors.businessEmail)} />
                    </div>
                    {fieldErrors.businessEmail && <small className="field-error" role="alert">{fieldErrors.businessEmail}</small>}
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="go-city">{t(D.gymOwner.city)} <span className="req">*</span></label>
                    <div className={`input-wrap${fieldErrors.city ? ' invalid' : ''}`}>
                      <MapPin size={18} className="input-icon" />
                      <input id="go-city" type="text" value={form.city} maxLength={100} onChange={(e) => update('city', e.target.value)} placeholder={t(D.gymOwner.cityPlaceholder)} autoComplete="address-level2" aria-invalid={Boolean(fieldErrors.city)} />
                    </div>
                    {fieldErrors.city && <small className="field-error" role="alert">{fieldErrors.city}</small>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="go-district">{t(D.gymOwner.district)} <span className="req">*</span></label>
                    <div className={`input-wrap${fieldErrors.district ? ' invalid' : ''}`}>
                      <MapPin size={18} className="input-icon" />
                      <input id="go-district" type="text" value={form.district} maxLength={100} onChange={(e) => update('district', e.target.value)} placeholder={t(D.gymOwner.districtPlaceholder)} aria-invalid={Boolean(fieldErrors.district)} />
                    </div>
                    {fieldErrors.district && <small className="field-error" role="alert">{fieldErrors.district}</small>}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="go-street">{t(D.gymOwner.streetAddress)} <span className="req">*</span></label>
                  <div className={`input-wrap${fieldErrors.streetAddress ? ' invalid' : ''}`}>
                    <MapPin size={18} className="input-icon" />
                    <input id="go-street" type="text" value={form.streetAddress} maxLength={isResubmit ? 500 : 300} onChange={(e) => update('streetAddress', e.target.value)} placeholder={t(D.gymOwner.streetAddressPlaceholder)} aria-invalid={Boolean(fieldErrors.streetAddress)} />
                  </div>
                  {fieldErrors.streetAddress && <small className="field-error" role="alert">{fieldErrors.streetAddress}</small>}
                </div>

                <GenderPolicySelect value={form.genderPolicy} onChange={(v) => update('genderPolicy', v)} error={fieldErrors.genderPolicy} disabled={isLoading} />
                <AmenityChips value={form.amenities} onChange={(v) => update('amenities', v)} error={fieldErrors.amenities} disabled={isLoading} />

                <div className="label-row" style={{ marginTop: 4 }}>
                  <label>{t(D.gymOwner.documentsSection)}</label>
                  <small className="label-hint">{t(D.gymOwner.requiredDocHint)}</small>
                </div>
                <div className="form-row-2 wizard-span">
                  <GymOwnerFileField id="go-license" label={D.gymOwner.operatingLicenseImage} hint={D.gymOwner.requiredDocHint} required={!isResubmit} file={form.operatingLicenseImage} error={fieldErrors.operatingLicenseImage} onChange={(f) => update('operatingLicenseImage', f)} />
                  <GymOwnerFileField id="go-nid" label={D.gymOwner.ownerNationalIdImage} hint={D.gymOwner.requiredDocHint} required={!isResubmit} file={form.ownerNationalIdImage} error={fieldErrors.ownerNationalIdImage} onChange={(f) => update('ownerNationalIdImage', f)} />
                </div>
                <div className="form-row-2 wizard-span">
                  <GymOwnerFileField id="go-logo" label={D.gymOwner.logoImage} hint={D.gymOwner.logoHint} file={form.logoImage} imageOnly accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" error={fieldErrors.logoImage} onChange={(f) => update('logoImage', f)} />
                  <GymOwnerFileField id="go-cr" label={D.gymOwner.commercialRegistrationImage} hint={D.gymOwner.optionalDocHint} file={form.commercialRegistrationImage} error={fieldErrors.commercialRegistrationImage} onChange={(f) => update('commercialRegistrationImage', f)} />
                </div>
              </>
            )}

            {step === 3 && (
              <div className="wizard-summary">
                <b className="wizard-summary-title">{t(D.gymOwner.summary.title)}</b>
                <div className="wizard-summary-grid">
                  <div className="wizard-summary-group">
                    <div className="wizard-summary-head">
                      <b>{t(D.gymOwner.reviewOwner)}</b>
                      <button type="button" className="wizard-summary-edit" onClick={() => handleStepClick(0)} disabled={isLoading}>{t(D.gymOwner.reviewEdit)}</button>
                    </div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.firstOwnerName)}</span><b>{form.firstOwnerName || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.lastOwnerName)}</span><b>{form.lastOwnerName || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.phoneNumber)}</span><b dir="ltr">{form.phoneNumber || t(D.wizard.notProvided)}</b></div>
                  </div>

                  <div className="wizard-summary-group">
                    <div className="wizard-summary-head">
                      <b>{t(D.gymOwner.reviewGym)}</b>
                      <button type="button" className="wizard-summary-edit" onClick={() => handleStepClick(1)} disabled={isLoading}>{t(D.gymOwner.reviewEdit)}</button>
                    </div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.gymCommercialName)}</span><b>{form.gymCommercialName || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.gymBrandName)}</span><b>{form.gymBrandName || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.businessPhone)}</span><b dir="ltr">{form.businessPhone || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.businessEmail)}</span><b dir="ltr">{form.businessEmail || t(D.wizard.notProvided)}</b></div>
                  </div>

                  <div className="wizard-summary-group">
                    <div className="wizard-summary-head">
                      <b>{t(D.gymOwner.reviewLocation)}</b>
                      <button type="button" className="wizard-summary-edit" onClick={() => handleStepClick(2)} disabled={isLoading}>{t(D.gymOwner.reviewEdit)}</button>
                    </div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.city)}</span><b>{form.city || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.district)}</span><b>{form.district || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.streetAddress)}</span><b>{form.streetAddress || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.genderPolicy)}</span><b>{pickLabel(GYM_GENDER_POLICY_OPTIONS, form.genderPolicy, t) || t(D.wizard.notProvided)}</b></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.amenities)}</span><b>{(form.amenities || []).map((v) => pickLabel(GYM_AMENITY_OPTIONS, v, t)).join('ØŒ ') || t(D.wizard.notProvided)}</b></div>
                  </div>

                  <div className="wizard-summary-group">
                    <div className="wizard-summary-head">
                      <b>{t(D.gymOwner.reviewDocuments)}</b>
                      <button type="button" className="wizard-summary-edit" onClick={() => handleStepClick(2)} disabled={isLoading}>{t(D.gymOwner.reviewEdit)}</button>
                    </div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.operatingLicenseImage)}</span><code dir="ltr">{docStatus(form.operatingLicenseImage, true)}</code></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.ownerNationalIdImage)}</span><code dir="ltr">{docStatus(form.ownerNationalIdImage, true)}</code></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.logoImage)}</span><code dir="ltr">{docStatus(form.logoImage, false)}</code></div>
                    <div className="wizard-summary-line"><span>{t(D.gymOwner.commercialRegistrationImage)}</span><code dir="ltr">{docStatus(form.commercialRegistrationImage, false)}</code></div>
                  </div>
                </div>
              </div>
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
              {isLoading ? <span className="btn-spinner" /> : <span>{t(isResubmit ? D.gymOwner.resubmitBtn : D.gymOwner.applyBtn)}</span>}
            </button>
          )}
        </div>
      </form>
    </div>
    </>
  );
}
