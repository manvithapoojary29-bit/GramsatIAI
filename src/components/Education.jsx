import { useEffect, useState } from 'react';
import {
  ArrowLeft, GraduationCap, Search, ExternalLink, Bookmark,
  CheckSquare, BookOpen, LoaderCircle, AlertTriangle
} from 'lucide-react';
import { apiGet, isMissingTableError } from '../utils/api';
import { pickLang } from '../i18n';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';

const DOC_CHECKLIST = [
  { id: 'aadhaar', en: 'Aadhaar Card (seeded with bank account via NPCI)', kn: 'ಆಧಾರ್ ಕಾರ್ಡ್ (ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ NPCI ಲಿಂಕ್ ಆಗಿರಬೇಕು)', hi: 'आधार कार्ड (बैंक खाते से NPCI लिंक होना चाहिए)' },
  { id: 'income', en: 'Valid Caste & Family Income Certificate (Tahsildar / Nadakacheri)', kn: 'ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ (ನಾಡಕಚೇರಿ)', hi: 'वैध जाति एवं आय प्रमाण पत्र (तहसीलदार / नाडकेचेरी)' },
  { id: 'marks', en: 'Previous Year Marks Card / SSLC / PUC Certificate', kn: 'ಹಿಂದಿನ ವರ್ಷದ ಅಂಕಪಟ್ಟಿ', hi: 'पिछले वर्ष की अंकतालिका / प्रमाण पत्र' },
  { id: 'bonafide', en: 'Current School / College Bonafide & Fee Receipt', kn: 'ಪ್ರಸ್ತುತ ಶಾಲಾ/ಕಾಲೇಜು ಬೋನಫೈಡ್ ಮತ್ತು ಶುಲ್ಕ ರಸೀದಿ', hi: 'वर्तमान स्कूल/कॉलेज बोनाफाइड व शुल्क रसीद' },
  { id: 'sats', en: 'SATS ID / College Registration Number (for Karnataka SSP)', kn: 'SATS ಐಡಿ / ಕಾಲೇಜು ನೋಂದಣಿ ಸಂಖ್ಯೆ (ಕರ್ನಾಟಕ SSP)', hi: 'SATS ID / कॉलेज पंजीकरण संख्या (कर्नाटक SSP के लिए)' },
];

