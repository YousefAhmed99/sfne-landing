import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BriefcaseMedical,
  Check,
  Eye,
  EyeOff,
  FolderOpen,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Phone,
  Stethoscope,
  User,
} from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import {
  professionalsApi,
  buildProfessionalFormData,
  getApiError,
  getProfessionalFieldErrorCode,
  getProfessionalApplicationId,
} from '../../api/professionals';
import { getErrorMessage } from '../../api/errorHandler';
import {
  getPasswordChecks,
  isPasswordValid,
  validateDocumentFile,
  validateEgyptianMobile,
  validateEmail,
  validateName,
  validateProfileImageFile,
  validateRequired,
} from '../../utils/validation';
import {
  GENDER_OPTIONS,
  PROFESSION_TYPE_OPTIONS,
  NUTRITION_SPECIALIZATION_OPTIONS,
  ACADEMIC_DEGREE_OPTIONS,
  CONSULTATION_MODE_OPTIONS,
} from '../../constants/professionalEnums';
import { WizardStepper } from '../auth/WizardStepper';
import { useWizard } from '../auth/useWizard';
import {
  AdditionalDocumentsField,
  DocumentUploadField,
  PasswordRules,
  SpecializationChips,
} from './components';

const STEP_ICONS = [User, Stethoscope, BriefcaseMedical, FolderOpen];

const EMPTY = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
  phoneNumber: '',
  city: '',
  gender: '',
  professionType: '',
  specializations: [],
  academicDegree: '',
  yearsOfExperience: '',
  licenseNumber: '',
  syndicateCardNumber: '',
  licenseAuthority: '',
  clinicAddress: '',
  consultationMode: '',
  isAcceptingNewClients: true,
  bio: '',
  nationalIdImage: null,
  syndicateCardImage: null,
  licenseImage: null,
  profileImage: null,
  additionalDocuments: [],
};

const STEPS = [
  { key: 'account', title: D.professional.steps.account.title, description: D.professional.steps.account.description },
  { key: 'professional', title: D.professional.steps.professional.title, description: D.professional.steps.professional.description },
  { key: 'license', title: D.professional.steps.license.title, description: D.professional.steps.license.description },
  { key: 'review', title: D.professional.steps.review.title, description: D.professional.steps.review.description },
];

function toInitial(values = {}) {
  return {
    ...EMPTY,
    ...values,
    gender: values.gender ?? '',
    professionType: values.professionType ?? '',
    academicDegree: values.academicDegree ?? '',
    consultationMode: values.consultationMode ?? '',
    specializations: Array.isArray(values.specializations) ? values.specializations : [],
    additionalDocuments: Array.isArray(values.additionalDocuments) ? values.additionalDocuments : [],
    nationalIdImage: null,
    syndicateCardImage: null,
    licenseImage: null,
    profileImage: null,
  };
}

function fieldToStep(field) {
  const map = {
    firstName: 0, lastName: 0, email: 0, password: 0, confirmPassword: 0, phoneNumber: 0, city: 0, gender: 0,
    professionType: 1, specializations: 1, academicDegree: 1, yearsOfExperience: 1,
    licenseNumber: 2, syndicateCardNumber: 2, licenseAuthority: 2, clinicAddress: 2, consultationMode: 2, isAcceptingNewClients: 2, bio: 2,
    nationalIdImage: 2, syndicateCardImage: 2, licenseImage: 2, profileImage: 2, additionalDocuments: 2,
  };
  return map[field] ?? 0;
}

function labelFor(options, value, t) {
  const found = options.find((o) => String(o.value) === String(value));
  return found ? t(found.label) : '';
}

function fileLabel(file, fallback, t) {
  if (file?.name) return file.name;
  return fallback || t(D.professional.noFileSelected);
}

function ReviewRow({ label, value }) {
  return (
    <div className="pro-review-row">
      <span className="pro-review-label">{label}</span>
      <b className="pro-review-value">{value || '—'}</b>
    </div>
  );
}

