/**
 * Error Parsing & Localization for Backend SFNE Auth Responses
 *
 * The API returns a consistent envelope:
 *   { isSuccess, message, object, totalCount, errors }
 *
 * `message` is usually a stable code such as `User.InvalidCredentials`
 * while `errors` holds the human readable (English) messages.
 */

const ERROR_MAP = {
  'User.InvalidCredentials': [
    'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    'Invalid email or password. Please verify your credentials.',
  ],
  'User.EmailNotConfirmed': [
    'البريد الإلكتروني غير مؤكد بعد. يرجى تأكيد حسابك للتمكن من الدخول.',
    'Your email is not confirmed yet. Please verify your account to log in.',
  ],
  'User.EmailRegisteredButNotConfirmed': [
    'هذا البريد مسجل بالفعل لكنه غير مؤكد. يرجى تأكيد الحساب أو طلب رمز جديد.',
    'This email is already registered but unconfirmed. Please verify your email or request a new code.',
  ],
  'User.InvalidCode': [
    'رمز التأكيد غير صالح أو مستخدم مسبقاً. يرجى التحقق من الرمز أو طلب رمز جديد.',
    'The confirmation code is invalid or has already been used. Check the code or request a new one.',
  ],
  'User.ExpiredCode': [
    'انتهت صلاحية رمز التأكيد. يرجى النقر على إعادة إرسال الرمز.',
    'The confirmation code has expired. Please request a new code.',
  ],
  'User.DuplicateEmail': [
    'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول بدلاً من ذلك.',
    'This email address is already registered. You can log in instead.',
  ],
  'User.EmailDuplication': [
    'هذا البريد الإلكتروني مسجل مسبقاً.',
    'This email address is already registered.',
  ],
  'User.UserNotFound': [
    'الطلب غير موجود.',
    'Application not found.',
  ],
  'User.DuplicateUserName': [
    'اسم المستخدم هذا محجوز مسبقاً. يرجى اختيار اسم مستخدم آخر.',
    'This username is already taken. Please choose another username.',
  ],
  'User.Locked': [
    'تم قفل الحساب مؤقتاً لسلامتك بسبب تكرار محاولات الدخول الخاطئة. يرجى الانتظار أو استعادة كلمة المرور.',
    'Account temporarily locked due to multiple failed attempts. Please try again later or reset your password.',
  ],
  'User.AccountLocked': [
    'تم قفل الحساب مؤقتاً لسلامتك بسبب تكرار محاولات الدخول الخاطئة.',
    'Account temporarily locked due to multiple failed attempts.',
  ],
  'User.LockedOut': [
    'تم قفل الحساب مؤقتاً. يرجى المحاولة لاحقاً.',
    'Account temporarily locked. Please try again later.',
  ],
  'User.Disabled': [
    'هذا الحساب معطل حالياً. يرجى مراجعة الدعم الفني.',
    'This account is currently disabled. Please contact support.',
  ],
  'User.NotAllowed': [
    'هذا الحساب غير مسموح له بالدخول حالياً. يرجى مراجعة الدعم الفني.',
    'This account is not allowed to sign in. Please contact support.',
  ],
  'User.NotFound': [
    'المستخدم غير موجود. يرجى التحقق من البيانات المدخلة.',
    'User account not found. Please check your entered details.',
  ],
  'User.InvalidJwtToken': [
    'انتهت صلاحية الجلسة. يرجى إعادة تسجيل الدخول.',
    'Session expired. Please log in again.',
  ],
  'User.EmailAlreadyConfirmed': [
    'هذا البريد الإلكتروني مؤكد بالفعل. يمكنك تسجيل الدخول الآن.',
    'This email is already confirmed. You can log in now.',
  ],

  // Captain review responses.
  'Captain.NotApproved': [
    'حساب الكابتن الخاص بك قيد المراجعة أو لم تتم الموافقة عليه بعد. تابع حالة طلبك.',
    'Your captain account is still under review or has not been approved. Check your application status.',
  ],
  'Captain.ApplicationPending': [
    'طلبك قيد المراجعة حالياً. لن تتمكن من تسجيل الدخول قبل الموافقة عليه.',
    'Your application is pending review. You cannot sign in until it is approved.',
  ],
  'Captain.ApplicationRejected': [
    'تم رفض طلب الكابتن. راجع سبب الرفض وأعد إرسال الطلب بعد التعديل.',
    'Your captain application was rejected. Review the reason and resubmit after editing.',
  ],
  'Captain.DuplicateEmail': [
    'هذا البريد الإلكتروني مسجل مسبقاً. يرجى استخدام بريد آخر.',
    'This email address is already registered. Please use a different one.',
  ],
  'Captain.PasswordRequired': [
    'كلمة المرور مطلوبة.',
    'Password is required.',
  ],
  'Captain.NationalIdRequired': [
    'صورة الهوية الوطنية مطلوبة.',
    'National ID image is required.',
  ],
  'Captain.NotFound': [
    'الطلب غير موجود.',
    'Application not found.',
  ],
  'Captain.AlreadyApproved': [
    'تمت الموافقة على طلبك بالفعل، ولا يمكن إعادة إرساله.',
    'Your application has already been approved and cannot be resubmitted.',
  ],
  'Captain.PendingReview': [
    'طلبك قيد المراجعة، ولا يمكن إعادة إرساله الآن.',
    'Your application is pending review and cannot be resubmitted yet.',
  ],
  'Captain.ReasonRequired': [
    'سبب الرفض مطلوب.',
    'A rejection reason is required.',
  ],
  'Captain.CannotRejectApproved': [
    'لا يمكن رفض طلب موافق عليه.',
    'An approved application cannot be rejected.',
  ],
  'Captain.NotSubmitted': [
    'لم تقدم طلب كابتن بعد.',
    "You haven't submitted a captain application yet.",
  ],

  // Professional (nutrition doctor) application responses.
  'Professional.NotApproved': [
    'حسابك المهني قيد المراجعة أو لم تتم الموافقة عليه بعد. تابع حالة طلبك.',
    'Your professional account is under review or not approved yet. Check your application status.',
  ],
  'Professional.ApplicationPending': [
    'طلبك قيد المراجعة. لن تتمكن من تسجيل الدخول قبل الموافقة عليه.',
    'Your application is pending review. You cannot sign in until it is approved.',
  ],
  'Professional.ApplicationRejected': [
    'تم رفض طلبك المهني. راجع سبب الرفض ثم أعد الإرسال بعد التعديل.',
    'Your professional application was rejected. Review the reason and resubmit after editing.',
  ],
  'Professional.DuplicateLicenseNumber': [
    'رقم الترخيص مسجل مسبقاً. يرجى التحقق من الرقم.',
    'This license number is already registered. Please verify the number.',
  ],
  'Professional.NotFound': [
    'الطلب غير موجود.',
    'Application not found.',
  ],
  'Professional.AlreadyApproved': [
    'تمت الموافقة على طلبك بالفعل ولا يمكن إعادة إرساله.',
    'Your application has already been approved and cannot be resubmitted.',
  ],
  'Professional.PendingReview': [
    'طلبك قيد المراجعة ولا يمكن إعادة إرساله الآن.',
    'Your application is pending review and cannot be resubmitted yet.',
  ],
  'Professional.NotSubmitted': [
    'لم تقدم طلباً مهنياً بعد.',
    "You haven't submitted a professional application yet.",
  ],
  ExternalLoginFailed: [
    'تعذر إتمام تسجيل الدخول عبر حساب Google. يرجى المحاولة لاحقاً.',
    'Unable to complete Google sign-in. Please try again later.',
  ],
  PasswordTooShort: [
    'كلمة المرور يجب أن لا تقل عن 8 أحرف.',
    'Password must be at least 8 characters long.',
  ],
  PasswordRequiresNonAlphanumeric: [
    'يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل (!@#$%^&*).',
    'Password must contain at least one special character (!@#$%^&*).',
  ],
  PasswordRequiresDigit: [
    'يجب أن تحتوي كلمة المرور على رقم واحد على الأقل (0-9).',
    'Password must contain at least one number (0-9).',
  ],
  PasswordRequiresUpper: [
    'يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل (A-Z).',
    'Password must contain at least one uppercase letter (A-Z).',
  ],
  PasswordRequiresLower: [
    'يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل (a-z).',
    'Password must contain at least one lowercase letter (a-z).',
  ],
  PasswordMismatch: [
    'كلمتا المرور غير متطابقتين.',
    'Passwords do not match.',
  ],
  NetworkError: [
    'تعذر الاتصال بالخادم. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.',
    'Unable to reach the server. Check your connection and try again.',
  ],
};

