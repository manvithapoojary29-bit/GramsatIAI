import { useEffect, useState } from 'react';
import {
  ArrowLeft, BriefcaseBusiness, Search, ExternalLink, Sparkles,
  Bookmark, FileText, LoaderCircle, CheckCircle2, AlertCircle
} from 'lucide-react';
import { apiGet, apiPost, isMissingTableError } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, pickLang } from '../utils/i18n';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const UI = {
  en: {
    back: 'Back to Dashboard',
    tag: 'VERIFIED PORTALS & RESUME AI',
    eyebrow: 'JOBS & EMPLOYMENT',
    title: 'Karnataka Employment, Skills & Resume Assistant',
    sub: 'Search verified Karnataka & national job portals, build your skill profile with AI resume suggestions, and track applications.',
    tabPortals: 'Official Portals & Training',
    tabResume: 'Resume & Skill Matcher',
  },
  kn: {
    back: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    tag: 'ಅಧಿಕೃತ ಉದ್ಯೋಗ ಪೋರ್ಟಲ್‌ಗಳು + ರೆಸ್ಯೂಮ್ AI',
    eyebrow: 'ಉದ್ಯೋಗ ಮತ್ತು ಕೌಶಲ್ಯ',
    title: 'ಕರ್ನಾಟಕ ಉದ್ಯೋಗ ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ಕೌಶಲ್ಯ ಸಹಾಯಕ',
    sub: 'KPSC, NCS, ಕೌಶಲ್ಯ ಕರ್ನಾಟಕ ಮತ್ತು RSETI ಪೋರ್ಟಲ್‌ಗಳನ್ನು ಹುಡುಕಿ, ಕೌಶಲ್ಯಕ್ಕೆ ತಕ್ಕಂತೆ ರೆಸ್ಯೂಮ್ ಸುಧಾರಿಸಿ ಮತ್ತು ಅರ್ಜಿಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
    tabPortals: 'ಉದ್ಯೋಗ ಪೋರ್ಟಲ್‌ಗಳು',
    tabResume: 'ರೆಸ್ಯೂಮ್ ಮತ್ತು ಕೌಶಲ್ಯ AI',
  },
  hi: {
    back: 'डैशबोर्ड पर वापस जाएँ',
    tag: 'सत्यापित पोर्टल व रिज़्यूमे AI',
    eyebrow: 'रोजगार व कौशल',
    title: 'कर्नाटक रोजगार, कौशल व रिज़्यूमे सहायक',
    sub: 'सत्यापित KPSC, NCS, कौशल कर्नाटक और RSETI पोर्टल खोजें, AI रिज़्यूमे सुझाव प्राप्त करें और आवेदन ट्रैक करें।',
    tabPortals: 'आधिकारिक पोर्टल व प्रशिक्षण',
    tabResume: 'रिज़्यूमे व कौशल मिलान',
  },
};