export function ProfessionalApplyForm({ mode = 'apply', initialValues = null, applicationId = '', onSuccess }) {
  const t = useT();
  const navigate = useNavigate();
  const isResubmit = mode === 'resubmit';
  const [form, setForm] = useState(() => toInitial(initialValues || {}));
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const containerRef = useRef(null);

  useLangChangeReset(() => { setFormError(''); setFieldErrors({}); });

  const wizard = useWizard({
    steps: STEPS,
    t,
    announcementTemplate: D.wizard.stepAnnouncement,
    containerRef,
  });

  const StepIcon = STEP_ICONS[wizard.step] || User;

  const set = (name, value) => {
    setForm((p) => ({ ...p, [name]: value }));
    setFieldErrors((p) => (p[name] ? { ...p, [name]: '' } : p));
    if (formError) setFormError('');
  };

  const onInput = (e) => {
    const { name, value, type, checked } = e.target;
    set(name, type === 'checkbox' ? checked : value);
  };

  const passwordChecks = getPasswordChecks(form.password);
  void passwordChecks;
  const confirmState = form.confirmPassword ? (form.password === form.confirmPassword ? 'match' : 'mismatch') : '';

  const validateStep = (step) => {
    const next = {};
    if (step === 0) {
      const fn = validateName(form.firstName);
      const ln = validateName(form.lastName);
      if (fn) next.firstName = fn === 'required' ? D.professional.requiredField : D.auth.nameInvalid;
      if (ln) next.lastName = ln === 'required' ? D.professional.requiredField : D.auth.nameInvalid;
      if (!isResubmit) {
        const em = validateEmail(form.email);
        if (em) next.email = em === 'required' ? D.professional.requiredField : D.auth.emailInvalid;
        if (!form.password) next.password = D.professional.requiredField;
        else if (!isPasswordValid(form.password)) next.password = D.auth.pwRequirementsError;
        if (!form.confirmPassword) next.confirmPassword = D.professional.requiredField;
        else if (form.password !== form.confirmPassword) next.confirmPassword = D.auth.passwordsNoMatchInline;
      }
      const ph = validateEgyptianMobile(form.phoneNumber);
      if (ph) next.phoneNumber = ph === 'required' ? D.professional.requiredField : D.professional.invalidPhone;
      const city = validateRequired(form.city);
      if (city) next.city = D.professional.requiredField;
      if (!String(form.gender)) next.gender = D.professional.requiredField;
    }

    if (step === 1) {
      if (!String(form.professionType)) next.professionType = D.professional.requiredField;
      if (!String(form.academicDegree)) next.academicDegree = D.professional.requiredField;
      const exp = String(form.yearsOfExperience).trim();
      if (exp === '') next.yearsOfExperience = D.professional.requiredField;
      else if (!/^\d+$/.test(exp) || Number(exp) < 0) next.yearsOfExperience = D.professional.invalidExperience;
      if (!Array.isArray(form.specializations) || form.specializations.length === 0) next.specializations = D.professional.requiredSpecializations;
    }

    if (step === 2) {
      const lic = validateRequired(form.licenseNumber);
      if (lic) next.licenseNumber = D.professional.requiredField;
      const syn = validateRequired(form.syndicateCardNumber);
      if (syn) next.syndicateCardNumber = D.professional.requiredField;
      if (!String(form.consultationMode)) next.consultationMode = D.professional.requiredField;
      if (!isResubmit) {
        if (!form.nationalIdImage) next.nationalIdImage = D.professional.nationalIdRequired;
        if (!form.syndicateCardImage) next.syndicateCardImage = D.professional.syndicateCardRequired;
        if (!form.licenseImage) next.licenseImage = D.professional.licenseImageRequired;
      }
      const checkDoc = (file, key) => {
        const r = validateDocumentFile(file);
        if (r) next[key] = r === 'large' ? D.professional.fileTooLarge : D.professional.fileTypeInvalid;
      };
      const checkImg = (file, key) => {
        const r = validateProfileImageFile(file);
        if (r) next[key] = r === 'large' ? D.professional.fileTooLarge : D.professional.profileImageTypeInvalid;
      };
      if (form.nationalIdImage) checkDoc(form.nationalIdImage, 'nationalIdImage');
      if (form.syndicateCardImage) checkDoc(form.syndicateCardImage, 'syndicateCardImage');
      if (form.licenseImage) checkDoc(form.licenseImage, 'licenseImage');
      if (form.profileImage) checkImg(form.profileImage, 'profileImage');
      (form.additionalDocuments || []).forEach((f) => {
        const r = validateDocumentFile(f);
        if (r && !next.additionalDocuments) next.additionalDocuments = r === 'large' ? D.professional.fileTooLarge : D.professional.fileTypeInvalid;
      });
    }

    setFieldErrors((p) => ({ ...p, ...next }));
    return { ok: Object.keys(next).length === 0, errors: next };
  };

  const jumpToField = (field, message) => {
    const step = fieldToStep(field);
    wizard.goTo(step);
    setFieldErrors((p) => ({ ...p, [field]: message }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    for (let s = 0; s < 3; s += 1) {
      const r = validateStep(s);
      if (!r.ok) { wizard.goTo(s); return; }
    }
    setIsLoading(true);
    try {
      const fd = buildProfessionalFormData(form, isResubmit ? 'resubmit' : 'apply');
      const res = isResubmit
        ? await professionalsApi.resubmitProfessional(applicationId, fd)
        : await professionalsApi.applyProfessional(fd);
      if (res.isSuccess) {
        const newId = getProfessionalApplicationId(res.object) || applicationId;
        if (isResubmit) {
          const email = form.email || initialValues?.email || '';
          navigate(`/professional/status?email=${encodeURIComponent(email)}`, { replace: true, state: { email, message: D.professional.resubmitSuccess } });
        } else {
          navigate('/professional/received', { replace: true, state: { email: form.email, applicationId: newId } });
        }
        onSuccess?.(res);
        return;
      }
      const fieldCode = getProfessionalFieldErrorCode(res);
      if (fieldCode) {
        const msg =
          fieldCode.key === 'duplicateEmail' ? D.professional.duplicateEmail :
          fieldCode.key === 'duplicateSyndicate' ? D.professional.duplicateSyndicateNumber :
          D.professional.duplicateLicense;
        jumpToField(fieldCode.field, t(msg));
        return;
      }
      const raw = getApiError(res, '');
      const lower = String(raw).toLowerCase();
      if (lower.includes('email') && (lower.includes('duplicate') || lower.includes('exist') || res.status === 409)) { jumpToField('email', t(D.professional.duplicateEmail)); return; }
      if (lower.includes('syndicate') && (lower.includes('duplicate') || lower.includes('exist') || lower.includes('already') || res.status === 409)) { jumpToField('syndicateCardNumber', t(D.professional.duplicateSyndicateNumber)); return; }
      if (lower.includes('license') && (lower.includes('duplicate') || lower.includes('exist') || lower.includes('already') || res.status === 409)) { jumpToField('licenseNumber', t(D.professional.duplicateLicense)); return; }
      if (lower.includes('file') || lower.includes('document') || lower.includes('image') || lower.includes('attachment')) wizard.goTo(2);
      if (isResubmit && res.status === 400 && (lower.includes('reject') || lower.includes('status') || lower.includes('pending') || lower.includes('approved') || lower.includes('notrejected'))) {
        const email = form.email || initialValues?.email || '';
        navigate(`/professional/status?email=${encodeURIComponent(email)}`, { replace: true, state: { email, message: D.professional.notRejectedError } });
        return;
      }
      if (res.status === 404 && isResubmit) { setFormError(t(D.professional.missingIdError)); return; }
      setFormError(getErrorMessage(res, document.documentElement.lang || 'ar') || t(D.auth.genericError));
    } catch (err) {
      setFormError(getApiError(err, '') || t(D.auth.genericError));
    } finally {
      setIsLoading(false);
    }
  };

  const err = (name) => fieldErrors[name] ? <small id={`${name}-error`} className="field-error" role="alert">{t(fieldErrors[name])}</small> : null;
  const invalid = (name) => Boolean(fieldErrors[name]);
  const describedBy = (name) => (fieldErrors[name] ? `${name}-error` : undefined);
  const summaryValue = (val) => val || '—';

  return (
    <>
      <div className="auth-header captain-page-head">
        <h2>{t(isResubmit ? D.professional.resubmitTitle : D.professional.applyTitle)}</h2>
        <p>{t(isResubmit ? D.professional.resubmitSub : D.professional.applySub)}</p>
      </div>

      <WizardStepper
        steps={STEPS}
        current={wizard.step}
        completedThrough={wizard.completedThrough}
        onStepClick={wizard.goTo}
        disabled={isLoading}
      />

      <div className="sr-only" role="status" aria-live="polite">{wizard.announcement}</div>

      <div ref={containerRef} className="wizard-step-content">
        <form className="wizard-form modern-form" onSubmit={handleSubmit} noValidate>
          <div className="wizard-form-card">
            <div className="wizard-card-head">
              <span className="wizard-badge" aria-hidden="true"><StepIcon size={26} /></span>
              <div className="auth-header wizard-card-heading">
                <h3 className="wizard-step-heading" ref={wizard.headingRef} tabIndex={-1}>{t(STEPS[wizard.step].title)}</h3>
                <p className="wizard-step-desc">{t(STEPS[wizard.step].description)}</p>
              </div>
            </div>

            {formError && (
              <div className="auth-alert error" role="alert">
                <AlertCircle size={18} />
                <span>{formError}</span>
              </div>
            )}

            <div className="wizard-body">
              {wizard.step === 0 && (
                <>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="pro-firstName">{t(D.professional.firstName)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('firstName') ? ' invalid' : ''}`}>
                        <span className="input-icon"><User size={18} /></span>
                        <input id="pro-firstName" name="firstName" value={form.firstName} onChange={onInput} placeholder={t(D.professional.firstNamePlaceholder)} autoComplete="given-name" aria-invalid={invalid('firstName')} aria-describedby={describedBy('firstName')} />
                      </div>
                      {err('firstName')}
                    </div>
                    <div className="form-group">
                      <label htmlFor="pro-lastName">{t(D.professional.lastName)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('lastName') ? ' invalid' : ''}`}>
                        <span className="input-icon"><User size={18} /></span>
                        <input id="pro-lastName" name="lastName" value={form.lastName} onChange={onInput} placeholder={t(D.professional.lastNamePlaceholder)} autoComplete="family-name" aria-invalid={invalid('lastName')} aria-describedby={describedBy('lastName')} />
                      </div>
                      {err('lastName')}
                    </div>
                  </div>

                  <div className="form-row-2">
                    {!isResubmit && (
                      <div className="form-group">
                        <label htmlFor="pro-email">{t(D.professional.email)} <span className="req">*</span></label>
                        <div className={`input-wrap${invalid('email') ? ' invalid' : ''}`}>
                          <span className="input-icon"><Mail size={18} /></span>
                          <input id="pro-email" name="email" type="email" value={form.email} onChange={onInput} placeholder="name@example.com" autoComplete="email" dir="ltr" aria-invalid={invalid('email')} aria-describedby={describedBy('email')} />
                        </div>
                        {err('email')}
                      </div>
                    )}
                    <div className="form-group">
                      <label htmlFor="pro-phone">{t(D.professional.phoneNumber)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('phoneNumber') ? ' invalid' : ''}`}>
                        <span className="input-icon"><Phone size={18} /></span>
                        <input id="pro-phone" name="phoneNumber" value={form.phoneNumber} onChange={onInput} placeholder={t(D.professional.phonePlaceholder)} autoComplete="tel" inputMode="tel" dir="ltr" aria-invalid={invalid('phoneNumber')} aria-describedby="pro-phone-hint pro-phone-error" />
                      </div>
                      <small id="pro-phone-hint" className="field-hint">{t(D.professional.phoneHint)}</small>
                      {invalid('phoneNumber') && <small id="pro-phone-error" className="field-error" role="alert">{t(fieldErrors.phoneNumber)}</small>}
                    </div>
                    {isResubmit && (
                      <div className="form-group">
                        <label htmlFor="pro-city">{t(D.professional.city)} <span className="req">*</span></label>
                        <div className={`input-wrap${invalid('city') ? ' invalid' : ''}`}>
                          <span className="input-icon"><MapPin size={18} /></span>
                          <input id="pro-city" name="city" value={form.city} onChange={onInput} placeholder={t(D.professional.cityPlaceholder)} autoComplete="address-level2" aria-invalid={invalid('city')} aria-describedby={describedBy('city')} />
                        </div>
                        {err('city')}
                      </div>
                    )}
                  </div>

                  <div className="form-row-2">
                    {!isResubmit && (
                      <div className="form-group">
                        <label htmlFor="pro-city">{t(D.professional.city)} <span className="req">*</span></label>
                        <div className={`input-wrap${invalid('city') ? ' invalid' : ''}`}>
                          <span className="input-icon"><MapPin size={18} /></span>
                          <input id="pro-city" name="city" value={form.city} onChange={onInput} placeholder={t(D.professional.cityPlaceholder)} autoComplete="address-level2" aria-invalid={invalid('city')} aria-describedby={describedBy('city')} />
                        </div>
                        {err('city')}
                      </div>
                    )}
                    <div className={`form-group${isResubmit ? ' wizard-span' : ''}`}>
                      <label htmlFor="pro-gender">{t(D.professional.gender)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('gender') ? ' invalid' : ''}`}>
                        <select id="pro-gender" name="gender" value={form.gender} onChange={onInput} aria-invalid={invalid('gender')} aria-describedby={describedBy('gender')}>
                          <option value="">{t(D.professional.genderHint)}</option>
                          {GENDER_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
                        </select>
                      </div>
                      {err('gender')}
                    </div>
                  </div>

                  {!isResubmit && (
                    <>
                      <div className="form-row-2">
                        <div className="form-group">
                          <label htmlFor="pro-password">{t(D.professional.password)} <span className="req">*</span></label>
                          <div className={`input-wrap${invalid('password') ? ' invalid' : ''}`}>
                            <span className="input-icon"><Lock size={18} /></span>
                            <input id="pro-password" name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={onInput} placeholder="••••••••" autoComplete="new-password" aria-invalid={invalid('password')} aria-describedby={describedBy('password')} />
                            <button type="button" className="input-btn toggle-password" onClick={() => setShowPassword((v) => !v)} aria-label={t(showPassword ? D.auth.hidePassword : D.auth.showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                          </div>
                          {err('password')}
                        </div>
                        <div className="form-group">
                          <label htmlFor="pro-confirm">{t(D.professional.confirmPassword)} <span className="req">*</span></label>
                          <div className={`input-wrap${confirmState === 'mismatch' || invalid('confirmPassword') ? ' invalid' : confirmState === 'match' ? ' valid' : ''}`}>
                            <span className="input-icon"><Lock size={18} /></span>
                            <input id="pro-confirm" name="confirmPassword" type={showConfirm ? 'text' : 'password'} value={form.confirmPassword} onChange={onInput} placeholder="••••••••" autoComplete="new-password" aria-invalid={confirmState === 'mismatch' || invalid('confirmPassword')} aria-describedby={describedBy('confirmPassword')} />
                            <button type="button" className="input-btn toggle-password" onClick={() => setShowConfirm((v) => !v)} aria-label={t(showConfirm ? D.auth.hidePassword : D.auth.showPassword)}>{showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                          </div>
                          {err('confirmPassword')}
                        </div>
                      </div>
                      <PasswordRules password={form.password} confirmPassword={form.confirmPassword} />
                    </>
                  )}
                </>
              )}

              {wizard.step === 1 && (
                <>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="pro-professionType">{t(D.professional.professionType)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('professionType') ? ' invalid' : ''}`}>
                        <span className="input-icon"><Stethoscope size={18} /></span>
                        <select id="pro-professionType" name="professionType" value={form.professionType} onChange={onInput} aria-invalid={invalid('professionType')} aria-describedby={describedBy('professionType')}>
                          <option value="">{t(D.professional.professionTypeHint)}</option>
                          {PROFESSION_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
                        </select>
                      </div>
                      {err('professionType')}
                    </div>
                    <div className="form-group">
                      <label htmlFor="pro-academicDegree">{t(D.professional.academicDegree)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('academicDegree') ? ' invalid' : ''}`}>
                        <span className="input-icon"><GraduationCap size={18} /></span>
                        <select id="pro-academicDegree" name="academicDegree" value={form.academicDegree} onChange={onInput} aria-invalid={invalid('academicDegree')} aria-describedby={describedBy('academicDegree')}>
                          <option value="">{t(D.professional.academicDegreeHint)}</option>
                          {ACADEMIC_DEGREE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
                        </select>
                      </div>
                      {err('academicDegree')}
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="pro-yearsOfExperience">{t(D.professional.yearsOfExperience)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('yearsOfExperience') ? ' invalid' : ''}`}>
                        <span className="input-icon"><BriefcaseMedical size={18} /></span>
                        <input id="pro-yearsOfExperience" name="yearsOfExperience" type="number" min="0" step="1" value={form.yearsOfExperience} onChange={onInput} placeholder="0" inputMode="numeric" dir="ltr" aria-invalid={invalid('yearsOfExperience')} aria-describedby="pro-exp-hint pro-yearsOfExperience-error" />
                      </div>
                      <small id="pro-exp-hint" className="field-hint">{t(D.professional.experienceHint)}</small>
                      {invalid('yearsOfExperience') && <small id="pro-yearsOfExperience-error" className="field-error" role="alert">{t(fieldErrors.yearsOfExperience)}</small>}
                    </div>
                  </div>

                  <SpecializationChips
                    value={form.specializations}
                    onChange={(vals) => set('specializations', vals)}
                    error={fieldErrors.specializations ? t(fieldErrors.specializations) : ''}
                    disabled={isLoading}
                  />
                </>
              )}

              {wizard.step === 2 && (
                <>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="pro-licenseNumber">{t(D.professional.licenseNumber)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('licenseNumber') ? ' invalid' : ''}`}>
                        <span className="input-icon"><Stethoscope size={18} /></span>
                        <input id="pro-licenseNumber" name="licenseNumber" value={form.licenseNumber} onChange={onInput} placeholder={t(D.professional.licenseNumberPlaceholder)} dir="ltr" aria-invalid={invalid('licenseNumber')} aria-describedby="pro-lic-hint pro-licenseNumber-error" />
                      </div>
                      <small id="pro-lic-hint" className="field-hint">{t(D.professional.licenseNumberHint)}</small>
                      {invalid('licenseNumber') && <small id="pro-licenseNumber-error" className="field-error" role="alert">{t(fieldErrors.licenseNumber)}</small>}
                    </div>
                    <div className="form-group">
                      <label htmlFor="pro-syndicateCardNumber">{t(D.professional.syndicateCardNumber)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('syndicateCardNumber') ? ' invalid' : ''}`}>
                        <input id="pro-syndicateCardNumber" name="syndicateCardNumber" value={form.syndicateCardNumber} onChange={onInput} placeholder={t(D.professional.syndicateCardNumberPlaceholder)} dir="ltr" aria-invalid={invalid('syndicateCardNumber')} aria-describedby="pro-syn-hint pro-syndicateCardNumber-error" />
                      </div>
                      <small id="pro-syn-hint" className="field-hint">{t(D.professional.syndicateCardNumberHint)}</small>
                      {invalid('syndicateCardNumber') && <small id="pro-syndicateCardNumber-error" className="field-error" role="alert">{t(fieldErrors.syndicateCardNumber)}</small>}
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="pro-licenseAuthority">{t(D.professional.licenseAuthority)} <span className="label-hint" style={{ fontWeight: 400 }}>{t(D.professional.optionalHint)}</span></label>
                      <div className="input-wrap">
                        <input id="pro-licenseAuthority" name="licenseAuthority" value={form.licenseAuthority} onChange={onInput} placeholder={t(D.professional.licenseAuthorityPlaceholder)} />
                      </div>
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="pro-consultationMode">{t(D.professional.consultationMode)} <span className="req">*</span></label>
                      <div className={`input-wrap${invalid('consultationMode') ? ' invalid' : ''}`}>
                        <select id="pro-consultationMode" name="consultationMode" value={form.consultationMode} onChange={onInput} aria-invalid={invalid('consultationMode')} aria-describedby={describedBy('consultationMode')}>
                          <option value="">{t(D.professional.consultationMode)}</option>
                          {CONSULTATION_MODE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
                        </select>
                      </div>
                      {err('consultationMode')}
                    </div>
                    <div className="form-group">
                      <label htmlFor="pro-accepting">{t(D.professional.isAcceptingNewClients)}</label>
                      <label className="remember-me pro-check-row" htmlFor="pro-accepting">
                        <input id="pro-accepting" type="checkbox" name="isAcceptingNewClients" checked={Boolean(form.isAcceptingNewClients)} onChange={onInput} />
                        <span>{t(D.professional.isAcceptingNewClients)}</span>
                      </label>
                    </div>
                  </div>

                  <div className="form-group wizard-span">
                    <label htmlFor="pro-clinicAddress">{t(D.professional.clinicAddress)} <span className="label-hint" style={{ fontWeight: 400 }}>{t(D.professional.optionalHint)}</span></label>
                    <div className="input-wrap">
                      <span className="input-icon"><MapPin size={18} /></span>
                      <input id="pro-clinicAddress" name="clinicAddress" value={form.clinicAddress} onChange={onInput} placeholder={t(D.professional.clinicAddressPlaceholder)} />
                    </div>
                  </div>

                  <div className="form-group wizard-span">
                    <label htmlFor="pro-bio">{t(D.professional.bio)} <span className="label-hint" style={{ fontWeight: 400 }}>{t(D.professional.optionalHint)}</span></label>
                    <textarea id="pro-bio" name="bio" value={form.bio} onChange={onInput} placeholder={t(D.professional.bioPlaceholder)} rows={4} maxLength={2000} />
                  </div>

                  <div className="wizard-span pro-section-head">
                    <h3>{t(D.professional.documentsSection)}</h3>
                    {isResubmit && <p className="muted">{t(D.professional.leaveImageEmptyHint)}</p>}
                  </div>

                  <div className="form-row-2">
                    <DocumentUploadField id="pro-nationalId" label={D.professional.nationalIdImage} hint={isResubmit ? D.professional.leaveImageEmptyHint : D.professional.requiredDocHint} required={!isResubmit} file={form.nationalIdImage} error={fieldErrors.nationalIdImage ? t(fieldErrors.nationalIdImage) : ''} disabled={isLoading} onChange={(f) => set('nationalIdImage', f)} />
                    <DocumentUploadField id="pro-syndicateCard" label={D.professional.syndicateCardImage} hint={isResubmit ? D.professional.leaveImageEmptyHint : D.professional.requiredDocHint} required={!isResubmit} file={form.syndicateCardImage} error={fieldErrors.syndicateCardImage ? t(fieldErrors.syndicateCardImage) : ''} disabled={isLoading} onChange={(f) => set('syndicateCardImage', f)} />
                  </div>
                  <div className="form-row-2">
                    <DocumentUploadField id="pro-licenseImage" label={D.professional.licenseImage} hint={isResubmit ? D.professional.leaveImageEmptyHint : D.professional.requiredDocHint} required={!isResubmit} file={form.licenseImage} error={fieldErrors.licenseImage ? t(fieldErrors.licenseImage) : ''} disabled={isLoading} onChange={(f) => set('licenseImage', f)} />
                    <DocumentUploadField id="pro-profileImage" label={D.professional.profileImage} hint={D.professional.profileImageHint} required={false} imageOnly accept="image/jpeg,image/png,.jpg,.jpeg,.png" file={form.profileImage} error={fieldErrors.profileImage ? t(fieldErrors.profileImage) : ''} disabled={isLoading} onChange={(f) => set('profileImage', f)} />
                  </div>
                  <AdditionalDocumentsField id="pro-additionalDocs" files={form.additionalDocuments} onChange={(files) => set('additionalDocuments', files)} disabled={isLoading} error={fieldErrors.additionalDocuments ? t(fieldErrors.additionalDocuments) : ''} />
                </>
              )}

              {wizard.step === 3 && (
                <div className="pro-review-grid wizard-span">
                  <div className="pro-review-card">
                    <div className="pro-review-card-head">
                      <h3>{t(D.professional.reviewAccount)}</h3>
                      <button type="button" className="btn ghost xs" onClick={() => wizard.goTo(0)}>{t(D.professional.reviewEdit)}</button>
                    </div>
                    <ReviewRow label={t(D.professional.firstName)} value={summaryValue(form.firstName)} />
                    <ReviewRow label={t(D.professional.lastName)} value={summaryValue(form.lastName)} />
                    {!isResubmit && <ReviewRow label={t(D.professional.email)} value={summaryValue(form.email)} />}
                    <ReviewRow label={t(D.professional.phoneNumber)} value={summaryValue(form.phoneNumber)} />
                    <ReviewRow label={t(D.professional.city)} value={summaryValue(form.city)} />
                    <ReviewRow label={t(D.professional.gender)} value={labelFor(GENDER_OPTIONS, form.gender, t)} />
                    {!isResubmit && <ReviewRow label={t(D.professional.password)} value={form.password ? t(D.professional.passwordHidden) : '—'} />}
                  </div>
                  <div className="pro-review-card">
                    <div className="pro-review-card-head">
                      <h3>{t(D.professional.reviewProfessional)}</h3>
                      <button type="button" className="btn ghost xs" onClick={() => wizard.goTo(1)}>{t(D.professional.reviewEdit)}</button>
                    </div>
                    <ReviewRow label={t(D.professional.professionType)} value={labelFor(PROFESSION_TYPE_OPTIONS, form.professionType, t)} />
                    <ReviewRow label={t(D.professional.academicDegree)} value={labelFor(ACADEMIC_DEGREE_OPTIONS, form.academicDegree, t)} />
                    <ReviewRow label={t(D.professional.yearsOfExperience)} value={summaryValue(String(form.yearsOfExperience))} />
                    <ReviewRow label={t(D.professional.specializations)} value={(form.specializations || []).map((v) => labelFor(NUTRITION_SPECIALIZATION_OPTIONS, v, t)).filter(Boolean).join('، ') || '—'} />
                  </div>
                  <div className="pro-review-card">
                    <div className="pro-review-card-head">
                      <h3>{t(D.professional.reviewLicense)}</h3>
                      <button type="button" className="btn ghost xs" onClick={() => wizard.goTo(2)}>{t(D.professional.reviewEdit)}</button>
                    </div>
                    <ReviewRow label={t(D.professional.licenseNumber)} value={summaryValue(form.licenseNumber)} />
                    <ReviewRow label={t(D.professional.syndicateCardNumber)} value={summaryValue(form.syndicateCardNumber)} />
                    <ReviewRow label={t(D.professional.licenseAuthority)} value={summaryValue(form.licenseAuthority)} />
                    <ReviewRow label={t(D.professional.consultationMode)} value={labelFor(CONSULTATION_MODE_OPTIONS, form.consultationMode, t)} />
                    <ReviewRow label={t(D.professional.isAcceptingNewClients)} value={form.isAcceptingNewClients ? t(D.ui.yes) : t(D.ui.no)} />
                    <ReviewRow label={t(D.professional.clinicAddress)} value={summaryValue(form.clinicAddress)} />
                    <ReviewRow label={t(D.professional.bio)} value={summaryValue(form.bio)} />
                  </div>
                  <div className="pro-review-card">
                    <div className="pro-review-card-head">
                      <h3>{t(D.professional.reviewDocuments)}</h3>
                      <button type="button" className="btn ghost xs" onClick={() => wizard.goTo(2)}>{t(D.professional.reviewEdit)}</button>
                    </div>
                    <ReviewRow label={t(D.professional.nationalIdImage)} value={fileLabel(form.nationalIdImage, isResubmit ? t(D.professional.unchangedFile) : '', t)} />
                    <ReviewRow label={t(D.professional.syndicateCardImage)} value={fileLabel(form.syndicateCardImage, isResubmit ? t(D.professional.unchangedFile) : '', t)} />
                    <ReviewRow label={t(D.professional.licenseImage)} value={fileLabel(form.licenseImage, isResubmit ? t(D.professional.unchangedFile) : '', t)} />
                    <ReviewRow label={t(D.professional.profileImage)} value={fileLabel(form.profileImage, isResubmit ? t(D.professional.unchangedFile) : t(D.professional.noFileSelected), t)} />
                    <ReviewRow label={t(D.professional.additionalDocuments)} value={(form.additionalDocuments || []).length ? form.additionalDocuments.map((f) => f.name).join(', ') : t(D.professional.noFileSelected)} />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="wizard-nav">
            {wizard.step > 0 ? (
              <button type="button" className="btn ghost" onClick={wizard.back} disabled={isLoading}>
                <ArrowLeft size={16} className="flip" />
                <span>{t(D.wizard.back)}</span>
              </button>
            ) : <span className="wizard-nav-spacer" aria-hidden="true" />}
            {wizard.step < 3 ? (
              <button type="button" className="btn accent" onClick={() => { const r = validateStep(wizard.step); if (r.ok) wizard.next(); }} disabled={isLoading}>
                <span>{t(D.wizard.next)}</span>
                <ArrowRight size={16} className="flip" />
              </button>
            ) : (
              <button type="submit" className="btn accent" disabled={isLoading}>
                {isLoading ? <span className="mini-spinner" /> : <span>{t(isResubmit ? D.professional.resubmitBtn : D.professional.applyBtn)}</span>}
                {!isLoading && <ArrowRight size={16} className="flip" />}
              </button>
            )}
          </div>
        </form>
      </div>
    </>
  );
}
