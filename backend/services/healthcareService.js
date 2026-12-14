import { searchHealthSchemes } from './schemesService.js';
import { findDistrict } from '../data/karnatakaDistricts.js';

export const EMERGENCY_CONTACTS = [
  {
    number: '108',
    name: 'Arogya Kavacha Emergency Ambulance (Karnataka)',
    kannada: 'ಆರೋಗ್ಯ ಕವಚ ತುರ್ತು ಆಂಬ್ಯುಲೆನ್ಸ್',
    description: 'Free 24x7 emergency medical, accident, and maternal ambulance service across Karnataka.',
    source: 'National Health Mission Karnataka',
  },
  {
    number: '104',
    name: 'Arogya Sahayavani Health Helpline (Karnataka)',
    kannada: 'ಆರೋಗ್ಯ ಸಹಾಯವಾಣಿ (104)',
    description: '24x7 toll-free Karnataka health advice, PHC guidance, and grievance helpline.',
    source: 'Dept. of Health & Family Welfare, Govt. of Karnataka',
  },
  {
    number: '112',
    name: 'National Emergency Response Number',
    kannada: 'ರಾಷ್ಟ್ರೀಯ ತುರ್ತು ಸಹಾಯವಾಣಿ',
    description: 'Unified emergency helpline for police, fire, and medical emergencies.',
    source: 'Government of India',
  },
  {
    number: '14416',
    name: 'Tele-MANAS Mental Health Helpline',
    kannada: 'ಟೆಲಿ-ಮನಸ್ ಮಾನಸಿಕ ಆರೋಗ್ಯ ಸಹಾಯವಾಣಿ',
    description: '24x7 free tele-mental health counselling in Kannada and English.',
    source: 'Ministry of Health & Family Welfare',
  },
];

export const OFFICIAL_FACILITY_PORTALS = [
  {
    id: 'abdm-hfr',
    name: 'ABDM Health Facility Registry (Verified Hospitals & PHCs)',
    description: 'Search government-verified Primary Health Centres (PHCs), Community Health Centres (CHCs), and district hospitals by Karnataka district.',
    url: 'https://facility.abdm.gov.in/',
    source: 'National Health Authority (Govt. of India)',
  },
  {
    id: 'nhm-karnataka',
    name: 'National Health Mission Karnataka',
    description: 'Official Karnataka public health programmes, maternal/child care, and district health office details.',
    url: 'https://nhm.karnataka.gov.in/',
    source: 'Govt. of Karnataka',
  },
  {
    id: 'pmjay',
    name: 'Ayushman Bharat – Arogya Karnataka (PM-JAY)',
    description: 'Check eligibility and empanelled hospital lists under Ayushman Bharat Arogya Karnataka.',
    url: 'https://pmjay.gov.in/',
    source: 'National Health Authority',
  },
  {
    id: 'esanjeevani',
    name: 'eSanjeevani Free Teleconsultation',
    description: 'Free online OPD doctor teleconsultation operated by the Ministry of Health & Family Welfare.',
    url: 'https://esanjeevani.mohfw.gov.in/',
    source: 'MoHFW, Govt. of India',
  },
];

export const PREVENTIVE_GUIDES = [
  {
    id: 'safe-water',
    title: 'Safe Drinking Water & Diarrhoea Prevention',
    kannadaTitle: 'ಶುದ್ಧ ಕುಡಿಯುವ ನೀರು ಮತ್ತು ಅತಿಸಾರ ತಡೆಗಟ್ಟುವಿಕೆ',
    summary:
      'Boil or chlorinate drinking water during monsoon, wash hands with soap before meals, and prepare ORS (Oral Rehydration Solution) early if loose motions occur.',
    whenToSeeDoctor:
      'Seek immediate PHC/hospital care if a child or adult cannot drink, has blood in stool, persistent vomiting, sunken eyes, or high fever.',
  },
  {
    id: 'maternal-child',
    title: 'Maternal & Child Health Essentials (ANC & Immunization)',
    kannadaTitle: 'ತಾಯಿ ಮತ್ತು ಶಿಶು ಆರೋಗ್ಯ ಮಾಹಿತಿ',
    summary:
      'Register pregnancy early at your nearest Anganwadi or PHC (Thayi Card), complete at least 4 antenatal checkups, take recommended iron-folic acid supplements from your ANM/doctor, and follow the Universal Immunization schedule.',
    whenToSeeDoctor:
      'Call 108 immediately for severe headache, blurred vision, swelling, bleeding, reduced baby movement, or labour pains.',
  },
  {
    id: 'vector-control',
    title: 'Dengue, Malaria & Monsoon Hygiene',
    kannadaTitle: 'ಡೆಂಗ್ಯೂ, ಮಲೇರಿಯಾ ಮತ್ತು ಮಳೆಗಾಲದ ಸ್ವಚ್ಛತೆ',
    summary:
      'Empty stagnant water from drums, tyres, and coolers weekly, sleep under mosquito nets, and keep surroundings clean.',
    whenToSeeDoctor:
      'Visit a PHC for blood testing if fever lasts more than 2 days, or immediately if accompanied by severe body ache, rash, or dizziness.',
  },
  {
    id: 'heat-safety',
    title: 'Heatwave & Farm Field Safety',
    kannadaTitle: 'ಬಿಸಿಲಿನ ತಾಪ ಮತ್ತು ಕೃಷಿ ಕೆಲಸದ ಸುರಕ್ಷತೆ',
    summary:
      'Avoid strenuous outdoor farm labour between 12 PM and 3:30 PM on extreme heat days, wear light cotton head cover, and drink salted buttermilk / water regularly.',
    whenToSeeDoctor:
      'Call 108 or move to shade immediately if someone stops sweating, feels confused, or faints.',
  },
];

