import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft, ShieldCheck, Users, MessageSquareWarning, ShoppingBasket,
  Database, Cpu, Activity, LoaderCircle, Lock, LogOut
} from 'lucide-react';
import { apiGet, apiPatch } from '../utils/api';
import { formatDistrict } from '../i18n';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

const COMPLAINT_STATUSES = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];

export default function AdminDashboard({ onBack, onRequireAuth, onLogout }) {
  const { user, session, isAdmin, signOut } = useAuth();
  const { language, t } = useLanguage();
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
      } else {
        setOverview(null);
      }
    } catch (err) {
      setOverview(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [session?.access_token]);

  async function handleAdminLogout() {
    if (onLogout) {
      await onLogout();
    } else {
      await signOut();
      onBack?.();
    }
  }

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
      setStatusNotice(
        t('adminPanel.complaintUpdatedMsg', {
          ref: complaint.reference_number,
          status: t(`complaints.statuses.${newStatus}`) || newStatus,
        })
      );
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
      setStatusNotice(t('adminPanel.listingModeratedMsg', { title: listing.title, status: nextStatus }));
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) {
    return (
      <main className="module-page">
        <div className="module-topbar">
          <button type="button" className="back-button" onClick={onBack}>
            <ArrowLeft size={18} /> {t('backToDashboard')}
          </button>
        </div>
        <section className="card-panel narrow-panel empty-box">
          <Lock size={34} />
          <h2>{t('adminPanel.signInRequiredTitle')}</h2>
          <p>{t('adminPanel.signInRequiredDesc')}</p>
          <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>
            {t('signInRequiredBtn')}
          </button>
        </section>
      </main>
    );
  }

  if (!loading && error && !overview) {
    return (
      <main className="module-page">
        <div className="module-topbar">
          <button type="button" className="back-button" onClick={onBack}>
            <ArrowLeft size={18} /> {t('backToDashboard')}
          </button>
        </div>
        <section className="card-panel narrow-panel">
          <div className="alert-error">
            <Lock size={18} />
            <div>
              <strong>{t('adminPanel.accessRestricted')}</strong> {error}
            </div>
          </div>
          <div className="detail-block mt-16">
            <h4>{t('adminPanel.grantAccessTitle')}</h4>
            <p>{t('adminPanel.grantAccessHelp')}</p>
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
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>
        <div className="action-btn-group">
          <span className="farming-tag">
            <ShieldCheck size={15} />{' '}
            {t('adminPanel.tag', { via: isAdmin ? 'DB Role' : overview?.adminVia || 'Verified' })}
          </span>
          {(isAdmin || overview) && (
            <button type="button" className="back-button" onClick={handleAdminLogout}>
              <LogOut size={16} /> {t('adminLogout')}
            </button>
          )}
        </div>
      </div>

      <section className="module-heading">
        <span className="service-icon green big-icon"><ShieldCheck size={32} /></span>
        <p className="eyebrow">{t('adminPanel.eyebrow')}</p>
        <h1>{t('adminPanel.title')}</h1>
        <p>{t('adminPanel.sub')}</p>
      </section>

      {statusNotice && <div className="alert-success center-alert">{statusNotice}</div>}
      {error && <div className="alert-error center-alert">{error}</div>}

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'overview' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('overview')}>
          {t('adminPanel.tabOverview')}
        </button>
        <button type="button" className={tab === 'complaints' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('complaints')}>
          {t('adminPanel.tabComplaints', { count: complaints.length })}
        </button>
        <button type="button" className={tab === 'marketplace' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('marketplace')}>
          {t('adminPanel.tabMarketplace', { count: listings.length })}
        </button>
        <button type="button" className={tab === 'users' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('users')}>
          {t('adminPanel.tabUsers', { count: profiles.length })}
        </button>
      </div>

      {loading ? (
        <div className="center-state">
          <LoaderCircle className="spin" size={24} /> {t('adminPanel.loadingTelemetry')}
        </div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="stack-list">
              <div className="stats-grid-4">
                <div className="stat-box">
                  <small><Users size={14} /> {t('adminPanel.registeredUsers')}</small>
                  <strong>{profiles.length}</strong>
                </div>
                <div className="stat-box">
                  <small><MessageSquareWarning size={14} /> {t('adminPanel.totalComplaints')}</small>
                  <strong>{complaints.length}</strong>
                </div>
                <div className="stat-box">
                  <small><ShoppingBasket size={14} /> {t('adminPanel.marketplaceListings')}</small>
                  <strong>{listings.length}</strong>
                </div>
                <div className="stat-box">
                  <small><Database size={14} /> {t('adminPanel.schemesLoaded')}</small>
                  <strong>{overview?.schemesMeta?.total?.toLocaleString() || systemStatus?.schemesLoaded || 2066}</strong>
                </div>
              </div>

              <div className="two-pane-layout">
                <section className="card-panel">
                  <h3><Cpu size={18} /> {t('adminPanel.mlQualityTitle')}</h3>
                  <div className="stack-list mt-12">
                    <div className="match-card">
                      <strong>{t('adminPanel.cropModelTitle')}</strong>
                      <p className="card-meta">{t('adminPanel.cropModelMeta')}</p>
                    </div>
                    <div className="match-card">
                      <strong>{t('adminPanel.soilModelTitle')}</strong>
                      <p className="card-meta">{t('adminPanel.soilModelMeta')}</p>
                    </div>
                    <div className="match-card">
                      <strong>{t('adminPanel.complaintModelTitle')}</strong>
                      <p className="card-meta">
                        {overview?.complaintModelInfo?.method} • {overview?.complaintModelInfo?.training_records || 1000} •{' '}
                        {overview?.complaintModelInfo?.synthetic_5fold_cv_accuracy}% CV
                      </p>
                    </div>
                    <div className="match-card">
                      <strong>{t('adminPanel.schemesBreakdownTitle')}</strong>
                      <p className="card-meta">
                        {Object.entries(overview?.schemesMeta?.byVerification || {})
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' • ')}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="card-panel">
                  <h3><Activity size={18} /> {t('adminPanel.systemStatusTitle')}</h3>
                  <div className="stack-list mt-12">
                    <div className="bar-stat-row">
                      <span>{t('adminPanel.backendApi')}</span>
                      <span className="badge badge-verified">{systemStatus?.backend}</span>
                    </div>
                    <div className="bar-stat-row">
                      <span>{t('adminPanel.weatherApi')}</span>
                      <span className={`badge ${systemStatus?.weatherConfigured ? 'badge-verified' : 'badge-warning'}`}>
                        {systemStatus?.weatherConfigured ? t('adminPanel.configured') : t('adminPanel.notConfigured')}
                      </span>
                    </div>
                    <div className="bar-stat-row">
                      <span>{t('adminPanel.aiProvider')}</span>
                      <span className={`badge ${systemStatus?.aiStatus?.configured ? 'badge-verified' : 'badge-warning'}`}>
                        {systemStatus?.aiStatus?.configured ? systemStatus.aiStatus.provider : t('adminPanel.datasetFallback')}
                      </span>
                    </div>
                    <div className="bar-stat-row">
                      <span>{t('adminPanel.supabaseMigration')}</span>
                      <span className={`badge ${systemStatus?.supabase?.migrationApplied ? 'badge-verified' : 'badge-warning'}`}>
                        {systemStatus?.supabase?.migrationApplied ? t('adminPanel.allTablesReady') : t('adminPanel.checkMissingTables')}
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {tab === 'complaints' && (
            <section className="card-panel">
              <h2>{t('adminPanel.complaintsManageTitle')}</h2>
              {complaints.length === 0 ? (
                <div className="empty-box">{t('adminPanel.noComplaints')}</div>
              ) : (
                <div className="stack-list mt-12">
                  {complaints.map((c) => (
                    <article className="match-card" key={c.id}>
                      <div className="card-top-badges">
                        <code>{c.reference_number}</code>
                        <span className="badge badge-scope">{t(`complaints.categories.${c.category}`) || c.category}</span>
                        <span className={`badge status-${c.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {t(`complaints.statuses.${c.status}`) || c.status}
                        </span>
                      </div>
                      <h3>{c.title}</h3>
                      <p className="card-meta">
                        {c.village}, {formatDistrict(c.district, language)} • {t('adminPanel.predictedPrefix')}:{' '}
                        {t(`complaints.categories.${c.predicted_category}`) || c.predicted_category}{' '}
                        {c.category_corrected ? t('adminPanel.correctedByUser') : ''}
                      </p>
                      <p className="card-excerpt">{c.description}</p>

                      <div className="admin-action-bar">
                        <input
                          type="text"
                          placeholder={t('adminPanel.deptNotePh')}
                          value={noteEdits[c.id] ?? c.admin_notes ?? ''}
                          onChange={(e) => setNoteEdits({ ...noteEdits, [c.id]: e.target.value })}
                        />
                        <select
                          value={c.status}
                          onChange={(e) => handleUpdateComplaint(c, e.target.value)}
                        >
                          {COMPLAINT_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {t(`complaints.statuses.${st}`) || st}
                            </option>
                          ))}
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
              <h2>{t('adminPanel.marketplaceModTitle')}</h2>
              {listings.length === 0 ? (
                <div className="empty-box">{t('adminPanel.noMarketplace')}</div>
              ) : (
                <div className="stack-list mt-12">
                  {listings.map((l) => (
                    <div className="match-card tracker-row" key={l.id}>
                      <div>
                        <span className="badge badge-scope">{l.status}</span>
                        <h3>{l.title} — ₹{l.price}/{l.unit}</h3>
                        <p className="card-meta">{t('marketplace.sellerLabel')}: {l.seller_name} • {formatDistrict(l.district, language)}</p>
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
              <h2>{t('adminPanel.usersTitle')}</h2>
              {profiles.length === 0 ? (
                <div className="empty-box">{t('adminPanel.noUsers')}</div>
              ) : (
                <div className="stack-list mt-12">
                  {profiles.map((p) => (
                    <div className="bar-stat-row" key={p.id}>
                      <span>
                        <strong>{p.full_name || 'Citizen'}</strong> • {formatDistrict(p.district, language)} • {p.preferred_language}
                      </span>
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
