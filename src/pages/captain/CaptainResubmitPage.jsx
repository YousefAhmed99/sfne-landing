import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Info, Mail } from 'lucide-react';
import { useT, useLangChangeReset } from '../../ctx';
import { D } from '../../data';
import { captainsApi, buildCaptainFormData, normalizeApplication } from '../../api/captains';
import { getErrorMessage, responseMentions } from '../../api/errorHandler';
import {
  validateCaptainName,
  validateEmail,
  validateGender,
  validatePhone,
  validateRequired,
  validateSpecializations,
  validateYearsOfExperience,
} from '../../utils/validation';
import { CAPTAIN_STATUS, GENDER_OPTIONS } from '../../constants/captainEnums';
import { ApplicationStatusCard, ImageUploadField, SpecializationChips } from './components';

const emptyForm = () => ({
  firstName: '',
  lastName: '',
  phoneNumber: '',
  city: '',
  gender: '',
  specializations: [],
  bio: '',
  yearsOfExperience: '',
  nationalIdImage: null,
  profileImage: null,
});

function formFromApplication(application) {
  return {
    ...emptyForm(),
    firstName: application.firstName || '',
    lastName: application.lastName || '',
    phoneNumber: application.phoneNumber || '',
    city: application.city || '',
    gender:
      application.gender === undefined || application.gender === null
        ? ''
        : String(application.gender),
    specializations: application.specializations || [],
    bio: application.bio || '',
    yearsOfExperience: application.yearsOfExperience || '',
  };
}

function isRejectedApplication(application) {
  if (!application) return false;
  return (
    Number(application.status) === CAPTAIN_STATUS.REJECTED ||
    application.statusKey === 'rejected'
  );
}

