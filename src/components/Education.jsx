import { useEffect, useState } from 'react';
import {
  ArrowLeft, GraduationCap, Search, ExternalLink, Bookmark,
  CheckSquare, BookOpen, LoaderCircle, AlertTriangle
} from 'lucide-react';
import { apiGet, isMissingTableError } from '../utils/api';
import { pickLang } from '../utils/i18n';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const UI = {
  en: {
    back: 'Back to Dashboard',
    tag: 'SCHOLARSHIPS & LEARNING',
    eyebrow: 'EDUCATION & SCHOLARSHIPS',
    title: 'Scholarships, Document Checklist & Learning Portals',
    sub: 'Search scholarship records from the government scheme dataset, verify document readiness, and access official SSP/NSP/DIKSHA portals.',
    checklistTitle: 'Scholarship Document Checklist',
    portalsTitle: 'Official Learning & Scholarship Portals',
  },
  kn: {
    back: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    tag: 'ವಿದ್ಯಾರ್ಥಿವೇತನ ಮತ್ತು ಕಲಿಕೆ',
    eyebrow: 'ಶಿಕ್ಷಣ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿವೇತನ',
    title: 'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು ಮತ್ತು ಉಚಿತ ಕಲಿಕಾ ಸಂಪನ್ಮೂಲಗಳು',
    sub: 'ಡೇಟಾಸೆಟ್‌ನಲ್ಲಿರುವ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಶಿಕ್ಷಣ ಮಟ್ಟ ಮತ್ತು ವರ್ಗದ ಪ್ರಕಾರ ಹುಡುಕಿ, ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
    checklistTitle: 'ಅರ್ಜಿ ದಾಖಲೆ ಪಟ್ಟಿ',
    portalsTitle: 'ಅಧಿಕೃತ ಕಲಿಕಾ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್‌ಗಳು',
  },
  hi: {
    back: 'डैशबोर्ड पर वापस जाएँ',
    tag: 'छात्रवृत्ति व शिक्षण',
    eyebrow: 'शिक्षा व छात्रवृत्ति',
    title: 'छात्रवृत्तियाँ, दस्तावेज़ चेकलिस्ट और मुफ़्त शिक्षण पोर्टल',
    sub: 'सरकारी योजना डेटासेट से छात्रवृत्ति खोजें, आवश्यक दस्तावेज़ जांचें और आधिकारिक SSP/NSP/DIKSHA पोर्टल खोलें।',
    checklistTitle: 'छात्रवृत्ति दस्तावेज़ चेकलिस्ट',
    portalsTitle: 'आधिकारिक शिक्षण व छात्रवृत्ति पोर्टल',
  },
};

const DOC_CHECKLIST = [
  { id: 'aadhaar', en: 'Aadhaar Card (seeded with bank account via NPCI)', kn: 'ಆಧಾರ್ ಕಾರ್ಡ್ (ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ NPCI ಲಿಂಕ್ ಆಗಿರಬೇಕು)', hi: 'आधार कार्ड (बैंक खाते से NPCI लिंक होना चाहिए)' },
  { id: 'income', en: 'Valid Caste & Family Income Certificate (Tahsildar / Nadakacheri)', kn: 'ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ (ನಾಡಕಚೇರಿ)', hi: 'वैध जाति एवं आय प्रमाण पत्र (तहसीलदार / नाडकेचेरी)' },
  { id: 'marks', en: 'Previous Year Marks Card / SSLC / PUC Certificate', kn: 'ಹಿಂದಿನ ವರ್ಷದ ಅಂಕಪಟ್ಟಿ', hi: 'पिछले वर्ष की अंकतालिका / प्रमाण पत्र' },
  { id: 'bonafide', en: 'Current School / College Bonafide & Fee Receipt', kn: 'ಪ್ರಸ್ತುತ ಶಾಲಾ/ಕಾಲೇಜು ಬೋನಫೈಡ್ ಮತ್ತು ಶುಲ್ಕ ರಸೀದಿ', hi: 'वर्तमान स्कूल/कॉलेज बोनाफाइड व शुल्क रसीद' },
  { id: 'sats', en: 'SATS ID / College Registration Number (for Karnataka SSP)', kn: 'SATS ಐಡಿ / ಕಾಲೇಜು ನೋಂದಣಿ ಸಂಖ್ಯೆ (ಕರ್ನಾಟಕ SSP)', hi: 'SATS ID / कॉलेज पंजीकरण संख्या (कर्नाटक SSP के लिए)' },
];

const OFFICIAL_EDU_RESOURCES = [
  { name: 'Karnataka State Scholarship Portal (SSP)', url: 'https://ssp.postmatric.karnataka.gov.in/', desc: 'Official Karnataka portal for Post-Matric & Pre-Matric scholarships.' },
  { name: 'National Scholarship Portal (NSP)', url: 'https://scholarships.gov.in/', desc: 'Central government & UGC/AICTE scholarship portal.' },
  { name: 'DIKSHA Karnataka Digital Learning', url: 'https://diksha.gov.in/', desc: 'Free Kannada & English school textbooks, video lessons, and practice quizzes.' },
  { name: 'SWAYAM Free Online Courses', url: 'https://swayam.gov.in/', desc: 'Free college & skill courses by IITs/UGC for rural students.' },
];

