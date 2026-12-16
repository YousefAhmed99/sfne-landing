/**
 * Gym Owner application API service.
 *
 * Uses the shared apiFetch so auth/refresh/error envelope behavior stays consistent.
 */

import { apiFetch } from './client';
import { GYM_OWNER_STATUS } from '../constants/gymOwnerEnums';

export const gymOwnersApi = {
  /** POST /api/GymOwners/apply — public multipart/form-data */
  applyGymOwner(formData) {
    return apiFetch('/api/GymOwners/apply', {
      method: 'POST',
      body: formData,
    });
  },

  /** GET /api/GymOwners/my-application — requires JWT */
  getMyApplication() {
    return apiFetch('/api/GymOwners/my-application', { method: 'GET' });
  },

  /** GET /api/GymOwners/application-status?email=... — public */
  getApplicationStatusByEmail(email) {
    const query = encodeURIComponent(String(email || '').trim());
    return apiFetch(`/api/GymOwners/application-status?email=${query}`, {
      method: 'GET',
    });
  },

  /** PUT /api/GymOwners/applications/{id}/resubmit — public multipart/form-data */
  resubmitGymOwnerApplication(id, formData) {
    return apiFetch(`/api/GymOwners/applications/${encodeURIComponent(id)}/resubmit`, {
      method: 'PUT',
      body: formData,
    });
  },
};

/**
 * Builds multipart form data for apply/resubmit.
 * @param {object} values
 * @param {'apply'|'resubmit'} mode
 */
export function buildGymOwnerFormData(values = {}, mode = 'apply') {
  const form = new FormData();
  const isApply = mode !== 'resubmit';

  const appendText = (key, value) => {
    if (value === undefined || value === null) return;
    const text = String(value).trim();
    if (text !== '') form.append(key, text);
  };

  appendText('FirstOwnerName', values.firstOwnerName);
  appendText('LastOwnerName', values.lastOwnerName);
  appendText('PhoneNumber', values.phoneNumber);
  if (isApply) appendText('Password', values.password);

  appendText('GymCommercialName', values.gymCommercialName);
  appendText('GymBrandName', values.gymBrandName);
  appendText('BusinessPhone', values.businessPhone);
  if (isApply) appendText('BusinessEmail', values.businessEmail);

  appendText('City', values.city);
  appendText('District', values.district);
  appendText('StreetAddress', values.streetAddress);

  if (values.genderPolicy !== undefined && values.genderPolicy !== null && String(values.genderPolicy) !== '') {
    form.append('GenderPolicy', String(values.genderPolicy));
  }

  // Repeated key: one entry per selected amenity value.
  (Array.isArray(values.amenities) ? values.amenities : []).forEach((value) => {
    if (value === undefined || value === null || String(value) === '') return;
    form.append('Amenities', String(value));
  });

  // Files: only append when the user provided one.
  if (values.operatingLicenseImage) form.append('OperatingLicenseImage', values.operatingLicenseImage);
  if (values.ownerNationalIdImage) form.append('OwnerNationalIdImage', values.ownerNationalIdImage);
  if (values.logoImage) form.append('LogoImage', values.logoImage);
  if (values.commercialRegistrationImage) form.append('CommercialRegistrationImage', values.commercialRegistrationImage);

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
  if (numeric === GYM_OWNER_STATUS.PENDING) return 'pending';
  if (numeric === GYM_OWNER_STATUS.APPROVED) return 'approved';
  if (numeric === GYM_OWNER_STATUS.REJECTED) return 'rejected';
  return 'unknown';
}

/** Extracts applicationId from apply/resubmit response body shapes. */
export function getGymOwnerApplicationId(value) {
  if (typeof value === 'string') return value.trim();
  if (value && typeof value === 'object') {
    return asText(value.applicationId || value.id);
  }
  return '';
}

/**
 * Normalizes status payloads from my-application / application-status.
 */
export function normalizeGymOwnerApplication(object = null) {
  const source = object && typeof object === 'object' ? object : {};
  const reviewerName = [source.adminFirstName, source.adminLastName]
    .map((part) => asText(part))
    .filter(Boolean)
    .join(' ');

  const amenitiesRaw = source.amenities ?? source.amenityTypes ?? [];
  const amenities = Array.isArray(amenitiesRaw)
    ? amenitiesRaw.filter((v) => v !== null && v !== undefined && String(v) !== '')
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
    email: asText(source.businessEmail || source.email),
    businessEmail: asText(source.businessEmail || source.email),
    firstOwnerName: asText(source.firstOwnerName),
    lastOwnerName: asText(source.lastOwnerName),
    phoneNumber: asText(source.phoneNumber),
    gymCommercialName: asText(source.gymCommercialName),
    gymBrandName: asText(source.gymBrandName),
    businessPhone: asText(source.businessPhone),
    city: asText(source.city),
    district: asText(source.district),
    streetAddress: asText(source.streetAddress),
    genderPolicy: source.genderPolicy ?? '',
    amenities,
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

export function getGymOwnerApiError(err, fallback = '') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  const data = err && err.response && err.response.data ? err.response.data : (err.data || err.raw || err);
  const errors = normalizeErrors((data && data.errors) ?? err.errors);
  const detail = asText((data && data.detail) ?? err.detail);
  const title = asText((data && data.title) ?? err.title);
  const message = asText((data && data.message) ?? err.message);
  return errors[0] || detail || title || message || fallback;
}

export function getGymOwnerFieldErrorCode(response) {
  const code = String((response && response.message) || '').trim();
  const errors = normalizeErrors(response && response.errors).join(' ');
  const hay = (code + ' ' + errors).toLowerCase();
  if (code === 'User.EmailDuplication' || hay.includes('emailduplication') || hay.includes('duplicateemail') || hay.includes('duplicate email') || (hay.includes('email') && hay.includes('already'))) {
    return { field: 'businessEmail', key: 'duplicateEmail' };
  }
  return null;
}
