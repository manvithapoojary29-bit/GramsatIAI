import { useEffect, useState } from 'react';
import {
  ArrowLeft, BriefcaseBusiness, Search, ExternalLink, Sparkles,
  Bookmark, FileText, LoaderCircle, CheckCircle2, AlertCircle
} from 'lucide-react';
import { apiGet, apiPost, isMissingTableError } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, formatDistrict } from '../i18n';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const APP_STATUSES = ['Saved', 'Applied', 'Interview', 'Archived'];

export default function Jobs({ onBack, onRequireAuth }) {
  const { user, profile } = useAuth();
  const { language, t } = useLanguage();
  const isKn = language === 'kn';

  const [tab, setTab] = useState('portals');
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('All');
  const [qualification, setQualification] = useState('');
  const [portalsData, setPortalsData] = useState({ total: 0, portals: [], liveVacanciesDisclaimer: '' });
  const [loading, setLoading] = useState(false);

  const [jobProfile, setJobProfile] = useState({
    fullName: profile?.full_name || '',
    district: profile?.district || 'MYSORE',
    educationLevel: 'ITI',
    skills: 'Electrician, Solar Pump Maintenance, Kannada Typing',
    experienceYears: '1',
    preferredSector: 'Both',
    resumeSummary: '',
  });
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');

  const [savedJobs, setSavedJobs] = useState([]);
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ q, sector, qualification });
    apiGet(`/api/jobs?${params.toString()}`)
      .then(setPortalsData)
      .finally(() => setLoading(false));
  }, [q, sector, qualification]);

  useEffect(() => {
    if (!user) {
      setSavedJobs([]);
      return;
    }
    supabase
      .from('job_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setJobProfile({
            fullName: data.full_name || '',
            district: data.district || 'MYSORE',
            educationLevel: data.education_level || 'ITI',
            skills: Array.isArray(data.skills) ? data.skills.join(', ') : '',
            experienceYears: String(data.experience_years ?? 0),
            preferredSector: data.preferred_sector || 'Both',
            resumeSummary: data.resume_summary || '',
          });
        }
      });

    supabase
      .from('saved_jobs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setSavedJobs(data);
      });
  }, [user]);

  async function runResumeAnalysis(e) {
    e.preventDefault();
    setAnalyzing(true);
    setProfileNotice('');
    try {
      const data = await apiPost('/api/jobs/analyze-resume', jobProfile);
      setAnalysis(data);

      if (user) {
        const skillsArr = jobProfile.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const { error } = await supabase.from('job_profiles').upsert(
          {
            user_id: user.id,
            full_name: jobProfile.fullName,
            district: jobProfile.district,
            education_level: jobProfile.educationLevel,
            skills: skillsArr,
            experience_years: Number(jobProfile.experienceYears) || 0,
            preferred_sector: jobProfile.preferredSector,
            resume_summary: jobProfile.resumeSummary,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
        if (error) {
          setProfileNotice(isMissingTableError(error) ? t('jobs.migrationProfileMsg') : error.message);
        } else {
          setProfileNotice(t('jobs.profileSavedMsg'));
        }
      }
    } finally {
      setAnalyzing(false);
    }
  }

  async function savePortalForLater(portal) {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setSavedNotice('');
    const { data, error } = await supabase
      .from('saved_jobs')
      .upsert(
        {
          user_id: user.id,
          job_id: portal.id,
          job_title: portal.title,
          organization: portal.sourceName,
          sector: portal.sector,
          location: portal.location,
          source_name: portal.sourceName,
          source_url: portal.sourceUrl,
          application_status: 'Saved',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,job_id' }
      )
      .select('*')
      .single();

    if (error) {
      setSavedNotice(isMissingTableError(error) ? t('jobs.migrationSaveMsg') : error.message);
      return;
    }
    setSavedJobs((prev) => [data, ...prev.filter((j) => j.job_id !== portal.id)]);
    setSavedNotice(t('jobs.savedPortalMsg', { title: isKn && portal.kannadaTitle ? portal.kannadaTitle : portal.title }));
  }

  async function updateSavedStatus(id, status) {
    const { data, error } = await supabase
      .from('saved_jobs')
      .update({ application_status: status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (!error && data) {
      setSavedJobs((prev) => prev.map((j) => (j.id === id ? data : j)));
    }
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>
        <span className="farming-tag">
          <BriefcaseBusiness size={15} /> {t('jobs.tag')}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon yellow big-icon">
          <BriefcaseBusiness size={32} />
        </span>
        <p className="eyebrow">{t('jobs.eyebrow')}</p>
        <h1>{t('jobs.title')}</h1>
        <p>{t('jobs.sub')}</p>
      </section>

      <div className="disclaimer-banner">
        <AlertCircle size={18} />
        <div>
          <strong>{t('jobs.noticeTitle')}</strong>{' '}
          {language === 'en' && portalsData.liveVacanciesDisclaimer
            ? portalsData.liveVacanciesDisclaimer
            : t('jobs.noticeDefault')}
        </div>
      </div>

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'portals' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('portals')}>
          <Search size={16} /> {t('jobs.tabPortals')}
        </button>
        <button type="button" className={tab === 'resume' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('resume')}>
          <FileText size={16} /> {t('jobs.tabResume')}
        </button>
        <button type="button" className={tab === 'tracker' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('tracker')}>
          <Bookmark size={16} /> {t('jobs.tabTracker', { count: savedJobs.length })}
        </button>
      </div>

      {savedNotice && <div className="alert-success center-alert">{savedNotice}</div>}

      {tab === 'portals' && (
        <>
          <section className="card-panel filter-bar">
            <label className="search-field">
              <Search size={18} />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('jobs.searchPh')}
              />
            </label>
            <div className="filter-selects">
              <select value={sector} onChange={(e) => setSector(e.target.value)}>
                <option value="All">{t('jobs.allSectors')}</option>
                <option value="Government">{t('jobs.sectorGov')}</option>
                <option value="Private">{t('jobs.sectorPriv')}</option>
                <option value="Skill & Employment">{t('jobs.sectorSkill')}</option>
                <option value="Self-Employment">{t('jobs.sectorSelf')}</option>
              </select>
              <select value={qualification} onChange={(e) => setQualification(e.target.value)}>
                <option value="">{t('jobs.allQuals')}</option>
                <option value="10th">{t('jobs.qual10')}</option>
                <option value="PUC">{t('jobs.qualPuc')}</option>
                <option value="ITI">{t('jobs.qualIti')}</option>
                <option value="Diploma">{t('jobs.qualDip')}</option>
                <option value="Graduate">{t('jobs.qualGrad')}</option>
              </select>
            </div>
          </section>

          {loading ? (
            <div className="center-state">
              <LoaderCircle className="spin" size={24} /> {t('jobs.loadingPortals')}
            </div>
          ) : (
            <div className="cards-grid">
              {portalsData.portals.map((p) => (
                <article className="data-card" key={p.id}>
                  <div className="card-top-badges">
                    <span className="badge badge-scope">{p.sector}</span>
                    <span className="badge badge-verified">{t('jobs.verifiedOn', { date: p.lastUpdated })}</span>
                  </div>
                  <h3>{isKn && p.kannadaTitle ? p.kannadaTitle : p.title}</h3>
                  <p className="card-meta">
                    {p.location} • {t('jobs.qualificationPrefix')}: {p.qualification}
                  </p>
                  <p className="card-excerpt">{p.description}</p>
                  <div className="chip-row">
                    {p.skills.slice(0, 4).map((sk) => (
                      <span className="mini-chip" key={sk}>{sk}</span>
                    ))}
                  </div>
                  <div className="card-footer-actions">
                    <a href={p.sourceUrl} target="_blank" rel="noreferrer" className="primary-btn btn-sm">
                      {t('jobs.openPortal')} <ExternalLink size={14} />
                    </a>
                    <button type="button" className="secondary-btn btn-sm" onClick={() => savePortalForLater(p)}>
                      <Bookmark size={14} /> {t('saveBtn')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'resume' && (
        <div className="two-pane-layout">
          <form className="card-panel stack-form" onSubmit={runResumeAnalysis}>
            <h2>{t('jobs.resumeTitle')}</h2>

            <div className="two-col-grid">
              <label className="form-field">
                <span>{t('jobs.fullName')}</span>
                <input
                  type="text"
                  value={jobProfile.fullName}
                  onChange={(e) => setJobProfile({ ...jobProfile, fullName: e.target.value })}
                  required
                />
              </label>
              <label className="form-field">
                <span>{t('jobs.district')}</span>
                <select
                  value={jobProfile.district}
                  onChange={(e) => setJobProfile({ ...jobProfile, district: e.target.value })}
                >
                  {KARNATAKA_DISTRICTS_LIST.map((d) => (
                    <option key={d} value={d}>{formatDistrict(d, language)}</option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                <span>{t('jobs.highestQual')}</span>
                <select
                  value={jobProfile.educationLevel}
                  onChange={(e) => setJobProfile({ ...jobProfile, educationLevel: e.target.value })}
                >
                  <option value="8th / Below">{t('jobs.qual8')}</option>
                  <option value="10th">{t('jobs.qual10')}</option>
                  <option value="PUC">{t('jobs.qualPuc')}</option>
                  <option value="ITI">ITI</option>
                  <option value="Diploma">{t('jobs.qualDip')}</option>
                  <option value="Graduate">{t('jobs.qualGradFull')}</option>
                  <option value="Post-Graduate">{t('jobs.qualPg')}</option>
                </select>
              </label>
              <label className="form-field">
                <span>{t('jobs.preferredSector')}</span>
                <select
                  value={jobProfile.preferredSector}
                  onChange={(e) => setJobProfile({ ...jobProfile, preferredSector: e.target.value })}
                >
                  <option value="Both">{t('jobs.prefBoth')}</option>
                  <option value="Government">{t('jobs.prefGov')}</option>
                  <option value="Private">{t('jobs.prefPriv')}</option>
                </select>
              </label>
            </div>

            <label className="form-field">
              <span>{t('jobs.skillsLabel')}</span>
              <input
                type="text"
                value={jobProfile.skills}
                onChange={(e) => setJobProfile({ ...jobProfile, skills: e.target.value })}
                placeholder={t('jobs.skillsPh')}
              />
            </label>

            <label className="form-field">
              <span>{t('jobs.experienceLabel')}</span>
              <input
                type="number"
                min={0}
                max={50}
                step="0.5"
                value={jobProfile.experienceYears}
                onChange={(e) => setJobProfile({ ...jobProfile, experienceYears: e.target.value })}
              />
            </label>

            <label className="form-field">
              <span>{t('jobs.summaryLabel')}</span>
              <textarea
                rows={4}
                value={jobProfile.resumeSummary}
                onChange={(e) => setJobProfile({ ...jobProfile, resumeSummary: e.target.value })}
                placeholder={t('jobs.summaryPh')}
              />
            </label>

            {profileNotice && <div className="alert-success">{profileNotice}</div>}

            <button type="submit" className="primary-btn full-width" disabled={analyzing}>
              {analyzing ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}
              {t('jobs.analyzeBtn')}
            </button>
          </form>

          <section className="card-panel">
            {!analysis ? (
              <div className="empty-box">
                <Sparkles size={32} />
                <h3>{t('jobs.feedbackTitle')}</h3>
                <p>{t('jobs.feedbackDesc')}</p>
              </div>
            ) : (
              <div>
                <div className="stat-box inline-stat">
                  <small>{t('jobs.readinessScore')}</small>
                  <strong>{analysis.readinessScore} / 100</strong>
                </div>

                <h4 className="mt-16">{t('jobs.suggestionsTitle')}</h4>
                {analysis.suggestions.length === 0 ? (
                  <p className="alert-success">
                    <CheckCircle2 size={16} /> {t('jobs.profileCoversAll')}
                  </p>
                ) : (
                  <ul className="reason-list neutral">
                    {analysis.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                )}

                <h4 className="mt-16">{t('jobs.bestPortalsTitle')}</h4>
                <div className="stack-list">
                  {analysis.recommendedPortals.map((rp) => (
                    <div className="match-card" key={rp.id}>
                      <strong>{isKn && rp.kannadaTitle ? rp.kannadaTitle : rp.title}</strong>
                      <p className="card-meta">{rp.matchReasons.join(' • ') || rp.sector}</p>
                      <a href={rp.sourceUrl} target="_blank" rel="noreferrer" className="secondary-btn btn-sm inline-btn">
                        {t('jobs.visitSource', { name: rp.sourceName })} <ExternalLink size={13} />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'tracker' && (
        <section className="card-panel">
          <h2>{t('jobs.trackerTitle')}</h2>
          {!user ? (
            <div className="empty-box">
              <p>{t('jobs.trackerSignIn')}</p>
              <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>
                {t('signInRequiredBtn')}
              </button>
            </div>
          ) : savedJobs.length === 0 ? (
            <div className="empty-box">{t('jobs.trackerEmpty')}</div>
          ) : (
            <div className="stack-list">
              {savedJobs.map((job) => (
                <div className="match-card tracker-row" key={job.id}>
                  <div>
                    <h3>{job.job_title}</h3>
                    <p className="card-meta">{job.organization} • {job.sector} • {job.location}</p>
                    {job.source_url && (
                      <a href={job.source_url} target="_blank" rel="noreferrer" className="link-inline">
                        {t('officialPortal')} <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                  <select
                    value={job.application_status}
                    onChange={(e) => updateSavedStatus(job.id, e.target.value)}
                  >
                    {APP_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t(`jobs.appStatuses.${st}`)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
