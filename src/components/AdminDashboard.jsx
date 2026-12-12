import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft, ShieldCheck, Users, MessageSquareWarning, ShoppingBasket,
  Database, Cpu, Activity, LoaderCircle, Lock
} from 'lucide-react';
import { apiGet, apiPatch } from '../utils/api';
import { pickLang } from '../utils/i18n';
import { useAuth } from '../context/AuthContext';

const COMPLAINT_STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];

export default function AdminDashboard({ onBack, onRequireAuth, language = 'en' }) {
  const { user, session, isAdmin } = useAuth();
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [systemStatus, setSystemStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [noteEdits, setNoteEdits] = useState({});
  const [statusNotice, setStatusNotice] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const sys = await apiGet('/api/system/status');
      setSystemStatus(sys);

      if (session?.access_token) {
        const data = await apiGet('/api/admin/overview', session.access_token);
        setOverview(data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [session?.access_token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleUpdateComplaint(complaint, newStatus) {
    if (!session?.access_token) return;
    setStatusNotice('');
    try {
      const adminNotes = noteEdits[complaint.id] ?? complaint.admin_notes ?? '';
      await apiPatch(
        `/api/admin/complaints/${complaint.id}`,
        {
          status: newStatus,
          old_status: complaint.status,
          admin_notes: adminNotes,
        },
        session.access_token
      );
      setStatusNotice(`Updated ${complaint.reference_number} -> ${newStatus}`);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleModerateListing(listing, nextStatus) {
    if (!session?.access_token) return;
    setStatusNotice('');
    try {
      await apiPatch(
        `/api/admin/marketplace/${listing.id}`,
        { status: nextStatus },
        session.access_token
      );
      setStatusNotice(`Listing "${listing.title}" marked ${nextStatus}.`);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) {
    return (
      <main className="module-page">
        <div className="module-topbar">
          <button className="back-button" onClick={onBack}><ArrowLeft size={18} /> Back to Dashboard</button>
        </div>
        <section className="card-panel narrow-panel empty-box">
          <Lock size={34} />
          <h2>Administrator Sign-In Required</h2>
          <p>Sign in with an authorized administrator account to manage complaints, marketplace listings, and system status.</p>
          <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>Sign In</button>
        </section>
      </main>
    );
  }

  if (!loading && error && !overview) {
    return (
      <main className="module-page">
        <div className="module-topbar">
          <button className="back-button" onClick={onBack}><ArrowLeft size={18} /> Back to Dashboard</button>
        </div>
        <section className="card-panel narrow-panel">
          <div className="alert-error">
            <Lock size={18} />
            <div>
              <strong>Access Restricted:</strong> {error}
            </div>
          </div>
          <div className="detail-block mt-16">
            <h4>How to Grant Admin Access</h4>
            <p>
              Run <code>update public.profiles set role = &apos;admin&apos; where id = &apos;{user.id}&apos;;</code> in your Supabase SQL Editor, or add <code>ADMIN_EMAILS={user.email}</code> to <code>.env.local</code> and restart the backend server.
            </p>
          </div>
        </section>
      </main>
    );
  }

  const complaints = overview?.complaints || [];
  const listings = overview?.listings || [];
  const profiles = overview?.profiles || [];

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {pickLang(language, { en: 'Back to Dashboard', kn: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ', hi: 'डैशबोर्ड पर वापस जाएँ' })}
        </button>
        <span className="farming-tag">
          <ShieldCheck size={15} /> ADMIN CONTROL PANEL ({isAdmin ? 'DB Role' : overview?.adminVia || 'Verified'})
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon green big-icon"><ShieldCheck size={32} /></span>
        <p className="eyebrow">{pickLang(language, { en: 'ADMINISTRATOR DASHBOARD', kn: 'ನಿರ್ವಾಹಕ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', hi: 'प्रशासन डैशबोर्ड' })}</p>
        <h1>{pickLang(language, { en: 'Gram Sathi Platform Management & Audit', kn: 'ಗ್ರಾಮ ಸಾಥಿ ವೇದಿಕೆ ನಿರ್ವಹಣೆ', hi: 'ग्राम साथी मंच प्रबंधन व ऑडिट' })}</h1>
        <p>Manage citizen complaint workflows, moderate marketplace listings, inspect datasets/ML models, and verify system health.</p>
      </section>

      {statusNotice && <div className="alert-success center-alert">{statusNotice}</div>}
      {error && <div className="alert-error center-alert">{error}</div>}

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'overview' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('overview')}>Overview & Health</button>
        <button type="button" className={tab === 'complaints' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('complaints')}>Complaints ({complaints.length})</button>
        <button type="button" className={tab === 'marketplace' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('marketplace')}>Marketplace ({listings.length})</button>
        <button type="button" className={tab === 'users' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('users')}>Users ({profiles.length})</button>
      </div>

      {loading ? (
        <div className="center-state"><LoaderCircle className="spin" size={24} /> Loading admin telemetry...</div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="stack-list">
              <div className="stats-grid-4">
                <div className="stat-box">
                  <small><Users size={14} /> Registered Users</small>
                  <strong>{profiles.length}</strong>
                </div>
                <div className="stat-box">
                  <small><MessageSquareWarning size={14} /> Total Complaints</small>
                  <strong>{complaints.length}</strong>
                </div>
                <div className="stat-box">
                  <small><ShoppingBasket size={14} /> Marketplace Listings</small>
                  <strong>{listings.length}</strong>
                </div>
                <div className="stat-box">
                  <small><Database size={14} /> Schemes Loaded</small>
                  <strong>{overview?.schemesMeta?.total?.toLocaleString() || systemStatus?.schemesLoaded || 2066}</strong>
                </div>
              </div>

              <div className="two-pane-layout">
                <section className="card-panel">
                  <h3><Cpu size={18} /> ML Models & Dataset Quality</h3>
                  <div className="stack-list mt-12">
                    <div className="match-card">
                      <strong>Crop Recommendation Model</strong>
                      <p className="card-meta">K-Nearest Neighbours (k=5) • 2,200 clean records • 22 crops</p>
                    </div>
                    <div className="match-card">
                      <strong>Soil Moisture Historical Analyzer</strong>
                      <p className="card-meta">7,440 records • 30 Karnataka districts • Historical Jan–Sep 2020 only</p>
                    </div>
                    <div className="match-card">
                      <strong>Complaint Classifier (Prototype)</strong>
                      <p className="card-meta">
                        {overview?.complaintModelInfo?.method} • {overview?.complaintModelInfo?.training_records || 1000} synthetic EN/KN records •{' '}
                        {overview?.complaintModelInfo?.synthetic_5fold_cv_accuracy}% synthetic 5-fold CV (not real-world validated)
                      </p>
                    </div>
                    <div className="match-card">
                      <strong>Government Schemes Verification Breakdown</strong>
                      <p className="card-meta">
                        {Object.entries(overview?.schemesMeta?.byVerification || {})
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' • ')}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="card-panel">
                  <h3><Activity size={18} /> System & Integration Status</h3>
                  <div className="stack-list mt-12">
                    <div className="bar-stat-row">
                      <span>Backend API</span>
                      <span className="badge badge-verified">{systemStatus?.backend}</span>
                    </div>
                    <div className="bar-stat-row">
                      <span>Weather Live API (WEATHER_API_KEY)</span>
                      <span className={`badge ${systemStatus?.weatherConfigured ? 'badge-verified' : 'badge-warning'}`}>
                        {systemStatus?.weatherConfigured ? 'Configured' : 'Not Configured'}
                      </span>
                    </div>
                    <div className="bar-stat-row">
                      <span>Generative AI Provider</span>
                      <span className={`badge ${systemStatus?.aiStatus?.configured ? 'badge-verified' : 'badge-warning'}`}>
                        {systemStatus?.aiStatus?.configured ? systemStatus.aiStatus.provider : 'Dataset Fallback'}
                      </span>
                    </div>
                    <div className="bar-stat-row">
                      <span>Supabase Schema Migration</span>
                      <span className={`badge ${systemStatus?.supabase?.migrationApplied ? 'badge-verified' : 'badge-warning'}`}>
                        {systemStatus?.supabase?.migrationApplied ? 'All Tables Ready' : 'Check Missing Tables'}
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {tab === 'complaints' && (
            <section className="card-panel">
              <h2>Complaints Status Management</h2>
              {complaints.length === 0 ? (
                <div className="empty-box">No complaints recorded yet.</div>
              ) : (
                <div className="stack-list mt-12">
                  {complaints.map((c) => (
                    <article className="match-card" key={c.id}>
                      <div className="card-top-badges">
                        <code>{c.reference_number}</code>
                        <span className="badge badge-scope">{c.category}</span>
                        <span className={`badge status-${c.status.toLowerCase().replace(/\s+/g, '-')}`}>{c.status}</span>
                      </div>
                      <h3>{c.title}</h3>
                      <p className="card-meta">{c.village}, {c.district} • Predicted: {c.predicted_category} {c.category_corrected ? '(Corrected by user)' : ''}</p>
                      <p className="card-excerpt">{c.description}</p>

                      <div className="admin-action-bar">
                        <input
                          type="text"
                          placeholder="Add department note..."
                          value={noteEdits[c.id] ?? c.admin_notes ?? ''}
                          onChange={(e) => setNoteEdits({ ...noteEdits, [c.id]: e.target.value })}
                        />
                        <select
                          value={c.status}
                          onChange={(e) => handleUpdateComplaint(c, e.target.value)}
                        >
                          {COMPLAINT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'marketplace' && (
            <section className="card-panel">
              <h2>Marketplace Listing Moderation</h2>
              {listings.length === 0 ? (
                <div className="empty-box">No marketplace listings found.</div>
              ) : (
                <div className="stack-list mt-12">
                  {listings.map((l) => (
                    <div className="match-card tracker-row" key={l.id}>
                      <div>
                        <span className="badge badge-scope">{l.status}</span>
                        <h3>{l.title} — ₹{l.price}/{l.unit}</h3>
                        <p className="card-meta">Seller: {l.seller_name} • {l.district}</p>
                      </div>
                      <select value={l.status} onChange={(e) => handleModerateListing(l, e.target.value)}>
                        <option value="active">active</option>
                        <option value="sold">sold</option>
                        <option value="flagged">flagged</option>
                        <option value="removed">removed</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'users' && (
            <section className="card-panel">
              <h2>Registered Citizen Profiles</h2>
              {profiles.length === 0 ? (
                <div className="empty-box">No profiles found.</div>
              ) : (
                <div className="stack-list mt-12">
                  {profiles.map((p) => (
                    <div className="bar-stat-row" key={p.id}>
                      <span><strong>{p.full_name || 'Citizen'}</strong> • {p.district} • {p.preferred_language}</span>
                      <span className="badge badge-scope">{p.role}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
