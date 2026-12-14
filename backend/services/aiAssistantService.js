import fs from 'fs';
import path from 'path';
import { getRootDir } from '../utils/env.js';
import { parseCsvFile } from '../utils/csvLoader.js';
import { searchSchemes, searchEducationScholarships } from './schemesService.js';
import { searchEmploymentPortals } from './jobsService.js';
import { answerHealthQuery } from './healthcareService.js';
import { runPythonJson } from '../utils/pythonRunner.js';

let cachedCropStats = null;

function getCropDatasetSummary() {
  if (cachedCropStats) return cachedCropStats;
  const csvPath = path.join(getRootDir(), 'datasets', 'Crop_recommendation_cleaned.csv');
  if (!fs.existsSync(csvPath)) return {};
  const rows = parseCsvFile(csvPath);
  const grouped = {};
  for (const r of rows) {
    const label = (r.label || '').toLowerCase();
    if (!label) continue;
    if (!grouped[label]) grouped[label] = { count: 0, N: 0, P: 0, K: 0, ph: 0, rainfall: 0, temp: 0 };
    const g = grouped[label];
    g.count += 1;
    g.N += Number(r.N || 0);
    g.P += Number(r.P || 0);
    g.K += Number(r.K || 0);
    g.ph += Number(r.ph || 0);
    g.rainfall += Number(r.rainfall || 0);
    g.temp += Number(r.temperature || 0);
  }
  const summary = {};
  for (const [crop, g] of Object.entries(grouped)) {
    summary[crop] = {
      records: g.count,
      avgN: Math.round(g.N / g.count),
      avgP: Math.round(g.P / g.count),
      avgK: Math.round(g.K / g.count),
      avgPh: (g.ph / g.count).toFixed(1),
      avgRainfall: Math.round(g.rainfall / g.count),
      avgTemp: (g.temp / g.count).toFixed(1),
    };
  }
  cachedCropStats = summary;
  return cachedCropStats;
}

const CROP_TRANSLATIONS = {
  apple: { en: 'Apple', kn: 'ಸೇಬು', hi: 'सेब', terms: ['apple', 'ಸೇಬು', 'सेब'] },
  banana: { en: 'Banana', kn: 'ಬಾಳೆಹಣ್ಣು', hi: 'केला', terms: ['banana', 'ಬಾಳೆಹಣ್ಣು', 'ಬಾಳೆ', 'केला'] },
  blackgram: { en: 'Black Gram', kn: 'ಉದ್ದು', hi: 'उड़द', terms: ['blackgram', 'black gram', 'ಉದ್ದು', 'उड़द'] },
  chickpea: { en: 'Chickpea', kn: 'ಕಡಲೆ', hi: 'चना', terms: ['chickpea', 'ಕಡಲೆ', 'चना'] },
  coconut: { en: 'Coconut', kn: 'ತೆಂಗಿನಕಾಯಿ', hi: 'नारियल', terms: ['coconut', 'ತೆಂಗಿನಕಾಯಿ', 'ತೆಂಗು', 'नारियल'] },
  coffee: { en: 'Coffee', kn: 'ಕಾಫಿ', hi: 'कॉफ़ी', terms: ['coffee', 'ಕಾಫಿ', 'कॉफ़ी', 'कॉफी'] },
  cotton: { en: 'Cotton', kn: 'ಹತ್ತಿ', hi: 'कपास', terms: ['cotton', 'ಹತ್ತಿ', 'कपास'] },
  grapes: { en: 'Grapes', kn: 'ದ್ರಾಕ್ಷಿ', hi: 'अंगूर', terms: ['grapes', 'grape', 'ದ್ರಾಕ್ಷಿ', 'अंगूर'] },
  jute: { en: 'Jute', kn: 'ಸೆಣಬು', hi: 'जूट', terms: ['jute', 'ಸೆಣಬು', 'जूट'] },
  kidneybeans: { en: 'Kidney Beans', kn: 'ರಾಜ್ಮಾ (ಹುರುಳಿ ಕಾಳು)', hi: 'राजमा', terms: ['kidneybeans', 'kidney beans', 'ರಾಜ್ಮಾ', 'ಹುರುಳಿ', 'राजमा'] },
  lentil: { en: 'Lentil', kn: 'ಮಸೂರ್ ಬೇಳೆ', hi: 'मसूर दाल', terms: ['lentil', 'ಮಸೂರ್', 'ಬೇಳೆ', 'मसूर'] },
  maize: { en: 'Maize', kn: 'ಮೆಕ್ಕೆಜೋಳ', hi: 'मक्का', terms: ['maize', 'corn', 'ಮೆಕ್ಕೆಜೋಳ', 'ಜೋಳ', 'मक्का'] },
  mango: { en: 'Mango', kn: 'ಮಾವಿನಹಣ್ಣು', hi: 'आम', terms: ['mango', 'ಮಾವಿನಹಣ್ಣು', 'ಮಾವು', 'आम'] },
  mothbeans: { en: 'Moth Beans', kn: 'ಮೋಥ್ ಬೀನ್ಸ್', hi: 'मोठ', terms: ['mothbeans', 'moth beans', 'ಮೋಥ್', 'मोठ'] },
  mungbean: { en: 'Mung Bean', kn: 'ಹೆಸರು ಕಾಳು', hi: 'मूँग', terms: ['mungbean', 'mung bean', 'ಹೆಸರು', 'मूँग', 'मूंग'] },
  muskmelon: { en: 'Muskmelon', kn: 'ಕರಬೂಜ', hi: 'खरबूजा', terms: ['muskmelon', 'ಕರಬೂಜ', 'खरबूजा'] },
  orange: { en: 'Orange', kn: 'ಕಿತ್ತಳೆ', hi: 'संतरा', terms: ['orange', 'ಕಿತ್ತಳೆ', 'संतरा'] },
  papaya: { en: 'Papaya', kn: 'ಪಪ್ಪಾಯಿ', hi: 'पपीता', terms: ['papaya', 'ಪಪ್ಪಾಯಿ', 'ಪರಂಗಿ', 'पपीता'] },
  pigeonpeas: { en: 'Pigeon Peas (Tur)', kn: 'ತೊಗರಿ', hi: 'अरहर / तूर', terms: ['pigeonpeas', 'pigeon peas', 'tur', 'ತೊಗರಿ', 'अरहर', 'तूर'] },
  pomegranate: { en: 'Pomegranate', kn: 'ದಾಳಿಂಬೆ', hi: 'अनार', terms: ['pomegranate', 'ದಾಳಿಂಬೆ', 'अनार'] },
  rice: { en: 'Rice (Paddy)', kn: 'ಭತ್ತ / ಅಕ್ಕಿ', hi: 'धान / चावल', terms: ['rice', 'paddy', 'ಭತ್ತ', 'ಅಕ್ಕಿ', 'धान', 'चावल'] },
  watermelon: { en: 'Watermelon', kn: 'ಕಲ್ಲಂಗಡಿ', hi: 'तरबूज', terms: ['watermelon', 'ಕಲ್ಲಂಗಡಿ', 'तरबूज'] },
};

