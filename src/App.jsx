import { useEffect, useMemo, useState } from 'react';
import {
  Sprout, Landmark, MessageSquareWarning, BriefcaseBusiness,
  ShoppingBasket, HeartPulse, GraduationCap, CloudSun, Wrench,
  Search, Menu, X, ArrowRight, Bot, Languages, ShieldCheck,
  Database, Leaf, Sparkles, UserCheck, Lock, CheckCircle2, Globe
} from 'lucide-react';

import { supabase } from './supabaseClient';
import { useAuth } from './context/AuthContext';
import { TEXT, SERVICE_CATALOG, LANGUAGES, pickLang } from './utils/i18n';
import { DEMO_MARKETPLACE_LISTINGS } from './data/ruralMarketplaceData';
import { LOCAL_SERVICE_CATEGORIES } from './data/localServicesData';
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
import AdminDashboard from './components/AdminDashboard';
import './App.css';

const MODULE_ICONS = {
  'smart-farming': Sprout,
  'government-schemes': Landmark,
  'local-services': Wrench,
  marketplace: ShoppingBasket,
  complaints: MessageSquareWarning,
  jobs: BriefcaseBusiness,
  healthcare: HeartPulse,
  education: GraduationCap,
  weather: CloudSun,
};

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem('gram_sathi_lang');
    if (saved === 'en' || saved === 'kn' || saved === 'hi') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function App() {
  const { user, profile, schemaWarning } = useAuth();
  const [dbStatus, setDbStatus] = useState('Checking connection...');
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState(getInitialLanguage);
  const [menuOpen, setMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [activePage, setActivePage] = useState('home');

  const t = TEXT[language] || TEXT.en;

  function changeLanguage(nextLang) {
    if (!['en', 'kn', 'hi'].includes(nextLang)) return;
    setLanguage(nextLang);
    try {
      localStorage.setItem('gram_sathi_lang', nextLang);
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    async function checkDatabase() {
      const { data, error } = await supabase
        .from('connection_test')
        .select('message')
        .eq('id', 1)
        .single();

      setDbStatus(error ? 'Database connection unavailable' : data.message);
    }
    checkDatabase();
  }, []);

  useEffect(() => {
    const profLang = profile?.preferred_language;
    if (profLang && ['en', 'kn', 'hi'].includes(profLang)) {
      changeLanguage(profLang);
    }
  }, [profile?.preferred_language]);

  const filteredModules = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return SERVICE_CATALOG;
    return SERVICE_CATALOG.filter((m) =>
      [m.name.en, m.name.kn, m.name.hi, m.desc.en, m.desc.kn, m.desc.hi]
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

  function renderActiveModule() {
    switch (activePage) {
      case 'smart-farming':
        return <SmartFarming onBack={goHome} language={language} />;
      case 'government-schemes':
        return <GovernmentSchemes onBack={goHome} language={language} onRequireAuth={() => setAuthModalOpen(true)} />;
      case 'local-services':
        return <LocalServices onBack={goHome} language={language} onRequireAuth={() => setAuthModalOpen(true)} />;
      case 'complaints':
        return <Complaints onBack={goHome} language={language} onRequireAuth={() => setAuthModalOpen(true)} />;
      case 'jobs':
        return <Jobs onBack={goHome} language={language} onRequireAuth={() => setAuthModalOpen(true)} />;
      case 'marketplace':
        return <Marketplace onBack={goHome} language={language} onRequireAuth={() => setAuthModalOpen(true)} />;
      case 'healthcare':
        return <Healthcare onBack={goHome} language={language} />;
      case 'education':
        return <Education onBack={goHome} language={language} onRequireAuth={() => setAuthModalOpen(true)} />;
      case 'weather':
        return <Weather onBack={goHome} language={language} />;
      case 'admin':
        return <AdminDashboard onBack={goHome} language={language} onRequireAuth={() => setAuthModalOpen(true)} />;
      default:
        return null;
    }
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
            Gram<strong>Sathi</strong> AI
            <small>{t.brandSub}</small>
          </span>
        </a>

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <button
            type="button"
            className={`nav-action-link ${activePage === 'home' ? 'active-nav' : ''}`}
            onClick={goHome}
          >
            {t.home}
          </button>

          <a
            href="#services"
            className="nav-action-link"
            onClick={() => {
              setMenuOpen(false);
              if (activePage !== 'home') setActivePage('home');
            }}
          >
            {t.services}
          </a>

          <button
            type="button"
            className={`nav-action-link ${activePage === 'marketplace' ? 'active-nav' : ''}`}
            onClick={() => openModule('marketplace')}
          >
            {t.marketplaceNav}
          </button>

          <button
            type="button"
            className={`nav-action-link ${activePage === 'local-services' ? 'active-nav' : ''}`}
            onClick={() => openModule('local-services')}
          >
            {t.localServicesNav}
          </button>

          <button
            type="button"
            className={`nav-action-link ${activePage === 'government-schemes' ? 'active-nav' : ''}`}
            onClick={() => openModule('government-schemes')}
          >
            {t.schemesNav}
          </button>

          <button
            type="button"
            className="nav-action-link"
            onClick={() => {
              setMenuOpen(false);
              setAssistantOpen(true);
            }}
          >
            <Bot size={15} /> {t.assistant}
          </button>

          <button
            type="button"
            className={`nav-action-link ${activePage === 'admin' ? 'active-nav' : ''}`}
            onClick={() => openModule('admin')}
          >
            <Lock size={14} /> {t.admin}
          </button>

          <div className="lang-select-wrap">
            <Globe size={15} />
            <select
              value={language}
              onChange={(e) => changeLanguage(e.target.value)}
              aria-label="Select language"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>{lang.label}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="auth-nav-btn"
            onClick={() => {
              setMenuOpen(false);
              setAuthModalOpen(true);
            }}
          >
            <UserCheck size={16} />
            {user ? (profile?.full_name?.split(' ')[0] || t.account) : t.signIn}
          </button>
        </div>
      </nav>

      {schemaWarning && (
        <div className="schema-top-banner">
          <strong>{t.setupNeeded}</strong> {schemaWarning}
        </div>
      )}

      {activePage !== 'home' ? (
        renderActiveModule()
      ) : (
        <main>
          {/* MODERN HERO */}
          <section className="hero-modern" id="home">
            <div className="hero-content">
              <span className="eyebrow pill-eyebrow">
                <Sparkles size={14} /> {t.heroEyebrow}
              </span>

              <h1>
                {t.heroTitle1}<br />
                {t.heroTitle2}<br />
                <span>{t.heroTitle3}</span>
              </h1>

              <p>{t.heroDesc}</p>

              <div className="hero-actions">
                <a href="#services" className="primary-btn">
                  {t.exploreServices} <ArrowRight size={17} />
                </a>

                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setAssistantOpen(true)}
                >
                  <Bot size={18} /> {t.askAi}
                </button>

                <button
                  type="button"
                  className="gold-btn"
                  onClick={() => openModule('marketplace')}
                >
                  <ShoppingBasket size={17} /> {t.openMarketplaceBtn}
                </button>
              </div>

              <div className="hero-note">
                <ShieldCheck size={16} />
                {t.heroNote}
              </div>
            </div>

            <div className="hero-visual-panel">
              <div className="hero-art">
                <span className="sun">☀️</span>
                <div className="hill hill-back" />
                <div className="hill hill-front" />
                <span className="village-house">🏡</span>
                <span className="farmer">👩‍🌾</span>
                <div className="field-label">
                  <Leaf size={17} /> ಕರ್ನಾಟಕ • Karnataka • कर्नाटक
                </div>
              </div>

              <div className="hero-quick-grid">
                <button type="button" className="quick-mini-card" onClick={() => openModule('smart-farming')}>
                  <Sprout size={18} />
                  <span>{pickLang(language, SERVICE_CATALOG[0].name)}</span>
                </button>
                <button type="button" className="quick-mini-card" onClick={() => openModule('local-services')}>
                  <Wrench size={18} />
                  <span>{pickLang(language, SERVICE_CATALOG[2].name)}</span>
                </button>
                <button type="button" className="quick-mini-card" onClick={() => openModule('government-schemes')}>
                  <Landmark size={18} />
                  <span>{pickLang(language, SERVICE_CATALOG[1].name)}</span>
                </button>
              </div>
            </div>
          </section>

          {/* VERIFIED PLATFORM STATISTICS */}
          <section className="stats-showcase">
            <div className="section-heading">
              <span className="eyebrow">{t.statsEyebrow}</span>
              <h2>{t.statsTitle}</h2>
              <p>{t.statsSub}</p>
            </div>

            <div className="platform-stats-grid">
              <div className="platform-stat-card">
                <span className="stat-num">{SERVICE_CATALOG.length}</span>
                <strong>{t.statModules}</strong>
                <small>{t.statModulesNote}</small>
              </div>
              <div className="platform-stat-card">
                <span className="stat-num">2,066</span>
                <strong>{t.statSchemes}</strong>
                <small>{t.statSchemesNote}</small>
              </div>
              <div className="platform-stat-card">
                <span className="stat-num">{DEMO_MARKETPLACE_LISTINGS.length}</span>
                <strong>{t.statMarket}</strong>
                <small>{t.statMarketNote}</small>
              </div>
              <div className="platform-stat-card">
                <span className="stat-num">{LOCAL_SERVICE_CATEGORIES.length}</span>
                <strong>{t.statLocalCats}</strong>
                <small>{t.statLocalCatsNote}</small>
              </div>
              <div className="platform-stat-card">
                <span className="stat-num">{LANGUAGES.length}</span>
                <strong>{t.statLanguages}</strong>
                <small>{t.statLanguagesNote}</small>
              </div>
            </div>
          </section>

          {/* 9 INTEGRATED SERVICES */}
          <section className="services-section" id="services">
            <div className="section-heading">
              <span className="eyebrow">{t.servicesEyebrow}</span>
              <h2>{t.servicesTitle}</h2>
              <p>{t.servicesSub}</p>
            </div>

            <div className="search-box">
              <Search size={19} />
              <input
                type="search"
                placeholder={t.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
                  <X size={17} />
                </button>
              )}
            </div>

            <div className="service-grid">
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
                      <Icon size={25} />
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
                <div className="empty-result">{t.noResults}</div>
              )}
            </div>
          </section>

          {/* AI ASSISTANT BANNER */}
          <section className="assistant-section" id="assistant">
            <div className="assistant-icon">
              <Bot size={38} />
            </div>

            <div>
              <span className="eyebrow gold-eyebrow">{t.assistantBannerEyebrow}</span>
              <h2>{t.assistantBannerTitle}</h2>
              <p>{t.assistantBannerDesc}</p>
              <button
                type="button"
                className="primary-btn"
                onClick={() => setAssistantOpen(true)}
              >
                {t.openAssistantBtn} <ArrowRight size={17} />
              </button>
            </div>
          </section>

          {/* TRUST & TRANSPARENCY SECTION */}
          <section className="trust-section">
            <div className="section-heading">
              <span className="eyebrow">{t.trustEyebrow}</span>
              <h2>{t.trustTitle}</h2>
            </div>

            <div className="trust-grid">
              {t.trustCards.map((card, i) => (
                <article className="trust-card" key={i}>
                  <span className="trust-icon">
                    {i === 0 ? <Database size={20} /> : i === 1 ? <ShieldCheck size={20} /> : i === 2 ? <Lock size={20} /> : <Languages size={20} />}
                  </span>
                  <h3>{card.title}</h3>
                  <p>{card.desc}</p>
                </article>
              ))}
            </div>
          </section>
        </main>
      )}

      <footer className="modern-footer no-print">
        <div className="footer-grid">
          <div>
            <div className="footer-brand left-brand">
              <Sprout size={22} /> GramSathi AI
            </div>
            <p>{t.footerTagline}</p>
            <div className="footer-status-pill">
              <CheckCircle2 size={14} /> {t.footerDbLabel}: {dbStatus}
            </div>
          </div>

          <div>
            <h4>{t.footerLinksTitle}</h4>
            <div className="footer-links-col">
              <button type="button" onClick={goHome}>{t.home}</button>
              <button type="button" onClick={() => openModule('smart-farming')}>{pickLang(language, SERVICE_CATALOG[0].name)}</button>
              <button type="button" onClick={() => openModule('government-schemes')}>{t.schemesNav}</button>
              <button type="button" onClick={() => openModule('local-services')}>{t.localServicesNav}</button>
              <button type="button" onClick={() => openModule('marketplace')}>{t.marketplaceNav}</button>
            </div>
          </div>

          <div>
            <h4>{t.footerLangLabel}</h4>
            <div className="footer-lang-pills">
              {LANGUAGES.map((lang) => (
                <button
                  type="button"
                  key={lang.code}
                  className={`chip-btn ${language === lang.code ? 'active-chip' : ''}`}
                  onClick={() => changeLanguage(lang.code)}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <span className="footer-copy">© 2026 Gram Sathi AI • Karnataka Rural Digital Platform</span>
      </footer>

      {/* Persistent Floating AI Assistant Button */}
      <button
        type="button"
        className="floating-ai-btn no-print"
        onClick={() => setAssistantOpen(true)}
        aria-label={t.openAssistantBtn}
      >
        <Bot size={22} />
        <span>{t.askAiFab}</span>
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
        />
      )}
    </div>
  );
}

export default App;
