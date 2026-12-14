import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft, Wrench, Search, PlusCircle, MapPin, Phone, Clock,
  IndianRupee, ShieldAlert, LoaderCircle, Trash2, Edit3, CheckCircle2
} from 'lucide-react';
import { KARNATAKA_DISTRICTS_LIST, pickLang, formatDistrict } from '../i18n';
import { useLanguage } from '../context/LanguageContext';
import { isMissingTableError } from '../utils/api';
import { LOCAL_SERVICE_CATEGORIES, DEMO_LOCAL_SERVICES } from '../data/localServicesData';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  provider_name: '',
  category: 'Plumbers',
  village: '',
  taluk: '',
  district: 'MYSORE',
  phone: '',
  description: '',
  availability: 'Available (Mon–Sat, 8 AM–6 PM)',
  price_range: '',
};

export default function LocalServices({ onBack, onRequireAuth }) {
  const { user, profile } = useAuth();
  const { language, t } = useLanguage();

  const [tab, setTab] = useState('browse');
  const [liveServices, setLiveServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [schemaNotice, setSchemaNotice] = useState('');

  const [q, setQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [sourceMode, setSourceMode] = useState('all');

  const [form, setForm] = useState({
    ...EMPTY_FORM,
    provider_name: profile?.full_name || '',
    district: profile?.district || 'MYSORE',
    village: profile?.village || '',
    phone: profile?.phone || '',
  });
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');

  const fetchServices = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('local_services')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      if (isMissingTableError(error)) {
        setSchemaNotice(t('localServices.schemaMissing'));
      }
      setLiveServices([]);
    } else {
      setSchemaNotice('');
      setLiveServices(data || []);
    }
    setLoading(false);
  }, [t]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const combined = [
    ...(sourceMode !== 'demo' ? liveServices.filter((s) => s.status === 'active' || s.provider_user_id === user?.id) : []),
    ...(sourceMode !== 'live' ? DEMO_LOCAL_SERVICES : []),
  ];

  const filtered = combined.filter((item) => {
    if (categoryFilter && item.category !== categoryFilter) return false;
    if (districtFilter && item.district !== districtFilter) return false;
    if (q.trim()) {
      const hay = `${item.provider_name} ${item.category} ${item.description} ${item.village} ${item.taluk || ''} ${item.district}`.toLowerCase();
      if (!hay.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  });

  const myServices = liveServices.filter((s) => user && s.provider_user_id === user.id);

  async function handleSave(e) {
    e.preventDefault();
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setFormError('');
    setFormNotice('');

    if (form.provider_name.trim().length < 2 || form.phone.trim().length < 7 || form.description.trim().length < 8) {
      setFormError(t('localServices.validationErr'));
      return;
    }

    setSaving(true);
    try {
      const payload = {
        provider_user_id: user.id,
        provider_name: form.provider_name.trim(),
        category: form.category,
        village: form.village.trim(),
        taluk: form.taluk.trim(),
        district: form.district,
        phone: form.phone.trim(),
        description: form.description.trim(),
        availability: form.availability.trim() || 'Available',
        price_range: form.price_range.trim(),
        verification_status: 'Unverified Community Listing',
        status: 'active',
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from('local_services')
          .update(payload)
          .eq('id', editingId)
          .eq('provider_user_id', user.id);
        if (error) throw error;
        setFormNotice(t('localServices.updatedNotice'));
      } else {
        const { error } = await supabase.from('local_services').insert(payload);
        if (error) {
          if (isMissingTableError(error)) {
            throw new Error(t('localServices.schemaMissing'));
          }
          throw error;
        }
        setFormNotice(t('localServices.savedNotice'));
      }

      setForm({ ...EMPTY_FORM, district: profile?.district || 'MYSORE' });
      setEditingId(null);
      await fetchServices();
      setTab('mine');
    } catch (err) {
      setFormError(err.message || t('localServices.saveErr'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!user) return;
    const { error } = await supabase
      .from('local_services')
      .delete()
      .eq('id', id)
      .eq('provider_user_id', user.id);
    if (!error) {
      setLiveServices((prev) => prev.filter((item) => item.id !== id));
    }
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      provider_name: item.provider_name,
      category: item.category,
      village: item.village,
      taluk: item.taluk || '',
      district: item.district,
      phone: item.phone,
      description: item.description,
      availability: item.availability,
      price_range: item.price_range || '',
    });
    setTab('register');
  }

  function getCategoryLabel(catId) {
    const found = LOCAL_SERVICE_CATEGORIES.find((c) => c.id === catId);
    return found ? pickLang(language, found.label) : catId;
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>
        <span className="farming-tag">
          <Wrench size={15} /> {t('localServices.tag')}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon teal big-icon">
          <Wrench size={32} />
        </span>
        <p className="eyebrow">{t('localServices.eyebrow')}</p>
        <h1>{t('localServices.title')}</h1>
        <p>{t('localServices.sub')}</p>
      </section>

      <div className="disclaimer-banner">
        <ShieldAlert size={18} />
        <div>{t('localServices.disclaimer')}</div>
      </div>

      {schemaNotice && <div className="alert-warning center-alert">{schemaNotice}</div>}

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'browse' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('browse')}>
          <Search size={16} /> {t('localServices.tabBrowse')} ({filtered.length})
        </button>
        <button type="button" className={tab === 'register' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('register')}>
          <PlusCircle size={16} /> {t('localServices.tabRegister')}
        </button>
        <button type="button" className={tab === 'mine' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('mine')}>
          {t('localServices.tabMine')} ({myServices.length})
        </button>
      </div>

      {tab === 'browse' && (
        <>
          <section className="card-panel filter-bar">
            <label className="search-field">
              <Search size={18} />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('localServices.searchPlaceholder')}
              />
            </label>
            <div className="filter-selects">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">{t('localServices.allCategories')}</option>
                {LOCAL_SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>{pickLang(language, cat.label)}</option>
                ))}
              </select>
              <select value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)}>
                <option value="">{t('allDistricts')}</option>
                {KARNATAKA_DISTRICTS_LIST.map((d) => (
                  <option key={d} value={d}>{formatDistrict(d, language)}</option>
                ))}
              </select>
              <select value={sourceMode} onChange={(e) => setSourceMode(e.target.value)}>
                <option value="all">{t('localServices.sourceAll')}</option>
                <option value="live">{t('localServices.sourceLive')}</option>
                <option value="demo">{t('localServices.sourceDemo')}</option>
              </select>
            </div>
          </section>

          {loading ? (
            <div className="center-state">
              <LoaderCircle className="spin" size={24} /> {t('localServices.loadingText')}
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-box">
              <Wrench size={34} />
              <p>{t('localServices.emptyLive')}</p>
            </div>
          ) : (
            <div className="cards-grid">
              {filtered.map((item) => (
                <article className="data-card" key={item.id}>
                  <div className="card-top-badges">
                    <span className="badge badge-scope">{getCategoryLabel(item.category)}</span>
                    {item.isDemo ? (
                      <span className="badge badge-warning">{t('localServices.demoSampleBadge')}</span>
                    ) : (
                      <span className="badge badge-verified"><CheckCircle2 size={12} /> {item.verification_status}</span>
                    )}
                  </div>

                  <h3>{item.provider_name}</h3>
                  <p className="card-meta">
                    <MapPin size={13} /> {item.village}{item.taluk ? `, ${item.taluk}` : ''}, {formatDistrict(item.district, language)}
                  </p>
                  <p className="card-excerpt">{item.description}</p>

                  <div className="service-meta-list">
                    <span><Clock size={13} /> {item.availability}</span>
                    {item.price_range && <span><IndianRupee size={13} /> {item.price_range}</span>}
                    <span><Phone size={13} /> {item.phone}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'register' && (
        <section className="card-panel narrow-panel">
          <h2>{editingId ? t('localServices.updateBtn') : t('localServices.tabRegister')}</h2>

          {!user ? (
            <div className="empty-box">
              <p>{t('localServices.signInPrompt')}</p>
              <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>
                {t('signInRequiredBtn')}
              </button>
            </div>
          ) : (
            <form className="stack-form mt-12" onSubmit={handleSave}>
              <div className="two-col-grid">
                <label className="form-field">
                  <span>{t('localServices.providerName')}</span>
                  <input
                    type="text"
                    value={form.provider_name}
                    onChange={(e) => setForm({ ...form, provider_name: e.target.value })}
                    required
                  />
                </label>

                <label className="form-field">
                  <span>{t('localServices.category')}</span>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {LOCAL_SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>{pickLang(language, cat.label)}</option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>{t('localServices.district')}</span>
                  <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                    {KARNATAKA_DISTRICTS_LIST.map((d) => (
                      <option key={d} value={d}>{formatDistrict(d, language)}</option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>{t('localServices.taluk')}</span>
                  <input
                    type="text"
                    value={form.taluk}
                    onChange={(e) => setForm({ ...form, taluk: e.target.value })}
                    placeholder={t('localServices.talukPh')}
                  />
                </label>

                <label className="form-field">
                  <span>{t('localServices.village')}</span>
                  <input
                    type="text"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    required
                  />
                </label>

                <label className="form-field">
                  <span>{t('localServices.phone')}</span>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder={t('localServices.phonePh')}
                    required
                  />
                </label>

                <label className="form-field">
                  <span>{t('localServices.availability')}</span>
                  <input
                    type="text"
                    value={form.availability}
                    onChange={(e) => setForm({ ...form, availability: e.target.value })}
                  />
                </label>

                <label className="form-field">
                  <span>{t('localServices.priceRange')}</span>
                  <input
                    type="text"
                    value={form.price_range}
                    onChange={(e) => setForm({ ...form, price_range: e.target.value })}
                    placeholder={t('localServices.priceRangePh')}
                  />
                </label>
              </div>

              <label className="form-field">
                <span>{t('localServices.description')}</span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </label>

              {formError && <div className="alert-error">{formError}</div>}
              {formNotice && <div className="alert-success">{formNotice}</div>}

              <div className="modal-actions-row">
                <button type="submit" className="primary-btn" disabled={saving}>
                  {saving ? <LoaderCircle className="spin" size={17} /> : <PlusCircle size={17} />}
                  {editingId ? t('localServices.updateBtn') : t('localServices.submitBtn')}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
                  >
                    {t('cancelBtn')}
                  </button>
                )}
              </div>
            </form>
          )}
        </section>
      )}

      {tab === 'mine' && (
        <section className="card-panel">
          <h2>{t('localServices.tabMine')}</h2>
          {!user ? (
            <div className="empty-box">{t('localServices.signInPrompt')}</div>
          ) : myServices.length === 0 ? (
            <div className="empty-box">{t('localServices.mineEmpty')}</div>
          ) : (
            <div className="stack-list mt-12">
              {myServices.map((item) => (
                <div className="match-card tracker-row" key={item.id}>
                  <div>
                    <span className="badge badge-scope">{getCategoryLabel(item.category)}</span>
                    <h3>{item.provider_name}</h3>
                    <p className="card-meta">{item.village}, {formatDistrict(item.district, language)} • {item.phone}</p>
                  </div>
                  <div className="action-btn-group">
                    <button type="button" className="secondary-btn btn-sm" onClick={() => startEdit(item)}>
                      <Edit3 size={14} /> {t('editBtn')}
                    </button>
                    <button type="button" className="danger-btn btn-sm" onClick={() => handleDelete(item.id)}>
                      <Trash2 size={14} /> {t('deleteBtn')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