function getLocalizedCropName(cropKey, lang = 'en') {
  const entry = CROP_TRANSLATIONS[String(cropKey || '').toLowerCase()];
  if (!entry) return cropKey;
  return entry[lang] || entry.en;
}

function translateStatusLabel(status, lang = 'en') {
  const map = {
    'Verified from official source': {
      en: 'Verified from official source',
      kn: 'ಅಧಿಕೃತ ಮೂಲದಿಂದ ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
      hi: 'आधिकारिक स्रोत से सत्यापित',
    },
    'Needs verification': {
      en: 'Needs verification',
      kn: 'ಪರಿಶೀಲನೆ ಅಗತ್ಯವಿದೆ',
      hi: 'सत्यापन आवश्यक',
    },
    'Historical or outdated record': {
      en: 'Historical or outdated record',
      kn: 'ಹಳೆಯ ಅಥವಾ ಅವಧಿ ಮೀರಿದ ದಾಖಲೆ',
      hi: 'ऐतिहासिक या पुराना रिकॉर्ड',
    },
  };
  return map[status]?.[lang] || status;
}

const MODULE_KEYWORDS = {
  farming: /(crop|soil|npk|nitrogen|phosphorus|potassium|ph|moisture|rain|rice|ragi|maize|coffee|cotton|coconut|jute|farming|agriculture|ಬೆಳೆ|ಮಣ್ಣು|ಕೃಷಿ|ನೀರಾವರಿ|ಭತ್ತ|ಅಕ್ಕಿ|ಮೆಕ್ಕೆಜೋಳ|ಕಾಫಿ|ಸೆಣಬು|(?:^|\s)ಹತ್ತಿ(?:\s|$|[,.?])|ತೆಂಗಿನಕಾಯಿ|ತೊಗರಿ|फसल|मिट्टी|खेती|कृषि|सिंचाई|धान|रागी|मक्का|कॉफ़ी|जूट)/i,
  schemes: /(scheme|yojana|yojane|subsidy|pension|loan|eligibility|bpl|ration|bhagyalaxmi|udyogini|airavata|ಯೋಜನೆ|ಸಬ್ಸಿಡಿ|ಸಹಾಯಧನ|ಪಿಂಚಣಿ|योजना|सब्सिडी|पेंशन|पात्रता|किसान)/i,
  'local-services': /(plumber|electrician|carpenter|mechanic|tractor|pump|mason|painter|tailor|pest|cleaning|local service|ಪ್ಲಂಬರ್|ಎಲೆಕ್ಟ್ರಿಷಿಯನ್|ಮೆಕ್ಯಾನಿಕ್|ಟ್ರ್ಯಾಕ್ಟರ್|ಸ್ಥಳೀಯ ಸೇವೆ|प्लंबर|इलेक्ट्रीशियन|मैकेनिक|ट्रैक्टर|पंप|स्थानीय सेवा)/i,
  complaints: /(complaint|grievance|water|road|pothole|electric|sanitation|garbage|drain|track|ದೂರು|ನೀರು|ರಸ್ತೆ|ವಿದ್ಯುತ್|ಕಸ|शिकायत|पानी|सड़क|बिजली|सफ़ाई)/i,
  jobs: /(job|employment|resume|skill|kpsc|ncs|training|apprentice|vacancy|ಉದ್ಯೋಗ|ಕೆಲಸ|ಕೌಶಲ್ಯ|नौकरी|रोजगार|कौशल|रिज़्यूमे)/i,
  marketplace: /(market|sell|buy|price|listing|produce|arecanut|jaggery|manure|ಮಾರುಕಟ್ಟೆ|ಮಾರಾಟ|ಖರೀದಿ|ಬೆಲೆ|बाज़ार|मंडी|खरीद|बेच|कीमत)/i,
  healthcare: /(health|doctor|hospital|phc|medicine|fever|pregnant|ambulance|108|104|ಆರೋಗ್ಯ|ವೈದ್ಯ|ಆಸ್ಪತ್ರೆ|ಜ್ವರ|स्वास्थ्य|डॉक्टर|अस्पताल|बुखार|दवा)/i,
  education: /(education|scholarship|student|school|college|ssp|nsp|vidyasiri|ಶಿಕ್ಷಣ|ವಿದ್ಯಾರ್ಥಿವೇತನ|ಶಾಲೆ|ಕಾಲೇಜು|शिक्षा|छात्रवृत्ति|स्कूल|कॉलेज)/i,
  weather: /(weather|forecast|climate|temperature|humidity|monsoon|imd|ksndmc|ಹವಾಮಾನ|ಮಳೆ|ತಾಪಮಾನ|मौसम|बारिश|तापमान|जलवायु)/i,
};