const TEXT_FALLBACKS = [
  [/not confirmed/i, 'User.EmailNotConfirmed'],
  [/already registered but not confirmed/i, 'User.EmailRegisteredButNotConfirmed'],
  [/captain.*(not approved|rejected)|application.*(not approved|rejected)|pending review|under review|not approved/i, 'Captain.NotApproved'],
  [/application not found/i, 'Captain.NotFound'],
  [/already been approved|already approved/i, 'Captain.AlreadyApproved'],
  [/application.*pending|captain.*pending/i, 'Captain.ApplicationPending'],
  [/already registered|already taken|duplicate/i, 'User.DuplicateEmail'],
  [/username.*(taken|exists)/i, 'User.DuplicateUserName'],
  [/invalid email\/?password|invalid credentials|incorrect password/i, 'User.InvalidCredentials'],
  [/locked out|account locked|temporarily locked/i, 'User.Locked'],
  [/disabled|not allowed/i, 'User.Disabled'],
  [/code is invalid|invalid code|invalid token/i, 'User.InvalidCode'],
  [/code.*expired|expired.*code|token.*expired/i, 'User.ExpiredCode'],
  [/already confirmed/i, 'User.EmailAlreadyConfirmed'],
  [/invalid jwt|jwt token|session expired/i, 'User.InvalidJwtToken'],
  [/passwords must be at least 8|minimum length of '?8/i, 'PasswordTooShort'],
  [/non-?alphanumeric|special character/i, 'PasswordRequiresNonAlphanumeric'],
  [/requires? (a )?digit|at least one digit/i, 'PasswordRequiresDigit'],
  [/requires? (an )?upper|uppercase/i, 'PasswordRequiresUpper'],
  [/requires? (a )?lower|lowercase/i, 'PasswordRequiresLower'],
  [/network|failed to fetch|fetch failed|connection/i, 'NetworkError'],
];

function pick(mapped, lang) {
  return lang === 'ar' ? mapped[0] : mapped[1];
}

function normalizeErrors(errors) {
  if (!errors) return [];
  if (Array.isArray(errors)) return errors.map(String).filter(Boolean);
  if (typeof errors === 'string') return [errors];
  if (typeof errors === 'object') {
    // ASP.NET model-state dictionary: { field: ['msg', ...] }
    return Object.values(errors)
      .flat()
      .map(String)
      .filter(Boolean);
  }
  return [];
}

/** True when a stable code or a human-readable backend message contains `text`. */
export function responseMentions(res, text) {
  const needle = String(text ?? '').trim().toLowerCase();
  if (!needle) return false;
  const values = [res?.message, ...normalizeErrors(res?.errors)]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());
  return values.some((value) => value.includes(needle));
}

