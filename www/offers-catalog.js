/* ===== Ride — Motor de Ofertas & Afiliados (Nível 1 + Nível 2) =====
 *
 * COMO CONFIGURAR SUAS TAGS DE AFILIADO:
 * 1. Mercado Livre (afiliados.mercadolivre.com.br):
 *    Gere qualquer link no Criador de Links e copie os valores de
 *    `matt_word` (sua etiqueta) e `matt_tool` (código da ferramenta).
 * 2. Amazon Associados Brasil (associados.amazon.com.br):
 *    Copie sua tag (termina com -20, ex: 'rideapp-20').
 * 3. Catálogo remoto opcional (Nível 2):
 *    Hospede o arquivo `offers.json` (ex: GitHub Pages ou Cloudflare)
 *    e coloque a URL em `remoteCatalogUrl` para atualizar promoções e
 *    links curtos `meli.la` sem precisar gerar novo APK.
 *
 * Você também pode testar e alterar essas tags direto no app em:
 * Ajustes -> Ofertas e parceiros -> Configurar afiliados.
 */
(function (global) {
  'use strict';

  const STORAGE_CFG_KEY = 'ride_offers_cfg_v1';
  const STORAGE_CACHE_KEY = 'ride_offers_remote_v1';
  const STORAGE_CLICKS_KEY = 'ride_offers_clicks_v1';

  const DEFAULT_CONFIG = {
    enabled: true,
    ml: {
      enabled: true,
      matt_word: '', // Ex.: 'rideapp'
      matt_tool: '', // Ex.: '12345678'
    },
    amazon: {
      enabled: true,
      tag: '', // Ex.: 'rideapp-20'
    },
    // Opcional: URL pública de um offers.json para atualizar ofertas sem novo APK
    remoteCatalogUrl: '',
    cacheHours: 12,
  };

  /* ---------- Catálogo Curado Embutido (Nível 2) ----------
   * Mapeado por especificação técnica (cobre 85%+ da frota brasileira).
   * Para trocar um item por um link direto `meli.la`, basta preencher `url`.
   * Se `url` estiver vazio, o motor gera o link de busca com suas tags!
   */
  const BUILTIN_CURATED = [
    // === ÓLEOS DE CARRO ===
    {
      id: 'car-oil-0w20-mobil',
      topic: 'oil',
      match: ['oil:0W-20'],
      vehicleType: 'car',
      store: 'ml',
      brand: 'Mobil / Shell',
      title: 'Óleo 0W-20 100% Sintético API SP / ILSAC GF-6',
      subtitle: 'Indicado para motores modernos de baixa viscosidade (Honda, Toyota, VW, Hyundai, Jeep)',
      priceHint: 'a partir de ~R$ 54/L',
      badge: 'Viscosidade exata',
      query: 'oleo 0w20 sintetico api sp kit 4 litros',
      url: '',
    },
    {
      id: 'car-oil-5w30-dexos',
      topic: 'oil',
      match: ['oil:5W-30'],
      vehicleType: 'car',
      store: 'ml',
      brand: 'ACDelco / Mobil',
      title: 'Óleo 5W-30 100% Sintético Dexos1 / API SP',
      subtitle: 'Proteção contra pré-ignição (LSPI) em motores turbo e aspirados flex',
      priceHint: 'a partir de ~R$ 44/L',
      badge: 'Mais vendido',
      query: 'oleo 5w30 sintetico dexos1 kit 4 litros',
      url: '',
    },
    {
      id: 'car-oil-5w40-vw',
      topic: 'oil',
      match: ['oil:5W-40'],
      vehicleType: 'car',
      store: 'ml',
      brand: 'Castrol / Shell',
      title: 'Óleo 5W-40 100% Sintético VW 502 / 508 88',
      subtitle: 'Alta estabilidade térmica para motores TSI, EA111, EA211, Renault e Fiat',
      priceHint: 'a partir de ~R$ 49/L',
      badge: 'Norma exata',
      query: 'oleo 5w40 sintetico vw 508 88 kit 4 litros',
      url: '',
    },
    {
      id: 'car-oil-10w40-semi',
      topic: 'oil',
      match: ['oil:10W-40'],
      vehicleType: 'car',
      store: 'ml',
      brand: 'Mobil / Shell',
      title: 'Óleo 10W-40 Semissintético API SN / SL',
      subtitle: 'Equilíbrio entre proteção e custo para uso urbano diário',
      priceHint: 'a partir de ~R$ 36/L',
      badge: 'Bom custo-benefício',
      query: 'oleo 10w40 semissintetico carro kit 4 litros',
      url: '',
    },
    {
      id: 'car-oil-15w40-flex',
      topic: 'oil',
      match: ['oil:15W-40'],
      vehicleType: 'car',
      store: 'ml',
      brand: 'Lubrax / Mobil',
      title: 'Óleo 15W-40 Semissintético / Mineral',
      subtitle: 'Indicado para motores flex tradicionais e linha diesel leve/pesada',
      priceHint: 'a partir de ~R$ 32/L',
      badge: 'Viscosidade exata',
      query: 'oleo 15w40 kit 4 litros',
      url: '',
    },
    {
      id: 'car-oil-20w50-classic',
      topic: 'oil',
      match: ['oil:20W-50'],
      vehicleType: 'car',
      store: 'ml',
      brand: 'Mobil / Lubrax',
      title: 'Óleo 20W-50 Mineral Alta Quilometragem',
      subtitle: 'Ideal para motores clássicos (Chevette, Gol AP, Fusca, Uno, Opala)',
      priceHint: 'a partir de ~R$ 28/L',
      badge: 'Clássicos',
      query: 'oleo 20w50 mineral carro kit 4 litros',
      url: '',
    },

    // === ÓLEOS DE MOTO (4T JASO MA2) ===
    {
      id: 'moto-oil-10w30-honda',
      topic: 'oil',
      match: ['moto-oil:10W-30'],
      vehicleType: 'moto',
      store: 'ml',
      brand: 'Pro Honda / Mobil',
      title: 'Óleo Moto 10W-30 4T Semissintético JASO MA2',
      subtitle: 'Padrão Honda (CG 160, Biz, Bros, Pop, CB Twister, PCX)',
      priceHint: 'a partir de ~R$ 36/L',
      badge: 'Mais vendido',
      query: 'oleo moto 10w30 jaso ma2 pro honda mobil',
      url: '',
    },
    {
      id: 'moto-oil-10w40-motul',
      topic: 'oil',
      match: ['moto-oil:10W-40'],
      vehicleType: 'moto',
      store: 'ml',
      brand: 'Motul 5100 / 7100',
      title: 'Óleo Moto 10W-40 4T Ester JASO MA2',
      subtitle: 'Alta proteção para embreagem úmida em médias e altas cilindradas',
      priceHint: 'a partir de ~R$ 62/L',
      badge: 'Preferido das motos',
      query: 'oleo motul 5100 10w40 4t moto jaso ma2',
      url: '',
    },
    {
      id: 'moto-oil-15w50-motul',
      topic: 'oil',
      match: ['moto-oil:15W-50'],
      vehicleType: 'moto',
      store: 'ml',
      brand: 'Motul / Yamalube',
      title: 'Óleo Moto 15W-50 4T JASO MA2',
      subtitle: 'Recomendado para big trails e motores de alta temperatura (BMW GS, Royal Enfield, Ducati)',
      priceHint: 'a partir de ~R$ 68/L',
      badge: 'Viscosidade exata',
      query: 'oleo moto 15w50 4t motul 5100 jaso ma2',
      url: '',
    },
    {
      id: 'moto-oil-20w50-yamalube',
      topic: 'oil',
      match: ['moto-oil:20W-50'],
      vehicleType: 'moto',
      store: 'ml',
      brand: 'Yamalube / Mobil',
      title: 'Óleo Moto 20W-50 4T Mineral JASO MA2',
      subtitle: 'Indicado para motos urbanas refrigeradas a ar (Factor, Fazer 250, Lander, XTZ)',
      priceHint: 'a partir de ~R$ 32/L',
      badge: 'Viscosidade exata',
      query: 'oleo moto 20w50 4t yamalube mobil jaso ma2',
      url: '',
    },

    // === FLUIDOS (FREIO E ARREFECIMENTO) ===
    {
      id: 'fluid-dot4-bosch',
      topic: 'brake',
      match: ['fluid:DOT4'],
      vehicleType: 'both',
      store: 'ml',
      brand: 'Bosch / ATE / Varga',
      title: 'Fluido de Freio DOT 4 (500 ml)',
      subtitle: 'Alto ponto de ebulição · indicado para troca preventiva a cada 24 meses',
      priceHint: '~R$ 26 a R$ 42',
      badge: 'Segurança',
      query: 'fluido de freio dot 4 bosch varga 500ml',
      url: '',
    },
    {
      id: 'fluid-dot51-motul',
      topic: 'brake',
      match: ['fluid:DOT5.1'],
      vehicleType: 'both',
      store: 'ml',
      brand: 'Motul',
      title: 'Fluido de Freio Motul DOT 5.1 (500 ml)',
      subtitle: 'Performance superior em frenagens intensas e sistemas ABS',
      priceHint: '~R$ 65 a R$ 85',
      badge: 'Alta performance',
      query: 'fluido de freio motul dot 5.1 500ml',
      url: '',
    },
    {
      id: 'fluid-coolant-paraflu',
      topic: 'coolant',
      match: ['fluid:coolant'],
      vehicleType: 'car',
      store: 'ml',
      brand: 'Paraflu / Koube',
      title: 'Aditivo de Radiador Orgânico Pronto para Uso (1L)',
      subtitle: 'Protege contra corrosão e superaquecimento do sistema de arrefecimento',
      priceHint: '~R$ 25 a R$ 39',
      badge: 'Essencial',
      query: 'aditivo radiador organico pronto uso paraflu',
      url: '',
    },
    {
      id: 'fluid-coolant-moto',
      topic: 'coolant',
      match: ['fluid:coolant'],
      vehicleType: 'moto',
      store: 'ml',
      brand: 'Motul Motocool',
      title: 'Fluido de Arrefecimento Motul Motocool (1L)',
      subtitle: 'Pronto para uso em motos com radiador líquido',
      priceHint: '~R$ 65 a R$ 89',
      badge: 'Linha Moto',
      query: 'fluido arrefecimento moto motul motocool',
      url: '',
    },

    // === MOTO: CORRENTE / RELAÇÃO ===
    {
      id: 'moto-chain-motul',
      topic: 'chain',
      match: ['moto:chain'],
      vehicleType: 'moto',
      store: 'ml',
      brand: 'Motul C1 + C2',
      title: 'Kit Limpa Corrente + Lubrificante Motul Chain Lube',
      subtitle: 'Aumenta em até 2x a vida útil do kit relação (pinhão, coroa e corrente)',
      priceHint: '~R$ 110 a R$ 155',
      badge: 'Combo moto',
      query: 'kit motul c1 c2 lubrificante corrente moto',
      url: '',
    },

    // === VELAS & PNEUS & ITENS ÚTEIS ===
    {
      id: 'tires-calibrador-portatil',
      topic: 'tires',
      match: ['general:tires'],
      vehicleType: 'both',
      store: 'ml',
      brand: 'Xiaomi / Portátil',
      title: 'Compressor Calibrador Digital Portátil (até 150 PSI)',
      subtitle: 'Calibre na pressão exata da sua ficha técnica em casa ou na estrada',
      priceHint: '~R$ 130 a R$ 240',
      badge: 'Muito útil',
      query: 'calibrador compressor pneu portatil digital carro moto',
      url: '',
    },
    {
      id: 'general-palhetas-silicone',
      topic: 'review',
      match: ['general:wipers'],
      vehicleType: 'car',
      store: 'ml',
      brand: 'Bosch / Dyna',
      title: 'Par de Palhetas Limpador de Para-brisa Silicone',
      subtitle: 'Troca recomendada a cada 12 meses para visibilidade na chuva',
      priceHint: '~R$ 55 a R$ 110',
      badge: 'Revisão',
      query: 'palheta limpador parabrisa silicone bosch',
      url: '',
    },
    {
      id: 'ev-carregador-portatil',
      topic: 'review',
      match: ['ev:charger'],
      vehicleType: 'car',
      store: 'ml',
      brand: 'Tipo 2 (3,5 kW / 7 kW)',
      title: 'Carregador Portátil Tipo 2 para Veículo Elétrico',
      subtitle: 'Recarga prática em tomadas 220V com controle de amperagem',
      priceHint: '~R$ 790 a R$ 1.490',
      badge: '100% Elétrico',
      query: 'carregador portatil carro eletrico tipo 2',
      url: '',
    },
  ];

  /* ---------- Helpers de Config e Storage ---------- */
  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getConfig() {
    const saved = readJson(STORAGE_CFG_KEY, null);
    if (!saved) return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    return {
      enabled: saved.enabled !== undefined ? !!saved.enabled : DEFAULT_CONFIG.enabled,
      ml: Object.assign({}, DEFAULT_CONFIG.ml, saved.ml || {}),
      amazon: Object.assign({}, DEFAULT_CONFIG.amazon, saved.amazon || {}),
      remoteCatalogUrl: typeof saved.remoteCatalogUrl === 'string' ? saved.remoteCatalogUrl : DEFAULT_CONFIG.remoteCatalogUrl,
      cacheHours: Number(saved.cacheHours) > 0 ? Number(saved.cacheHours) : DEFAULT_CONFIG.cacheHours,
    };
  }

  function saveConfig(next) {
    const merged = Object.assign(getConfig(), next || {});
    if (next && next.ml) merged.ml = Object.assign({}, getConfig().ml, next.ml);
    if (next && next.amazon) merged.amazon = Object.assign({}, getConfig().amazon, next.amazon);
    writeJson(STORAGE_CFG_KEY, merged);
    return merged;
  }

  function resetConfig() {
    try { localStorage.removeItem(STORAGE_CFG_KEY); } catch (e) {}
    return getConfig();
  }

  /* ---------- Normalização & Builders de Link Afiliado ---------- */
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
    // Links curtos oficiais meli.la já contêm o rastreio do afiliado embutido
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
    const base = 'https://lista.mercadolivre.com.br/' + slug;
    return decorateMlUrl(base, cfg);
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
    const store = storeOverride || item.store || 'ml';
    if (!storeOverride && item.url) {
      return store === 'ml' ? decorateMlUrl(item.url, c) : item.url;
    }
    const q = item.query || item.title;
    if (store === 'amazon') return buildAmazonSearchUrl(q, c);
    return buildMlSearchUrl(q, c);
  }

  function hasAffiliateTag(cfg) {
    const c = cfg || getConfig();
    return Boolean(
      (c.ml && c.ml.enabled && (c.ml.matt_word || c.ml.matt_tool)) ||
      (c.amazon && c.amazon.enabled && c.amazon.tag)
    );
  }

  /* ---------- Catálogo Remoto (Nível 2 — JSON com cache) ---------- */
  let _remoteItems = null;

  function loadCachedRemote() {
    if (_remoteItems) return _remoteItems;
    const cached = readJson(STORAGE_CACHE_KEY, null);
    if (cached && Array.isArray(cached.items)) {
      _remoteItems = cached.items;
      return _remoteItems;
    }
    return [];
  }

  async function syncRemote(force) {
    const cfg = getConfig();
    const url = (cfg.remoteCatalogUrl || '').trim();
    if (!url) return { ok: false, reason: 'no-url', count: 0 };
    const cached = readJson(STORAGE_CACHE_KEY, null);
    const maxAgeMs = (cfg.cacheHours || 12) * 3600 * 1000;
    if (!force && cached && cached.url === url && (Date.now() - (cached.at || 0)) < maxAgeMs) {
      _remoteItems = Array.isArray(cached.items) ? cached.items : [];
      return { ok: true, cached: true, count: _remoteItems.length };
    }
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return { ok: false, reason: 'http-' + res.status, count: 0 };
      const data = await res.json();
      const items = Array.isArray(data) ? data : (Array.isArray(data && data.items) ? data.items : []);
      _remoteItems = items.filter(x => x && x.id && (x.title || x.query));
      writeJson(STORAGE_CACHE_KEY, { url, at: Date.now(), items: _remoteItems });
      return { ok: true, cached: false, count: _remoteItems.length };
    } catch (e) {
      return { ok: false, reason: 'network', count: 0 };
    }
  }

  function getMergedCurated() {
    const remote = loadCachedRemote();
    if (!remote.length) return BUILTIN_CURATED;
    const byId = new Map();
    BUILTIN_CURATED.forEach(x => byId.set(x.id, x));
    remote.forEach(x => byId.set(x.id, Object.assign({}, byId.get(x.id) || {}, x, { fromRemote: true })));
    return [...byId.values()];
  }

  /* ---------- Detecção de Tópico a partir de Lembretes / Textos ---------- */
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
    // Documentos e impostos não têm oferta de produto físico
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

  function cleanVehicleLabel(v) {
    if (!v) return '';
    const bits = [];
    if (v.brand) bits.push(v.brand);
    if (v.model) bits.push(v.model);
    if (v.year) bits.push(String(v.year));
    return bits.join(' ').trim() || v.name || '';
  }

  function shortEngineLabel(v, s) {
    const raw = (s && s.engine) || '';
    if (!raw) return '';
    // Ex: "1.0 Turbo Flex (116 cv)" -> "1.0 Turbo"
    return raw.replace(/\([^)]*\)/g, '').replace(/\b(flex|gasolina|etanol|diesel|h[íi]brido|manual|autom[áa]tico|cvt)\b/gi, '').replace(/\s+/g, ' ').trim().slice(0, 28);
  }

  function extractViscosity(visc) {
    const m = String(visc || '').toUpperCase().match(/\b\d{1,2}W[-\s]?\d{2}\b/);
    return m ? m[0].replace(/\s+/g, '-') : '';
  }

  function extractFilterCode(raw) {
    if (!raw) return '';
    // Pega primeiro código antes de " / " ou "(" para uma busca limpa
    const first = String(raw).split(/\s*\/\s*/)[0].replace(/\([^)]*\)/g, '').trim();
    return first;
  }

  /* ---------- Motor Principal: Ofertas para o Veículo + Tópico ---------- */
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

    // 1) ÓLEO & KIT DE TROCA (Nível 1 sob medida)
    if (!ev && s.oil && want('oil')) {
      const visc = extractViscosity(s.oil.viscosity) || s.oil.viscosity || '';
      const liters = s.oil.liters ? Math.ceil(Number(s.oil.liters)) : (moto ? 1 : 4);
      const rawOilFilter = s.filters && s.filters.oil;
      const oilFilter = rawOilFilter && !/tela|centr[íi]fug|sem filtro|interno/i.test(rawOilFilter) ? extractFilterCode(rawOilFilter) : '';

      if (moto) {
        dynamicItems.push({
          id: 'dyn-moto-oil-kit',
          topic: 'oil',
          store: 'ml',
          dynamic: true,
          badge: 'Para sua moto',
          brand: 'Kit troca sob medida',
          title: `Kit Troca de Óleo ${visc}${oilFilter ? ' + Filtro' : ''} — ${vehBase}`,
          subtitle: `Usa ${String(s.oil.liters || 1).replace('.', ',')} L · ${s.oil.viscosity} (${s.oil.norm || 'JASO MA2'})${oilFilter ? ' · Filtro ' + oilFilter : ''}`,
          priceHint: 'Ver opções e frete',
          query: `kit troca de oleo ${visc} ${vehBase}${yearStr}`.trim(),
        });
      } else {
        dynamicItems.push({
          id: 'dyn-car-oil-kit',
          topic: 'oil',
          store: 'ml',
          dynamic: true,
          badge: 'Kit completo',
          brand: 'Óleo + Filtros',
          title: `Kit Troca de Óleo ${visc} (${liters}L) + Filtros — ${vehBase}`,
          subtitle: `Capacidade ${String(s.oil.liters || 4).replace('.', ',')} L · ${s.oil.viscosity} (${s.oil.norm || s.oil.type})${oilFilter ? ' · Filtro ' + oilFilter : ''}`,
          priceHint: 'Economize no kit',
          query: `kit troca de oleo ${visc} filtro ${vehQuery}${yearStr}`.trim(),
        });
      }

      if (oilFilter) {
        dynamicItems.push({
          id: 'dyn-oil-filter',
          topic: 'oil',
          store: 'ml',
          dynamic: true,
          badge: 'Código exato',
          brand: 'Filtro de óleo',
          title: `Filtro de Óleo ${oilFilter} — ${vehBase}`,
          subtitle: `Compatível com ${vehQuery || vehBase} · troque junto com o óleo`,
          priceHint: 'Ver preços',
          query: `filtro de oleo ${oilFilter} ${vehBase}`.trim(),
        });
      }
    }

    // 2) FILTROS (Ar, Cabine, Combustível)
    if (want('filters')) {
      const f = s.filters || {};
      if (!ev && f.air) {
        const code = extractFilterCode(f.air);
        dynamicItems.push({
          id: 'dyn-air-filter',
          topic: 'filters',
          store: 'ml',
          dynamic: true,
          badge: 'Código exato',
          brand: 'Filtro de ar',
          title: `Filtro de Ar do Motor ${code} — ${vehBase}`,
          subtitle: `Ref.: ${f.air}`,
          priceHint: 'Ver ofertas',
          query: `filtro de ar ${code} ${vehBase}`.trim(),
        });
      }
      if (!moto && f.cabin) {
        const code = extractFilterCode(f.cabin);
        dynamicItems.push({
          id: 'dyn-cabin-filter',
          topic: 'filters',
          store: 'ml',
          dynamic: true,
          badge: 'Ar-condicionado',
          brand: 'Filtro de cabine',
          title: `Filtro de Cabine / Ar-Condicionado ${code}`,
          subtitle: `Para ${vehBase} · ar mais limpo e sem odor`,
          priceHint: 'Ver ofertas',
          query: `filtro cabine ar condicionado ${code} ${vehBase}`.trim(),
        });
      }
      if (!ev && f.fuel && !/tela|tanque|interno/i.test(f.fuel)) {
        const code = extractFilterCode(f.fuel);
        dynamicItems.push({
          id: 'dyn-fuel-filter',
          topic: 'filters',
          store: 'ml',
          dynamic: true,
          badge: 'Código exato',
          brand: 'Filtro de combustível',
          title: `Filtro de Combustível ${code} — ${vehBase}`,
          subtitle: `Ref.: ${f.fuel}`,
          priceHint: 'Ver ofertas',
          query: `filtro combustivel ${code} ${vehBase}`.trim(),
        });
      }
      if (!ev && !moto) {
        dynamicItems.push({
          id: 'dyn-filters-kit',
          topic: 'filters',
          store: 'ml',
          dynamic: true,
          badge: 'Kit revisão',
          brand: 'Kit 4 filtros',
          title: `Kit Filtros Completo (Óleo, Ar, Cabine e Combustível) — ${vehBase}`,
          subtitle: `Ideal para revisão anual do ${vehQuery || vehBase}`,
          priceHint: 'Ver kit',
          query: `kit filtros revisao ${vehQuery}${yearStr}`.trim(),
        });
      }
    }

    // 3) PNEUS (Medida exata da ficha técnica)
    if (s.tires && want('tires')) {
      if (moto && (s.tires.frontSize || s.tires.rearSize)) {
        if (s.tires.rearSize) {
          dynamicItems.push({
            id: 'dyn-moto-tire-rear',
            topic: 'tires',
            store: 'ml',
            dynamic: true,
            badge: 'Medida exata',
            brand: 'Pneu traseiro moto',
            title: `Pneu Traseiro ${s.tires.rearSize} — ${vehBase}`,
            subtitle: `Calibragem: ${s.tires.psiRear} PSI solo · ${s.tires.psiLoadedRear} PSI com garupa`,
            priceHint: 'Ver marcas',
            query: `pneu moto traseiro ${s.tires.rearSize}`.trim(),
          });
        }
        if (s.tires.frontSize) {
          dynamicItems.push({
            id: 'dyn-moto-tire-front',
            topic: 'tires',
            store: 'ml',
            dynamic: true,
            badge: 'Medida exata',
            brand: 'Pneu dianteiro moto',
            title: `Pneu Dianteiro ${s.tires.frontSize} — ${vehBase}`,
            subtitle: `Calibragem: ${s.tires.psiFront} PSI solo · ${s.tires.psiLoadedFront} PSI com garupa`,
            priceHint: 'Ver marcas',
            query: `pneu moto dianteiro ${s.tires.frontSize}`.trim(),
          });
        }
      } else if (s.tires.size) {
        const sizeClean = String(s.tires.size).split('·')[0].trim();
        dynamicItems.push({
          id: 'dyn-car-tire',
          topic: 'tires',
          store: 'ml',
          dynamic: true,
          badge: 'Medida exata',
          brand: moto ? 'Pneus moto' : 'Pneus carro',
          title: `Pneu ${sizeClean} — ${vehBase}`,
          subtitle: `Calibragem recomendada: ${s.tires.psiFront}/${s.tires.psiRear} PSI`,
          priceHint: 'Comparar marcas',
          query: `pneu ${sizeClean}`.trim(),
        });
      }
    }

    // 4) FREIOS (Pastilhas / Lonas)
    if (want('brake')) {
      dynamicItems.push({
        id: 'dyn-brake-pads',
        topic: 'brake',
        store: 'ml',
        dynamic: true,
        badge: 'Compatível',
        brand: moto ? 'Freios moto' : 'Pastilhas de freio',
        title: `Jogo de Pastilhas de Freio — ${vehBase}`,
        subtitle: `Fluido recomendado: ${(s.fluids && s.fluids.brake) || 'DOT 4'}`,
        priceHint: 'Ver ofertas',
        query: `pastilha de freio ${vehBase}${yearStr}`.trim(),
      });
    }

    // 5) CORRENTE / RELAÇÃO (Motos) ou CORREIA (Carros)
    if (moto && want('chain')) {
      dynamicItems.push({
        id: 'dyn-moto-chain-kit',
        topic: 'chain',
        store: 'ml',
        dynamic: true,
        badge: 'Transmissão',
        brand: 'Kit relação (Vaz / DID / Riffel)',
        title: `Kit Relação Completo — ${vehBase}`,
        subtitle: `Coroa, pinhão e corrente reforçada para ${vehBase}`,
        priceHint: 'Ver ofertas',
        query: `kit relacao transmissao ${vehBase}${yearStr}`.trim(),
      });
    }
    if (!moto && !ev && want('belt') && s.intervals && s.intervals.beltKm > 0) {
      dynamicItems.push({
        id: 'dyn-car-belt-kit',
        topic: 'belt',
        store: 'ml',
        dynamic: true,
        badge: 'Preventiva',
        brand: 'Kit correia + tensor',
        title: `Kit Correia Dentada / Comando — ${vehBase}`,
        subtitle: `${s.intervals.beltType} · troca prevista aos ${s.intervals.beltKm.toLocaleString('pt-BR')} km`,
        priceHint: 'Ver ofertas',
        query: `kit correia dentada tensor ${vehQuery}${yearStr}`.trim(),
      });
    }

    // 6) VELAS DE IGNIÇÃO
    if (!ev && want('spark') && s.intervals && s.intervals.sparkPlugsKm) {
      dynamicItems.push({
        id: 'dyn-spark-plugs',
        topic: 'spark',
        store: 'ml',
        dynamic: true,
        badge: 'Ignição',
        brand: 'NGK / Bosch',
        title: `${moto ? 'Vela' : 'Jogo de Velas'} de Ignição — ${vehBase}`,
        subtitle: `Troca recomendada a cada ${s.intervals.sparkPlugsKm.toLocaleString('pt-BR')} km`,
        priceHint: 'Ver ofertas',
        query: `vela de ignicao ngk ${vehQuery}${yearStr}`.trim(),
      });
    }

    // 7) BATERIA
    if (want('battery')) {
      dynamicItems.push({
        id: 'dyn-battery',
        topic: 'battery',
        store: 'ml',
        dynamic: true,
        badge: 'Partida segura',
        brand: moto ? 'Moura / Yuasa Moto' : 'Moura / Heliar',
        title: `Bateria ${moto ? 'Moto' : 'Automotiva'} — ${vehBase}`,
        subtitle: `Confira amperagem e polaridade antes da compra`,
        priceHint: 'Ver preços',
        query: `bateria ${moto ? 'moto' : 'moura'} ${vehBase}${yearStr}`.trim(),
      });
    }

    // 8) MATCH COM CATÁLOGO CURADO (Nível 2 — local + remoto)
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
    if (s.fluids && s.fluids.coolant && !/refrigerado a ar|ar\b/i.test(s.fluids.coolant)) {
      specTags.add('fluid:coolant');
    }
    if (moto && s.intervals && /corrente/i.test(String(s.intervals.beltType || '') + ' ' + String((s.transmission && s.transmission.manualSpec) || ''))) {
      specTags.add('moto:chain');
    }
    if (moto) specTags.add('moto:chain'); // lubrificante de corrente é universal para quase toda moto
    specTags.add('general:tires');
    if (!moto) specTags.add('general:wipers');
    if (ev) specTags.add('ev:charger');

    const curatedMatches = getMergedCurated().filter(item => {
      if (item.vehicleType && item.vehicleType !== 'both' && item.vehicleType !== vType) return false;
      if (t !== 'all' && item.topic !== t && !(t === 'review' && ['oil', 'brake', 'coolant', 'review'].includes(item.topic))) {
        return false;
      }
      if (!Array.isArray(item.match) || !item.match.length) return true;
      return item.match.some(tag => specTags.has(tag));
    });

    // Combina priorizando kits sob medida + curados por especificação
    const combined = [];
    const seen = new Set();
    const pushItem = it => {
      if (seen.has(it.id)) return;
      seen.add(it.id);
      const mlUrl = cfg.ml && cfg.ml.enabled ? resolveOfferUrl(it, 'ml', cfg) : '';
      const amzUrl = cfg.amazon && cfg.amazon.enabled ? resolveOfferUrl(it, 'amazon', cfg) : '';
      if (!mlUrl && !amzUrl) return;
      combined.push(Object.assign({}, it, {
        mlUrl,
        amzUrl,
        primaryStore: mlUrl ? 'ml' : 'amazon',
        primaryUrl: mlUrl || amzUrl,
      }));
    };

    // Intercala de forma inteligente: primeiro kit do veículo, depois curado exato, depois demais itens
    dynamicItems.slice(0, 2).forEach(pushItem);
    curatedMatches.forEach(pushItem);
    dynamicItems.slice(2).forEach(pushItem);

    // Resumo técnico para exibir no topo da gaveta
    const summaryBits = [];
    if (s.engine) summaryBits.push(s.engine);
    if (!ev && s.oil && (t === 'all' || t === 'oil' || t === 'review')) {
      summaryBits.push(`${String(s.oil.liters).replace('.', ',')} L · ${s.oil.viscosity}`);
    }
    if (s.tires && s.tires.size && (t === 'tires' || t === 'all')) {
      summaryBits.push(`Pneu ${s.tires.size}`);
    }
    if (s.filters && s.filters.oil && (t === 'oil' || t === 'filters')) {
      summaryBits.push(`Filtro ${extractFilterCode(s.filters.oil)}`);
    }

    return {
      topic: t,
      topicLabel: TOPIC_LABELS[t] || 'Ofertas',
      specSummary: summaryBits.join(' · '),
      items: combined.slice(0, t === 'all' ? 8 : 6),
    };
  }

  /* ---------- Registro Local de Cliques (para validar links no teste) ---------- */
  function trackClick(entry) {
    const list = readJson(STORAGE_CLICKS_KEY, []);
    list.unshift({
      at: new Date().toISOString(),
      id: entry.id || '',
      title: entry.title || '',
      store: entry.store || 'ml',
      vehicle: entry.vehicle || '',
      url: entry.url || '',
    });
    writeJson(STORAGE_CLICKS_KEY, list.slice(0, 30));
  }

  function getClickLog() {
    return readJson(STORAGE_CLICKS_KEY, []);
  }

  function clearClickLog() {
    try { localStorage.removeItem(STORAGE_CLICKS_KEY); } catch (e) {}
  }

  global.RideOffers = {
    DEFAULT_CONFIG,
    TOPIC_LABELS,
    getConfig,
    saveConfig,
    resetConfig,
    hasAffiliateTag,
    detectTopic,
    buildMlSearchUrl,
    buildAmazonSearchUrl,
    decorateMlUrl,
    syncRemote,
    getOffersForVehicle,
    trackClick,
    getClickLog,
    clearClickLog,
  };
})(window);