export function getDistrictHealthDirectory(districtQuery = '') {
  const district = findDistrict(districtQuery);
  return {
    district,
    verificationNote:
      'Gram Sathi AI does not fabricate local clinic phone numbers, doctor rosters, or bed availability. Use the official ABDM Health Facility Registry or call 104 / 108 to confirm live facility availability.',
    emergencyContacts: EMERGENCY_CONTACTS,
    officialPortals: OFFICIAL_FACILITY_PORTALS,
    preventiveGuides: PREVENTIVE_GUIDES,
    healthSchemes: searchHealthSchemes(''),
  };
}

const RED_FLAG_PATTERN =
  /(chest pain|breath|unconscious|seizure|heavy bleeding|snake\s*bite|poison|suicid|stroke|paralysis|high fever|pregnant.*bleeding|ಎದೆ ನೋವು|ಉಸಿರಾಟ|ಪ್ರಜ್ಞೆ|ರಕ್ತಸ್ರಾವ|ಹಾವು ಕಡಿತ)/i;

const PRESCRIPTION_PATTERN =
  /(which medicine|which tablet|antibiotic|dosage|mg |prescribe|diagnose|what disease do i have|ಔಷಧಿ ಹೆಸರು|ಮಾತ್ರೆ)/i;

export function answerHealthQuery(query = '', language = 'en') {
  const q = String(query || '').trim();
  const detectedLang = /[\u0C80-\u0CFF]/.test(q)
    ? 'kn'
    : /[\u0900-\u097F]/.test(q)
      ? 'hi'
      : language === 'kn' || language === 'hi'
        ? language
        : 'en';

  const safetyDisclaimer =
    detectedLang === 'kn'
      ? 'ಸೂಚನೆ: ಇದು ಸಾಮಾನ್ಯ ಆರೋಗ್ಯ ಮಾಹಿತಿ ಮಾತ್ರ. ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯ ಅಥವಾ ಔಷಧಿ ಸಲಹೆಗಾಗಿ ದಯವಿಟ್ಟು ಹತ್ತಿರದ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ (PHC) ಅಥವಾ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ. ತುರ್ತು ಸಂದರ್ಭದಲ್ಲಿ 108ಕ್ಕೆ ಕರೆ ಮಾಡಿ.'
      : detectedLang === 'hi'
        ? 'चिकित्सा सुरक्षा सूचना: यह केवल सामान्य स्वास्थ्य जानकारी है, चिकित्सकीय निदान या दवा का नुस्खा नहीं। कृपया नजदीकी प्राथमिक स्वास्थ्य केंद्र (PHC) के डॉक्टर से मिलें। आपातकाल में 108 पर कॉल करें।'
        : 'Medical Safety Notice: This is general health information only, not a medical diagnosis or prescription. Please consult a qualified doctor at your nearest PHC/hospital. For emergencies, call 108.';

  if (!q) {
    return {
      urgent: false,
      refusedDiagnosis: false,
      reply:
        detectedLang === 'kn'
          ? 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಸಾಮಾನ್ಯ ಆರೋಗ್ಯ, ತಾಯಿ-ಶಿಶು ಆರೈಕೆ ಅಥವಾ ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಯೋಜನೆಯ ಪ್ರಶ್ನೆಯನ್ನು ನಮೂದಿಸಿ.'
          : detectedLang === 'hi'
            ? 'कृपया सामान्य स्वास्थ्य देखभाल, मातृ-शिशु स्वास्थ्य या सरकारी स्वास्थ्य योजना से जुड़ा प्रश्न पूछें।'
            : 'Please enter a general preventive health, maternal/child care, or government health scheme question.',
      safetyDisclaimer,
      matchingSchemes: [],
    };
  }

  if (RED_FLAG_PATTERN.test(q)) {
    return {
      urgent: true,
      refusedDiagnosis: true,
      reply:
        detectedLang === 'kn'
          ? 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಯಲ್ಲಿ ತುರ್ತು ಆರೋಗ್ಯ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿವೆ. ತಕ್ಷಣ 108 ಆಂಬ್ಯುಲೆನ್ಸ್‌ಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ ಹತ್ತಿರದ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ (PHC) / ಸರ್ಕಾರಿ ಆಸ್ಪತ್ರೆಗೆ ಭೇಟಿ ನೀಡಿ.'
          : detectedLang === 'hi'
            ? 'आपके संदेश में आपातकालीन लक्षण दिखाई दे रहे हैं। कृपया तुरंत 108 एम्बुलेंस या 112 पर कॉल करें या नजदीकी PHC/अस्पताल जाएँ।'
            : 'Your message mentions possible urgent warning symptoms. Do NOT wait for online guidance—call 108 (Arogya Kavacha Ambulance) or 112 immediately, or go to the nearest Primary Health Centre (PHC) / hospital.',
      safetyDisclaimer,
      matchingSchemes: [],
    };
  }

  if (PRESCRIPTION_PATTERN.test(q)) {
    return {
      urgent: false,
      refusedDiagnosis: true,
      reply:
        detectedLang === 'kn'
          ? 'ಕ್ಷಮಿಸಿ, ನಾನು ರೋಗನಿರ್ಣಯ ಮಾಡಲು ಅಥವಾ ಔಷಧಿ/ಮಾತ್ರೆಗಳನ್ನು ಶಿಫಾರಸು ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ಸುರಕ್ಷಿತ ಸಲಹೆಗಾಗಿ ಹತ್ತಿರದ PHC ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ ಅಥವಾ 104 ಆರೋಗ್ಯ ಸಹಾಯವಾಣಿಗೆ ಕರೆ ಮಾಡಿ.'
          : detectedLang === 'hi'
            ? 'क्षमा करें, मैं बीमारी का निदान नहीं कर सकता और न ही कोई दवा या खुराक बता सकता हूँ। सुरक्षित सलाह के लिए कृपया नजदीकी PHC डॉक्टर से मिलें, 104 हेल्पलाइन पर कॉल करें, या eSanjeevani का उपयोग करें।'
            : 'I cannot diagnose illnesses or recommend prescription medicines or dosages. For safe clinical advice, please visit your nearest PHC doctor, call Karnataka Health Helpline 104, or use the official free eSanjeevani teleconsultation portal.',
      safetyDisclaimer,
      matchingSchemes: [],
    };
  }

  const lower = q.toLowerCase();
  const matchedGuide = PREVENTIVE_GUIDES.find(
    (g) =>
      g.title.toLowerCase().includes(lower) ||
      g.summary.toLowerCase().includes(lower) ||
      (lower.includes('water') && g.id === 'safe-water') ||
      (/(pregnan|mother|child|baby|vaccine|anc)/.test(lower) && g.id === 'maternal-child') ||
      (/(fever|mosquito|dengue|malaria)/.test(lower) && g.id === 'vector-control') ||
      (/(heat|sun|summer)/.test(lower) && g.id === 'heat-safety')
  );

  const schemes = searchHealthSchemes(q).slice(0, 3);

  const replyParts = [];
  if (matchedGuide) {
    const guideTitle = detectedLang === 'kn' ? matchedGuide.kannadaTitle : matchedGuide.title;
    const visitDoctorLabel =
      detectedLang === 'kn'
        ? 'ವೈದ್ಯರನ್ನು ಯಾವಾಗ ಭೇಟಿಯಾಗಬೇಕು:'
        : detectedLang === 'hi'
          ? 'डॉक्टर को कब दिखाएँ:'
          : 'When to visit a doctor:';
    replyParts.push(
      `${guideTitle}: ${matchedGuide.summary} ${visitDoctorLabel} ${matchedGuide.whenToSeeDoctor}`
    );
  } else {
    replyParts.push(
      detectedLang === 'kn'
        ? 'ಸಾಮಾನ್ಯ ಆರೋಗ್ಯ ಸಹಾಯಕ್ಕಾಗಿ ಹತ್ತಿರದ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರ (PHC) ಅಥವಾ 104 ಆರೋಗ್ಯ ಸಹಾಯವಾಣಿಯನ್ನು ಸಂಪರ್ಕಿಸಬಹುದು.'
        : detectedLang === 'hi'
          ? 'सामान्य स्वास्थ्य सहायता के लिए आप नजदीकी प्राथमिक स्वास्थ्य केंद्र (PHC), कर्नाटक 104 हेल्पलाइन या eSanjeevani पोर्टल से संपर्क कर सकते हैं।'
          : 'For general health queries, you can speak with a qualified doctor at your local Primary Health Centre (PHC), call Karnataka 104 Arogya Sahayavani, or search ABDM Health Facility Registry.'
    );
  }

  if (schemes.length > 0) {
    const schemesPrefix =
      detectedLang === 'kn'
        ? 'ಡೇಟಾಸೆಟ್‌ನಲ್ಲಿರುವ ಸಂಬಂಧಿತ ಆರೋಗ್ಯ ಯೋಜನೆಗಳು:'
        : detectedLang === 'hi'
          ? 'डेटासेट में संबंधित स्वास्थ्य योजनाएँ:'
          : 'Related health programmes in dataset:';
    replyParts.push(
      `${schemesPrefix} ${schemes.map((s) => `${s.name} (${s.verificationStatus})`).join('; ')}.`
    );
  }

  return {
    urgent: false,
    refusedDiagnosis: false,
    reply: replyParts.join('\n\n'),
    safetyDisclaimer,
    matchingSchemes: schemes,
  };
}
