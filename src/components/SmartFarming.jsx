import { useEffect, useState } from 'react';
import {
  Sprout, Thermometer, Droplets, FlaskConical, Leaf, CloudRain,
  LoaderCircle, ArrowLeft, Sparkles, CheckCircle2, Info, AlertTriangle,
  Printer, Download, BarChart3, MapPin
} from 'lucide-react';
import { apiGet, apiPost } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, pickLang, formatDistrict, formatCropName, formatMonthLabel } from '../i18n';
import { useLanguage } from '../context/LanguageContext';

const initialValues = {
  N: '90',
  P: '42',
  K: '43',
  temperature: '20.8',
  humidity: '82',
  ph: '6.5',
  rainfall: '202.9',
};

const SAMPLE_PRESETS = [
  {
    label: { en: 'Paddy / Wet Kharif Sample', kn: 'ಭತ್ತ / ಖಾರೀಫ್ ಮಾದರಿ', hi: 'धान / खरीफ नमूना' },
    values: { N: '90', P: '42', K: '43', temperature: '20.8', humidity: '82', ph: '6.5', rainfall: '202.9' },
  },
  {
    label: { en: 'Coffee / Malnad Hill Sample', kn: 'ಕಾಫಿ / ಮಲೆನಾಡು ಮಾದರಿ', hi: 'कॉफ़ी / मलनाड नमूना' },
    values: { N: '101', P: '28', K: '30', temperature: '25.5', humidity: '59', ph: '6.8', rainfall: '158' },
  },
  {
    label: { en: 'Dryland Maize / Pulse Sample', kn: 'ಮೆಕ್ಕೆಜೋಳ / ಒಣಭೂಮಿ ಮಾದರಿ', hi: 'मक्का / सूखी भूमि नमूना' },
    values: { N: '75', P: '48', K: '22', temperature: '24.5', humidity: '64', ph: '6.3', rainfall: '85' },
  },
];

