import { en } from './en';
import { kn } from './kn';
import { hi } from './hi';

export const TRANSLATIONS = { en, kn, hi };

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिन्दी' },
];

export const KARNATAKA_DISTRICTS_LIST = [
  'BAGALKOT', 'BANGALORE', 'BANGALORE RURAL', 'BELGAUM', 'BELLARY',
  'BIDAR', 'BIJAPUR', 'CHAMRAJNAGAR', 'CHIKKABALLAPURA', 'CHIKMAGALUR',
  'CHITRADURGA', 'DAKSHINA KANNADA', 'DAVANAGERE', 'DHARWAD', 'GADAG',
  'GULBARGA', 'HASSAN', 'HAVERI', 'KODAGU', 'KOLAR', 'KOPPAL', 'MANDYA',
  'MYSORE', 'RAICHUR', 'RAMANAGARA', 'SHIMOGA', 'TUMKUR', 'UDUPI',
  'UTTARA KANNADA', 'YADGIR',
];

export const DISTRICT_LABELS = {
  BAGALKOT: { en: 'Bagalkot', kn: 'ಬಾಗಲಕೋಟೆ', hi: 'बागलकोट' },
  BANGALORE: { en: 'Bengaluru Urban', kn: 'ಬೆಂಗಳೂರು ನಗರ', hi: 'बेंगलुरु शहरी' },
  'BANGALORE RURAL': { en: 'Bengaluru Rural', kn: 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ', hi: 'बेंगलुरु ग्रामीण' },
  BELGAUM: { en: 'Belagavi', kn: 'ಬೆಳಗಾವಿ', hi: 'बेलगावी' },
  BELLARY: { en: 'Ballari', kn: 'ಬಳ್ಳಾರಿ', hi: 'बल्लारी' },
  BIDAR: { en: 'Bidar', kn: 'ಬೀದರ್', hi: 'बीदर' },
  BIJAPUR: { en: 'Vijayapura', kn: 'ವಿಜಯಪುರ', hi: 'विजयपुरा' },
  CHAMRAJNAGAR: { en: 'Chamarajanagar', kn: 'ಚಾಮರಾಜನಗರ', hi: 'चामराजनगर' },
  CHIKKABALLAPURA: { en: 'Chikkaballapura', kn: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ', hi: 'चिक्कबल्लापुर' },
  CHIKMAGALUR: { en: 'Chikkamagaluru', kn: 'ಚಿಕ್ಕಮಗಳೂರು', hi: 'चिक्कमगलूरु' },
  CHITRADURGA: { en: 'Chitradurga', kn: 'ಚಿತ್ರದುರ್ಗ', hi: 'चित्रदुर्ग' },
  'DAKSHINA KANNADA': { en: 'Dakshina Kannada', kn: 'ದಕ್ಷಿಣ ಕನ್ನಡ', hi: 'दक्षिण कन्नड़' },
  DAVANAGERE: { en: 'Davanagere', kn: 'ದಾವಣಗೆರೆ', hi: 'दावणगेरे' },
  DHARWAD: { en: 'Dharwad', kn: 'ಧಾರವಾಡ', hi: 'धारवाड़' },
  GADAG: { en: 'Gadag', kn: 'ಗದಗ', hi: 'गदग' },
  GULBARGA: { en: 'Kalaburagi', kn: 'ಕಲಬುರಗಿ', hi: 'कलबुरगी' },
  HASSAN: { en: 'Hassan', kn: 'ಹಾಸನ', hi: 'हासन' },
  HAVERI: { en: 'Haveri', kn: 'ಹಾವೇರಿ', hi: 'हावेरी' },
  KODAGU: { en: 'Kodagu', kn: 'ಕೊಡಗು', hi: 'कोडगु' },
  KOLAR: { en: 'Kolar', kn: 'ಕೋಲಾರ', hi: 'कोलार' },
  KOPPAL: { en: 'Koppal', kn: 'ಕೊಪ್ಪಳ', hi: 'कोप्पल' },
  MANDYA: { en: 'Mandya', kn: 'ಮಂಡ್ಯ', hi: 'मंड्या' },
  MYSORE: { en: 'Mysuru', kn: 'ಮೈಸೂರು', hi: 'मैसूरु' },
  RAICHUR: { en: 'Raichur', kn: 'ರಾಯಚೂರು', hi: 'रायचूर' },
  RAMANAGARA: { en: 'Ramanagara', kn: 'ರಾಮನಗರ', hi: 'रामनगर' },
  SHIMOGA: { en: 'Shivamogga', kn: 'ಶಿವಮೊಗ್ಗ', hi: 'शिवमोग्गा' },
  TUMKUR: { en: 'Tumakuru', kn: 'ತುಮಕೂರು', hi: 'तुमकुरु' },
  UDUPI: { en: 'Udupi', kn: 'ಉಡುಪಿ', hi: 'उडुपी' },
  'UTTARA KANNADA': { en: 'Uttara Kannada', kn: 'ಉತ್ತರ ಕನ್ನಡ', hi: 'उत्तर कन्नड़' },
  YADGIR: { en: 'Yadgir', kn: 'ಯಾದಗಿರಿ', hi: 'यादगिरि' },
};

export function formatDistrict(code, language = 'en') {
  const entry = DISTRICT_LABELS[code];
  if (!entry) return code;
  return entry[language] || entry.en;
}

export function pickLang(language, map) {
  if (!map) return '';
  return map[language] || map.en || '';
}

export function formatMessage(template, params = {}) {
  if (typeof template !== 'string') return template;
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    params[key] !== undefined && params[key] !== null ? String(params[key]) : `{${key}}`
  );
}

function resolveKey(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function createTranslator(language = 'en') {
  const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
  return function translate(key, params) {
    const value = resolveKey(dict, key) ?? resolveKey(TRANSLATIONS.en, key) ?? key;
    return params ? formatMessage(value, params) : value;
  };
}

export const SERVICE_CATALOG = [
  {
    id: 'smart-farming',
    color: 'green',
    name: { en: 'Smart Farming', kn: 'ಸ್ಮಾರ್ಟ್ ಕೃಷಿ', hi: 'स्मार्ट खेती' },
    desc: {
      en: 'AI-powered crop recommendations, soil analysis and farming support.',
      kn: 'AI ಆಧಾರಿತ ಬೆಳೆ ಶಿಫಾರಸುಗಳು, ಮಣ್ಣು ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಕೃಷಿ ಬೆಂಬಲ.',
      hi: 'AI आधारित फसल सुझाव, मिट्टी विश्लेषण और खेती सहायता।',
    },
    status: { en: 'ML Model + 2020 Soil Data', kn: 'ML ಮಾದರಿ + 2020 ಮಣ್ಣು ಡೇಟಾ', hi: 'ML मॉडल + 2020 मिट्टी डेटा' },
  },
  {
    id: 'government-schemes',
    color: 'orange',
    name: { en: 'Government Schemes', kn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು', hi: 'सरकारी योजनाएँ' },
    desc: {
      en: 'Discover government schemes, eligibility criteria and application information.',
      kn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು, ಅರ್ಹತಾ ಮಾನದಂಡಗಳು ಮತ್ತು ಅರ್ಜಿ ಮಾಹಿತಿಯನ್ನು ಅನ್ವೇಷಿಸಿ.',
      hi: 'सरकारी योजनाएँ, पात्रता मानदंड और आवेदन जानकारी खोजें।',
    },
    status: { en: '2,066 Schemes + Matcher', kn: '2,066 ಯೋಜನೆಗಳು + ಹೊಂದಾಣಿಕೆ', hi: '2,066 योजनाएँ + पात्रता' },
  },
  {
    id: 'complaints',
    color: 'blue',
    name: { en: 'Complaints', kn: 'ದೂರುಗಳು', hi: 'शिकायतें' },
    desc: {
      en: 'Register village problems, submit grievances and track complaint status.',
      kn: 'ಗ್ರಾಮದ ಸಮಸ್ಯೆಗಳನ್ನು ನೋಂದಾಯಿಸಿ, ದೂರುಗಳನ್ನು ಸಲ್ಲಿಸಿ ಮತ್ತು ದೂರಿನ ಸ್ಥಿತಿಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
      hi: 'गाँव की समस्याएँ दर्ज करें, शिकायत जमा करें और स्थिति ट्रैक करें।',
    },
    status: { en: 'Prototype ML + RLS', kn: 'ಪ್ರೋಟೋಟೈಪ್ ML + RLS', hi: 'प्रोटोटाइप ML + RLS' },
  },
  {
    id: 'jobs',
    color: 'yellow',
    name: { en: 'Jobs & Employment', kn: 'ಉದ್ಯೋಗ ಮತ್ತು ಕೌಶಲ್ಯ', hi: 'रोजगार व कौशल' },
    desc: {
      en: 'Find employment opportunities, skill development and career support.',
      kn: 'ಉದ್ಯೋಗ ಅವಕಾಶಗಳು, ಕೌಶಲ್ಯ ಅಭಿವೃದ್ಧಿ ಮತ್ತು ವೃತ್ತಿ ಬೆಂಬಲವನ್ನು ಹುಡುಕಿ.',
      hi: 'रोजगार के अवसर, कौशल विकास और करियर सहायता खोजें।',
    },
    status: { en: 'Verified Portals + Resume AI', kn: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್ + ರೆಸ್ಯೂಮ್ AI', hi: 'सत्यापित पोर्टल + रिज़्यूमे AI' },
  },
  {
    id: 'marketplace',
    color: 'red',
    name: { en: 'Rural Marketplace', kn: 'ಗ್ರಾಮೀಣ ಮಾರುಕಟ್ಟೆ', hi: 'ग्रामीण बाज़ार' },
    desc: {
      en: 'Connect local buyers and sellers to discover and sell rural products.',
      kn: 'ಗ್ರಾಮೀಣ ಉತ್ಪನ್ನಗಳನ್ನು ಹುಡುಕಲು ಮತ್ತು ಮಾರಾಟ ಮಾಡಲು ಸ್ಥಳೀಯ ಖರೀದಿದಾರರು ಮತ್ತು ಮಾರಾಟಗಾರರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
      hi: 'ग्रामीण उत्पाद खोजने और बेचने के लिए स्थानीय खरीदारों और विक्रेताओं को जोड़ें।',
    },
    status: { en: 'Demo + Live Supabase', kn: 'ಡೆಮೊ + ಲೈವ್ ಸುಪಾಬೇಸ್', hi: 'डेमो + लाइव Supabase' },
  },
  {
    id: 'healthcare',
    color: 'pink',
    name: { en: 'Healthcare', kn: 'ಆರೋಗ್ಯ ಸೇವೆ', hi: 'स्वास्थ्य सेवा' },
    desc: {
      en: 'Access health information, preventive guidance and emergency contacts.',
      kn: 'ಆರೋಗ್ಯ ಮಾಹಿತಿ, ತಡೆಗಟ್ಟುವ ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ತುರ್ತು ಸಂಪರ್ಕಗಳನ್ನು ಪಡೆಯಿರಿ.',
      hi: 'स्वास्थ्य जानकारी, निवारक मार्गदर्शन और आपातकालीन संपर्क प्राप्त करें।',
    },
    status: { en: 'Safety-Guarded Info', kn: 'ಸುರಕ್ಷಿತ ಆರೋಗ್ಯ ಮಾಹಿತಿ', hi: 'सुरक्षित स्वास्थ्य जानकारी' },
  },
  {
    id: 'education',
    color: 'purple',
    name: { en: 'Education', kn: 'ಶಿಕ್ಷಣ', hi: 'शिक्षा' },
    desc: {
      en: 'Explore educational opportunities, learning resources and scholarships.',
      kn: 'ಶೈಕ್ಷಣಿಕ ಅವಕಾಶಗಳು, ಕಲಿಕಾ ಸಂಪನ್ಮೂಲಗಳು ಮತ್ತು ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಅನ್ವೇಷಿಸಿ.',
      hi: 'शैक्षिक अवसर, शिक्षण संसाधन और छात्रवृत्तियाँ देखें।',
    },
    status: { en: 'Scholarships + Checklist', kn: 'ವಿದ್ಯಾರ್ಥಿವೇತನ + ದಾಖಲೆ ಪಟ್ಟಿ', hi: 'छात्रवृत्ति + दस्तावेज़ सूची' },
  },
  {
    id: 'weather',
    color: 'teal',
    name: { en: 'Weather & Climate', kn: 'ಹವಾಮಾನ ಮತ್ತು ಹವಾಮಾನ ಮಾಹಿತಿ', hi: 'मौसम व जलवायु' },
    desc: {
      en: 'Get weather information, rainfall updates and agricultural weather guidance.',
      kn: 'ಹವಾಮಾನ ಮಾಹಿತಿ, ಮಳೆ ನವೀಕರಣಗಳು ಮತ್ತು ಕೃಷಿ ಹವಾಮಾನ ಮಾರ್ಗದರ್ಶನವನ್ನು ಪಡೆಯಿರಿ.',
      hi: 'मौसम की जानकारी, वर्षा अपडेट और कृषि मौसम मार्गदर्शन प्राप्त करें।',
    },
    status: { en: 'Live API / IMD Fallback', kn: 'ಲೈವ್ API / IMD ಲಿಂಕ್', hi: 'लाइव API / IMD लिंक' },
  },
];

export const MODULE_LABELS = {
  home: { en: 'Home', kn: 'ಮುಖಪುಟ', hi: 'होम' },
  'smart-farming': { en: 'Smart Farming', kn: 'ಸ್ಮಾರ್ಟ್ ಕೃಷಿ', hi: 'स्मार्ट खेती' },
  'government-schemes': { en: 'Government Schemes', kn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು', hi: 'सरकारी योजनाएँ' },
  complaints: { en: 'Complaints', kn: 'ದೂರುಗಳು', hi: 'शिकायतें' },
  jobs: { en: 'Jobs & Employment', kn: 'ಉದ್ಯೋಗ ಮತ್ತು ಕೌಶಲ್ಯ', hi: 'रोजगार व कौशल' },
  marketplace: { en: 'Rural Marketplace', kn: 'ಗ್ರಾಮೀಣ ಮಾರುಕಟ್ಟೆ', hi: 'ग्रामीण बाज़ार' },
  'local-services': { en: 'Local Rural Services', kn: 'ಸ್ಥಳೀಯ ಗ್ರಾಮೀಣ ಸೇವೆಗಳು', hi: 'स्थानीय ग्रामीण सेवाएँ' },
  healthcare: { en: 'Healthcare', kn: 'ಆರೋಗ್ಯ ಸೇವೆ', hi: 'स्वास्थ्य सेवा' },
  education: { en: 'Education', kn: 'ಶಿಕ್ಷಣ', hi: 'शिक्षा' },
  weather: { en: 'Weather & Climate', kn: 'ಹವಾಮಾನ ಮತ್ತು ಹವಾಮಾನ ಮಾಹಿತಿ', hi: 'मौसम व जलवायु' },
  admin: { en: 'Admin Dashboard', kn: 'ನಿರ್ವಹಣಾ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', hi: 'प्रशासन डैशबोर्ड' },
};

export const CROP_LABELS = {
  apple: { en: 'Apple', kn: 'ಸೇಬು', hi: 'सेब' },
  banana: { en: 'Banana', kn: 'ಬಾಳೆಹಣ್ಣು', hi: 'केला' },
  blackgram: { en: 'Black Gram', kn: 'ಉದ್ದು', hi: 'उड़द' },
  chickpea: { en: 'Chickpea', kn: 'ಕಡಲೆ', hi: 'चना' },
  coconut: { en: 'Coconut', kn: 'ತೆಂಗಿನಕಾಯಿ', hi: 'नारियल' },
  coffee: { en: 'Coffee', kn: 'ಕಾಫಿ', hi: 'कॉफ़ी' },
  cotton: { en: 'Cotton', kn: 'ಹತ್ತಿ', hi: 'कपास' },
  grapes: { en: 'Grapes', kn: 'ದ್ರಾಕ್ಷಿ', hi: 'अंगूर' },
  jute: { en: 'Jute', kn: 'ಸೆಣಬು', hi: 'जूट' },
  kidneybeans: { en: 'Kidney Beans', kn: 'ರಾಜ್ಮಾ (ಹುರುಳಿ ಕಾಳು)', hi: 'राजमा' },
  lentil: { en: 'Lentil', kn: 'ಮಸೂರ್ ಬೇಳೆ', hi: 'मसूर दाल' },
  maize: { en: 'Maize', kn: 'ಮೆಕ್ಕೆಜೋಳ', hi: 'मक्का' },
  mango: { en: 'Mango', kn: 'ಮಾವಿನಹಣ್ಣು', hi: 'आम' },
  mothbeans: { en: 'Moth Beans', kn: 'ಮೋಥ್ ಬೀನ್ಸ್', hi: 'मोठ' },
  mungbean: { en: 'Mung Bean (Green Gram)', kn: 'ಹೆಸರು ಕಾಳು', hi: 'मूँग' },
  muskmelon: { en: 'Muskmelon', kn: 'ಕರಬೂಜ', hi: 'खरबूजा' },
  orange: { en: 'Orange', kn: 'ಕಿತ್ತಳೆ', hi: 'संतरा' },
  papaya: { en: 'Papaya', kn: 'ಪಪ್ಪಾಯಿ', hi: 'पपीता' },
  pigeonpeas: { en: 'Pigeon Peas (Tur)', kn: 'ತೊಗರಿ', hi: 'अरहर / तूर' },
  pomegranate: { en: 'Pomegranate', kn: 'ದಾಳಿಂಬೆ', hi: 'अनार' },
  rice: { en: 'Rice (Paddy)', kn: 'ಭತ್ತ / ಅಕ್ಕಿ', hi: 'धान / चावल' },
  watermelon: { en: 'Watermelon', kn: 'ಕಲ್ಲಂಗಡಿ', hi: 'तरबूज' },
};

export function formatCropName(cropName, language = 'en') {
  if (!cropName) return '';
  const key = String(cropName).trim().toLowerCase();
  const entry = CROP_LABELS[key];
  if (!entry) return cropName;
  return entry[language] || entry.en;
}

export const MONTH_LABELS = {
  january: { en: 'January', kn: 'ಜನವರಿ', hi: 'जनवरी' },
  february: { en: 'February', kn: 'ಫೆಬ್ರವರಿ', hi: 'फ़रवरी' },
  march: { en: 'March', kn: 'ಮಾರ್ಚ್', hi: 'मार्च' },
  april: { en: 'April', kn: 'ಏಪ್ರಿಲ್', hi: 'अप्रैल' },
  may: { en: 'May', kn: 'ಮೇ', hi: 'मई' },
  june: { en: 'June', kn: 'ಜೂನ್', hi: 'जून' },
  july: { en: 'July', kn: 'ಜುಲೈ', hi: 'जुलाई' },
  august: { en: 'August', kn: 'ಆಗಸ್ಟ್', hi: 'अगस्त' },
  september: { en: 'September', kn: 'ಸೆಪ್ಟೆಂಬರ್', hi: 'सितंबर' },
  october: { en: 'October', kn: 'ಅಕ್ಟೋಬರ್', hi: 'अक्टूबर' },
  november: { en: 'November', kn: 'ನವೆಂಬರ್', hi: 'नवंबर' },
  december: { en: 'December', kn: 'ಡಿಸೆಂಬರ್', hi: 'दिसंबर' },
  jan: { en: 'Jan', kn: 'ಜನ', hi: 'जन' },
  feb: { en: 'Feb', kn: 'ಫೆಬ್ರ', hi: 'फ़र' },
  mar: { en: 'Mar', kn: 'ಮಾರ್ಚ್', hi: 'मार्च' },
  apr: { en: 'Apr', kn: 'ಏಪ್ರಿ', hi: 'अप्रै' },
  jun: { en: 'Jun', kn: 'ಜೂನ್', hi: 'जून' },
  jul: { en: 'Jul', kn: 'ಜುಲೈ', hi: 'जुल' },
  aug: { en: 'Aug', kn: 'ಆಗ', hi: 'अग' },
  sep: { en: 'Sep', kn: 'ಸೆಪ್ಟೆಂ', hi: 'सित' },
  oct: { en: 'Oct', kn: 'ಅಕ್ಟೋ', hi: 'अक्टू' },
  nov: { en: 'Nov', kn: 'ನವೆಂ', hi: 'नवं' },
  dec: { en: 'Dec', kn: 'ಡಿಸೆಂ', hi: 'दिसं' },
};

export function formatMonthLabel(monthText, language = 'en') {
  if (!monthText) return '';
  const clean = String(monthText).trim();
  const entry = MONTH_LABELS[clean.toLowerCase()];
  if (entry) return entry[language] || entry.en;
  return clean
    .split(/\s+/)
    .map((part) => {
      const m = MONTH_LABELS[part.toLowerCase()];
      return m ? (m[language] || m.en) : part;
    })
    .join(' ');
}

export const TEXT = TRANSLATIONS;
