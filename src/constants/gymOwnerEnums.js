/**
 * Gym Owner enum options (per GymOwners API spec).
 */

export const GYM_GENDER_POLICY_OPTIONS = [
  { value: 1, label: ['مختلط', 'Mixed'] },
  { value: 2, label: ['رجال فقط', 'Men only'] },
  { value: 3, label: ['سيدات فقط', 'Women only'] },
  { value: 4, label: ['ساعات مخصصة للسيدات', 'Dedicated ladies hours'] },
];

export const GYM_AMENITY_OPTIONS = [
  { value: 1, label: ['أوزان حرة', 'Free weights'] },
  { value: 2, label: ['منطقة كارديو', 'Cardio zone'] },
  { value: 3, label: ['كروس فت', 'CrossFit box'] },
  { value: 4, label: ['حمام سباحة', 'Swimming pool'] },
  { value: 5, label: ['ساونا', 'Sauna'] },
  { value: 6, label: ['جاكوزي', 'Jacuzzi'] },
  { value: 7, label: ['خزائن ودُشّ', 'Lockers & showers'] },
  { value: 8, label: ['تقييم InBody', 'InBody assessment'] },
  { value: 9, label: ['موقف خاص', 'Private parking'] },
  { value: 10, label: ['بار تغذية', 'Nutrition bar'] },
  { value: 11, label: ['تدريب شخصي', 'Personal training'] },
];

// VerificationStatus
export const GYM_OWNER_STATUS = {
  PENDING: 1,
  APPROVED: 2,
  REJECTED: 3,
};
