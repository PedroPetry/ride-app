/* ===== Ride — Motor de Ofertas & Afiliados (Conectado ao Painel Web ADM + Supabase) =====
 *
 * COMO CONECTAR AO SEU PROJETO SUPABASE (veja supabase/SETUP-ADM.md):
 * 1. Preencha `SUPABASE_CONFIG.url` e `SUPABASE_CONFIG.anonKey` abaixo.
 * 2. Tudo (tags do Mercado Livre, tag da Amazon, ofertas curadas e links curtos
 *    meli.la) passa a ser controlado pelo Painel Web ADM (`admin/index.html`),
 *    sem precisar gerar novo APK quando quiser mudar algo!
 * 3. O app mantém cache offline automático: se o motorista estiver sem internet,
 *    usa o último catálogo sincronizado (ou o catálogo embutido como fallback).
 */
(function (global) {
  'use strict';

  /* =========================================================================
   * CONEXÃO SUPABASE (chaves públicas seguras protegidas por RLS no servidor)
   * ========================================================================= */
  const SUPABASE_CONFIG = {
    url: 'https://jambqljcidagcrlvolgs.supabase.co',
    anonKey: 'sb_publishable_T9Uy7Oeoi9vCQ2gW_vwhww_TWnAtxOz',
    cacheHours: 6,
  };

  /* Fallback embutido (usado antes da primeira sincronização ou sem Supabase) */
  const FALLBACK_CONFIG = {
    enabled: true,
    ml: {
      enabled: true,
      matt_word: '',
      matt_tool: '',
    },
    amazon: {
      enabled: true,
      tag: '',
    },
    cacheHours: SUPABASE_CONFIG.cacheHours,
  };

  const STORAGE_PREF_KEY = 'ride_offers_user_pref_v1';
  const STORAGE_CACHE_KEY = 'ride_offers_sb_cache_v1';

  /* ---------- Catálogo Curado Embutido (Fallback Offline) ---------- */
  const BUILTIN_CURATED = [
    {
      id: 'car-oil-0w20-mobil', topic: 'oil', match: ['oil:0W-20'], vehicleType: 'car', store: 'ml',
      brand: 'Mobil / Shell', title: 'Óleo 0W-20 100% Sintético API SP / ILSAC GF-6',
      subtitle: 'Sintético · API SP / ILSAC GF-6 · baixa viscosidade',
      priceHint: 'a partir de ~R$ 54/L', badge: 'Viscosidade exata',
      query: 'oleo 0w20 sintetico api sp kit 4 litros', url: '', priority: 10,
    },
    {
      id: 'car-oil-5w30-dexos', topic: 'oil', match: ['oil:5W-30'], vehicleType: 'car', store: 'ml',
      brand: 'ACDelco / Mobil', title: 'Óleo 5W-30 100% Sintético Dexos1 / API SP',
      subtitle: 'Sintético · Dexos1 / API SP · motores turbo e flex',
      priceHint: 'a partir de ~R$ 44/L', badge: 'Mais vendido',
      query: 'oleo 5w30 sintetico dexos1 kit 4 litros', url: '', priority: 10,
    },
    {
      id: 'car-oil-5w40-vw', topic: 'oil', match: ['oil:5W-40'], vehicleType: 'car', store: 'ml',
      brand: 'Castrol / Shell', title: 'Óleo 5W-40 100% Sintético VW 502 / 508 88',
      subtitle: 'Sintético · norma VW 502 / 508 88 · linha TSI e flex',
      priceHint: 'a partir de ~R$ 49/L', badge: 'Norma exata',
      query: 'oleo 5w40 sintetico vw 508 88 kit 4 litros', url: '', priority: 10,
    },
    {
      id: 'car-oil-10w40-semi', topic: 'oil', match: ['oil:10W-40'], vehicleType: 'car', store: 'ml',
      brand: 'Mobil / Shell', title: 'Óleo 10W-40 Semissintético API SN / SL',
      subtitle: 'Semissintético · API SN / SL',
      priceHint: 'a partir de ~R$ 36/L', badge: 'Bom custo-benefício',
      query: 'oleo 10w40 semissintetico carro kit 4 litros', url: '', priority: 20,
    },
    {
      id: 'car-oil-15w40-flex', topic: 'oil', match: ['oil:15W-40'], vehicleType: 'car', store: 'ml',
      brand: 'Lubrax / Mobil', title: 'Óleo 15W-40 Semissintético / Mineral',
      subtitle: '15W-40 · motores flex e diesel',
      priceHint: 'a partir de ~R$ 32/L', badge: 'Viscosidade exata',
      query: 'oleo 15w40 kit 4 litros', url: '', priority: 20,
    },
    {
      id: 'car-oil-20w50-classic', topic: 'oil', match: ['oil:20W-50'], vehicleType: 'car', store: 'ml',
      brand: 'Mobil / Lubrax', title: 'Óleo 20W-50 Mineral Alta Quilometragem',
      subtitle: 'Mineral 20W-50 · motores clássicos',
      priceHint: 'a partir de ~R$ 28/L', badge: 'Clássicos',
      query: 'oleo 20w50 mineral carro kit 4 litros', url: '', priority: 20,
    },
    {
      id: 'moto-oil-10w30-honda', topic: 'oil', match: ['moto-oil:10W-30'], vehicleType: 'moto', store: 'ml',
      brand: 'Pro Honda / Mobil', title: 'Óleo Moto 10W-30 4T Semissintético JASO MA2',
      subtitle: '4T Semissintético · JASO MA2 · linha Honda',
      priceHint: 'a partir de ~R$ 36/L', badge: 'Mais vendido',
      query: 'oleo moto 10w30 jaso ma2 pro honda mobil', url: '', priority: 10,
    },
    {
      id: 'moto-oil-10w40-motul', topic: 'oil', match: ['moto-oil:10W-40'], vehicleType: 'moto', store: 'ml',
      brand: 'Motul 5100 / 7100', title: 'Óleo Moto 10W-40 4T Ester JASO MA2',
      subtitle: '4T Ester · JASO MA2 · médias e altas cilindradas',
      priceHint: 'a partir de ~R$ 62/L', badge: 'Preferido das motos',
      query: 'oleo motul 5100 10w40 4t moto jaso ma2', url: '', priority: 10,
    },
    {
      id: 'moto-oil-15w50-motul', topic: 'oil', match: ['moto-oil:15W-50'], vehicleType: 'moto', store: 'ml',
      brand: 'Motul / Yamalube', title: 'Óleo Moto 15W-50 4T JASO MA2',
      subtitle: '4T · JASO MA2 · big trails e alta cilindrada',
      priceHint: 'a partir de ~R$ 68/L', badge: 'Viscosidade exata',
      query: 'oleo moto 15w50 4t motul 5100 jaso ma2', url: '', priority: 15,
    },
    {
      id: 'moto-oil-20w50-yamalube', topic: 'oil', match: ['moto-oil:20W-50'], vehicleType: 'moto', store: 'ml',
      brand: 'Yamalube / Mobil', title: 'Óleo Moto 20W-50 4T Mineral JASO MA2',
      subtitle: '4T Mineral · JASO MA2 · refrigeradas a ar',
      priceHint: 'a partir de ~R$ 32/L', badge: 'Viscosidade exata',
      query: 'oleo moto 20w50 4t yamalube mobil jaso ma2', url: '', priority: 15,
    },
    {
      id: 'fluid-dot4-bosch', topic: 'brake', match: ['fluid:DOT4'], vehicleType: 'both', store: 'ml',
      brand: 'Bosch / ATE / Varga', title: 'Fluido de Freio DOT 4 (500 ml)',
      subtitle: 'DOT 4 · troca preventiva a cada 24 meses',
      priceHint: '~R$ 26 a R$ 42', badge: 'Segurança',
      query: 'fluido de freio dot 4 bosch varga 500ml', url: '', priority: 20,
    },
    {
      id: 'fluid-dot51-motul', topic: 'brake', match: ['fluid:DOT5.1'], vehicleType: 'both', store: 'ml',
      brand: 'Motul', title: 'Fluido de Freio Motul DOT 5.1 (500 ml)',
      subtitle: 'DOT 5.1 · sistemas ABS e uso esportivo',
      priceHint: '~R$ 65 a R$ 85', badge: 'Alta performance',
      query: 'fluido de freio motul dot 5.1 500ml', url: '', priority: 20,
    },
    {
      id: 'fluid-coolant-paraflu', topic: 'coolant', match: ['fluid:coolant'], vehicleType: 'car', store: 'ml',
      brand: 'Paraflu / Koube', title: 'Aditivo de Radiador Orgânico Pronto para Uso (1L)',
      subtitle: 'Orgânico pronto para uso · 1 litro',
      priceHint: '~R$ 25 a R$ 39', badge: 'Essencial',
      query: 'aditivo radiador organico pronto uso paraflu', url: '', priority: 25,
    },
    {
      id: 'fluid-coolant-moto', topic: 'coolant', match: ['fluid:coolant'], vehicleType: 'moto', store: 'ml',
      brand: 'Motul Motocool', title: 'Fluido de Arrefecimento Motul Motocool (1L)',
      subtitle: 'Pronto para uso · motos com radiador',
      priceHint: '~R$ 65 a R$ 89', badge: 'Linha Moto',
      query: 'fluido arrefecimento moto motul motocool', url: '', priority: 25,
    },
    {
      id: 'moto-chain-motul', topic: 'chain', match: ['moto:chain'], vehicleType: 'moto', store: 'ml',
      brand: 'Motul C1 + C2', title: 'Kit Limpa Corrente + Lubrificante Motul Chain Lube',
      subtitle: 'Limpeza e lubrificação da corrente',
      priceHint: '~R$ 110 a R$ 155', badge: 'Combo moto',
      query: 'kit motul c1 c2 lubrificante corrente moto', url: '', priority: 15,
    },
    {
      id: 'tires-calibrador-portatil', topic: 'tires', match: ['general:tires'], vehicleType: 'both', store: 'ml',
      brand: 'Xiaomi / Portátil', title: 'Compressor Calibrador Digital Portátil (até 150 PSI)',
      subtitle: 'Digital portátil · até 150 PSI · carro e moto',
      priceHint: '~R$ 130 a R$ 240', badge: 'Muito útil',
      query: 'calibrador compressor pneu portatil digital carro moto', url: '', priority: 30,
    },
    {
      id: 'general-palhetas-silicone', topic: 'review', match: ['general:wipers'], vehicleType: 'car', store: 'ml',
      brand: 'Bosch / Dyna', title: 'Par de Palhetas Limpador de Para-brisa Silicone',
      subtitle: 'Silicone · troca recomendada a cada 12 meses',
      priceHint: '~R$ 55 a R$ 110', badge: 'Revisão',
      query: 'palheta limpador parabrisa silicone bosch', url: '', priority: 30,
    },
    {
      id: 'ev-carregador-portatil', topic: 'review', match: ['ev:charger'], vehicleType: 'car', store: 'ml',
      brand: 'Tipo 2 (3,5 kW / 7 kW)', title: 'Carregador Portátil Tipo 2 para Veículo Elétrico',
      subtitle: 'Padrão Tipo 2 · tomada 220V',
      priceHint: '~R$ 790 a R$ 1.490', badge: '100% Elétrico',
      query: 'carregador portatil carro eletrico tipo 2', url: '', priority: 20,
    },
  ];

  /* ---------- Storage & Cache Offline ---------- */
  function readJson(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }

  let _cache = null;
  function getCache() {
    if (_cache) return _cache;
    _cache = readJson(STORAGE_CACHE_KEY, null);
    return _cache;
  }

  function hasSupabase() {
    return Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey);
  }

  function getUserEnabled() {
    const pref = readJson(STORAGE_PREF_KEY, null);
    return pref && typeof pref.enabled === 'boolean' ? pref.enabled : true;
  }

  function setUserEnabled(val) {
    writeJson(STORAGE_PREF_KEY, { enabled: !!val });
  }

  function getGlobalConfig() {
    const c = getCache();
    if (c && c.config) return c.config;
    return FALLBACK_CONFIG;
  }

  function getConfig() {
    const g = getGlobalConfig();
    return {
      enabled: !!(g.enabled && getUserEnabled()),
      globalEnabled: !!g.enabled,
      userEnabled: getUserEnabled(),
      ml: Object.assign({}, FALLBACK_CONFIG.ml, g.ml || {}),
      amazon: Object.assign({}, FALLBACK_CONFIG.amazon, g.amazon || {}),
      cacheHours: typeof g.cacheHours === 'number' && g.cacheHours >= 0 ? g.cacheHours : SUPABASE_CONFIG.cacheHours,
    };
  }

  function normalizeRemoteOffer(row) {
    if (!row || !row.id) return null;
    return {
      id: String(row.id),
      topic: row.topic || 'oil',
      match: Array.isArray(row.match_tags) ? row.match_tags : (Array.isArray(row.match) ? row.match : []),
      vehicleType: row.vehicle_type || row.vehicleType || 'both',
      store: row.store || 'ml',
      brand: row.brand || '',
      title: row.title || '',
      subtitle: row.subtitle || '',
      priceHint: row.price_hint || row.priceHint || '',
      badge: row.badge || '',
      query: row.query || '',
      url: row.url || '',
      priority: Number(row.priority) || 50,
      fromRemote: true,
    };
  }

  async function syncRemote(opts) {
    if (!hasSupabase()) return { ok: false, reason: 'not-configured', changed: false };
    const force = opts === true || !!(opts && opts.force);
    const cached = getCache();
    const cfgHours = cached && cached.config && typeof cached.config.cacheHours === 'number'
      ? cached.config.cacheHours
      : SUPABASE_CONFIG.cacheHours;
    const defaultMaxAgeMs = cfgHours === 0 ? 5 * 60 * 1000 : (cfgHours || 6) * 3600 * 1000;
    const maxAgeMs = (opts && typeof opts.maxAgeMs === 'number')
      ? Math.min(opts.maxAgeMs, defaultMaxAgeMs)
      : defaultMaxAgeMs;
    if (!force && cached && cached.url === SUPABASE_CONFIG.url && (Date.now() - (cached.at || 0)) < maxAgeMs) {
      return { ok: true, cached: true, changed: false, count: (cached.items || []).length };
    }
    try {
      const base = SUPABASE_CONFIG.url.replace(/\/+$/, '');
      const headers = { 'apikey': SUPABASE_CONFIG.anonKey };
      if (/^eyJ/.test(SUPABASE_CONFIG.anonKey)) headers['Authorization'] = 'Bearer ' + SUPABASE_CONFIG.anonKey;
      const [cfgRes, offRes] = await Promise.all([
        fetch(base + '/rest/v1/affiliate_config?id=eq.1&select=*', { headers, cache: 'no-store' }),
        fetch(base + '/rest/v1/offers?active=eq.true&select=*&order=priority.asc', { headers, cache: 'no-store' }),
      ]);
      if (!cfgRes.ok || !offRes.ok) return { ok: false, reason: 'http-error', changed: false };
      const [cfgRows, offRows] = await Promise.all([cfgRes.json(), offRes.json()]);
      const row = Array.isArray(cfgRows) && cfgRows[0] ? cfgRows[0] : null;
      const parsedHours = row && row.cache_hours != null ? Number(row.cache_hours) : SUPABASE_CONFIG.cacheHours;
      const config = row ? {
        enabled: row.enabled !== false,
        ml: { enabled: row.ml_enabled !== false, matt_word: row.ml_matt_word || '', matt_tool: row.ml_matt_tool || '' },
        amazon: { enabled: row.amazon_enabled !== false, tag: row.amazon_tag || '' },
        cacheHours: Number.isFinite(parsedHours) && parsedHours >= 0 ? parsedHours : 6,
      } : FALLBACK_CONFIG;
      const items = (Array.isArray(offRows) ? offRows : []).map(normalizeRemoteOffer).filter(Boolean);
      const prevSig = cached ? JSON.stringify({ c: cached.config, i: cached.items }) : '';
      const nextSig = JSON.stringify({ c: config, i: items });
      const changed = prevSig !== nextSig;
      _cache = { url: SUPABASE_CONFIG.url, at: Date.now(), config, items };
      writeJson(STORAGE_CACHE_KEY, _cache);
      return { ok: true, cached: false, changed, count: items.length };
    } catch (e) {
      return { ok: false, reason: 'network', changed: false };
    }
  }

  function getActiveCurated() {
    const c = getCache();
    if (c && Array.isArray(c.items) && c.items.length) return c.items;
    return BUILTIN_CURATED;
  }

  /* ---------- Builders de Link Afiliado ---------- */
  function slugifyML(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90);
  }

  function decorateMlUrl(rawUrl, cfg) {
    const c = cfg || getConfig();
    if (!rawUrl) return '';
    if (/^https?:\/\/(www\.)?meli\.la\//i.test(rawUrl)) return rawUrl;
    const w = (c.ml && c.ml.matt_word || '').trim();
    const t = (c.ml && c.ml.matt_tool || '').trim();
    if (!w && !t) return rawUrl;
    try {
      const u = new URL(rawUrl);
      if (w) u.searchParams.set('matt_word', w);
      if (t) u.searchParams.set('matt_tool', t);
      return u.toString();
    } catch (e) {
      const sep = rawUrl.includes('?') ? '&' : '?';
      const qs = [];
      if (w) qs.push('matt_word=' + encodeURIComponent(w));
      if (t) qs.push('matt_tool=' + encodeURIComponent(t));
      return rawUrl + (qs.length ? sep + qs.join('&') : '');
    }
  }

  function buildMlSearchUrl(query, cfg) {
    const slug = slugifyML(query);
    if (!slug) return '';
    return decorateMlUrl('https://lista.mercadolivre.com.br/' + slug, cfg);
  }

  function buildAmazonSearchUrl(query, cfg) {
    const c = cfg || getConfig();
    const q = String(query || '').trim();
    if (!q) return '';
    const tag = (c.amazon && c.amazon.tag || '').trim();
    const params = ['k=' + encodeURIComponent(q)];
    if (tag) params.push('tag=' + encodeURIComponent(tag));
    return 'https://www.amazon.com.br/s?' + params.join('&');
  }

  function resolveOfferUrl(item, storeOverride, cfg) {
    const c = cfg || getConfig();
    const itemStore = item.store || 'ml';
    const store = storeOverride || itemStore;
    if (item.url && (!storeOverride || storeOverride === itemStore)) {
      return store === 'ml' ? decorateMlUrl(item.url, c) : item.url;
    }
    const q = item.query || item.title;
    if (store === 'amazon') return buildAmazonSearchUrl(q, c);
    return buildMlSearchUrl(q, c);
  }

  /* ---------- Detecção de Tópico & Matching ---------- */
  const TOPIC_LABELS = {
    all: 'Recomendados',
    oil: 'Óleo e filtros',
    filters: 'Filtros',
    tires: 'Pneus e calibragem',
    brake: 'Freios e fluidos',
    coolant: 'Arrefecimento',
    chain: 'Corrente e relação',
    belt: 'Correia e comando',
    spark: 'Velas e ignição',
    battery: 'Bateria',
    review: 'Revisão geral',
  };

  function detectTopic(text) {
    if (!text) return 'all';
    const q = String(text).toLowerCase();
    if (/ipva|licenciamento|dpvat|seguro|multa|cnh|vistoria/.test(q)) return 'none';
    if (/óleo|oleo/.test(q)) return 'oil';
    if (/filtro|cabine|ar[- ]?condicionado/.test(q)) return 'filters';
    if (/pneu|calibrag|rodízio|rodizio|alinhamento|balanceamento/.test(q)) return 'tires';
    if (/freio|pastilha|disco|lona/.test(q)) return 'brake';
    if (/arrefec|radiador|aditivo/.test(q)) return 'coolant';
    if (/corrente|rela[çc][ãa]o|pinh[ãa]o|coroa/.test(q)) return 'chain';
    if (/correia|distribui|dentada/.test(q)) return 'belt';
    if (/vela|bobina|igni[çc]/.test(q)) return 'spark';
    if (/bateria/.test(q)) return 'battery';
    if (/revis|palheta|limpador|c[âa]mbio|transmiss/.test(q)) return 'review';
    return 'review';
  }

  function shortEngineLabel(v, s) {
    const raw = (s && s.engine) || '';
    if (!raw) return '';
    return raw.replace(/\([^)]*\)/g, '').replace(/\b(flex|gasolina|etanol|diesel|h[íi]brido|manual|autom[áa]tico|cvt)\b/gi, '').replace(/\s+/g, ' ').trim().slice(0, 28);
  }
  function extractViscosity(visc) {
    const m = String(visc || '').toUpperCase().match(/\b\d{1,2}W[-\s]?\d{2}\b/);
    return m ? m[0].replace(/\s+/g, '-') : '';
  }
  function extractFilterCode(raw) {
    if (!raw) return '';
    return String(raw).split(/\s*\/\s*/)[0].replace(/\([^)]*\)/g, '').trim();
  }

  function getOffersForVehicle(v, s, topic) {
    const cfg = getConfig();
    if (!v || !s) return { topic: 'all', specSummary: '', items: [] };
    const t = topic || 'all';
    const moto = !!(v.kind === 'moto' || s.kind === 'moto');
    const ev = !!(s.isElectric || v.fuel === 'eletrico' || !s.oil);
    const vehBase = [v.brand, v.model].filter(Boolean).join(' ').trim() || v.name || '';
    const engShort = shortEngineLabel(v, s);
    const vehQuery = [vehBase, engShort].filter(Boolean).join(' ').trim();
    const yearStr = v.year ? ' ' + v.year : '';
    const vType = moto ? 'moto' : 'car';

    const dynamicItems = [];
    const want = cat => t === 'all' || t === cat || (t === 'review' && ['oil', 'filters', 'brake', 'spark', 'review'].includes(cat));

    // 1) Óleo & Kit de troca
    if (!ev && s.oil && want('oil')) {
      const visc = extractViscosity(s.oil.viscosity) || s.oil.viscosity || '';
      const liters = s.oil.liters ? Math.ceil(Number(s.oil.liters)) : (moto ? 1 : 4);
      const rawOilFilter = s.filters && s.filters.oil;
      const oilFilter = rawOilFilter && !/tela|centr[íi]fug|sem filtro|interno/i.test(rawOilFilter) ? extractFilterCode(rawOilFilter) : '';

      if (moto) {
        dynamicItems.push({
          id: 'dyn-moto-oil-kit', topic: 'oil', store: 'ml', dynamic: true,
          badge: 'Para sua moto', brand: 'Kit troca sob medida',
          title: `Kit Troca de Óleo ${visc}${oilFilter ? ' + Filtro' : ''} — ${vehBase}`,
          subtitle: `Usa ${String(s.oil.liters || 1).replace('.', ',')} L · ${s.oil.viscosity} (${s.oil.norm || 'JASO MA2'})${oilFilter ? ' · Filtro ' + oilFilter : ''}`,
          priceHint: 'Ver opções e frete',
          query: `kit troca de oleo ${visc} ${vehBase}${yearStr}`.trim(),
        });
      } else {
        dynamicItems.push({
          id: 'dyn-car-oil-kit', topic: 'oil', store: 'ml', dynamic: true,
          badge: 'Kit completo', brand: 'Óleo + Filtros',
          title: `Kit Troca de Óleo ${visc} (${liters}L) + Filtros — ${vehBase}`,
          subtitle: `Capacidade ${String(s.oil.liters || 4).replace('.', ',')} L · ${s.oil.viscosity} (${s.oil.norm || s.oil.type})${oilFilter ? ' · Filtro ' + oilFilter : ''}`,
          priceHint: 'Economize no kit',
          query: `kit troca de oleo ${visc} filtro ${vehQuery}${yearStr}`.trim(),
        });
      }

      if (oilFilter) {
        dynamicItems.push({
          id: 'dyn-oil-filter', topic: 'oil', store: 'ml', dynamic: true,
          badge: 'Código exato', brand: 'Filtro de óleo',
          title: `Filtro de Óleo ${oilFilter} — ${vehBase}`,
          subtitle: `Compatível com ${vehQuery || vehBase} · troque junto com o óleo`,
          priceHint: 'Ver preços',
          query: `filtro de oleo ${oilFilter} ${vehBase}`.trim(),
        });
      }
    }

    // 2) Filtros
    if (want('filters')) {
      const f = s.filters || {};
      if (!ev && f.air) {
        const code = extractFilterCode(f.air);
        dynamicItems.push({
          id: 'dyn-air-filter', topic: 'filters', store: 'ml', dynamic: true,
          badge: 'Código exato', brand: 'Filtro de ar',
          title: `Filtro de Ar do Motor ${code} — ${vehBase}`,
          subtitle: `Ref.: ${f.air}`, priceHint: 'Ver ofertas',
          query: `filtro de ar ${code} ${vehBase}`.trim(),
        });
      }
      if (!moto && f.cabin) {
        const code = extractFilterCode(f.cabin);
        dynamicItems.push({
          id: 'dyn-cabin-filter', topic: 'filters', store: 'ml', dynamic: true,
          badge: 'Ar-condicionado', brand: 'Filtro de cabine',
          title: `Filtro de Cabine / Ar-Condicionado ${code}`,
          subtitle: `Para ${vehBase} · ar mais limpo e sem odor`, priceHint: 'Ver ofertas',
          query: `filtro cabine ar condicionado ${code} ${vehBase}`.trim(),
        });
      }
      if (!ev && f.fuel && !/tela|tanque|interno/i.test(f.fuel)) {
        const code = extractFilterCode(f.fuel);
        dynamicItems.push({
          id: 'dyn-fuel-filter', topic: 'filters', store: 'ml', dynamic: true,
          badge: 'Código exato', brand: 'Filtro de combustível',
          title: `Filtro de Combustível ${code} — ${vehBase}`,
          subtitle: `Ref.: ${f.fuel}`, priceHint: 'Ver ofertas',
          query: `filtro combustivel ${code} ${vehBase}`.trim(),
        });
      }
      if (!ev && !moto) {
        dynamicItems.push({
          id: 'dyn-filters-kit', topic: 'filters', store: 'ml', dynamic: true,
          badge: 'Kit revisão', brand: 'Kit 4 filtros',
          title: `Kit Filtros Completo (Óleo, Ar, Cabine e Combustível) — ${vehBase}`,
          subtitle: `Ideal para revisão anual do ${vehQuery || vehBase}`, priceHint: 'Ver kit',
          query: `kit filtros revisao ${vehQuery}${yearStr}`.trim(),
        });
      }
    }

    // 3) Pneus
    if (s.tires && want('tires')) {
      if (moto && (s.tires.frontSize || s.tires.rearSize)) {
        if (s.tires.rearSize) {
          dynamicItems.push({
            id: 'dyn-moto-tire-rear', topic: 'tires', store: 'ml', dynamic: true,
            badge: 'Medida exata', brand: 'Pneu traseiro moto',
            title: `Pneu Traseiro ${s.tires.rearSize} — ${vehBase}`,
            subtitle: `Calibragem: ${s.tires.psiRear} PSI solo · ${s.tires.psiLoadedRear} PSI com garupa`,
            priceHint: 'Ver marcas', query: `pneu moto traseiro ${s.tires.rearSize}`.trim(),
          });
        }
        if (s.tires.frontSize) {
          dynamicItems.push({
            id: 'dyn-moto-tire-front', topic: 'tires', store: 'ml', dynamic: true,
            badge: 'Medida exata', brand: 'Pneu dianteiro moto',
            title: `Pneu Dianteiro ${s.tires.frontSize} — ${vehBase}`,
            subtitle: `Calibragem: ${s.tires.psiFront} PSI solo · ${s.tires.psiLoadedFront} PSI com garupa`,
            priceHint: 'Ver marcas', query: `pneu moto dianteiro ${s.tires.frontSize}`.trim(),
          });
        }
      } else if (s.tires.size) {
        const sizeClean = String(s.tires.size).split('·')[0].trim();
        dynamicItems.push({
          id: 'dyn-car-tire', topic: 'tires', store: 'ml', dynamic: true,
          badge: 'Medida exata', brand: moto ? 'Pneus moto' : 'Pneus carro',
          title: `Pneu ${sizeClean} — ${vehBase}`,
          subtitle: `Calibragem recomendada: ${s.tires.psiFront}/${s.tires.psiRear} PSI`,
          priceHint: 'Comparar marcas', query: `pneu ${sizeClean}`.trim(),
        });
      }
    }

    // 4) Freios
    if (want('brake')) {
      dynamicItems.push({
        id: 'dyn-brake-pads', topic: 'brake', store: 'ml', dynamic: true,
        badge: 'Compatível', brand: moto ? 'Freios moto' : 'Pastilhas de freio',
        title: `Jogo de Pastilhas de Freio — ${vehBase}`,
        subtitle: `Fluido recomendado: ${(s.fluids && s.fluids.brake) || 'DOT 4'}`,
        priceHint: 'Ver ofertas', query: `pastilha de freio ${vehBase}${yearStr}`.trim(),
      });
    }

    // 5) Corrente / Correia
    if (moto && want('chain')) {
      dynamicItems.push({
        id: 'dyn-moto-chain-kit', topic: 'chain', store: 'ml', dynamic: true,
        badge: 'Transmissão', brand: 'Kit relação (Vaz / DID / Riffel)',
        title: `Kit Relação Completo — ${vehBase}`,
        subtitle: `Coroa, pinhão e corrente reforçada para ${vehBase}`,
        priceHint: 'Ver ofertas', query: `kit relacao transmissao ${vehBase}${yearStr}`.trim(),
      });
    }
    if (!moto && !ev && want('belt') && s.intervals && s.intervals.beltKm > 0) {
      dynamicItems.push({
        id: 'dyn-car-belt-kit', topic: 'belt', store: 'ml', dynamic: true,
        badge: 'Preventiva', brand: 'Kit correia + tensor',
        title: `Kit Correia Dentada / Comando — ${vehBase}`,
        subtitle: `${s.intervals.beltType} · troca prevista aos ${s.intervals.beltKm.toLocaleString('pt-BR')} km`,
        priceHint: 'Ver ofertas', query: `kit correia dentada tensor ${vehQuery}${yearStr}`.trim(),
      });
    }

    // 6) Velas & Bateria
    if (!ev && want('spark') && s.intervals && s.intervals.sparkPlugsKm) {
      dynamicItems.push({
        id: 'dyn-spark-plugs', topic: 'spark', store: 'ml', dynamic: true,
        badge: 'Ignição', brand: 'NGK / Bosch',
        title: `${moto ? 'Vela' : 'Jogo de Velas'} de Ignição — ${vehBase}`,
        subtitle: `Troca recomendada a cada ${s.intervals.sparkPlugsKm.toLocaleString('pt-BR')} km`,
        priceHint: 'Ver ofertas', query: `vela de ignicao ngk ${vehQuery}${yearStr}`.trim(),
      });
    }
    if (want('battery')) {
      dynamicItems.push({
        id: 'dyn-battery', topic: 'battery', store: 'ml', dynamic: true,
        badge: 'Partida segura', brand: moto ? 'Moura / Yuasa Moto' : 'Moura / Heliar',
        title: `Bateria ${moto ? 'Moto' : 'Automotiva'} — ${vehBase}`,
        subtitle: `Confira amperagem e polaridade antes da compra`,
        priceHint: 'Ver preços', query: `bateria ${moto ? 'moto' : 'moura'} ${vehBase}${yearStr}`.trim(),
      });
    }

    // 7) Match com Catálogo Curado (Supabase ou fallback embutido)
    const specTags = new Set();
    if (!ev && s.oil) {
      const visc = extractViscosity(s.oil.viscosity);
      if (visc) specTags.add((moto ? 'moto-oil:' : 'oil:') + visc);
    }
    if (s.fluids && s.fluids.brake) {
      const bf = String(s.fluids.brake).toUpperCase().replace(/\s+/g, '');
      if (bf.includes('5.1')) specTags.add('fluid:DOT5.1');
      else if (bf.includes('DOT4') || bf.includes('DOT3')) specTags.add('fluid:DOT4');
    }
    if (s.fluids && s.fluids.coolant && !/refrigerado a ar|ar\b/i.test(s.fluids.coolant)) specTags.add('fluid:coolant');
    if (moto) specTags.add('moto:chain');
    specTags.add('general:tires');
    if (!moto) specTags.add('general:wipers');
    if (ev) specTags.add('ev:charger');

    const curatedMatches = getActiveCurated().filter(item => {
      if (item.vehicleType && item.vehicleType !== 'both' && item.vehicleType !== vType) return false;
      if (t !== 'all' && item.topic !== t && !(t === 'review' && ['oil', 'brake', 'coolant', 'review'].includes(item.topic))) return false;
      if (!Array.isArray(item.match) || !item.match.length) return true;
      return item.match.some(tag => specTags.has(tag));
    });

    const combined = [];
    const seen = new Set();
    const pushItem = it => {
      if (seen.has(it.id)) return;
      seen.add(it.id);
      const mlUrl = cfg.ml && cfg.ml.enabled ? resolveOfferUrl(it, 'ml', cfg) : '';
      const amzUrl = cfg.amazon && cfg.amazon.enabled ? resolveOfferUrl(it, 'amazon', cfg) : '';
      if (!mlUrl && !amzUrl) return;
      combined.push(Object.assign({}, it, {
        mlUrl, amzUrl,
        primaryStore: mlUrl ? 'ml' : 'amazon',
        primaryUrl: mlUrl || amzUrl,
      }));
    };

    dynamicItems.slice(0, 2).forEach(pushItem);
    curatedMatches.forEach(pushItem);
    dynamicItems.slice(2).forEach(pushItem);

    const summaryBits = [];
    if (s.engine) summaryBits.push(s.engine);
    if (!ev && s.oil && (t === 'all' || t === 'oil' || t === 'review')) summaryBits.push(`${String(s.oil.liters).replace('.', ',')} L · ${s.oil.viscosity}`);
    if (s.tires && s.tires.size && (t === 'tires' || t === 'all')) summaryBits.push(`Pneu ${s.tires.size}`);
    if (s.filters && s.filters.oil && !/tela|centr[íi]fug|sem filtro|interno/i.test(s.filters.oil) && (t === 'oil' || t === 'filters')) {
      summaryBits.push(`Filtro ${extractFilterCode(s.filters.oil)}`);
    }

    return {
      topic: t,
      topicLabel: TOPIC_LABELS[t] || 'Ofertas',
      specSummary: summaryBits.join(' · '),
      items: combined.slice(0, t === 'all' ? 8 : 6),
    };
  }

  /* ---------- Envio Anônimo de Métricas de Clique para o Supabase ---------- */
  function trackClick(entry) {
    if (!hasSupabase() || !entry) return;
    try {
      const base = SUPABASE_CONFIG.url.replace(/\/+$/, '');
      const payload = {
        offer_id: String(entry.id || '').slice(0, 80),
        offer_title: String(entry.title || '').slice(0, 160),
        topic: String(entry.topic || 'all').slice(0, 40),
        store: entry.store === 'amazon' ? 'amazon' : 'ml',
        vehicle_label: String(entry.vehicle || '').slice(0, 100),
        vehicle_kind: entry.kind === 'moto' ? 'moto' : 'car',
      };
      const clickHeaders = {
        'apikey': SUPABASE_CONFIG.anonKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal',
      };
      if (/^eyJ/.test(SUPABASE_CONFIG.anonKey)) clickHeaders['Authorization'] = 'Bearer ' + SUPABASE_CONFIG.anonKey;
      fetch(base + '/rest/v1/offer_clicks', {
        method: 'POST',
        keepalive: true,
        headers: clickHeaders,
        body: JSON.stringify(payload),
      }).catch(() => {});
    } catch (e) {}
  }

  global.RideOffers = {
    SUPABASE_CONFIG,
    TOPIC_LABELS,
    hasSupabase,
    getConfig,
    getUserEnabled,
    setUserEnabled,
    detectTopic,
    buildMlSearchUrl,
    buildAmazonSearchUrl,
    decorateMlUrl,
    syncRemote,
    getOffersForVehicle,
    trackClick,
  };
})(window);
