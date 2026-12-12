import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft, Wrench, Search, PlusCircle, MapPin, Phone, Clock,
  IndianRupee, ShieldAlert, LoaderCircle, Trash2, Edit3, CheckCircle2
} from 'lucide-react';
import { KARNATAKA_DISTRICTS_LIST, pickLang } from '../utils/i18n';
import { isMissingTableError } from '../utils/api';
import { LOCAL_SERVICE_CATEGORIES, DEMO_LOCAL_SERVICES } from '../data/localServicesData';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const UI = {
  en: {
    tag: '15 SERVICE CATEGORIES • DEMO + LIVE PROVIDERS',
    eyebrow: 'LOCAL SERVICES & RURAL HELP',
    title: 'Find Nearby Rural Service Providers',
    sub: 'Search plumbers, electricians, mechanics, tractor rentals, pump repair, masons, tailors, and village helpers across Karnataka.',
    disclaimer:
      'Demo sample records use placeholder contacts for demonstration only—we never invent real phone numbers or verified identities. Real providers register live community listings marked "Unverified Community Listing" until reviewed.',
    tabBrowse: 'Browse Directory',
    tabRegister: 'Register as Service Provider',
    tabMine: 'My Service Listings',
    searchPlaceholder: 'Search plumber, tractor, borewell pump, village...',
    sourceAll: 'All (Live + Demo Samples)',
    sourceLive: 'Live Supabase Providers Only',
    sourceDemo: 'Demo Samples Only',
    providerName: 'Provider / Business Name',
    category: 'Service Category',
    district: 'Karnataka District',
    taluk: 'Taluk',
    village: 'Village / Town',
    phone: 'Contact Phone Number',
    availability: 'Availability Hours / Status',
    priceRange: 'Indicative Price / Wage Range (Optional)',
    description: 'Services Offered & Experience',
    submitBtn: 'Publish Service Listing',
    updateBtn: 'Update Service Listing',
    signInPrompt: 'Sign in with your citizen account to register your local service listing in Supabase.',
    savedNotice: 'Service listing published! Status: Unverified Community Listing.',
    updatedNotice: 'Service listing updated successfully.',
    emptyLive: 'No live community provider listings match your filters yet. Register a service or switch to All (Live + Demo Samples).',
  },
  kn: {
    tag: '15 ಸೇವಾ ವರ್ಗಗಳು • ಡೆಮೊ + ನೈಜ ಸೇವಾದಾರರು',
    eyebrow: 'ಸ್ಥಳೀಯ ಸೇವೆಗಳು ಮತ್ತು ಗ್ರಾಮೀಣ ಸಹಾಯ',
    title: 'ಹತ್ತಿರದ ಗ್ರಾಮೀಣ ಸೇವಾದಾರರನ್ನು ಹುಡುಕಿ',
    sub: 'ಕರ್ನಾಟಕದಾದ್ಯಂತ ಪ್ಲಂಬರ್, ಎಲೆಕ್ಟ್ರಿಷಿಯನ್, ಮೆಕ್ಯಾನಿಕ್, ಟ್ರ್ಯಾಕ್ಟರ್ ಬಾಡಿಗೆ, ಪಂಪ್ ದುರಸ್ತಿ, ಗಾರೆ ಕೆಲಸಗಾರರು ಮತ್ತು ದರ್ಜಿಗಳನ್ನು ಹುಡುಕಿ.',
    disclaimer:
      'ಡೆಮೊ ಮಾದರಿ ದಾಖಲೆಗಳು ಪ್ಲೇಸ್‌ಹೋಲ್ಡರ್ ಸಂಪರ್ಕಗಳನ್ನು ಮಾತ್ರ ಹೊಂದಿವೆ—ನಕಲಿ ಫೋನ್ ಸಂಖ್ಯೆಗಳನ್ನು ಎಂದಿಗೂ ಸೃಷ್ಟಿಸಲಾಗುವುದಿಲ್ಲ. ನೈಜ ಸೇವಾದಾರರು ನೋಂದಾಯಿಸಿದ ಪಟ್ಟಿಗಳು "Unverified Community Listing" ಎಂದು ತೋರಿಸಲ್ಪಡುತ್ತವೆ.',
    tabBrowse: 'ಸೇವಾ ಡೈರೆಕ್ಟರಿ ನೋಡಿ',
    tabRegister: 'ಸೇವಾದಾರರಾಗಿ ನೋಂದಾಯಿಸಿ',
    tabMine: 'ನನ್ನ ಸೇವಾ ಪಟ್ಟಿಗಳು',
    searchPlaceholder: 'ಪ್ಲಂಬರ್, ಟ್ರ್ಯಾಕ್ಟರ್, ಪಂಪ್, ಗ್ರಾಮ ಹುಡುಕಿ...',
    sourceAll: 'ಎಲ್ಲಾ (ನೈಜ + ಡೆಮೊ ಮಾದರಿ)',
    sourceLive: 'ನೈಜ ಸುಪಾಬೇಸ್ ಪಟ್ಟಿಗಳು ಮಾತ್ರ',
    sourceDemo: 'ಡೆಮೊ ಮಾದರಿಗಳು ಮಾತ್ರ',
    providerName: 'ಸೇವಾದಾರರ / ಅಂಗಡಿಯ ಹೆಸರು',
    category: 'ಸೇವಾ ವರ್ಗ',
    district: 'ಕರ್ನಾಟಕ ಜಿಲ್ಲೆ',
    taluk: 'ತಾಲೂಕು',
    village: 'ಗ್ರಾಮ / ಪಟ್ಟಣ',
    phone: 'ಸಂಪರ್ಕ ಫೋನ್ ಸಂಖ್ಯೆ',
    availability: 'ಲಭ್ಯತೆಯ ಸಮಯ / ಸ್ಥಿತಿ',
    priceRange: 'ಅಂದಾಜು ದರ / ಕೂಲಿ ಶ್ರೇಣಿ (ಐಚ್ಛಿಕ)',
    description: 'ನೀಡುವ ಸೇವೆಗಳು ಮತ್ತು ಅನುಭವ',
    submitBtn: 'ಸೇವಾ ಪಟ್ಟಿ ಪ್ರಕಟಿಸಿ',
    updateBtn: 'ಪಟ್ಟಿ ನವೀಕರಿಸಿ',
    signInPrompt: 'ನಿಮ್ಮ ಸ್ಥಳೀಯ ಸೇವೆಯನ್ನು Supabase ನಲ್ಲಿ ನೋಂದಾಯಿಸಲು ಲಾಗಿನ್ ಆಗಿ.',
    savedNotice: 'ಸೇವಾ ಪಟ್ಟಿ ಪ್ರಕಟಿಸಲಾಗಿದೆ! (Unverified Community Listing)',
    updatedNotice: 'ಸೇವಾ ಪಟ್ಟಿ ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ.',
    emptyLive: 'ಯಾವುದೇ ನೈಜ ಸೇವಾ ಪಟ್ಟಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ಹೊಸ ಪಟ್ಟಿ ಸೇರಿಸಿ ಅಥವಾ ಡೆಮೊ ಮಾದರಿಗಳನ್ನು ನೋಡಿ.',
  },
  hi: {
    tag: '15 सेवा श्रेणियाँ • डेमो + लाइव प्रदाता',
    eyebrow: 'स्थानीय सेवाएँ व ग्रामीण मदद',
    title: 'नज़दीकी ग्रामीण सेवा प्रदाता खोजें',
    sub: 'कर्नाटक भर में प्लंबर, इलेक्ट्रीशियन, मैकेनिक, ट्रैक्टर किराया, पंप मरम्मत, राजमिस्त्री, दर्जी और अन्य सेवाएँ खोजें।',
    disclaimer:
      'डेमो नमूना प्रविष्टियों में केवल सांकेतिक संपर्क दिखाए गए हैं—हम कभी भी नकली फ़ोन नंबर या सत्यापित पहचान नहीं बनाते। वास्तविक सेवा प्रदाता लाइव पंजीकरण कर सकते हैं।',
    tabBrowse: 'निर्देशिका देखें',
    tabRegister: 'सेवा प्रदाता पंजीकरण',
    tabMine: 'मेरी सेवा सूची',
    searchPlaceholder: 'प्लंबर, ट्रैक्टर, बोरवेल पंप, गाँव खोजें...',
    sourceAll: 'सभी (लाइव + डेमो नमूने)',
    sourceLive: 'केवल लाइव Supabase प्रदाता',
    sourceDemo: 'केवल डेमो नमूने',
    providerName: 'सेवा प्रदाता / व्यवसाय का नाम',
    category: 'सेवा श्रेणी',
    district: 'कर्नाटक जिला',
    taluk: 'तालुका',
    village: 'गाँव / कस्बा',
    phone: 'संपर्क फ़ोन नंबर',
    availability: 'उपलब्धता समय / स्थिति',
    priceRange: 'अनुमानित शुल्क सीमा (वैकल्पिक)',
    description: 'प्रदान की जाने वाली सेवाएँ व अनुभव',
    submitBtn: 'सेवा सूची प्रकाशित करें',
    updateBtn: 'सेवा सूची अपडेट करें',
    signInPrompt: 'Supabase में अपनी स्थानीय सेवा पंजीकृत करने के लिए लॉगिन करें।',
    savedNotice: 'सेवा सूची प्रकाशित हो गई! स्थिति: Unverified Community Listing.',
    updatedNotice: 'सेवा सूची सफलतापूर्वक अपडेट हो गई।',
    emptyLive: 'आपके फ़िल्टर से कोई लाइव प्रदाता नहीं मिला। नई सेवा जोड़ें या सभी देखें।',
  },
};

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

