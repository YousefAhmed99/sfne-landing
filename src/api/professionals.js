/**
 * Professional (nutrition doctor) application API service.
 *
 * Uses the shared apiFetch so auth/refresh/error envelope behavior stays consistent.
 */

import { apiFetch } from './client';
import { VERIFICATION_STATUS } from '../constants/professionalEnums';

export const professionalsApi = {
  /** POST /api/Professionals/apply — public multipart/form-data */
  applyProfessional(formData) {
    return apiFetch('/api/Professionals/apply', {
      method: 'POST',
      body: formData,
    });
  },

  /** PUT /api/Professionals/applications/{id}/resubmit — public multipart/form-data */
  resubmitProfessional(id, formData) {
    return apiFetch(`/api/Professionals/applications/${encodeURIComponent(id)}/resubmit`, {
      method: 'PUT',
      body: formData,
    });
  },

  /** GET /api/Professionals/application-status?Email=... — public */
  getStatusByEmail(email) {
    const query = encodeURIComponent(String(email || '').trim());
    return apiFetch(`/api/Professionals/application-status?Email=${query}`, {
      method: 'GET',
    });
  },

  /** GET /api/Professionals/my-application — requires JWT */
  getMyApplication() {
    return apiFetch('/api/Professionals/my-application', { method: 'GET' });
  },
};

/**
 * Builds multipart form data for apply/resubmit.
 * @param {object} values
 * @param {'apply'|'resubmit'} mode
 */
export function buildProfessionalFormData(values = {}, mode = 'apply') {
  const form = new FormData();
  const isApply = mode !== 'resubmit';

  const appendText = (key, value) => {
    if (value === undefined || value === null) return;
    const text = String(value).trim();
    if (text !== '') form.append(key, text);
  };

  appendText('FirstName', values.firstName);
  appendText('LastName', values.lastName);
  if (isApply) {
    appendText('Email', values.email);
    appendText('Password', values.password);
  }
  appendText('PhoneNumber', values.phoneNumber);
  appendText('City', values.city);

  if (values.gender !== undefined && values.gender !== null && String(values.gender) !== '') {
    form.append('Gender', String(values.gender));
  }

  if (values.professionType !== undefined && values.professionType !== null && String(values.professionType) !== '') {
    form.append('ProfessionType', String(values.professionType));
  }

  // Repeated key: one entry per selected specialization value.
  (Array.isArray(values.specializations) ? values.specializations : []).forEach((value) => {
    if (value === undefined || value === null || String(value) === '') return;
    form.append('Specializations', String(value));
  });

  if (values.academicDegree !== undefined && values.academicDegree !== null && String(values.academicDegree) !== '') {
    form.append('AcademicDegree', String(values.academicDegree));
  }

  appendText('YearsOfExperience', values.yearsOfExperience);
  appendText('LicenseNumber', values.licenseNumber);
  appendText('SyndicateCardNumber', values.syndicateCardNumber);
  appendText('LicenseAuthority', values.licenseAuthority);
  appendText('ClinicAddress', values.clinicAddress);

  if (values.consultationMode !== undefined && values.consultationMode !== null && String(values.consultationMode) !== '') {
    form.append('ConsultationMode', String(values.consultationMode));
  }

  // Booleans as "true"/"false".
  if (typeof values.isAcceptingNewClients === 'boolean') {
    form.append('IsAcceptingNewClients', values.isAcceptingNewClients ? 'true' : 'false');
  }

  appendText('Bio', values.bio);

  // Files: only append when the user provided one.
  if (values.nationalIdImage) form.append('NationalIdImage', values.nationalIdImage);
  if (values.syndicateCardImage) form.append('SyndicateCardImage', values.syndicateCardImage);
  if (values.licenseImage) form.append('LicenseImage', values.licenseImage);
  if (values.profileImage) form.append('ProfileImage', values.profileImage);

  (Array.isArray(values.additionalDocuments) ? values.additionalDocuments : []).forEach((file) => {
    if (file) form.append('AdditionalDocuments', file);
  });

  return form;
}

function asText(value) {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value.trim();
  return String(value);
}

function statusKeyFromNumber(value) {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 'unknown';
  if (numeric === VERIFICATION_STATUS.PENDING) return 'pending';
  if (numeric === VERIFICATION_STATUS.APPROVED) return 'approved';
  if (numeric === VERIFICATION_STATUS.REJECTED) return 'rejected';
  return 'unknown';
}

/** Extracts applicationId from apply/resubmit response body shapes. */
export function getProfessionalApplicationId(value) {
  if (typeof value === 'string') return value.trim();
  if (value && typeof value === 'object') {
    return asText(value.applicationId || value.id);
  }
  return '';
}

