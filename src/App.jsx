import { useEffect, useMemo, useState } from 'react';
import {
  Sprout, Landmark, MessageSquareWarning, BriefcaseBusiness,
  ShoppingBasket, HeartPulse, GraduationCap, CloudSun,
  Search, Menu, X, ArrowRight, Bot, ShieldCheck,
  Leaf, UserCheck, Lock, CheckCircle2, Globe, MessageSquare, LogOut
} from 'lucide-react';

import { supabase } from './supabaseClient';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import { SERVICE_CATALOG, LANGUAGES, pickLang } from './i18n';
import SmartFarming from './components/SmartFarming';
import GovernmentSchemes from './components/GovernmentSchemes';
import Complaints from './components/Complaints';
import Jobs from './components/Jobs';
import Marketplace from './components/Marketplace';
import LocalServices from './components/LocalServices';
import Healthcare from './components/Healthcare';
import Education from './components/Education';
import Weather from './components/Weather';
import AssistantDrawer from './components/AssistantDrawer';
import AuthModal from './components/AuthModal';
import AuthPage from './components/AuthPage';
import AdminDashboard from './components/AdminDashboard';
import './App.css';

const MODULE_ICONS = {
  'smart-farming': Sprout,
  'government-schemes': Landmark,
  complaints: MessageSquareWarning,
  jobs: BriefcaseBusiness,
  marketplace: ShoppingBasket,
  healthcare: HeartPulse,
  education: GraduationCap,
  weather: CloudSun,
};

