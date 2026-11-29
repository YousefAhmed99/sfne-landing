/**
 * Captain application API service.
 *
 * All calls go through `apiFetch`, so Bearer tokens, 401 refresh/retry and
 * envelope normalization are handled by src/api/client.js.
 */

import { apiFetch } from './client';
import { CAPTAIN_STATUS } from '../constants/captainEnums';

export const captainsApi = {
  /** POST /api/Captains/apply — public multipart/form-data */
  applyCaptain(formData) {
    return apiFetch('/api/Captains/apply', {
      method: 'POST',
      body: formData,
    });
  },

  /** GET /api/Captains/my-application — requires login */
  getMyApplication() {
    return apiFetch('/api/Captains/my-application', { method: 'GET' });
  },

  /** GET /api/Captains/application-status?Email=... — public */
  getApplicationStatus(email) {
    const query = encodeURIComponent(String(email || '').trim());
    return apiFetch(`/api/Captains/application-status?Email=${query}`, {
      method: 'GET',
    });
  },

  /** PUT /api/Captains/applications/{id}/resubmit — public multipart/form-data */
  resubmitApplication(id, formData) {
    return apiFetch(`/api/Captains/applications/${encodeURIComponent(id)}/resubmit`, {
      method: 'PUT',
      body: formData,
    });
  },
};

/**
 * Builds multipart form data from form state.
 * @param {object} values - state from the apply / resubmit pages
 * @param {'apply'|'resubmit'} mode - apply includes Email + Password,
 *   resubmit omits both (Backend contract).
 */
export function buildCaptainFormData(values = {}, mode = 'apply') {
  const form = new FormData();
  const isApply = mode !== 'resubmit';

  const appendText = (key, value) => {
    if (value === undefined || value === null) return;
    const text = String(value).trim();
    if (text) form.append(key, text);
  };

  appendText('FirstName', values.firstName);
  appendText('LastName', values.lastName);
  if (isApply) {
    appendText('Email', values.email);
    appendText('Password', values.password);
  }
  appendText('PhoneNumber', values.phoneNumber);
  appendText('City', values.city);

  if (
    values.gender !== undefined &&
    values.gender !== null &&
    String(values.gender).trim() !== ''
  ) {
    form.append('Gender', String(values.gender));
  }

  // Repeated keys: one entry per selected SpecializationType value.
  (Array.isArray(values.specializations) ? values.specializations : []).forEach(
    (value) => {
      if (value === undefined || value === null || String(value) === '') return;
      form.append('Specializations', String(value));
    }
  );

  appendText('Bio', values.bio);
  appendText('YearsOfExperience', values.yearsOfExperience);

  // Files are optional here; client validation decides what is required.
  if (values.nationalIdImage) form.append('NationalIdImage', values.nationalIdImage);
  if (values.profileImage) form.append('ProfileImage', values.profileImage);

  return form;
}

function statusKeyFromNumber(value) {
  if (value === undefined || value === null || value === '') return 'unknown';

  // The backend sends a number; accept a numeric string defensively too.
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 'unknown';

  if (numeric === CAPTAIN_STATUS.PENDING) return 'pending';
  if (numeric === CAPTAIN_STATUS.APPROVED) return 'approved';
  if (numeric === CAPTAIN_STATUS.REJECTED) return 'rejected';
  return 'unknown';
}

function asText(value) {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value.trim();
  return String(value);
}

/** Returns the application ID from either the bare string or bare object response. */
export function getApplicationId(value) {
  if (typeof value === 'string') return value.trim();
  if (value && typeof value === 'object') return asText(value.applicationId);
  return '';
}

/**
 * ONE normalizer for the real bare status object returned by
 * /my-application and /application-status.
 *
 * Real fields: applicationId, status, message, rejectionReason,
 * adminFirstName, adminLastName, submittedAt, reviewedAt.
 */
export function normalizeApplication(object = null) {
  const source = object && typeof object === 'object' ? object : {};
  const reviewerName = [source.adminFirstName, source.adminLastName]
    .map((part) => asText(part))
    .filter(Boolean)
    .join(' ');

  return {
    id: asText(source.applicationId),
    status: source.status,
    statusKey: statusKeyFromNumber(source.status),
    // Kept for debugging only; the UI renders localized status text instead.
    serverMessage: asText(source.message),
    rejectionReason: asText(source.rejectionReason),
    reviewerName,
    submittedAt: asText(source.submittedAt),
    reviewedAt: asText(source.reviewedAt),
  };
}
