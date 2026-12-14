import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft, ShoppingBasket, Search, PlusCircle, Sparkles,
  Trash2, Edit3, MessageCircle, LoaderCircle, Image as ImageIcon,
  X, MapPin, AlertTriangle, Wrench
} from 'lucide-react';
import { apiGet, apiPost, isMissingTableError } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, pickLang, formatDistrict } from '../i18n';
import { useLanguage } from '../context/LanguageContext';
import { MARKETPLACE_CATEGORY_GROUPS, DEMO_MARKETPLACE_LISTINGS } from '../data/ruralMarketplaceData';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  title: '',
  category: 'Agricultural products',
  quantity: '50',
  unit: 'kg',
  price: '',
  district: 'MYSORE',
  village: '',
  sellerContact: '',
  description: '',
  status: 'active',
};

export default function Marketplace({ onBack, onRequireAuth, onOpenLocalServices }) {
  const { user, profile } = useAuth();
  const { language, t } = useLanguage();

  const [tab, setTab] = useState('browse');
  const [listings, setListings] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [schemaNotice, setSchemaNotice] = useState('');

  const [q, setQ] = useState('');
  const [expandedTerms, setExpandedTerms] = useState([]);
  const [groupFilter, setGroupFilter] = useState('');
  const [subFilter, setSubFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [sourceMode, setSourceMode] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const [form, setForm] = useState({
    ...EMPTY_FORM,
    district: profile?.district || 'MYSORE',
    village: profile?.village || '',
    sellerContact: profile?.phone || '',
  });
  const [editingId, setEditingId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [generatingCopy, setGeneratingCopy] = useState(false);
  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');

  const [selectedListing, setSelectedListing] = useState(null);
  const [inquiryMsg, setInquiryMsg] = useState('');
  const [buyerContact, setBuyerContact] = useState(profile?.phone || '');
  const [sendingInquiry, setSendingInquiry] = useState(false);
  const [inquiryNotice, setInquiryNotice] = useState('');

  const fetchListings = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('marketplace_listings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      if (isMissingTableError(error)) {
        setSchemaNotice(t('marketplace.schemaMissing'));
      }
      setListings([]);
    } else {
      setSchemaNotice('');
      setListings(data || []);
    }
    setLoading(false);
  }, [t]);

  const fetchInquiries = useCallback(async () => {
    if (!user) {
      setInquiries([]);
      return;
    }
    const { data } = await supabase
      .from('marketplace_inquiries')
      .select('*')
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order('created_at', { ascending: false });
    if (data) setInquiries(data);
  }, [user]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries]);

  useEffect(() => {
    if (!q.trim()) {
      setExpandedTerms([]);
      return;
    }
    const timer = setTimeout(() => {
      apiGet(`/api/marketplace/expand-query?q=${encodeURIComponent(q)}`)
        .then((res) => setExpandedTerms(res.expandedTerms || []))
        .catch(() => setExpandedTerms([q.trim().toLowerCase()]));
    }, 200);
    return () => clearTimeout(timer);
  }, [q]);

  const activeGroupObj = MARKETPLACE_CATEGORY_GROUPS.find((g) => g.id === groupFilter);
  const availableSubcategories = activeGroupObj
    ? activeGroupObj.subcategories
    : MARKETPLACE_CATEGORY_GROUPS.flatMap((g) => g.subcategories);

  const combinedListings = [
    ...(sourceMode !== 'demo' ? listings.map((l) => ({ ...l, isDemo: false })) : []),
    ...(sourceMode !== 'live' ? DEMO_MARKETPLACE_LISTINGS : []),
  ];

  const filteredListings = combinedListings
    .filter((item) => {
      if (item.status !== 'active' && item.seller_id !== user?.id) return false;
      if (groupFilter && item.category !== groupFilter) return false;
      if (subFilter) {
        const haySub = `${item.subcategory || ''} ${item.title} ${item.description}`.toLowerCase();
        if (!haySub.includes(subFilter.toLowerCase())) return false;
      }
      if (districtFilter && item.district !== districtFilter) return false;
      if (q.trim()) {
        const hay = `${item.title} ${item.description} ${item.category} ${item.subcategory || ''} ${item.district} ${item.village}`.toLowerCase();
        const terms = expandedTerms.length > 0 ? expandedTerms : [q.trim().toLowerCase()];
        if (!terms.some((term) => hay.includes(term))) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return Number(a.price) - Number(b.price);
      if (sortBy === 'price_desc') return Number(b.price) - Number(a.price);
      return 0;
    });

  const myListings = listings.filter((item) => user && item.seller_id === user.id);

  async function generateAiDescription() {
    setGeneratingCopy(true);
    setFormError('');
    try {
      const data = await apiPost('/api/marketplace/generate-description', form);
      setForm((prev) => ({ ...prev, description: data.description }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setGeneratingCopy(false);
    }
  }

  async function handleSaveListing(e) {
    e.preventDefault();
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setFormError('');
    setFormNotice('');

    if (Number(form.quantity) <= 0 || Number(form.price) < 0) {
      setFormError(t('marketplace.invalidQtyPrice'));
      return;
    }

    setSaving(true);
    try {
      let imageUrl = editingId
        ? listings.find((l) => l.id === editingId)?.image_url || ''
        : '';

      if (imageFile) {
        const ext = imageFile.name.split('.').pop() || 'jpg';
        const filePath = `${user.id}/${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from('marketplace-images')
          .upload(filePath, imageFile, { upsert: true });

        if (uploadErr) {
          throw new Error(uploadErr.message);
        }
        const { data: pub } = supabase.storage
          .from('marketplace-images')
          .getPublicUrl(filePath);
        imageUrl = pub.publicUrl;
      }

      const payload = {
        seller_id: user.id,
        seller_name: profile?.full_name || user.email?.split('@')[0] || 'Rural Seller',
        seller_contact: form.sellerContact.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        quantity: Number(form.quantity),
        unit: form.unit,
        price: Number(form.price),
        district: form.district,
        village: form.village.trim(),
        image_url: imageUrl,
        status: form.status || 'active',
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from('marketplace_listings')
          .update(payload)
          .eq('id', editingId)
          .eq('seller_id', user.id);
        if (error) throw error;
        setFormNotice(t('marketplace.listingUpdated'));
      } else {
        const { error } = await supabase.from('marketplace_listings').insert(payload);
        if (error) throw error;
        setFormNotice(t('marketplace.listingPublished'));
      }

      setForm({ ...EMPTY_FORM, district: profile?.district || 'MYSORE' });
      setEditingId(null);
      setImageFile(null);
      await fetchListings();
      setTab('seller');
    } catch (err) {
      setFormError(err.message || t('marketplace.listingSaveErr'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteListing(id) {
    if (!user) return;
    const { error } = await supabase
      .from('marketplace_listings')
      .delete()
      .eq('id', id)
      .eq('seller_id', user.id);
    if (!error) {
      setListings((prev) => prev.filter((l) => l.id !== id));
    }
  }

  async function toggleSoldStatus(listing) {
    if (!user) return;
    const nextStatus = listing.status === 'active' ? 'sold' : 'active';
    const { error } = await supabase
      .from('marketplace_listings')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', listing.id)
      .eq('seller_id', user.id);
    if (!error) {
      setListings((prev) => prev.map((l) => (l.id === listing.id ? { ...l, status: nextStatus } : l)));
    }
  }

  function startEdit(listing) {
    setEditingId(listing.id);
    setForm({
      title: listing.title,
      category: listing.category,
      quantity: String(listing.quantity),
      unit: listing.unit,
      price: String(listing.price),
      district: listing.district,
      village: listing.village || '',
      sellerContact: listing.seller_contact,
      description: listing.description,
      status: listing.status || 'active',
    });
    setTab('create');
  }

  async function sendInquiry(e) {
    e.preventDefault();
    if (!user) {
      onRequireAuth?.();
      return;
    }
    if (!selectedListing || selectedListing.isDemo) return;
    setSendingInquiry(true);
    setInquiryNotice('');
    try {
      const { error } = await supabase.from('marketplace_inquiries').insert({
        listing_id: selectedListing.id,
        buyer_id: user.id,
        seller_id: selectedListing.seller_id,
        buyer_name: profile?.full_name || user.email?.split('@')[0] || 'Buyer',
        buyer_contact: buyerContact.trim(),
        message: inquiryMsg.trim(),
      });
      if (error) throw error;
      setInquiryNotice(t('marketplace.inquirySentMsg'));
      setInquiryMsg('');
      fetchInquiries();
    } catch (err) {
      setInquiryNotice(err.message);
    } finally {
      setSendingInquiry(false);
    }
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>
        <span className="farming-tag">
          <ShoppingBasket size={15} /> {t('marketplace.tag')}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon red big-icon">
          <ShoppingBasket size={32} />
        </span>
        <p className="eyebrow">{t('marketplace.eyebrow')}</p>
        <h1>{t('marketplace.title')}</h1>
        <p>{t('marketplace.sub')}</p>
      </section>

      <div className="disclaimer-banner">
        <AlertTriangle size={18} />
        <div>{t('marketplace.demoNotice')}</div>
      </div>

      {onOpenLocalServices && (
        <div className="info-card-banner">
          <div>
            <strong><Wrench size={16} /> {t('localServicesNav')}</strong>
            <p>{t('marketplace.localServicesBanner')}</p>
          </div>
          <button type="button" className="secondary-btn" onClick={onOpenLocalServices}>
            <Wrench size={15} /> {t('marketplace.localServicesBtn')}
          </button>
        </div>
      )}

      {schemaNotice && <div className="alert-warning center-alert">{schemaNotice}</div>}

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'browse' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('browse')}>
          <Search size={16} /> {t('marketplace.tabBrowse')} ({filteredListings.length})
        </button>
        <button type="button" className={tab === 'create' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('create')}>
          <PlusCircle size={16} /> {editingId ? t('marketplace.tabEdit') : t('marketplace.tabCreate')}
        </button>
        <button type="button" className={tab === 'seller' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('seller')}>
          {t('marketplace.tabSeller')} ({myListings.length})
        </button>
        <button type="button" className={tab === 'buyer' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('buyer')}>
          {t('marketplace.tabBuyer')}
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
                placeholder={t('marketplace.searchPlaceholder')}
              />
            </label>
            <div className="filter-selects">
              <select
                value={groupFilter}
                onChange={(e) => { setGroupFilter(e.target.value); setSubFilter(''); }}
              >
                <option value="">{t('marketplace.allGroups')}</option>
                {MARKETPLACE_CATEGORY_GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>{pickLang(language, g.label)}</option>
                ))}
              </select>

              <select value={subFilter} onChange={(e) => setSubFilter(e.target.value)}>
                <option value="">{t('marketplace.allSubs')}</option>
                {availableSubcategories.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>

              <select value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)}>
                <option value="">{t('marketplace.allDistricts')}</option>
                {KARNATAKA_DISTRICTS_LIST.map((d) => (
                  <option key={d} value={d}>{formatDistrict(d, language)}</option>
                ))}
              </select>

              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="newest">{t('marketplace.sortNewest')}</option>
                <option value="price_asc">{t('marketplace.sortPriceAsc')}</option>
                <option value="price_desc">{t('marketplace.sortPriceDesc')}</option>
              </select>

              <select value={sourceMode} onChange={(e) => setSourceMode(e.target.value)}>
                <option value="all">{t('marketplace.sourceAll')}</option>
                <option value="live">{t('marketplace.sourceLive')}</option>
                <option value="demo">{t('marketplace.sourceDemo')}</option>
              </select>
            </div>
          </section>

          {expandedTerms.length > 1 && (
            <p className="results-count">
              {t('marketplace.expandedSearch', { terms: expandedTerms.join(', ') })}
            </p>
          )}

          {loading ? (
            <div className="center-state">
              <LoaderCircle className="spin" size={24} /> {t('marketplace.loadingListings')}
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="empty-box">
              <ShoppingBasket size={36} />
              <h3>{t('marketplace.emptyTitle')}</h3>
              <p>{t('marketplace.emptySub')}</p>
              <button type="button" className="primary-btn" onClick={() => setTab('create')}>
                <PlusCircle size={17} /> {t('marketplace.tabCreate')}
              </button>
            </div>
          ) : (
            <div className="cards-grid">
              {filteredListings.map((item) => (
                <article className="data-card" key={item.id}>
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.title} className="listing-thumb" />
                  ) : (
                    <div className="listing-thumb placeholder-thumb">
                      <ImageIcon size={28} />
                      <small>{item.subcategory || item.category}</small>
                    </div>
                  )}
                  <div className="card-top-badges">
                    <span className="badge badge-scope">{item.subcategory || item.category}</span>
                    {item.isDemo ? (
                      <span className="badge badge-warning">{t('marketplace.demoBadge')}</span>
                    ) : (
                      <span className="badge badge-verified">{t('marketplace.liveBadge')}</span>
                    )}
                    <span className="price-tag">₹{Number(item.price).toLocaleString('en-IN')} / {item.unit}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p className="card-meta">
                    <MapPin size={13} /> {item.village ? `${item.village}, ` : ''}
                    {formatDistrict(item.district, language)} • {t('marketplace.qtyLabel')}: {item.quantity} {item.unit}
                    {item.availability ? ` • ${item.availability}` : ''}
                  </p>
                  <p className="card-excerpt">{item.description.slice(0, 125)}...</p>
                  <div className="card-footer-actions">
                    <button
                      type="button"
                      className="primary-btn btn-sm"
                      onClick={() => { setSelectedListing(item); setInquiryNotice(''); }}
                    >
                      {t('marketplace.viewAndContact')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'create' && (
        <section className="card-panel narrow-panel">
          <h2>{editingId ? t('marketplace.editYourListing') : t('marketplace.tabCreate')}</h2>

          {!user ? (
            <div className="empty-box">
              <p>{t('marketplace.signInToList')}</p>
              <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>
                {t('signInRequiredBtn')}
              </button>
            </div>
          ) : (
            <form className="stack-form mt-12" onSubmit={handleSaveListing}>
              <div className="two-col-grid">
                <label className="form-field">
                  <span>{t('marketplace.productName')}</span>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder={t('marketplace.productNamePh')}
                    required
                  />
                </label>
                <label className="form-field">
                  <span>{t('marketplace.categoryGroup')}</span>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {MARKETPLACE_CATEGORY_GROUPS.map((g) => (
                      <option key={g.id} value={g.id}>{pickLang(language, g.label)}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>{t('marketplace.quantity')}</span>
                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    required
                  />
                </label>
                <label className="form-field">
                  <span>{t('marketplace.unit')}</span>
                  <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                    <option value="kg">kg</option>
                    <option value="quintal">quintal</option>
                    <option value="litre">litre</option>
                    <option value="dozen">dozen</option>
                    <option value="piece">piece</option>
                    <option value="bag">bag</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>{t('marketplace.pricePerUnit', { unit: form.unit })}</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder={t('marketplace.pricePh')}
                    required
                  />
                </label>
                <label className="form-field">
                  <span>{t('marketplace.sellerContact')}</span>
                  <input
                    type="text"
                    value={form.sellerContact}
                    onChange={(e) => setForm({ ...form, sellerContact: e.target.value })}
                    placeholder={t('marketplace.sellerContactPh')}
                    required
                  />
                </label>
                <label className="form-field">
                  <span>{t('marketplace.district')}</span>
                  <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                    {KARNATAKA_DISTRICTS_LIST.map((d) => (
                      <option key={d} value={d}>{formatDistrict(d, language)}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>{t('marketplace.villageTown')}</span>
                  <input
                    type="text"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    placeholder={t('marketplace.villagePh')}
                    required
                  />
                </label>
              </div>

              <label className="form-field">
                <span>{t('marketplace.productImage')}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </label>

              <div className="form-field">
                <div className="label-with-action">
                  <span>{t('marketplace.productDesc')}</span>
                  <button type="button" className="icon-chip-btn" onClick={generateAiDescription} disabled={generatingCopy}>
                    {generatingCopy ? <LoaderCircle className="spin" size={14} /> : <Sparkles size={14} />}
                    {t('marketplace.aiGenerateDesc')}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={t('marketplace.productDescPh')}
                  required
                />
              </div>

              {formError && <div className="alert-error">{formError}</div>}
              {formNotice && <div className="alert-success">{formNotice}</div>}

              <div className="modal-actions-row">
                <button type="submit" className="primary-btn" disabled={saving}>
                  {saving ? <LoaderCircle className="spin" size={17} /> : <PlusCircle size={17} />}
                  {editingId ? t('marketplace.saveChanges') : t('marketplace.publishListing')}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
                  >
                    {t('marketplace.cancelEdit')}
                  </button>
                )}
              </div>
            </form>
          )}
        </section>
      )}

      {tab === 'seller' && (
        <section className="card-panel">
          <h2>{t('marketplace.tabSeller')}</h2>
          {!user ? (
            <div className="empty-box">{t('marketplace.sellerSignInEmpty')}</div>
          ) : myListings.length === 0 ? (
            <div className="empty-box">{t('marketplace.sellerNoListings')}</div>
          ) : (
            <div className="stack-list mt-12">
              {myListings.map((item) => (
                <div className="match-card tracker-row" key={item.id}>
                  <div>
                    <span className="badge badge-scope">{item.status}</span>
                    <h3>{item.title} — ₹{item.price}/{item.unit}</h3>
                    <p className="card-meta">
                      {t('marketplace.qtyLabel')}: {item.quantity} {item.unit} • {item.village}, {formatDistrict(item.district, language)}
                    </p>
                  </div>
                  <div className="action-btn-group">
                    <button type="button" className="secondary-btn btn-sm" onClick={() => toggleSoldStatus(item)}>
                      {item.status === 'active' ? t('marketplace.markSold') : t('marketplace.markActive')}
                    </button>
                    <button type="button" className="secondary-btn btn-sm" onClick={() => startEdit(item)}>
                      <Edit3 size={14} /> {t('editBtn')}
                    </button>
                    <button type="button" className="danger-btn btn-sm" onClick={() => handleDeleteListing(item.id)}>
                      <Trash2 size={14} /> {t('deleteBtn')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {user && inquiries.filter((i) => i.seller_id === user.id).length > 0 && (
            <>
              <h3 className="mt-16">{t('marketplace.incomingInquiries')}</h3>
              <div className="stack-list">
                {inquiries
                  .filter((i) => i.seller_id === user.id)
                  .map((inq) => (
                    <div className="match-card" key={inq.id}>
                      <strong>{t('marketplace.fromBuyer', { name: inq.buyer_name, contact: inq.buyer_contact })}</strong>
                      <p>{inq.message}</p>
                      <small className="muted-sm">{new Date(inq.created_at).toLocaleString()}</small>
                    </div>
                  ))}
              </div>
            </>
          )}
        </section>
      )}

      {tab === 'buyer' && (
        <section className="card-panel">
          <h2>{t('marketplace.tabBuyer')}</h2>
          {!user ? (
            <div className="empty-box">{t('marketplace.buyerSignInEmpty')}</div>
          ) : inquiries.filter((i) => i.buyer_id === user.id).length === 0 ? (
            <div className="empty-box">{t('marketplace.buyerNoInquiries')}</div>
          ) : (
            <div className="stack-list mt-12">
              {inquiries
                .filter((i) => i.buyer_id === user.id)
                .map((inq) => (
                  <div className="match-card" key={inq.id}>
                    <strong>{t('marketplace.inquiryStatus', { status: inq.status })}</strong>
                    <p>{inq.message}</p>
                    <small className="muted-sm">{new Date(inq.created_at).toLocaleString()}</small>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {selectedListing && (
        <div className="modal-backdrop" onClick={() => setSelectedListing(null)}>
          <section className="module-modal wide-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setSelectedListing(null)} aria-label={t('close')}>
              <X size={20} />
            </button>
            {selectedListing.image_url && (
              <img src={selectedListing.image_url} alt={selectedListing.title} className="listing-hero-img" />
            )}
            <div className="card-top-badges">
              <span className="badge badge-scope">{selectedListing.category}</span>
              {selectedListing.isDemo ? (
                <span className="badge badge-warning">{t('marketplace.demoBadge')}</span>
              ) : (
                <span className="badge badge-verified">{t('marketplace.liveBadge')}</span>
              )}
              <span className="price-tag">₹{Number(selectedListing.price).toLocaleString('en-IN')} / {selectedListing.unit}</span>
            </div>
            <h2>{selectedListing.title}</h2>
            <p className="card-meta">
              {t('marketplace.sellerLabel')}: {selectedListing.seller_name}{' '}
              {selectedListing.seller_type ? `(${selectedListing.seller_type})` : ''} •{' '}
              {selectedListing.village}, {formatDistrict(selectedListing.district, language)} • {t('marketplace.qtyLabel')}:{' '}
              {selectedListing.quantity} {selectedListing.unit}
            </p>
            <p className="detail-text mt-12">{selectedListing.description}</p>

            {selectedListing.isDemo ? (
              <div className="alert-warning mt-16">
                <AlertTriangle size={18} />
                <div>
                  <strong>{t('marketplace.demoDetailWarningTitle')}</strong>{' '}
                  {t('marketplace.demoDetailWarningBody')}
                </div>
              </div>
            ) : (
              <>
                <div className="module-info">
                  <strong>{t('marketplace.sellerContactTitle')}</strong>
                  <span>{selectedListing.seller_contact}</span>
                </div>

                <form className="stack-form mt-16" onSubmit={sendInquiry}>
                  <h4><MessageCircle size={16} /> {t('marketplace.contactSellerTitle')}</h4>
                  <input
                    type="text"
                    value={buyerContact}
                    onChange={(e) => setBuyerContact(e.target.value)}
                    placeholder={t('marketplace.buyerContactPh')}
                    required
                  />
                  <textarea
                    rows={2}
                    value={inquiryMsg}
                    onChange={(e) => setInquiryMsg(e.target.value)}
                    placeholder={t('marketplace.inquiryMsgPh')}
                    required
                  />
                  {inquiryNotice && <div className="alert-success">{inquiryNotice}</div>}
                  <button type="submit" className="primary-btn" disabled={sendingInquiry}>
                    {sendingInquiry ? <LoaderCircle className="spin" size={16} /> : null}
                    {t('marketplace.sendMessageBtn')}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
