//main backend
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { loadEnv, getRootDir } from './utils/env.js';
import { runPythonJson } from './utils/pythonRunner.js';
import { resources } from './data/resources.js';
import { KARNATAKA_DISTRICTS } from './data/karnatakaDistricts.js';
import {
  getSchemesMeta,
  searchSchemes,
  matchSchemesForCitizen,
  searchEducationScholarships,
} from './services/schemesService.js';
import {
  searchEmploymentPortals,
  analyzeResumeProfile,
} from './services/jobsService.js';
import {
  getDistrictHealthDirectory,
  answerHealthQuery,
} from './services/healthcareService.js';
import { getWeatherForLocation } from './services/weatherService.js';
import {
  runBilingualAssistant,
  getAiConfigurationStatus,
  expandMarketplaceSearchTerms,
  generateProductDescription,
} from './services/aiAssistantService.js';
import {
  isAdminRequest,
  checkSupabaseTablesStatus,
  getSupabaseRestHelper,
} from './services/supabaseAuth.js';

loadEnv();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: '1mb' }));

// Home & Health
app.get('/', (req, res) => {
  res.json({
    name: 'Gram Sathi AI Backend',
    status: 'running',
    version: '2.0.0',
  });
});

app.get('/api/health', async (req, res) => {
  const aiStatus = getAiConfigurationStatus();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    weatherConfigured: Boolean((process.env.WEATHER_API_KEY || '').trim()),
    aiStatus,
  });
});

// Resources (preserved & extended)
app.get('/api/resources', (req, res) => {
  res.json(resources);
});

app.get('/api/resources/:module', (req, res) => {
  const moduleName = req.params.module;
  const filteredResources = resources.filter(
    (resource) => resource.module === moduleName && resource.status === 'active'
  );
  res.json(filteredResources);
});

app.get('/api/districts', (req, res) => {
  res.json({ districts: KARNATAKA_DISTRICTS });
});

// ============================================================================
// 1. SMART FARMING APIs
// ============================================================================
app.post('/api/farming/predict', async (req, res) => {
  const ranges = {
    N: [0, 300],
    P: [0, 300],
    K: [0, 350],
    temperature: [-5, 60],
    humidity: [0, 100],
    ph: [0, 14],
    rainfall: [0, 1000],
  };

  const inputs = {};
  for (const [field, [minVal, maxVal]] of Object.entries(ranges)) {
    const value = req.body?.[field];
    if (value === undefined || value === null || value === '' || !Number.isFinite(Number(value))) {
      return res.status(400).json({ error: `Please provide a valid ${field} value.` });
    }
    const num = Number(value);
    if (num < minVal || num > maxVal) {
      return res.status(400).json({
        error: `${field} must be between ${minVal} and ${maxVal}.`,
      });
    }
    inputs[field] = num;
  }

  try {
    const result = await runPythonJson('backend/crop_model.py', inputs);
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: 'Crop prediction failed.',
      details: err.message,
    });
  }
});

app.get('/api/farming/soil-moisture', async (req, res) => {
  try {
    const district = String(req.query.district || 'MYSORE');
    const result = await runPythonJson('backend/soil_moisture_analyzer.py', { district });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: 'Unable to analyze historical 2020 soil moisture data.',
      details: err.message,
    });
  }
});