function detectResponseLanguage(message, uiLanguage = 'en') {
  if (/[\u0C80-\u0CFF]/.test(message)) return 'kn';
  if (/[\u0900-\u097F]/.test(message)) return 'hi';
  return ['en', 'kn', 'hi'].includes(uiLanguage) ? uiLanguage : 'en';
}

function detectIntent(message, moduleContext) {
  for (const [intent, pattern] of Object.entries(MODULE_KEYWORDS)) {
    if (pattern.test(message)) return intent;
  }
  return moduleContext && moduleContext !== 'home' ? moduleContext : 'general';
}

function buildDatasetRetrievalContext(message, moduleContext, responseLang) {
  const intent = detectIntent(message, moduleContext);
  const sources = [];
  const contextLines = [];
  const qLower = message.toLowerCase();

  // Farming dataset lookup
  if (intent === 'farming') {
    const cropStats = getCropDatasetSummary();
    const matchedCrops = Object.keys(cropStats).filter((c) => {
      const terms = CROP_TRANSLATIONS[c]?.terms || [c];
      return terms.some((t) => qLower.includes(t.toLowerCase()));
    });
    if (matchedCrops.length > 0) {
      const heading = {
        en: 'Crop profiles from Crop_recommendation_cleaned.csv (2,200 records):',
        kn: 'Crop_recommendation_cleaned.csv (2,200 ದಾಖಲೆಗಳು) ನಿಂದ ಬೆಳೆ ಮಾಹಿತಿ:',
        hi: 'Crop_recommendation_cleaned.csv (2,200 रिकॉर्ड) से फसल विवरण:',
      }[responseLang];
      contextLines.push(heading);
      for (const crop of matchedCrops.slice(0, 3)) {
        const st = cropStats[crop];
        const cropLabel = getLocalizedCropName(crop, responseLang);
        if (responseLang === 'kn') {
          contextLines.push(
            `- ${cropLabel}: ಸರಾಸರಿ N=${st.avgN}, P=${st.avgP}, K=${st.avgK}, pH=${st.avgPh}, ತಾಪಮಾನ=${st.avgTemp}°C, ಮಳೆ=${st.avgRainfall}mm (${st.records} ದಾಖಲೆಗಳು).`
          );
        } else if (responseLang === 'hi') {
          contextLines.push(
            `- ${cropLabel}: औसत N=${st.avgN}, P=${st.avgP}, K=${st.avgK}, pH=${st.avgPh}, तापमान=${st.avgTemp}°C, वर्षा=${st.avgRainfall}mm (${st.records} रिकॉर्ड).`
          );
        } else {
          contextLines.push(
            `- ${cropLabel}: avg N=${st.avgN}, P=${st.avgP}, K=${st.avgK}, pH=${st.avgPh}, temp=${st.avgTemp}°C, rainfall=${st.avgRainfall}mm (${st.records} records).`
          );
        }
      }
    } else {
      const overviewLine = {
        en: 'Crop dataset covers 22 crops (Rice, Maize, Coffee, Jute, Cotton, Coconut, Chickpea, Pigeon Peas, etc.) across 2,200 records plus 7,440 historical 2020 soil moisture records across 30 Karnataka districts.',
        kn: 'ಬೆಳೆ ಡೇಟಾಸೆಟ್ 2,200 ದಾಖಲೆಗಳಲ್ಲಿ 22 ಬೆಳೆಗಳನ್ನು (ಭತ್ತ / ಅಕ್ಕಿ, ಮೆಕ್ಕೆಜೋಳ, ಕಾಫಿ, ಸೆಣಬು, ಹತ್ತಿ, ತೆಂಗಿನಕಾಯಿ, ಕಡಲೆ, ತೊಗರಿ ಇತ್ಯಾದಿ) ಹಾಗೂ ಕರ್ನಾಟಕದ 30 ಜಿಲ್ಲೆಗಳ 7,440 ಐತಿಹಾಸಿಕ 2020 ಮಣ್ಣಿನ ತೇವಾಂಶ ದಾಖಲೆಗಳನ್ನು ಒಳಗೊಂಡಿದೆ.',
        hi: 'फसल डेटासेट में 2,200 रिकॉर्ड में 22 फसलें (धान / चावल, मक्का, कॉफ़ी, जूट, कपास, नारियल, चना, अरहर आदि) तथा कर्नाटक के 30 जिलों के 7,440 ऐतिहासिक 2020 मिट्टी नमी रिकॉर्ड शामिल हैं।',
      }[responseLang];
      contextLines.push(overviewLine);
    }
  }

  // Schemes lookup
  if (intent === 'schemes' || intent === 'general' || intent === 'farming') {
    const schemeQuery = intent === 'farming' ? `${message} farmer agriculture` : message;
    const schemeHits = searchSchemes({ q: schemeQuery, scope: 'karnataka_and_central', limit: 3 });
    if (schemeHits.schemes.length > 0) {
      const schemesHeading = {
        en: 'Top matching government schemes from gov_myscheme_data.csv & Karnataka review:',
        kn: 'gov_myscheme_data.csv ಮತ್ತು ಕರ್ನಾಟಕ ಪರಿಶೀಲನೆಯಿಂದ ಹೊಂದಾಣಿಕೆಯಾಗುವ ಪ್ರಮುಖ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು:',
        hi: 'gov_myscheme_data.csv व कर्नाटक समीक्षा से मेल खाने वाली प्रमुख सरकारी योजनाएँ:',
      }[responseLang];
      contextLines.push(schemesHeading);
      for (const s of schemeHits.schemes) {
        const badgeText = translateStatusLabel(s.verificationStatus, responseLang);
        contextLines.push(
          `- ${s.name} [${s.scope} | ${badgeText}]: ${s.benefits.slice(0, 170)}...`
        );
        sources.push({
          type: 'scheme',
          title: s.name,
          badge: s.verificationStatus,
          url: s.officialLink || s.myschemeUrl,
        });
      }
    }
  }

  if (intent === 'education') {
    const eduHits = searchEducationScholarships({ q: message });
    if (eduHits.scholarships.length > 0) {
      const eduHeading = {
        en: 'Matching scholarships from dataset:',
        kn: 'ಡೇಟಾಸೆಟ್‌ನಿಂದ ಹೊಂದಾಣಿಕೆಯಾಗುವ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು:',
        hi: 'डेटासेट से मेल खाने वाली छात्रवृत्तियाँ:',
      }[responseLang];
      contextLines.push(eduHeading);
      for (const s of eduHits.scholarships.slice(0, 3)) {
        const badgeText = translateStatusLabel(s.verificationStatus, responseLang);
        contextLines.push(`- ${s.name} (${s.scope} | ${badgeText})`);
        sources.push({
          type: 'scholarship',
          title: s.name,
          badge: s.verificationStatus,
          url: s.officialLink || s.myschemeUrl,
        });
      }
    }
  }

  if (intent === 'healthcare') {
    const healthInfo = answerHealthQuery(message, responseLang);
    const guidancePrefix = {
      en: 'Healthcare guidance:',
      kn: 'ಆರೋಗ್ಯ ಮಾರ್ಗದರ್ಶನ:',
      hi: 'स्वास्थ्य मार्गदर्शन:',
    }[responseLang];
    const safetyPrefix = {
      en: 'Safety note:',
      kn: 'ಸುರಕ್ಷತಾ ಸೂಚನೆ:',
      hi: 'सुरक्षा सूचना:',
    }[responseLang];
    contextLines.push(`${guidancePrefix} ${healthInfo.reply}`);
    contextLines.push(`${safetyPrefix} ${healthInfo.safetyDisclaimer}`);
    for (const hs of healthInfo.matchingSchemes) {
      sources.push({
        type: 'health_scheme',
        title: hs.name,
        badge: hs.verificationStatus,
        url: hs.officialLink || hs.myschemeUrl,
      });
    }
  }

  if (intent === 'jobs') {
    const jobHits = searchEmploymentPortals({ q: message });
    const jobsHeading = {
      en: 'Verified employment & skill portals:',
      kn: 'ಪರಿಶೀಲಿಸಿದ ಉದ್ಯೋಗ ಮತ್ತು ಕೌಶಲ್ಯ ಪೋರ್ಟಲ್‌ಗಳು:',
      hi: 'सत्यापित रोजगार व कौशल पोर्टल:',
    }[responseLang];
    contextLines.push(jobsHeading);
    for (const p of jobHits.portals.slice(0, 3)) {
      const portalTitle = responseLang === 'kn' && p.kannadaTitle ? p.kannadaTitle : p.title;
      contextLines.push(`- ${portalTitle} (${p.sector}): ${p.description}`);
      sources.push({ type: 'portal', title: portalTitle, badge: p.sector, url: p.sourceUrl });
    }
  }

  return { intent, sources, contextText: contextLines.join('\n') };
}