/** Generic envelope codes carry the real reason in `errors[]`, not in `message`. */
function isGenericCode(value) {
  if (!value) return false;
  const raw = String(value).trim();
  return (
    raw === 'Error' ||
    raw === 'BadRequest' ||
    raw === 'ValidationException' ||
    /^(Validation|System|General)\.[A-Za-z]*Error$/i.test(raw)
  );
}

function matchKey(value) {
  if (!value) return null;
  const raw = String(value).trim();

  // Exact code, e.g. "User.InvalidCredentials"
  if (ERROR_MAP[raw]) return raw;

  // Sometimes the backend prefixes/suffixes the code
  const exact = Object.keys(ERROR_MAP).find(
    (key) => raw === key || raw.includes(key) || key.includes(raw)
  );
  if (exact) return exact;

  for (const [re, key] of TEXT_FALLBACKS) {
    if (re.test(raw)) return key;
  }
  return null;
}

export function getErrorMessage(res, lang = 'ar') {
  if (!res) {
    return lang === 'ar'
      ? 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.'
      : 'An unexpected error occurred. Please try again.';
  }

  // Network / offline failures
  if (res.status === 0 || res.message === 'NetworkError') {
    return pick(ERROR_MAP.NetworkError, lang);
  }

  // 1. Stable backend code in `message`
  const messageKey = matchKey(res.message);
  if (messageKey) return pick(ERROR_MAP[messageKey], lang);

  // 2. Human readable messages from `errors[]`
  const errors = normalizeErrors(res.errors);
  for (const error of errors) {
    const key = matchKey(error);
    if (key) return pick(ERROR_MAP[key], lang);
  }

  // 3. A generic code such as `Validation.Error` is not a user-facing reason.
  //    Show the server messages from errors[] instead of the bare code.
  if (isGenericCode(res.message) && errors.length > 0) {
    return errors.join(lang === 'ar' ? '؛ ' : '; ');
  }

  // 4. Login is documented to answer 403 while a captain account is pending
  //    or rejected. Only reached when no specific code/text matched above.
  if (res.status === 403) return pick(ERROR_MAP['Captain.NotApproved'], lang);

  // 5. Raw backend message (avoid leaking generic HTTP status text)
  if (
    res.message &&
    !/^Error \d+$/.test(res.message) &&
    res.message !== 'Success'
  ) {
    return res.message;
  }

  // 6. Raw error text if nothing else matched
  if (errors.length > 0) return errors[0];

  return lang === 'ar'
    ? 'تعذر إتمام العملية. يرجى المحاولة مرة أخرى.'
    : 'Operation could not be completed. Please try again.';
}