export default function Jobs({ onBack, language = 'en', onRequireAuth }) {
  const { user, profile } = useAuth();
  const isKn = language === 'kn';
  const ui = pickLang(language, UI);

  const [tab, setTab] = useState('portals');
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('All');
  const [qualification, setQualification] = useState('');
  const [portalsData, setPortalsData] = useState({ total: 0, portals: [], liveVacanciesDisclaimer: '' });
  const [loading, setLoading] = useState(false);

  // Resume / Profile Builder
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

  // Saved Jobs Tracker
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
          setProfileNotice(
            isMissingTableError(error)
              ? 'Analysis complete. Run Supabase SQL migration to persist job profile.'
              : error.message
          );
        } else {
          setProfileNotice(isKn ? 'ರೆಸ್ಯೂಮ್ ಪ್ರೊಫೈಲ್ ಉಳಿಸಲಾಗಿದೆ!' : 'Profile saved to Supabase and analyzed.');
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
      setSavedNotice(isMissingTableError(error) ? 'Run Supabase SQL migration to save jobs.' : error.message);
      return;
    }
    setSavedJobs((prev) => [data, ...prev.filter((j) => j.job_id !== portal.id)]);
    setSavedNotice(`Saved "${portal.title}" to your application tracker.`);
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
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {ui.back}
        </button>
        <span className="farming-tag">
          <BriefcaseBusiness size={15} /> {ui.tag}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon yellow big-icon">
          <BriefcaseBusiness size={32} />
        </span>
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p>{ui.sub}</p>
      </section>

      <div className="disclaimer-banner">
        <AlertCircle size={18} />
        <div>
          <strong>Transparency Notice:</strong>{' '}
          {portalsData.liveVacanciesDisclaimer ||
            'Gram Sathi AI does not invent mock job vacancies, salaries, or deadlines. Every portal below displays its official source and verification date (2026-11-27).'}
        </div>
      </div>

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'portals' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('portals')}>
          <Search size={16} /> {ui.tabPortals}
        </button>
        <button type="button" className={tab === 'resume' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('resume')}>
          <FileText size={16} /> {ui.tabResume}
        </button>
        <button type="button" className={tab === 'tracker' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('tracker')}>
          <Bookmark size={16} /> {pickLang(language, { en: `Application Tracker (${savedJobs.length})`, kn: `ಅರ್ಜಿ ಟ್ರ್ಯಾಕರ್ (${savedJobs.length})`, hi: `आवेदन ट्रैकर (${savedJobs.length})` })}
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
                placeholder={isKn ? 'ಉದ್ಯೋಗ, ಕೌಶಲ್ಯ, KPSC, ತರಬೇತಿ ಹುಡುಕಿ...' : 'Search by role, skill, KPSC, apprenticeship, dairy...'}
              />
            </label>
            <div className="filter-selects">
              <select value={sector} onChange={(e) => setSector(e.target.value)}>
                <option value="All">All Sectors</option>
                <option value="Government">Government</option>
                <option value="Private">Private</option>
                <option value="Skill & Employment">Skill Training</option>
                <option value="Self-Employment">Self-Employment</option>
              </select>
              <select value={qualification} onChange={(e) => setQualification(e.target.value)}>
                <option value="">All Qualifications</option>
                <option value="10th">10th / SSLC</option>
                <option value="PUC">PUC / 12th</option>
                <option value="ITI">ITI / Vocational</option>
                <option value="Diploma">Diploma</option>
                <option value="Graduate">Graduate</option>
              </select>
            </div>
          </section>

          {loading ? (
            <div className="center-state"><LoaderCircle className="spin" size={24} /> Loading verified portals...</div>
          ) : (
            <div className="cards-grid">
              {portalsData.portals.map((p) => (
                <article className="data-card" key={p.id}>
                  <div className="card-top-badges">
                    <span className="badge badge-scope">{p.sector}</span>
                    <span className="badge badge-verified">Verified {p.lastUpdated}</span>
                  </div>
                  <h3>{isKn ? p.kannadaTitle : p.title}</h3>
                  <p className="card-meta">{p.location} • Qualification: {p.qualification}</p>
                  <p className="card-excerpt">{p.description}</p>
                  <div className="chip-row">
                    {p.skills.slice(0, 4).map((sk) => (
                      <span className="mini-chip" key={sk}>{sk}</span>
                    ))}
                  </div>
                  <div className="card-footer-actions">
                    <a href={p.sourceUrl} target="_blank" rel="noreferrer" className="primary-btn btn-sm">
                      Open Portal <ExternalLink size={14} />
                    </a>
                    <button type="button" className="secondary-btn btn-sm" onClick={() => savePortalForLater(p)}>
                      <Bookmark size={14} /> {isKn ? 'ಉಳಿಸಿ' : 'Save'}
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
            <h2>{isKn ? 'ನಿಮ್ಮ ಉದ್ಯೋಗ ಪ್ರೊಫೈಲ್ / ರೆಸ್ಯೂಮ್' : 'Citizen Resume & Skill Profile'}</h2>

            <div className="two-col-grid">
              <label className="form-field">
                <span>Full Name</span>
                <input
                  type="text"
                  value={jobProfile.fullName}
                  onChange={(e) => setJobProfile({ ...jobProfile, fullName: e.target.value })}
                  required
                />
              </label>
              <label className="form-field">
                <span>District</span>
                <select
                  value={jobProfile.district}
                  onChange={(e) => setJobProfile({ ...jobProfile, district: e.target.value })}
                >
                  {KARNATAKA_DISTRICTS_LIST.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label className="form-field">
                <span>Highest Qualification</span>
                <select
                  value={jobProfile.educationLevel}
                  onChange={(e) => setJobProfile({ ...jobProfile, educationLevel: e.target.value })}
                >
                  <option value="8th / Below">8th / Primary</option>
                  <option value="10th">10th / SSLC</option>
                  <option value="PUC">PUC / 12th</option>
                  <option value="ITI">ITI</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Graduate">Graduate (BA/BSc/BCom/BE)</option>
                  <option value="Post-Graduate">Post-Graduate</option>
                </select>
              </label>
              <label className="form-field">
                <span>Preferred Sector</span>
                <select
                  value={jobProfile.preferredSector}
                  onChange={(e) => setJobProfile({ ...jobProfile, preferredSector: e.target.value })}
                >
                  <option value="Both">Both Government & Private</option>
                  <option value="Government">Government Only</option>
                  <option value="Private">Private Sector</option>
                </select>
              </label>
            </div>

            <label className="form-field">
              <span>Skills (comma-separated)</span>
              <input
                type="text"
                value={jobProfile.skills}
                onChange={(e) => setJobProfile({ ...jobProfile, skills: e.target.value })}
                placeholder="e.g., Tally, Kannada typing, Pump repair, Dairy farming"
              />
            </label>

            <label className="form-field">
              <span>Experience (Years)</span>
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
              <span>Resume Summary / Work Background</span>
              <textarea
                rows={4}
                value={jobProfile.resumeSummary}
                onChange={(e) => setJobProfile({ ...jobProfile, resumeSummary: e.target.value })}
                placeholder="Write 2–4 sentences about your training, languages known, and work experience..."
              />
            </label>

            {profileNotice && <div className="alert-success">{profileNotice}</div>}

            <button type="submit" className="primary-btn full-width" disabled={analyzing}>
              {analyzing ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}
              {isKn ? 'ರೆಸ್ಯೂಮ್ ವಿಶ್ಲೇಷಿಸಿ ಮತ್ತು ಉಳಿಸಿ' : 'Analyze Resume & Match Opportunities'}
            </button>
          </form>

          <section className="card-panel">
            {!analysis ? (
              <div className="empty-box">
                <Sparkles size={32} />
                <h3>AI Resume Feedback & Skill Recommendations</h3>
                <p>Fill in your profile to get readiness tips, recommended official portals, and related Karnataka livelihood schemes.</p>
              </div>
            ) : (
              <div>
                <div className="stat-box inline-stat">
                  <small>Profile Readiness Score</small>
                  <strong>{analysis.readinessScore} / 100</strong>
                </div>

                <h4 className="mt-16">Actionable Resume Suggestions</h4>
                {analysis.suggestions.length === 0 ? (
                  <p className="alert-success"><CheckCircle2 size={16} /> Your profile covers all key sections clearly!</p>
                ) : (
                  <ul className="reason-list neutral">
                    {analysis.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                )}

                <h4 className="mt-16">Best Matching Official Portals</h4>
                <div className="stack-list">
                  {analysis.recommendedPortals.map((rp) => (
                    <div className="match-card" key={rp.id}>
                      <strong>{rp.title}</strong>
                      <p className="card-meta">{rp.matchReasons.join(' • ') || rp.sector}</p>
                      <a href={rp.sourceUrl} target="_blank" rel="noreferrer" className="secondary-btn btn-sm inline-btn">
                        Visit {rp.sourceName} <ExternalLink size={13} />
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
          <h2>{isKn ? 'ಉಳಿಸಿದ ಉದ್ಯೋಗ ಮತ್ತು ಅರ್ಜಿ ಟ್ರ್ಯಾಕರ್' : 'Saved Opportunities & Application Tracker'}</h2>
          {!user ? (
            <div className="empty-box">
              <p>Sign in to save portals and track your applications.</p>
              <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>Sign In</button>
            </div>
          ) : savedJobs.length === 0 ? (
            <div className="empty-box">No saved job portals yet. Save any portal from the directory tab.</div>
          ) : (
            <div className="stack-list">
              {savedJobs.map((job) => (
                <div className="match-card tracker-row" key={job.id}>
                  <div>
                    <h3>{job.job_title}</h3>
                    <p className="card-meta">{job.organization} • {job.sector} • {job.location}</p>
                    {job.source_url && (
                      <a href={job.source_url} target="_blank" rel="noreferrer" className="link-inline">
                        Open Official Portal <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                  <select
                    value={job.application_status}
                    onChange={(e) => updateSavedStatus(job.id, e.target.value)}
                  >
                    <option value="Saved">Saved</option>
                    <option value="Applied">Applied</option>
                    <option value="Interview">Interview</option>
                    <option value="Archived">Archived</option>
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
