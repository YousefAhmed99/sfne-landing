/**
 * Professional (nutrition doctor) application enums.
 * Values follow the backend contract in the feature spec.
 */

export const GENDER_OPTIONS = [
  { value: 1, label: ['ذكر', 'Male'] },
  { value: 2, label: ['أنثى', 'Female'] },
  { value: 3, label: ['آخر', 'Other'] },
];

export const PROFESSION_TYPE_OPTIONS = [
  { value: 1, label: ['طبيب تغذية', 'Nutrition doctor'] },
  { value: 2, label: ['أخصائي تغذية علاجية', 'Clinical dietitian'] },
  { value: 3, label: ['أخصائي تغذية رياضية', 'Sports nutritionist'] },
];

export const NUTRITION_SPECIALIZATION_OPTIONS = [
  { value: 1, label: ['تغذية علاجية', 'Clinical nutrition'] },
  { value: 2, label: ['تغذية رياضية', 'Sports nutrition'] },
  { value: 3, label: ['السمنة وإدارة الوزن', 'Obesity and weight management'] },
  { value: 4, label: ['تغذية الأطفال', 'Pediatric nutrition'] },
  { value: 5, label: ['التغذية العلاجية (Dietetics)', 'Therapeutic dietetics'] },
  { value: 6, label: ['تغذية ما بعد جراحات السمنة', 'Post-bariatric nutrition'] },
];

export const ACADEMIC_DEGREE_OPTIONS = [
  { value: 1, label: ['بكالوريوس', 'Bachelor'] },
  { value: 2, label: ['ماجستير', 'Master degree'] },
  { value: 3, label: ['دكتوراه', 'Doctorate / PhD'] },
  { value: 4, label: ['زمالة / بورد', 'Clinical board'] },
  { value: 5, label: ['دبلوم دراسات عليا', 'Postgraduate diploma'] },
];

export const CONSULTATION_MODE_OPTIONS = [
  { value: 1, label: ['أونلاين', 'Online'] },
  { value: 2, label: ['في العيادة', 'In clinic'] },
  { value: 3, label: ['هجين', 'Hybrid'] },
];

export const VERIFICATION_STATUS = {
  PENDING: 1,
  APPROVED: 2,
  REJECTED: 3,
};