function buildFallbackAnswer({ message, moduleContext, responseLang, retrieved }) {
  const { intent, sources, contextText } = retrieved;

  if (intent === 'healthcare') {
    const h = answerHealthQuery(message, responseLang);
    return `${h.reply}\n\n${h.safetyDisclaimer}`;
  }

  const intro = {
    en: 'Here is what I found from Gram Sathi AI datasets and verified modules:',
    kn: 'ನಮಸ್ಕಾರ! ಗ್ರಾಮ ಸಾಥಿ AI ಡೇಟಾಸೆಟ್‌ಗಳು ಮತ್ತು ಪರಿಶೀಲಿಸಿದ ವಿಭಾಗಗಳಿಂದ ದೊರೆತ ಮಾಹಿತಿ ಇಲ್ಲಿದೆ:',
    hi: 'नमस्कार! ग्राम साथी AI डेटासेट और सत्यापित सेवाओं से मिली जानकारी यहाँ है:',
  }[responseLang];

  const moduleGuides = {
    farming: {
      en: 'Open Smart Farming to enter your Soil Health Card N, P, K, pH, temperature, humidity, and rainfall for the 2,200-record KNN crop model, and explore 2020 historical soil moisture charts across 30 Karnataka districts.',
      kn: 'ಸ್ಮಾರ್ಟ್ ಕೃಷಿ ವಿಭಾಗದಲ್ಲಿ ನಿಮ್ಮ ಮಣ್ಣಿನ N, P, K, pH, ಉಷ್ಣತೆ, ತೇವಾಂಶ ಮತ್ತು ಮಳೆಯ ಮೌಲ್ಯಗಳನ್ನು ನಮೂದಿಸಿ 2,200 ದಾಖಲೆಗಳ KNN ಮಾದರಿಯಿಂದ ಬೆಳೆ ಸಲಹೆ ಹಾಗೂ 2020ರ ಜಿಲ್ಲಾ ಮಣ್ಣಿನ ತೇವಾಂಶ ಗ್ರಾಫ್ ಪಡೆಯಿರಿ.',
      hi: 'स्मार्ट खेती मॉड्यूल में अपनी मिट्टी के N, P, K, pH, तापमान, आर्द्रता और वर्षा मान दर्ज करें—2,200 रिकॉर्ड का KNN मॉडल उपयुक्त फसल सुझाएगा और 30 कर्नाटक जिलों की 2020 की ऐतिहासिक मिट्टी नमी दिखाई जाएगी।',
    },
    schemes: {
      en: 'Use Government Schemes to filter 2,066 Central & Karnataka schemes and run the Eligibility Matcher using your age, income, occupation, and category. Always confirm active dates on the official link.',
      kn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ವಿಭಾಗದಲ್ಲಿ 2,066 ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ ಮತ್ತು ನಿಮ್ಮ ವಯಸ್ಸು, ಆದಾಯ ಹಾಗೂ ವೃತ್ತಿಯನ್ನು ನಮೂದಿಸಿ ಅರ್ಹತಾ ಹೊಂದಾಣಿಕೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
      hi: 'सरकारी योजनाएँ मॉड्यूल में 2,066 केंद्र व राज्य योजनाओं को खोजें और अपनी आयु, आय व व्यवसाय से पात्रता मिलान करें। आवेदन से पहले आधिकारिक पोर्टल पर पुष्टि करें।',
    },
    'local-services': {
      en: 'Open Local Services & Help to find plumbers, electricians, mechanics, tractor rentals, borewell/pump repair, masons, tailors, and transport across Karnataka districts—or register your own provider listing.',
      kn: 'ಸ್ಥಳೀಯ ಸೇವೆಗಳು ವಿಭಾಗದಲ್ಲಿ ಪ್ಲಂಬರ್, ಎಲೆಕ್ಟ್ರಿಷಿಯನ್, ಮೆಕ್ಯಾನಿಕ್, ಟ್ರ್ಯಾಕ್ಟರ್ ಬಾಡಿಗೆ, ಪಂಪ್ ದುರಸ್ತಿ ಮತ್ತು ದರ್ಜಿಗಳನ್ನು ಜಿಲ್ಲಾವಾರು ಹುಡುಕಬಹುದು ಅಥವಾ ನಿಮ್ಮ ಸೇವೆಯನ್ನು ನೋಂದಾಯಿಸಬಹುದು.',
      hi: 'स्थानीय सेवाएँ मॉड्यूल में आप प्लंबर, इलेक्ट्रीशियन, मैकेनिक, ट्रैक्टर किराया, पंप मरम्मत, राजमिस्त्री और दर्जी खोज सकते हैं या अपनी सेवा सूची जोड़ सकते हैं।',
    },
    complaints: {
      en: 'In Complaints & Grievances, submit your issue in English, Kannada, or Hindi. Our prototype ML classifier suggests a category (which you can correct) and gives a private reference ID for tracking.',
      kn: 'ದೂರುಗಳ ವಿಭಾಗದಲ್ಲಿ ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ದಾಖಲಿಸಿ. ಪ್ರೋಟೋಟೈಪ್ AI ಮಾದರಿ ವರ್ಗವನ್ನು ಊಹಿಸುತ್ತದೆ ಮತ್ತು ಗೌಪ್ಯ ಟ್ರ್ಯಾಕಿಂಗ್ ಸಂಖ್ಯೆ ನೀಡುತ್ತದೆ.',
      hi: 'शिकायतें मॉड्यूल में अपनी समस्या दर्ज करें। प्रोटोटाइप AI मॉडल श्रेणी सुझाता है (जिसे आप बदल सकते हैं) और ट्रैक करने के लिए एक निजी संदर्भ संख्या देता है।',
    },
    marketplace: {
      en: 'Visit Rural Marketplace to browse 32 clearly labelled Karnataka demo products (rice, ragi, coffee, livestock, tools, crafts) plus live farmer listings in Supabase.',
      kn: 'ಗ್ರಾಮೀಣ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ 32 ಕರ್ನಾಟಕ ಡೆಮೊ ಉತ್ಪನ್ನಗಳು ಹಾಗೂ ನೈಜ ರೈತರ ಪಟ್ಟಿಗಳನ್ನು ಹುಡುಕಬಹುದು ಮತ್ತು ನಿಮ್ಮ ಉತ್ಪನ್ನವನ್ನು ಮಾರಾಟಕ್ಕೆ ಸೇರಿಸಬಹುದು.',
      hi: 'ग्रामीण बाज़ार में आप 32 कर्नाटक डेमो उत्पाद और किसानों की लाइव सूची देख सकते हैं, या लॉगिन करके अपना उत्पाद जोड़ सकते हैं।',
    },
    jobs: {
      en: 'In Jobs & Employment, explore verified portals (KPSC, NCS, Kaushalya Karnataka, RSETI) and run the AI Resume Readiness & Skill Analyzer.',
      kn: 'ಉದ್ಯೋಗ ವಿಭಾಗದಲ್ಲಿ KPSC, NCS ಮತ್ತು ಕೌಶಲ್ಯ ಕರ್ನಾಟಕ ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ಗಳನ್ನು ಹುಡುಕಿ ಮತ್ತು ರೆಸ್ಯೂಮ್ ವಿಶ್ಲೇಷಣೆ ಪಡೆಯಿರಿ.',
      hi: 'रोजगार मॉड्यूल में सत्यापित KPSC, NCS, कौशल कर्नाटक और RSETI पोर्टल देखें तथा AI रिज़्यूमे विश्लेषण चलाएँ।',
    },
    education: {
      en: 'In Education, search scholarship records from the dataset, check the SSP/NSP document checklist, and open free DIKSHA/SWAYAM resources.',
      kn: 'ಶಿಕ್ಷಣ ವಿಭಾಗದಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಹುಡುಕಿ, ದಾಖಲೆ ಪಟ್ಟಿಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು SSP/NSP ಲಿಂಕ್‌ಗಳನ್ನು ತೆರೆಯಿರಿ.',
      hi: 'शिक्षा मॉड्यूल में छात्रवृत्तियाँ खोजें, दस्तावेज़ चेकलिस्ट देखें और SSP/NSP/DIKSHA पोर्टल खोलें।',
    },
    weather: {
      en: 'In Weather & Climate, select your Karnataka district for live forecasts (when WEATHER_API_KEY is configured) or official IMD & KSNDMC links.',
      kn: 'ಹವಾಮಾನ ವಿಭಾಗದಲ್ಲಿ ನಿಮ್ಮ ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ (API ಕೀ ಇಲ್ಲದಿದ್ದರೆ ಅಧಿಕೃತ IMD ಮತ್ತು KSNDMC ಲಿಂಕ್‌ಗಳು ಲಭ್ಯವಿರುತ್ತವೆ).',
      hi: 'मौसम मॉड्यूल में अपना कर्नाटक जिला चुनें—यदि WEATHER_API_KEY सेट है तो लाइव पूर्वानुमान दिखेगा, अन्यथा आधिकारिक IMD और KSNDMC पोर्टल लिंक मिलेंगे।',
    },
  };

  const lines = [intro];
  if (contextText) lines.push(contextText);

  const guideObj = moduleGuides[intent] || moduleGuides[moduleContext] || moduleGuides.schemes;
  if (guideObj) {
    lines.push(guideObj[responseLang] || guideObj.en);
  } else if (sources.length === 0) {
    lines.push(moduleGuides.schemes[responseLang]);
  }

  return lines.join('\n\n');
}