export function CaptainResubmitPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const incoming = useMemo(() => {
    const fromStatus = location.state?.application;
    if (!fromStatus) return null;
    // The status card already passes a normalized application (including its
    // statusKey). Only normalize raw API objects when arriving from elsewhere.
    return fromStatus.statusKey !== undefined
      ? fromStatus
      : normalizeApplication(fromStatus);
  }, [location.state]);

  const [application, setApplication] = useState(incoming);
  const [form, setForm] = useState(() =>
    incoming ? formFromApplication(incoming) : emptyForm()
  );
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [guardError, setGuardError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [formErrorBlocked, setFormErrorBlocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useLangChangeReset(() => {
    setEmailError('');
    setGuardError('');
    setFieldErrors({});
    setFormError('');
    setFormErrorBlocked(false);
  });

  const handleEmailLookup = async (event) => {
    event.preventDefault();
    setGuardError('');

    const emailState = validateEmail(email);
    if (emailState) {
      setEmailError(
        t(emailState === 'invalid' ? D.auth.emailInvalid : D.auth.emailRequired)
      );
      return;
    }
    setEmailError('');
    setLookupLoading(true);

    try {
      const response = await captainsApi.getApplicationStatus(email.trim());
      const lang = document.documentElement.lang || 'ar';

      if (response.isSuccess && response.object) {
        const found = normalizeApplication(response.object);

        if (!isRejectedApplication(found)) {
          setGuardError(
            t(
              Number(found.status) === CAPTAIN_STATUS.APPROVED
                ? D.captain.alreadyApprovedResubmit
                : D.captain.pendingResubmit
            )
          );
          return;
        }

        if (id && found.id && found.id !== id) {
          setGuardError(t(D.captain.applicationNotFound));
          return;
        }

        setApplication(found);
        setForm(formFromApplication(found));
        return;
      }

      const notFound =
        response.status === 404 ||
        response.message === 'Captain.NotFound' ||
        response.message === 'User.UserNotFound' ||
        responseMentions(response, 'not found');

      setGuardError(
        notFound
          ? t(D.captain.applicationNotFound)
          : getErrorMessage(response, lang) || t(D.captain.statusLoadError)
      );
    } catch (error) {
      setGuardError(error.message || t(D.captain.statusLoadError));
    } finally {
      setLookupLoading(false);
    }
  };

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    const first = validateCaptainName(form.firstName);
    if (first) {
      errors.firstName = t(first === 'large' ? D.captain.nameTooLong : D.auth.nameRequired);
    }
    const last = validateCaptainName(form.lastName);
    if (last) {
      errors.lastName = t(last === 'large' ? D.captain.nameTooLong : D.auth.nameRequired);
    }

    const phone = validatePhone(form.phoneNumber);
    if (phone) {
      errors.phoneNumber = t(
        phone === 'invalid' ? D.captain.invalidPhone : D.captain.requiredField
      );
    }
    if (validateRequired(form.city)) errors.city = t(D.captain.requiredField);
    if (validateGender(form.gender)) errors.gender = t(D.captain.requiredField);
    if (validateSpecializations(form.specializations)) {
      errors.specializations = t(D.captain.requiredSpecializations);
    }
    if (validateYearsOfExperience(form.yearsOfExperience)) {
      errors.yearsOfExperience = t(D.captain.invalidExperience);
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setFormErrorBlocked(false);
    if (!id || !validateForm()) return;

    setSubmitting(true);
    try {
      const response = await captainsApi.resubmitApplication(
        id,
        buildCaptainFormData(form, 'resubmit')
      );
      if (response.isSuccess) {
        // The status response has no email field, so open the public lookup
        // page without a prefill and just surface the localized success text.
        navigate('/captain/status', {
          state: { message: D.captain.resubmitSuccess },
        });
        return;
      }

      const lang = document.documentElement.lang || 'ar';
      const blocked =
        response.message === 'Captain.PendingReview' ||
        response.message === 'Captain.AlreadyApproved' ||
        responseMentions(response, 'pending review') ||
        responseMentions(response, 'already been approved');
      const phoneInvalid = responseMentions(response, 'Invalid phone number format');

      if (phoneInvalid) {
        setFieldErrors((prev) => ({ ...prev, phoneNumber: t(D.captain.invalidPhoneServer) }));
      }

      setFormError(
        phoneInvalid ? t(D.captain.invalidPhoneServer) : getErrorMessage(response, lang) || t(D.captain.statusLoadError)
      );
      setFormErrorBlocked(blocked);
    } catch (error) {
      setFormError(error.message || t(D.auth.genericError));
    } finally {
      setSubmitting(false);
    }
  };

  const commonProps = { disabled: submitting };
  const rejected = isRejectedApplication(application);
  const blockedMessage =
    application && !rejected
      ? t(
          Number(application.status) === CAPTAIN_STATUS.APPROVED
            ? D.captain.alreadyApprovedResubmit
            : D.captain.pendingResubmit
        )
      : '';

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card auth-card-wide">
          <Link to="/" className="auth-back-link">
            <ArrowRight size={16} className="flip" />
            <span>{t(D.auth.backToHome)}</span>
          </Link>

          <div className="auth-header">
            <h2>{t(D.captain.resubmitTitle)}</h2>
            <p>{t(D.captain.resubmitSub)}</p>
          </div>

          {!id && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <span>{t(D.captain.missingIdError)}</span>
            </div>
          )}

          {guardError && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <div className="auth-alert-content">
                <span>{guardError}</span>
                <Link to="/captain/status" className="auth-alert-action">
                  {t(D.captain.backToStatus)} &larr;
                </Link>
              </div>
            </div>
          )}

          {!application && !guardError && id && (
            <form className="captain-search" onSubmit={handleEmailLookup} noValidate>
              <div className="auth-header">
                <h3>{t(D.captain.lookupEmailTitle)}</h3>
                <p>{t(D.captain.lookupEmailHint)}</p>
              </div>
              <div className="form-group">
                <label htmlFor="resub-email">{t(D.captain.email)}</label>
                <div className={`input-wrap${emailError ? ' invalid' : ''}`}>
                  <Mail size={18} className="input-icon" />
                  <input
                    id="resub-email"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (emailError) setEmailError('');
                    }}
                    placeholder={t(D.auth.emailPlaceholder)}
                    autoComplete="email"
                    aria-invalid={Boolean(emailError)}
                  />
                </div>
                {emailError && (
                  <small className="field-error" role="alert">{emailError}</small>
                )}
              </div>
              <button type="submit" className="btn accent auth-submit-btn" disabled={lookupLoading}>
                {lookupLoading ? <span className="btn-spinner" /> : <span>{t(D.captain.searchBtn)}</span>}
              </button>
            </form>
          )}

          {blockedMessage && (
            <div className="auth-helper-text">
              <Info size={16} />
              <span>{blockedMessage}</span>
              <Link to="/captain/status" className="auth-link-bold">
                {t(D.captain.statusTitle)}
              </Link>
            </div>
          )}

          {rejected && !guardError && (
            <>
              <ApplicationStatusCard application={application} showResubmit={false} />

              {formError && (
                <div className="auth-alert error" role="alert">
                  <AlertCircle size={18} />
                  <div className="auth-alert-content">
                    <span>{formError}</span>
                    {formErrorBlocked && (
                      <Link to="/captain/status" className="auth-alert-action">
                        {t(D.captain.trackApplication)} &larr;
                      </Link>
                    )}
                  </div>
                </div>
              )}

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="resub-first">{t(D.captain.firstName)} *</label>
                    <div className={`input-wrap${fieldErrors.firstName ? ' invalid' : ''}`}>
                      <input
                        id="resub-first"
                        type="text"
                        value={form.firstName}
                        onChange={(e) => update('firstName', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.firstName)}
                      />
                    </div>
                    {fieldErrors.firstName && (
                      <small className="field-error" role="alert">{fieldErrors.firstName}</small>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="resub-last">{t(D.captain.lastName)} *</label>
                    <div className={`input-wrap${fieldErrors.lastName ? ' invalid' : ''}`}>
                      <input
                        id="resub-last"
                        type="text"
                        value={form.lastName}
                        onChange={(e) => update('lastName', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.lastName)}
                      />
                    </div>
                    {fieldErrors.lastName && (
                      <small className="field-error" role="alert">{fieldErrors.lastName}</small>
                    )}
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="resub-phone">{t(D.captain.phoneNumber)} *</label>
                    <div className={`input-wrap${fieldErrors.phoneNumber ? ' invalid' : ''}`}>
                      <input
                        id="resub-phone"
                        type="tel"
                        dir="ltr"
                        value={form.phoneNumber}
                        onChange={(e) => update('phoneNumber', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.phoneNumber)}
                      />
                    </div>
                    {fieldErrors.phoneNumber && (
                      <small className="field-error" role="alert">{fieldErrors.phoneNumber}</small>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="resub-city">{t(D.captain.city)} *</label>
                    <div className={`input-wrap${fieldErrors.city ? ' invalid' : ''}`}>
                      <input
                        id="resub-city"
                        type="text"
                        value={form.city}
                        onChange={(e) => update('city', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.city)}
                      />
                    </div>
                    {fieldErrors.city && (
                      <small className="field-error" role="alert">{fieldErrors.city}</small>
                    )}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="resub-gender">{t(D.captain.gender)} *</label>
                  <div className={`input-wrap${fieldErrors.gender ? ' invalid' : ''}`}>
                    <select
                      id="resub-gender"
                      value={form.gender}
                      onChange={(e) => update('gender', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.gender)}
                    >
                      <option value="">{t(D.captain.genderHint)}</option>
                      {GENDER_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {t(option.label)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {fieldErrors.gender && (
                    <small className="field-error" role="alert">{fieldErrors.gender}</small>
                  )}
                </div>

                <SpecializationChips
                  value={form.specializations}
                  error={fieldErrors.specializations}
                  disabled={submitting}
                  onChange={(next) => update('specializations', next)}
                />

                <div className="form-row-2">
                  <div className="form-group">
                    <div className="label-row">
                      <label htmlFor="resub-experience">{t(D.captain.yearsOfExperience)}</label>
                      <small className="label-hint">{t(D.captain.experienceHint)}</small>
                    </div>
                    <input
                      id="resub-experience"
                      className="captain-plain-input"
                      type="number"
                      min="0"
                      step="1"
                      value={form.yearsOfExperience}
                      onChange={(e) => update('yearsOfExperience', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.yearsOfExperience)}
                    />
                    {fieldErrors.yearsOfExperience && (
                      <small className="field-error" role="alert">{fieldErrors.yearsOfExperience}</small>
                    )}
                  </div>

                  <div className="form-group">
                    <div className="label-row">
                      <label htmlFor="resub-bio">{t(D.captain.bio)}</label>
                      <small className="label-hint">{t(D.captain.bioHint)}</small>
                    </div>
                    <textarea
                      id="resub-bio"
                      className="captain-plain-input"
                      rows="2"
                      value={form.bio}
                      onChange={(e) => update('bio', e.target.value)}
                      placeholder={t(D.captain.bioPlaceholder)}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <ImageUploadField
                    id="resub-national-id"
                    label={D.captain.nationalIdImage}
                    hint={D.captain.leaveImageEmptyHint}
                    initialPreview={application.nationalIdImageUrl}
                    file={form.nationalIdImage}
                    onChange={(file) => update('nationalIdImage', file)}
                    {...commonProps}
                  />
                  <ImageUploadField
                    id="resub-profile-image"
                    label={D.captain.profileImage}
                    hint={D.captain.leaveImageEmptyHint}
                    initialPreview={application.profileImageUrl}
                    file={form.profileImage}
                    onChange={(file) => update('profileImage', file)}
                    {...commonProps}
                  />
                </div>

                <button
                  type="submit"
                  className="btn accent lg auth-submit-btn"
                  disabled={submitting || !id}
                >
                  {submitting ? (
                    <span className="btn-spinner" />
                  ) : (
                    <span>{t(D.captain.resubmitBtn)}</span>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