export default function Education({ onBack, language = 'en', onRequireAuth }) {
  const { user } = useAuth();
  const ui = pickLang(language, UI);

  const [q, setQ] = useState('');
  const [level, setLevel] = useState('');
  const [category, setCategory] = useState('');
  const [scope, setScope] = useState('all');
  const [data, setData] = useState({ total: 0, scholarships: [] });
  const [loading, setLoading] = useState(false);

  const [checkedDocs, setCheckedDocs] = useState({});
  const [savedIds, setSavedIds] = useState(new Set());
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ q, level, category, scope });
    apiGet(`/api/education/scholarships?${params.toString()}`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [q, level, category, scope]);

  useEffect(() => {
    if (!user) {
      setSavedIds(new Set());
      return;
    }
    supabase
      .from('saved_scholarships')
      .select('scholarship_id')
      .eq('user_id', user.id)
      .then(({ data: rows }) => {
        if (rows) setSavedIds(new Set(rows.map((r) => r.scholarship_id)));
      });
  }, [user]);

  async function toggleSave(s) {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setNotice('');
    if (savedIds.has(s.slug)) {
      await supabase
        .from('saved_scholarships')
        .delete()
        .eq('user_id', user.id)
        .eq('scholarship_id', s.slug);
      const next = new Set(savedIds);
      next.delete(s.slug);
      setSavedIds(next);
    } else {
      const { error } = await supabase.from('saved_scholarships').insert({
        user_id: user.id,
        scholarship_id: s.slug,
        scholarship_name: s.name,
        provider: s.jurisdiction,
        official_url: s.officialLink || s.myschemeUrl,
      });
      if (error) {
        setNotice(isMissingTableError(error) ? 'Run Supabase SQL migration first to save scholarships.' : error.message);
        return;
      }
      const next = new Set(savedIds);
      next.add(s.slug);
      setSavedIds(next);
      setNotice('Scholarship saved to your account.');
    }
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {ui.back}
        </button>
        <span className="farming-tag">
          <GraduationCap size={15} /> {ui.tag}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon purple big-icon">
          <GraduationCap size={32} />
        </span>
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p>{ui.sub}</p>
      </section>

      <div className="disclaimer-banner">
        <AlertTriangle size={18} />
        <div>
          <strong>Scholarship Accuracy Note:</strong>{' '}
          Application deadlines and stipend amounts change annually and are never invented. Confirm active dates directly on Karnataka SSP or National Scholarship Portal.
        </div>
      </div>

      {notice && <div className="alert-success center-alert">{notice}</div>}

      <div className="two-pane-layout">
        <section>
          <div className="card-panel filter-bar">
            <label className="search-field">
              <Search size={18} />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={pickLang(language, { en: 'Search scholarships (e.g., overseas, SC, minority, merit)...', kn: 'ವಿದ್ಯಾರ್ಥಿವೇತನ ಹುಡುಕಿ...', hi: 'छात्रवृत्ति खोजें (जैसे SC, अल्पसंख्यक, मेरिट)...' })}
              />
            </label>
            <div className="filter-selects">
              <select value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="all">Karnataka + Central + All</option>
                <option value="karnataka">Karnataka State</option>
                <option value="central">Central Government</option>
              </select>
              <select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="">All Education Levels</option>
                <option value="pre-matric">Pre-Matric / School</option>
                <option value="post-matric">Post-Matric / PUC / ITI</option>
                <option value="undergraduate">Undergraduate / College</option>
                <option value="postgraduate">Postgraduate / Research</option>
              </select>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All Categories</option>
                <option value="scheduled caste">SC</option>
                <option value="scheduled tribe">ST</option>
                <option value="backward">OBC / Backward Class</option>
                <option value="minority">Minority</option>
                <option value="girl">Girls / Women</option>
                <option value="disab">Persons with Disabilities</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="center-state"><LoaderCircle className="spin" size={24} /> Loading scholarships...</div>
          ) : (
            <div className="stack-list mt-16">
              <p className="results-count">Showing {data.scholarships.length} of {data.total} scholarship records in dataset</p>
              {data.scholarships.map((s) => (
                <article className="data-card" key={s.slug}>
                  <div className="card-top-badges">
                    <span className="badge badge-scope">{s.scope}</span>
                    <span className="badge badge-warning">{s.verificationStatus}</span>
                  </div>
                  <h3>{s.name}</h3>
                  <p className="card-meta">{s.jurisdiction} • {s.applicationMode}</p>
                  <p className="card-excerpt">{(s.benefits || s.description).slice(0, 210)}...</p>
                  {s.eligibility && (
                    <p className="muted-sm"><strong>Eligibility snippet:</strong> {s.eligibility.slice(0, 180)}...</p>
                  )}
                  <div className="card-footer-actions">
                    {(s.officialLink || s.myschemeUrl) && (
                      <a href={s.officialLink || s.myschemeUrl} target="_blank" rel="noreferrer" className="primary-btn btn-sm">
                        Official Link <ExternalLink size={14} />
                      </a>
                    )}
                    <button type="button" className="secondary-btn btn-sm" onClick={() => toggleSave(s)}>
                      <Bookmark size={14} /> {savedIds.has(s.slug) ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="stack-list">
          <div className="card-panel">
            <h2><CheckSquare size={20} /> {ui.checklistTitle}</h2>
            <p className="muted-sm">Check off documents you already have ready before applying on SSP or NSP:</p>
            <div className="checklist-stack mt-12">
              {DOC_CHECKLIST.map((doc) => (
                <label className="checkbox-field" key={doc.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(checkedDocs[doc.id])}
                    onChange={(e) => setCheckedDocs({ ...checkedDocs, [doc.id]: e.target.checked })}
                  />
                  <span>{pickLang(language, doc)}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="card-panel">
            <h2><BookOpen size={20} /> {ui.portalsTitle}</h2>
            <div className="stack-list mt-12">
              {OFFICIAL_EDU_RESOURCES.map((res) => (
                <a key={res.name} href={res.url} target="_blank" rel="noreferrer" className="match-card portal-link-card">
                  <div>
                    <strong>{res.name}</strong>
                    <p className="card-meta">{res.desc}</p>
                  </div>
                  <ExternalLink size={16} />
                </a>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