async function callGemini({ systemPrompt, userPrompt }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 700 },
    }),
  });

  if (!res.ok) throw new Error(`Gemini API error ${res.status}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response from Gemini API');
  return { text, model };
}

async function callOpenAI({ systemPrompt, userPrompt }) {
  const apiKey = (process.env.OPENAI_API_KEY || '').trim();
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) throw new Error(`OpenAI API error ${res.status}`);
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty response from OpenAI API');
  return { text, model };
}

export function getAiConfigurationStatus() {
  const providerPref = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  const hasGemini = Boolean((process.env.GEMINI_API_KEY || '').trim());
  const hasOpenAI = Boolean((process.env.OPENAI_API_KEY || '').trim());

  if ((providerPref === 'gemini' || (!providerPref && hasGemini)) && hasGemini) {
    return { configured: true, provider: 'gemini', model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' };
  }
  if ((providerPref === 'openai' || (!providerPref && hasOpenAI)) && hasOpenAI) {
    return { configured: true, provider: 'openai', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' };
  }
  return { configured: false, provider: 'none', model: 'dataset_retrieval_fallback' };
}

export async function runBilingualAssistant({ message, moduleContext = 'home', language = 'en' }) {
  const cleaned = String(message || '').trim();
  if (!cleaned) {
    throw new Error('Please enter a message for the assistant.');
  }

  const responseLang = detectResponseLanguage(cleaned, language);
  const retrieved = buildDatasetRetrievalContext(cleaned, moduleContext, responseLang);
  const aiStatus = getAiConfigurationStatus();

  if (aiStatus.configured) {
    const langInstruction =
      responseLang === 'kn'
        ? 'Reply entirely in clear, natural Kannada (ಕನ್ನಡ), translating all crop names (e.g. Rice -> ಭತ್ತ / ಅಕ್ಕಿ, Maize -> ಮೆಕ್ಕೆಜೋಳ, Coffee -> ಕಾಫಿ, Jute -> ಸೆಣಬು), dataset headings, and KNN explanations into Kannada while keeping numerical NPK, pH, percentage, and measurement unit values exact.'
        : responseLang === 'hi'
          ? 'Reply entirely in clear, natural Hindi (हिन्दी), translating all crop names, dataset headings, and KNN explanations into Hindi while keeping numerical NPK, pH, percentage, and measurement unit values exact.'
          : 'Reply in clear, simple English.';

    const systemPrompt = [
      'You are Gram Sathi AI, a trilingual (English, Kannada, Hindi) rural citizen assistant for Karnataka, India.',
      langInstruction,
      'Ground your answer strictly in the provided dataset context. Never invent scheme deadlines, hospital phone numbers, job vacancies, or weather data.',
      'For healthcare questions, never diagnose or prescribe medicines; always advise consulting a PHC doctor or calling 108 in emergencies.',
      `Current active module: ${moduleContext}`,
    ].join(' ');

    const userPrompt = `User question: ${cleaned}\n\nRetrieved Project Dataset Context:\n${retrieved.contextText || 'No direct scheme hits; guide user to the relevant Gram Sathi module.'}`;

    try {
      const llm =
        aiStatus.provider === 'gemini'
          ? await callGemini({ systemPrompt, userPrompt })
          : await callOpenAI({ systemPrompt, userPrompt });

      return {
        reply: llm.text,
        mode: 'generative_ai',
        provider: aiStatus.provider,
        model: llm.model,
        responseLanguage: responseLang,
        detectedIntent: retrieved.intent,
        sources: retrieved.sources,
      };
    } catch (err) {
      const fallback = buildFallbackAnswer({ message: cleaned, moduleContext, responseLang, retrieved });
      return {
        reply: fallback,
        mode: 'dataset_retrieval',
        provider: 'fallback',
        model: 'dataset_retrieval_after_provider_error',
        providerError: err.message,
        responseLanguage: responseLang,
        detectedIntent: retrieved.intent,
        sources: retrieved.sources,
      };
    }
  }

  const fallback = buildFallbackAnswer({ message: cleaned, moduleContext, responseLang, retrieved });
  return {
    reply: fallback,
    mode: 'dataset_retrieval',
    provider: 'local_dataset_rag',
    model: 'Dataset Search & FAQ Fallback (No external LLM API key configured)',
    responseLanguage: responseLang,
    detectedIntent: retrieved.intent,
    sources: retrieved.sources,
  };
}

const BILINGUAL_MARKET_SYNONYMS = [
  ['rice', 'paddy', 'akki', 'ಅಕ್ಕಿ', 'ಭತ್ತ', 'चावल', 'धान'],
  ['ragi', 'millet', 'finger millet', 'ರಾಗಿ', 'रागी', 'बाजरा'],
  ['coconut', 'copra', 'tender coconut', 'ತೆಂಗಿನಕಾಯಿ', 'ಕೊಬ್ಬರಿ', 'नारियल'],
  ['tomato', 'ಟೊಮೆಟೊ', 'टमाटर'],
  ['onion', 'ಈರುಳ್ಳಿ', 'प्याज'],
  ['potato', 'ಆಲೂಗಡ್ಡೆ', 'आलू'],
  ['banana', 'ಬಾಳೆಹಣ್ಣು', 'केला'],
  ['mango', 'ಮಾವಿನಹಣ್ಣು', 'आम'],
  ['turmeric', 'ಅರಿಶಿನ', 'हल्दी'],
  ['pepper', 'ಕಾಳುಮೆಣಸು', 'काली मिर्च'],
  ['coffee', 'ಕಾಫಿ', 'कॉफ़ी'],
  ['milk', 'dairy', 'ghee', 'ಹಾಲು', 'ತುಪ್ಪ', 'दूध', 'घी'],
  ['honey', 'ಜೇನುತುಪ್ಪ', 'शहद'],
  ['jaggery', 'ಬೆಲ್ಲ', 'गुड़'],
  ['tractor', 'pump', 'sprayer', 'equipment', 'ಉಪಕರಣ', 'ट्रैक्टर', 'पंप'],
];

export function expandMarketplaceSearchTerms(query = '') {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = new Set(q.split(/\s+/).filter(Boolean));
  for (const group of BILINGUAL_MARKET_SYNONYMS) {
    if (group.some((word) => q.includes(word))) {
      for (const word of group) terms.add(word);
    }
  }
  return [...terms];
}

export async function generateProductDescription({ title, category, quantity, unit, price, district, village }) {
  const aiStatus = getAiConfigurationStatus();
  const summaryFacts = `${title || 'Farm Produce'} (${category || 'Agriculture'}), Qty: ${quantity || ''} ${unit || 'kg'}, Price: ₹${price || 'Negotiable'} per ${unit || 'kg'}, Location: ${village ? `${village}, ` : ''}${district || 'Karnataka'}`;

  if (aiStatus.configured) {
    try {
      const prompt = `Write a concise, honest 2-sentence rural marketplace listing description in English followed by 1 sentence in Kannada and 1 sentence in Hindi for: ${summaryFacts}. Do not invent claims not provided.`;
      const llm =
        aiStatus.provider === 'gemini'
          ? await callGemini({
              systemPrompt: 'You help Karnataka farmers write clear, truthful product descriptions.',
              userPrompt: prompt,
            })
          : await callOpenAI({
              systemPrompt: 'You help Karnataka farmers write clear, truthful product descriptions.',
              userPrompt: prompt,
            });
      return { description: llm.text, mode: 'generative_ai' };
    } catch {
      // fall through to template
    }
  }

  return {
    mode: 'template_assistant',
    description: `Fresh ${title || 'produce'} available directly from ${village ? `${village}, ` : ''}${district || 'Karnataka'} (${category || 'Rural Produce'}). Available quantity: ${quantity || '1'} ${unit || 'kg'} at ₹${price || '—'} per ${unit || 'unit'}. Contact the seller directly to inspect quality and arrange pickup.\n\nಕನ್ನಡ: ${district || 'ಕರ್ನಾಟಕ'}ದ ${village || 'ಸ್ಥಳೀಯ'} ರೈತರಿಂದ ${title || 'ಉತ್ಪನ್ನ'} ಲಭ್ಯವಿದೆ.\nहिन्दी: ${district || 'कर्नाटक'} के ${village || 'स्थानीय'} विक्रेता से ${title || 'उत्पाद'} सीधे उपलब्ध है।`,
  };
}

export async function getFarmingQuickContext(inputs) {
  return runPythonJson('backend/crop_model.py', inputs);
}