/** True when the backend asked the user to confirm their email first. */
export function isEmailNotConfirmedError(res) {
  if (!res) return false;
  if (
    res.message === 'User.EmailNotConfirmed' ||
    res.message === 'User.EmailRegisteredButNotConfirmed'
  ) {
    return true;
  }
  const errors = normalizeErrors(res.errors);
  return errors.some((err) => /not confirmed/i.test(err));
}

/** True when the backend rejected the verification/reset code. */
export function isInvalidCodeError(res) {
  if (!res) return false;
  if (res.message === 'User.InvalidCode' || res.message === 'User.ExpiredCode') {
    return true;
  }
  const errors = normalizeErrors(res.errors);
  return errors.some((err) => /code is invalid|invalid code|expired/i.test(err));
}

/** True when login was refused because the captain account is not approved. */
export function isCaptainApprovalError(res) {
  if (!res) return false;
  // The login contract documents 403 for pending/rejected captain accounts.
  if (res.status === 403) return true;

  // Only approval-related codes mean "not approved yet"; other captain codes
  // (validation, resubmit, lookup) must not be treated as login failures.
  const approvalKeys = new Set([
    'Captain.NotApproved',
    'Captain.ApplicationPending',
    'Captain.ApplicationRejected',
    'Captain.PendingReview',
    'Captain.AlreadyApproved',
  ]);
  const key = matchKey(res.message);
  if (key && approvalKeys.has(key)) return true;

  const texts = [res.message, ...normalizeErrors(res.errors)]
    .filter(Boolean)
    .map(String);
  return texts.some((text) =>
    /not approved|pending review|under review|application.*(pending|rejected)/i.test(
      text
    )
  );
}
