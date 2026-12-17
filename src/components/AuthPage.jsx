import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, LoaderCircle, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getAuthErrorMessage } from '../utils/authErrors';

export default function AuthPage({ initialMode = 'login', onSuccess, onBackHome }) {
  const { signIn, signUp, resetPassword } = useAuth();
  const { language, t } = useLanguage();

  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (mode === 'register') {
      if (password.length < 6) {
        setError(t('authPasswordMinError'));
        return;
      }
      if (password !== confirmPassword) {
        setError(t('authPasswordMismatch'));
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
        onSuccess?.();
      } else {
        const res = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim() || 'Citizen',
          district: 'MYSORE',
          preferredLanguage: language,
        });
        if (res.session) {
          onSuccess?.();
        } else {
          setNotice(t('authAccountCreated'));
          setMode('login');
          setPassword('');
          setConfirmPassword('');
        }
      }
    } catch (err) {
      setError(getAuthErrorMessage(err, t('authEmailRateLimited'), t('authFailed')));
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
    <main className="auth-screen">
      <section className="auth-screen-card">
        <div className="auth-screen-brand">
          <span className="auth-screen-sprout" aria-hidden="true">
            <Sprout size={24} />
          </span>
          <span>{t('brandFull')}</span>
        </div>

        <h1>{mode === 'login' ? t('authWelcomeBack') : t('authCreateAccountTitle')}</h1>
        <p className="auth-screen-sub">
          {mode === 'login' ? t('authLoginSub') : t('authCreateAccountSub')}
        </p>

        <form className="auth-screen-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label className="auth-screen-field">
              <span>{t('authFullName')}</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('authNamePh')}
                required
              />
            </label>
          )}

          <label className="auth-screen-field">
            <span>{t('authEmail')}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('authLoginEmailPh')}
              required
            />
          </label>

          <label className="auth-screen-field">
            <span>{t('authPassword')}</span>
            <div className="password-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? t('authLoginPasswordPh') : t('authCreatePasswordPh')}
                required
              />
              <button
                type="button"
                className="password-toggle-btn password-toggle-dark"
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

          {mode === 'login' ? (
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
          ) : (
            <label className="auth-screen-field">
              <span>{t('authConfirmPasswordLabel')}</span>
              <input
                type="password"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('authConfirmPasswordPh')}
                required
              />
            </label>
          )}

          {error && <div className="alert-error">{error}</div>}
          {notice && <div className="alert-success">{notice}</div>}

          <button type="submit" className="auth-screen-submit" disabled={busy}>
            {busy ? <LoaderCircle className="spin" size={18} /> : null}
            {mode === 'login' ? t('authLoginBtn') : t('authCreateAccountBtn')}
          </button>
        </form>

        <p className="auth-screen-switch">
          {mode === 'login' ? t('authNoAccount') : t('authAlreadyAccount')}{' '}
          <button
            type="button"
            className="auth-inline-link"
            onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
          >
            {mode === 'login' ? t('authRegisterLink') : t('authLoginLink')}
          </button>
        </p>

        <button type="button" className="auth-back-home" onClick={onBackHome}>
          <ArrowLeft size={14} /> {t('authBackHome')}
        </button>
      </section>
    </main>
  );
}
