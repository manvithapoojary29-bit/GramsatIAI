function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, anonKey, serviceRoleKey };
}

export async function verifyBearerUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;

  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;

  const res = await fetch(`${url}/auth/v1/user`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) return null;
  const user = await res.json();
  return { user, token };
}

export async function fetchUserProfile(userId, userToken) {
  const { url, anonKey, serviceRoleKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;

  const authKey = serviceRoleKey || userToken;
  const res = await fetch(
    `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=*`,
    {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${authKey}`,
      },
    }
  );
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] || null;
}

export async function isAdminRequest(req) {
  const verified = await verifyBearerUser(req);
  if (!verified) return { ok: false, status: 401, error: 'Authentication required.' };

  const adminAllowlist = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const userEmail = (verified.user.email || '').toLowerCase();
  if (adminAllowlist.includes(userEmail)) {
    return { ok: true, user: verified.user, token: verified.token, via: 'ADMIN_EMAILS' };
  }

  const profile = await fetchUserProfile(verified.user.id, verified.token);
  if (profile?.role === 'admin') {
    return { ok: true, user: verified.user, token: verified.token, profile, via: 'profiles.role' };
  }

  return { ok: false, status: 403, error: 'Administrator privileges required.' };
}

export async function checkSupabaseTablesStatus() {
  const { url, anonKey, serviceRoleKey } = getSupabaseConfig();
  if (!url || !anonKey) {
    return { connected: false, error: 'Missing Supabase URL or anon key.' };
  }

  const authKey = serviceRoleKey || anonKey;
  const tables = [
    'connection_test',
    'profiles',
    'complaints',
    'complaint_status_history',
    'marketplace_listings',
    'marketplace_inquiries',
    'local_services',
    'job_profiles',
    'saved_jobs',
    'saved_schemes',
    'saved_scholarships',
    'assistant_conversations',
  ];

  const results = {};
  await Promise.all(
    tables.map(async (tbl) => {
      try {
        const res = await fetch(`${url}/rest/v1/${tbl}?select=*&limit=1`, {
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${authKey}`,
          },
        });
        if (res.ok) {
          results[tbl] = 'ready';
        } else {
          const body = await res.json().catch(() => ({}));
          results[tbl] = body.code === 'PGRST205' || res.status === 404 ? 'missing_migration' : `status_${res.status}`;
        }
      } catch {
        results[tbl] = 'unreachable';
      }
    })
  );

  return {
    connected: results.connection_test === 'ready',
    tables: results,
    migrationApplied: Object.values(results).every((v) => v === 'ready'),
  };
}

export function getSupabaseRestHelper() {
  return getSupabaseConfig();
}
