import { useEffect, useState } from 'react';
import {
  ArrowLeft, HeartPulse, PhoneCall, ShieldAlert, ExternalLink,
  Send, LoaderCircle, Baby, Stethoscope
} from 'lucide-react';
import { apiGet, apiPost } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, pickLang } from '../utils/i18n';

const UI = {
  en: {
    back: 'Back to Dashboard',
    tag: 'VERIFIED HEALTH RESOURCES & SAFETY',
    eyebrow: 'RURAL HEALTHCARE',
    title: 'Verified Healthcare Guidance & Emergency Contacts',
    sub: 'Official Karnataka emergency numbers, verified ABDM facility registry links, maternal & preventive education, and government health programmes.',
    safetyTitle: 'Medical Safety Rules:',
    safetyBody: 'Gram Sathi AI never provides a medical diagnosis, never recommends prescription medicines, and never invents local clinic phone numbers. Always consult a qualified PHC/hospital doctor.',
    emergencyTitle: 'Official Emergency & Health Helplines',
    assistantTitle: 'Safe Health Information Assistant',
    askBtn: 'Get Safe Health Guidance',
    guidesTitle: 'Preventive, Maternal & Child Health Guides',
  },
  kn: {
    back: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    tag: 'ಸುರಕ್ಷಿತ ಆರೋಗ್ಯ ಮಾಹಿತಿ',
    eyebrow: 'ಗ್ರಾಮೀಣ ಆರೋಗ್ಯ',
    title: 'ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳು, ತುರ್ತು ಸಹಾಯ ಮತ್ತು ತಡೆಗಟ್ಟುವ ಮಾಹಿತಿ',
    sub: 'ಕರ್ನಾಟಕದ ಅಧಿಕೃತ ಆರೋಗ್ಯ ಸಹಾಯವಾಣಿಗಳು, ತಾಯಿ-ಶಿಶು ಆರೋಗ್ಯ ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಯೋಜನೆಗಳು.',
    safetyTitle: 'ವೈದ್ಯಕೀಯ ಸುರಕ್ಷತಾ ಸೂಚನೆ:',
    safetyBody: 'ಈ ವೇದಿಕೆಯು ರೋಗನಿರ್ಣಯ ಮಾಡುವುದಿಲ್ಲ ಅಥವಾ ಔಷಧಿಗಳನ್ನು ಶಿಫಾರಸು ಮಾಡುವುದಿಲ್ಲ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 108ಕ್ಕೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ಹತ್ತಿರದ PHC ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.',
    emergencyTitle: 'ಅಧಿಕೃತ ತುರ್ತು ಸಹಾಯವಾಣಿಗಳು',
    assistantTitle: 'ಸುರಕ್ಷಿತ ಆರೋಗ್ಯ ಮಾಹಿತಿ ಸಹಾಯಕ',
    askBtn: 'ಮಾಹಿತಿ ಪಡೆಯಿರಿ',
    guidesTitle: 'ತಡೆಗಟ್ಟುವ ಆರೋಗ್ಯ ಮತ್ತು ತಾಯಿ-ಶಿಶು ಆರೈಕೆ',
  },
  hi: {
    back: 'डैशबोर्ड पर वापस जाएँ',
    tag: 'सत्यापित स्वास्थ्य संसाधन व सुरक्षा',
    eyebrow: 'ग्रामीण स्वास्थ्य',
    title: 'सत्यापित स्वास्थ्य मार्गदर्शन और आपातकालीन संपर्क',
    sub: 'कर्नाटक के आधिकारिक आपातकालीन नंबर, ABDM अस्पताल पोर्टल लिंक, मातृ-शिशु देखभाल और सरकारी स्वास्थ्य योजनाएँ।',
    safetyTitle: 'चिकित्सा सुरक्षा नियम:',
    safetyBody: 'ग्राम साथी AI कभी भी बीमारी का निदान नहीं करता, दवा नहीं बताता और नकली अस्पताल नंबर नहीं दिखाता। हमेशा योग्य PHC डॉक्टर से सलाह लें।',
    emergencyTitle: 'आधिकारिक आपातकालीन व स्वास्थ्य हेल्पलाइन',
    assistantTitle: 'सुरक्षित स्वास्थ्य जानकारी सहायक',
    askBtn: 'सुरक्षित स्वास्थ्य जानकारी पाएँ',
    guidesTitle: 'निवारक व मातृ-शिशु स्वास्थ्य गाइड',
  },
};

