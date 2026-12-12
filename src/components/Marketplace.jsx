import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft, ShoppingBasket, Search, PlusCircle, Sparkles,
  Trash2, Edit3, MessageCircle, LoaderCircle, Image as ImageIcon,
  X, MapPin, AlertTriangle
} from 'lucide-react';
import { apiGet, apiPost, isMissingTableError } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, pickLang } from '../utils/i18n';
import { MARKETPLACE_CATEGORY_GROUPS, DEMO_MARKETPLACE_LISTINGS } from '../data/ruralMarketplaceData';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const UI = {
  en: {
    tag: '32 DEMO + LIVE SUPABASE LISTINGS',
    eyebrow: 'RURAL MARKETPLACE',
    title: 'Connect Farmers, Rural Sellers & Buyers',
    sub: 'Explore Karnataka agricultural produce, livestock & dairy, farming inputs, and handmade village goods—with real Supabase listings kept clearly separate from demo data.',
    demoNotice:
      'Listings tagged DEMO DATA are illustrative Karnataka demonstration items and do NOT represent verified live market prices or active real sellers. Real seller listings submitted via Supabase are labelled LIVE LISTING.',
    tabBrowse: 'Browse Products',
    tabCreate: 'Add Product Listing',
    tabSeller: 'Seller Dashboard',
    tabBuyer: 'Buyer Inquiries',
    searchPlaceholder: 'AI bilingual search (rice / ಅಕ್ಕಿ / चावल, ragi, coconut, manure)...',
    allGroups: 'All Category Groups',
    allSubs: 'All Subcategories',
    allDistricts: 'All Districts',
    sortNewest: 'Sort: Featured / Newest',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    sourceAll: 'All (Live + 32 Demo)',
    sourceLive: 'Live Supabase Listings Only',
    sourceDemo: 'Demo Dataset Only (32)',
    emptyTitle: 'No matching marketplace products found',
    emptySub: 'Try clearing filters or post a live product listing using your citizen account.',
  },
  kn: {
    tag: '32 ಡೆಮೊ + ನೈಜ ಸುಪಾಬೇಸ್ ಪಟ್ಟಿಗಳು',
    eyebrow: 'ಗ್ರಾಮೀಣ ಮಾರುಕಟ್ಟೆ',
    title: 'ರೈತರು, ಗ್ರಾಮೀಣ ಮಾರಾಟಗಾರರು ಮತ್ತು ಖರೀದಿದಾರರ ನೇರ ಸಂಪರ್ಕ',
    sub: 'ಕರ್ನಾಟಕದ ಕೃಷಿ ಉತ್ಪನ್ನಗಳು, ಹೈನುಗಾರಿಕೆ, ಕೃಷಿ ಪರಿಕರಗಳು ಮತ್ತು ಕರಕುಶಲ ವಸ್ತುಗಳನ್ನು ಹುಡುಕಿ. ಡೆಮೊ ಡೇಟಾ ಮತ್ತು ನೈಜ ಪಟ್ಟಿಗಳನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಪ್ರತ್ಯೇಕಿಸಲಾಗಿದೆ.',
    demoNotice:
      'DEMO DATA ಎಂದು ಗುರುತಿಸಲಾದ ಪಟ್ಟಿಗಳು ಮಾದರಿ ಪ್ರದರ್ಶನಕ್ಕೆ ಮಾತ್ರ—ಇವು ನೈಜ ಮಾರುಕಟ್ಟೆ ದರಗಳಲ್ಲ. ರೈತರು/ಬಳಕೆದಾರರು ಪ್ರಕಟಿಸಿದ ನೈಜ ಪಟ್ಟಿಗಳು LIVE LISTING ಎಂದು ತೋರಿಸಲ್ಪಡುತ್ತವೆ.',
    tabBrowse: 'ಉತ್ಪನ್ನಗಳನ್ನು ನೋಡಿ',
    tabCreate: 'ಉತ್ಪನ್ನ ಮಾರಾಟ ಮಾಡಿ',
    tabSeller: 'ಮಾರಾಟಗಾರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    tabBuyer: 'ಖರೀದಿದಾರರ ವಿಚಾರಣೆಗಳು',
    searchPlaceholder: 'ಅಕ್ಕಿ, ರಾಗಿ, ತೆಂಗಿನಕಾಯಿ, rice, manure ಹುಡುಕಿ...',
    allGroups: 'ಎಲ್ಲಾ ಪ್ರಮುಖ ವರ್ಗಗಳು',
    allSubs: 'ಎಲ್ಲಾ ಉಪ-ವರ್ಗಗಳು',
    allDistricts: 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು',
    sortNewest: 'ಕ್ರಮ: ಹೊಸದು / ಪ್ರಮುಖ',
    sortPriceAsc: 'ಬೆಲೆ: ಕಡಿಮೆಯಿಂದ ಹೆಚ್ಚು',
    sortPriceDesc: 'ಬೆಲೆ: ಹೆಚ್ಚಿನಿಂದ ಕಡಿಮೆ',
    sourceAll: 'ಎಲ್ಲಾ (ನೈಜ + 32 ಡೆಮೊ)',
    sourceLive: 'ನೈಜ ಸುಪಾಬೇಸ್ ಪಟ್ಟಿಗಳು ಮಾತ್ರ',
    sourceDemo: 'ಡೆಮೊ ಡೇಟಾಸೆಟ್ ಮಾತ್ರ (32)',
    emptyTitle: 'ಹೊಂದಾಣಿಕೆಯ ಉತ್ಪನ್ನಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    emptySub: 'ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಬದಲಾಯಿಸಿ ಅಥವಾ ನಿಮ್ಮ ಖಾತೆಯಿಂದ ಹೊಸ ಪಟ್ಟಿ ಸೇರಿಸಿ.',
  },
  hi: {
    tag: '32 डेमो + लाइव Supabase सूची',
    eyebrow: 'ग्रामीण बाज़ार',
    title: 'किसानों, ग्रामीण विक्रेताओं और खरीदारों को जोड़ें',
    sub: 'कर्नाटक के कृषि उत्पाद, पशुपालन व डेयरी, कृषि संसाधन और हस्तशिल्प उत्पाद देखें। डेमो डेटा को लाइव सूची से स्पष्ट रूप से अलग रखा गया है।',
    demoNotice:
      'DEMO DATA चिह्नित उत्पाद केवल उदाहरण के लिए हैं और वास्तविक लाइव बाज़ार कीमतें नहीं हैं। उपयोगकर्ताओं द्वारा प्रकाशित वास्तविक उत्पाद LIVE LISTING के रूप में दिखते हैं।',
    tabBrowse: 'उत्पाद देखें',
    tabCreate: 'उत्पाद जोड़ें',
    tabSeller: 'विक्रेता डैशबोर्ड',
    tabBuyer: 'खरीदार पूछताछ',
    searchPlaceholder: 'खोजें (rice / ಅಕ್ಕಿ / चावल, ragi, coconut, manure)...',
    allGroups: 'सभी मुख्य श्रेणियाँ',
    allSubs: 'सभी उप-श्रेणियाँ',
    allDistricts: 'सभी जिले',
    sortNewest: 'क्रम: नवीनतम',
    sortPriceAsc: 'कीमत: कम से अधिक',
    sortPriceDesc: 'कीमत: अधिक से कम',
    sourceAll: 'सभी (लाइव + 32 डेमो)',
    sourceLive: 'केवल लाइव Supabase सूची',
    sourceDemo: 'केवल डेमो डेटासेट (32)',
    emptyTitle: 'कोई उत्पाद नहीं मिला',
    emptySub: 'फ़िल्टर बदलें या अपने खाते से नया उत्पाद जोड़ें।',
  },
};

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

