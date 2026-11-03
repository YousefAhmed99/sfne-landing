/**
 * Error Parsing & Localization for Backend SFNE Auth Responses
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
    'رمز التأكيد غير صالح أو غير صحيح. يرجى التحقق من الرمز والمحاولة مجدداً.',
    'The confirmation code is invalid. Please check the code and try again.',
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
    'Account temporarily locked due to multiple failed attempts. Please try again later or reset password.',
  ],
  'User.AccountLocked': [
    'تم قفل الحساب مؤقتاً لسلامتك بسبب تكرار محاولات الدخول الخاطئة.',
    'Account temporarily locked due to multiple failed attempts.',
  ],
  'User.Disabled': [
    'هذا الحساب معطل حالياً. يرجى مراجعة الدعم الفني.',
    'This account is currently disabled. Please contact support.',
  ],
  'User.NotFound': [
    'المستخدم غير موجود. يرجى التحقق من البيانات المدخلة.',
    'User account not found. Please check your entered details.',
  ],
  'User.InvalidJwtToken': [
    'انتهت صلاحية الجلسة. يرجى إعادة تسجيل الدخول.',
    'Session expired. Please log in again.',
  ],
  'ExternalLoginFailed': [
    'تعذر إتمام تسجيل الدخول عبر حساب Google. يرجى المحاولة لاحقاً.',
    'Unable to complete Google sign-in. Please try again later.',
  ],
  'PasswordTooShort': [
    'كلمة المرور يجب أن لا تقل عن 8 أحرف.',
    'Password must be at least 8 characters long.',
  ],
  'PasswordRequiresNonAlphanumeric': [
    'يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل (!@#$%^&*).',
    'Password must contain at least one special character (!@#$%^&*).',
  ],
  'PasswordRequiresDigit': [
    'يجب أن تحتوي كلمة المرور على رقم واحد على الأقل (0-9).',
    'Password must contain at least one number (0-9).',
  ],
  'PasswordRequiresUpper': [
    'يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل (A-Z).',
    'Password must contain at least one uppercase letter (A-Z).',
  ],
  'PasswordRequiresLower': [
    'يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل (a-z).',
    'Password must contain at least one lowercase letter (a-z).',
  ],
};

export function getErrorMessage(res, lang = 'ar') {
  if (!res) return lang === 'ar' ? 'حدث خطأ غير متوقع' : 'An unexpected error occurred.';

  // 1. Check known message keys
  const msgKey = res.message;
  if (msgKey && ERROR_MAP[msgKey]) {
    return lang === 'ar' ? ERROR_MAP[msgKey][0] : ERROR_MAP[msgKey][1];
  }

  // 2. Check errors array from backend
  if (Array.isArray(res.errors) && res.errors.length > 0) {
    const rawError = res.errors[0];

    // Check if rawError matches any known phrases
    if (/not confirmed/i.test(rawError)) {
      return lang === 'ar' ? ERROR_MAP['User.EmailNotConfirmed'][0] : ERROR_MAP['User.EmailNotConfirmed'][1];
    }
    if (/invalid email\/password|invalid credentials/i.test(rawError)) {
      return lang === 'ar' ? ERROR_MAP['User.InvalidCredentials'][0] : ERROR_MAP['User.InvalidCredentials'][1];
    }
    if (/code is invalid/i.test(rawError)) {
      return lang === 'ar' ? ERROR_MAP['User.InvalidCode'][0] : ERROR_MAP['User.InvalidCode'][1];
    }
    if (/passwords must be at least 8/i.test(rawError)) {
      return lang === 'ar' ? ERROR_MAP['PasswordTooShort'][0] : ERROR_MAP['PasswordTooShort'][1];
    }
    if (/already registered/i.test(rawError)) {
      return lang === 'ar' ? ERROR_MAP['User.DuplicateEmail'][0] : rawError;
    }

    return rawError;
  }

  // 3. Fallback to message or generic
  if (res.message && res.message !== 'Error 400' && res.message !== 'Error 401') {
    return res.message;
  }

  return lang === 'ar'
    ? 'تعذر إتمام العملية. يرجى المحاولة مرة أخرى.'
    : 'Operation could not be completed. Please try again.';
}
