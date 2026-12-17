import { useEffect, useState } from 'react';
import { X, ShieldCheck, UserCheck, LoaderCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { KARNATAKA_DISTRICTS_LIST, formatDistrict } from '../i18n';
import { getAuthErrorMessage } from '../utils/authErrors';

export default function AuthModal({ onClose, language = 'en', onLogout }) {
  const { user, profile, signIn, signUp, signOut, resetPassword, updateProfile } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [village, setVillage] = useState(profile?.village || '');
  const [district, setDistrict] = useState(profile?.district || 'MYSORE');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setVillage(profile.village || '');
    setDistrict(profile.district || 'MYSORE');
    setPhone(profile.phone || '');
  }, [profile]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);

    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password);
        onClose();
      } else {
        const res = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim() || 'Citizen',
          district,
          preferredLanguage: language,
        });
        if (res.session) {
          onClose();
        } else {
          setNotice(t('authAccountCreated'));
          setMode('signin');
        }
      }
    } catch (err) {
      setError(getAuthErrorMessage(err, t('authEmailRateLimited'), t('authFailed')));
    } finally {
      setBusy(false);
    }
  }

  async function handleProfileSave(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        village: village.trim(),
        district,
        phone: phone.trim(),
        preferred_language: language,
      });
      setNotice(t('authProfileSaved'));
    } catch (err) {
      setError(err.message || t('authProfileUpdateError'));
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError(t('authResetEmailPrompt'));
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email.trim());
      setNotice(t('authResetSent'));
    } catch (err) {
      setError(getAuthErrorMessage(err, t('authEmailRateLimited'), t('authFailed')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="module-modal auth-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label={t('close')}>
          <X size={20} />
        </button>

        {user ? (
          <div>
            <span className="assistant-modal-icon">
              <UserCheck size={28} />
            </span>
            <h2>{t('authProfileTitle')}</h2>
            <p className="muted-sm">
              {user.email}{' '}
              {profile?.role === 'admin' && (
                <span className="badge badge-verified">{t('authAdminBadge')}</span>
              )}
            </p>

            <form className="stack-form mt-12" onSubmit={handleProfileSave}>
              <label className="form-field">
                <span>{t('authFullName')}</span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </label>
              <div className="two-col-grid">
                <label className="form-field">
                  <span>{t('authDistrict')}</span>
                  <select value={district} onChange={(e) => setDistrict(e.target.value)}>
                    {KARNATAKA_DISTRICTS_LIST.map((d) => (
                      <option key={d} value={d}>
                        {formatDistrict(d, language)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>{t('authVillage')}</span>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder={t('authVillagePlaceholder')}
                  />
                </label>
              </div>
              <label className="form-field">
                <span>{t('authPhone')}</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('authPhonePlaceholder')}
                />
              </label>

              {mode === 'signin' && (
                <div className="auth-forgot-row">
                  <button
                    type="button"
                    className="auth-inline-link"
                    onClick={handleForgotPassword}
                    disabled={busy}
                  >
                    {t('authForgotPassword')}
                  </button>
                </div>
              )}

              {error && <div className="alert-error">{error}</div>}
              {notice && <div className="alert-success">{notice}</div>}

              <div className="modal-actions-row">
                <button type="submit" className="primary-btn" disabled={busy}>
                  {busy ? <LoaderCircle className="spin" size={17} /> : null}
                  {t('authSaveProfile')}
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={async () => {
                    if (onLogout) {
                      await onLogout();
                    } else {
                      await signOut();
                      onClose();
                    }
                  }}
                >
                  {t('logout')}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div>
            <span className="assistant-modal-icon">
              <ShieldCheck size={28} />
            </span>
            <h2>{mode === 'signin' ? t('authSignInTitle') : t('authSignUpTitle')}</h2>
            <p className="muted-sm">{t('authDesc')}</p>

            <div className="tab-pills">
              <button
                type="button"
                className={mode === 'signin' ? 'tab-pill active' : 'tab-pill'}
                onClick={() => { setMode('signin'); setError(''); setNotice(''); }}
              >
                {t('authSignInTab')}
              </button>
              <button
                type="button"
                className={mode === 'signup' ? 'tab-pill active' : 'tab-pill'}
                onClick={() => { setMode('signup'); setError(''); setNotice(''); }}
              >
                {t('authSignUpTab')}
              </button>
            </div>

            <form className="stack-form" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <>
                  <label className="form-field">
                    <span>{t('authFullName')}</span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t('authFullNamePlaceholder')}
                      required
                    />
                  </label>
                  <label className="form-field">
                    <span>{t('authDistrict')}</span>
                    <select value={district} onChange={(e) => setDistrict(e.target.value)}>
                      {KARNATAKA_DISTRICTS_LIST.map((d) => (
                        <option key={d} value={d}>
                          {formatDistrict(d, language)}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              <label className="form-field">
                <span>{t('authEmail')}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('authEmailPlaceholder')}
                  required
                />
              </label>

              <label className="form-field">
                <span>{t('authPassword')}</span>
                <div className="password-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowPassword((prev) => !prev);
                    }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>

              {mode === 'signin' && (
                <div className="auth-forgot-row">
                  <button
                    type="button"
                    className="auth-inline-link"
                    onClick={handleForgotPassword}
                    disabled={busy}
                  >
                    {t('authForgotPassword')}
                  </button>
                </div>
              )}

              {error && <div className="alert-error">{error}</div>}
              {notice && <div className="alert-success">{notice}</div>}

              <button type="submit" className="primary-btn full-width" disabled={busy}>
                {busy ? <LoaderCircle className="spin" size={17} /> : null}
                {mode === 'signin' ? t('authSignInTab') : t('authSignUpTab')}
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