export default function Marketplace({ onBack, language = 'en', onRequireAuth }) {
  const { user, profile } = useAuth();
  const ui = pickLang(language, UI);

  const [tab, setTab] = useState('browse');
  const [listings, setListings] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [schemaNotice, setSchemaNotice] = useState('');

  // Filters & Sorting
  const [q, setQ] = useState('');
  const [expandedTerms, setExpandedTerms] = useState([]);
  const [groupFilter, setGroupFilter] = useState('');
  const [subFilter, setSubFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [sourceMode, setSourceMode] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Create / Edit Form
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

  // Product Detail & Contact Modal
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
        setSchemaNotice(
          'Live Supabase marketplace table is not initialized yet. Run supabase/migrations/001_initial_schema.sql in SQL Editor. Showing 32 DEMO DATA items below.'
        );
      }
      setListings([]);
    } else {
      setSchemaNotice('');
      setListings(data || []);
    }
    setLoading(false);
  }, []);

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
        if (!terms.some((t) => hay.includes(t))) return false;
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
      setFormError('Quantity must be greater than 0 and price cannot be negative.');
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
          throw new Error(`Image upload failed: ${uploadErr.message}`);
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
        setFormNotice('Listing updated successfully.');
      } else {
        const { error } = await supabase.from('marketplace_listings').insert(payload);
        if (error) throw error;
        setFormNotice('Product listed in the live marketplace!');
      }

      setForm({ ...EMPTY_FORM, district: profile?.district || 'MYSORE' });
      setEditingId(null);
      setImageFile(null);
      await fetchListings();
      setTab('seller');
    } catch (err) {
      setFormError(err.message || 'Could not save listing.');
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
      setInquiryNotice('Inquiry sent to seller! You can track it under Buyer Inquiries.');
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
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {pickLang(language, { en: 'Back to Dashboard', kn: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ', hi: 'डैशबोर्ड पर वापस जाएँ' })}
        </button>
        <span className="farming-tag">
          <ShoppingBasket size={15} /> {ui.tag}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon red big-icon">
          <ShoppingBasket size={32} />
        </span>
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p>{ui.sub}</p>
      </section>

      <div className="disclaimer-banner">
        <AlertTriangle size={18} />
        <div>{ui.demoNotice}</div>
      </div>

      {schemaNotice && <div className="alert-warning center-alert">{schemaNotice}</div>}

      <div className="tab-pills center-tabs">
        <button type="button" className={tab === 'browse' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('browse')}>
          <Search size={16} /> {ui.tabBrowse} ({filteredListings.length})
        </button>
        <button type="button" className={tab === 'create' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('create')}>
          <PlusCircle size={16} /> {editingId ? 'Edit Listing' : ui.tabCreate}
        </button>
        <button type="button" className={tab === 'seller' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('seller')}>
          {ui.tabSeller} ({myListings.length})
        </button>
        <button type="button" className={tab === 'buyer' ? 'tab-pill active' : 'tab-pill'} onClick={() => setTab('buyer')}>
          {ui.tabBuyer}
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
              <select
                value={groupFilter}
                onChange={(e) => { setGroupFilter(e.target.value); setSubFilter(''); }}
              >
                <option value="">{ui.allGroups}</option>
                {MARKETPLACE_CATEGORY_GROUPS.map((g) => (
                  <option key={g.id} value={g.id}>{pickLang(language, g.label)}</option>
                ))}
              </select>

              <select value={subFilter} onChange={(e) => setSubFilter(e.target.value)}>
                <option value="">{ui.allSubs}</option>
                {availableSubcategories.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>

              <select value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)}>
                <option value="">{ui.allDistricts}</option>
                {KARNATAKA_DISTRICTS_LIST.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>

              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="newest">{ui.sortNewest}</option>
                <option value="price_asc">{ui.sortPriceAsc}</option>
                <option value="price_desc">{ui.sortPriceDesc}</option>
              </select>

              <select value={sourceMode} onChange={(e) => setSourceMode(e.target.value)}>
                <option value="all">{ui.sourceAll}</option>
                <option value="live">{ui.sourceLive}</option>
                <option value="demo">{ui.sourceDemo}</option>
              </select>
            </div>
          </section>

          {expandedTerms.length > 1 && (
            <p className="results-count">
              Multilingual search expanded to: {expandedTerms.join(', ')}
            </p>
          )}

          {loading ? (
            <div className="center-state"><LoaderCircle className="spin" size={24} /> Loading marketplace listings...</div>
          ) : filteredListings.length === 0 ? (
            <div className="empty-box">
              <ShoppingBasket size={36} />
              <h3>{ui.emptyTitle}</h3>
              <p>{ui.emptySub}</p>
              <button type="button" className="primary-btn" onClick={() => setTab('create')}>
                <PlusCircle size={17} /> {ui.tabCreate}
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
                      <span className="badge badge-warning">DEMO DATA</span>
                    ) : (
                      <span className="badge badge-verified">LIVE LISTING</span>
                    )}
                    <span className="price-tag">₹{Number(item.price).toLocaleString('en-IN')} / {item.unit}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p className="card-meta">
                    <MapPin size={13} /> {item.village ? `${item.village}, ` : ''}{item.district} • Qty: {item.quantity} {item.unit}
                    {item.availability ? ` • ${item.availability}` : ''}
                  </p>
                  <p className="card-excerpt">{item.description.slice(0, 125)}...</p>
                  <div className="card-footer-actions">
                    <button type="button" className="primary-btn btn-sm" onClick={() => { setSelectedListing(item); setInquiryNotice(''); }}>
                      {pickLang(language, { en: 'View & Contact', kn: 'ವಿವರ ಮತ್ತು ಸಂಪರ್ಕ', hi: 'विवरण व संपर्क' })}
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
          <h2>{editingId ? 'Edit Your Product Listing' : ui.tabCreate}</h2>

          {!user ? (
            <div className="empty-box">
              <p>Sign in with your citizen account to publish real listings in Supabase.</p>
              <button type="button" className="primary-btn" onClick={() => onRequireAuth?.()}>Sign In</button>
            </div>
          ) : (
            <form className="stack-form mt-12" onSubmit={handleSaveListing}>
              <div className="two-col-grid">
                <label className="form-field">
                  <span>Product Name</span>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g., Organic Finger Millet (Ragi)"
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Category Group</span>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {MARKETPLACE_CATEGORY_GROUPS.map((g) => (
                      <option key={g.id} value={g.id}>{pickLang(language, g.label)}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Available Quantity</span>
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
                  <span>Unit</span>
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
                  <span>Price (₹ per {form.unit})</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="e.g., 45"
                    required
                  />
                </label>
                <label className="form-field">
                  <span>Seller Contact (Phone / WhatsApp)</span>
                  <input
                    type="text"
                    value={form.sellerContact}
                    onChange={(e) => setForm({ ...form, sellerContact: e.target.value })}
                    placeholder="e.g., 98XXXXXXXX"
                    required
                  />
                </label>
                <label className="form-field">
                  <span>District</span>
                  <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                    {KARNATAKA_DISTRICTS_LIST.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </label>
                <label className="form-field">
                  <span>Village / Town</span>
                  <input
                    type="text"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    placeholder="Village name"
                    required
                  />
                </label>
              </div>

              <label className="form-field">
                <span>Product Image (Uploaded to Supabase Storage)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </label>

              <div className="form-field">
                <div className="label-with-action">
                  <span>Product Description</span>
                  <button type="button" className="icon-chip-btn" onClick={generateAiDescription} disabled={generatingCopy}>
                    {generatingCopy ? <LoaderCircle className="spin" size={14} /> : <Sparkles size={14} />}
                    AI Generate Description
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe harvest quality, packaging, pickup availability..."
                  required
                />
              </div>

              {formError && <div className="alert-error">{formError}</div>}
              {formNotice && <div className="alert-success">{formNotice}</div>}

              <div className="modal-actions-row">
                <button type="submit" className="primary-btn" disabled={saving}>
                  {saving ? <LoaderCircle className="spin" size={17} /> : <PlusCircle size={17} />}
                  {editingId ? 'Save Changes' : 'Publish Live Listing'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          )}
        </section>
      )}

      {tab === 'seller' && (
        <section className="card-panel">
          <h2>{ui.tabSeller}</h2>
          {!user ? (
            <div className="empty-box">Sign in to manage your live product listings and buyer inquiries.</div>
          ) : myListings.length === 0 ? (
            <div className="empty-box">You have not published any live listings yet.</div>
          ) : (
            <div className="stack-list mt-12">
              {myListings.map((item) => (
                <div className="match-card tracker-row" key={item.id}>
                  <div>
                    <span className="badge badge-scope">{item.status}</span>
                    <h3>{item.title} — ₹{item.price}/{item.unit}</h3>
                    <p className="card-meta">Qty: {item.quantity} {item.unit} • {item.village}, {item.district}</p>
                  </div>
                  <div className="action-btn-group">
                    <button type="button" className="secondary-btn btn-sm" onClick={() => toggleSoldStatus(item)}>
                      {item.status === 'active' ? 'Mark Sold' : 'Mark Active'}
                    </button>
                    <button type="button" className="secondary-btn btn-sm" onClick={() => startEdit(item)}>
                      <Edit3 size={14} /> Edit
                    </button>
                    <button type="button" className="danger-btn btn-sm" onClick={() => handleDeleteListing(item.id)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {user && inquiries.filter((i) => i.seller_id === user.id).length > 0 && (
            <>
              <h3 className="mt-16">Incoming Buyer Inquiries</h3>
              <div className="stack-list">
                {inquiries
                  .filter((i) => i.seller_id === user.id)
                  .map((inq) => (
                    <div className="match-card" key={inq.id}>
                      <strong>From: {inq.buyer_name} ({inq.buyer_contact})</strong>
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
          <h2>{ui.tabBuyer}</h2>
          {!user ? (
            <div className="empty-box">Sign in to view your sent product inquiries.</div>
          ) : inquiries.filter((i) => i.buyer_id === user.id).length === 0 ? (
            <div className="empty-box">You have not contacted any live sellers yet.</div>
          ) : (
            <div className="stack-list mt-12">
              {inquiries
                .filter((i) => i.buyer_id === user.id)
                .map((inq) => (
                  <div className="match-card" key={inq.id}>
                    <strong>Inquiry Status: {inq.status}</strong>
                    <p>{inq.message}</p>
                    <small className="muted-sm">{new Date(inq.created_at).toLocaleString()}</small>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {/* Listing Detail Modal */}
      {selectedListing && (
        <div className="modal-backdrop" onClick={() => setSelectedListing(null)}>
          <section className="module-modal wide-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedListing(null)} aria-label="Close">
              <X size={20} />
            </button>
            {selectedListing.image_url && (
              <img src={selectedListing.image_url} alt={selectedListing.title} className="listing-hero-img" />
            )}
            <div className="card-top-badges">
              <span className="badge badge-scope">{selectedListing.category}</span>
              {selectedListing.isDemo ? (
                <span className="badge badge-warning">DEMO DATA</span>
              ) : (
                <span className="badge badge-verified">LIVE LISTING</span>
              )}
              <span className="price-tag">₹{Number(selectedListing.price).toLocaleString('en-IN')} / {selectedListing.unit}</span>
            </div>
            <h2>{selectedListing.title}</h2>
            <p className="card-meta">
              Seller: {selectedListing.seller_name} {selectedListing.seller_type ? `(${selectedListing.seller_type})` : ''} •{' '}
              {selectedListing.village}, {selectedListing.district} • Qty: {selectedListing.quantity} {selectedListing.unit}
            </p>
            <p className="detail-text mt-12">{selectedListing.description}</p>

            {selectedListing.isDemo ? (
              <div className="alert-warning mt-16">
                <AlertTriangle size={18} />
                <div>
                  <strong>Demonstration Listing Only:</strong> This sample entry is part of the 32-item Karnataka demonstration catalogue (`src/data/ruralMarketplaceData.js`). It does not have a live seller account or verified real-time price.
                </div>
              </div>
            ) : (
              <>
                <div className="module-info">
                  <strong>Seller Contact</strong>
                  <span>{selectedListing.seller_contact}</span>
                </div>

                <form className="stack-form mt-16" onSubmit={sendInquiry}>
                  <h4><MessageCircle size={16} /> Contact Seller</h4>
                  <input
                    type="text"
                    value={buyerContact}
                    onChange={(e) => setBuyerContact(e.target.value)}
                    placeholder="Your phone number or email"
                    required
                  />
                  <textarea
                    rows={2}
                    value={inquiryMsg}
                    onChange={(e) => setInquiryMsg(e.target.value)}
                    placeholder="e.g., Interested in purchasing 25 kg—is pickup available tomorrow?"
                    required
                  />
                  {inquiryNotice && <div className="alert-success">{inquiryNotice}</div>}
                  <button type="submit" className="primary-btn" disabled={sendingInquiry}>
                    {sendingInquiry ? <LoaderCircle className="spin" size={16} /> : null}
                    Send Message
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
