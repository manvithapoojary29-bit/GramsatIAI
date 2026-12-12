import { searchSchemes } from './schemesService.js';

const LAST_VERIFIED = '2026-11-27';

// Verified official employment, skill development, and recruitment portals.
// No synthetic/invented job vacancies, employers, salaries, or deadlines.
export const VERIFIED_EMPLOYMENT_PORTALS = [
  {
    id: 'kpsc',
    title: 'Karnataka Public Service Commission (KPSC)',
    kannadaTitle: 'ಕರ್ನಾಟಕ ಲೋಕಸೇವಾ ಆಯೋಗ (KPSC)',
    sector: 'Government',
    location: 'Karnataka',
    qualification: '10th / PUC / Graduate / Post-Graduate',
    skills: ['Administration', 'Clerical', 'Engineering', 'Teaching', 'Accounts'],
    description:
      'Official Karnataka state recruitment portal for Group A, B, C, FDA, SDA, PDO, and departmental examinations.',
    sourceName: 'KPSC Official Portal',
    sourceUrl: 'https://kpsc.kar.nic.in/',
    lastUpdated: LAST_VERIFIED,
    type: 'Official Recruitment Portal',
  },
  {
    id: 'ncs',
    title: 'National Career Service (NCS) – Ministry of Labour & Employment',
    kannadaTitle: 'ರಾಷ್ಟ್ರೀಯ ವೃತ್ತಿ ಸೇವೆ (NCS)',
    sector: 'Both',
    location: 'Karnataka & All India',
    qualification: '8th / 10th / ITI / Diploma / Graduate',
    skills: ['Technician', 'Driver', 'Sales', 'Retail', 'IT', 'Manufacturing', 'Agriculture'],
    description:
      'Government of India verified portal hosting active private-sector and public-sector job listings, career counselling, and job fairs.',
    sourceName: 'NCS India',
    sourceUrl: 'https://www.ncs.gov.in/',
    lastUpdated: LAST_VERIFIED,
    type: 'Official Job Exchange',
  },
  {
    id: 'kea',
    title: 'Karnataka Examinations Authority (KEA) Recruitment',
    kannadaTitle: 'ಕರ್ನಾಟಕ ಪರೀಕ್ಷಾ ಪ್ರಾಧಿಕಾರ (KEA)',
    sector: 'Government',
    location: 'Karnataka',
    qualification: 'PUC / Diploma / Graduate',
    skills: ['Village Accountant', 'Panchayat', 'Teaching', 'Technical', 'Health Worker'],
    description:
      'Official portal for Karnataka state departmental recruitments including Village Administrative Officers and PSU postings.',
    sourceName: 'KEA Karnataka',
    sourceUrl: 'https://cetonline.karnataka.gov.in/kea/',
    lastUpdated: LAST_VERIFIED,
    type: 'Official Recruitment Portal',
  },
  {
    id: 'kaushalya-karnataka',
    title: 'Kaushalya Karnataka (KSDC) – Skill & Employment Portal',
    kannadaTitle: 'ಕೌಶಲ್ಯ ಕರ್ನಾಟಕ (KSDC)',
    sector: 'Skill & Employment',
    location: 'Karnataka (All Districts)',
    qualification: '5th / 8th / 10th / ITI / Graduate',
    skills: ['Electrician', 'Plumbing', 'Tailoring', 'Computer', 'Solar', 'Dairy', 'Agri-Tech'],
    description:
      'Karnataka Skill Development Corporation portal for free district-level vocational training, placement drives, and Yuva Nidhi registration guidance.',
    sourceName: 'Karnataka Skill Development Corporation',
    sourceUrl: 'https://www.kaushalkar.com/',
    lastUpdated: LAST_VERIFIED,
    type: 'Skill Development & Placement',
  },
  {
    id: 'apprenticeship-india',
    title: 'National Apprenticeship Promotion Scheme (NAPS)',
    kannadaTitle: 'ರಾಷ್ಟ್ರೀಯ ಅಪ್ರೆಂಟಿಸ್‌ಶಿಪ್ ಪೋರ್ಟಲ್',
    sector: 'Private',
    location: 'Karnataka & All India',
    qualification: '10th / ITI / Diploma / Graduate',
    skills: ['Mechanic', 'Fitter', 'Welder', 'Electrical', 'CNC', 'Hospitality', 'Office'],
    description:
      'Official Government of India apprenticeship portal connecting rural youth and ITI/Diploma holders with paid on-the-job training.',
    sourceName: 'Apprenticeship India',
    sourceUrl: 'https://www.apprenticeshipindia.gov.in/',
    lastUpdated: LAST_VERIFIED,
    type: 'Paid Apprenticeship Portal',
  },
  {
    id: 'rseti',
    title: 'Rural Self Employment Training Institutes (RSETI)',
    kannadaTitle: 'ಗ್ರಾಮೀಣ ಸ್ವ-ಉದ್ಯೋಗ ತರಬೇತಿ ಸಂಸ್ಥೆ (RSETI)',
    sector: 'Self-Employment',
    location: 'Karnataka (District Lead Banks)',
    qualification: 'Rural Youth (18–45 years, any schooling)',
    skills: ['Dairy Farming', 'Poultry', 'Tailoring', 'Beekeeping', 'Mobile Repair', 'Small Business'],
    description:
      'Free residential and short-term self-employment entrepreneurship training across Karnataka districts supported by MoRD and Lead Banks.',
    sourceName: 'RSETI National Portal',
    sourceUrl: 'https://www.rsetimis.org/',
    lastUpdated: LAST_VERIFIED,
    type: 'Entrepreneurship Training',
  },
  {
    id: 'ksp',
    title: 'Karnataka State Police Recruitment',
    kannadaTitle: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್ ನೇಮಕಾತಿ',
    sector: 'Government',
    location: 'Karnataka',
    qualification: '10th / PUC / Graduate',
    skills: ['Constable', 'Sub-Inspector', 'Physical Fitness', 'Security'],
    description:
      'Official Karnataka Police recruitment notifications for Civil/Armed Police Constable and PSI posts.',
    sourceName: 'KSP Recruitment',
    sourceUrl: 'https://recruitment.ksp.gov.in/',
    lastUpdated: LAST_VERIFIED,
    type: 'Official Recruitment Portal',
  },
  {
    id: 'naukri-karnataka',
    title: 'Naukri – Karnataka Private Sector Search',
    kannadaTitle: 'ನೌಕರಿ - ಖಾಸಗಿ ಉದ್ಯೋಗ ಹುಡುಕಾಟ',
    sector: 'Private',
    location: 'Bengaluru / Mysuru / Hubballi / Mangaluru',
    qualification: 'Diploma / Graduate / Experienced',
    skills: ['Customer Support', 'Delivery', 'Accounting', 'Software', 'Warehouse', 'Sales'],
    description:
      'External private job board link for private-sector vacancies across Karnataka cities and industrial hubs.',
    sourceName: 'Naukri.com (External)',
    sourceUrl: 'https://www.naukri.com/jobs-in-karnataka',
    lastUpdated: LAST_VERIFIED,
    type: 'External Job Board',
  },
];

