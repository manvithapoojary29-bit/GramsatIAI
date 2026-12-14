import { useEffect, useState } from 'react';
import {
  ArrowLeft, MessageSquareWarning, Sparkles, Search, CheckCircle2,
  AlertTriangle, LoaderCircle, FileCheck2, Lock, BarChart3
} from 'lucide-react';
import { apiGet, apiPost, isMissingTableError } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, formatDistrict } from '../i18n';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  'Water Supply',
  'Roads',
  'Electricity',
  'Sanitation',
  'Agriculture',
  'Healthcare',
  'Education',
  'Other',
];

function generateReferenceNumber() {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const year = new Date().getFullYear();
  return `GS-${year}-${rand}`;
}

export default function Complaints({ onBack, onRequireAuth }) {
  const { user, profile } = useAuth();
  const { language, t } = useLanguage();

  const [tab, setTab] = useState('register');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [complaintLang, setComplaintLang] = useState(language);
  const [category, setCategory] = useState('Water Supply');
  const [district, setDistrict] = useState(profile?.district || 'MYSORE');
  const [village, setVillage] = useState(profile?.village || '');
  const [taluk, setTaluk] = useState('');
  const [locationDetails, setLocationDetails] = useState('');

  const [aiPrediction, setAiPrediction] = useState(null);
  const [classifying, setClassifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  const [trackRef, setTrackRef] = useState('');
  const [tracked, setTracked] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [trackError, setTrackError] = useState('');

  const [myComplaints, setMyComplaints] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [schemaNotice, setSchemaNotice] = useState('');

  useEffect(() => {
    setComplaintLang(language);
  }, [language]);

  useEffect(() => {
    apiGet('/api/complaints/model-info').then(setModelInfo).catch(() => {});
    supabase.rpc('get_complaint_analytics').then(({ data, error }) => {
      if (!error && data) setAnalytics(data);
    });
  }, []);

  useEffect(() => {
    if (!user) {
      setMyComplaints([]);
      return;
    }
    supabase
      .from('complaints')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          if (isMissingTableError(error)) {
            setSchemaNotice(t('complaints.migrationMissing'));
          }
          return;
        }
        setSchemaNotice('');
        setMyComplaints(data || []);
      });
  }, [user, submittedRef, t]);

  function translateCategory(cat) {
    return t(`complaints.categories.${cat}`) || cat;
  }

  function translateStatus(st) {
    return t(`complaints.statuses.${st}`) || st;
  }

  async function handleClassify() {
    const combined = `${title} ${description}`.trim();
    if (combined.length < 4) {
      setSubmitError(t('complaints.minCharsClassify'));
      return;
    }
    setSubmitError('');
    setClassifying(true);
    try {
      const data = await apiPost('/api/complaints/classify', { text: combined });
      setAiPrediction(data);
      setCategory(data.predicted_category);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setClassifying(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setSubmittedRef('');

    if (!user) {
      onRequireAuth?.();
      return;
    }
    if (title.trim().length < 4 || description.trim().length < 10) {
      setSubmitError(t('complaints.minCharsSubmit'));
      return;
    }

    setSubmitting(true);
    try {
      let pred = aiPrediction;
      if (!pred) {
        try {
          pred = await apiPost('/api/complaints/classify', { text: `${title} ${description}` });
          setAiPrediction(pred);
        } catch {
          pred = null;
        }
      }

      const refNo = generateReferenceNumber();
      const predictedCategory = pred?.predicted_category || category;
      const categoryCorrected = Boolean(pred && category !== predictedCategory);

      const { data: inserted, error: insertErr } = await supabase
        .from('complaints')
        .insert({
          reference_number: refNo,
          user_id: user.id,
          title: title.trim(),
          description: description.trim(),
          language: complaintLang,
          predicted_category: predictedCategory,
          predicted_confidence: pred?.confidence || 0,
          category,
          category_corrected: categoryCorrected,
          village: village.trim(),
          taluk: taluk.trim(),
          district,
          location_details: locationDetails.trim(),
          status: 'Submitted',
        })
        .select('*')
        .single();

      if (insertErr) {
        if (isMissingTableError(insertErr)) {
          throw new Error(t('complaints.migrationMissing'));
        }
        throw insertErr;
      }

      await supabase.from('complaint_status_history').insert({
        complaint_id: inserted.id,
        old_status: null,
        new_status: 'Submitted',
        note: 'Complaint registered by citizen.',
        changed_by: user.id,
      });

      setSubmittedRef(refNo);
      setTitle('');
      setDescription('');
      setLocationDetails('');
      setAiPrediction(null);

      supabase.rpc('get_complaint_analytics').then(({ data }) => {
        if (data) setAnalytics(data);
      });
    } catch (err) {
      setSubmitError(err.message || t('complaints.submitFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTrack(e) {
    e.preventDefault();
    setTrackError('');
    setTracked(null);
    if (!trackRef.trim()) return;

    setTracking(true);
    try {
      const { data, error } = await supabase.rpc('track_complaint_status', {
        ref_no: trackRef.trim(),
      });
      if (error) {
        if (isMissingTableError(error)) {
          throw new Error(t('complaints.trackingRpcMissing'));
        }
        throw error;
      }
      if (!data) {
        setTrackError(t('complaints.trackNotFound'));
      } else {
        setTracked(data);
      }
    } catch (err) {
      setTrackError(err.message);
    } finally {
      setTracking(false);
    }
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>
        <span className="farming-tag">
          <Lock size={15} /> {t('complaints.tag')}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon blue big-icon">
          <MessageSquareWarning size={32} />
        </span>
        <p className="eyebrow">{t('complaints.eyebrow')}</p>
        <h1>{t('complaints.title')}</h1>
        <p>{t('complaints.sub')}</p>
      </section>

      <div className="disclaimer-banner">
        <AlertTriangle size={18} />
        <div>
          <strong>{t('complaints.noticeTitle')}</strong>{' '}
          {language === 'en' && modelInfo?.note ? modelInfo.note : t('complaints.noticeDefault')}
        </div>
      </div>

      {schemaNotice && <div className="alert-warning center-alert">{schemaNotice}</div>}

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'register' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('register')}>
          <FileCheck2 size={16} /> {t('complaints.tabRegister')}
        </button>
        <button type="button" className={tab === 'track' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('track')}>
          <Search size={16} /> {t('complaints.tabTrack')}
        </button>
        <button type="button" className={tab === 'analytics' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('analytics')}>
          <BarChart3 size={16} /> {t('complaints.tabAnalytics')}
        </button>
      </div>

      {tab === 'register' && (
        <div className="two-pane-layout">
          <form className="card-panel stack-form" onSubmit={handleSubmit}>
            <h2>{t('complaints.formTitle')}</h2>

            {!user && (
              <div className="alert-warning">
                {t('complaints.signInWarn')}{' '}
                <button type="button" className="link-inline-btn" onClick={() => onRequireAuth?.()}>
                  {t('complaints.signInNow')}
                </button>
              </div>
            )}

            <div className="two-col-grid">
              <label className="form-field">
                <span>{t('complaints.complaintLangLabel')}</span>
                <select value={complaintLang} onChange={(e) => setComplaintLang(e.target.value)}>
                  <option value="en">English</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </label>

              <label className="form-field">
                <span>{t('complaints.districtLabel')}</span>
                <select value={district} onChange={(e) => setDistrict(e.target.value)}>
                  {KARNATAKA_DISTRICTS_LIST.map((d) => (
                    <option key={d} value={d}>{formatDistrict(d, language)}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="form-field">
              <span>{t('complaints.titleLabel')}</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={complaintLang === 'kn' ? t('complaints.titlePhKn') : t('complaints.titlePhEn')}
                required
              />
            </label>

            <label className="form-field">
              <span>{t('complaints.descLabel')}</span>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={complaintLang === 'kn' ? t('complaints.descPhKn') : t('complaints.descPhEn')}
                required
              />
            </label>

            <div className="ai-classify-box">
              <div className="ai-classify-row">
                <button type="button" className="secondary-btn" onClick={handleClassify} disabled={classifying}>
                  {classifying ? <LoaderCircle className="spin" size={16} /> : <Sparkles size={16} />}
                  {t('complaints.autoClassifyBtn')}
                </button>
                <span className="muted-sm">{t('complaints.classifyHint')}</span>
              </div>

              {aiPrediction && (
                <div className="prediction-mini">
                  <strong>
                    {t('complaints.predictedLine', {
                      category: translateCategory(aiPrediction.predicted_category),
                      confidence: aiPrediction.confidence,
                    })}
                  </strong>
                  <small>{aiPrediction.prototype_notice}</small>
                </div>
              )}
            </div>

            <label className="form-field">
              <span>{t('complaints.categoryLabel')}</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{translateCategory(c)}</option>
                ))}
              </select>
            </label>

            <div className="two-col-grid">
              <label className="form-field">
                <span>{t('complaints.villageLabel')}</span>
                <input
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder={t('complaints.villagePh')}
                  required
                />
              </label>

              <label className="form-field">
                <span>{t('complaints.talukLabel')}</span>
                <input
                  type="text"
                  value={taluk}
                  onChange={(e) => setTaluk(e.target.value)}
                  placeholder={t('complaints.talukPh')}
                />
              </label>
            </div>

            <label className="form-field">
              <span>{t('complaints.landmarkLabel')}</span>
              <input
                type="text"
                value={locationDetails}
                onChange={(e) => setLocationDetails(e.target.value)}
                placeholder={t('complaints.landmarkPh')}
              />
            </label>

            {submitError && <div className="alert-error">{submitError}</div>}

            {submittedRef && (
              <div className="alert-success">
                <CheckCircle2 size={18} />
                <div>
                  <strong>{t('complaints.registeredTitle')}</strong>{' '}
                  {t('complaints.registeredMsg', { ref: submittedRef })}
                </div>
              </div>
            )}

            <button type="submit" className="primary-btn full-width" disabled={submitting}>
              {submitting ? <LoaderCircle className="spin" size={18} /> : <FileCheck2 size={18} />}
              {t('complaints.submitBtn')}
            </button>
          </form>

          <section className="card-panel">
            <h2>{t('complaints.myComplaintsTitle')}</h2>
            {!user ? (
              <div className="empty-box">
                <Lock size={28} />
                <p>{t('complaints.myComplaintsSignIn')}</p>
              </div>
            ) : myComplaints.length === 0 ? (
              <div className="empty-box">
                <p>{t('complaints.myComplaintsEmpty')}</p>
              </div>
            ) : (
              <div className="stack-list">
                {myComplaints.map((c) => (
                  <article className="match-card" key={c.id}>
                    <div className="card-top-badges">
                      <code>{c.reference_number}</code>
                      <span className={`badge status-${c.status.toLowerCase().replace(/\s+/g, '-')}`}>
                        {translateStatus(c.status)}
                      </span>
                    </div>
                    <h3>{c.title}</h3>
                    <p className="card-meta">
                      {translateCategory(c.category)} • {c.village}, {formatDistrict(c.district, language)}
                    </p>
                    <p className="card-excerpt">{c.description}</p>
                    {c.admin_notes && (
                      <p className="admin-note-line">
                        <strong>{t('complaints.officialNote')}</strong> {c.admin_notes}
                      </p>
                    )}
                    <small className="muted-sm">
                      {t('complaints.submittedOn', { date: new Date(c.created_at).toLocaleDateString() })}
                    </small>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'track' && (
        <section className="card-panel narrow-panel">
          <h2>{t('complaints.trackTitle')}</h2>
          <p className="muted-sm">{t('complaints.trackPrivacy')}</p>

          <form className="inline-search-form" onSubmit={handleTrack}>
            <input
              type="text"
              value={trackRef}
              onChange={(e) => setTrackRef(e.target.value)}
              placeholder={t('complaints.trackPh')}
              required
            />
            <button type="submit" className="primary-btn" disabled={tracking}>
              {tracking ? <LoaderCircle className="spin" size={17} /> : <Search size={17} />}
              {t('complaints.trackBtn')}
            </button>
          </form>

          {trackError && <div className="alert-error">{trackError}</div>}

          {tracked && (
            <div className="tracked-card">
              <div className="card-top-badges">
                <code>{tracked.reference_number}</code>
                <span className={`badge status-${tracked.status.toLowerCase().replace(/\s+/g, '-')}`}>
                  {translateStatus(tracked.status)}
                </span>
              </div>
              <h3>{tracked.title}</h3>
              <p className="card-meta">
                {translateCategory(tracked.category)} • {formatDistrict(tracked.district, language)}
              </p>
              {tracked.admin_notes && (
                <div className="alert-success">
                  <strong>{t('complaints.deptNote')}</strong> {tracked.admin_notes}
                </div>
              )}

              <h4>{t('complaints.statusHistory')}</h4>
              <ul className="timeline-list">
                {(tracked.history || []).map((h, idx) => (
                  <li key={idx}>
                    <strong>{translateStatus(h.new_status)}</strong> — {h.note || t('complaints.statusUpdatedDefault')}{' '}
                    <small>({new Date(h.created_at).toLocaleString()})</small>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {tab === 'analytics' && (
        <section className="card-panel">
          <h2>{t('complaints.analyticsTitle')}</h2>
          <p className="muted-sm">{t('complaints.analyticsSub')}</p>

          <div className="stats-grid-4">
            <div className="stat-box">
              <small>{t('complaints.totalLive')}</small>
              <strong>{analytics?.total ?? 0}</strong>
            </div>
            <div className="stat-box">
              <small>{t('complaints.resolvedLabel')}</small>
              <strong>{analytics?.by_status?.Resolved ?? 0}</strong>
            </div>
            <div className="stat-box">
              <small>{t('complaints.trainingRows')}</small>
              <strong>{t('complaints.syntheticTag', { count: modelInfo?.training_records ?? 1000 })}</strong>
            </div>
            <div className="stat-box">
              <small>{t('complaints.cvLabel')}</small>
              <strong>{modelInfo?.synthetic_5fold_cv_accuracy ? `${modelInfo.synthetic_5fold_cv_accuracy}%` : '—'}</strong>
            </div>
          </div>

          {analytics && (
            <div className="two-col-grid analytics-lists">
              <div className="detail-block">
                <h4>{t('complaints.byStatus')}</h4>
                {Object.keys(analytics.by_status || {}).length === 0 ? (
                  <p className="muted-sm">{t('complaints.noLiveYet')}</p>
                ) : (
                  Object.entries(analytics.by_status).map(([st, cnt]) => (
                    <div className="bar-stat-row" key={st}>
                      <span>{translateStatus(st)}</span>
                      <strong>{cnt}</strong>
                    </div>
                  ))
                )}
              </div>
              <div className="detail-block">
                <h4>{t('complaints.byCategory')}</h4>
                {Object.keys(analytics.by_category || {}).length === 0 ? (
                  <p className="muted-sm">{t('complaints.noCategoryCounts')}</p>
                ) : (
                  Object.entries(analytics.by_category).map(([cat, cnt]) => (
                    <div className="bar-stat-row" key={cat}>
                      <span>{translateCategory(cat)}</span>
                      <strong>{cnt}</strong>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
