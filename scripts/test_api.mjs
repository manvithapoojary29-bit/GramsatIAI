import { spawn } from 'child_process';

const TEST_PORT = process.env.TEST_PORT || '5055';
const BASE = `http://127.0.0.1:${TEST_PORT}`;

const srv = spawn('node', ['backend/server.js'], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, PORT: TEST_PORT },
});

srv.stderr.on('data', (d) => console.error('SERVER STDERR:', d.toString()));

async function runTests() {
  const tests = [
    ['GET /api/health', `${BASE}/api/health`],
    ['GET /api/schemes/meta', `${BASE}/api/schemes/meta`],
    ['GET /api/schemes', `${BASE}/api/schemes?q=airavata&scope=karnataka`],
    ['POST /api/schemes/match', `${BASE}/api/schemes/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ age: 25, state: 'Karnataka', occupation: 'Farmer', annualIncome: 120000 }),
    }],
    ['POST /api/farming/predict', `${BASE}/api/farming/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ N: 90, P: 42, K: 43, temperature: 20.8, humidity: 82, ph: 6.5, rainfall: 202.9 }),
    }],
    ['GET /api/farming/soil-moisture', `${BASE}/api/farming/soil-moisture?district=MYSORE`],
    ['POST /api/complaints/classify (EN)', `${BASE}/api/complaints/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Our village drinking water tap is broken for 4 days' }),
    }],
    ['POST /api/complaints/classify (KN)', `${BASE}/api/complaints/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'ನಮ್ಮ ಗ್ರಾಮದಲ್ಲಿ ವಿದ್ಯುತ್ ಕಂಬ ಹಾಳಾಗಿದೆ' }),
    }],
    ['GET /api/complaints/model-info', `${BASE}/api/complaints/model-info`],
    ['POST /api/marketplace/generate-description', `${BASE}/api/marketplace/generate-description`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Organic Ragi', category: 'Grains & Millets', quantity: 50, unit: 'kg', price: 42, district: 'MYSORE', village: 'Nanjangud' }),
    }],
    ['GET /api/marketplace/expand-query', `${BASE}/api/marketplace/expand-query?q=ragi`],
    ['GET /api/jobs', `${BASE}/api/jobs?sector=Government`],
    ['POST /api/jobs/analyze-resume', `${BASE}/api/jobs/analyze-resume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Ravi Kumar',
        educationLevel: 'ITI',
        skills: ['Electrician', 'Solar'],
        resumeSummary: 'Completed ITI electrician training and worked 2 years maintaining village solar pumps.',
      }),
    }],
    ['GET /api/healthcare/directory', `${BASE}/api/healthcare/directory?district=MYSORE`],
    ['POST /api/healthcare/info', `${BASE}/api/healthcare/info`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'which antibiotic tablet for fever' }),
    }],
    ['GET /api/education/scholarships', `${BASE}/api/education/scholarships?scope=karnataka`],
    ['GET /api/weather', `${BASE}/api/weather?district=MYSORE`],
    ['POST /api/assistant/chat (EN)', `${BASE}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'What schemes help farmers?', language: 'en', moduleContext: 'schemes' }),
    }],
    ['POST /api/assistant/chat (KN)', `${BASE}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'ಹತ್ತಿರದ ಪ್ಲಂಬರ್ ಎಲ್ಲಿ ಸಿಗುತ್ತದೆ?', language: 'kn', moduleContext: 'local-services' }),
    }],
    ['POST /api/assistant/chat (HI)', `${BASE}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'किसानों के लिए सरकारी योजनाएँ और फसल सलाह बताएं', language: 'hi', moduleContext: 'farming' }),
    }],
    ['GET /api/system/status', `${BASE}/api/system/status`],
  ];

  let failures = 0;
  for (const [label, url, opts] of tests) {
    const res = await fetch(url, opts);
    const body = await res.json();
    const ok = res.status >= 200 && res.status < 300;
    if (!ok) failures += 1;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${label} => ${res.status} | ${JSON.stringify(body).slice(0, 140)}`);
  }

  // Test protected admin route returns 401 when unauthenticated
  const adminRes = await fetch(`${BASE}/api/admin/overview`);
  const adminOk = adminRes.status === 401;
  if (!adminOk) failures += 1;
  console.log(`${adminOk ? 'PASS' : 'FAIL'} GET /api/admin/overview (unauth) => ${adminRes.status}`);

  srv.kill();
  process.exit(failures > 0 ? 1 : 0);
}

srv.stdout.on('data', (d) => {
  const txt = d.toString();
  if (txt.includes('running at')) {
    runTests().catch((err) => {
      console.error('TEST FAILURE:', err);
      srv.kill();
      process.exit(1);
    });
  }
});

setTimeout(() => {
  console.error('Server test timed out');
  srv.kill();
  process.exit(1);
}, 30000);