const FIELD_META = [
  {
    name: 'N',
    label: { en: 'Nitrogen (N)', kn: 'ಸಾರಜನಕ (N)', hi: 'नाइट्रोजन (N)' },
    unitKey: 'farming.unitKgHa',
    icon: Leaf,
    min: 0,
    max: 300,
    help: {
      en: 'Supports leafy green growth and stem strength. Dataset range: 0–140.',
      kn: 'ಎಲೆಗಳು ಮತ್ತು ಕಾಂಡದ ಹಸಿರು ಬೆಳವಣಿಗೆಗೆ ಅಗತ್ಯ (ಡೇಟಾಸೆಟ್ ಶ್ರೇಣಿ: 0–140).',
      hi: 'पत्तियों और तने की मजबूत वृद्धि के लिए आवश्यक (डेटासेट सीमा: 0–140)।',
    },
  },
  {
    name: 'P',
    label: { en: 'Phosphorus (P)', kn: 'ರಂಜಕ (P)', hi: 'फॉस्फोरस (P)' },
    unitKey: 'farming.unitKgHa',
    icon: Leaf,
    min: 0,
    max: 300,
    help: {
      en: 'Helps strong root growth, flowering, and grain formation. Dataset range: 5–145.',
      kn: 'ಬೇರುಗಳ ಬೆಳವಣಿಗೆ, ಹೂವು ಮತ್ತು ಕಾಳು ಕಟ್ಟಲು ಸಹಾಯ (ಶ್ರೇಣಿ: 5–145).',
      hi: 'मजबूत जड़ों, फूल और दाने बनने में सहायक (डेटासेट सीमा: 5–145)।',
    },
  },
  {
    name: 'K',
    label: { en: 'Potassium (K)', kn: 'ಪೊಟ್ಯಾಸಿಯಮ್ (K)', hi: 'पोटैशियम (K)' },
    unitKey: 'farming.unitKgHa',
    icon: Leaf,
    min: 0,
    max: 350,
    help: {
      en: 'Improves drought tolerance, disease resistance, and crop quality. Dataset range: 5–205.',
      kn: 'ಬರ ನಿರೋಧಕ ಶಕ್ತಿ ಮತ್ತು ಬೆಳೆ ಗುಣಮಟ್ಟ ಹೆಚ್ಚಿಸುತ್ತದೆ (ಶ್ರೇಣಿ: 5–205).',
      hi: 'सूखा सहनशक्ति, रोग प्रतिरोधक क्षमता और उपज गुणवत्ता बढ़ाता है (सीमा: 5–205)।',
    },
  },
  {
    name: 'temperature',
    label: { en: 'Temperature', kn: 'ತಾಪಮಾನ', hi: 'तापमान' },
    unit: '°C',
    icon: Thermometer,
    min: -5,
    max: 60,
    help: {
      en: 'Average daytime/seasonal air temperature in Celsius. Dataset range: 8.8–43.7 °C.',
      kn: 'ಪ್ರದೇಶದ ಸರಾಸರಿ ತಾಪಮಾನ (°C). ಡೇಟಾಸೆಟ್ ಶ್ರೇಣಿ: 8.8–43.7 °C.',
      hi: 'औसत मौसमी तापमान (°C में)। डेटासेट सीमा: 8.8–43.7 °C।',
    },
  },
  {
    name: 'humidity',
    label: { en: 'Relative Humidity', kn: 'ಗಾಳಿಯ ತೇವಾಂಶ', hi: 'सापेक्ष आर्द्रता (नमी)' },
    unit: '%',
    icon: Droplets,
    min: 0,
    max: 100,
    help: {
      en: 'Moisture in the air (%). Dataset range: 14.3–99.9%.',
      kn: 'ಗಾಳಿಯಲ್ಲಿರುವ ಆರ್ದ್ರತೆ (%). ಡೇಟಾಸೆಟ್ ಶ್ರೇಣಿ: 14.3–99.9%.',
      hi: 'हवा में नमी (%)। डेटासेट सीमा: 14.3–99.9%।',
    },
  },
  {
    name: 'ph',
    label: { en: 'Soil pH', kn: 'ಮಣ್ಣಿನ pH', hi: 'मिट्टी का pH' },
    unitKey: 'farming.unitPh',
    icon: FlaskConical,
    min: 0,
    max: 14,
    help: {
      en: 'Acidity or alkalinity (6.0–7.5 is neutral for most crops). Dataset range: 3.5–9.9.',
      kn: 'ಮಣ್ಣಿನ ಆಮ್ಲೀಯತೆ ಅಥವಾ ಕ್ಷಾರೀಯತೆ (6.0–7.5 ಸಾಮಾನ್ಯ). ಶ್ರೇಣಿ: 3.5–9.9.',
      hi: 'मिट्टी की अम्लता या क्षारीयता (अधिकतर फसलों के लिए 6.0–7.5 उपयुक्त)। सीमा: 3.5–9.9।',
    },
  },
  {
    name: 'rainfall',
    label: { en: 'Seasonal Rainfall', kn: 'ಮಳೆ ಪ್ರಮಾಣ', hi: 'मौसमी वर्षा' },
    unit: 'mm',
    icon: CloudRain,
    min: 0,
    max: 1000,
    help: {
      en: 'Expected or seasonal rainfall in millimetres. Dataset range: 20.2–298.6 mm.',
      kn: 'ಋತುಮಾನದ ಮಳೆಯ ಪ್ರಮಾಣ (ಮಿ.ಮೀ). ಡೇಟಾಸೆಟ್ ಶ್ರೇಣಿ: 20.2–298.6 mm.',
      hi: 'अनुमानित मौसमी वर्षा (मिमी में)। डेटासेट सीमा: 20.2–298.6 mm।',
    },
  },
];

