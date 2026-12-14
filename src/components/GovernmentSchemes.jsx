import { useEffect, useState } from 'react';
import {
  ArrowLeft, Landmark, Search, Filter, CheckCircle2, AlertTriangle,
  Clock, ExternalLink, Bookmark, Sparkles, LoaderCircle, X, ShieldAlert
} from 'lucide-react';
import { apiGet, apiPost, isMissingTableError } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

function VerificationBadge({ status, t }) {
  if (status === 'Verified from official source') {
    return (
      <span className="badge badge-verified">
        <CheckCircle2 size={13} /> {t('schemes.statusVerified')}
      </span>
    );
  }
  if (status === 'Historical or outdated record') {
    return (
      <span className="badge badge-danger">
        <Clock size={13} /> {t('schemes.statusHistorical')}
      </span>
    );
  }
  return (
    <span className="badge badge-warning">
      <AlertTriangle size={13} /> {t('schemes.statusNeedsVerification')}
    </span>
  );
}

const OCCUPATION_KEYS = [
  'Farmer',
  'Student',
  'Weaver',
  'Artisan',
  'Unemployed Youth',
  'Small Business',
  'Labourer',
  'Homemaker',
];

const SOCIAL_CAT_KEYS = ['General', 'SC', 'ST', 'OBC', 'Minority'];
const GENDER_KEYS = ['Any', 'Female', 'Male'];

