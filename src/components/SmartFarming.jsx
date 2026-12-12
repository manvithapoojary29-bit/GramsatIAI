import { useEffect, useState } from 'react';
import {
  Sprout, Thermometer, Droplets, FlaskConical, Leaf, CloudRain,
  LoaderCircle, ArrowLeft, Sparkles, CheckCircle2, Info, AlertTriangle,
  Printer, Download, BarChart3, MapPin
} from 'lucide-react';
import { apiGet, apiPost } from '../utils/api';
import { KARNATAKA_DISTRICTS_LIST, pickLang } from '../utils/i18n';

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
    label: { en: 'Paddy / Wet Kharif Sample', kn: 'ಭತ್ತ ಮಾದರಿ', hi: 'धान / खरीफ नमूना' },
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
    unit: 'kg/ha (dataset scale)',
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
    unit: 'kg/ha (dataset scale)',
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
    unit: 'kg/ha (dataset scale)',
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
    unit: 'pH (0–14)',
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

const UI = {
  en: {
    back: 'Back to Dashboard',
    tag: 'KNN CROP ML + HISTORICAL SOIL INSIGHTS',
    eyebrow: 'SMART FARMING',
    title: 'Find the Right Crop for Your Soil',
    sub: 'Enter soil nutrients and climate values from your Soil Health Card. Our K-Nearest Neighbours model compares your soil against 2,200 agricultural records.',
    guideTitle: 'Where to Find NPK & pH Values (Soil Health Card Guide)',
    guideDesc: 'Check your Karnataka Soil Health Card from the nearest Raitha Samparka Kendra (RSK) or Krishi Vigyan Kendra (KVK). Note: The crop dataset uses numeric nutrient scales commonly aligned with kg/ha, temperature in °C, humidity in %, and rainfall in mm.',
    showGuide: 'What Each Input Means',
    hideGuide: 'Hide Guide',
    presetsTitle: 'Sample Soil Presets (for learning/testing):',
    districtLabel: 'Karnataka District (Historical Moisture)',
    formTitle: 'Soil & Climate Input Values',
    formSub: 'Enter all seven values; open the guide above for meanings and dataset ranges.',
    predicting: 'Analysing your soil data...',
    predictBtn: 'Predict Suitable Crops',
    emptyTitle: 'Your Crop Recommendation',
    emptyDesc: 'Submit your soil and weather parameters to inspect the top matching crops from the 2,200-record dataset.',
    emptyTip: 'Backed by Crop_recommendation_cleaned.csv (2,200 records)',
    completeTag: 'PREDICTION COMPLETE',
    topRec: 'Top dataset recommendation',
    nearestTitle: 'Nearest Dataset Matches (k=5 Neighbours)',
    votesLabel: 'votes',
    voteShare: 'of nearest dataset neighbour votes',
    voteNoteTitle: 'Important Vote % Note:',
    moistureTag: 'HISTORICAL DISTRICT SOIL MOISTURE (2020)',
    moistureBadge: 'Historical 2020 Data — NOT Live Conditions',
    moistureSub: 'Jan–Sep 2020 Trend (15 cm depth)',
  },
  kn: {
    back: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
    tag: 'AI ಬೆಳೆ ಸಲಹೆ + 2020 ತೇವಾಂಶ ವಿಶ್ಲೇಷಣೆ',
    eyebrow: 'ಸ್ಮಾರ್ಟ್ ಕೃಷಿ',
    title: 'ನಿಮ್ಮ ಮಣ್ಣಿಗೆ ಸೂಕ್ತವಾದ ಬೆಳೆಯನ್ನು ಕಂಡುಹಿಡಿಯಿರಿ',
    sub: 'ನಿಮ್ಮ ಮಣ್ಣಿನ ಪರೀಕ್ಷಾ ವರದಿಯ (Soil Health Card) N, P, K, pH ಮತ್ತು ಹವಾಮಾನ ಮೌಲ್ಯಗಳನ್ನು ನಮೂದಿಸಿ. 2,200 ದಾಖಲೆಗಳ KNN ಮಾದರಿಯು ಸೂಕ್ತ ಬೆಳೆಗಳನ್ನು ಸೂಚಿಸುತ್ತದೆ.',
    guideTitle: 'ಮಣ್ಣು ಪರೀಕ್ಷಾ ವರದಿ (Soil Health Card) ಮಾರ್ಗದರ್ಶಿ',
    guideDesc: 'ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (RSK) ಅಥವಾ ಮಣ್ಣು ಆರೋಗ್ಯ ಕಾರ್ಡ್‌ನಲ್ಲಿ ಸಾರಜನಕ (N), ರಂಜಕ (P), ಪೊಟ್ಯಾಸಿಯಮ್ (K) ಮತ್ತು pH ಮೌಲ್ಯಗಳು ಇರುತ್ತವೆ.',
    showGuide: 'ಸರಳ ವಿವರಣೆ ನೋಡಿ',
    hideGuide: 'ವಿವರ ಮುಚ್ಚಿ',
    presetsTitle: 'ತ್ವರಿತ ಮಾದರಿ ಮೌಲ್ಯಗಳು (ಪರೀಕ್ಷೆಗಾಗಿ):',
    districtLabel: 'ಕರ್ನಾಟಕ ಜಿಲ್ಲೆ (ಐತಿಹಾಸಿಕ ತೇವಾಂಶಕ್ಕಾಗಿ)',
    formTitle: 'ಮಣ್ಣು ಮತ್ತು ಹವಾಮಾನ ವಿವರಗಳು',
    formSub: 'ಎಲ್ಲ 7 ಮೌಲ್ಯಗಳನ್ನು ನಿಖರವಾಗಿ ನಮೂದಿಸಿ.',
    predicting: 'ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...',
    predictBtn: 'ಸೂಕ್ತ ಬೆಳೆಗಳನ್ನು ಸೂಚಿಸಿ',
    emptyTitle: 'ಬೆಳೆ ಶಿಫಾರಸು ಫಲಿತಾಂಶ',
    emptyDesc: 'ಮಣ್ಣು ಮತ್ತು ಹವಾಮಾನ ವಿವರಗಳನ್ನು ಸಲ್ಲಿಸಿದ ನಂತರ ಇಲ್ಲಿ ಫಲಿತಾಂಶ ಕಾಣಿಸುತ್ತದೆ.',
    emptyTip: '2,200 ದಾಖಲೆಗಳ KNN ಮಾದರಿ',
    completeTag: 'ವಿಶ್ಲೇಷಣೆ ಪೂರ್ಣಗೊಂಡಿದೆ',
    topRec: 'ಪ್ರಮುಖ ಡೇಟಾಸೆಟ್ ಶಿಫಾರಸು',
    nearestTitle: 'ಸಮೀಪದ ಡೇಟಾಸೆಟ್ ಹೊಂದಾಣಿಕೆಗಳು',
    votesLabel: 'ಮತಗಳು',
    voteShare: 'ಸಮೀಪದ ದಾಖಲೆಗಳ ಮತ ಪಾಲು',
    voteNoteTitle: 'ಪ್ರಮುಖ ಸೂಚನೆ:',
    moistureTag: 'ಐತಿಹಾಸಿಕ ಜಿಲ್ಲಾ ಮಣ್ಣಿನ ತೇವಾಂಶ (2020)',
    moistureBadge: 'ಐತಿಹಾಸಿಕ 2020 ಡೇಟಾ (ಲೈವ್ ಅಲ್ಲ)',
    moistureSub: '2020 (ಜನವರಿ–ಸೆಪ್ಟೆಂಬರ್) 15 ಸೆಂ.ಮೀ ತೇವಾಂಶ ಪ್ರವೃತ್ತಿ',
  },
  hi: {
    back: 'डैशबोर्ड पर वापस जाएँ',
    tag: 'KNN फसल ML + ऐतिहासिक मिट्टी नमी',
    eyebrow: 'स्मार्ट खेती',
    title: 'अपनी मिट्टी के लिए सही फसल खोजें',
    sub: 'अपने मृदा स्वास्थ्य कार्ड (Soil Health Card) से N, P, K, pH और मौसम मान दर्ज करें। हमारा KNN मॉडल 2,200 कृषि रिकॉर्ड से तुलना करके उपयुक्त फसल बताता है।',
    guideTitle: 'NPK और pH मान कहाँ देखें (Soil Health Card गाइड)',
    guideDesc: 'अपने नजदीकी रायत संपर्क केंद्र (RSK) या कृषि विज्ञान केंद्र (KVK) के मृदा स्वास्थ्य कार्ड में N, P, K और pH मान देखें।',
    showGuide: 'इनपुट का अर्थ देखें',
    hideGuide: 'गाइड छुपाएँ',
    presetsTitle: 'नमूना मिट्टी मान (सीखने व परीक्षण के लिए):',
    districtLabel: 'कर्नाटक जिला (ऐतिहासिक नमी के लिए)',
    formTitle: 'मिट्टी व मौसम का विवरण',
    formSub: 'सभी सात मान दर्ज करें; अर्थ और सीमा के लिए ऊपर गाइड देखें।',
    predicting: 'डेटा का विश्लेषण हो रहा है...',
    predictBtn: 'उपयुक्त फसलें सुझाएँ',
    emptyTitle: 'आपकी फसल अनुशंसा',
    emptyDesc: '2,200 रिकॉर्ड डेटासेट से उपयुक्त फसलें देखने के लिए मिट्टी व मौसम विवरण जमा करें।',
    emptyTip: 'Crop_recommendation_cleaned.csv (2,200 रिकॉर्ड) पर आधारित',
    completeTag: 'विश्लेषण पूर्ण',
    topRec: 'शीर्ष डेटासेट अनुशंसा',
    nearestTitle: 'निकटतम डेटासेट मिलान (k=5 पड़ोसी)',
    votesLabel: 'वोट',
    voteShare: 'निकटतम डेटासेट वोट हिस्सा',
    voteNoteTitle: 'महत्वपूर्ण सूचना:',
    moistureTag: 'ऐतिहासिक जिला मिट्टी नमी (2020)',
    moistureBadge: 'ऐतिहासिक 2020 डेटा — लाइव स्थिति नहीं',
    moistureSub: 'जनवरी–सितंबर 2020 प्रवृत्ति (15 सेमी गहराई)',
  },
};

