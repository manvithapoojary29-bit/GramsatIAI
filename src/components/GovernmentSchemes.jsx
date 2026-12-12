import { useEffect, useState } from 'react';
import {
  ArrowLeft, Landmark, Search, Filter, CheckCircle2, AlertTriangle,
  Clock, ExternalLink, Bookmark, Sparkles, LoaderCircle, X, ShieldAlert
} from 'lucide-react';
import { apiGet, apiPost, isMissingTableError } from '../utils/api';
import { pickLang } from '../utils/i18n';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const UI = {
  en: {
    back: 'Back to Dashboard',
    eyebrow: 'GOVERNMENT SCHEMES',
    title: 'Explore Schemes & Check Indicative Eligibility',
    sub: 'Search across 2,066 Central and State schemes with Karnataka review annotations, eligibility comparisons, and transparent verification badges.',
    noticeTitle: 'Data Quality & Verification Notice:',
    noticeBody: 'Dataset records are static snapshots and may be unverified or outdated. Gram Sathi AI never guarantees eligibility or approval and never invents deadlines—always confirm on the official government link.',
    tabBrowse: 'Search & Browse',
    tabMatcher: 'Eligibility Matcher',
    searchPh: 'Search by keyword, department, beneficiary (e.g. farmer, weaver, student)...',
  },
  kn: {
    back: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    eyebrow: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    title: 'ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಸರ್ಕಾರದ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ',
    sub: '2,066 ಯೋಜನೆಗಳ ಡೇಟಾಸೆಟ್‌ನಲ್ಲಿ ಹುಡುಕಿ. ಪ್ರತಿಯೊಂದು ಯೋಜನೆಯ ಪರಿಶೀಲನಾ ಸ್ಥಿತಿಯನ್ನು ಗಮನಿಸಿ ಮತ್ತು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ದೃಢೀಕರಿಸಿ.',
    noticeTitle: 'ಡೇಟಾ ಗುಣಮಟ್ಟ ಮತ್ತು ಪರಿಶೀಲನಾ ಸೂಚನೆ:',
    noticeBody: 'ಡೇಟಾಸೆಟ್‌ನಲ್ಲಿರುವ ಕೆಲವು ಯೋಜನೆಗಳು ಹಳೆಯದಾಗಿರಬಹುದು ಅಥವಾ ಪರಿಶೀಲನೆ ಬಾಕಿ ಇರಬಹುದು. ಅರ್ಹತೆ ಅಥವಾ ಅನುಮೋದನೆಯ ಭರವಸೆ ಇರುವುದಿಲ್ಲ—ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಅಧಿಕೃತ ಲಿಂಕ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.',
    tabBrowse: 'ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ',
    tabMatcher: 'ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ',
    searchPh: 'ಹೆಸರು, ಇಲಾಖೆ, ರೈತರು, ವಿದ್ಯಾರ್ಥಿ ಹುಡುಕಿ...',
  },
  hi: {
    back: 'डैशबोर्ड पर वापस जाएँ',
    eyebrow: 'सरकारी योजनाएँ',
    title: 'सरकारी योजनाएँ खोजें और पात्रता जाँचें',
    sub: '2,066 केंद्रीय व राज्य योजनाओं को खोजें, कर्नाटक समीक्षा विवरण देखें और अपनी पात्रता का तुलनात्मक मिलान करें।',
    noticeTitle: 'डेटा गुणवत्ता व सत्यापन सूचना:',
    noticeBody: 'डेटासेट के रिकॉर्ड पुराने या असत्यापित हो सकते हैं। ग्राम साथी AI पात्रता या स्वीकृति की गारंटी नहीं देता—आवेदन से पहले आधिकारिक पोर्टल पर अवश्य जाँचें।',
    tabBrowse: 'योजनाएँ खोजें',
    tabMatcher: 'पात्रता जाँचें',
    searchPh: 'योजना, विभाग, किसान, छात्र, ऋण खोजें...',
  },
};

