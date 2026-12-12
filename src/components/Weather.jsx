import { useEffect, useState } from 'react';
import {
  ArrowLeft, CloudSun, Droplets, Thermometer, Wind, CloudRain,
  AlertTriangle, ExternalLink, LoaderCircle, Sprout
} from 'lucide-react';
import { apiGet } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, pickLang } from '../utils/i18n';

const UI = {
  en: {
    back: 'Back to Dashboard',
    tag: 'WEATHER & FARMING CLIMATE',
    eyebrow: 'WEATHER & CLIMATE ASSISTANCE',
    title: 'Karnataka District Weather & Farming Guidance',
    sub: 'Select your Karnataka district and village for live weather forecasts and rainfall-sensitive farming advisories.',
    district: 'Karnataka District',
    village: 'Village / Hobli (Optional label)',
    checkBtn: 'Check Weather',
  },
  kn: {
    back: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    tag: 'ಕರ್ನಾಟಕ ಹವಾಮಾನ ಮತ್ತು ಕೃಷಿ ಸಲಹೆ',
    eyebrow: 'ಹವಾಮಾನ ಮತ್ತು ಹವಾಮಾನ ಸಲಹೆ',
    title: 'ಗ್ರಾಮ ಮಟ್ಟದ ಹವಾಮಾನ ಮತ್ತು ಕೃಷಿ ಮಾರ್ಗದರ್ಶನ',
    sub: 'ನಿಮ್ಮ ಜಿಲ್ಲೆ ಮತ್ತು ಗ್ರಾಮವನ್ನು ಆಯ್ಕೆಮಾಡಿ. ಲೈವ್ ಹವಾಮಾನ API ಕೀ ಇದ್ದರೆ ಪ್ರಸ್ತುತ ಮಾಹಿತಿ ತೋರಿಸಲಾಗುತ್ತದೆ.',
    district: 'ಕರ್ನಾಟಕ ಜಿಲ್ಲೆ',
    village: 'ಗ್ರಾಮ / ಹೋಬಳಿ (ಐಚ್ಛಿಕ)',
    checkBtn: 'ಹವಾಮಾನ ಪರಿಶೀಲಿಸಿ',
  },
  hi: {
    back: 'डैशबोर्ड पर वापस जाएँ',
    tag: 'मौसम व कृषि जलवायु सहायता',
    eyebrow: 'मौसम व जलवायु सहायता',
    title: 'कर्नाटक जिला मौसम और कृषि मार्गदर्शन',
    sub: 'लाइव मौसम पूर्वानुमान और वर्षा-संवेदनशील खेती सलाह के लिए अपना कर्नाटक जिला और गाँव चुनें।',
    district: 'कर्नाटक जिला',
    village: 'गाँव / होबली (वैकल्पिक)',
    checkBtn: 'मौसम देखें',
  },
};

export default function Weather({ onBack, language = 'en' }) {
  const ui = pickLang(language, UI);
  const [district, setDistrict] = useState('MYSORE');
  const [village, setVillage] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function fetchWeather(targetDistrict = district, targetVillage = village) {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ district: targetDistrict, village: targetVillage });
      const data = await apiGet(`/api/weather?${params.toString()}`);
      setWeather(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWeather('MYSORE', '');
  }, []);

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {ui.back}
        </button>
        <span className="farming-tag">
          <CloudSun size={15} /> {ui.tag}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon teal big-icon">
          <CloudSun size={32} />
        </span>
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p>{ui.sub}</p>
      </section>

      <section className="card-panel filter-bar">
        <div className="two-col-grid full-width-grid">
          <label className="form-field">
            <span>{ui.district}</span>
            <select value={district} onChange={(e) => setDistrict(e.target.value)}>
              {KARNATAKA_DISTRICTS_LIST.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="form-field">
            <span>{ui.village}</span>
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="e.g., Nanjangud / Hunsur"
            />
          </label>
        </div>
        <button type="button" className="primary-btn" onClick={() => fetchWeather(district, village)} disabled={loading}>
          {loading ? <LoaderCircle className="spin" size={17} /> : <CloudSun size={17} />}
          {ui.checkBtn}
        </button>
      </section>

      {error && <div className="alert-error mt-16">{error}</div>}

      {weather && !weather.configured && (
        <section className="card-panel mt-20">
          <div className="alert-warning">
            <AlertTriangle size={18} />
            <div>
              <strong>Live Weather API Not Configured</strong>
              <p>{weather.message}</p>
            </div>
          </div>

          <div className="two-col-grid mt-16">
            <div className="detail-block">
              <h4>How to Enable Live Weather</h4>
              <ol className="timeline-list">
                {(weather.setupSteps || []).map((step, i) => <li key={i}>{step}</li>)}
              </ol>
              <small className="muted-sm">Checked at: {new Date(weather.checkedAt).toLocaleString()}</small>
            </div>

            <div className="detail-block">
              <h4>Official Live Weather Portals (No Fake Data)</h4>
              <div className="stack-list mt-12">
                {(weather.officialLinks || []).map((link) => (
                  <a key={link.name} href={link.url} target="_blank" rel="noreferrer" className="match-card portal-link-card">
                    <div>
                      <strong>{link.name}</strong>
                      <p className="card-meta">{link.description}</p>
                    </div>
                    <ExternalLink size={16} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {weather && weather.configured && (
        <>
          <section className="card-panel mt-20">
            <div className="section-split-header">
              <div>
                <h2>
                  {weather.village ? `${weather.village}, ` : ''}{weather.district.label}
                </h2>
                <p className="muted-sm">
                  Source: {weather.source} • Updated: {new Date(weather.lastUpdated).toLocaleString()}
                </p>
              </div>
              <span className="badge badge-verified">{weather.current.condition}</span>
            </div>

            <div className="stats-grid-4 mt-16">
              <div className="stat-box">
                <small><Thermometer size={14} /> Temperature</small>
                <strong>{weather.current.tempC} °C</strong>
              </div>
              <div className="stat-box">
                <small><Droplets size={14} /> Humidity</small>
                <strong>{weather.current.humidity}%</strong>
              </div>
              <div className="stat-box">
                <small><CloudRain size={14} /> Rainfall (1h)</small>
                <strong>{weather.current.rainMm} mm</strong>
              </div>
              <div className="stat-box">
                <small><Wind size={14} /> Wind Speed</small>
                <strong>{weather.current.windMs} m/s</strong>
              </div>
            </div>

            {weather.alerts?.length > 0 && (
              <div className="alert-warning mt-16">
                <AlertTriangle size={17} /> {weather.alerts.join(' ')}
              </div>
            )}
          </section>

          <div className="two-pane-layout mt-20">
            <section className="card-panel">
              <h2><Sprout size={20} /> Agriculture-Focused Weather Guidance</h2>
              <div className="stack-list mt-12">
                {(weather.advisories || []).map((adv, i) => (
                  <div className="match-card" key={i}>
                    <span className="badge badge-scope">{adv.status}</span>
                    <h3>{adv.activity}</h3>
                    <p className="card-excerpt">{adv.advice}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="card-panel">
              <h2>Short-Term Forecast (3-Hour Intervals)</h2>
              <div className="stack-list mt-12">
                {(weather.forecast || []).slice(0, 8).map((slot, i) => (
                  <div className="bar-stat-row" key={i}>
                    <span>{slot.dtTxt}</span>
                    <span>{slot.condition} • {slot.tempC}°C • Rain {slot.rainMm}mm</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
