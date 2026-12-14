import { useEffect, useState } from 'react';
import {
  ArrowLeft, CloudSun, Droplets, Thermometer, Wind, CloudRain,
  AlertTriangle, ExternalLink, LoaderCircle, Sprout
} from 'lucide-react';
import { apiGet } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, formatDistrict } from '../i18n';
import { useLanguage } from '../context/LanguageContext';

export default function Weather({ onBack }) {
  const { language, t } = useLanguage();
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
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>
        <span className="farming-tag">
          <CloudSun size={15} /> {t('weather.tag')}
        </span>
      </div>

      <section className="module-heading">
        <span className="service-icon teal big-icon">
          <CloudSun size={32} />
        </span>
        <p className="eyebrow">{t('weather.eyebrow')}</p>
        <h1>{t('weather.title')}</h1>
        <p>{t('weather.sub')}</p>
      </section>

      <section className="card-panel filter-bar">
        <div className="two-col-grid full-width-grid">
          <label className="form-field">
            <span>{t('weather.district')}</span>
            <select value={district} onChange={(e) => setDistrict(e.target.value)}>
              {KARNATAKA_DISTRICTS_LIST.map((d) => (
                <option key={d} value={d}>{formatDistrict(d, language)}</option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>{t('weather.village')}</span>
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder={t('weather.villagePh')}
            />
          </label>
        </div>
        <button type="button" className="primary-btn" onClick={() => fetchWeather(district, village)} disabled={loading}>
          {loading ? <LoaderCircle className="spin" size={17} /> : <CloudSun size={17} />}
          {t('weather.checkBtn')}
        </button>
      </section>

      {error && <div className="alert-error mt-16">{error}</div>}

      {weather && !weather.configured && (
        <section className="card-panel mt-20">
          <div className="alert-warning">
            <AlertTriangle size={18} />
            <div>
              <strong>{t('weather.notConfiguredTitle')}</strong>
              <p>{weather.message}</p>
            </div>
          </div>

          <div className="two-col-grid mt-16">
            <div className="detail-block">
              <h4>{t('weather.howToEnable')}</h4>
              <ol className="timeline-list">
                {(weather.setupSteps || []).map((step, i) => <li key={i}>{step}</li>)}
              </ol>
              <small className="muted-sm">
                {t('weather.checkedAt', { time: new Date(weather.checkedAt).toLocaleString() })}
              </small>
            </div>

            <div className="detail-block">
              <h4>{t('weather.officialPortalsTitle')}</h4>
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
                  {weather.village ? `${weather.village}, ` : ''}
                  {formatDistrict(weather.district?.code || district, language)}
                </h2>
                <p className="muted-sm">
                  {t('sourceLabel')}: {weather.source} • {t('weather.updatedLabel')}: {new Date(weather.lastUpdated).toLocaleString()}
                </p>
              </div>
              <span className="badge badge-verified">{weather.current.condition}</span>
            </div>

            <div className="stats-grid-4 mt-16">
              <div className="stat-box">
                <small><Thermometer size={14} /> {t('weather.temperature')}</small>
                <strong>{weather.current.tempC} °C</strong>
              </div>
              <div className="stat-box">
                <small><Droplets size={14} /> {t('weather.humidity')}</small>
                <strong>{weather.current.humidity}%</strong>
              </div>
              <div className="stat-box">
                <small><CloudRain size={14} /> {t('weather.rainfall1h')}</small>
                <strong>{weather.current.rainMm} mm</strong>
              </div>
              <div className="stat-box">
                <small><Wind size={14} /> {t('weather.windSpeed')}</small>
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
              <h2><Sprout size={20} /> {t('weather.agriGuidanceTitle')}</h2>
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
              <h2>{t('weather.forecastTitle')}</h2>
              <div className="stack-list mt-12">
                {(weather.forecast || []).slice(0, 8).map((slot, i) => (
                  <div className="bar-stat-row" key={i}>
                    <span>{slot.dtTxt}</span>
                    <span>{slot.condition} • {slot.tempC}°C • {t('weather.rainLabel')} {slot.rainMm}mm</span>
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