export default function SmartFarming({ onBack, language = 'en' }) {
  const ui = pickLang(language, UI);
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
        if (active) setMoistureError(err.message || 'Could not load historical moisture data.');
      })
      .finally(() => {
        if (active) setMoistureLoading(false);
      });
    return () => {
      active = false;
    };
  }, [district]);

  function updateValue(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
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
        setError(`${pickLang(language, field.label)} must be between ${field.min} and ${field.max}.`);
        return;
      }
    }

    setLoading(true);
    try {
      const payload = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Number(v)]));
      const data = await apiPost('/api/farming/predict', payload);
      setResult(data);
    } catch (err) {
      setError(err.message || 'Unable to connect to the farming prediction server.');
    } finally {
      setLoading(false);
    }
  }

  function downloadReport() {
    if (!result) return;
    const lines = [
      'GRAM SATHI AI — SMART FARMING CROP & SOIL REPORT',
      `Generated: ${new Date().toLocaleString()}`,
      `Selected Karnataka District: ${district}`,
      '',
      '--- INPUT SOIL & WEATHER VALUES ---',
      ...FIELD_META.map((f) => `${f.label.en}: ${values[f.name]} ${f.unit}`),
      '',
      '--- ML CROP RECOMMENDATION ---',
      `Top Suggested Crop: ${result.recommended_crop}`,
      `Model Method: ${result.method}`,
      `Dataset Records Used: ${result.records_used}`,
      'Neighbour Votes:',
      ...result.alternatives.map((alt) => `  - ${alt.crop}: ${alt.votes} votes (${alt.percentage}% of k=5 neighbours)`),
      `Note: ${result.vote_note || 'Vote percentages are NOT guaranteed crop success probabilities.'}`,
      '',
      '--- HISTORICAL 2020 SOIL MOISTURE SUMMARY (NOT LIVE DATA) ---',
      moistureData
        ? `District Avg Moisture % (Jan–Sep 2020 at 15cm): ${moistureData.summary.avg_volume_pct_15cm}% (Peak: ${moistureData.summary.peak_moisture_month} ${moistureData.summary.peak_moisture_pct}%)`
        : 'Historical data unavailable.',
      moistureData?.disclaimer || '',
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gram-sathi-farming-report-${district.toLowerCase()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="module-page">
      <div className="module-topbar">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={18} /> {ui.back}
        </button>

        <span className="farming-tag">
          <Sparkles size={15} /> {ui.tag}
        </span>
      </div>

      <section className="module-heading">
        <span className="farming-icon">
          <Sprout size={32} />
        </span>
        <p className="eyebrow">{ui.eyebrow}</p>
        <h1>{ui.title}</h1>
        <p>{ui.sub}</p>
      </section>

      <div className="info-card-banner">
        <div>
          <strong><Info size={17} /> {ui.guideTitle}</strong>
          <p>{ui.guideDesc}</p>
        </div>
        <button type="button" className="secondary-btn" onClick={() => setShowGuide((v) => !v)}>
          {showGuide ? ui.hideGuide : ui.showGuide}
        </button>
      </div>

      {showGuide && (
        <section className="card-panel guide-grid">
          {FIELD_META.map((f) => (
            <div className="guide-item" key={f.name}>
              <strong>{pickLang(language, f.label)}</strong>
              <span className="unit-pill">{f.unit}</span>
              <p>{pickLang(language, f.help)}</p>
            </div>
          ))}
        </section>
      )}

      <div className="card-panel preset-bar">
        <div>
          <strong>{ui.presetsTitle}</strong>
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
          <span><MapPin size={15} /> {ui.districtLabel}</span>
          <select value={district} onChange={(e) => setDistrict(e.target.value)}>
            {KARNATAKA_DISTRICTS_LIST.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="farming-layout">
        <form className="farming-form" onSubmit={predictCrop}>
          <div className="form-heading">
            <h2>{ui.formTitle}</h2>
            <p>{ui.formSub}</p>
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
                    <span>{field.unit}</span>
                  </span>
                  <small className="field-hint">{pickLang(language, field.help)}</small>
                </label>
              );
            })}
          </div>

          <button className="primary-btn predict-button" type="submit" disabled={loading}>
            {loading ? (
              <><LoaderCircle className="spin" size={19} /> {ui.predicting}</>
            ) : (
              <><Sparkles size={18} /> {ui.predictBtn}</>
            )}
          </button>

          {error && <div className="farming-error">{error}</div>}
        </form>

        <section className="prediction-panel">
          {!result ? (
            <div className="prediction-empty">
              <span className="prediction-empty-icon"><Sprout size={42} /></span>
              <h2>{ui.emptyTitle}</h2>
              <p>{ui.emptyDesc}</p>
              <div className="prediction-tip">
                <CheckCircle2 size={18} /> {ui.emptyTip}
              </div>
            </div>
          ) : (
            <div className="prediction-result">
              <div className="result-header-row">
                <span className="eyebrow">{ui.completeTag}</span>
                <div className="action-btn-group no-print">
                  <button type="button" className="icon-chip-btn" onClick={() => window.print()}>
                    <Printer size={15} /> Print
                  </button>
                  <button type="button" className="icon-chip-btn" onClick={downloadReport}>
                    <Download size={15} /> Download
                  </button>
                </div>
              </div>

              <div className="result-crop-icon"><Sprout size={35} /></div>
              <p className="result-label">{ui.topRec}</p>
              <h2>{result.recommended_crop}</h2>

              <div className="result-method">
                <CheckCircle2 size={17} />
                {result.method} • {result.records_used?.toLocaleString()} records ({result.unique_crops || 22} crops)
              </div>

              <h3>{ui.nearestTitle}</h3>

              {result.alternatives.map((item) => (
                <div className="crop-match" key={item.crop}>
                  <div className="crop-match-info">
                    <span>{item.crop}</span>
                    <strong>{item.votes} / 5 {ui.votesLabel}</strong>
                  </div>
                  <div className="match-bar">
                    <span style={{ width: `${item.percentage}%` }} />
                  </div>
                  <small>{item.percentage}% {ui.voteShare}</small>
                </div>
              ))}

              <div className="result-disclaimer">
                <strong><AlertTriangle size={14} /> {ui.voteNoteTitle}</strong>{' '}
                {result.vote_note ||
                  'Vote percentages show how many of the 5 closest historical dataset records matched each crop—they are NOT guaranteed crop success probabilities.'}
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="card-panel moisture-section">
        <div className="moisture-header">
          <div>
            <span className="eyebrow"><BarChart3 size={15} /> {ui.moistureTag}</span>
            <h2>{moistureData?.selected_district || district} — {ui.moistureSub}</h2>
          </div>

          <span className="badge badge-warning">
            <AlertTriangle size={14} /> {ui.moistureBadge}
          </span>
        </div>

        <p className="disclaimer-strip">
          {moistureData?.disclaimer ||
            'Historical 2020 dataset only (Jan 2020 - Sep 2020 at 15 cm depth). These measurements do NOT represent current or live soil moisture.'}
        </p>

        {moistureLoading && (
          <div className="center-state"><LoaderCircle className="spin" size={24} /> Loading 2020 district records...</div>
        )}

        {moistureError && <div className="farming-error">{moistureError}</div>}

        {moistureData && !moistureLoading && (
          <>
            <div className="stats-grid-4">
              <div className="stat-box">
                <small>2020 Avg Moisture %</small>
                <strong>{moistureData.summary.avg_volume_pct_15cm}%</strong>
              </div>
              <div className="stat-box">
                <small>Peak Month (2020)</small>
                <strong>{moistureData.summary.peak_moisture_month} ({moistureData.summary.peak_moisture_pct}%)</strong>
              </div>
              <div className="stat-box">
                <small>Driest Month (2020)</small>
                <strong>{moistureData.summary.lowest_moisture_month} ({moistureData.summary.lowest_moisture_pct}%)</strong>
              </div>
              <div className="stat-box">
                <small>2020 Daily Records</small>
                <strong>{moistureData.district_records} / {moistureData.total_dataset_records}</strong>
              </div>
            </div>

            <div className="moisture-chart" role="img" aria-label="2020 Monthly Soil Moisture Chart">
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
                        title={`${moistureData.selected_district}: ${m.avg_volume_pct_15cm}% (${m.observations} days)`}
                      >
                        <span>{m.avg_volume_pct_15cm}%</span>
                      </div>
                      <div
                        className="bar-state"
                        style={{ height: `${stateHeight}%` }}
                        title={`Karnataka Avg: ${m.state_avg_volume_pct_15cm}%`}
                      />
                    </div>
                    <small className="chart-label">{m.label.replace(' 2020', '')}</small>
                  </div>
                );
              })}
            </div>

            <div className="chart-legend">
              <span><i className="dot-district" /> {moistureData.selected_district} (2020 Avg %)</span>
              <span><i className="dot-state" /> Karnataka 30-District Avg (2020 %)</span>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
