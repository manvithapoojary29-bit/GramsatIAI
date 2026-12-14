import { useEffect, useState } from 'react';
import {
  ArrowLeft, HeartPulse, PhoneCall, ShieldAlert, ExternalLink,
  Send, LoaderCircle, Baby, Stethoscope
} from 'lucide-react';
import { apiGet, apiPost } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, formatDistrict } from '../i18n';
import { useLanguage } from '../context/LanguageContext';

export default function Healthcare({ onBack }) {
  const { language, t } = useLanguage();
  const isKn = language === 'kn';
  const [district, setDistrict] = useState('MYSORE');
  const [directory, setDirectory] = useState(null);
  const [loading, setLoading] = useState(false);

  const [query, setQuery] = useState('');
  const [assistantRes, setAssistantRes] = useState(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiGet(`/api/healthcare/directory?district=${encodeURIComponent(district)}`)
      .then(setDirectory)
      .finally(() => setLoading(false));
  }, [district]);

  async function askHealthInfo(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setAsking(true);
    try {
      const data = await apiPost('/api/healthcare/info', { query, language });
      setAssistantRes(data);
    } finally {
      setAsking(false);
    }
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>
        <span className="farming-tag">
          <HeartPulse size={15} /> {t('healthcare.tag')}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon pink big-icon">
          <HeartPulse size={32} />
        </span>
        <p className="eyebrow">{t('healthcare.eyebrow')}</p>
        <h1>{t('healthcare.title')}</h1>
        <p>{t('healthcare.sub')}</p>
      </section>

      <div className="disclaimer-banner danger-banner">
        <ShieldAlert size={18} />
        <div>
          <strong>{t('healthcare.safetyTitle')}</strong> {t('healthcare.safetyBody')}
        </div>
      </div>

      <section className="card-panel">
        <div className="section-split-header">
          <h2><PhoneCall size={20} /> {t('healthcare.emergencyTitle')}</h2>
          <select value={district} onChange={(e) => setDistrict(e.target.value)}>
            {KARNATAKA_DISTRICTS_LIST.map((d) => (
              <option key={d} value={d}>{formatDistrict(d, language)}</option>
            ))}
          </select>
        </div>

        <div className="cards-grid">
          {(directory?.emergencyContacts || []).map((c) => (
            <div className="match-card emergency-card" key={c.number}>
              <span className="emergency-num">{c.number}</span>
              <h3>{isKn && c.kannada ? c.kannada : c.name}</h3>
              <p className="card-excerpt">{c.description}</p>
              <small className="muted-sm">{t('sourceLabel')}: {c.source}</small>
            </div>
          ))}
        </div>
      </section>

      <div className="two-pane-layout mt-20">
        <section className="card-panel">
          <h2><Stethoscope size={20} /> {t('healthcare.assistantTitle')}</h2>
          <p className="muted-sm">{t('healthcare.assistantDesc')}</p>

          <form className="stack-form mt-16" onSubmit={askHealthInfo}>
            <textarea
              rows={3}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('healthcare.assistantPh')}
              required
            />
            <button type="submit" className="primary-btn" disabled={asking}>
              {asking ? <LoaderCircle className="spin" size={17} /> : <Send size={17} />}
              {t('healthcare.askBtn')}
            </button>
          </form>

          {assistantRes && (
            <div className={`health-reply-box ${assistantRes.urgent ? 'urgent' : ''}`}>
              <p>{assistantRes.reply}</p>
              <small>{assistantRes.safetyDisclaimer}</small>
            </div>
          )}

          <h3 className="mt-16">
            {t('healthcare.facilitiesHeading', { district: formatDistrict(district, language) })}
          </h3>
          <p className="muted-sm">{directory?.verificationNote}</p>
          <div className="stack-list mt-12">
            {(directory?.officialPortals || []).map((p) => (
              <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className="match-card portal-link-card">
                <div>
                  <strong>{p.name}</strong>
                  <p className="card-meta">{p.description}</p>
                  <small className="muted-sm">{t('sourceLabel')}: {p.source}</small>
                </div>
                <ExternalLink size={17} />
              </a>
            ))}
          </div>
        </section>

        <section className="card-panel">
          <h2><Baby size={20} /> {t('healthcare.guidesTitle')}</h2>
          <div className="stack-list mt-12">
            {(directory?.preventiveGuides || []).map((g) => (
              <article className="match-card" key={g.id}>
                <h3>{isKn && g.kannadaTitle ? g.kannadaTitle : g.title}</h3>
                <p className="card-excerpt">{g.summary}</p>
                <p className="when-doctor">
                  <strong>{t('healthcare.whenDoctor')}</strong> {g.whenToSeeDoctor}
                </p>
              </article>
            ))}
          </div>

          <h3 className="mt-16">{t('healthcare.govtProgrammes')}</h3>
          {loading ? (
            <LoaderCircle className="spin" size={20} />
          ) : (
            <div className="stack-list mt-12">
              {(directory?.healthSchemes || []).slice(0, 5).map((s) => (
                <div className="match-card" key={s.slug}>
                  <span className="badge badge-warning">{s.verificationStatus}</span>
                  <h4>{s.name}</h4>
                  <p className="card-meta">{s.scope} • {s.jurisdiction}</p>
                  {(s.officialLink || s.myschemeUrl) && (
                    <a href={s.officialLink || s.myschemeUrl} target="_blank" rel="noreferrer" className="link-inline">
                      {t('officialReference')} <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
