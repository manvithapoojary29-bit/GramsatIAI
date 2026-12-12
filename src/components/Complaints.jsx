import { useEffect, useState } from 'react';
import {
  ArrowLeft, MessageSquareWarning, Sparkles, Search, CheckCircle2,
  AlertTriangle, LoaderCircle, FileCheck2, Lock, BarChart3
} from 'lucide-react';
import { apiGet, apiPost, isMissingTableError } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, pickLang } from '../utils/i18n';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const UI = {
  en: {
    back: 'Back to Dashboard',
    tag: 'PRIVATE RLS + PROTOTYPE ML CLASSIFIER',
    eyebrow: 'COMPLAINTS & GRIEVANCES',
    title: 'Register & Track Citizen Grievances',
    sub: 'Submit village issues in English, Kannada, or Hindi, confirm the prototype AI category suggestion, and track resolution privately.',
    tabRegister: 'Register Complaint',
    tabTrack: 'Track by Reference ID',
    tabAnalytics: 'Anonymous Analytics',
    formTitle: 'Complaint Registration Form',
    submitBtn: 'Submit Private Complaint',
  },
  kn: {
    back: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    tag: 'ಖಾಸಗಿ ನಾಗರಿಕ ದೂರು ವ್ಯವಸ್ಥೆ',
    eyebrow: 'ದೂರುಗಳು ಮತ್ತು ಕುಂದುಕೊರತೆಗಳು',
    title: 'ಗ್ರಾಮದ ಸಮಸ್ಯೆಯನ್ನು ದಾಖಲಿಸಿ ಮತ್ತು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    sub: 'ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಹಿಂದಿಯಲ್ಲಿ ದೂರು ದಾಖಲಿಸಿ. AI ವರ್ಗೀಕರಣ ಸಹಾಯ ಮತ್ತು ಗೌಪ್ಯ ಟ್ರ್ಯಾಕಿಂಗ್ ಸಂಖ್ಯೆ ಪಡೆಯಿರಿ.',
    tabRegister: 'ಹೊಸ ದೂರು ದಾಖಲಿಸಿ',
    tabTrack: 'ಸ್ಥಿತಿ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    tabAnalytics: 'ಅಂಕಿಅಂಶಗಳು',
    formTitle: 'ದೂರಿನ ವಿವರಗಳು',
    submitBtn: 'ದೂರು ಸಲ್ಲಿಸಿ',
  },
  hi: {
    back: 'डैशबोर्ड पर वापस जाएँ',
    tag: 'निजी RLS + प्रोटोटाइप ML वर्गीकरण',
    eyebrow: 'शिकायतें व निवारण',
    title: 'नागरिक शिकायत दर्ज करें और ट्रैक करें',
    sub: 'English, ಕನ್ನಡ या हिन्दी में गाँव की समस्या दर्ज करें, प्रोटोटाइप AI श्रेणी की पुष्टि करें और निजी रूप से स्थिति ट्रैक करें।',
    tabRegister: 'नई शिकायत दर्ज करें',
    tabTrack: 'संदर्भ संख्या से ट्रैक करें',
    tabAnalytics: 'गोपनीय आँकड़े',
    formTitle: 'शिकायत पंजीकरण फॉर्म',
    submitBtn: 'निजी शिकायत जमा करें',
  },
};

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