export default function GovernmentSchemes({ onBack, onRequireAuth }) {
  const { user } = useAuth();
  const { t } = useLanguage();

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
        setSaveNotice(isMissingTableError(err) ? t('schemes.migrationWarn') : err.message);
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
        setSaveNotice(isMissingTableError(err) ? t('schemes.migrationWarn') : err.message);
        return;
      }
      const next = new Set(savedSlugs);
      next.add(slug);
      setSavedSlugs(next);
      if (data) setSavedList((prev) => [data, ...prev]);
      setSaveNotice(t('schemes.savedSuccess'));
    }
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>
        <span className="farming-tag">
          <Landmark size={15} />{' '}
          {meta ? t('schemes.tagCount', { total: meta.total.toLocaleString() }) : t('schemes.tagFallback')}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon orange big-icon">
          <Landmark size={32} />
        </span>
        <p className="eyebrow">{t('schemes.eyebrow')}</p>
        <h1>{t('schemes.title')}</h1>
        <p>{t('schemes.sub')}</p>
      </section>

      <div className="disclaimer-banner">
        <ShieldAlert size={18} />
        <div>
          <strong>{t('schemes.noticeTitle')}</strong> {t('schemes.noticeBody')}
        </div>
      </div>

      <div className="tab-pills center-tabs">
        <button
          type="button"
          className={tab === 'browse' ? 'tab-pill active' : 'tab-pill'}
          onClick={() => setTab('browse')}
        >
          <Search size={16} /> {t('schemes.tabBrowse')}
        </button>
        <button
          type="button"
          className={tab === 'matcher' ? 'tab-pill active' : 'tab-pill'}
          onClick={() => setTab('matcher')}
        >
          <Sparkles size={16} /> {t('schemes.tabMatcher')}
        </button>
        <button
          type="button"
          className={tab === 'saved' ? 'tab-pill active' : 'tab-pill'}
          onClick={() => setTab('saved')}
        >
          <Bookmark size={16} /> {t('schemes.tabSaved', { count: savedList.length })}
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
                placeholder={t('schemes.searchPh')}
              />
            </label>

            <div className="filter-selects">
              <select value={scope} onChange={(e) => { setScope(e.target.value); setPage(1); }}>
                <option value="karnataka_and_central">{t('schemes.scopeKarnatakaCentral')}</option>
                <option value="karnataka">{t('schemes.scopeKarnataka')}</option>
                <option value="central">{t('schemes.scopeCentral')}</option>
                <option value="all">{t('schemes.scopeAll')}</option>
              </select>

              <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
                <option value="">{t('allCategories')}</option>
                {(meta?.categories || []).map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <select
                value={verificationStatus}
                onChange={(e) => { setVerificationStatus(e.target.value); setPage(1); }}
              >
                <option value="">{t('schemes.allVerification')}</option>
                <option value="Verified from official source">{t('schemes.statusVerified')}</option>
                <option value="Needs verification">{t('schemes.statusNeedsVerification')}</option>
                <option value="Historical or outdated record">{t('schemes.statusHistorical')}</option>
              </select>
            </div>
          </section>

          {error && <div className="alert-error">{error}</div>}

          {loading ? (
            <div className="center-state">
              <LoaderCircle className="spin" size={24} /> {t('schemes.loadingText')}
            </div>
          ) : (
            <>
              <p className="results-count">
                {t('schemes.showingCount', { shown: schemesData.schemes.length, total: schemesData.total })}
              </p>

              <div className="cards-grid">
                {schemesData.schemes.map((scheme) => (
                  <article className="data-card" key={scheme.slug}>
                    <div className="card-top-badges">
                      <span className="badge badge-scope">{scheme.scope}</span>
                      <VerificationBadge status={scheme.verificationStatus} t={t} />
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
                        {t('viewDetails')}
                      </button>
                      <button
                        type="button"
                        className="secondary-btn btn-sm"
                        onClick={() => toggleSaveScheme(scheme)}
                      >
                        <Bookmark size={14} /> {savedSlugs.has(scheme.slug) ? t('savedBtn') : t('saveBtn')}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {schemesData.schemes.length === 0 && (
                <div className="empty-box">{t('schemes.emptyText')}</div>
              )}

              {schemesData.totalPages > 1 && (
                <div className="pagination-row">
                  <button
                    type="button"
                    className="secondary-btn btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    {t('previous')}
                  </button>
                  <span>{t('pageOf', { page: schemesData.page, totalPages: schemesData.totalPages })}</span>
                  <button
                    type="button"
                    className="secondary-btn btn-sm"
                    disabled={page >= schemesData.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    {t('next')}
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
            <h2>{t('schemes.matcherTitle')}</h2>
            <p className="muted-sm">{t('schemes.matcherSub')}</p>

            <div className="two-col-grid">
              <label className="form-field">
                <span>{t('schemes.ageLabel')}</span>
                <input
                  type="number"
                  min={0}
                  max={110}
                  value={matcherForm.age}
                  onChange={(e) => setMatcherForm({ ...matcherForm, age: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>{t('schemes.stateLabel')}</span>
                <input
                  type="text"
                  value={matcherForm.state}
                  onChange={(e) => setMatcherForm({ ...matcherForm, state: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>{t('schemes.occupationLabel')}</span>
                <select
                  value={matcherForm.occupation}
                  onChange={(e) => setMatcherForm({ ...matcherForm, occupation: e.target.value })}
                >
                  {OCCUPATION_KEYS.map((occ) => (
                    <option key={occ} value={occ}>
                      {t(`schemes.occupations.${occ}`)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>{t('schemes.incomeLabel')}</span>
                <input
                  type="number"
                  min={0}
                  value={matcherForm.annualIncome}
                  onChange={(e) => setMatcherForm({ ...matcherForm, annualIncome: e.target.value })}
                />
              </label>

              <label className="form-field">
                <span>{t('schemes.socialCatLabel')}</span>
                <select
                  value={matcherForm.socialCategory}
                  onChange={(e) => setMatcherForm({ ...matcherForm, socialCategory: e.target.value })}
                >
                  {SOCIAL_CAT_KEYS.map((sc) => (
                    <option key={sc} value={sc}>
                      {t(`schemes.socialCategories.${sc}`)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field">
                <span>{t('schemes.genderLabel')}</span>
                <select
                  value={matcherForm.gender}
                  onChange={(e) => setMatcherForm({ ...matcherForm, gender: e.target.value })}
                >
                  {GENDER_KEYS.map((g) => (
                    <option key={g} value={g}>
                      {t(`schemes.genders.${g}`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={matcherForm.isBpl}
                onChange={(e) => setMatcherForm({ ...matcherForm, isBpl: e.target.checked })}
              />
              <span>{t('schemes.bplLabel')}</span>
            </label>

            <label className="form-field">
              <span>{t('schemes.keywordLabel')}</span>
              <input
                type="text"
                placeholder={t('schemes.keywordPh')}
                value={matcherForm.keyword}
                onChange={(e) => setMatcherForm({ ...matcherForm, keyword: e.target.value })}
              />
            </label>

            <button type="submit" className="primary-btn full-width" disabled={matching}>
              {matching ? <LoaderCircle className="spin" size={18} /> : <Filter size={18} />}
              {t('schemes.findMatchesBtn')}
            </button>
          </form>

          <section className="card-panel">
            {!matchResult ? (
              <div className="empty-box">
                <Sparkles size={32} />
                <h3>{t('schemes.matcherEmptyTitle')}</h3>
                <p>{t('schemes.matcherEmptyDesc')}</p>
              </div>
            ) : (
              <div>
                <div className="alert-warning">
                  <strong>{t('schemes.matchesFound', { count: matchResult.totalMatches })}</strong>{' '}
                  {matchResult.disclaimer}
                </div>

                <div className="stack-list">
                  {matchResult.results.map((item) => (
                    <article className="match-card" key={item.slug}>
                      <div className="card-top-badges">
                        <span className="badge badge-scope">{item.matchLevel}</span>
                        <VerificationBadge status={item.verificationStatus} t={t} />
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
                          {t('schemes.fullDetails')}
                        </button>
                        {(item.officialLink || item.myschemeUrl) && (
                          <a
                            href={item.officialLink || item.myschemeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="secondary-btn btn-sm"
                          >
                            {t('officialLink')} <ExternalLink size={13} />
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
              <p>{t('schemes.savedSignIn')}</p>
              <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>
                {t('signInRequiredBtn')}
              </button>
            </div>
          ) : savedList.length === 0 ? (
            <div className="empty-box">{t('schemes.savedEmpty')}</div>
          ) : (
            <div className="stack-list">
              {savedList.map((s) => (
                <div className="match-card" key={s.id}>
                  <h3>{s.scheme_name}</h3>
                  <p className="card-meta">{s.level} • {s.category}</p>
                  {s.official_url && (
                    <a href={s.official_url} target="_blank" rel="noreferrer" className="secondary-btn btn-sm inline-btn">
                      {t('officialPortal')} <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {selectedScheme && (
        <div className="modal-backdrop" onClick={() => setSelectedScheme(null)}>
          <section className="module-modal wide-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setSelectedScheme(null)} aria-label={t('close')}>
              <X size={20} />
            </button>

            <div className="card-top-badges">
              <span className="badge badge-scope">{selectedScheme.scope}</span>
              <VerificationBadge status={selectedScheme.verificationStatus} t={t} />
            </div>

            <h2>{selectedScheme.name}</h2>
            <p className="card-meta">
              {selectedScheme.jurisdiction} • {selectedScheme.applicationMode}
            </p>

            <div className="alert-warning">
              <strong>{t('schemes.verificationNoteLabel')}</strong> {selectedScheme.verificationNotes}
            </div>

            <div className="detail-scroll">
              <div className="detail-block">
                <h4>{t('schemes.detailDesc')}</h4>
                <p>{selectedScheme.description || t('schemes.notProvided')}</p>
              </div>
              <div className="detail-block">
                <h4>{t('schemes.detailEligibility')}</h4>
                <p>{selectedScheme.eligibility || t('schemes.checkPortal')}</p>
              </div>
              {selectedScheme.exclusions && (
                <div className="detail-block">
                  <h4>{t('schemes.detailExclusions')}</h4>
                  <p>{selectedScheme.exclusions}</p>
                </div>
              )}
              <div className="detail-block">
                <h4>{t('schemes.detailBenefits')}</h4>
                <p>{selectedScheme.benefits || t('schemes.checkPortal')}</p>
              </div>
              <div className="detail-block">
                <h4>{t('schemes.detailDocs')}</h4>
                <p>{selectedScheme.documentsRequired || t('schemes.referGuidelines')}</p>
              </div>
              <div className="detail-block">
                <h4>{t('schemes.detailProcess')}</h4>
                <p>{selectedScheme.applicationProcess || t('schemes.referPortal')}</p>
              </div>
            </div>

            <div className="card-footer-actions">
              {selectedScheme.officialLink && (
                <a href={selectedScheme.officialLink} target="_blank" rel="noreferrer" className="primary-btn">
                  {t('schemes.openOfficialPortal')} <ExternalLink size={15} />
                </a>
              )}
              {selectedScheme.myschemeUrl && selectedScheme.myschemeUrl !== selectedScheme.officialLink && (
                <a href={selectedScheme.myschemeUrl} target="_blank" rel="noreferrer" className="secondary-btn">
                  {t('schemes.mySchemeRef')} <ExternalLink size={15} />
                </a>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
