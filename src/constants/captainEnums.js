/**
 * Captain enum options.
 *
 * TODO: confirm numeric values with the backend.
 * There is no endpoint that lists Gender / SpecializationType, so these values
 * are placeholders. Update the `value` fields once the API contract is known;
 * labels are bilingual pairs and can be rendered with `t(option.label)`.
 */

export const GENDER_OPTIONS = [
  // TODO: confirm numeric values with the backend (Gender enum).
  { value: 1, label: ['ذكر', 'Male'] },
  { value: 2, label: ['أنثى', 'Female'] },
];

export const SPECIALIZATION_OPTIONS = [
  // TODO: confirm numeric values with the backend (SpecializationType enum).
  { value: 1, label: ['لياقة عامة', 'General fitness'] },
  { value: 2, label: ['كمال أجسام', 'Bodybuilding'] },
  { value: 3, label: ['يوغا', 'Yoga'] },
  { value: 4, label: ['كارديو', 'Cardio'] },
  { value: 5, label: ['تغذية رياضية', 'Sports nutrition'] },
  { value: 6, label: ['تدريب وظيفي', 'Functional training'] },
];

// Confirmed VerificationStatus values from the backend.
export const CAPTAIN_STATUS = {
  PENDING: 1,
  APPROVED: 2,
  REJECTED: 3,
};
