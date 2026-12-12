import path from 'path';
import { getRootDir } from '../utils/env.js';
import { parseCsvFile } from '../utils/csvLoader.js';

let cachedSchemes = null;

function mapVerificationStatus(rawStatus, notes) {
  const s = (rawStatus || '').trim().toLowerCase();
  const n = (notes || '').toLowerCase();
  if (s === 'scheme_confirmed' || s === 'verified') {
    return 'Verified from official source';
  }
  if (s === 'historical' || s === 'outdated' || n.includes('pending 2019-20')) {
    return 'Historical or outdated record';
  }
  return 'Needs verification';
}

function inferCategory(row, overlayCategory) {
  if (overlayCategory) return overlayCategory;
  const hay = `${row['Scheme Name']} ${row['Tags / Categories']} ${row['State / UT / Ministry']}`.toLowerCase();
  if (/(agricult|farmer|crop|kisan|krishi|irrigation|horticult|seed|soil)/.test(hay)) return 'Agriculture & Farming';
  if (/(scholarship|student|education|school|college|fellowship|tuition|vidya)/.test(hay)) return 'Education & Scholarships';
  if (/(health|medical|maternal|hospital|ayushman|clinic|disease|janani|nutrition)/.test(hay)) return 'Healthcare & Nutrition';
  if (/(employ|skill|job|youth|artisan|weaver|loan|entrepreneur|business|self-employment|udyoga)/.test(hay)) return 'Jobs, Skills & Business';
  if (/(pension|insurance|welfare|women|widow|senior|disability|housing|ration|bpl)/.test(hay)) return 'Social Welfare & Housing';
  return 'General Public Welfare';
}

export function loadSchemes() {
  if (cachedSchemes) return cachedSchemes;

  const datasetsDir = path.join(getRootDir(), 'datasets');
  const mainRows = parseCsvFile(path.join(datasetsDir, 'gov_myscheme_data.csv'));
  const kaOverlayRows = parseCsvFile(path.join(datasetsDir, 'gram_sathi_karnataka_schemes_review.csv'));
  const priorityOverlayRows = parseCsvFile(path.join(datasetsDir, 'gram_sathi_schemes_review.csv'));
  const centralFocusedRows = parseCsvFile(path.join(datasetsDir, 'central_focused_candidates.csv'));

  const kaBySlug = new Map(kaOverlayRows.map((r) => [r['Scheme Slug'], r]));
  const priorityBySlug = new Map(priorityOverlayRows.map((r) => [r.scheme_id, r]));
  const centralBySlug = new Map(centralFocusedRows.map((r) => [r['Scheme Slug'], r]));

  cachedSchemes = mainRows.map((row) => {
    const slug = row['Scheme Slug'];
    const kaOverlay = kaBySlug.get(slug);
    const pOverlay = priorityBySlug.get(slug);
    const cOverlay = centralBySlug.get(slug);

    const rawVerStatus =
      kaOverlay?.verification_status ||
      pOverlay?.active_status ||
      cOverlay?.['Review Status'] ||
      'unverified';
    const verNotes =
      kaOverlay?.verification_notes ||
      (pOverlay ? 'Listed in Gram Sathi central priority review; verify active guidelines on official portal.' : '') ||
      (cOverlay ? `Rural candidate topic: ${cOverlay['Matched Topics'] || 'General'}. Needs official verification.` : '') ||
      'Imported from MyScheme static snapshot; verify current status and deadlines on the official portal.';

    const verificationStatus = mapVerificationStatus(rawVerStatus, verNotes);
    const levelRaw = row.Level || '';
    const jurisdiction = row['State / UT / Ministry'] || '';
    const isKarnataka = jurisdiction.toLowerCase().includes('karnataka');
    const isCentral = levelRaw.toLowerCase().includes('central');

    const scope = isKarnataka ? 'Karnataka State' : isCentral ? 'Central Government' : 'Other State / UT';

    return {
      slug,
      name: row['Scheme Name'],
      level: levelRaw,
      scope,
      jurisdiction,
      applicationMode: row['Application Mode'] || 'Check portal',
      tags: row['Tags / Categories'] || '',
      category: inferCategory(row, kaOverlay?.gram_sathi_category || pOverlay?.category),
      description: row.Description || '',
      eligibility: row['Eligibility Criteria'] || row['Eligibility (General)'] || '',
      exclusions: row['Exclusions / Ineligibility'] || '',
      benefits: row.Benefits || '',
      applicationProcess: row['Application Process'] || '',
      documentsRequired: row['Documents Required'] || '',
      faqs: row['Frequently Asked Questions (FAQs)'] || '',
      officialLink: row['Official Link'] || '',
      myschemeUrl: row['MyScheme URL'] || '',
      verificationStatus,
      verificationNotes: verNotes,
      structured: pOverlay
        ? {
            minAge: pOverlay.min_age ? Number(pOverlay.min_age) : null,
            maxAge: pOverlay.max_age ? Number(pOverlay.max_age) : null,
            incomeLimit: pOverlay.income_limit ? Number(pOverlay.income_limit) : null,
            occupation: pOverlay.occupation || '',
          }
        : null,
    };
  });

  return cachedSchemes;
}

