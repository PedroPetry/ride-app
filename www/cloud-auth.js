/* ===== Ride — Login com Google (Supabase OAuth PKCE) & Sincronização em Nuvem =====
 * Arquitetura offline-first:
 *   - Tudo continua salvo instantaneamente no IndexedDB local (funciona 100% offline).
 *   - Quando a conta está conectada com o Google, os dados sincronizam automaticamente
 *     com `public.user_cloud_data` no Supabase (protegido por RLS por `auth.uid()`).
 *   - No Android/iOS (Capacitor), o login abre o navegador do aparelho e retorna direto
 *     ao Ride via deep link `ride://auth-callback` (sem precisar de SHA-1 nem plugin extra).
 */
(function (global) {
  'use strict';

  const SUPABASE_URL = 'https://jambqljcidagcrlvolgs.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_T9Uy7Oeoi9vCQ2gW_vwhww_TWnAtxOz';

  const K_SESS = 'ride:v1:cloud_session';
  const K_PKCE = 'ride:v1:cloud_pkce';
  const K_META = 'ride:v1:cloud_meta';

  let _syncTimer = 0;
  let _syncing = false;
  let _lastError = '';
  let _listeners = [];

  function readJson(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function writeJson(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function notify() { _listeners.forEach(fn => { try { fn(status()); } catch (e) {} }); }
  function onStatus(fn) { _listeners.push(fn); }

  function isNativeApp() {
    return !!(global.Capacitor && global.Capacitor.isNativePlatform && global.Capacitor.isNativePlatform());
  }

  /* ---------- PKCE Helpers (SHA-256 Base64URL) ---------- */
  function base64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function randomVerifier() {
    const arr = new Uint8Array(48);
    crypto.getRandomValues(arr);
    return base64Url(arr);
  }

  async function sha256Challenge(verifier) {
    const data = new TextEncoder().encode(verifier);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return base64Url(new Uint8Array(hash));
  }

  function getSession() {
    return readJson(K_SESS, null);
  }

  function saveSession(s) {
    writeJson(K_SESS, s);
    notify();
  }

  function getMeta() {
    return readJson(K_META, { lastSyncAt: '', dirty: false });
  }

  function setMeta(patch) {
    const next = Object.assign(getMeta(), patch || {});
    writeJson(K_META, next);
    notify();
    return next;
  }

  function extractUser(u) {
    if (!u || !u.id) return null;
    const m = u.user_metadata || {};
    const email = u.email || m.email || '';
    const name = m.full_name || m.name || (email ? email.split('@')[0] : 'Motorista');
    const avatar = m.avatar_url || m.picture || '';
    return { id: u.id, email, name, avatar };
  }

  /* ---------- Iniciar Login Google ---------- */
  async function startGoogleLogin(opts) {
    const o = opts || {};
    const verifier = randomVerifier();
    const challenge = await sha256Challenge(verifier);
    const native = isNativeApp();
    let redirectTo = 'ride://auth-callback';
    if (!native) {
      if (!/^https?:$/.test(location.protocol)) {
        throw new Error('Abra o Ride pelo aplicativo ou via endereço web (http/https) para entrar com o Google.');
      }
      redirectTo = location.origin + location.pathname;
    }

    writeJson(K_PKCE, {
      verifier,
      at: Date.now(),
      linkAccountId: o.linkAccountId || '',
    });

    const params = [
      'provider=google',
      'redirect_to=' + encodeURIComponent(redirectTo),
      'code_challenge=' + encodeURIComponent(challenge),
      'code_challenge_method=S256',
      'prompt=select_account',
    ];
    const authUrl = SUPABASE_URL + '/auth/v1/authorize?' + params.join('&');

    if (native && typeof global.openExternal === 'function') {
      global.openExternal(authUrl);
    } else {
      location.href = authUrl;
    }
    return true;
  }

  /* ---------- Processar Callback (Deep Link `ride://auth-callback` ou URL Web) ---------- */
  function isAuthCallbackUrl(rawUrl) {
    if (!rawUrl) return false;
    try {
      const u = new URL(rawUrl, location.href);
      const isRideAuth = u.protocol === 'ride:' && (u.host === 'auth-callback' || u.pathname.replace(/^\/+/, '').startsWith('auth-callback'));
      const hasCode = u.searchParams.has('code');
      const hasErr = u.searchParams.has('error') || (u.hash && u.hash.includes('error='));
      const hasHashToken = !!(u.hash && u.hash.includes('access_token='));
      return isRideAuth || hasCode || hasHashToken || (hasErr && !!readJson(K_PKCE, null));
    } catch (e) {
      return false;
    }
  }

  async function fetchUserProfile(accessToken) {
    const res = await fetch(SUPABASE_URL + '/auth/v1/user', {
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + accessToken },
    });
    if (!res.ok) throw new Error('Não foi possível obter os dados da conta Google.');
    return res.json();
  }

  async function handleAuthUrl(rawUrl) {
    if (!isAuthCallbackUrl(rawUrl)) return null;
    const pkce = readJson(K_PKCE, null);
    let url;
    try { url = new URL(rawUrl, location.href); } catch (e) { return null; }

    const hashParams = new URLSearchParams((url.hash || '').replace(/^#/, ''));
    const errDesc = url.searchParams.get('error_description') || hashParams.get('error_description') || url.searchParams.get('error') || hashParams.get('error');
    if (errDesc) {
      writeJson(K_PKCE, null);
      return { ok: false, error: decodeURIComponent(errDesc.replace(/\+/g, ' ')) };
    }

    const code = url.searchParams.get('code');
    let sessData = null;

    if (code) {
      if (!pkce || !pkce.verifier) {
        return { ok: false, error: 'Sessão de login expirada. Tente entrar com o Google novamente.' };
      }
      const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=pkce', {
        method: 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ auth_code: code, code_verifier: pkce.verifier }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.access_token) {
        writeJson(K_PKCE, null);
        return { ok: false, error: json.error_description || json.msg || 'Falha ao concluir login com Google.' };
      }
      sessData = json;
    } else if (hashParams.get('access_token')) {
      const access_token = hashParams.get('access_token');
      const refresh_token = hashParams.get('refresh_token') || '';
      const expires_in = parseInt(hashParams.get('expires_in') || '3600', 10);
      const userObj = await fetchUserProfile(access_token);
      sessData = { access_token, refresh_token, expires_in, user: userObj };
    } else {
      return null;
    }

    const user = extractUser(sessData.user || await fetchUserProfile(sessData.access_token));
    if (!user) return { ok: false, error: 'Conta Google inválida.' };

    const nowSec = Math.floor(Date.now() / 1000);
    saveSession({
      access_token: sessData.access_token,
      refresh_token: sessData.refresh_token || '',
      expires_at: sessData.expires_at || (nowSec + (sessData.expires_in || 3600)),
      user,
    });

    const linkAccountId = (pkce && pkce.linkAccountId) || '';
    writeJson(K_PKCE, null);

    // Limpa ?code= da URL na web
    if (!isNativeApp() && global.history && global.history.replaceState) {
      try { global.history.replaceState({}, document.title, location.pathname + (location.hash && !location.hash.includes('access_token=') ? location.hash : '')); } catch (e) {}
    }

    return { ok: true, user, linkAccountId };
  }

  /* ---------- Refresh Automático do Token ---------- */
  async function ensureAccessToken() {
    const s = getSession();
    if (!s || !s.access_token) return null;
    const now = Math.floor(Date.now() / 1000);
    if (s.expires_at && s.expires_at - now < 90) {
      if (!s.refresh_token) return null;
      try {
        const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
          method: 'POST',
          headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: s.refresh_token }),
        });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || !j.access_token) return null;
        const next = {
          access_token: j.access_token,
          refresh_token: j.refresh_token || s.refresh_token,
          expires_at: j.expires_at || (now + (j.expires_in || 3600)),
          user: extractUser(j.user) || s.user,
        };
        saveSession(next);
        return next.access_token;
      } catch (e) {
        return null;
      }
    }
    return s.access_token;
  }

  /* ---------- Compactação Leve de Trajetos para Nuvem ---------- */
  function downsamplePath(path, maxPts) {
    if (!Array.isArray(path) || path.length <= maxPts) return path || [];
    const out = [path[0]];
    const step = (path.length - 1) / (maxPts - 1);
    for (let i = 1; i < maxPts - 1; i++) out.push(path[Math.round(i * step)]);
    out.push(path[path.length - 1]);
    return out;
  }

  function prepareCloudPayload(data) {
    if (!data || typeof data !== 'object') return {};
    const trips = Array.isArray(data.trips)
      ? data.trips.slice(0, 300).map(t => Object.assign({}, t, { path: downsamplePath(t.path, 100) }))
      : [];
    return {
      vehicles: Array.isArray(data.vehicles) ? data.vehicles : [],
      activeVehicleId: data.activeVehicleId || null,
      expenses: Array.isArray(data.expenses) ? data.expenses : [],
      trips,
      reminders: Array.isArray(data.reminders) ? data.reminders : [],
      places: Array.isArray(data.places) ? data.places : [],
      settings: data.settings || {},
    };
  }

  /* ---------- Pull & Push no Supabase ---------- */
  async function pullCloudData() {
    const s = getSession();
    if (!s || !s.user) return null;
    const token = await ensureAccessToken();
    if (!token) return null;
    const res = await fetch(SUPABASE_URL + '/rest/v1/user_cloud_data?user_id=eq.' + encodeURIComponent(s.user.id) + '&select=payload,updated_at', {
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + token },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const rows = await res.json().catch(() => []);
    return Array.isArray(rows) && rows[0] ? rows[0] : null;
  }

  async function pushCloudData(acc, data) {
    const s = getSession();
    if (!s || !s.user || !acc || acc.cloudId !== s.user.id) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setMeta({ dirty: true });
      return false;
    }
    _syncing = true;
    _lastError = '';
    notify();
    try {
      const token = await ensureAccessToken();
      if (!token) throw new Error('Sessão expirada');
      const body = {
        user_id: s.user.id,
        email: s.user.email || '',
        display_name: (acc && acc.name) || s.user.name || '',
        payload: prepareCloudPayload(data),
        updated_at: new Date().toISOString(),
      };
      const res = await fetch(SUPABASE_URL + '/rest/v1/user_cloud_data', {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Erro HTTP ' + res.status);
      setMeta({ lastSyncAt: new Date().toISOString(), dirty: false });
      return true;
    } catch (e) {
      _lastError = (e && e.message) || 'Sem conexão';
      setMeta({ dirty: true });
      return false;
    } finally {
      _syncing = false;
      notify();
    }
  }

  function schedulePush(acc, data) {
    const s = getSession();
    if (!s || !s.user || !acc || acc.cloudId !== s.user.id) return;
    setMeta({ dirty: true });
    clearTimeout(_syncTimer);
    _syncTimer = setTimeout(() => { pushCloudData(acc, data); }, 3500);
  }

  async function deleteCloudData() {
    const s = getSession();
    if (!s || !s.user) return false;
    try {
      const token = await ensureAccessToken();
      if (!token) return false;
      const res = await fetch(SUPABASE_URL + '/rest/v1/user_cloud_data?user_id=eq.' + encodeURIComponent(s.user.id), {
        method: 'DELETE',
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + token },
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  async function signOut() {
    const s = getSession();
    saveSession(null);
    writeJson(K_META, { lastSyncAt: '', dirty: false });
    if (s && s.access_token) {
      try {
        await fetch(SUPABASE_URL + '/auth/v1/logout', {
          method: 'POST',
          headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + s.access_token },
        });
      } catch (e) {}
    }
  }

  function status(acc) {
    const s = getSession();
    const m = getMeta();
    const linked = !!(s && s.user && (!acc || acc.cloudId === s.user.id));
    return {
      connected: linked,
      email: linked ? s.user.email : '',
      name: linked ? s.user.name : '',
      avatar: linked ? s.user.avatar : '',
      syncing: _syncing,
      lastSyncAt: m.lastSyncAt || '',
      dirty: !!m.dirty,
      lastError: _lastError,
    };
  }

  global.RideCloud = {
    startGoogleLogin,
    isAuthCallbackUrl,
    handleAuthUrl,
    pullCloudData,
    pushCloudData,
    schedulePush,
    deleteCloudData,
    signOut,
    getSession,
    status,
    onStatus,
  };
})(window);