export function searchEmploymentPortals({ q = '', sector = '', qualification = '', skill = '' } = {}) {
  let items = [...VERIFIED_EMPLOYMENT_PORTALS];

  if (sector && sector !== 'All') {
    items = items.filter(
      (p) =>
        p.sector.toLowerCase() === sector.toLowerCase() ||
        p.sector === 'Both'
    );
  }

  if (qualification) {
    const qf = qualification.toLowerCase();
    items = items.filter((p) => p.qualification.toLowerCase().includes(qf));
  }

  if (skill) {
    const sk = skill.toLowerCase();
    items = items.filter(
      (p) =>
        p.skills.some((s) => s.toLowerCase().includes(sk)) ||
        p.description.toLowerCase().includes(sk)
    );
  }

  if (q.trim()) {
    const term = q.trim().toLowerCase();
    items = items.filter((p) =>
      `${p.title} ${p.kannadaTitle} ${p.description} ${p.skills.join(' ')} ${p.qualification} ${p.location}`
        .toLowerCase()
        .includes(term)
    );
  }

  return {
    total: items.length,
    liveVacanciesDisclaimer:
      'Gram Sathi AI does not fabricate mock job vacancies, employers, salaries, or deadlines. Use these verified official portals for live active notifications, and track your saved applications below.',
    portals: items,
  };
}