export default function Healthcare({ onBack, language = 'en' }) {
  const isKn = language === 'kn';
  const ui = pickLang(language, UI);
  const [district, setDistrict] = useState('MYSORE');
  const [directory, setDirectory] = useState(null);
  const [loading, setLoading] = useState(false);

  const [query, setQuery] = useState('');
  const [assistantRes, setAssistantRes] = useState(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiGet(`/api/healthcare/directory?district=${encodeURIComponent(district)}`)
      .then(setDirectory)
      .finally(() => setLoading(false));
  }, [district]);

  async function askHealthInfo(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setAsking(true);
    try {
      const data = await apiPost('/api/healthcare/info', { query, language });
      setAssistantRes(data);
    } finally {
      setAsking(false);
    }
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {ui.back}
        </button>
        <span className="farming-tag">
          <HeartPulse size={15} /> {ui.tag}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon pink big-icon">
          <HeartPulse size={32} />
        </span>
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p>{ui.sub}</p>
      </section>

      <div className="disclaimer-banner danger-banner">
        <ShieldAlert size={18} />
        <div>
          <strong>{ui.safetyTitle}</strong> {ui.safetyBody}
        </div>
      </div>

      {/* Emergency Helplines */}
      <section className="card-panel">
        <div className="section-split-header">
          <h2><PhoneCall size={20} /> {ui.emergencyTitle}</h2>
          <select value={district} onChange={(e) => setDistrict(e.target.value)}>
            {KARNATAKA_DISTRICTS_LIST.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div className="cards-grid">
          {(directory?.emergencyContacts || []).map((c) => (
            <div className="match-card emergency-card" key={c.number}>
              <span className="emergency-num">{c.number}</span>
              <h3>{isKn ? c.kannada : c.name}</h3>
              <p className="card-excerpt">{c.description}</p>
              <small className="muted-sm">Source: {c.source}</small>
            </div>
          ))}
        </div>
      </section>

      {/* Health Info Assistant + Official Facility Portals */}
      <div className="two-pane-layout mt-20">
        <section className="card-panel">
          <h2><Stethoscope size={20} /> {ui.assistantTitle}</h2>
          <p className="muted-sm">
            Ask general questions about maternal care, ORS/hydration, dengue prevention, or health insurance schemes.
          </p>

          <form className="stack-form mt-16" onSubmit={askHealthInfo}>
            <textarea
              rows={3}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isKn ? 'ಉದಾ: ಮಕ್ಕಳಿಗೆ ORS ಹೇಗೆ ಉಪಯೋಗಿಸಬೇಕು ಅಥವಾ ತಾಯಿ ಆರೋಗ್ಯ ಯೋಜನೆ...' : 'e.g., How to prevent dengue in monsoon, maternal care checkups, or Ayushman Bharat...'}
              required
            />
            <button type="submit" className="primary-btn" disabled={asking}>
              {asking ? <LoaderCircle className="spin" size={17} /> : <Send size={17} />}
              {ui.askBtn}
            </button>
          </form>

          {assistantRes && (
            <div className={`health-reply-box ${assistantRes.urgent ? 'urgent' : ''}`}>
              <p>{assistantRes.reply}</p>
              <small>{assistantRes.safetyDisclaimer}</small>
            </div>
          )}

          <h3 className="mt-16">{isKn ? 'ಜಿಲ್ಲಾ ಆಸ್ಪತ್ರೆ / PHC ಹುಡುಕಿ' : `Find Verified Facilities (${directory?.district?.label || district})`}</h3>
          <p className="muted-sm">{directory?.verificationNote}</p>
          <div className="stack-list mt-12">
            {(directory?.officialPortals || []).map((p) => (
              <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className="match-card portal-link-card">
                <div>
                  <strong>{p.name}</strong>
                  <p className="card-meta">{p.description}</p>
                  <small className="muted-sm">Source: {p.source}</small>
                </div>
                <ExternalLink size={17} />
              </a>
            ))}
          </div>
        </section>

        <section className="card-panel">
          <h2><Baby size={20} /> {isKn ? 'ತಡೆಗಟ್ಟುವ ಆರೋಗ್ಯ ಮತ್ತು ತಾಯಿ-ಶಿಶು ಆರೈಕೆ' : 'Preventive, Maternal & Child Health Guides'}</h2>
          <div className="stack-list mt-12">
            {(directory?.preventiveGuides || []).map((g) => (
              <article className="match-card" key={g.id}>
                <h3>{isKn ? g.kannadaTitle : g.title}</h3>
                <p className="card-excerpt">{g.summary}</p>
                <p className="when-doctor"><strong>When to see a doctor:</strong> {g.whenToSeeDoctor}</p>
              </article>
            ))}
          </div>

          <h3 className="mt-16">{isKn ? 'ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಯೋಜನೆಗಳು (ಡೇಟಾಸೆಟ್)' : 'Government Health Programmes (From Dataset)'}</h3>
          {loading ? (
            <LoaderCircle className="spin" size={20} />
          ) : (
            <div className="stack-list mt-12">
              {(directory?.healthSchemes || []).slice(0, 5).map((s) => (
                <div className="match-card" key={s.slug}>
                  <span className="badge badge-warning">{s.verificationStatus}</span>
                  <h4>{s.name}</h4>
                  <p className="card-meta">{s.scope} • {s.jurisdiction}</p>
                  {(s.officialLink || s.myschemeUrl) && (
                    <a href={s.officialLink || s.myschemeUrl} target="_blank" rel="noreferrer" className="link-inline">
                      Official Reference <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
