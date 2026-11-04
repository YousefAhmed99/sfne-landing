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

  // 3. Raw backend message (avoid leaking generic HTTP status text)
  if (
    res.message &&
    !/^Error \d+$/.test(res.message) &&
    res.message !== 'Success'
  ) {
    return res.message;
  }

  // 4. Raw error text if nothing else matched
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