// ============================================================================
// 2. GOVERNMENT SCHEMES APIs
// ============================================================================
app.get('/api/schemes/meta', (req, res) => {
  try {
    res.json(getSchemesMeta());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/schemes', (req, res) => {
  try {
    const data = searchSchemes({
      q: String(req.query.q || ''),
      scope: String(req.query.scope || 'karnataka_and_central'),
      category: String(req.query.category || ''),
      verificationStatus: String(req.query.verificationStatus || ''),
      mode: String(req.query.mode || ''),
      page: Number(req.query.page || 1),
      limit: Number(req.query.limit || 20),
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/schemes/match', (req, res) => {
  try {
    const result = matchSchemesForCitizen(req.body || {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 3. COMPLAINTS CLASSIFICATION APIs (Prototype ML on synthetic dataset)
// ============================================================================
app.post('/api/complaints/classify', async (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (text.length < 4) {
    return res.status(400).json({
      error: 'Please enter at least 4 characters describing the issue for AI classification.',
    });
  }
  try {
    const result = await runPythonJson('backend/complaint_model.py', {
      mode: 'predict',
      text,
      include_metrics: Boolean(req.body?.includeMetrics),
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: 'Complaint classification failed.',
      details: err.message,
    });
  }
});

app.get('/api/complaints/model-info', async (req, res) => {
  try {
    const result = await runPythonJson('backend/complaint_model.py', { mode: 'info' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 4. JOBS & EMPLOYMENT APIs
// ============================================================================
app.get('/api/jobs', (req, res) => {
  try {
    const result = searchEmploymentPortals({
      q: String(req.query.q || ''),
      sector: String(req.query.sector || 'All'),
      qualification: String(req.query.qualification || ''),
      skill: String(req.query.skill || ''),
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/jobs/analyze-resume', (req, res) => {
  try {
    const result = analyzeResumeProfile(req.body || {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 5. RURAL MARKETPLACE AI HELPER APIs
// ============================================================================
app.post('/api/marketplace/generate-description', async (req, res) => {
  try {
    const result = await generateProductDescription(req.body || {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/marketplace/expand-query', (req, res) => {
  const q = String(req.query.q || '');
  res.json({
    query: q,
    expandedTerms: expandMarketplaceSearchTerms(q),
  });
});

// ============================================================================
// 6. HEALTHCARE APIs
// ============================================================================
app.get('/api/healthcare/directory', (req, res) => {
  try {
    const result = getDistrictHealthDirectory(String(req.query.district || 'MYSORE'));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/healthcare/info', (req, res) => {
  try {
    const result = answerHealthQuery(req.body?.query || '', req.body?.language || 'en');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 7. EDUCATION & SCHOLARSHIPS APIs
// ============================================================================
app.get('/api/education/scholarships', (req, res) => {
  try {
    const result = searchEducationScholarships({
      q: String(req.query.q || ''),
      level: String(req.query.level || ''),
      category: String(req.query.category || ''),
      scope: String(req.query.scope || 'all'),
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 8. WEATHER & CLIMATE APIs
// ============================================================================
app.get('/api/weather', async (req, res) => {
  try {
    const result = await getWeatherForLocation({
      district: String(req.query.district || 'MYSORE'),
      village: String(req.query.village || ''),
    });
    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: 'Unable to fetch weather information.',
      details: err.message,
    });
  }
});

// ============================================================================
// 9. BILINGUAL AI ASSISTANT API
// ============================================================================
app.get('/api/assistant/status', (req, res) => {
  res.json(getAiConfigurationStatus());
});

app.post('/api/assistant/chat', async (req, res) => {
  const message = String(req.body?.message || '').trim();
  if (!message) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }
  const requestedLang = ['en', 'kn', 'hi'].includes(req.body?.language)
    ? req.body.language
    : 'en';
  try {
    const result = await runBilingualAssistant({
      message,
      moduleContext: String(req.body?.moduleContext || 'home'),
      language: requestedLang,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 10. SYSTEM STATUS & PROTECTED ADMIN ENDPOINTS
// ============================================================================
app.get('/api/system/status', async (req, res) => {
  try {
    const datasetsDir = path.join(getRootDir(), 'datasets');
    const csvFiles = fs.readdirSync(datasetsDir).filter((f) => f.endsWith('.csv'));
    const supabaseStatus = await checkSupabaseTablesStatus();
    const schemesMeta = getSchemesMeta();

    res.json({
      backend: 'online',
      pythonExpected: `${process.env.PYTHON_COMMAND || 'py'} ${process.env.PYTHON_VERSION_ARG || '-3.12'}`,
      weatherConfigured: Boolean((process.env.WEATHER_API_KEY || '').trim()),
      aiStatus: getAiConfigurationStatus(),
      datasetsCount: csvFiles.length,
      schemesLoaded: schemesMeta.total,
      supabase: supabaseStatus,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/overview', async (req, res) => {
  const adminCheck = await isAdminRequest(req);
  if (!adminCheck.ok) {
    return res.status(adminCheck.status).json({ error: adminCheck.error });
  }

  const { url, anonKey, serviceRoleKey } = getSupabaseRestHelper();
  const authKey = serviceRoleKey || adminCheck.token;

  try {
    const headers = { apikey: anonKey, Authorization: `Bearer ${authKey}` };
    const [profilesRes, complaintsRes, listingsRes, complaintModelInfo] = await Promise.all([
      fetch(`${url}/rest/v1/profiles?select=id,full_name,district,role,preferred_language,created_at&order=created_at.desc&limit=50`, { headers }),
      fetch(`${url}/rest/v1/complaints?select=*&order=created_at.desc&limit=100`, { headers }),
      fetch(`${url}/rest/v1/marketplace_listings?select=*&order=created_at.desc&limit=100`, { headers }),
      runPythonJson('backend/complaint_model.py', { mode: 'info' }).catch(() => null),
    ]);

    const profiles = profilesRes.ok ? await profilesRes.json() : [];
    const complaints = complaintsRes.ok ? await complaintsRes.json() : [];
    const listings = listingsRes.ok ? await listingsRes.json() : [];

    res.json({
      adminVia: adminCheck.via,
      profiles,
      complaints,
      listings,
      schemesMeta: getSchemesMeta(),
      complaintModelInfo,
      supabase: await checkSupabaseTablesStatus(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/complaints/:id', async (req, res) => {
  const adminCheck = await isAdminRequest(req);
  if (!adminCheck.ok) {
    return res.status(adminCheck.status).json({ error: adminCheck.error });
  }

  const allowedStatuses = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'];
  const newStatus = String(req.body?.status || '').trim();
  const adminNotes = String(req.body?.admin_notes || '').trim();
  const oldStatus = String(req.body?.old_status || '').trim();

  if (!allowedStatuses.includes(newStatus)) {
    return res.status(400).json({ error: 'Invalid complaint status.' });
  }

  const { url, anonKey, serviceRoleKey } = getSupabaseRestHelper();
  const authKey = serviceRoleKey || adminCheck.token;
  const complaintId = req.params.id;

  try {
    const updateRes = await fetch(
      `${url}/rest/v1/complaints?id=eq.${encodeURIComponent(complaintId)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${authKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          status: newStatus,
          admin_notes: adminNotes,
          updated_at: new Date().toISOString(),
        }),
      }
    );

    if (!updateRes.ok) {
      const errBody = await updateRes.text();
      return res.status(updateRes.status).json({ error: errBody });
    }

    const updatedRows = await updateRes.json();

    await fetch(`${url}/rest/v1/complaint_status_history`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${authKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        complaint_id: complaintId,
        old_status: oldStatus || null,
        new_status: newStatus,
        note: adminNotes,
        changed_by: adminCheck.user.id,
      }),
    });

    res.json({ updated: updatedRows[0] || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/marketplace/:id', async (req, res) => {
  const adminCheck = await isAdminRequest(req);
  if (!adminCheck.ok) {
    return res.status(adminCheck.status).json({ error: adminCheck.error });
  }

  const allowedStatuses = ['active', 'sold', 'flagged', 'removed'];
  const status = String(req.body?.status || '').trim();
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid listing status.' });
  }

  const { url, anonKey, serviceRoleKey } = getSupabaseRestHelper();
  const authKey = serviceRoleKey || adminCheck.token;

  try {
    const updateRes = await fetch(
      `${url}/rest/v1/marketplace_listings?id=eq.${encodeURIComponent(req.params.id)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${authKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
      }
    );
    if (!updateRes.ok) {
      return res.status(updateRes.status).json({ error: await updateRes.text() });
    }
    const rows = await updateRes.json();
    res.json({ updated: rows[0] || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Gram Sathi backend running at http://localhost:${PORT}`);
});