/**
 * Normalizes status payloads from my-application / application-status.
 */
export function normalizeProfessionalApplication(object = null) {
  const source = object && typeof object === 'object' ? object : {};
  const reviewerName = [source.adminFirstName, source.adminLastName]
    .map((part) => asText(part))
    .filter(Boolean)
    .join(' ');

  const specsRaw = source.specializations ?? source.specializationTypes ?? source.specialization ?? [];
  const specializations = Array.isArray(specsRaw)
    ? specsRaw.filter((v) => v !== null && v !== undefined && String(v) !== '')
    : [];

  return {
    id: asText(source.applicationId || source.id),
    status: source.status,
    statusKey: statusKeyFromNumber(source.status),
    serverMessage: asText(source.message),
    rejectionReason: asText(source.rejectionReason),
    reviewerName,
    submittedAt: asText(source.submittedAt),
    reviewedAt: asText(source.reviewedAt),
    referenceNumber: asText(source.referenceNumber || source.referenceNo || source.refNumber),
    firstName: asText(source.firstName),
    lastName: asText(source.lastName),
    email: asText(source.email),
    phoneNumber: asText(source.phoneNumber),
    city: asText(source.city),
    gender: source.gender ?? '',
    professionType: source.professionType ?? '',
    specializations,
    academicDegree: source.academicDegree ?? '',
    yearsOfExperience: source.yearsOfExperience ?? '',
    licenseNumber: asText(source.licenseNumber),
    syndicateCardNumber: asText(source.syndicateCardNumber),
    licenseAuthority: asText(source.licenseAuthority),
    clinicAddress: asText(source.clinicAddress),
    consultationMode: source.consultationMode ?? '',
    isAcceptingNewClients:
      typeof source.isAcceptingNewClients === 'boolean' ? source.isAcceptingNewClients : null,
    bio: asText(source.bio),
    nationalIdImageUrl: asText(source.nationalIdImageUrl),
    syndicateCardImageUrl: asText(source.syndicateCardImageUrl),
    licenseImageUrl: asText(source.licenseImageUrl),
    profileImageUrl: asText(source.profileImageUrl),
    additionalDocuments: Array.isArray(source.additionalDocuments) ? source.additionalDocuments : [],
  };
}

function normalizeErrors(errors) {
  if (!errors) return [];
  if (Array.isArray(errors)) return errors.map(String).filter(Boolean);
  if (typeof errors === 'string') return [errors];
  if (typeof errors === 'object') {
    return Object.values(errors).flat().map(String).filter(Boolean);
  }
  return [];
}

/**
 * Supports both envelope shape { errors: [...], message }
 * and ProblemDetails { detail, title }.
 */
export function getApiError(err, fallback = '') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;

  const data = err && err.response && err.response.data ? err.response.data : (err.data || err.raw || err);
  const errors = normalizeErrors((data && data.errors) ?? err.errors);
  const detail = asText((data && data.detail) ?? err.detail);
  const title = asText((data && data.title) ?? err.title);
  const message = asText((data && data.message) ?? err.message);

  return errors[0] || detail || title || message || fallback;
}

/** Maps backend field codes to local form field names. */
export function getProfessionalFieldErrorCode(response) {
  const code = String((response && response.message) || '').trim();
  const errors = normalizeErrors(response && response.errors).join(' ');
  const hay = (code + ' ' + errors).toLowerCase();
  if (code === 'User.EmailDuplication' || hay.includes('emailduplication') || hay.includes('duplicateemail') || hay.includes('duplicate email')) {
    return { field: 'email', key: 'duplicateEmail' };
  }
  if (code === 'Professional.DuplicateSyndicateCardNumber' || hay.includes('duplicatesyndicate') || (hay.includes('syndicate') && hay.includes('number') && (hay.includes('duplicate') || hay.includes('already') || hay.includes('exist')))) {
    return { field: 'syndicateCardNumber', key: 'duplicateSyndicate' };
  }
  if (code === 'Professional.DuplicateLicenseNumber' || hay.includes('duplicatelicensenumber') || (hay.includes('license') && hay.includes('number') && (hay.includes('duplicate') || hay.includes('already') || hay.includes('exist'))) || (hay.includes('license') && hay.includes('duplicate') && !hay.includes('syndicate'))) {
    return { field: 'licenseNumber', key: 'duplicateLicense' };
  }
  // Some backends return a combined 409 for license/syndicate number; prefer syndicate-specific handling when mentioned.
  if ((hay.includes('license') || hay.includes('syndicate')) && (hay.includes('duplicate') || hay.includes('already registered') || hay.includes('exist')) && hay.includes('syndicate')) {
    return { field: 'syndicateCardNumber', key: 'duplicateSyndicate' };
  }
  return null;
}