function App() {
  const { user, profile, schemaWarning, signOut, loading: authLoading } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [dbState, setDbState] = useState({ status: 'checking', message: '' });
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [activePage, setActivePage] = useState('login');
  const [authReturnPage, setAuthReturnPage] = useState('home');
  const [pendingScrollTarget, setPendingScrollTarget] = useState('');

  useEffect(() => {
    async function checkDatabase() {
      try {
        const { data, error } = await supabase
          .from('connection_test')
          .select('message')
          .eq('id', 1)
          .single();

        if (error || !data?.message) {
          setDbState({ status: 'unavailable', message: '' });
        } else {
          setDbState({ status: 'connected', message: data.message });
        }
      } catch {
        setDbState({ status: 'unavailable', message: '' });
      }
    }
    checkDatabase();
  }, []);

  useEffect(() => {
    const profLang = profile?.preferred_language;
    if (profLang && LANGUAGES.some((l) => l.code === profLang)) {
      setLanguage(profLang);
    }
  }, [profile?.preferred_language, setLanguage]);

  useEffect(() => {
    if (activePage === 'home' && pendingScrollTarget) {
      const targetId = pendingScrollTarget;
      setPendingScrollTarget('');
      requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  }, [activePage, pendingScrollTarget]);

  useEffect(() => {
    if (!authLoading && !user && activePage === 'admin') {
      setActivePage('home');
    }
    if (!authLoading && user && activePage === 'login') {
      setActivePage(authReturnPage || 'home');
    }
  }, [authLoading, user, activePage, authReturnPage]);

  async function handleLogout() {
    try {
      await signOut();
    } catch {
      // session state is cleared in AuthContext finally block
    } finally {
      setAuthModalOpen(false);
      setMenuOpen(false);
      setActivePage('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const filteredModules = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return SERVICE_CATALOG;
    return SERVICE_CATALOG.filter((m) =>
      [m.name.en, m.name.kn, m.name.hi, m.desc.en, m.desc.kn, m.desc.hi, m.status.en, m.status.kn]
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [search]);

  function openModule(moduleId) {
    setMenuOpen(false);
    setActivePage(moduleId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goHome() {
    setActivePage('home');
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goToServices(e) {
    if (e) e.preventDefault();
    setMenuOpen(false);
    if (activePage !== 'home') {
      setPendingScrollTarget('services');
      setActivePage('home');
    } else {
      const el = document.getElementById('services');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  const dbDisplayText =
    dbState.status === 'connected'
      ? dbState.message
      : dbState.status === 'checking'
      ? t('dbChecking')
      : t('dbUnavailable');

  function openAuthPage(returnTo = 'home') {
    setMenuOpen(false);
    setAuthModalOpen(false);
    setAuthReturnPage(returnTo === 'login' ? 'home' : returnTo);
    setActivePage('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleProfileClick() {
    setMenuOpen(false);
    if (user) {
      setAuthModalOpen(true);
    } else {
      openAuthPage(activePage);
    }
  }

  function renderActiveModule() {
    switch (activePage) {
      case 'smart-farming':
        return <SmartFarming onBack={goHome} language={language} />;
      case 'government-schemes':
        return (
          <GovernmentSchemes
            onBack={goHome}
            language={language}
            onRequireAuth={() => openAuthPage('government-schemes')}
          />
        );
      case 'local-services':
        return (
          <LocalServices
            onBack={goHome}
            language={language}
            onRequireAuth={() => openAuthPage('local-services')}
          />
        );
      case 'complaints':
        return (
          <Complaints
            onBack={goHome}
            language={language}
            onRequireAuth={() => openAuthPage('complaints')}
          />
        );
      case 'jobs':
        return (
          <Jobs
            onBack={goHome}
            language={language}
            onRequireAuth={() => openAuthPage('jobs')}
          />
        );
      case 'marketplace':
        return (
          <Marketplace
            onBack={goHome}
            language={language}
            onRequireAuth={() => openAuthPage('marketplace')}
            onOpenLocalServices={() => openModule('local-services')}
          />
        );
      case 'healthcare':
        return <Healthcare onBack={goHome} language={language} />;
      case 'education':
        return (
          <Education
            onBack={goHome}
            language={language}
            onRequireAuth={() => openAuthPage('education')}
          />
        );
      case 'weather':
        return <Weather onBack={goHome} language={language} />;
      case 'admin':
        return (
          <AdminDashboard
            onBack={goHome}
            language={language}
            onRequireAuth={() => openAuthPage('admin')}
            onLogout={handleLogout}
          />
        );
      default:
        return null;
    }
  }

  if (activePage === 'login') {
    return (
      <AuthPage
        initialMode="login"
        onSuccess={() => {
          setActivePage(authReturnPage || 'home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onBackHome={goHome}
      />
    );
  }

  return (
    <div className="app">
      <nav className="navbar no-print">
        <a
          href="#home"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            goHome();
          }}
        >
          <span className="brand-icon">
            <Sprout size={24} />
          </span>
          <span>
            {t('brandPart1')}
            <strong>{t('brandPart2')}</strong> {t('brandPart3')}
            <small>{t('brandSub')}</small>
          </span>
        </a>

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={t('toggleNavLabel')}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <button
            type="button"
            className={`nav-action-link ${activePage === 'home' ? 'active-nav' : ''}`}
            onClick={goHome}
          >
            {t('home')}
          </button>

          <a
            href="#services"
            className="nav-action-link"
            onClick={goToServices}
          >
            {t('services')}
          </a>

          <button
            type="button"
            className="nav-action-link"
            onClick={() => {
              setMenuOpen(false);
              setAssistantOpen(true);
            }}
          >
            <Bot size={15} /> {t('assistant')}
          </button>

          <button
            type="button"
            className={`nav-action-link ${activePage === 'admin' ? 'active-nav' : ''}`}
            onClick={() => openModule('admin')}
          >
            <Lock size={14} /> {t('admin')}
          </button>

          <div className="lang-select-wrap">
            <Globe size={15} />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label={t('selectLanguageLabel')}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="auth-nav-btn"
            onClick={handleProfileClick}
          >
            <UserCheck size={16} />
            {user ? profile?.full_name?.split(' ')[0] || t('profile') : t('profile')}
          </button>

          {user && (
            <button
              type="button"
              className="auth-nav-btn"
              onClick={handleLogout}
            >
              <LogOut size={15} />
              {t('logout')}
            </button>
          )}
        </div>
      </nav>

      {schemaWarning && (
        <div className="schema-top-banner">
          <strong>{t('setupNeeded')}</strong> {schemaWarning}
        </div>
      )}

      {activePage !== 'home' ? (
        renderActiveModule()
      ) : (
        <main>
          {/* HERO SECTION — Matches PDF Page 1 */}
          <section className="hero" id="home">
            <div className="hero-content">
              <span className="eyebrow pill-eyebrow">
                <Sprout size={14} /> {t('heroEyebrow')}
              </span>

              <h1>
                {t('heroTitle1')}
                <br />
                {t('heroTitle2')}
                <br />
                <span>{t('heroTitle3')}</span>
              </h1>

              <p>{t('heroDesc')}</p>

              <div className="hero-actions">
                <a href="#services" className="primary-btn" onClick={goToServices}>
                  {t('exploreServices')} <ArrowRight size={17} />
                </a>

                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setAssistantOpen(true)}
                >
                  <MessageSquare size={17} /> {t('askAi')}
                </button>
              </div>

              <div className="hero-note">
                <ShieldCheck size={16} />
                <span>{t('heroNote')}</span>
              </div>
            </div>

            <div className="hero-art" aria-label={t('heroFieldLabel')}>
              <span className="sun" aria-hidden="true">☀️</span>
              <div className="hill hill-back" />
              <div className="hill hill-front" />
              <span className="village-house" aria-hidden="true">🏡</span>
              <span className="farmer" aria-hidden="true">👩‍🌾</span>
              <div className="field-label">
                <Leaf size={17} /> {t('heroFieldLabel')}
              </div>
            </div>
          </section>

          {/* SERVICES DASHBOARD — 8 Integrated Modules matching PDF Page 1 */}
          <section className="services-section" id="services">
            <div className="section-heading">
              <span className="eyebrow">{t('servicesEyebrow')}</span>
              <h2>{t('servicesTitle')}</h2>
              <p>{t('servicesSub')}</p>
            </div>

            <div className="search-box">
              <Search size={19} />
              <input
                type="search"
                placeholder={t('searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label={t('searchPlaceholder')}
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label={t('clearSearchLabel')}>
                  <X size={17} />
                </button>
              )}
            </div>

            <div className="service-grid service-grid-8">
              {filteredModules.map((mod) => {
                const Icon = MODULE_ICONS[mod.id] || Sprout;
                return (
                  <button
                    type="button"
                    className="service-card"
                    key={mod.id}
                    onClick={() => openModule(mod.id)}
                  >
                    <span className={`service-icon ${mod.color}`}>
                      <Icon size={24} />
                    </span>

                    <span className="service-title">
                      {pickLang(language, mod.name)}
                    </span>

                    <span className="service-desc">
                      {pickLang(language, mod.desc)}
                    </span>

                    <span className="module-status">{pickLang(language, mod.status)}</span>

                    <ArrowRight className="card-arrow" size={18} />
                  </button>
                );
              })}

              {filteredModules.length === 0 && (
                <div className="empty-result">{t('noResults')}</div>
              )}
            </div>
          </section>

          {/* AI ASSISTANT BANNER — Matches PDF Page 5 */}
          <section className="assistant-section" id="assistant">
            <div className="assistant-icon">
              <Bot size={38} />
            </div>

            <div>
              <span className="eyebrow gold-eyebrow">{t('assistantBannerEyebrow')}</span>
              <h2>{t('assistantBannerTitle')}</h2>
              <p>{t('assistantBannerDesc')}</p>
              <button
                type="button"
                className="primary-btn"
                onClick={() => setAssistantOpen(true)}
              >
                {t('openAssistantBtn')} <ArrowRight size={17} />
              </button>
            </div>
          </section>

          {/* TECHNOLOGY FOR EVERY VILLAGE — Matches PDF Page 5 */}
          <section className="about-section">
            <Sprout size={26} />
            <h2>{t('aboutTitle')}</h2>
            <p>{t('aboutDesc')}</p>
          </section>
        </main>
      )}

      <footer className="modern-footer no-print">
        <div className="footer-grid">
          <div>
            <div className="footer-brand left-brand">
              <Sprout size={22} /> {t('brandFull')}
            </div>
            <p>{t('footerTagline')}</p>
            <div className="footer-status-pill">
              <CheckCircle2 size={14} /> {t('footerDbLabel')}: {dbDisplayText}
            </div>
          </div>

          <div>
            <h4>{t('footerLinksTitle')}</h4>
            <div className="footer-links-col">
              <button type="button" onClick={goHome}>
                {t('home')}
              </button>
              <button type="button" onClick={() => openModule('smart-farming')}>
                {pickLang(language, SERVICE_CATALOG[0].name)}
              </button>
              <button type="button" onClick={() => openModule('government-schemes')}>
                {pickLang(language, SERVICE_CATALOG[1].name)}
              </button>
              <button type="button" onClick={() => openModule('marketplace')}>
                {pickLang(language, SERVICE_CATALOG[4].name)}
              </button>
              <button type="button" onClick={() => openModule('local-services')}>
                {t('localServicesNav')}
              </button>
            </div>
          </div>

          <div>
            <h4>{t('footerLangLabel')}</h4>
            <div className="footer-lang-pills">
              {LANGUAGES.map((lang) => (
                <button
                  type="button"
                  key={lang.code}
                  className={`chip-btn ${language === lang.code ? 'active-chip' : ''}`}
                  onClick={() => setLanguage(lang.code)}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <span className="footer-copy">{t('footerCopyright')}</span>
      </footer>

      {/* Persistent Floating AI Assistant Button */}
      <button
        type="button"
        className="floating-ai-btn no-print"
        onClick={() => setAssistantOpen(true)}
        aria-label={t('openAssistantBtn')}
      >
        <Bot size={22} />
        <span>{t('askAiFab')}</span>
      </button>

      <AssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        language={language}
        currentModule={activePage}
      />

      {authModalOpen && (
        <AuthModal
          onClose={() => setAuthModalOpen(false)}
          language={language}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}

export default App;