export default function LocalServices({ onBack, language = 'en', onRequireAuth }) {
  const { user, profile } = useAuth();
  const ui = pickLang(language, UI);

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
        setSchemaNotice(
          'Local services table is not initialized yet. Run supabase/migrations/002_local_services_and_trilingual.sql in Supabase SQL Editor. Showing DEMO SAMPLE records below.'
        );
      }
      setLiveServices([]);
    } else {
      setSchemaNotice('');
      setLiveServices(data || []);
    }
    setLoading(false);
  }, []);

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
      setFormError('Please provide a valid provider name, contact phone, and service description.');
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
        setFormNotice(ui.updatedNotice);
      } else {
        const { error } = await supabase.from('local_services').insert(payload);
        if (error) {
          if (isMissingTableError(error)) {
            throw new Error('Run supabase/migrations/002_local_services_and_trilingual.sql in Supabase SQL Editor first.');
          }
          throw error;
        }
        setFormNotice(ui.savedNotice);
      }

      setForm({ ...EMPTY_FORM, district: profile?.district || 'MYSORE' });
      setEditingId(null);
      await fetchServices();
      setTab('mine');
    } catch (err) {
      setFormError(err.message || 'Could not save service listing.');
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
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {pickLang(language, { en: 'Back to Dashboard', kn: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ', hi: 'डैशबोर्ड पर वापस जाएँ' })}
        </button>
        <span className="farming-tag">
          <Wrench size={15} /> {ui.tag}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon teal big-icon">
          <Wrench size={32} />
        </span>
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p>{ui.sub}</p>
      </section>

      <div className="disclaimer-banner">
        <ShieldAlert size={18} />
        <div>{ui.disclaimer}</div>
      </div>

      {schemaNotice && <div className="alert-warning center-alert">{schemaNotice}</div>}

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'browse' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('browse')}>
          <Search size={16} /> {ui.tabBrowse} ({filtered.length})
        </button>
        <button type="button" className={tab === 'register' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('register')}>
          <PlusCircle size={16} /> {ui.tabRegister}
        </button>
        <button type="button" className={tab === 'mine' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('mine')}>
          {ui.tabMine} ({myServices.length})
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
                placeholder={ui.searchPlaceholder}
              />
            </label>
            <div className="filter-selects">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">{pickLang(language, { en: 'All 15 Categories', kn: 'ಎಲ್ಲಾ 15 ವರ್ಗಗಳು', hi: 'सभी 15 श्रेणियाँ' })}</option>
                {LOCAL_SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>{pickLang(language, cat.label)}</option>
                ))}
              </select>
              <select value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)}>
                <option value="">{pickLang(language, { en: 'All Districts', kn: 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು', hi: 'सभी जिले' })}</option>
                {KARNATAKA_DISTRICTS_LIST.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select value={sourceMode} onChange={(e) => setSourceMode(e.target.value)}>
                <option value="all">{ui.sourceAll}</option>
                <option value="live">{ui.sourceLive}</option>
                <option value="demo">{ui.sourceDemo}</option>
              </select>
            </div>
          </section>

          {loading ? (
            <div className="center-state"><LoaderCircle className="spin" size={24} /> Loading local service listings...</div>
          ) : filtered.length === 0 ? (
            <div className="empty-box">
              <Wrench size={34} />
              <p>{ui.emptyLive}</p>
            </div>
          ) : (
            <div className="cards-grid">
              {filtered.map((item) => (
                <article className="data-card" key={item.id}>
                  <div className="card-top-badges">
                    <span className="badge badge-scope">{getCategoryLabel(item.category)}</span>
                    {item.isDemo ? (
                      <span className="badge badge-warning">DEMO SAMPLE</span>
                    ) : (
                      <span className="badge badge-verified"><CheckCircle2 size={12} /> {item.verification_status}</span>
                    )}
                  </div>

                  <h3>{item.provider_name}</h3>
                  <p className="card-meta">
                    <MapPin size={13} /> {item.village}{item.taluk ? `, ${item.taluk}` : ''}, {item.district}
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
          <h2>{editingId ? ui.updateBtn : ui.tabRegister}</h2>

          {!user ? (
            <div className="empty-box">
              <p>{ui.signInPrompt}</p>
              <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>
                {pickLang(language, { en: 'Sign In', kn: 'ಲಾಗಿನ್ ಮಾಡಿ', hi: 'लॉगिन करें' })}
              </button>
            </div>
          ) : (
            <form className="stack-form mt-12" onSubmit={handleSave}>
              <div className="two-col-grid">
                <label className="form-field">
                  <span>{ui.providerName}</span>
                  <input
                    type="text"
                    value={form.provider_name}
                    onChange={(e) => setForm({ ...form, provider_name: e.target.value })}
                    required
                  />
                </label>

                <label className="form-field">
                  <span>{ui.category}</span>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {LOCAL_SERVICE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>{pickLang(language, cat.label)}</option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>{ui.district}</span>
                  <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                    {KARNATAKA_DISTRICTS_LIST.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </label>

                <label className="form-field">
                  <span>{ui.taluk}</span>
                  <input
                    type="text"
                    value={form.taluk}
                    onChange={(e) => setForm({ ...form, taluk: e.target.value })}
                    placeholder="Optional"
                  />
                </label>

                <label className="form-field">
                  <span>{ui.village}</span>
                  <input
                    type="text"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    required
                  />
                </label>

                <label className="form-field">
                  <span>{ui.phone}</span>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    required
                  />
                </label>

                <label className="form-field">
                  <span>{ui.availability}</span>
                  <input
                    type="text"
                    value={form.availability}
                    onChange={(e) => setForm({ ...form, availability: e.target.value })}
                  />
                </label>

                <label className="form-field">
                  <span>{ui.priceRange}</span>
                  <input
                    type="text"
                    value={form.price_range}
                    onChange={(e) => setForm({ ...form, price_range: e.target.value })}
                    placeholder="e.g., ₹400–₹800 per visit"
                  />
                </label>
              </div>

              <label className="form-field">
                <span>{ui.description}</span>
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
                  {editingId ? ui.updateBtn : ui.submitBtn}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
                  >
                    {pickLang(language, { en: 'Cancel', kn: 'ರದ್ದುಮಾಡಿ', hi: 'रद्द करें' })}
                  </button>
                )}
              </div>
            </form>
          )}
        </section>
      )}

      {tab === 'mine' && (
        <section className="card-panel">
          <h2>{ui.tabMine}</h2>
          {!user ? (
            <div className="empty-box">{ui.signInPrompt}</div>
          ) : myServices.length === 0 ? (
            <div className="empty-box">You have not registered any local service listing yet.</div>
          ) : (
            <div className="stack-list mt-12">
              {myServices.map((item) => (
                <div className="match-card tracker-row" key={item.id}>
                  <div>
                    <span className="badge badge-scope">{getCategoryLabel(item.category)}</span>
                    <h3>{item.provider_name}</h3>
                    <p className="card-meta">{item.village}, {item.district} • {item.phone}</p>
                  </div>
                  <div className="action-btn-group">
                    <button type="button" className="secondary-btn btn-sm" onClick={() => startEdit(item)}>
                      <Edit3 size={14} /> Edit
                    </button>
                    <button type="button" className="danger-btn btn-sm" onClick={() => handleDelete(item.id)}>
                      <Trash2 size={14} /> Delete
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