export function getSchemesMeta() {
  const all = loadSchemes();
  const byScope = {};
  const byCategory = {};
  const byVerification = {};
  for (const s of all) {
    byScope[s.scope] = (byScope[s.scope] || 0) + 1;
    byCategory[s.category] = (byCategory[s.category] || 0) + 1;
    byVerification[s.verificationStatus] = (byVerification[s.verificationStatus] || 0) + 1;
  }
  return {
    total: all.length,
    byScope,
    byCategory,
    byVerification,
    categories: Object.keys(byCategory).sort(),
  };
}

export function searchSchemes({
  q = '',
  scope = 'karnataka_and_central',
  category = '',
  verificationStatus = '',
  mode = '',
  page = 1,
  limit = 20,
} = {}) {
  let items = loadSchemes();

  if (scope === 'karnataka') {
    items = items.filter((s) => s.scope === 'Karnataka State');
  } else if (scope === 'central') {
    items = items.filter((s) => s.scope === 'Central Government');
  } else if (scope === 'karnataka_and_central') {
    items = items.filter((s) => s.scope === 'Karnataka State' || s.scope === 'Central Government');
  }

  if (category) {
    items = items.filter((s) => s.category.toLowerCase() === category.toLowerCase());
  }

  if (verificationStatus) {
    items = items.filter((s) => s.verificationStatus === verificationStatus);
  }

  if (mode) {
    items = items.filter((s) => s.applicationMode.toLowerCase().includes(mode.toLowerCase()));
  }

  const term = q.trim().toLowerCase();
  if (term) {
    const tokens = term.split(/\s+/).filter(Boolean);
    items = items
      .map((s) => {
        const hay = `${s.name} ${s.tags} ${s.jurisdiction} ${s.description} ${s.eligibility} ${s.benefits}`.toLowerCase();
        const matches = tokens.filter((t) => hay.includes(t)).length;
        if (matches === 0) return null;
        const titleBonus = s.name.toLowerCase().includes(term) ? 5 : 0;
        const kaBonus = s.scope === 'Karnataka State' ? 2 : 0;
        return { item: s, score: matches + titleBonus + kaBonus };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item);
  } else {
    // Prioritize Karnataka & reviewed schemes first
    items = [...items].sort((a, b) => {
      const scopeScore = (s) => (s.scope === 'Karnataka State' ? 2 : s.scope === 'Central Government' ? 1 : 0);
      return scopeScore(b) - scopeScore(a);
    });
  }

  const total = items.length;
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const start = (safePage - 1) * safeLimit;

  return {
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    schemes: items.slice(start, start + safeLimit),
  };
}

function extractAgeBounds(text) {
  const bounds = { min: null, max: null };
  const rangeMatch = text.match(/between\s+(\d{1,2})\s+(?:and|to|-)\s+(\d{1,2})\s+years/i);
  if (rangeMatch) {
    bounds.min = Number(rangeMatch[1]);
    bounds.max = Number(rangeMatch[2]);
    return bounds;
  }
  const minMatch = text.match(/(?:minimum age|at least|above|not less than)\s+(\d{1,2})\s+years/i);
  if (minMatch) bounds.min = Number(minMatch[1]);
  const maxMatch = text.match(/(?:maximum age|below|up to|not exceeding|under)\s+(\d{1,2})\s+years/i);
  if (maxMatch) bounds.max = Number(maxMatch[1]);
  return bounds;
}

function extractIncomeLimitRupees(text) {
  const lakhMatch = text.match(/(?:income|annual income).*?(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*lakh/i);
  if (lakhMatch) return Math.round(Number(lakhMatch[1]) * 100000);
  const rsMatch = text.match(/(?:income|annual income).*?(?:rs\.?|inr|₹)\s*([\d,]{4,9})/i);
  if (rsMatch) return Number(rsMatch[1].replace(/,/g, ''));
  return null;
}

export function matchSchemesForCitizen(profile = {}) {
  const {
    age,
    state = 'Karnataka',
    occupation = '',
    annualIncome,
    socialCategory = '',
    gender = '',
    isBpl = false,
    keyword = '',
  } = profile;

  const userAge = age !== '' && age !== undefined && age !== null ? Number(age) : null;
  const userIncome =
    annualIncome !== '' && annualIncome !== undefined && annualIncome !== null
      ? Number(annualIncome)
      : null;

  const candidates = loadSchemes().filter(
    (s) =>
      s.scope === 'Central Government' ||
      s.jurisdiction.toLowerCase().includes(state.trim().toLowerCase())
  );

  const scored = [];

  for (const scheme of candidates) {
    const eligText = `${scheme.eligibility} ${scheme.description} ${scheme.tags}`.toLowerCase();
    const exclText = (scheme.exclusions || '').toLowerCase();
    const reasonsMatched = [];
    const reasonsToCheck = [];
    const exclusionsFound = [];
    let score = 0;

    // 1. State / Jurisdiction
    if (scheme.scope === 'Karnataka State' && state.toLowerCase() === 'karnataka') {
      score += 20;
      reasonsMatched.push('Applies specifically to residents of Karnataka.');
    } else if (scheme.scope === 'Central Government') {
      score += 12;
      reasonsMatched.push('Central Government scheme (generally applicable across India including Karnataka).');
    }

    // 2. Age check
    const ageBounds = extractAgeBounds(scheme.eligibility);
    const minAge = scheme.structured?.minAge ?? ageBounds.min;
    const maxAge = scheme.structured?.maxAge ?? ageBounds.max;
    if (userAge !== null && Number.isFinite(userAge)) {
      if ((minAge !== null && userAge < minAge) || (maxAge !== null && userAge > maxAge)) {
        score -= 30;
        exclusionsFound.push(
          `Age requirement in dataset appears to be ${minAge ?? 'any'}–${maxAge ?? 'any'} years (you entered ${userAge}).`
        );
      } else if (minAge !== null || maxAge !== null) {
        score += 15;
        reasonsMatched.push(
          `Your age (${userAge}) fits the extracted age range (${minAge ?? 'any'}–${maxAge ?? 'any'} years).`
        );
      }
    } else if (minAge !== null || maxAge !== null) {
      reasonsToCheck.push(`Dataset mentions age criteria (${minAge ?? 'any'}–${maxAge ?? 'any'} years).`);
    }

    // 3. Income check
    const incLimit = scheme.structured?.incomeLimit ?? extractIncomeLimitRupees(scheme.eligibility);
    if (userIncome !== null && Number.isFinite(userIncome) && incLimit !== null) {
      if (userIncome <= incLimit) {
        score += 18;
        reasonsMatched.push(
          `Entered annual income (₹${userIncome.toLocaleString('en-IN')}) is within extracted threshold (₹${incLimit.toLocaleString('en-IN')}).`
        );
      } else {
        score -= 25;
        exclusionsFound.push(
          `Dataset mentions income threshold around ₹${incLimit.toLocaleString('en-IN')} (you entered ₹${userIncome.toLocaleString('en-IN')}).`
        );
      }
    } else if (incLimit !== null) {
      reasonsToCheck.push(`Income threshold mentioned (~₹${incLimit.toLocaleString('en-IN')}); verify latest ceiling.`);
    }

    // 4. Occupation / Beneficiary
    if (occupation) {
      const occ = occupation.toLowerCase();
      const occAliases = {
        farmer: ['farmer', 'agricultur', 'kisan', 'krishi', 'cultivator'],
        student: ['student', 'scholarship', 'school', 'college', 'fellowship'],
        weaver: ['weaver', 'handloom', 'nekar', 'artisan'],
        artisan: ['artisan', 'craft', 'handicraft', 'vishwakarma'],
        'unemployed youth': ['unemployed', 'youth', 'self-employment', 'training', 'entrepreneur', 'taxi'],
        'small business': ['business', 'enterprise', 'msme', 'entrepreneur', 'loan', 'mudra'],
        labourer: ['labour', 'worker', 'unorganised', 'construction', 'shram'],
        homemaker: ['women', 'mahila', 'mother', 'girl', 'household'],
      };
      const terms = occAliases[occ] || [occ];
      if (terms.some((t) => eligText.includes(t))) {
        score += 22;
        reasonsMatched.push(`Matches occupation/profile keywords for "${occupation}".`);
      }
    }

    // 5. Social category & Gender & BPL
    if (socialCategory && socialCategory !== 'General') {
      const catMap = {
        SC: ['scheduled caste', 'sc community', 'sc/st', 'sc '],
        ST: ['scheduled tribe', 'st community', 'sc/st', 'tribal'],
        OBC: ['obc', 'backward class', 'other backward'],
        Minority: ['minority', 'minorities', 'kmdc'],
      };
      const terms = catMap[socialCategory] || [socialCategory.toLowerCase()];
      if (terms.some((t) => eligText.includes(t))) {
        score += 16;
        reasonsMatched.push(`Mentions "${socialCategory}" category eligibility.`);
      } else if (/(scheduled caste|scheduled tribe|minority)/.test(eligText) && socialCategory === 'OBC') {
        reasonsToCheck.push('Scheme text appears targeted at specific reserved categories—confirm applicability.');
      }
    }

    if (gender === 'Female' && /(women|woman|girl|widow|female|mother|maternal)/.test(eligText)) {
      score += 14;
      reasonsMatched.push('Includes women/girl child focused eligibility.');
    }

    if (isBpl && /(bpl|below poverty|ration card|antyodaya)/.test(eligText)) {
      score += 12;
      reasonsMatched.push('Supports Below Poverty Line (BPL) / ration card households.');
    }

    if (exclText.includes('income tax') && userIncome && userIncome > 500000) {
      reasonsToCheck.push('Exclusions mention income tax payers; confirm your tax status.');
    }

    if (keyword.trim()) {
      const kw = keyword.trim().toLowerCase();
      if (`${scheme.name} ${scheme.description} ${scheme.benefits}`.toLowerCase().includes(kw)) {
        score += 15;
        reasonsMatched.push(`Matches your keyword "${keyword.trim()}".`);
      }
    }

    if (reasonsMatched.length === 0 && exclusionsFound.length === 0) {
      continue;
    }

    if (reasonsToCheck.length === 0) {
      reasonsToCheck.push('Confirm current active status and required documents on the official portal.');
    }

    let matchLevel = 'Partial Match';
    if (exclusionsFound.length > 0) matchLevel = 'Potential Mismatch / Check Exclusions';
    else if (score >= 45) matchLevel = 'Strong Indicative Match';
    else if (score >= 25) matchLevel = 'Moderate Indicative Match';

    scored.push({
      ...scheme,
      matchScore: score,
      matchLevel,
      reasonsMatched,
      reasonsToCheck,
      exclusionsFound,
    });
  }

  scored.sort((a, b) => b.matchScore - a.matchScore);

  return {
    totalMatches: scored.length,
    disclaimer:
      'Indicative matching only based on keyword and rule extraction from static dataset text. Eligibility and approval are never guaranteed; verify on the official portal.',
    results: scored.slice(0, 25),
  };
}

export function searchEducationScholarships({ q = '', level = '', category = '', scope = 'all' } = {}) {
  const all = loadSchemes().filter((s) => {
    const hay = `${s.name} ${s.tags} ${s.category}`.toLowerCase();
    return /(scholarship|fellowship|tuition|stipend|vidyasiri|pre-matric|post-matric|student)/.test(hay);
  });

  let filtered = all;
  if (scope === 'karnataka') {
    filtered = filtered.filter((s) => s.scope === 'Karnataka State');
  } else if (scope === 'central') {
    filtered = filtered.filter((s) => s.scope === 'Central Government');
  }

  if (level) {
    const lv = level.toLowerCase();
    const lvMap = {
      'pre-matric': ['pre-matric', 'school', 'class ', 'primary', 'secondary', '10th'],
      'post-matric': ['post-matric', '11th', '12th', 'puc', 'diploma', 'iti'],
      undergraduate: ['undergraduate', 'graduate', 'b.tech', 'engineering', 'medical', 'degree', 'college'],
      postgraduate: ['postgraduate', 'master', 'phd', 'research', 'fellowship'],
    };
    const terms = lvMap[lv] || [lv];
    filtered = filtered.filter((s) =>
      terms.some((t) => `${s.name} ${s.description} ${s.eligibility}`.toLowerCase().includes(t))
    );
  }

  if (category) {
    const c = category.toLowerCase();
    filtered = filtered.filter((s) =>
      `${s.name} ${s.tags} ${s.eligibility}`.toLowerCase().includes(c)
    );
  }

  if (q.trim()) {
    const term = q.trim().toLowerCase();
    filtered = filtered.filter((s) =>
      `${s.name} ${s.description} ${s.benefits} ${s.eligibility} ${s.jurisdiction}`
        .toLowerCase()
        .includes(term)
    );
  }

  // Put Karnataka & Central scholarships at top
  filtered.sort((a, b) => {
    const rank = (s) => (s.scope === 'Karnataka State' ? 3 : s.scope === 'Central Government' ? 2 : 1);
    return rank(b) - rank(a);
  });

  return {
    total: filtered.length,
    scholarships: filtered.slice(0, 40),
  };
}

export function searchHealthSchemes(q = '') {
  let items = loadSchemes().filter((s) => {
    const hay = `${s.name} ${s.tags} ${s.category} ${s.jurisdiction}`.toLowerCase();
    return (
      (s.scope === 'Karnataka State' || s.scope === 'Central Government') &&
      /(health|medical|maternal|ayushman|janani|hospital|insurance|nutrition|asha)/.test(hay)
    );
  });

  if (q.trim()) {
    const term = q.trim().toLowerCase();
    items = items.filter((s) =>
      `${s.name} ${s.description} ${s.benefits} ${s.eligibility}`.toLowerCase().includes(term)
    );
  }

  return items.slice(0, 25);
}