export default function Complaints({ onBack, language = 'en', onRequireAuth }) {
  const { user, profile } = useAuth();
  const isKn = language === 'kn';
  const ui = pickLang(language, UI);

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
            setSchemaNotice(
              'Complaints tables are not initialized in Supabase yet. Run supabase/migrations/001_initial_schema.sql in Supabase SQL Editor.'
            );
          }
          return;
        }
        setSchemaNotice('');
        setMyComplaints(data || []);
      });
  }, [user, submittedRef]);

  async function handleClassify() {
    const combined = `${title} ${description}`.trim();
    if (combined.length < 4) {
      setSubmitError(
        isKn
          ? 'ವರ್ಗೀಕರಿಸಲು ದಯವಿಟ್ಟು ಕನಿಷ್ಠ 4 ಅಕ್ಷರಗಳ ದೂರಿನ ವಿವರ ಬರೆಯಿರಿ.'
          : 'Please enter a title or description (at least 4 characters) before classifying.'
      );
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
      setSubmitError(
        isKn
          ? 'ದಯವಿಟ್ಟು ಕನಿಷ್ಠ 4 ಅಕ್ಷರಗಳ ಶೀರ್ಷಿಕೆ ಮತ್ತು 10 ಅಕ್ಷರಗಳ ವಿವರ ನಮೂದಿಸಿ.'
          : 'Please provide a clear title (min 4 chars) and detailed description (min 10 chars).'
      );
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
          throw new Error(
            'Supabase complaints table is not created yet. Run supabase/migrations/001_initial_schema.sql in Supabase SQL Editor.'
          );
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
      setSubmitError(err.message || 'Could not submit complaint.');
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
          throw new Error('Tracking RPC not initialized yet—apply supabase/migrations/001_initial_schema.sql.');
        }
        throw error;
      }
      if (!data) {
        setTrackError(
          isKn
            ? 'ಈ ಉಲ್ಲೇಖ ಸಂಖ್ಯೆಗೆ ಯಾವುದೇ ದೂರು ಕಂಡುಬಂದಿಲ್ಲ.'
            : 'No complaint found with that reference number.'
        );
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
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {ui.back}
        </button>
        <span className="farming-tag">
          <Lock size={15} /> {ui.tag}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon blue big-icon">
          <MessageSquareWarning size={32} />
        </span>
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p>{ui.sub}</p>
      </section>

      <div className="disclaimer-banner">
        <AlertTriangle size={18} />
        <div>
          <strong>{isKn ? 'ಪ್ರೋಟೋಟೈಪ್ AI ಸೂಚನೆ:' : 'Prototype Classifier & Privacy Notice:'}</strong>{' '}
          {modelInfo?.note ||
            'Category prediction uses a prototype Naive Bayes model trained on 1,000 synthetic EN/KN complaints (village_complaints.csv). It is not real-world validated—always verify or correct the category. Personal complaints are protected by Supabase RLS and never published publicly.'}
        </div>
      </div>

      {schemaNotice && <div className="alert-warning center-alert">{schemaNotice}</div>}

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'register' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('register')}>
          <FileCheck2 size={16} /> {ui.tabRegister}
        </button>
        <button type="button" className={tab === 'track' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('track')}>
          <Search size={16} /> {ui.tabTrack}
        </button>
        <button type="button" className={tab === 'analytics' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('analytics')}>
          <BarChart3 size={16} /> {ui.tabAnalytics}
        </button>
      </div>

      {tab === 'register' && (
        <div className="two-pane-layout">
          <form className="card-panel stack-form" onSubmit={handleSubmit}>
            <h2>{ui.formTitle}</h2>

            {!user && (
              <div className="alert-warning">
                {isKn ? 'ದೂರು ಸಲ್ಲಿಸಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಆಗಿ.' : 'Sign in required to submit private complaints.'}{' '}
                <button type="button" className="link-inline-btn" onClick={() => onRequireAuth?.()}>
                  {isKn ? 'ಲಾಗಿನ್ ಮಾಡಿ' : 'Sign In Now'}
                </button>
              </div>
            )}

            <div className="two-col-grid">
              <label className="form-field">
                <span>{isKn ? 'ಭಾಷೆ' : 'Complaint Language'}</span>
                <select value={complaintLang} onChange={(e) => setComplaintLang(e.target.value)}>
                  <option value="en">English</option>
                  <option value="kn">ಕನ್ನಡ (Kannada)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </label>

              <label className="form-field">
                <span>{isKn ? 'ಜಿಲ್ಲೆ' : 'Karnataka District'}</span>
                <select value={district} onChange={(e) => setDistrict(e.target.value)}>
                  {KARNATAKA_DISTRICTS_LIST.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="form-field">
              <span>{isKn ? 'ದೂರಿನ ಶೀರ್ಷಿಕೆ' : 'Complaint Title'}</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={complaintLang === 'kn' ? 'ಉದಾ: ಕುಡಿಯುವ ನೀರಿನ ಪೈಪ್ ಒಡೆದಿದೆ' : 'e.g., Drinking water pipeline broken near Ward 2'}
                required
              />
            </label>

            <label className="form-field">
              <span>{isKn ? 'ವಿವರವಾದ ವಿವರಣೆ (ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಕನ್ನಡ)' : 'Detailed Description (English or Kannada)'}</span>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  complaintLang === 'kn'
                    ? 'ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ 4 ದಿನಗಳಿಂದ ನೀರು ಬರುತ್ತಿಲ್ಲ...'
                    : 'Describe the problem, how many households are affected, and exact landmark...'
                }
                required
              />
            </label>

            <div className="ai-classify-box">
              <div className="ai-classify-row">
                <button type="button" className="secondary-btn" onClick={handleClassify} disabled={classifying}>
                  {classifying ? <LoaderCircle className="spin" size={16} /> : <Sparkles size={16} />}
                  {isKn ? 'AI ನಿಂದ ವರ್ಗ ಊಹಿಸಿ' : 'Auto-Classify with AI'}
                </button>
                <span className="muted-sm">
                  {isKn ? 'ನಂತರ ನೀವು ವರ್ಗವನ್ನು ಬದಲಾಯಿಸಬಹುದು' : 'You can review & correct the prediction'}
                </span>
              </div>

              {aiPrediction && (
                <div className="prediction-mini">
                  <strong>
                    Predicted: {aiPrediction.predicted_category} ({aiPrediction.confidence}% model confidence)
                  </strong>
                  <small>{aiPrediction.prototype_notice}</small>
                </div>
              )}
            </div>

            <label className="form-field">
              <span>{isKn ? 'ದೂರಿನ ವರ್ಗ (ತಪ್ಪಾಗಿದ್ದರೆ ಬದಲಾಯಿಸಿ)' : 'Confirmed Complaint Category'}</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <div className="two-col-grid">
              <label className="form-field">
                <span>{isKn ? 'ಗ್ರಾಮ' : 'Village / Ward'}</span>
                <input
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="Village name"
                  required
                />
              </label>

              <label className="form-field">
                <span>{isKn ? 'ತಾಲೂಕು' : 'Taluk (Optional)'}</span>
                <input
                  type="text"
                  value={taluk}
                  onChange={(e) => setTaluk(e.target.value)}
                  placeholder="Taluk name"
                />
              </label>
            </div>

            <label className="form-field">
              <span>{isKn ? 'ಸ್ಥಳದ ಗುರುತು' : 'Specific Landmark / Location Details'}</span>
              <input
                type="text"
                value={locationDetails}
                onChange={(e) => setLocationDetails(e.target.value)}
                placeholder="e.g., Near Government High School gate"
              />
            </label>

            {submitError && <div className="alert-error">{submitError}</div>}

            {submittedRef && (
              <div className="alert-success">
                <CheckCircle2 size={18} />
                <div>
                  <strong>{isKn ? 'ದೂರು ಯಶಸ್ವಿಯಾಗಿ ದಾಖಲಾಗಿದೆ!' : 'Complaint Registered!'}</strong> Reference ID:{' '}
                  <code>{submittedRef}</code>. Save this number to track status anytime.
                </div>
              </div>
            )}

            <button type="submit" className="primary-btn full-width" disabled={submitting}>
              {submitting ? <LoaderCircle className="spin" size={18} /> : <FileCheck2 size={18} />}
              {isKn ? 'ದೂರು ಸಲ್ಲಿಸಿ' : 'Submit Private Complaint'}
            </button>
          </form>

          <section className="card-panel">
            <h2>{isKn ? 'ನನ್ನ ದೂರುಗಳು' : 'My Submitted Complaints'}</h2>
            {!user ? (
              <div className="empty-box">
                <Lock size={28} />
                <p>{isKn ? 'ನಿಮ್ಮ ದೂರುಗಳನ್ನು ನೋಡಲು ಲಾಗಿನ್ ಆಗಿ.' : 'Sign in to view your private complaint history.'}</p>
              </div>
            ) : myComplaints.length === 0 ? (
              <div className="empty-box">
                <p>{isKn ? 'ನೀವು ಇನ್ನೂ ಯಾವುದೇ ದೂರು ದಾಖಲಿಸಿಲ್ಲ.' : 'You have not filed any complaints yet.'}</p>
              </div>
            ) : (
              <div className="stack-list">
                {myComplaints.map((c) => (
                  <article className="match-card" key={c.id}>
                    <div className="card-top-badges">
                      <code>{c.reference_number}</code>
                      <span className={`badge status-${c.status.toLowerCase().replace(/\s+/g, '-')}`}>{c.status}</span>
                    </div>
                    <h3>{c.title}</h3>
                    <p className="card-meta">{c.category} • {c.village}, {c.district}</p>
                    <p className="card-excerpt">{c.description}</p>
                    {c.admin_notes && (
                      <p className="admin-note-line"><strong>Official Note:</strong> {c.admin_notes}</p>
                    )}
                    <small className="muted-sm">Submitted {new Date(c.created_at).toLocaleDateString()}</small>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'track' && (
        <section className="card-panel narrow-panel">
          <h2>{isKn ? 'ಉಲ್ಲೇಖ ಸಂಖ್ಯೆಯಿಂದ ದೂರು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ' : 'Track Complaint Status'}</h2>
          <p className="muted-sm">
            {isKn
              ? 'ಗೌಪ್ಯತೆಗಾಗಿ, ಸ್ಥಿತಿ ಮತ್ತು ವರ್ಗ ಮಾತ್ರ ತೋರಿಸಲಾಗುತ್ತದೆ (ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ತೋರಿಸಲಾಗುವುದಿಲ್ಲ).'
              : 'For citizen privacy, only non-personal status progress and category are displayed.'}
          </p>

          <form className="inline-search-form" onSubmit={handleTrack}>
            <input
              type="text"
              value={trackRef}
              onChange={(e) => setTrackRef(e.target.value)}
              placeholder="Enter Reference ID (e.g., GS-2026-AB12CD)"
              required
            />
            <button type="submit" className="primary-btn" disabled={tracking}>
              {tracking ? <LoaderCircle className="spin" size={17} /> : <Search size={17} />}
              {isKn ? 'ಹುಡುಕಿ' : 'Track'}
            </button>
          </form>

          {trackError && <div className="alert-error">{trackError}</div>}

          {tracked && (
            <div className="tracked-card">
              <div className="card-top-badges">
                <code>{tracked.reference_number}</code>
                <span className={`badge status-${tracked.status.toLowerCase().replace(/\s+/g, '-')}`}>
                  {tracked.status}
                </span>
              </div>
              <h3>{tracked.title}</h3>
              <p className="card-meta">{tracked.category} • {tracked.district}</p>
              {tracked.admin_notes && (
                <div className="alert-success"><strong>Department Note:</strong> {tracked.admin_notes}</div>
              )}

              <h4>Status History</h4>
              <ul className="timeline-list">
                {(tracked.history || []).map((h, idx) => (
                  <li key={idx}>
                    <strong>{h.new_status}</strong> — {h.note || 'Status updated'}{' '}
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
          <h2>{isKn ? 'ಸಾರ್ವಜನಿಕ ಅನಾಮಧೇಯ ದೂರು ವಿಶ್ಲೇಷಣೆ' : 'Anonymous Complaint Analytics & Prototype Model Info'}</h2>
          <p className="muted-sm">
            Aggregated counts only—no personal complaint text or citizen identities are exposed.
          </p>

          <div className="stats-grid-4">
            <div className="stat-box">
              <small>Total Live Complaints</small>
              <strong>{analytics?.total ?? 0}</strong>
            </div>
            <div className="stat-box">
              <small>Resolved</small>
              <strong>{analytics?.by_status?.Resolved ?? 0}</strong>
            </div>
            <div className="stat-box">
              <small>Prototype Training Rows</small>
              <strong>{modelInfo?.training_records ?? 1000} (Synthetic)</strong>
            </div>
            <div className="stat-box">
              <small>5-Fold CV (Synthetic Only)</small>
              <strong>{modelInfo?.synthetic_5fold_cv_accuracy ? `${modelInfo.synthetic_5fold_cv_accuracy}%` : '—'}</strong>
            </div>
          </div>

          {analytics && (
            <div className="two-col-grid analytics-lists">
              <div className="detail-block">
                <h4>By Status</h4>
                {Object.keys(analytics.by_status || {}).length === 0 ? (
                  <p className="muted-sm">No live complaints submitted yet.</p>
                ) : (
                  Object.entries(analytics.by_status).map(([st, cnt]) => (
                    <div className="bar-stat-row" key={st}>
                      <span>{st}</span>
                      <strong>{cnt}</strong>
                    </div>
                  ))
                )}
              </div>
              <div className="detail-block">
                <h4>By Category</h4>
                {Object.keys(analytics.by_category || {}).length === 0 ? (
                  <p className="muted-sm">No category counts yet.</p>
                ) : (
                  Object.entries(analytics.by_category).map(([cat, cnt]) => (
                    <div className="bar-stat-row" key={cat}>
                      <span>{cat}</span>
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