export function analyzeResumeProfile(profile = {}) {
  const {
    fullName = '',
    district = 'Karnataka',
    educationLevel = '',
    skills = [],
    experienceYears = 0,
    preferredSector = 'Both',
    resumeSummary = '',
  } = profile;

  const skillList = Array.isArray(skills)
    ? skills.map((s) => String(s).trim()).filter(Boolean)
    : String(skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const summary = String(resumeSummary || '').trim();
  const suggestions = [];
  let readinessScore = 25;

  if (fullName.trim().length >= 2) readinessScore += 10;
  else suggestions.push('Add your full name and preferred Karnataka district at the top of your profile.');

  if (educationLevel) readinessScore += 15;
  else suggestions.push('Specify your highest education qualification (e.g., SSLC/10th, PUC, ITI, Diploma, B.A/B.Sc/B.E).');

  if (skillList.length >= 3) {
    readinessScore += 20;
  } else {
    suggestions.push(
      'List at least 3–5 concrete practical skills (for example: Kannada/English typing, tally/accounts, tractor/pump repair, tailoring, dairy care, MS Excel).'
    );
  }

  if (summary.length >= 80) {
    readinessScore += 20;
  } else {
    suggestions.push(
      'Expand your career summary to 2–4 sentences describing what work you have done, tools you know, and the type of role you seek.'
    );
  }

  if (!/\d/.test(summary) && Number(experienceYears) === 0) {
    suggestions.push(
      'Mention measurable details where possible (e.g., training duration, years of farm/shop work, typing speed, or project completed).'
    );
  } else {
    readinessScore += 10;
  }

  if (!/kannada|english|hindi/i.test(summary)) {
    suggestions.push('Include languages you can read and speak (e.g., Kannada, English, Hindi) as rural employers value local communication.');
  }

  // Match verified portals
  const matchedPortals = VERIFIED_EMPLOYMENT_PORTALS.map((portal) => {
    let score = 0;
    const reasons = [];

    if (
      preferredSector === 'Both' ||
      portal.sector.toLowerCase() === preferredSector.toLowerCase() ||
      portal.sector === 'Both'
    ) {
      score += 20;
      reasons.push(`Matches preferred sector (${portal.sector}).`);
    }

    if (educationLevel && portal.qualification.toLowerCase().includes(educationLevel.toLowerCase().split(' ')[0])) {
      score += 25;
      reasons.push(`Fits qualification level (${educationLevel}).`);
    }

    const matchedSkills = portal.skills.filter((ps) =>
      skillList.some((us) => ps.toLowerCase().includes(us.toLowerCase()) || us.toLowerCase().includes(ps.toLowerCase()))
    );
    if (matchedSkills.length > 0) {
      score += matchedSkills.length * 15;
      reasons.push(`Skill overlap: ${matchedSkills.join(', ')}.`);
    }

    return { ...portal, matchScore: score, matchReasons: reasons };
  })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 4);

  // Pull relevant livelihood / self-employment schemes from dataset
  const schemeHits = searchSchemes({
    q: skillList.join(' ') || 'employment youth',
    scope: 'karnataka_and_central',
    category: 'Jobs, Skills & Business',
    limit: 4,
  });

  return {
    readinessScore: Math.min(100, readinessScore),
    district,
    parsedSkills: skillList,
    suggestions,
    recommendedPortals: matchedPortals,
    relatedSchemes: schemeHits.schemes,
  };
}