export default function SmartFarming({ onBack, language = 'en' }) {
  const { t } = useLanguage();
  const [values, setValues] = useState(initialValues);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showGuide, setShowGuide] = useState(false);

  const [district, setDistrict] = useState('MYSORE');
  const [moistureData, setMoistureData] = useState(null);
  const [moistureLoading, setMoistureLoading] = useState(false);
  const [moistureError, setMoistureError] = useState('');

  useEffect(() => {
    let active = true;
    setMoistureLoading(true);
    setMoistureError('');
    apiGet(`/api/farming/soil-moisture?district=${encodeURIComponent(district)}`)
      .then((data) => {
        if (active) setMoistureData(data);
      })
      .catch((err) => {
        if (active) setMoistureError(err.message || t('farming.moistureLoadError'));
      })
      .finally(() => {
        if (active) setMoistureLoading(false);
      });
    return () => {
      active = false;
    };
  }, [district, t]);

  function updateValue(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  function getFieldUnit(field) {
    return field.unitKey ? t(field.unitKey) : field.unit;
  }

  async function predictCrop(event) {
    event.preventDefault();
    setError('');
    setResult(null);

    for (const field of FIELD_META) {
      const value = Number(values[field.name]);
      if (
        String(values[field.name]).trim() === '' ||
        !Number.isFinite(value) ||
        value < field.min ||
        value > field.max
      ) {
        setError(
          t('farming.rangeError', {
            label: pickLang(language, field.label),
            min: field.min,
            max: field.max,
          })
        );
        return;
      }
    }

    setLoading(true);
    try {
      const payload = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Number(v)]));
      const data = await apiPost('/api/farming/predict', payload);
      setResult(data);
    } catch (err) {
      setError(err.message || t('farming.serverError'));
    } finally {
      setLoading(false);
    }
  }

  function downloadReport() {
    if (!result) return;
    const recCropDisplay = formatCropName(result.recommended_crop, language);
    const methodDisplay = t('farming.knnMethodLabel');
    const lines = [
      t('farming.reportHeader'),
      t('farming.reportGenerated', { date: new Date().toLocaleString() }),
      t('farming.reportDistrict', { district: formatDistrict(district, language) }),
      '',
      t('farming.reportInputSection'),
      ...FIELD_META.map((f) => `${pickLang(language, f.label)}: ${values[f.name]} ${getFieldUnit(f)}`),
      '',
      t('farming.reportRecSection'),
      `${t('farming.topRec')}: ${recCropDisplay}`,
      t('farming.reportMethod', { method: methodDisplay }),
      t('farming.reportRecords', { records: result.records_used }),
      ...result.alternatives.map(
        (alt) => `  - ${formatCropName(alt.crop, language)}: ${alt.votes} ${t('farming.votesLabel')} (${alt.percentage}%)`
      ),
      `${t('farming.voteNoteTitle')} ${t('farming.voteNoteDefault')}`,
      '',
      t('farming.reportMoistureSection'),
      moistureData
        ? `${t('farming.avgMoisture')}: ${moistureData.summary.avg_volume_pct_15cm}% (${t('farming.peakMonth')}: ${formatMonthLabel(moistureData.summary.peak_moisture_month, language)} ${moistureData.summary.peak_moisture_pct}%)`
        : t('farming.reportMoistureUnavailable'),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gram-sathi-farming-report-${district.toLowerCase()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const districtDisplay = formatDistrict(moistureData?.selected_district || district, language);

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button type="button" className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {t('backToDashboard')}
        </button>

        <span className="farming-tag">
          <Sparkles size={15} /> {t('farming.tag')}
        </span>
      </div>

      <section className="module-heading">
        <span className="farming-icon">
          <Sprout size={32} />
        </span>
        <p className="eyebrow">{t('farming.eyebrow')}</p>
        <h1>{t('farming.title')}</h1>
        <p>{t('farming.sub')}</p>
      </section>

      <div className="info-card-banner">
        <div>
          <strong><Info size={17} /> {t('farming.guideTitle')}</strong>
          <p>{t('farming.guideDesc')}</p>
        </div>
        <button type="button" className="secondary-btn" onClick={() => setShowGuide((v) => !v)}>
          {showGuide ? t('farming.hideGuide') : t('farming.showGuide')}
        </button>
      </div>

      {showGuide && (
        <section className="card-panel guide-grid">
          {FIELD_META.map((f) => (
            <div className="guide-item" key={f.name}>
              <strong>{pickLang(language, f.label)}</strong>
              <span className="unit-pill">{getFieldUnit(f)}</span>
              <p>{pickLang(language, f.help)}</p>
            </div>
          ))}
        </section>
      )}

      <div className="card-panel preset-bar">
        <div>
          <strong>{t('farming.presetsTitle')}</strong>
          <div className="preset-chips">
            {SAMPLE_PRESETS.map((preset) => (
              <button
                type="button"
                key={preset.label.en}
                className="chip-btn"
                onClick={() => setValues(preset.values)}
              >
                {pickLang(language, preset.label)}
              </button>
            ))}
          </div>
        </div>

        <label className="form-field district-picker">
          <span><MapPin size={15} /> {t('farming.districtLabel')}</span>
          <select value={district} onChange={(e) => setDistrict(e.target.value)}>
            {KARNATAKA_DISTRICTS_LIST.map((d) => (
              <option key={d} value={d}>{formatDistrict(d, language)}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="farming-layout">
        <form className="farming-form" onSubmit={predictCrop}>
          <div className="form-heading">
            <h2>{t('farming.formTitle')}</h2>
            <p>{t('farming.formSub')}</p>
          </div>

          <div className="farming-fields">
            {FIELD_META.map((field) => {
              const Icon = field.icon;
              return (
                <label className="farming-field" key={field.name} title={pickLang(language, field.help)}>
                  <span className="field-label">
                    <Icon size={17} />
                    {pickLang(language, field.label)}
                  </span>

                  <span className="field-input-wrap">
                    <input
                      type="number"
                      step="any"
                      min={field.min}
                      max={field.max}
                      value={values[field.name]}
                      onChange={(e) => updateValue(field.name, e.target.value)}
                      required
                    />
                    <span>{getFieldUnit(field)}</span>
                  </span>
                  <small className="field-hint">{pickLang(language, field.help)}</small>
                </label>
              );
            })}
          </div>

          <button className="primary-btn predict-button" type="submit" disabled={loading}>
            {loading ? (
              <><LoaderCircle className="spin" size={19} /> {t('farming.predicting')}</>
            ) : (
              <><Sparkles size={18} /> {t('farming.predictBtn')}</>
            )}
          </button>

          {error && <div className="farming-error">{error}</div>}
        </form>

        <section className="prediction-panel">
          {!result ? (
            <div className="prediction-empty">
              <span className="prediction-empty-icon"><Sprout size={42} /></span>
              <h2>{t('farming.emptyTitle')}</h2>
              <p>{t('farming.emptyDesc')}</p>
              <div className="prediction-tip">
                <CheckCircle2 size={18} /> {t('farming.emptyTip')}
              </div>
            </div>
          ) : (
            <div className="prediction-result">
              <div className="result-header-row">
                <span className="eyebrow">{t('farming.completeTag')}</span>
                <div className="action-btn-group no-print">
                  <button type="button" className="icon-chip-btn" onClick={() => window.print()}>
                    <Printer size={15} /> {t('farming.printBtn')}
                  </button>
                  <button type="button" className="icon-chip-btn" onClick={downloadReport}>
                    <Download size={15} /> {t('farming.downloadBtn')}
                  </button>
                </div>
              </div>

              <div className="result-crop-icon"><Sprout size={35} /></div>
              <p className="result-label">{t('farming.topRec')}</p>
              <h2>{formatCropName(result.recommended_crop, language)}</h2>

              <div className="result-method">
                <CheckCircle2 size={17} />
                {t('farming.recordsSummary', {
                  method: t('farming.knnMethodLabel'),
                  records: result.records_used?.toLocaleString() || '2,200',
                  crops: result.unique_crops || 22,
                })}
              </div>

              <p className="knn-explanation">
                {t('farming.knnExplanation', {
                  crop: formatCropName(result.recommended_crop, language),
                  votes: result.alternatives[0]?.votes ?? 5,
                  pct: result.alternatives[0]?.percentage ?? 100,
                  records: result.records_used?.toLocaleString() || '2,200',
                })}
              </p>

              <h3>{t('farming.nearestTitle')}</h3>

              {result.alternatives.map((item) => (
                <div className="crop-match" key={item.crop}>
                  <div className="crop-match-info">
                    <span>{formatCropName(item.crop, language)}</span>
                    <strong>{item.votes} / 5 {t('farming.votesLabel')}</strong>
                  </div>
                  <div className="match-bar">
                    <span style={{ width: `${item.percentage}%` }} />
                  </div>
                  <small>{item.percentage}% {t('farming.voteShare')}</small>
                </div>
              ))}

              <div className="result-disclaimer">
                <strong><AlertTriangle size={14} /> {t('farming.voteNoteTitle')}</strong>{' '}
                {t('farming.voteNoteDefault')}
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="card-panel moisture-section">
        <div className="moisture-header">
          <div>
            <span className="eyebrow"><BarChart3 size={15} /> {t('farming.moistureTag')}</span>
            <h2>{districtDisplay} — {t('farming.moistureSub')}</h2>
          </div>

          <span className="badge badge-warning">
            <AlertTriangle size={14} /> {t('farming.moistureBadge')}
          </span>
        </div>

        <p className="disclaimer-strip">
          {language === 'en' && moistureData?.disclaimer ? moistureData.disclaimer : t('farming.moistureDisclaimer')}
        </p>

        {moistureLoading && (
          <div className="center-state"><LoaderCircle className="spin" size={24} /> {t('farming.moistureLoading')}</div>
        )}

        {moistureError && <div className="farming-error">{moistureError}</div>}

        {moistureData && !moistureLoading && (
          <>
            <div className="stats-grid-4">
              <div className="stat-box">
                <small>{t('farming.avgMoisture')}</small>
                <strong>{moistureData.summary.avg_volume_pct_15cm}%</strong>
              </div>
              <div className="stat-box">
                <small>{t('farming.peakMonth')}</small>
                <strong>{formatMonthLabel(moistureData.summary.peak_moisture_month, language)} ({moistureData.summary.peak_moisture_pct}%)</strong>
              </div>
              <div className="stat-box">
                <small>{t('farming.driestMonth')}</small>
                <strong>{formatMonthLabel(moistureData.summary.lowest_moisture_month, language)} ({moistureData.summary.lowest_moisture_pct}%)</strong>
              </div>
              <div className="stat-box">
                <small>{t('farming.dailyRecords')}</small>
                <strong>{moistureData.district_records} / {moistureData.total_dataset_records}</strong>
              </div>
            </div>

            <div className="moisture-chart" role="img" aria-label={t('farming.moistureTag')}>
              {moistureData.monthly_trends.map((m) => {
                const maxBar = 50;
                const distHeight = Math.min(100, Math.round((m.avg_volume_pct_15cm / maxBar) * 100));
                const stateHeight = Math.min(100, Math.round((m.state_avg_volume_pct_15cm / maxBar) * 100));
                return (
                  <div className="chart-col" key={m.month_code}>
                    <div className="chart-bars">
                      <div
                        className="bar-district"
                        style={{ height: `${distHeight}%` }}
                        title={`${districtDisplay}: ${m.avg_volume_pct_15cm}% (${m.observations} ${t('farming.daysLabel')})`}
                      >
                        <span>{m.avg_volume_pct_15cm}%</span>
                      </div>
                      <div
                        className="bar-state"
                        style={{ height: `${stateHeight}%` }}
                        title={`${t('farming.legendState')}: ${m.state_avg_volume_pct_15cm}%`}
                      />
                    </div>
                    <small className="chart-label">{formatMonthLabel(m.label.replace(' 2020', ''), language)}</small>
                  </div>
                );
              })}
            </div>

            <div className="chart-legend">
              <span><i className="dot-district" /> {t('farming.legendDistrict', { district: districtDisplay })}</span>
              <span><i className="dot-state" /> {t('farming.legendState')}</span>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
