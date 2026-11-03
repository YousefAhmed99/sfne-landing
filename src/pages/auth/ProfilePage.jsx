import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Lock,
  Camera,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Save,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  Check,
  X,
} from 'lucide-react';
import { useAuth, useT } from '../../ctx';
import { D } from '../../data';
import { getErrorMessage } from '../../api/errorHandler';

export function ProfilePage() {
  const t = useT();
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, logout, updateProfile, changePassword, loadProfile } = useAuth();

  const [activeTab, setActiveTab] = useState('info'); // 'info' | 'password'

  // Profile Form state
  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(null);
  const [profileError, setProfileError] = useState(null);

  // Password Form state
  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [passSuccess, setPassSuccess] = useState(null);
  const [passError, setPassError] = useState(null);

  // Sync user state into profile form
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true, state: { from: { pathname: '/profile' } } });
      return;
    }

    if (user) {
      setProfileForm({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || '',
      });
      if (user.profileImageUrl) {
        setAvatarPreview(user.profileImageUrl);
      }
    }
  }, [user, isAuthenticated, isLoading, navigate]);

  // Load latest from server on mount
  useEffect(() => {
    if (isAuthenticated) {
      loadProfile().then((data) => {
        if (data) {
          setProfileForm((prev) => ({
            ...prev,
            firstName: data.firstName || data.FirstName || prev.firstName,
            lastName: data.lastName || data.LastName || prev.lastName,
            email: data.email || data.Email || prev.email,
            phoneNumber: data.phoneNumber || data.PhoneNumber || prev.phoneNumber,
          }));
        }
      });
    }
  }, [isAuthenticated, loadProfile]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const url = URL.createObjectURL(file);
      setAvatarPreview(url);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    setProfileSuccess(null);
    setProfileError(null);

    try {
      const formData = new FormData();
      formData.append('FirstName', profileForm.firstName.trim());
      formData.append('LastName', profileForm.lastName.trim());
      formData.append('Email', profileForm.email.trim());
      formData.append('PhoneNumber', profileForm.phoneNumber.trim());
      if (avatarFile) {
        formData.append('ProfileImageUrl', avatarFile);
      }

      const res = await updateProfile(formData);

      if (res.isSuccess) {
        setProfileSuccess(t(D.auth.updateSuccess));
      } else {
        const lang = document.documentElement.lang || 'ar';
        setProfileError(getErrorMessage(res, lang));
      }
    } catch (err) {
      setProfileError(err.message || 'Profile update failed.');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassError(t(D.auth.pwNoMatch));
      return;
    }

    setIsChangingPass(true);
    setPassSuccess(null);
    setPassError(null);

    try {
      const res = await changePassword({
        currentPassword: passForm.currentPassword,
        newPassword: passForm.newPassword,
      });

      if (res.isSuccess) {
        setPassSuccess(t(D.auth.passChangeSuccess));
        setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        const lang = document.documentElement.lang || 'ar';
        setPassError(getErrorMessage(res, lang));
      }
    } catch (err) {
      setPassError(err.message || 'Failed to change password.');
    } finally {
      setIsChangingPass(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  if (isLoading) {
    return (
      <div className="auth-page">
        <div className="wrap center">
          <span className="page-spinner" />
        </div>
      </div>
    );
  }

  // Password criteria check
  const pw = passForm.newPassword;
  const hasMinLength = pw.length >= 8;
  const hasUpper = /[A-Z]/.test(pw);
  const hasLower = /[a-z]/.test(pw);
  const hasNumber = /[0-9]/.test(pw);
  const hasSpecial = /[^A-Za-z0-9]/.test(pw);
  const isPasswordValid = hasMinLength && hasUpper && hasLower && hasNumber && hasSpecial;
  const doPasswordsMatch = pw.length > 0 && pw === passForm.confirmPassword;

  return (
    <div className="auth-page profile-page">
      <div className="wrap">
        <div className="profile-layout">
          {/* Sidebar / User Card */}
          <aside className="profile-sidebar">
            <div className="profile-user-card">
              <div className="profile-avatar-wrapper">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Avatar" className="profile-avatar-img" />
                ) : (
                  <div className="profile-avatar-placeholder">
                    {user?.firstName?.[0] || user?.userName?.[0] || 'U'}
                  </div>
                )}
                <label className="avatar-upload-btn" title={t(D.auth.profileImage)}>
                  <Camera size={16} />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              <h3 className="profile-user-name">
                {user?.firstName && user?.lastName
                  ? `${user.firstName} ${user.lastName}`
                  : user?.userName || user?.email}
              </h3>
              <span className="profile-user-email">{user?.email}</span>

              {user?.roles?.length > 0 && (
                <div className="profile-roles">
                  {user.roles.map((r, i) => (
                    <span key={i} className="chip line">
                      <ShieldCheck size={13} />
                      <span>{r}</span>
                    </span>
                  ))}
                </div>
              )}

              <hr className="profile-divider" />

              <nav className="profile-nav">
                <button
                  type="button"
                  className={`profile-nav-btn ${activeTab === 'info' ? 'active' : ''}`}
                  onClick={() => setActiveTab('info')}
                >
                  <User size={18} />
                  <span>{t(D.auth.editProfile)}</span>
                </button>
                <button
                  type="button"
                  className={`profile-nav-btn ${activeTab === 'password' ? 'active' : ''}`}
                  onClick={() => setActiveTab('password')}
                >
                  <KeyRound size={18} />
                  <span>{t(D.auth.changePassTab)}</span>
                </button>
              </nav>

              <button type="button" className="btn ghost sm logout-btn" onClick={handleLogout}>
                <LogOut size={16} />
                <span>{t(D.auth.logoutBtn)}</span>
              </button>
            </div>
          </aside>

          {/* Main Content Area */}
          <main className="profile-content">
            {activeTab === 'info' && (
              <div className="profile-panel">
                <div className="profile-panel-header">
                  <h2>{t(D.auth.profileTitle)}</h2>
                  <p>{t(D.auth.profileSub)}</p>
                </div>

                {profileSuccess && (
                  <div className="auth-alert success" role="status">
                    <CheckCircle2 size={18} />
                    <span>{profileSuccess}</span>
                  </div>
                )}

                {profileError && (
                  <div className="auth-alert error" role="alert">
                    <AlertCircle size={18} />
                    <span>{profileError}</span>
                  </div>
                )}

                <form className="auth-form" onSubmit={handleProfileSubmit}>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="prof-first">{t(D.auth.firstName)}</label>
                      <div className="input-wrap">
                        <User size={18} className="input-icon" />
                        <input
                          id="prof-first"
                          type="text"
                          value={profileForm.firstName}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, firstName: e.target.value })
                          }
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="prof-last">{t(D.auth.lastName)}</label>
                      <div className="input-wrap">
                        <User size={18} className="input-icon" />
                        <input
                          id="prof-last"
                          type="text"
                          value={profileForm.lastName}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, lastName: e.target.value })
                          }
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="prof-email">{t(D.auth.email)}</label>
                      <div className="input-wrap">
                        <Mail size={18} className="input-icon" />
                        <input
                          id="prof-email"
                          type="email"
                          value={profileForm.email}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, email: e.target.value })
                          }
                          required
                          dir="ltr"
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="prof-phone">{t(D.auth.phoneNumber)}</label>
                      <div className="input-wrap">
                        <Phone size={18} className="input-icon" />
                        <input
                          id="prof-phone"
                          type="tel"
                          value={profileForm.phoneNumber}
                          onChange={(e) =>
                            setProfileForm({ ...profileForm, phoneNumber: e.target.value })
                          }
                          placeholder="+20 100 000 0000"
                          dir="ltr"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn accent lg"
                    disabled={isUpdatingProfile}
                  >
                    {isUpdatingProfile ? (
                      <span className="btn-spinner" />
                    ) : (
                      <>
                        <Save size={18} />
                        <span>{t(D.auth.saveChanges)}</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'password' && (
              <div className="profile-panel">
                <div className="profile-panel-header">
                  <h2>{t(D.auth.changePassTab)}</h2>
                  <p>{t(D.auth.resetSub)}</p>
                </div>

                {passSuccess && (
                  <div className="auth-alert success" role="status">
                    <CheckCircle2 size={18} />
                    <span>{passSuccess}</span>
                  </div>
                )}

                {passError && (
                  <div className="auth-alert error" role="alert">
                    <AlertCircle size={18} />
                    <span>{passError}</span>
                  </div>
                )}

                <form className="auth-form" onSubmit={handlePasswordSubmit}>
                  <div className="form-group">
                    <label htmlFor="cur-pass">{t(D.auth.currentPassword)}</label>
                    <div className="input-wrap">
                      <Lock size={18} className="input-icon" />
                      <input
                        id="cur-pass"
                        type={showCurrent ? 'text' : 'password'}
                        value={passForm.currentPassword}
                        onChange={(e) =>
                          setPassForm({ ...passForm, currentPassword: e.target.value })
                        }
                        placeholder="••••••••"
                        required
                        dir="ltr"
                      />
                      <button
                        type="button"
                        className="input-btn"
                        onClick={() => setShowCurrent(!showCurrent)}
                      >
                        {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="new-pass">{t(D.auth.newPassword)}</label>
                      <div className="input-wrap">
                        <Lock size={18} className="input-icon" />
                        <input
                          id="new-pass"
                          type={showNew ? 'text' : 'password'}
                          value={passForm.newPassword}
                          onChange={(e) =>
                            setPassForm({ ...passForm, newPassword: e.target.value })
                          }
                          placeholder="••••••••"
                          required
                          dir="ltr"
                        />
                        <button
                          type="button"
                          className="input-btn"
                          onClick={() => setShowNew(!showNew)}
                        >
                          {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="new-confirmpass">{t(D.auth.confirmPassword)}</label>
                      <div className="input-wrap">
                        <Lock size={18} className="input-icon" />
                        <input
                          id="new-confirmpass"
                          type={showConfirm ? 'text' : 'password'}
                          value={passForm.confirmPassword}
                          onChange={(e) =>
                            setPassForm({ ...passForm, confirmPassword: e.target.value })
                          }
                          placeholder="••••••••"
                          required
                          dir="ltr"
                        />
                        <button
                          type="button"
                          className="input-btn"
                          onClick={() => setShowConfirm(!showConfirm)}
                        >
                          {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Password Checklist */}
                  {pw.length > 0 && (
                    <div className="pw-criteria-box">
                      <span className="pw-criteria-title">{t(D.auth.pwRequirements)}</span>
                      <div className="pw-criteria-grid">
                        <div className={`pw-check-item ${hasMinLength ? 'valid' : ''}`}>
                          {hasMinLength ? <Check size={14} /> : <X size={14} />}
                          <span>{t(D.auth.pwLength)}</span>
                        </div>
                        <div className={`pw-check-item ${hasUpper ? 'valid' : ''}`}>
                          {hasUpper ? <Check size={14} /> : <X size={14} />}
                          <span>{t(D.auth.pwUpper)}</span>
                        </div>
                        <div className={`pw-check-item ${hasLower ? 'valid' : ''}`}>
                          {hasLower ? <Check size={14} /> : <X size={14} />}
                          <span>{t(D.auth.pwLower)}</span>
                        </div>
                        <div className={`pw-check-item ${hasNumber ? 'valid' : ''}`}>
                          {hasNumber ? <Check size={14} /> : <X size={14} />}
                          <span>{t(D.auth.pwNumber)}</span>
                        </div>
                        <div className={`pw-check-item ${hasSpecial ? 'valid' : ''}`}>
                          {hasSpecial ? <Check size={14} /> : <X size={14} />}
                          <span>{t(D.auth.pwSymbol)}</span>
                        </div>
                        {passForm.confirmPassword.length > 0 && (
                          <div className={`pw-check-item ${doPasswordsMatch ? 'valid' : ''}`}>
                            {doPasswordsMatch ? <Check size={14} /> : <X size={14} />}
                            <span>
                              {doPasswordsMatch ? t(D.auth.pwMatch) : t(D.auth.pwNoMatch)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn accent lg"
                    disabled={isChangingPass || !passForm.currentPassword || !isPasswordValid || !doPasswordsMatch}
                  >
                    {isChangingPass ? (
                      <span className="btn-spinner" />
                    ) : (
                      <>
                        <KeyRound size={18} />
                        <span>{t(D.auth.setNewPassBtn)}</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