function VerificationBadge({ status }) {
  if (status === 'Verified from official source') {
    return <span className="badge badge-verified"><CheckCircle2 size={13} /> {status}</span>;
  }
  if (status === 'Historical or outdated record') {
    return <span className="badge badge-danger"><Clock size={13} /> {status}</span>;
  }
  return <span className="badge badge-warning"><AlertTriangle size={13} /> {status}</span>;
}

export default function GovernmentSchemes({ onBack, language = 'en', onRequireAuth }) {
  const { user } = useAuth();
  const isKn = language === 'kn';
  const ui = pickLang(language, UI);

  const [tab, setTab] = useState('browse');
  const [meta, setMeta] = useState(null);
  const [q, setQ] = useState('');
  const [scope, setScope] = useState('karnataka_and_central');
  const [category, setCategory] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('');
  const [page, setPage] = useState(1);
  const [schemesData, setSchemesData] = useState({ total: 0, totalPages: 1, schemes: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedScheme, setSelectedScheme] = useState(null);

  // Eligibility Matcher State
  const [matcherForm, setMatcherForm] = useState({
    age: '28',
    state: 'Karnataka',
    occupation: 'Farmer',
    annualIncome: '120000',
    socialCategory: 'General',
    gender: 'Any',
    isBpl: false,
    keyword: '',
  });
  const [matchResult, setMatchResult] = useState(null);
  const [matching, setMatching] = useState(false);

  // Saved Schemes
  const [savedSlugs, setSavedSlugs] = useState(new Set());
  const [savedList, setSavedList] = useState([]);
  const [saveNotice, setSaveNotice] = useState('');

  useEffect(() => {
    apiGet('/api/schemes/meta').then(setMeta).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({
      q,
      scope,
      category,
      verificationStatus,
      page: String(page),
      limit: '12',
    });
    apiGet(`/api/schemes?${params.toString()}`)
      .then((data) => {
        if (active) setSchemesData(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, scope, category, verificationStatus, page]);

  useEffect(() => {
    if (!user) {
      setSavedSlugs(new Set());
      setSavedList([]);
      return;
    }
    supabase
      .from('saved_schemes')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (!err && data) {
          setSavedList(data);
          setSavedSlugs(new Set(data.map((d) => d.scheme_slug)));
        }
      });
  }, [user]);

  async function runMatcher(e) {
    e.preventDefault();
    setMatching(true);
    setError('');
    try {
      const data = await apiPost('/api/schemes/match', matcherForm);
      setMatchResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setMatching(false);
    }
  }

  async function toggleSaveScheme(scheme) {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setSaveNotice('');
    const slug = scheme.slug;
    if (savedSlugs.has(slug)) {
      const { error: err } = await supabase
        .from('saved_schemes')
        .delete()
        .eq('user_id', user.id)
        .eq('scheme_slug', slug);
      if (err) {
        setSaveNotice(isMissingTableError(err) ? 'Run Supabase SQL migration first to save schemes.' : err.message);
        return;
      }
      const next = new Set(savedSlugs);
      next.delete(slug);
      setSavedSlugs(next);
      setSavedList((prev) => prev.filter((item) => item.scheme_slug !== slug));
    } else {
      const { data, error: err } = await supabase
        .from('saved_schemes')
        .insert({
          user_id: user.id,
          scheme_slug: slug,
          scheme_name: scheme.name,
          level: scheme.scope,
          category: scheme.category,
          official_url: scheme.officialLink || scheme.myschemeUrl,
        })
        .select('*')
        .single();
      if (err) {
        setSaveNotice(isMissingTableError(err) ? 'Run Supabase SQL migration first to save schemes.' : err.message);
        return;
      }
      const next = new Set(savedSlugs);
      next.add(slug);
      setSavedSlugs(next);
      if (data) setSavedList((prev) => [data, ...prev]);
      setSaveNotice(isKn ? 'ಯೋಜನೆಯನ್ನು ಉಳಿಸಲಾಗಿದೆ!' : 'Scheme saved to your profile.');
    }
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {ui.back}
        </button>
        <span className="farming-tag">
          <Landmark size={15} /> {meta ? `${meta.total.toLocaleString()} SCHEMES IN DATASET` : 'GOVERNMENT SCHEMES'}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon orange big-icon">
          <Landmark size={32} />
        </span>
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p>{ui.sub}</p>
      </section>

      <div className="disclaimer-banner">
        <ShieldAlert size={18} />
        <div>
          <strong>{ui.noticeTitle}</strong> {ui.noticeBody}
        </div>
      </div>

      <div className="tab-pills center-tabs">
        <button
          type="button"
          className={tab === 'browse' ? 'tab-pill active' : 'tab-pill'}
          onClick={() => setTab('browse')}
        >
          <Search size={16} /> {ui.tabBrowse}
        </button>
        <button
          type="button"
          className={tab === 'matcher' ? 'tab-pill active' : 'tab-pill'}
          onClick={() => setTab('matcher')}
        >
          <Sparkles size={16} /> {ui.tabMatcher}
        </button>
        <button
          type="button"
          className={tab === 'saved' ? 'tab-pill active' : 'tab-pill'}
          onClick={() => setTab('saved')}
        >
          <Bookmark size={16} /> {pickLang(language, { en: `Saved (${savedList.length})`, kn: `ಉಳಿಸಿದ ಯೋಜನೆಗಳು (${savedList.length})`, hi: `सहेजी गईं (${savedList.length})` })}
        </button>
      </div>

      {saveNotice && <div className="alert-success center-alert">{saveNotice}</div>}

      {tab === 'browse' && (
        <>
          <section className="card-panel filter-bar">
            <label className="search-field">
              <Search size={18} />
              <input
                type="search"
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder={ui.searchPh}
              />
            </label>

            <div className="filter-selects">
              <select value={scope} onChange={(e) => { setScope(e.target.value); setPage(1); }}>
                <option value="karnataka_and_central">{isKn ? 'ಕರ್ನಾಟಕ + ಕೇಂದ್ರ' : 'Karnataka + Central'}</option>
                <option value="karnataka">{isKn ? 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಮಾತ್ರ (22)' : 'Karnataka State Only (22)'}</option>
                <option value="central">{isKn ? 'ಕೇಂದ್ರ ಸರ್ಕಾರ (527)' : 'Central Government (527)'}</option>
                <option value="all">{isKn ? 'ಎಲ್ಲಾ ರಾಜ್ಯಗಳು + ಕೇಂದ್ರ (2,066)' : 'All States & Central (2,066)'}</option>
              </select>

              <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
                <option value="">{isKn ? 'ಎಲ್ಲಾ ವರ್ಗಗಳು' : 'All Categories'}</option>
                {(meta?.categories || []).map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <select
                value={verificationStatus}
                onChange={(e) => { setVerificationStatus(e.target.value); setPage(1); }}
              >
                <option value="">{isKn ? 'ಎಲ್ಲಾ ಪರಿಶೀಲನಾ ಸ್ಥಿತಿ' : 'All Verification Statuses'}</option>
                <option value="Verified from official source">Verified from official source</option>
                <option value="Needs verification">Needs verification</option>
                <option value="Historical or outdated record">Historical or outdated record</option>
              </select>
            </div>
          </section>

          {error && <div className="alert-error">{error}</div>}

          {loading ? (
            <div className="center-state"><LoaderCircle className="spin" size={24} /> {isKn ? 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...' : 'Searching schemes dataset...'}</div>
          ) : (
            <>
              <p className="results-count">
                {isKn ? `ಒಟ್ಟು ${schemesData.total} ಯೋಜನೆಗಳು ಕಂಡುಬಂದಿವೆ` : `Showing ${schemesData.schemes.length} of ${schemesData.total} matching schemes`}
              </p>

              <div className="cards-grid">
                {schemesData.schemes.map((scheme) => (
                  <article className="data-card" key={scheme.slug}>
                    <div className="card-top-badges">
                      <span className="badge badge-scope">{scheme.scope}</span>
                      <VerificationBadge status={scheme.verificationStatus} />
                    </div>

                    <h3>{scheme.name}</h3>
                    <p className="card-meta">{scheme.jurisdiction} • {scheme.category} • {scheme.applicationMode}</p>
                    <p className="card-excerpt">
                      {(scheme.description || scheme.benefits).slice(0, 175)}...
                    </p>

                    <div className="card-footer-actions">
                      <button
                        type="button"
                        className="primary-btn btn-sm"
                        onClick={() => setSelectedScheme(scheme)}
                      >
                        {isKn ? 'ವಿವರ ನೋಡಿ' : 'View Details'}
                      </button>
                      <button
                        type="button"
                        className="secondary-btn btn-sm"
                        onClick={() => toggleSaveScheme(scheme)}
                      >
                        <Bookmark size={14} /> {savedSlugs.has(scheme.slug) ? (isKn ? 'ಉಳಿಸಲಾಗಿದೆ' : 'Saved') : (isKn ? 'ಉಳಿಸಿ' : 'Save')}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {schemesData.schemes.length === 0 && (
                <div className="empty-box">{isKn ? 'ಯಾವುದೇ ಯೋಜನೆ ಕಂಡುಬಂದಿಲ್ಲ.' : 'No schemes matched your filters. Try clearing keywords or switching scope.'}</div>
              )}

              {schemesData.totalPages > 1 && (
                <div className="pagination-row">
                  <button
                    type="button"
                    className="secondary-btn btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <span>Page {schemesData.page} of {schemesData.totalPages}</span>
                  <button
                    type="button"
                    className="secondary-btn btn-sm"
                    disabled={page >= schemesData.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {tab === 'matcher' && (
        <div className="two-pane-layout">
          <form className="card-panel stack-form" onSubmit={runMatcher}>
            <h2>{isKn ? 'ನಿಮ್ಮ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ' : 'Citizen Eligibility Profile'}</h2>
            <p className="muted-sm">
              {isKn
                ? 'ಡೇಟಾಸೆಟ್‌ನ ಅರ್ಹತಾ ನಿಯಮಗಳೊಂದಿಗೆ ಹೋಲಿಸಿ ತೋರಿಸುತ್ತದೆ.'
                : 'Compares your profile against Karnataka & Central scheme criteria in the dataset.'}
            </p>

            <div className="two-col-grid">
              <label className="form-field">
                <span>{isKn ? 'ವಯಸ್ಸು' : 'Age (Years)'}</span>
                <input
                  type="number"
                  min={0}
                  max={110}
                  value={matcherForm.age}
                  onChange={(e) => setMatcherForm({ ...matcherForm, age: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>{isKn ? 'ರಾಜ್ಯ' : 'State'}</span>
                <input
                  type="text"
                  value={matcherForm.state}
                  onChange={(e) => setMatcherForm({ ...matcherForm, state: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>{isKn ? 'ವೃತ್ತಿ / ವರ್ಗ' : 'Occupation / Role'}</span>
                <select
                  value={matcherForm.occupation}
                  onChange={(e) => setMatcherForm({ ...matcherForm, occupation: e.target.value })}
                >
                  <option value="Farmer">Farmer / Cultivator</option>
                  <option value="Student">Student</option>
                  <option value="Weaver">Weaver / Handloom</option>
                  <option value="Artisan">Artisan / Craftsperson</option>
                  <option value="Unemployed Youth">Unemployed Youth</option>
                  <option value="Small Business">Small Business / Entrepreneur</option>
                  <option value="Labourer">Worker / Labourer</option>
                  <option value="Homemaker">Women / Homemaker</option>
                </select>
              </label>

              <label className="form-field">
                <span>{isKn ? 'ವಾರ್ಷಿಕ ಆದಾಯ (₹)' : 'Annual Family Income (₹)'}</span>
                <input
                  type="number"
                  min={0}
                  value={matcherForm.annualIncome}
                  onChange={(e) => setMatcherForm({ ...matcherForm, annualIncome: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>{isKn ? 'ಸಾಮಾಜಿಕ ವರ್ಗ' : 'Social Category'}</span>
                <select
                  value={matcherForm.socialCategory}
                  onChange={(e) => setMatcherForm({ ...matcherForm, socialCategory: e.target.value })}
                >
                  <option value="General">General</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                  <option value="OBC">OBC</option>
                  <option value="Minority">Minority</option>
                </select>
              </label>

              <label className="form-field">
                <span>{isKn ? 'ಲಿಂಗ' : 'Gender'}</span>
                <select
                  value={matcherForm.gender}
                  onChange={(e) => setMatcherForm({ ...matcherForm, gender: e.target.value })}
                >
                  <option value="Any">Prefer not to say / Any</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
              </label>
            </div>

            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={matcherForm.isBpl}
                onChange={(e) => setMatcherForm({ ...matcherForm, isBpl: e.target.checked })}
              />
              <span>{isKn ? 'BPL / ಅಂತ್ಯೋದಯ ರೇಷನ್ ಕಾರ್ಡ್ ಹೊಂದಿದ್ದೇನೆ' : 'Household holds BPL / Antyodaya Ration Card'}</span>
            </label>

            <label className="form-field">
              <span>{isKn ? 'ಹೆಚ್ಚುವರಿ ಕೀವರ್ಡ್ (ಐಚ್ಛಿಕ)' : 'Additional Keyword (Optional)'}</span>
              <input
                type="text"
                placeholder="e.g., tractor, hostel, pension, taxi"
                value={matcherForm.keyword}
                onChange={(e) => setMatcherForm({ ...matcherForm, keyword: e.target.value })}
              />
            </label>

            <button type="submit" className="primary-btn full-width" disabled={matching}>
              {matching ? <LoaderCircle className="spin" size={18} /> : <Filter size={18} />}
              {isKn ? 'ಹೊಂದಾಣಿಕೆ ಪರಿಶೀಲಿಸಿ' : 'Find Indicative Scheme Matches'}
            </button>
          </form>

          <section className="card-panel">
            {!matchResult ? (
              <div className="empty-box">
                <Sparkles size={32} />
                <h3>{isKn ? 'ಅರ್ಹತಾ ವಿಶ್ಲೇಷಣೆ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ' : 'Eligibility Comparison Results'}</h3>
                <p>
                  {isKn
                    ? 'ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಸಲ್ಲಿಸಿ—ಪ್ರತಿ ಯೋಜನೆ ಏಕೆ ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತದೆ ಅಥವಾ ಪರಿಶೀಲಿಸಬೇಕು ಎಂಬ ಕಾರಣಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತದೆ.'
                    : 'Submit your details to see transparent reasons why each scheme may match or require further checking.'}
                </p>
              </div>
            ) : (
              <div>
                <div className="alert-warning">
                  <strong>{matchResult.totalMatches} indicative matches found.</strong> {matchResult.disclaimer}
                </div>

                <div className="stack-list">
                  {matchResult.results.map((item) => (
                    <article className="match-card" key={item.slug}>
                      <div className="card-top-badges">
                        <span className="badge badge-scope">{item.matchLevel}</span>
                        <VerificationBadge status={item.verificationStatus} />
                      </div>
                      <h3>{item.name}</h3>
                      <p className="card-meta">{item.scope} • {item.jurisdiction}</p>

                      {item.reasonsMatched.length > 0 && (
                        <ul className="reason-list good">
                          {item.reasonsMatched.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      )}
                      {item.exclusionsFound.length > 0 && (
                        <ul className="reason-list warn">
                          {item.exclusionsFound.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      )}
                      {item.reasonsToCheck.length > 0 && (
                        <ul className="reason-list neutral">
                          {item.reasonsToCheck.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      )}

                      <div className="card-footer-actions">
                        <button type="button" className="primary-btn btn-sm" onClick={() => setSelectedScheme(item)}>
                          {isKn ? 'ಪೂರ್ಣ ವಿವರ' : 'Full Details'}
                        </button>
                        {(item.officialLink || item.myschemeUrl) && (
                          <a
                            href={item.officialLink || item.myschemeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="secondary-btn btn-sm"
                          >
                            Official Link <ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'saved' && (
        <section className="card-panel">
          {!user ? (
            <div className="empty-box">
              <p>{isKn ? 'ಉಳಿಸಿದ ಯೋಜನೆಗಳನ್ನು ನೋಡಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಆಗಿ.' : 'Sign in to view your saved government schemes across devices.'}</p>
              <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>
                {isKn ? 'ಲಾಗಿನ್ ಮಾಡಿ' : 'Sign In'}
              </button>
            </div>
          ) : savedList.length === 0 ? (
            <div className="empty-box">{isKn ? 'ಇನ್ನೂ ಯಾವುದೇ ಯೋಜನೆಯನ್ನು ಉಳಿಸಲಾಗಿಲ್ಲ.' : 'You have not saved any schemes yet. Click Save on any scheme card.'}</div>
          ) : (
            <div className="stack-list">
              {savedList.map((s) => (
                <div className="match-card" key={s.id}>
                  <h3>{s.scheme_name}</h3>
                  <p className="card-meta">{s.level} • {s.category}</p>
                  {s.official_url && (
                    <a href={s.official_url} target="_blank" rel="noreferrer" className="secondary-btn btn-sm inline-btn">
                      Official Portal <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Scheme Detail Modal */}
      {selectedScheme && (
        <div className="modal-backdrop" onClick={() => setSelectedScheme(null)}>
          <section className="module-modal wide-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedScheme(null)} aria-label="Close">
              <X size={20} />
            </button>

            <div className="card-top-badges">
              <span className="badge badge-scope">{selectedScheme.scope}</span>
              <VerificationBadge status={selectedScheme.verificationStatus} />
            </div>

            <h2>{selectedScheme.name}</h2>
            <p className="card-meta">
              {selectedScheme.jurisdiction} • {selectedScheme.applicationMode}
            </p>

            <div className="alert-warning">
              <strong>Verification Note:</strong> {selectedScheme.verificationNotes}
            </div>

            <div className="detail-scroll">
              <div className="detail-block">
                <h4>Description</h4>
                <p>{selectedScheme.description || 'Not provided in dataset.'}</p>
              </div>
              <div className="detail-block">
                <h4>Eligibility Criteria</h4>
                <p>{selectedScheme.eligibility || 'Check official portal.'}</p>
              </div>
              {selectedScheme.exclusions && (
                <div className="detail-block">
                  <h4>Exclusions / Ineligibility</h4>
                  <p>{selectedScheme.exclusions}</p>
                </div>
              )}
              <div className="detail-block">
                <h4>Benefits</h4>
                <p>{selectedScheme.benefits || 'Check official portal.'}</p>
              </div>
              <div className="detail-block">
                <h4>Documents Required</h4>
                <p>{selectedScheme.documentsRequired || 'Refer to official guidelines.'}</p>
              </div>
              <div className="detail-block">
                <h4>Application Process</h4>
                <p>{selectedScheme.applicationProcess || 'Refer to official portal.'}</p>
              </div>
            </div>

            <div className="card-footer-actions">
              {selectedScheme.officialLink && (
                <a href={selectedScheme.officialLink} target="_blank" rel="noreferrer" className="primary-btn">
                  Open Official Portal <ExternalLink size={15} />
                </a>
              )}
              {selectedScheme.myschemeUrl && selectedScheme.myschemeUrl !== selectedScheme.officialLink && (
                <a href={selectedScheme.myschemeUrl} target="_blank" rel="noreferrer" className="secondary-btn">
                  MyScheme Reference <ExternalLink size={15} />
                </a>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