const OFFICIAL_EDU_RESOURCES = [
  {
    name: { en: 'Karnataka State Scholarship Portal (SSP)', kn: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್ (SSP)', hi: 'कर्नाटक राज्य छात्रवृत्ति पोर्टल (SSP)' },
    url: 'https://ssp.postmatric.karnataka.gov.in/',
    desc: { en: 'Official Karnataka portal for Post-Matric & Pre-Matric scholarships.', kn: 'ಮೆಟ್ರಿಕ್ ನಂತರ ಮತ್ತು ಮೆಟ್ರಿಕ್ ಪೂರ್ವ ವಿದ್ಯಾರ್ಥಿವೇತನಕ್ಕಾಗಿ ಕರ್ನಾಟಕದ ಅಧಿಕೃತ ಪೋರ್ಟಲ್.', hi: 'प्री-मैट्रिक व पोस्ट-मैट्रिक छात्रवृत्ति के लिए आधिकारिक कर्नाटक पोर्टल।' },
  },
  {
    name: { en: 'National Scholarship Portal (NSP)', kn: 'ರಾಷ್ಟ್ರೀಯ ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್ (NSP)', hi: 'राष्ट्रीय छात्रवृत्ति पोर्टल (NSP)' },
    url: 'https://scholarships.gov.in/',
    desc: { en: 'Central government & UGC/AICTE scholarship portal.', kn: 'ಕೇಂದ್ರ ಸರ್ಕಾರ ಮತ್ತು UGC/AICTE ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್.', hi: 'केंद्र सरकार व UGC/AICTE छात्रवृत्ति पोर्टल।' },
  },
  {
    name: { en: 'DIKSHA Karnataka Digital Learning', kn: 'ದೀಕ್ಷಾ (DIKSHA) ಕರ್ನಾಟಕ ಡಿಜಿಟಲ್ ಕಲಿಕೆ', hi: 'DIKSHA कर्नाटक डिजिटल शिक्षण' },
    url: 'https://diksha.gov.in/',
    desc: { en: 'Free Kannada & English school textbooks, video lessons, and practice quizzes.', kn: 'ಉಚಿತ ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಪಠ್ಯಪುಸ್ತಕಗಳು, ವೀಡಿಯೊ ಪಾಠಗಳು ಮತ್ತು ಅಭ್ಯಾಸ ಪ್ರಶ್ನೋತ್ತರಗಳು.', hi: 'निःशुल्क कन्नड़ व अंग्रेजी पाठ्यपुस्तकें, वीडियो पाठ और अभ्यास प्रश्नोत्तरी।' },
  },
  {
    name: { en: 'SWAYAM Free Online Courses', kn: 'ಸ್ವಯಂ (SWAYAM) ಉಚಿತ ಆನ್‌ಲೈನ್ ಕೋರ್ಸ್‌ಗಳು', hi: 'SWAYAM निःशुल्क ऑनलाइन पाठ्यक्रम' },
    url: 'https://swayam.gov.in/',
    desc: { en: 'Free college & skill courses by IITs/UGC for rural students.', kn: 'ಗ್ರಾಮೀಣ ವಿದ್ಯಾರ್ಥಿಗಳಿಗಾಗಿ IIT/UGC ಉಚಿತ ಕಾಲೇಜು ಮತ್ತು ಕೌಶಲ್ಯ ಕೋರ್ಸ್‌ಗಳು.', hi: 'ग्रामीण छात्रों के लिए IIT/UGC के निःशुल्क कॉलेज व कौशल पाठ्यक्रम।' },
  },
];

export default function Education({ onBack, onRequireAuth }) {
  const { user } = useAuth();
  const { language, t } = useLanguage();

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
        setNotice(isMissingTableError(error) ? t('education.migrationWarn') : error.message);
        return;
      }
      const next = new Set(savedIds);
      next.add(s.slug);
      setSavedIds(next);
      setNotice(t('education.savedSuccess'));
    }
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>
        <span className="farming-tag">
          <GraduationCap size={15} /> {t('education.tag')}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon purple big-icon">
          <GraduationCap size={32} />
        </span>
        <p className="eyebrow">{t('education.eyebrow')}</p>
        <h1>{t('education.title')}</h1>
        <p>{t('education.sub')}</p>
      </section>

      <div className="disclaimer-banner">
        <AlertTriangle size={18} />
        <div>
          <strong>{t('education.noticeTitle')}</strong> {t('education.noticeBody')}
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
                placeholder={t('education.searchPh')}
              />
            </label>
            <div className="filter-selects">
              <select value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="all">{t('education.scopeAll')}</option>
                <option value="karnataka">{t('education.scopeKarnataka')}</option>
                <option value="central">{t('education.scopeCentral')}</option>
              </select>
              <select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="">{t('education.allLevels')}</option>
                <option value="pre-matric">{t('education.levelPre')}</option>
                <option value="post-matric">{t('education.levelPost')}</option>
                <option value="undergraduate">{t('education.levelUg')}</option>
                <option value="postgraduate">{t('education.levelPg')}</option>
              </select>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">{t('education.allCategories')}</option>
                <option value="scheduled caste">{t('education.catSc')}</option>
                <option value="scheduled tribe">{t('education.catSt')}</option>
                <option value="backward">{t('education.catObc')}</option>
                <option value="minority">{t('education.catMinority')}</option>
                <option value="girl">{t('education.catGirls')}</option>
                <option value="disab">{t('education.catDisability')}</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="center-state">
              <LoaderCircle className="spin" size={24} /> {t('education.loadingText')}
            </div>
          ) : (
            <div className="stack-list mt-16">
              <p className="results-count">
                {t('education.showingCount', { shown: data.scholarships.length, total: data.total })}
              </p>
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
                    <p className="muted-sm">
                      <strong>{t('education.eligibilitySnippet')}</strong> {s.eligibility.slice(0, 180)}...
                    </p>
                  )}
                  <div className="card-footer-actions">
                    {(s.officialLink || s.myschemeUrl) && (
                      <a href={s.officialLink || s.myschemeUrl} target="_blank" rel="noreferrer" className="primary-btn btn-sm">
                        {t('officialLink')} <ExternalLink size={14} />
                      </a>
                    )}
                    <button type="button" className="secondary-btn btn-sm" onClick={() => toggleSave(s)}>
                      <Bookmark size={14} /> {savedIds.has(s.slug) ? t('savedBtn') : t('saveBtn')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="stack-list">
          <div className="card-panel">
            <h2><CheckSquare size={20} /> {t('education.checklistTitle')}</h2>
            <p className="muted-sm">{t('education.checklistDesc')}</p>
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
            <h2><BookOpen size={20} /> {t('education.portalsTitle')}</h2>
            <div className="stack-list mt-12">
              {OFFICIAL_EDU_RESOURCES.map((res) => (
                <a key={res.url} href={res.url} target="_blank" rel="noreferrer" className="match-card portal-link-card">
                  <div>
                    <strong>{pickLang(language, res.name)}</strong>
                    <p className="card-meta">{pickLang(language, res.desc)}</p>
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
