/* Ride — Base de Motocicletas & Fichas Técnicas Mecânicas (Brasil · Baixa, Média e Alta Cilindrada)
 * Estrutura hierárquica FIPE: Marca -> Modelo (separado) -> Ano -> Motorização/Cilindrada (separada)
 * Estende window.RIDE_CATALOG, window.RIDE_LIBRARY e window.RIDE_VEHICLE_SPECS (100% offline).
 * Aviso: Valores de referência; confirme sempre no manual do proprietário da motocicleta.
 */
(function (global) {
  'use strict';

  const oil = (viscosity, type, norm, liters, intervalKm = 5000, intervalMonths = 6, severeKm = 3000) => ({
    viscosity, type, norm, liters, intervalKm, intervalMonths, severeKm
  });
  const tr = (manualSpec, manualLiters, autoSpec = null, autoLiters = null) => ({
    manualSpec, manualLiters, autoSpec, autoLiters
  });
  const flt = (o, a, f) => ({ oil: o, air: a, cabin: null, fuel: f });
  const tir = (frontSize, rearSize, psiFront, psiRear, psiLoadedFront, psiLoadedRear) => ({
    size: frontSize === rearSize ? frontSize : `${frontSize} · ${rearSize}`,
    frontSize,
    rearSize,
    psiFront,
    psiRear,
    psiLoadedFront,
    psiLoadedRear
  });
  const fld = (brake, coolant) => ({ brake, coolant });
  const itv = (sparkPlugsKm, beltType, beltKm, brakeFluidMonths = 24) => ({
    sparkPlugsKm, beltType, beltKm, brakeFluidMonths
  });

  const JASO_WARN = 'MOTO: Use exclusivamente óleo específico para motos com norma JASO MA / MA2 (embreagem banhada a óleo). Nunca use óleo de carro.';
  const SCOOTER_WARN = 'SCOOTER (embreagem seca / CVT): Use óleo JASO MB (ou MA2 se recomendado) e troque o óleo da transmissão final conforme o manual.';

  /* =========================================================================
   * 1. FAMÍLIAS DE MOTORES DE MOTOCICLETAS (baixa, média e alta cilindrada)
   * ========================================================================= */
  const MOTO_ENGINES = {
    /* ---------- HONDA BAIXA CILINDRADA ---------- */
    'hm-110': {
      engine: '109,1 cc OHC Monocilíndrico (Ar)',
      oil: oil('10W-30', 'Semissintético', 'JASO MA / API SL (Pro Honda)', 0.8, 4000, 6, 2000),
      transmission: tr('Compartilha óleo do motor (Câmbio 4M · Corrente 428)', null),
      filters: flt('Tela filtrante lavável (limpar a cada 12.000 km)', 'Filtro de ar seco (papel)', 'Tela na bomba / tanque'),
      fluids: fld('Tambor / DOT 4 (se disco)', 'Refrigerado a ar'),
      intervals: itv(12000, 'Corrente de comando · Relação (corrente/coroa/pinhão)', 20000, 24),
      notes: 'Usa apenas 0,8L na troca (1,0L motor aberto). Verifique o nível toda semana. ' + JASO_WARN
    },
    'hm-125-biz': {
      engine: '124,9 cc OHC Monocilíndrico (Ar)',
      oil: oil('10W-30', 'Semissintético', 'JASO MA / API SL (Pro Honda)', 0.8, 4000, 6, 2000),
      transmission: tr('Semiautomático 4M (compartilha óleo do motor · Corrente)', null),
      filters: flt('Tela filtrante lavável (limpar a cada 12.000 km)', 'Filtro de ar papel (Biz 125)', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (CBS / Disco dianteiro)', 'Refrigerado a ar'),
      intervals: itv(12000, 'Corrente de comando · Relação', 20000, 24),
      notes: 'Biz 125 usa 0,8L na troca (0,7L a 0,8L dependendo do ano). Não ultrapasse o nível máximo na vareta. ' + JASO_WARN
    },
    'hm-cg125': {
      engine: '124,7 cc OHV / OHC Monocilíndrico (Ar)',
      oil: oil('10W-30', 'Semissintético (ou 20W-50 nos modelos até 2008)', 'JASO MA / API SL', 1.0, 3000, 6, 1500),
      transmission: tr('Manual 5M (compartilha óleo do motor · Corrente 428)', null),
      filters: flt('Tela filtrante + rotor centrífugo (limpar a cada 12.000 km)', 'Filtro de ar papel / espuma', 'Tela na torneira / bomba'),
      fluids: fld('DOT 4 (se freio a disco)', 'Refrigerado a ar'),
      intervals: itv(12000, 'Varetas (OHV até 2008) / Corrente (OHC 2009+)', 20000, 24),
      notes: 'CG 125 leva 1,0L na troca. Modelos até 2008 (OHV vareta) costumam rodar bem com 20W-50 mineral; 2009+ (OHC) usam 10W-30 JASO MA.'
    },
    'hm-cg150': {
      engine: '149,2 cc OHC Monocilíndrico (Ar)',
      oil: oil('10W-30', 'Semissintético', 'JASO MA / API SL (Pro Honda)', 1.0, 3000, 6, 1500),
      transmission: tr('Manual 5M (compartilha óleo do motor · Corrente 428)', null),
      filters: flt('Tela filtrante + rotor centrífugo (limpar a cada 12.000 km)', 'Filtro de ar papel (CG 150)', 'Filtro de combustível externo / bomba'),
      fluids: fld('DOT 4', 'Refrigerado a ar'),
      intervals: itv(12000, 'Corrente de comando · Relação', 20000, 24),
      notes: 'Motor 150 Honda (CG 150 / Bros 150): 1,0L na troca. Em uso intenso (entregas), troque a cada 1.000–1.500 km. ' + JASO_WARN
    },
    'hm-cg160': {
      engine: '162,7 cc OHC Monocilíndrico FlexOne (Ar)',
      oil: oil('10W-30', 'Semissintético', 'JASO MA / API SL (Pro Honda)', 1.0, 3000, 6, 1500),
      transmission: tr('Manual 5M (compartilha óleo do motor · Corrente 428)', null),
      filters: flt('Tela filtrante + rotor centrífugo (limpar a cada 12.000 km)', 'Filtro de ar seco (CG 160 / Bros 160)', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (CBS / ABS)', 'Refrigerado a ar'),
      intervals: itv(12000, 'Corrente de comando · Relação', 20000, 24),
      notes: 'CG 160 / Bros 160: 1,0L na troca (1,2L após desmontagem). Limpe a tela e o filtro centrífugo a cada 12.000 km. Em entregas, troque a cada 1.000–1.500 km.'
    },
    'hm-190': {
      engine: '184,4 cc OHC Monocilíndrico FlexOne (Ar)',
      oil: oil('10W-30', 'Semissintético', 'JASO MA / API SL', 1.0, 4000, 6, 2000),
      transmission: tr('Manual 5M (compartilha óleo do motor · Corrente 428H)', null),
      filters: flt('Tela filtrante + rotor centrífugo (limpar a cada 12.000 km)', 'Filtro de ar seco XRE 190', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Refrigerado a ar'),
      intervals: itv(12000, 'Corrente de comando · Relação', 20000, 24),
      notes: 'XRE 190 usa 1,0L de 10W-30 JASO MA. ' + JASO_WARN
    },
    'hm-scooter-125': {
      engine: '124,9 cc OHC Monocilíndrico (Ar · CVT)',
      oil: oil('10W-30', 'Semissintético', 'JASO MB / API SL (Scooter)', 0.7, 4000, 6, 2000),
      transmission: tr(null, null, 'CVT correia + Óleo transmissão final 10W-30 JASO MB (120 ml)', 0.12),
      filters: flt('Tela filtrante lavável', 'Filtro de ar seco Elite 125', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (CBS)', 'Refrigerado a ar'),
      intervals: itv(12000, 'Correia CVT (V-Belt)', 24000, 24),
      notes: 'Elite 125 usa 0,7L no motor e 120 ml na transmissão final. ' + SCOOTER_WARN
    },
    'hm-scooter-160': {
      engine: '149 / 156,9 cc eSP+ Monocilíndrico (Líquido · CVT)',
      oil: oil('10W-30', 'Semissintético / Sintético', 'JASO MB / API SL (Scooter)', 0.8, 4000, 6, 2000),
      transmission: tr(null, null, 'CVT correia + Óleo transmissão final 10W-30 MB (120 ml)', 0.12),
      filters: flt('Tela filtrante lavável', 'Filtro de ar seco PCX / ADV', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (CBS / ABS)', 'Honda Pro Coolant Azul (50/50)'),
      intervals: itv(12000, 'Correia CVT (V-Belt)', 24000, 24),
      notes: 'PCX 150/160 e ADV 150/160: 0,8L no motor + 120 ml na caixa de engrenagens traseira. Inspecione a correia CVT aos 18.000–24.000 km. ' + SCOOTER_WARN
    },

    /* ---------- HONDA MÉDIA CILINDRADA (250–500 cc) ---------- */
    'hm-250-dohc': {
      engine: '249 cc DOHC 4V Monocilíndrico (Ar + Radiador de óleo)',
      oil: oil('10W-30', 'Semissintético (ou 20W-50 / 10W-40 JASO MA)', 'JASO MA / API SL', 1.5, 3000, 6, 2000),
      transmission: tr('Manual 6M (compartilha óleo do motor · Corrente 520)', null),
      filters: flt('Refil papel (Hiflo HF112 / Vedamotors / Fram CH6015)', 'Filtro de ar seco', 'Tela / carburador'),
      fluids: fld('DOT 4', 'Refrigerado a ar com radiador de óleo'),
      intervals: itv(12000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'CBX 250 Twister / XR 250 Tornado: 1,5L com filtro (1,4L sem filtro). Confira folga de válvulas a cada 12.000 km.'
    },
    'hm-300-dohc': {
      engine: '291,6 cc DOHC 4V Monocilíndrico Flex (Ar + Radiador de óleo)',
      oil: oil('10W-30', 'Semissintético (ou 10W-40 Sintético)', 'JASO MA / MA2', 1.5, 4000, 6, 2000),
      transmission: tr('Manual 5M (compartilha óleo do motor · Corrente 520)', null),
      filters: flt('Refil papel (Hiflo HF112 / Mann MH63/1)', 'Filtro de ar seco', 'Filtro interno na bomba'),
      fluids: fld('DOT 4', 'Refrigerado a ar com radiador de óleo'),
      intervals: itv(12000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'CB 300R / XRE 300: 1,5L com filtro. Verifique o pastilhamento (folga de válvulas) rigorosamente a cada 4.000–8.000 km para preservar o cabeçote.'
    },
    'hm-250f-ohc': {
      engine: '249,5 cc OHC 4V Monocilíndrico FlexOne (Ar + Radiador de óleo)',
      oil: oil('10W-30', 'Semissintético', 'JASO MA / API SL', 1.5, 6000, 6, 3000),
      transmission: tr('Manual 6M (compartilha óleo do motor · Corrente 520)', null),
      filters: flt('Refil papel (Hiflo HF112 / Honda 15412-KSP-910)', 'Filtro de ar seco CB Twister', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (CBS / ABS)', 'Refrigerado a ar com radiador de óleo'),
      intervals: itv(18000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'CB Twister 250F (2016–2022): 1,5L com filtro (1,4L sem filtro). ' + JASO_WARN
    },
    'hm-300f-ohc': {
      engine: '293,5 cc OHC 4V Monocilíndrico FlexOne (Ar + Radiador de óleo)',
      oil: oil('10W-30', 'Semissintético', 'JASO MA / API SL', 1.5, 6000, 6, 3000),
      transmission: tr('Manual 6M c/ embreagem assistida e deslizante · Corrente 520', null),
      filters: flt('Refil papel (Hiflo HF112 / Honda 15412-KSP-910)', 'Filtro de ar seco', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (CBS / ABS)', 'Refrigerado a ar com radiador de óleo'),
      intervals: itv(18000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'Nova família 300 OHC Honda (CB 300F Twister / Sahara 300 / XR 300L Tornado): 1,5L com filtro e embreagem deslizante. ' + JASO_WARN
    },
    'hm-falcon-400': {
      engine: '397,2 cc OHC RFVC Monocilíndrico (Ar · Cárter seco)',
      oil: oil('10W-30', 'Semissintético (ou 10W-40 / 20W-50 JASO MA)', 'JASO MA / API SL', 1.9, 3000, 6, 2000),
      transmission: tr('Manual 5M (compartilha óleo do motor · Corrente 520)', null),
      filters: flt('Refil papel (Hiflo HF112)', 'Filtro de ar seco Falcon', 'Tela / bomba'),
      fluids: fld('DOT 4', 'Refrigerado a ar'),
      intervals: itv(12000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'NX4 Falcon tem cárter seco (reservatório no chassi): 1,9L com filtro (1,8L sem). Meça o nível com motor aquecido e moto na vertical.'
    },
    'hm-500': {
      engine: '471 cc DOHC 8V Bicilíndrico (Arrefecimento Líquido)',
      oil: oil('10W-30', '100% Sintético / Semissintético', 'JASO MA / MA2 / API SN', 2.7, 6000, 12, 4000),
      transmission: tr('Manual 6M (embreagem deslizante 2019+ · Corrente 520)', null),
      filters: flt('Blindado (Hiflo HF204 / Honda 15410-MFJ-D02 / Mann MW64)', 'Filtro de ar seco família 500', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Honda Pro Coolant Azul (50/50)'),
      intervals: itv(24000, 'Corrente de comando · Relação 520', 30000, 24),
      notes: 'Família Honda 500 (CB 500F / Hornet 500 / CB 500X / NX 500 / CBR 500R): 2,7L com filtro (2,5L sem filtro). ' + JASO_WARN
    },

    /* ---------- HONDA ALTA CILINDRADA (600–1100 cc) ---------- */
    'hm-hornet-600': {
      engine: '599 cc DOHC 16V 4 Cilindros em Linha (Líquido)',
      oil: oil('10W-30', '100% Sintético (ou 10W-40 JASO MA2)', 'JASO MA2 / API SN', 2.8, 6000, 12, 4000),
      transmission: tr('Manual 6M (compartilha óleo · Corrente 525)', null),
      filters: flt('Blindado (Hiflo HF204 / K&N KN-204 / Mann MW64)', 'Filtro de ar seco CB 600F / CBR 600RR', 'Filtro interno na bomba'),
      fluids: fld('DOT 4', 'Honda Pro Coolant Azul (50/50)'),
      intervals: itv(24000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'CB 600F Hornet / CBR 600RR: 2,8L com filtro (3,1L na Hornet carburada até 2007). Use 100% sintético JASO MA2 e velas de irídio.'
    },
    'hm-650-4c': {
      engine: '649 cc DOHC 16V 4 Cilindros em Linha (Líquido)',
      oil: oil('10W-30', '100% Sintético', 'JASO MA2 / API SN (ou 10W-40 Sintético)', 2.7, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF204 / K&N KN-204 / Mann MW64)', 'Filtro de ar seco CB/CBR 650', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Honda Pro Coolant Azul (50/50)'),
      intervals: itv(24000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'CB 650F / CB 650R / CBR 650F / CBR 650R: 2,7L com filtro (3,0L na troca completa). ' + JASO_WARN
    },
    'hm-nc750': {
      engine: '745 cc OHC 8V Bicilíndrico (Líquido)',
      oil: oil('10W-30', '100% Sintético', 'JASO MA / MA2 / API SN', 3.4, 12000, 12, 6000),
      transmission: tr('Manual 6M · Corrente 520', null, 'DCT 6M (dupla embreagem banhada — usa 2º filtro refil HF117)', 3.4),
      filters: flt('Hiflo HF204 (+ HF117 extra na versão DCT)', 'Filtro de ar seco NC 750X / X-ADV', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Honda Pro Coolant Azul (50/50)'),
      intervals: itv(24000, 'Corrente de comando · Relação 520', 30000, 24),
      notes: 'NC 750X / X-ADV: 3,4L com filtro (3,2L na MT). Atenção: versões DCT possuem um segundo filtro de óleo exclusivo da embreagem (HF117)!'
    },
    'hm-transalp-750': {
      engine: '755 cc OHC Unicam 8V Bicilíndrico (Líquido)',
      oil: oil('10W-30', '100% Sintético', 'JASO MA2 / API SN', 3.4, 12000, 12, 6000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 520', null),
      filters: flt('Blindado (Hiflo HF204 / Honda 15410-MFJ-D02)', 'Filtro de ar seco XL 750', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Honda Pro Coolant Azul (50/50)'),
      intervals: itv(24000, 'Corrente de comando · Relação 520', 30000, 24),
      notes: 'XL 750 Transalp: 3,4L com filtro de 10W-30 100% sintético JASO MA2.'
    },
    'hm-1000-4c': {
      engine: '998 / 999 cc DOHC 16V 4 Cilindros em Linha (Líquido)',
      oil: oil('10W-30', '100% Sintético (ou 10W-40 Sintético)', 'JASO MA2 / API SN', 3.0, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 530 / 525', null),
      filters: flt('Blindado (Hiflo HF204 / K&N KN-204 / Mann MW64)', 'Filtro de ar esportivo / seco', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Honda Pro Coolant Azul (50/50)'),
      intervals: itv(24000, 'Corrente de comando · Relação 525/530', 30000, 24),
      notes: 'CB 1000R / CBR 1000RR Fireblade: 3,0L com filtro (3,3L na CBR 1000RR-R). Em uso esportivo/track-day, use 10W-40 100% sintético éster.'
    },
    'hm-africa-1100': {
      engine: '1.084 cc OHC Unicam 8V Bicilíndrico (Líquido)',
      oil: oil('10W-30', '100% Sintético', 'JASO MA2 / API SN', 4.0, 12000, 12, 6000),
      transmission: tr('Manual 6M · Corrente 525', null, 'DCT 6M (dupla embreagem — usa 2º filtro refil HF117)', 4.2),
      filters: flt('Hiflo HF204 (+ HF117 extra na versão DCT)', 'Filtro de ar duplo Africa Twin', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Honda Pro Coolant Azul (50/50)'),
      intervals: itv(24000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'CRF 1000L / 1100L Africa Twin: 4,0L (MT) ou 4,2L (DCT) com filtro. Versões DCT exigem troca do filtro da embreagem (HF117).'
    },
    'hm-shadow-750': {
      engine: '745 cc V2 6V (Líquido · Eixo Cardã)',
      oil: oil('10W-30', 'Semissintético (ou 10W-40 JASO MA)', 'JASO MA / API SL', 2.4, 6000, 12, 4000),
      transmission: tr('Manual 5M · Transmissão final por Eixo Cardã (SAE 80W-90 GL-5: 160 ml)', 0.16),
      filters: flt('Blindado (Hiflo HF204 / Mann MW64)', 'Filtro de ar seco Shadow', 'Filtro externo / bomba'),
      fluids: fld('DOT 4', 'Honda Pro Coolant Azul (50/50)'),
      intervals: itv(18000, 'Eixo Cardã (sem corrente de relação)', null, 24),
      notes: 'Shadow 750: 2,4L com filtro (Shadow 600 usa 2,25L e corrente). Troque o óleo do eixo cardã (160 ml 80W-90 GL-5) a cada 24.000 km.'
    },

    /* ---------- YAMAHA ---------- */
    'ym-125-150': {
      engine: '125 / 149 cc SOHC Monocilíndrico BlueFlex (Ar)',
      oil: oil('10W-40', 'Semissintético (ou 20W-50 Yamalube nos até 2015)', 'JASO MA2 / API SL (Yamalube)', 1.0, 5000, 6, 2500),
      transmission: tr('Manual 5M (compartilha óleo do motor · Corrente 428)', null),
      filters: flt('Refil papel (Hiflo HF141 / Vedamotors — Factor/Fazer 150/FZ15/Crosser)', 'Filtro de ar seco', 'Filtro interno na bomba'),
      fluids: fld('DOT 4', 'Refrigerado a ar'),
      intervals: itv(10000, 'Corrente de comando · Relação 428', 20000, 24),
      notes: 'Yamaha 125/150 (Factor / Fazer 150 / FZ15 / Crosser): 1,0L com filtro (0,95L sem filtro). Em uso severo/entregas, troque a cada 2.000–2.500 km.'
    },
    'ym-scooter-125': {
      engine: '125 cc SOHC Blue Core (Ar · CVT)',
      oil: oil('10W-40', 'Semissintético (Yamalube Scooter)', 'JASO MB / API SL', 0.8, 5000, 6, 2500),
      transmission: tr(null, null, 'CVT correia + Óleo transmissão final SAE 10W-40 / 80W-90 (100 ml)', 0.1),
      filters: flt('Tela filtrante lavável', 'Filtro de ar seco Neo / Fluo', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (UBS / ABS)', 'Refrigerado a ar'),
      intervals: itv(10000, 'Correia CVT (V-Belt)', 25000, 24),
      notes: 'Neo 125 / Fluo 125: 0,8L no motor + 100 ml na transmissão final. ' + SCOOTER_WARN
    },
    'ym-nmax-160': {
      engine: '155 cc SOHC 4V VVA (Líquido · CVT)',
      oil: oil('10W-40', 'Semissintético / Sintético (Yamalube Scooter)', 'JASO MB / API SL', 0.9, 5000, 6, 2500),
      transmission: tr(null, null, 'CVT correia + Óleo transmissão final (100–150 ml)', 0.15),
      filters: flt('Tela filtrante lavável', 'Filtro de ar seco NMAX 160', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(10000, 'Correia CVT (V-Belt)', 25000, 24),
      notes: 'NMAX 160: 0,9L no motor e 150 ml (100 ml nos 2021+) na transmissão final. ' + SCOOTER_WARN
    },
    'ym-xmax-250': {
      engine: '250 cc SOHC 4V (Líquido · CVT)',
      oil: oil('10W-40', '100% Sintético / Semissintético', 'JASO MB / API SL', 1.5, 5000, 6, 3000),
      transmission: tr(null, null, 'CVT correia + Óleo transmissão final (200 ml)', 0.2),
      filters: flt('Tela filtrante + refil (ver manual)', 'Filtro de ar XMAX 250', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(10000, 'Correia CVT (V-Belt)', 20000, 24),
      notes: 'XMAX 250: 1,5L no motor + 200 ml na transmissão final. ' + SCOOTER_WARN
    },
    'ym-r15': {
      engine: '155 cc SOHC 4V VVA (Líquido)',
      oil: oil('10W-40', '100% Sintético (Yamalube)', 'JASO MA2 / API SN', 0.95, 5000, 6, 3000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 428', null),
      filters: flt('Refil papel (Hiflo HF141)', 'Filtro de ar seco R15', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(10000, 'Corrente de comando · Relação 428', 20000, 24),
      notes: 'Yamaha R15 (155 cc VVA): 0,95L com filtro (0,85L sem filtro). ' + JASO_WARN
    },
    'ym-250': {
      engine: '249 cc SOHC 2V Monocilíndrico (Ar + Radiador de óleo)',
      oil: oil('10W-40', 'Semissintético (ou 20W-50 nos até 2017)', 'JASO MA2 / API SL', 1.45, 5000, 6, 3000),
      transmission: tr('Manual 5M (compartilha óleo · Corrente 428)', null),
      filters: flt('Refil papel (Hiflo HF141 / Vedamotors)', 'Filtro de ar seco Fazer/Lander/Ténéré 250', 'Filtro interno na bomba'),
      fluids: fld('DOT 4', 'Refrigerado a ar com radiador de óleo'),
      intervals: itv(15000, 'Corrente de comando · Relação 428', 25000, 24),
      notes: 'Fazer 250 / FZ25 / Lander 250 / Ténéré 250: 1,45L com filtro (1,35L sem filtro). Motor extremamente durável. ' + JASO_WARN
    },
    'ym-321': {
      engine: '321 cc DOHC 8V Bicilíndrico (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN (Yamalube)', 2.1, 5000, 6, 3500),
      transmission: tr('Manual 6M (compartilha óleo · Corrente 520)', null),
      filters: flt('Blindado (Hiflo HF204 / Yamaha 5GH-13440)', 'Filtro de ar seco R3 / MT-03', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(20000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'MT-03 / YZF-R3 (321 cc): 2,1L com filtro (1,8L sem filtro). Motor de alto giro: use 10W-40 100% sintético JASO MA2.'
    },
    'ym-xt660': {
      engine: '660 cc SOHC 4V Monocilíndrico (Líquido · Cárter seco)',
      oil: oil('10W-40', 'Semissintético / Sintético (ou 20W-50)', 'JASO MA2 / API SL', 2.6, 5000, 6, 3000),
      transmission: tr('Manual 5M · Corrente 520', null),
      filters: flt('Refil papel (Hiflo HF145)', 'Filtro de ar seco XT 660R', 'Filtro interno na bomba'),
      fluids: fld('DOT 4', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(20000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'XT 660R tem cárter seco (dreno no quadro + dreno no motor): 2,6L com filtro (2,5L sem). Faça sangria ao trocar o óleo!'
    },
    'ym-xj6': {
      engine: '600 cc DOHC 16V 4 Cilindros em Linha (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 2.8, 5000, 12, 4000),
      transmission: tr('Manual 6M · Corrente 520', null),
      filters: flt('Blindado (Hiflo HF204 / Mann MW64)', 'Filtro de ar seco XJ6', 'Filtro interno na bomba'),
      fluids: fld('DOT 4', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(20000, 'Corrente de comando · Relação 520', 30000, 24),
      notes: 'XJ6 N / F: 2,8L com filtro (2,5L sem filtro) de 10W-40 100% sintético JASO MA2.'
    },
    'ym-cp2': {
      engine: '689 cc DOHC 8V Bicilíndrico CP2 Crossplane (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 2.7, 10000, 12, 5000),
      transmission: tr('Manual 6M · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF204 / K&N KN-204 / Mann MW64)', 'Filtro de ar seco MT-07 / Ténéré 700', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(20000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'Motor CP2 (MT-07 / Ténéré 700): 2,7L com filtro (2,4L sem filtro). ' + JASO_WARN
    },
    'ym-cp3': {
      engine: '847 / 890 cc DOHC 12V 3 Cilindros CP3 (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 2.7, 10000, 12, 5000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF204 / K&N KN-204)', 'Filtro de ar seco MT-09 / Tracer 900', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(20000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'Motor CP3 3 cilindros (MT-09 / Tracer 900): 2,7L com filtro (3,2L na CP3 890 cc 2022+). ' + JASO_WARN
    },
    'ym-r1': {
      engine: '998 cc DOHC 16V 4 Cilindros Crossplane CP4 (Líquido)',
      oil: oil('10W-40', '100% Sintético (Éster recomendado)', 'JASO MA2 / API SN', 4.1, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525/530', null),
      filters: flt('Blindado (Hiflo HF204 / K&N KN-204)', 'Filtro de ar esportivo YZF-R1', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(20000, 'Corrente de comando · Relação 525/530', 25000, 24),
      notes: 'YZF-R1 Crossplane: 4,1L com filtro (3,9L sem filtro). Use óleo 100% sintético 10W-40 JASO MA2.'
    },
    'ym-xt1200': {
      engine: '1.199 cc DOHC 8V Bicilíndrico (Líquido · Cardã)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 3.4, 10000, 12, 5000),
      transmission: tr('Manual 6M · Eixo Cardã (SAE 80W-90 GL-5: 200 ml)', 0.2),
      filters: flt('Blindado (Hiflo HF204)', 'Filtro de ar seco Super Ténéré', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Yamacool Aditivo Orgânico (50/50)'),
      intervals: itv(20000, 'Eixo Cardã (sem corrente de relação)', null, 24),
      notes: 'Super Ténéré 1200 tem cárter seco (2 parafusos de dreno): 3,4L com filtro. Troque o óleo do cardã (200 ml) a cada 20.000 km.'
    },

    /* ---------- KAWASAKI ---------- */
    'kw-300': {
      engine: '296 cc DOHC 8V Bicilíndrico (Líquido)',
      oil: oil('10W-40', '100% Sintético / Semissintético', 'JASO MA2 / API SN', 2.2, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 520', null),
      filters: flt('Blindado (Hiflo HF303 / K&N KN-303)', 'Filtro de ar seco Ninja/Z/Versys 300', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'Família Kawasaki 300 (Ninja 300 / Z300 / Versys-X 300): 2,2L com filtro (2,0L sem filtro). ' + JASO_WARN
    },
    'kw-400-500': {
      engine: '399 / 451 cc DOHC 8V Bicilíndrico (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 2.0, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem assistida e deslizante · Corrente 520', null),
      filters: flt('Blindado (Hiflo HF303 / K&N KN-303)', 'Filtro de ar seco Ninja/Z 400-500', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'Ninja 400 / Z400 / Ninja 500 / Z500: 2,0L com filtro (1,6L sem filtro). ' + JASO_WARN
    },
    'kw-650': {
      engine: '649 cc DOHC 8V Bicilíndrico (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 1.8, 6000, 12, 4000),
      transmission: tr('Manual 6M · Corrente 520', null),
      filters: flt('Blindado (Hiflo HF303 / K&N KN-303)', 'Filtro de ar seco família 650', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 520', 30000, 24),
      notes: 'Família Kawasaki 650 (Ninja 650 / Z650 / ER-6n / Versys 650 / Vulcan S): 1,8L com filtro (2,0L na ER-6n/Versys antiga).'
    },
    'kw-zx4r': {
      engine: '399 cc DOHC 16V 4 Cilindros em Linha (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 2.4, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ quickshifter e deslizante · Corrente 520', null),
      filters: flt('Blindado (Hiflo HF303)', 'Filtro de ar seco ZX-4R', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'Ninja ZX-4R 4 cilindros (gira até 16.000 rpm): 2,4L de 10W-40 100% sintético JASO MA2.'
    },
    'kw-zx6r': {
      engine: '636 cc DOHC 16V 4 Cilindros em Linha (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 3.4, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 520', null),
      filters: flt('Blindado (Hiflo HF303 / K&N KN-303)', 'Filtro de ar seco ZX-6R', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'Ninja ZX-6R 636: 3,4L com filtro de 10W-40 100% sintético JASO MA2.'
    },
    'kw-z900-1000': {
      engine: '748 / 806 / 948 / 1.043 cc DOHC 16V 4 Cilindros (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 3.8, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF303 / K&N KN-303)', 'Filtro de ar seco Z/Versys', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'Família Kawasaki 4 cil. (Z750 / Z800 / Z900 / Z1000 / Versys 1000 / ZX-10R): 3,8L com filtro (3,6L na Z750/Z800; 3,7L na ZX-10R).'
    },

    /* ---------- SUZUKI & HAOJUE ---------- */
    'sz-moto-125-160': {
      engine: '125 / 150 / 162 cc OHC Monocilíndrico (Ar)',
      oil: oil('10W-40', 'Semissintético (ou 20W-50 na Intruder/Yes antiga)', 'JASO MA2 / API SL', 1.0, 3000, 6, 2000),
      transmission: tr('Manual 5M · Corrente 428', null),
      filters: flt('Refil papel (Hiflo HF131 / Vedamotors)', 'Filtro de ar espuma / papel', 'Tela / bomba'),
      fluids: fld('DOT 4', 'Refrigerado a ar'),
      intervals: itv(10000, 'Corrente de comando · Relação 428', 20000, 24),
      notes: 'Suzuki Intruder / Yes 125 e Haojue DK 150/160 / DR 160 / Chopper / NK 150: 1,0L com filtro (0,95L sem filtro). ' + JASO_WARN
    },
    'sz-burgman-125': {
      engine: '125 cc OHC Monocilíndrico (Ar · CVT)',
      oil: oil('10W-40', 'Semissintético', 'JASO MB / API SL', 0.9, 3000, 6, 2000),
      transmission: tr(null, null, 'CVT correia + Óleo transmissão final SAE 80W-90 (100 ml)', 0.1),
      filters: flt('Refil papel (Hiflo HF131)', 'Filtro de ar Burgman 125', 'Tela / bomba'),
      fluids: fld('DOT 4', 'Refrigerado a ar'),
      intervals: itv(10000, 'Correia CVT (V-Belt)', 20000, 24),
      notes: 'Burgman 125: 0,9L no motor + 100 ml na transmissão final. ' + SCOOTER_WARN
    },
    'sz-vstrom-650': {
      engine: '645 cc DOHC 8V V2 90° (Líquido)',
      oil: oil('10W-40', '100% Sintético / Semissintético', 'JASO MA2 / API SN', 2.7, 6000, 12, 4000),
      transmission: tr('Manual 6M · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF138 / K&N KN-138)', 'Filtro de ar seco V-Strom 650', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'V-Strom 650 (motor V2 consagrado): 2,7L com filtro (2,4L sem filtro). ' + JASO_WARN
    },
    'sz-800': {
      engine: '776 cc DOHC 8V Bicilíndrico Paralelo (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 3.4, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ quickshifter bidirecional · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF138 / Suzuki 16510-07J00)', 'Filtro de ar seco família 800', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'GSX-8S / GSX-8R / V-Strom 800DE: 3,4L com filtro de 10W-40 100% sintético JASO MA2.'
    },
    'sz-srad-4c': {
      engine: '749 / 999 cc DOHC 16V 4 Cilindros em Linha (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 3.4, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF138 / K&N KN-138)', 'Filtro de ar esportivo / seco', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'GSX-S750 / GSX-S1000 / SRAD 750 e 1000 / Bandit: 3,4L com filtro (3,2L na GSX-S1000; 3,5L na Bandit 650/1250).'
    },
    'sz-vstrom-1050': {
      engine: '1.037 cc DOHC 8V V2 90° (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 3.1, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF138)', 'Filtro de ar seco V-Strom 1050', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'V-Strom 1000 / 1050: 3,1L com filtro (2,7L sem filtro) de 10W-40 100% sintético JASO MA2.'
    },
    'sz-hayabusa': {
      engine: '1.340 cc DOHC 16V 4 Cilindros em Linha (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 3.4, 6000, 12, 4000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 530', null),
      filters: flt('Blindado (Hiflo HF138 / K&N KN-138)', 'Filtro de ar seco Hayabusa', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico Etilenoglicol (50/50)'),
      intervals: itv(12000, 'Corrente de comando · Relação 530', 30000, 24),
      notes: 'GSX1300R Hayabusa: 3,4L com filtro de 10W-40 100% sintético JASO MA2. Pneus de índice (W) de alta velocidade.'
    },

    /* ---------- BMW MOTORRAD ---------- */
    'bmw-g310': {
      engine: '313 cc DOHC 4V Monocilíndrico (Líquido)',
      oil: oil('15W-50', '100% Sintético', 'JASO MA2 / API SN (BMW Advantec Pro)', 1.65, 10000, 12, 5000),
      transmission: tr('Manual 6M · Corrente 520', null),
      filters: flt('Blindado (Hiflo HF164 / Mahle OC619)', 'Filtro de ar seco G 310', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico BMW 50/50'),
      intervals: itv(20000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'BMW G 310 R / G 310 GS: exige 15W-50 JASO MA2 (1,65L com filtro).'
    },
    'bmw-f-twin': {
      engine: '798 / 853 / 895 cc DOHC 8V Bicilíndrico (Líquido)',
      oil: oil('15W-50', '100% Sintético (5W-40 nos F 850/900)', 'JASO MA2 / API SN (Advantec)', 3.0, 10000, 12, 6000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF160 / Mahle OC619)', 'Filtro de ar seco F-GS / F-R', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 LV (ABS Pro)', 'Aditivo Orgânico BMW 50/50'),
      intervals: itv(20000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'F 800 GS antiga (Rotax): 2,9L de 15W-50; F 750 / F 850 / F 900 GS e F 900 R: 3,0L de 5W-40 JASO MA2 (Advantec Ultimate).'
    },
    'bmw-boxer-gs': {
      engine: '1.170 / 1.254 / 1.300 cc Boxer 2 Cilindros (Líquido · Eixo Cardã)',
      oil: oil('5W-40', '100% Sintético', 'JASO MA2 / API SN (BMW Advantec Ultimate)', 4.0, 10000, 12, 6000),
      transmission: tr('Manual 6M · Eixo Cardã (SAE 70W-80 / 75W-90 GL-5: 180 ml)', 0.18),
      filters: flt('Blindado (Hiflo HF160 / Mahle OC619)', 'Filtro de ar seco R 1200 / 1250 / 1300 GS', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 LV (ABS Pro)', 'Aditivo Orgânico BMW 50/50'),
      intervals: itv(20000, 'Eixo Cardã (troca de óleo a cada 20.000 km)', null, 24),
      notes: 'R 1200 GS LC / R 1250 GS / R 1300 GS: 4,0L de 5W-40 JASO MA2 (Advantec Ultimate) e 180 ml de óleo no cardã a cada 20.000 km.'
    },
    'bmw-s1000': {
      engine: '999 cc DOHC 16V 4 Cilindros em Linha (Líquido)',
      oil: oil('5W-40', '100% Sintético', 'JASO MA2 / API SN (BMW Advantec Ultimate)', 4.0, 10000, 12, 5000),
      transmission: tr('Manual 6M c/ Shift Assist Pro · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF160 / Mahle OC619)', 'Filtro de ar esportivo S 1000', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 LV (ABS Pro)', 'Aditivo Orgânico BMW 50/50'),
      intervals: itv(30000, 'Corrente de comando · Relação 525', 25000, 24),
      notes: 'S 1000 RR / S 1000 R / S 1000 XR: 4,0L com filtro (3,8L sem) de 5W-40 100% sintético JASO MA2.'
    },

    /* ---------- TRIUMPH ---------- */
    'tr-400': {
      engine: '398 cc DOHC 4V Monocilíndrico (Líquido)',
      oil: oil('10W-50', '100% Sintético', 'JASO MA2 / API SN', 2.0, 16000, 12, 8000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 520', null),
      filters: flt('Refil papel (Triumph / Bajaj 400)', 'Filtro de ar seco 400', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(16000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'Speed 400 / Scrambler 400 X: 2,0L com filtro de 10W-50 100% sintético JASO MA2.'
    },
    'tr-660-765': {
      engine: '660 / 675 / 765 cc DOHC 12V 3 Cilindros (Líquido)',
      oil: oil('10W-40', '100% Sintético (ou 10W-50)', 'JASO MA2 / API SN', 3.2, 10000, 12, 5000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF204 / K&N KN-204)', 'Filtro de ar seco Trident / Street Triple', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(20000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'Trident 660 / Tiger Sport 660 / Street Triple 675 e 765: 3,2L (3,0L na 765) de 10W-40 ou 10W-50 100% sintético JASO MA2.'
    },
    'tr-tiger-800-900': {
      engine: '800 / 888 cc DOHC 12V 3 Cilindros (Líquido)',
      oil: oil('10W-40', '100% Sintético (ou 10W-50)', 'JASO MA2 / API SN', 3.2, 10000, 12, 5000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF204 / K&N KN-204)', 'Filtro de ar seco Tiger 800/900', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(20000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'Tiger 800 (3,6L) / Tiger 900 (3,2L): óleo 100% sintético 10W-40 ou 10W-50 JASO MA2.'
    },
    'tr-tiger-1200': {
      engine: '1.160 / 1.215 cc DOHC 12V 3 Cilindros (Líquido · Cardã)',
      oil: oil('10W-40', '100% Sintético (ou 10W-50)', 'JASO MA2 / API SN', 3.8, 16000, 12, 8000),
      transmission: tr('Manual 6M · Eixo Cardã (SAE 75W-90 GL-5: 170 ml)', 0.17),
      filters: flt('Blindado (Hiflo HF204)', 'Filtro de ar seco Tiger 1200', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(32000, 'Eixo Cardã (sem corrente de relação)', null, 24),
      notes: 'Tiger 1200: 3,8L com filtro (4,0L na Explorer até 2021) + 170 ml de óleo sintético 75W-90 GL-5 no cardã.'
    },
    'tr-bonneville': {
      engine: '900 / 1.200 cc SOHC 8V Bicilíndrico (Líquido)',
      oil: oil('10W-40', '100% Sintético (ou 10W-50)', 'JASO MA2 / API SN', 3.4, 16000, 12, 8000),
      transmission: tr('Manual 5M / 6M · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF204)', 'Filtro de ar seco Bonneville', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(16000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'Bonneville T100 / T120: 3,4L (3,8L na T120) de 10W-40 / 10W-50 JASO MA2.'
    },

    /* ---------- ROYAL ENFIELD ---------- */
    're-350': {
      engine: '349 cc SOHC Monocilíndrico Série J (Ar + Óleo)',
      oil: oil('15W-50', 'Semissintético / Sintético', 'JASO MA2 / API SL', 1.7, 5000, 6, 3000),
      transmission: tr('Manual 5M · Corrente 520', null),
      filters: flt('Refil papel Royal Enfield Série J (Hiflo HF112 / OEM 575139)', 'Filtro de ar seco Série J', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Refrigerado a ar/óleo'),
      intervals: itv(10000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'Meteor 350 / Classic 350 / Hunter 350 (motor Série J): 1,7L na troca com filtro (2,2L motor seco) de 15W-50 JASO MA2.'
    },
    're-411': {
      engine: '411 cc SOHC Monocilíndrico (Ar + Radiador de óleo)',
      oil: oil('15W-50', 'Semissintético / Sintético', 'JASO MA2 / API SL', 2.0, 5000, 6, 3000),
      transmission: tr('Manual 5M · Corrente 525', null),
      filters: flt('Refil papel (Hiflo HF112 / OEM)', 'Filtro de ar seco Himalayan 411', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Refrigerado a ar com radiador de óleo'),
      intervals: itv(10000, 'Corrente de comando · Relação 525', 25000, 24),
      notes: 'Himalayan 411: 2,0L com filtro de 15W-50 JASO MA2. Verifique nível de óleo com frequência em viagens.'
    },
    're-450': {
      engine: '452 cc DOHC 4V Sherpa Monocilíndrico (Líquido)',
      oil: oil('10W-40', '100% Sintético', 'JASO MA2 / API SN', 2.1, 10000, 12, 5000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Refil papel Sherpa 450 (OEM)', 'Filtro de ar seco Himalayan 450', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(10000, 'Corrente de comando · Relação 525', 25000, 24),
      notes: 'Nova Himalayan 450 (motor Sherpa líquido): 2,1L de 10W-40 100% sintético JASO MA2.'
    },
    're-650': {
      engine: '648 cc SOHC 8V Bicilíndrico Paralelo (Ar + Radiador de óleo)',
      oil: oil('10W-50', '100% Sintético', 'JASO MA2 / API SN', 3.1, 10000, 12, 5000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado (Hiflo HF204 / OEM 575139)', 'Filtro de ar seco 650 Twin', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Refrigerado a ar com radiador de óleo'),
      intervals: itv(10000, 'Corrente de comando · Relação 525', 30000, 24),
      notes: 'Interceptor 650 / Continental GT 650 / Super Meteor 650 / Shotgun 650: 3,1L com filtro de 10W-50 100% sintético JASO MA2.'
    },

    /* ---------- BAJAJ & KTM ---------- */
    'bj-160-200': {
      engine: '160 / 199,5 cc SOHC 4V Monocilíndrico (Óleo / Líquido)',
      oil: oil('20W-50', 'Semissintético / Sintético (10W-50 na 200)', 'JASO MA2 / API SN', 1.2, 5000, 6, 3000),
      transmission: tr('Manual 5M / 6M · Corrente 428 / 520', null),
      filters: flt('Refil papel (Bajaj / Hiflo HF155)', 'Filtro de ar seco Dominar', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Radiador de óleo (160) / Líquido 50/50 (200)'),
      intervals: itv(15000, 'Corrente de comando · Relação', 25000, 24),
      notes: 'Dominar 160 usa 1,2L (20W-50 ou 10W-40 JASO MA2); Dominar 200 usa 1,2L (10W-50 ou 20W-50 JASO MA2).'
    },
    'bj-250-400': {
      engine: '248,8 / 373,3 cc DOHC 4V Monocilíndrico (Líquido)',
      oil: oil('10W-50', '100% Sintético', 'JASO MA2 / API SN', 1.7, 5000, 6, 3500),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 520', null),
      filters: flt('Refil papel (Hiflo HF155 / KTM-Bajaj)', 'Filtro de ar seco Dominar 250/400 / Duke 390', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(15000, 'Corrente de comando · Relação 520', 25000, 24),
      notes: 'Dominar 250 / Dominar 400 / KTM Duke 390 / 390 Adventure: exige 10W-50 (ou 15W-50) 100% sintético JASO MA2 (1,7L com filtro).'
    },

    /* ---------- DAFRA / SHINERAY ---------- */
    'df-190-300': {
      engine: '183 / 278 cc SOHC 4V Monocilíndrico (Líquido)',
      oil: oil('10W-40', 'Semissintético / Sintético', 'JASO MA2 / API SN', 1.2, 3000, 6, 2000),
      transmission: tr('Manual 6M · Corrente 428 / 520', null),
      filters: flt('Tela filtrante / refil (ver modelo)', 'Filtro de ar seco NH / Apache', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (CBS / ABS)', 'Aditivo Orgânico 50/50 (Líquido)'),
      intervals: itv(12000, 'Corrente de comando · Relação', 20000, 24),
      notes: 'Dafra NH 190 (1,0L), Apache 200 (1,2L), NH 300 (1,4L): use óleo JASO MA2 para motos.'
    },
    'df-scooter-300': {
      engine: '263 / 278 cc SOHC 4V (Líquido · CVT)',
      oil: oil('10W-40', 'Semissintético / Sintético', 'JASO MB / API SL', 1.2, 3000, 6, 2000),
      transmission: tr(null, null, 'CVT correia + Óleo transmissão final SAE 85W-140 (180 ml)', 0.18),
      filters: flt('Tela filtrante lavável', 'Filtro de ar seco Citycom / Cruisym', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS / CBS)', 'Aditivo Orgânico 50/50'),
      intervals: itv(12000, 'Correia CVT (V-Belt)', 18000, 24),
      notes: 'Citycom 300i / Cruisym 300: 1,2L no motor + 180 ml na caixa de redução traseira. ' + SCOOTER_WARN
    },
    'sh-125-175': {
      engine: '123 / 173 cc OHC Monocilíndrico (Ar)',
      oil: oil('20W-50', 'Mineral (ou 10W-40 Semissintético)', 'JASO MA / API SL', 1.0, 2000, 6, 1500),
      transmission: tr('Manual 4M / 5M · Corrente 428', null),
      filters: flt('Tela filtrante lavável', 'Filtro de ar espuma / papel', 'Filtro linha / bomba'),
      fluids: fld('DOT 4 (se disco)', 'Refrigerado a ar'),
      intervals: itv(10000, 'Corrente de comando · Relação 428', 15000, 24),
      notes: 'Shineray Worker 125 / Jet 125 / SHI 175: 1,0L (0,9L nas 125). Trocas curtas (1.500–2.000 km) garantem longa vida ao motor.'
    },

    /* ---------- DUCATI ---------- */
    'dc-v2-desmo': {
      engine: '803 / 937 / 955 cc L-Twin Desmodrômico (Ar ou Líquido)',
      oil: oil('15W-50', '100% Sintético (Shell Advance Ultra)', 'JASO MA2 / API SN', 3.4, 12000, 12, 6000),
      transmission: tr('Manual 6M c/ embreagem deslizante · Corrente 525', null),
      filters: flt('Blindado / Refil (Hiflo HF153 ou HF159)', 'Filtro de ar seco Ducati', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS Cornering)', 'Aditivo Orgânico Ducati / Ar (Scrambler)'),
      intervals: itv(24000, 'Correias dentadas Desmo (Scrambler/Monster) ou Corrente (V2)', 30000, 24),
      notes: 'Ducati L-Twin (Scrambler 800 / Monster 937 / Multistrada V2 / Panigale V2): exige 15W-50 100% sintético (3,4L). Atenção à revisão Desmo (30.000 km).'
    },
    'dc-v4': {
      engine: '1.103 / 1.158 cc V4 90° (Líquido)',
      oil: oil('15W-50', '100% Sintético (Shell Advance Ducati)', 'JASO MA2 / API SN', 3.4, 12000, 12, 6000),
      transmission: tr('Manual 6M c/ DQS quickshifter · Corrente 525', null),
      filters: flt('Refil papel (Ducati 44440312B / Hiflo HF159)', 'Filtro de ar esportivo V4', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS Cornering)', 'Aditivo Orgânico Ducati 50/50'),
      intervals: itv(24000, 'Corrente/engrenagens (Desmo aos 24k / V4 Granturismo válvulas aos 60k)', 60000, 24),
      notes: 'Panigale V4 / Multistrada V4 / Diavel V4: 3,4L (3,6L na Multistrada V4) de 15W-50 100% sintético JASO MA2.'
    },

    /* ---------- HARLEY-DAVIDSON ---------- */
    'hd-evo': {
      engine: '883 / 1.202 cc V-Twin Evolution 45° (Ar · Correia Dentada)',
      oil: oil('20W-50', '100% Sintético (SYN3 / V-Twin)', 'API SN / JASO MA2 (ou HD 360)', 2.6, 8000, 12, 5000),
      transmission: tr('Primária + Câmbio 5M (Formula+ / 20W-50: 0,95L) · Transmissão final por Correia', 0.95),
      filters: flt('Blindado (Hiflo HF170B / K&N KN-170)', 'Filtro de ar Sportster', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Refrigerado a ar'),
      intervals: itv(32000, 'Correia dentada traseira (final drive)', 100000, 24),
      notes: 'Sportster 883 / Forty-Eight 1200: 2 cárteres separados! 2,6L no motor (20W-50) + 0,95L na primária/câmbio.'
    },
    'hd-m8': {
      engine: '1.745 / 1.868 / 1.923 cc V-Twin Milwaukee-Eight (Ar/Óleo · Correia)',
      oil: oil('20W-50', '100% Sintético (SYN3 / V-Twin)', 'API SN / HD SYN3', 4.7, 8000, 12, 5000),
      transmission: tr('3 óleos separados: Câmbio 6M (0,83L) + Primária (1,0L) · Correia final', 1.83),
      filters: flt('Blindado (Hiflo HF171B / K&N KN-171)', 'Filtro de ar Milwaukee-Eight', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Refrigerado a ar/óleo (ou Twin-Cooled)'),
      intervals: itv(48000, 'Correia dentada traseira (final drive)', 100000, 24),
      notes: 'Harley Milwaukee-Eight (Fat Boy / Fat Bob / Heritage / Street Glide / Road Glide): 3 reservatórios independentes (4,7L motor + 0,83L câmbio + 1,0L primária).'
    },
    'hd-revmax': {
      engine: '975 / 1.252 cc V-Twin Revolution Max 60° (Líquido)',
      oil: oil('15W-50', '100% Sintético (HD SYN3)', 'JASO MA2 / API SN', 4.5, 8000, 12, 5000),
      transmission: tr('Manual 6M (compartilha óleo do motor · Corrente / Correia)', null),
      filters: flt('Blindado (HD 62700280 / Hiflo HF177)', 'Filtro de ar seco Revolution Max', 'Filtro interno na bomba'),
      fluids: fld('DOT 4 (ABS)', 'Aditivo Orgânico HD Extended Life 50/50'),
      intervals: itv(32000, 'Corrente de comando · Corrente (Pan America) / Correia (Sportster S)', 30000, 24),
      notes: 'Pan America 1250 / Sportster S / Nightster: cárter unificado de 4,5L (15W-50 sintético).'
    }
  };

  /* =========================================================================
   * 2. CATÁLOGO DE MOTOS SEPARADO (Marca -> Modelo -> Ano -> Motorização)
   * ========================================================================= */
  const MOTO_MODELS = [
    /* ===================== HONDA MOTOS ===================== */
    {
      brand: 'Honda', model: 'Pop', body: 'scooter', variants: [
        { id: 'hm-pop-100', label: '100 Carburada', y1: 2007, y2: 2015, eng: 'hm-110', fuel: 'gasolina', tank: 4.0, tires: tir('60/100-17', '80/100-14', 25, 29, 25, 33) },
        { id: 'hm-pop-110i', label: '110i (Injeção / ES 2025+)', y1: 2016, y2: 2026, eng: 'hm-110', fuel: 'gasolina', tank: 4.2, tires: tir('60/100-17', '80/100-14', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Honda', model: 'Biz', body: 'scooter', variants: [
        { id: 'hm-biz-100', label: '100 Carburada', y1: 1998, y2: 2015, eng: 'hm-110', fuel: 'gasolina', tank: 4.0, tires: tir('60/100-17', '80/100-14', 25, 29, 25, 36) },
        { id: 'hm-biz-110i', label: '110i Injeção', y1: 2016, y2: 2024, eng: 'hm-110', fuel: 'gasolina', tank: 5.1, tires: tir('60/100-17', '80/100-14', 25, 29, 25, 36) },
        { id: 'hm-biz-125', label: '125 Flex (ES / EX)', y1: 2006, y2: 2026, eng: 'hm-125-biz', fuel: 'flex', tank: 5.1, tires: tir('60/100-17', '80/100-14', 25, 29, 25, 36) }
      ]
    },
    {
      brand: 'Honda', model: 'CG 125', body: 'street', variants: [
        { id: 'hm-cg125-ohv', label: '125 OHV Vareta (Today / Titan / Fan)', y1: 1990, y2: 2008, eng: 'hm-cg125', fuel: 'gasolina', tank: 13.5, tires: tir('2.75-18', '90/90-18', 25, 29, 25, 33) },
        { id: 'hm-cg125-ohc', label: '125 OHC (Fan / Cargo / i)', y1: 2009, y2: 2018, eng: 'hm-cg125', fuel: 'gasolina', tank: 15.1, tires: tir('80/100-18', '90/90-18', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Honda', model: 'CG 150', body: 'street', variants: [
        { id: 'hm-cg150-carb', label: '150 Carburada (Titan / Job / Sport)', y1: 2004, y2: 2008, eng: 'hm-cg150', fuel: 'gasolina', tank: 14.0, tires: tir('80/100-18', '90/90-18', 25, 29, 25, 33) },
        { id: 'hm-cg150-flex', label: '150 Mix / Flex Injeção (Titan / Fan / Start)', y1: 2009, y2: 2015, eng: 'hm-cg150', fuel: 'flex', tank: 16.1, tires: tir('80/100-18', '90/90-18', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Honda', model: 'CG 160', body: 'street', variants: [
        { id: 'hm-cg160-start', label: '160 Start (Gasolina)', y1: 2016, y2: 2026, eng: 'hm-cg160', fuel: 'gasolina', tank: 14.6, tires: tir('80/100-18', '90/90-18', 25, 29, 25, 33) },
        { id: 'hm-cg160-fan', label: '160 Fan / Cargo FlexOne', y1: 2016, y2: 2026, eng: 'hm-cg160', fuel: 'flex', tank: 16.1, tires: tir('80/100-18', '90/90-18', 25, 29, 25, 33) },
        { id: 'hm-cg160-titan', label: '160 Titan FlexOne (ABS 2025+)', y1: 2016, y2: 2026, eng: 'hm-cg160', fuel: 'flex', tank: 16.1, tires: tir('80/100-18', '100/80-18', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Honda', model: 'Elite 125', body: 'scooter', variants: [
        { id: 'hm-elite-125', label: '125 CVT', y1: 2019, y2: 2026, eng: 'hm-scooter-125', fuel: 'gasolina', tank: 6.4, tires: tir('90/90-12', '100/90-10', 22, 29, 22, 33) }
      ]
    },
    {
      brand: 'Honda', model: 'PCX', body: 'scooter', variants: [
        { id: 'hm-pcx-150', label: '150 CVT (CBS / ABS)', y1: 2013, y2: 2022, eng: 'hm-scooter-160', fuel: 'gasolina', tank: 8.0, tires: tir('100/80-14', '120/70-14', 29, 33, 29, 36) },
        { id: 'hm-pcx-160', label: '160 eSP+ CVT (CBS / ABS / DLX)', y1: 2023, y2: 2026, eng: 'hm-scooter-160', fuel: 'gasolina', tank: 8.0, tires: tir('110/70-14', '130/70-13', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Honda', model: 'ADV', body: 'scooter', variants: [
        { id: 'hm-adv-150', label: '150 ABS CVT', y1: 2021, y2: 2024, eng: 'hm-scooter-160', fuel: 'gasolina', tank: 8.0, tires: tir('110/80-14', '130/70-13', 29, 33, 29, 36) },
        { id: 'hm-adv-160', label: '160 eSP+ ABS CVT', y1: 2025, y2: 2026, eng: 'hm-scooter-160', fuel: 'gasolina', tank: 8.0, tires: tir('110/80-14', '130/70-13', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Honda', model: 'NXR Bros', body: 'trail', variants: [
        { id: 'hm-bros-150', label: '150 (Carburada / Mix Flex)', y1: 2003, y2: 2014, eng: 'hm-cg150', fuel: 'flex', tank: 12.0, tires: tir('90/90-19', '110/90-17', 22, 22, 22, 29) },
        { id: 'hm-bros-160', label: '160 FlexOne (CBS / ABS 2025+)', y1: 2015, y2: 2026, eng: 'hm-cg160', fuel: 'flex', tank: 12.0, tires: tir('90/90-19', '110/90-17', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Honda', model: 'XRE 190', body: 'trail', variants: [
        { id: 'hm-xre-190', label: '190 FlexOne ABS', y1: 2016, y2: 2026, eng: 'hm-190', fuel: 'flex', tank: 13.5, tires: tir('90/90-19', '110/90-17', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Honda', model: 'XR 250 Tornado', body: 'trail', variants: [
        { id: 'hm-tornado-250', label: '250 DOHC Carburada', y1: 2001, y2: 2008, eng: 'hm-250-dohc', fuel: 'gasolina', tank: 11.5, tires: tir('90/90-21', '120/80-18', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Honda', model: 'XRE 300', body: 'trail', variants: [
        { id: 'hm-xre-300', label: '300 DOHC Flex (Standard / Rally / Adventure)', y1: 2009, y2: 2023, eng: 'hm-300-dohc', fuel: 'flex', tank: 13.8, tires: tir('90/90-21', '120/80-18', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Honda', model: 'Sahara 300', body: 'trail', variants: [
        { id: 'hm-sahara-300', label: '300 OHC FlexOne (Standard / Rally / Adventure)', y1: 2024, y2: 2026, eng: 'hm-300f-ohc', fuel: 'flex', tank: 13.8, tires: tir('90/90-21', '120/80-18', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Honda', model: 'XR 300L Tornado', body: 'trail', variants: [
        { id: 'hm-tornado-300', label: '300L OHC FlexOne ABS', y1: 2025, y2: 2026, eng: 'hm-300f-ohc', fuel: 'flex', tank: 13.8, tires: tir('90/90-21', '120/80-18', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Honda', model: 'NX4 Falcon', body: 'trail', variants: [
        { id: 'hm-falcon-400', label: '400 Carburada / 400i Injeção', y1: 1999, y2: 2015, eng: 'hm-falcon-400', fuel: 'gasolina', tank: 15.3, tires: tir('90/90-21', '120/90-17', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Honda', model: 'CBX 250 Twister', body: 'street', variants: [
        { id: 'hm-cbx250', label: '250 DOHC Carburada', y1: 2001, y2: 2008, eng: 'hm-250-dohc', fuel: 'gasolina', tank: 16.5, tires: tir('100/80-17', '130/70-17', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Honda', model: 'CB 300R', body: 'street', variants: [
        { id: 'hm-cb300r', label: '300 DOHC (Gasolina / Flex)', y1: 2009, y2: 2015, eng: 'hm-300-dohc', fuel: 'flex', tank: 18.0, tires: tir('110/70-17', '140/70-17', 29, 29, 29, 33) }
      ]
    },
    {
      brand: 'Honda', model: 'CB Twister 250F', body: 'street', variants: [
        { id: 'hm-cb250f', label: '250F OHC FlexOne (CBS / ABS)', y1: 2016, y2: 2022, eng: 'hm-250f-ohc', fuel: 'flex', tank: 16.5, tires: tir('110/70-17', '140/70-17', 29, 29, 29, 33) }
      ]
    },
    {
      brand: 'Honda', model: 'CB 300F Twister', body: 'street', variants: [
        { id: 'hm-cb300f', label: '300F OHC FlexOne (CBS / ABS)', y1: 2023, y2: 2026, eng: 'hm-300f-ohc', fuel: 'flex', tank: 14.1, tires: tir('110/70 R17', '150/60 R17', 29, 29, 29, 33) }
      ]
    },
    {
      brand: 'Honda', model: 'CB 500F', body: 'naked', variants: [
        { id: 'hm-cb500f', label: '500 Bicilíndrica ABS', y1: 2014, y2: 2024, eng: 'hm-500', fuel: 'gasolina', tank: 17.1, tires: tir('120/70 ZR17', '160/60 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CB 500 Hornet', body: 'naked', variants: [
        { id: 'hm-hornet500', label: '500 Bicilíndrica ABS', y1: 2025, y2: 2026, eng: 'hm-500', fuel: 'gasolina', tank: 17.1, tires: tir('120/70 ZR17', '160/60 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CB 500X', body: 'trail', variants: [
        { id: 'hm-cb500x', label: '500 Bicilíndrica ABS', y1: 2014, y2: 2024, eng: 'hm-500', fuel: 'gasolina', tank: 17.7, tires: tir('110/80 R19', '160/60 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'NX 500', body: 'trail', variants: [
        { id: 'hm-nx500', label: '500 Bicilíndrica ABS', y1: 2025, y2: 2026, eng: 'hm-500', fuel: 'gasolina', tank: 17.7, tires: tir('110/80 R19', '160/60 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CBR 500R', body: 'sport', variants: [
        { id: 'hm-cbr500r', label: '500 Bicilíndrica ABS', y1: 2014, y2: 2020, eng: 'hm-500', fuel: 'gasolina', tank: 16.7, tires: tir('120/70 ZR17', '160/60 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CB 600F Hornet', body: 'naked', variants: [
        { id: 'hm-hornet-carb', label: '600 4 cil. Carburada', y1: 2004, y2: 2007, eng: 'hm-hornet-600', fuel: 'gasolina', tank: 17.0, oilLiters: 3.1, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) },
        { id: 'hm-hornet-inj', label: '600 4 cil. Injetada (STD / ABS)', y1: 2008, y2: 2014, eng: 'hm-hornet-600', fuel: 'gasolina', tank: 19.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CB 650F', body: 'naked', variants: [
        { id: 'hm-cb650f', label: '650 4 cil. ABS', y1: 2015, y2: 2019, eng: 'hm-650-4c', fuel: 'gasolina', tank: 17.3, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CB 650R', body: 'naked', variants: [
        { id: 'hm-cb650r', label: '650 4 cil. Neo Sports Café / E-Clutch', y1: 2020, y2: 2026, eng: 'hm-650-4c', fuel: 'gasolina', tank: 15.4, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CBR 650F', body: 'sport', variants: [
        { id: 'hm-cbr650f', label: '650 4 cil. ABS', y1: 2015, y2: 2019, eng: 'hm-650-4c', fuel: 'gasolina', tank: 17.3, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CBR 650R', body: 'sport', variants: [
        { id: 'hm-cbr650r', label: '650 4 cil. ABS / E-Clutch', y1: 2020, y2: 2026, eng: 'hm-650-4c', fuel: 'gasolina', tank: 15.4, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CBR 600RR', body: 'sport', variants: [
        { id: 'hm-cbr600rr', label: '600 4 cil. Superesportiva', y1: 2007, y2: 2016, eng: 'hm-hornet-600', fuel: 'gasolina', tank: 18.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'NC 750X', body: 'trail', variants: [
        { id: 'hm-nc750x-mt', label: '750 Bicilíndrica Manual (MT)', y1: 2015, y2: 2026, eng: 'hm-nc750', fuel: 'gasolina', tank: 14.1, oilLiters: 3.2, tires: tir('120/70 ZR17', '160/60 ZR17', 36, 42, 36, 42) },
        { id: 'hm-nc750x-dct', label: '750 Bicilíndrica Automática (DCT)', y1: 2022, y2: 2026, eng: 'hm-nc750', fuel: 'gasolina', tank: 14.1, oilLiters: 3.4, tires: tir('120/70 ZR17', '160/60 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'X-ADV', body: 'scooter', variants: [
        { id: 'hm-xadv-750', label: '750 DCT', y1: 2018, y2: 2026, eng: 'hm-nc750', fuel: 'gasolina', tank: 13.2, tires: tir('120/70 R17', '160/60 R15', 36, 41, 36, 41) }
      ]
    },
    {
      brand: 'Honda', model: 'XL 750 Transalp', body: 'trail', variants: [
        { id: 'hm-transalp-750', label: '750 Bicilíndrica ABS', y1: 2025, y2: 2026, eng: 'hm-transalp-750', fuel: 'gasolina', tank: 16.9, tires: tir('90/90-21', '150/70 R18', 29, 36, 29, 41) }
      ]
    },
    {
      brand: 'Honda', model: 'CB 1000R', body: 'naked', variants: [
        { id: 'hm-cb1000r', label: '1000 4 cil. (G1 / Neo Sports Café / Black Edition)', y1: 2012, y2: 2026, eng: 'hm-1000-4c', fuel: 'gasolina', tank: 16.2, tires: tir('120/70 ZR17', '190/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'CBR 1000RR Fireblade', body: 'sport', variants: [
        { id: 'hm-cbr1000rr', label: '1000RR / RR-R SP (4 cil.)', y1: 2008, y2: 2026, eng: 'hm-1000-4c', fuel: 'gasolina', tank: 16.1, tires: tir('120/70 ZR17', '200/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Honda', model: 'Africa Twin', body: 'trail', variants: [
        { id: 'hm-africa-1000', label: 'CRF 1000L (MT / DCT)', y1: 2017, y2: 2020, eng: 'hm-africa-1100', fuel: 'gasolina', tank: 18.8, tires: tir('90/90-21', '150/70 R18', 29, 36, 29, 41) },
        { id: 'hm-africa-1100', label: 'CRF 1100L (MT / DCT / Adventure Sports)', y1: 2021, y2: 2026, eng: 'hm-africa-1100', fuel: 'gasolina', tank: 24.8, tires: tir('90/90-21', '150/70 R18', 29, 36, 29, 41) }
      ]
    },
    {
      brand: 'Honda', model: 'Shadow', body: 'custom', variants: [
        { id: 'hm-shadow-600', label: 'VT 600C V2 (Corrente)', y1: 1995, y2: 2005, eng: 'hm-shadow-750', fuel: 'gasolina', tank: 11.0, oilLiters: 2.25, tires: tir('100/90-19', '170/80-15', 29, 32, 29, 36) },
        { id: 'hm-shadow-750', label: 'VT 750 V2 (Cardã)', y1: 2006, y2: 2014, eng: 'hm-shadow-750', fuel: 'gasolina', tank: 14.6, tires: tir('120/90-17', '160/80-15', 29, 33, 29, 36) }
      ]
    },

    /* ===================== YAMAHA MOTOS ===================== */
    {
      brand: 'Yamaha', model: 'Factor', body: 'street', variants: [
        { id: 'ym-factor-125', label: '125 (YBR / 125i Flex)', y1: 2000, y2: 2024, eng: 'ym-125-150', fuel: 'flex', tank: 15.7, tires: tir('2.75-18', '90/90-18', 25, 29, 25, 33) },
        { id: 'ym-factor-150', label: '150 BlueFlex (ED / UBS / DX)', y1: 2016, y2: 2026, eng: 'ym-125-150', fuel: 'flex', tank: 15.7, tires: tir('80/100-18', '90/90-18', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Fazer 150', body: 'street', variants: [
        { id: 'ym-fazer-150', label: '150 BlueFlex (UBS)', y1: 2014, y2: 2026, eng: 'ym-125-150', fuel: 'flex', tank: 15.2, tires: tir('80/100-18', '100/80-18', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Yamaha', model: 'FZ15', body: 'street', variants: [
        { id: 'ym-fz15', label: '150 ABS BlueFlex', y1: 2023, y2: 2026, eng: 'ym-125-150', fuel: 'flex', tank: 11.9, tires: tir('100/80-17', '140/60 R17', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Fazer 250 / FZ25', body: 'street', variants: [
        { id: 'ym-fazer250-g1', label: 'YS 250 Fazer (G1 / BlueFlex)', y1: 2006, y2: 2017, eng: 'ym-250', fuel: 'flex', tank: 18.5, tires: tir('100/80-17', '130/70-17', 25, 29, 25, 33) },
        { id: 'ym-fz25', label: 'FZ25 250 ABS (BlueFlex)', y1: 2018, y2: 2026, eng: 'ym-250', fuel: 'flex', tank: 14.0, tires: tir('100/80-17', '140/70-17', 29, 29, 29, 33) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Neo 125', body: 'scooter', variants: [
        { id: 'ym-neo-125', label: '125 UBS CVT', y1: 2017, y2: 2025, eng: 'ym-scooter-125', fuel: 'gasolina', tank: 4.2, tires: tir('80/80-14', '90/80-14', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Fluo 125', body: 'scooter', variants: [
        { id: 'ym-fluo-125', label: '125 ABS / Hybrid CVT', y1: 2022, y2: 2026, eng: 'ym-scooter-125', fuel: 'gasolina', tank: 4.2, tires: tir('100/90-12', '110/90-12', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Yamaha', model: 'NMAX 160', body: 'scooter', variants: [
        { id: 'ym-nmax-160', label: '160 ABS CVT (VVA)', y1: 2016, y2: 2026, eng: 'ym-nmax-160', fuel: 'gasolina', tank: 7.1, tires: tir('110/70-13', '130/70-13', 22, 36, 22, 36) }
      ]
    },
    {
      brand: 'Yamaha', model: 'XMAX 250', body: 'scooter', variants: [
        { id: 'ym-xmax-250', label: '250 ABS CVT', y1: 2020, y2: 2026, eng: 'ym-xmax-250', fuel: 'gasolina', tank: 13.2, tires: tir('120/70-15', '140/70-14', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Crosser 150', body: 'trail', variants: [
        { id: 'ym-crosser-150', label: '150 BlueFlex (S / Z ABS)', y1: 2014, y2: 2026, eng: 'ym-125-150', fuel: 'flex', tank: 12.0, tires: tir('90/90-19', '110/90-17', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Lander 250', body: 'trail', variants: [
        { id: 'ym-lander-250', label: 'XTZ 250 Lander (BlueFlex / ABS)', y1: 2007, y2: 2026, eng: 'ym-250', fuel: 'flex', tank: 13.6, tires: tir('80/90-21', '120/80-18', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Ténéré 250', body: 'trail', variants: [
        { id: 'ym-tenere-250', label: 'XTZ 250 Ténéré (Gasolina / BlueFlex)', y1: 2011, y2: 2019, eng: 'ym-250', fuel: 'flex', tank: 16.0, tires: tir('80/90-21', '120/80-18', 22, 22, 22, 29) }
      ]
    },
    {
      brand: 'Yamaha', model: 'XT 660R', body: 'trail', variants: [
        { id: 'ym-xt660r', label: '660 Monocilíndrica', y1: 2005, y2: 2018, eng: 'ym-xt660', fuel: 'gasolina', tank: 15.0, tires: tir('90/90-21', '130/80-17', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Ténéré 700', body: 'trail', variants: [
        { id: 'ym-tenere-700', label: '689 cc CP2 ABS', y1: 2025, y2: 2026, eng: 'ym-cp2', fuel: 'gasolina', tank: 16.0, tires: tir('90/90-21', '150/70 R18', 32, 36, 32, 42) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Super Ténéré 1200', body: 'trail', variants: [
        { id: 'ym-supertenere-1200', label: '1200 cc Bicilíndrica (Cardã)', y1: 2012, y2: 2020, eng: 'ym-xt1200', fuel: 'gasolina', tank: 23.0, tires: tir('110/80 R19', '150/70 R17', 33, 36, 36, 42) }
      ]
    },
    {
      brand: 'Yamaha', model: 'R15', body: 'sport', variants: [
        { id: 'ym-r15', label: '155 cc VVA ABS', y1: 2024, y2: 2026, eng: 'ym-r15', fuel: 'gasolina', tank: 11.0, tires: tir('100/80-17', '140/70-17', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Yamaha', model: 'YZF-R3', body: 'sport', variants: [
        { id: 'ym-r3', label: '321 cc Bicilíndrica ABS', y1: 2016, y2: 2026, eng: 'ym-321', fuel: 'gasolina', tank: 14.0, tires: tir('110/70-17', '140/70-17', 29, 36, 29, 36) }
      ]
    },
    {
      brand: 'Yamaha', model: 'MT-03', body: 'naked', variants: [
        { id: 'ym-mt03', label: '321 cc Bicilíndrica ABS', y1: 2017, y2: 2026, eng: 'ym-321', fuel: 'gasolina', tank: 14.0, tires: tir('110/70-17', '140/70-17', 29, 36, 29, 36) }
      ]
    },
    {
      brand: 'Yamaha', model: 'XJ6', body: 'naked', variants: [
        { id: 'ym-xj6', label: '600 4 cil. (N / F)', y1: 2010, y2: 2019, eng: 'ym-xj6', fuel: 'gasolina', tank: 17.3, tires: tir('120/70 ZR17', '160/60 ZR17', 33, 36, 36, 42) }
      ]
    },
    {
      brand: 'Yamaha', model: 'MT-07', body: 'naked', variants: [
        { id: 'ym-mt07', label: '689 cc CP2 ABS', y1: 2015, y2: 2026, eng: 'ym-cp2', fuel: 'gasolina', tank: 14.0, tires: tir('120/70 ZR17', '180/55 ZR17', 33, 36, 33, 42) }
      ]
    },
    {
      brand: 'Yamaha', model: 'MT-09', body: 'naked', variants: [
        { id: 'ym-mt09-847', label: '847 cc CP3 3 cil.', y1: 2015, y2: 2021, eng: 'ym-cp3', fuel: 'gasolina', tank: 14.0, oilLiters: 2.7, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) },
        { id: 'ym-mt09-890', label: '890 cc CP3 3 cil. (Nova Geração)', y1: 2022, y2: 2026, eng: 'ym-cp3', fuel: 'gasolina', tank: 14.0, oilLiters: 3.2, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Yamaha', model: 'Tracer 900', body: 'trail', variants: [
        { id: 'ym-tracer900', label: '847 / 890 cc CP3 GT', y1: 2017, y2: 2026, eng: 'ym-cp3', fuel: 'gasolina', tank: 18.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Yamaha', model: 'YZF-R1', body: 'sport', variants: [
        { id: 'ym-r1', label: '998 cc 4 cil. Crossplane', y1: 2009, y2: 2025, eng: 'ym-r1', fuel: 'gasolina', tank: 17.0, tires: tir('120/70 ZR17', '190/55 ZR17', 36, 42, 36, 42) }
      ]
    },

    /* ===================== KAWASAKI ===================== */
    {
      brand: 'Kawasaki', model: 'Ninja 300', body: 'sport', variants: [
        { id: 'kw-ninja300', label: '296 cc Bicilíndrica', y1: 2013, y2: 2026, eng: 'kw-300', fuel: 'gasolina', tank: 17.0, tires: tir('110/70-17', '140/70-17', 28, 32, 28, 32) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Z300', body: 'naked', variants: [
        { id: 'kw-z300', label: '296 cc Bicilíndrica', y1: 2016, y2: 2019, eng: 'kw-300', fuel: 'gasolina', tank: 17.0, tires: tir('110/70-17', '140/70-17', 28, 32, 28, 32) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Versys-X 300', body: 'trail', variants: [
        { id: 'kw-versys300', label: '296 cc Bicilíndrica (ABS / Tourer)', y1: 2018, y2: 2026, eng: 'kw-300', fuel: 'gasolina', tank: 17.0, tires: tir('100/90-19', '130/80-17', 29, 32, 29, 36) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Ninja 400', body: 'sport', variants: [
        { id: 'kw-ninja400', label: '399 cc Bicilíndrica ABS', y1: 2018, y2: 2024, eng: 'kw-400-500', fuel: 'gasolina', tank: 14.0, tires: tir('110/70 R17', '150/60 R17', 28, 32, 28, 32) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Z400', body: 'naked', variants: [
        { id: 'kw-z400', label: '399 cc Bicilíndrica ABS', y1: 2019, y2: 2024, eng: 'kw-400-500', fuel: 'gasolina', tank: 14.0, tires: tir('110/70 R17', '150/60 R17', 28, 32, 28, 32) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Ninja 500', body: 'sport', variants: [
        { id: 'kw-ninja500', label: '451 cc Bicilíndrica ABS (STD / SE)', y1: 2024, y2: 2026, eng: 'kw-400-500', fuel: 'gasolina', tank: 14.0, tires: tir('110/70 R17', '150/60 R17', 28, 32, 28, 32) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Z500', body: 'naked', variants: [
        { id: 'kw-z500', label: '451 cc Bicilíndrica ABS (STD / SE)', y1: 2024, y2: 2026, eng: 'kw-400-500', fuel: 'gasolina', tank: 14.0, tires: tir('110/70 R17', '150/60 R17', 28, 32, 28, 32) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Ninja ZX-4R', body: 'sport', variants: [
        { id: 'kw-zx4r', label: '399 cc 4 cil. (ZX-4R / ZX-4RR)', y1: 2024, y2: 2026, eng: 'kw-zx4r', fuel: 'gasolina', tank: 15.0, tires: tir('120/70 ZR17', '160/60 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'ER-6n', body: 'naked', variants: [
        { id: 'kw-er6n', label: '649 cc Bicilíndrica', y1: 2010, y2: 2017, eng: 'kw-650', fuel: 'gasolina', tank: 16.0, oilLiters: 2.0, tires: tir('120/70 ZR17', '160/60 ZR17', 32, 36, 32, 36) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Z650', body: 'naked', variants: [
        { id: 'kw-z650', label: '649 cc Bicilíndrica ABS', y1: 2017, y2: 2026, eng: 'kw-650', fuel: 'gasolina', tank: 15.0, tires: tir('120/70 ZR17', '160/60 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Ninja 650', body: 'sport', variants: [
        { id: 'kw-ninja650', label: '649 cc Bicilíndrica ABS', y1: 2012, y2: 2026, eng: 'kw-650', fuel: 'gasolina', tank: 15.0, tires: tir('120/70 ZR17', '160/60 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Vulcan S', body: 'custom', variants: [
        { id: 'kw-vulcans', label: '649 cc Bicilíndrica ABS', y1: 2016, y2: 2026, eng: 'kw-650', fuel: 'gasolina', tank: 14.0, tires: tir('120/70 R18', '160/60 R17', 32, 36, 32, 36) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Versys 650', body: 'trail', variants: [
        { id: 'kw-versys650', label: '649 cc Bicilíndrica ABS (STD / Tourer)', y1: 2010, y2: 2026, eng: 'kw-650', fuel: 'gasolina', tank: 21.0, tires: tir('120/70 ZR17', '160/60 ZR17', 32, 36, 32, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Ninja ZX-6R', body: 'sport', variants: [
        { id: 'kw-zx6r', label: '636 cc 4 cil. Superesportiva', y1: 2013, y2: 2026, eng: 'kw-zx6r', fuel: 'gasolina', tank: 17.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Z750', body: 'naked', variants: [
        { id: 'kw-z750', label: '748 cc 4 cil.', y1: 2008, y2: 2012, eng: 'kw-z900-1000', fuel: 'gasolina', tank: 18.5, oilLiters: 3.6, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Z800', body: 'naked', variants: [
        { id: 'kw-z800', label: '806 cc 4 cil.', y1: 2013, y2: 2017, eng: 'kw-z900-1000', fuel: 'gasolina', tank: 17.0, oilLiters: 3.6, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Z900', body: 'naked', variants: [
        { id: 'kw-z900', label: '948 cc 4 cil. ABS (STD / R Edition / RS)', y1: 2018, y2: 2026, eng: 'kw-z900-1000', fuel: 'gasolina', tank: 17.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Z1000', body: 'naked', variants: [
        { id: 'kw-z1000', label: '1.043 cc 4 cil. ABS', y1: 2010, y2: 2022, eng: 'kw-z900-1000', fuel: 'gasolina', tank: 17.0, tires: tir('120/70 ZR17', '190/50 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Versys 1000', body: 'trail', variants: [
        { id: 'kw-versys1000', label: '1.043 cc 4 cil. (STD / GT / Grand Tourer)', y1: 2013, y2: 2025, eng: 'kw-z900-1000', fuel: 'gasolina', tank: 21.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Kawasaki', model: 'Ninja ZX-10R', body: 'sport', variants: [
        { id: 'kw-zx10r', label: '998 cc 4 cil. Superbike', y1: 2011, y2: 2026, eng: 'kw-z900-1000', fuel: 'gasolina', tank: 17.0, oilLiters: 3.7, tires: tir('120/70 ZR17', '190/55 ZR17', 36, 42, 36, 42) }
      ]
    },

    /* ===================== SUZUKI MOTOS & HAOJUE ===================== */
    {
      brand: 'Suzuki', model: 'Intruder 125', body: 'custom', variants: [
        { id: 'sz-intruder-125', label: '125 Carburada', y1: 2002, y2: 2016, eng: 'sz-moto-125-160', fuel: 'gasolina', tank: 10.3, tires: tir('2.75-18', '3.50-16', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Suzuki', model: 'Yes 125', body: 'street', variants: [
        { id: 'sz-yes-125', label: 'EN 125 Yes', y1: 2005, y2: 2016, eng: 'sz-moto-125-160', fuel: 'gasolina', tank: 14.0, tires: tir('2.75-18', '90/90-18', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Suzuki', model: 'Burgman 125', body: 'scooter', variants: [
        { id: 'sz-burgman-125', label: '125 / 125i CVT', y1: 2006, y2: 2019, eng: 'sz-burgman-125', fuel: 'gasolina', tank: 6.0, tires: tir('90/90-10', '100/90-10', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Suzuki', model: 'V-Strom 650', body: 'trail', variants: [
        { id: 'sz-vstrom-650', label: '645 cc V2 ABS (STD / XT)', y1: 2009, y2: 2026, eng: 'sz-vstrom-650', fuel: 'gasolina', tank: 20.0, tires: tir('110/80 R19', '150/70 R17', 33, 36, 33, 41) }
      ]
    },
    {
      brand: 'Suzuki', model: 'V-Strom 800DE', body: 'trail', variants: [
        { id: 'sz-vstrom-800', label: '776 cc Bicilíndrica ABS', y1: 2024, y2: 2026, eng: 'sz-800', fuel: 'gasolina', tank: 20.0, tires: tir('90/90-21', '150/70 R17', 33, 36, 33, 41) }
      ]
    },
    {
      brand: 'Suzuki', model: 'V-Strom 1050', body: 'trail', variants: [
        { id: 'sz-vstrom-1050', label: '1.037 cc V2 (1000 / 1050 / XT / DE)', y1: 2015, y2: 2026, eng: 'sz-vstrom-1050', fuel: 'gasolina', tank: 20.0, tires: tir('110/80 R19', '150/70 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Suzuki', model: 'GSX-S750', body: 'naked', variants: [
        { id: 'sz-gsxs750', label: '749 cc 4 cil. ABS', y1: 2018, y2: 2023, eng: 'sz-srad-4c', fuel: 'gasolina', tank: 16.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Suzuki', model: 'GSX-8S', body: 'naked', variants: [
        { id: 'sz-gsx8s', label: '776 cc Bicilíndrica ABS', y1: 2024, y2: 2026, eng: 'sz-800', fuel: 'gasolina', tank: 14.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Suzuki', model: 'GSX-S1000', body: 'naked', variants: [
        { id: 'sz-gsxs1000', label: '999 cc 4 cil. (STD / GT)', y1: 2016, y2: 2026, eng: 'sz-srad-4c', fuel: 'gasolina', tank: 19.0, oilLiters: 3.2, tires: tir('120/70 ZR17', '190/50 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Suzuki', model: 'GSX-R750 SRAD', body: 'sport', variants: [
        { id: 'sz-srad750', label: '749 cc 4 cil. Superesportiva', y1: 2008, y2: 2016, eng: 'sz-srad-4c', fuel: 'gasolina', tank: 17.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Suzuki', model: 'GSX-R1000 SRAD', body: 'sport', variants: [
        { id: 'sz-srad1000', label: '999 cc 4 cil. (STD / R)', y1: 2009, y2: 2024, eng: 'sz-srad-4c', fuel: 'gasolina', tank: 16.0, tires: tir('120/70 ZR17', '190/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Suzuki', model: 'Hayabusa', body: 'sport', variants: [
        { id: 'sz-hayabusa', label: 'GSX1300R 1.340 cc 4 cil.', y1: 2008, y2: 2026, eng: 'sz-hayabusa', fuel: 'gasolina', tank: 20.0, tires: tir('120/70 ZR17', '190/50 ZR17', 42, 42, 42, 42) }
      ]
    },
    {
      brand: 'Haojue', model: 'DK 150', body: 'street', variants: [
        { id: 'hj-dk150', label: '150 CBS', y1: 2019, y2: 2025, eng: 'sz-moto-125-160', fuel: 'gasolina', tank: 12.5, tires: tir('80/100-18', '90/90-18', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Haojue', model: 'DK 160', body: 'street', variants: [
        { id: 'hj-dk160', label: '162 cc Injeção FI CBS', y1: 2022, y2: 2026, eng: 'sz-moto-125-160', fuel: 'gasolina', tank: 16.5, tires: tir('80/100-17', '100/80-17', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Haojue', model: 'DR 160', body: 'street', variants: [
        { id: 'hj-dr160', label: '162 cc Injeção FI CBS', y1: 2021, y2: 2026, eng: 'sz-moto-125-160', fuel: 'gasolina', tank: 12.0, tires: tir('100/80-17', '130/70-17', 29, 32, 29, 36) }
      ]
    },
    {
      brand: 'Haojue', model: 'Chopper Road 150', body: 'custom', variants: [
        { id: 'hj-chopper150', label: '150 CBS', y1: 2018, y2: 2026, eng: 'sz-moto-125-160', fuel: 'gasolina', tank: 9.5, tires: tir('2.75-18', '3.50-16', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Haojue', model: 'NK 150', body: 'trail', variants: [
        { id: 'hj-nk150', label: '150 ABS', y1: 2022, y2: 2026, eng: 'sz-moto-125-160', fuel: 'gasolina', tank: 12.2, tires: tir('90/90-19', '110/90-17', 22, 22, 22, 29) }
      ]
    },

    /* ===================== BMW MOTORRAD ===================== */
    {
      brand: 'BMW', model: 'G 310 R', body: 'naked', variants: [
        { id: 'bmw-g310r', label: '313 cc Monocilíndrica ABS', y1: 2017, y2: 2026, eng: 'bmw-g310', fuel: 'gasolina', tank: 11.0, tires: tir('110/70 R17', '150/60 R17', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'BMW', model: 'G 310 GS', body: 'trail', variants: [
        { id: 'bmw-g310gs', label: '313 cc Monocilíndrica ABS', y1: 2018, y2: 2026, eng: 'bmw-g310', fuel: 'gasolina', tank: 11.5, tires: tir('110/80 R19', '150/70 R17', 26, 29, 29, 33) }
      ]
    },
    {
      brand: 'BMW', model: 'F 750 GS', body: 'trail', variants: [
        { id: 'bmw-f750gs', label: '853 cc Bicilíndrica', y1: 2019, y2: 2023, eng: 'bmw-f-twin', fuel: 'gasolina', tank: 15.0, tires: tir('110/80 R19', '150/70 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'F 800 GS', body: 'trail', variants: [
        { id: 'bmw-f800gs-old', label: '798 cc Rotax (G1)', y1: 2009, y2: 2018, eng: 'bmw-f-twin', fuel: 'gasolina', tank: 16.0, oilLiters: 2.9, tires: tir('90/90-21', '150/70 R17', 36, 42, 36, 42) },
        { id: 'bmw-f800gs-new', label: '895 cc Bicilíndrica (Nova F 800 GS)', y1: 2024, y2: 2026, eng: 'bmw-f-twin', fuel: 'gasolina', tank: 15.0, tires: tir('110/80 R19', '150/70 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'F 850 GS', body: 'trail', variants: [
        { id: 'bmw-f850gs', label: '853 cc Bicilíndrica (STD / Adventure)', y1: 2019, y2: 2023, eng: 'bmw-f-twin', fuel: 'gasolina', tank: 15.0, tires: tir('90/90-21', '150/70 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'F 900 R', body: 'naked', variants: [
        { id: 'bmw-f900r', label: '895 cc Bicilíndrica', y1: 2020, y2: 2026, eng: 'bmw-f-twin', fuel: 'gasolina', tank: 13.0, tires: tir('120/70 ZR17', '180/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'F 900 GS', body: 'trail', variants: [
        { id: 'bmw-f900gs', label: '895 cc Bicilíndrica (STD / Adventure)', y1: 2024, y2: 2026, eng: 'bmw-f-twin', fuel: 'gasolina', tank: 14.5, tires: tir('90/90-21', '150/70 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'R 1200 GS', body: 'trail', variants: [
        { id: 'bmw-r1200gs', label: '1.170 cc Boxer LC (STD / Adventure · Cardã)', y1: 2013, y2: 2019, eng: 'bmw-boxer-gs', fuel: 'gasolina', tank: 20.0, tires: tir('120/70 R19', '170/60 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'R 1250 GS', body: 'trail', variants: [
        { id: 'bmw-r1250gs', label: '1.254 cc Boxer ShiftCam (STD / Adventure · Cardã)', y1: 2019, y2: 2024, eng: 'bmw-boxer-gs', fuel: 'gasolina', tank: 20.0, tires: tir('120/70 R19', '170/60 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'R 1300 GS', body: 'trail', variants: [
        { id: 'bmw-r1300gs', label: '1.300 cc Boxer ShiftCam (STD / Adventure · Cardã)', y1: 2024, y2: 2026, eng: 'bmw-boxer-gs', fuel: 'gasolina', tank: 19.0, tires: tir('120/70 R19', '170/60 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'S 1000 R', body: 'naked', variants: [
        { id: 'bmw-s1000r', label: '999 cc 4 cil.', y1: 2015, y2: 2026, eng: 'bmw-s1000', fuel: 'gasolina', tank: 16.5, tires: tir('120/70 ZR17', '190/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'S 1000 RR', body: 'sport', variants: [
        { id: 'bmw-s1000rr', label: '999 cc 4 cil. Superbike (STD / M Package)', y1: 2010, y2: 2026, eng: 'bmw-s1000', fuel: 'gasolina', tank: 16.5, tires: tir('120/70 ZR17', '190/55 ZR17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'S 1000 XR', body: 'trail', variants: [
        { id: 'bmw-s1000xr', label: '999 cc 4 cil. Crossover', y1: 2016, y2: 2026, eng: 'bmw-s1000', fuel: 'gasolina', tank: 20.0, tires: tir('120/70 ZR17', '190/55 ZR17', 36, 42, 36, 42) }
      ]
    },

    /* ===================== TRIUMPH ===================== */
    {
      brand: 'Triumph', model: 'Speed 400', body: 'naked', variants: [
        { id: 'tr-speed400', label: '398 cc Monocilíndrica', y1: 2024, y2: 2026, eng: 'tr-400', fuel: 'gasolina', tank: 13.0, tires: tir('110/70 R17', '150/60 R17', 29, 32, 29, 36) }
      ]
    },
    {
      brand: 'Triumph', model: 'Scrambler 400 X', body: 'trail', variants: [
        { id: 'tr-scrambler400', label: '398 cc Monocilíndrica', y1: 2024, y2: 2026, eng: 'tr-400', fuel: 'gasolina', tank: 13.0, tires: tir('100/90-19', '140/80-17', 29, 32, 29, 36) }
      ]
    },
    {
      brand: 'Triumph', model: 'Trident 660', body: 'naked', variants: [
        { id: 'tr-trident660', label: '660 cc 3 cil.', y1: 2021, y2: 2026, eng: 'tr-660-765', fuel: 'gasolina', tank: 14.0, tires: tir('120/70 R17', '180/55 R17', 34, 42, 34, 42) }
      ]
    },
    {
      brand: 'Triumph', model: 'Tiger Sport 660', body: 'trail', variants: [
        { id: 'tr-tigersport660', label: '660 cc 3 cil.', y1: 2022, y2: 2026, eng: 'tr-660-765', fuel: 'gasolina', tank: 17.2, tires: tir('120/70 R17', '180/55 R17', 34, 42, 34, 42) }
      ]
    },
    {
      brand: 'Triumph', model: 'Street Triple', body: 'naked', variants: [
        { id: 'tr-st675', label: '675 cc 3 cil.', y1: 2013, y2: 2017, eng: 'tr-660-765', fuel: 'gasolina', tank: 17.4, tires: tir('120/70 ZR17', '180/55 ZR17', 34, 42, 34, 42) },
        { id: 'tr-st765', label: '765 cc 3 cil. (R / RS)', y1: 2018, y2: 2026, eng: 'tr-660-765', fuel: 'gasolina', tank: 15.0, oilLiters: 3.0, tires: tir('120/70 ZR17', '180/55 ZR17', 34, 42, 34, 42) }
      ]
    },
    {
      brand: 'Triumph', model: 'Tiger 800', body: 'trail', variants: [
        { id: 'tr-tiger800', label: '800 cc 3 cil. (XR / XRx / XC / XCx / XCa)', y1: 2012, y2: 2020, eng: 'tr-tiger-800-900', fuel: 'gasolina', tank: 19.0, oilLiters: 3.6, tires: tir('90/90-21', '150/70 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Triumph', model: 'Tiger 900', body: 'trail', variants: [
        { id: 'tr-tiger900', label: '888 cc 3 cil. T-Plane (GT / GT Pro / Rally Pro)', y1: 2020, y2: 2026, eng: 'tr-tiger-800-900', fuel: 'gasolina', tank: 20.0, tires: tir('100/90-19', '150/70 R17', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Triumph', model: 'Tiger 1200', body: 'trail', variants: [
        { id: 'tr-tiger1200', label: '1.160 / 1.215 cc 3 cil. (GT / Rally Explorer · Cardã)', y1: 2016, y2: 2026, eng: 'tr-tiger-1200', fuel: 'gasolina', tank: 20.0, tires: tir('120/70 R19', '150/70 R18', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Triumph', model: 'Bonneville', body: 'custom', variants: [
        { id: 'tr-bonn-t100', label: 'T100 900 cc Bicilíndrica', y1: 2016, y2: 2026, eng: 'tr-bonneville', fuel: 'gasolina', tank: 14.5, tires: tir('100/90-18', '150/70 R17', 32, 36, 32, 40) },
        { id: 'tr-bonn-t120', label: 'T120 1.200 cc Bicilíndrica', y1: 2016, y2: 2026, eng: 'tr-bonneville', fuel: 'gasolina', tank: 14.5, oilLiters: 3.8, tires: tir('100/90-18', '150/70 R17', 32, 36, 32, 42) }
      ]
    },

    /* ===================== ROYAL ENFIELD ===================== */
    {
      brand: 'Royal Enfield', model: 'Hunter 350', body: 'street', variants: [
        { id: 're-hunter350', label: '349 cc Série J ABS', y1: 2023, y2: 2026, eng: 're-350', fuel: 'gasolina', tank: 13.0, tires: tir('110/70-17', '140/70-17', 29, 32, 29, 36) }
      ]
    },
    {
      brand: 'Royal Enfield', model: 'Meteor 350', body: 'custom', variants: [
        { id: 're-meteor350', label: '349 cc Série J ABS', y1: 2021, y2: 2026, eng: 're-350', fuel: 'gasolina', tank: 15.0, tires: tir('100/90-19', '140/70-17', 32, 32, 32, 36) }
      ]
    },
    {
      brand: 'Royal Enfield', model: 'Classic 350', body: 'custom', variants: [
        { id: 're-classic350', label: '349 cc Série J ABS', y1: 2022, y2: 2026, eng: 're-350', fuel: 'gasolina', tank: 13.0, tires: tir('100/90-19', '120/80-18', 32, 32, 32, 36) }
      ]
    },
    {
      brand: 'Royal Enfield', model: 'Himalayan 411', body: 'trail', variants: [
        { id: 're-himalayan411', label: '411 cc Monocilíndrica ABS', y1: 2019, y2: 2024, eng: 're-411', fuel: 'gasolina', tank: 15.0, tires: tir('90/90-21', '120/90-17', 25, 32, 27, 34) }
      ]
    },
    {
      brand: 'Royal Enfield', model: 'Himalayan 450', body: 'trail', variants: [
        { id: 're-himalayan450', label: '452 cc Sherpa Líquido ABS', y1: 2025, y2: 2026, eng: 're-450', fuel: 'gasolina', tank: 17.0, tires: tir('90/90-21', '140/80 R17', 32, 32, 32, 36) }
      ]
    },
    {
      brand: 'Royal Enfield', model: 'Interceptor 650', body: 'custom', variants: [
        { id: 're-int650', label: '648 cc Bicilíndrica ABS', y1: 2020, y2: 2026, eng: 're-650', fuel: 'gasolina', tank: 13.7, tires: tir('100/90-18', '130/70-18', 32, 36, 32, 39) }
      ]
    },
    {
      brand: 'Royal Enfield', model: 'Continental GT 650', body: 'custom', variants: [
        { id: 're-gt650', label: '648 cc Bicilíndrica Café Racer', y1: 2020, y2: 2026, eng: 're-650', fuel: 'gasolina', tank: 12.5, tires: tir('100/90-18', '130/70-18', 32, 36, 32, 39) }
      ]
    },
    {
      brand: 'Royal Enfield', model: 'Super Meteor 650', body: 'custom', variants: [
        { id: 're-smeteor650', label: '648 cc Bicilíndrica Cruiser', y1: 2024, y2: 2026, eng: 're-650', fuel: 'gasolina', tank: 15.7, tires: tir('100/90-19', '150/80 B16', 36, 36, 36, 40) }
      ]
    },

    /* ===================== BAJAJ / KTM / DAFRA / SHINERAY ===================== */
    {
      brand: 'Bajaj', model: 'Dominar 160', body: 'street', variants: [
        { id: 'bj-dom160', label: '160,3 cc ABS', y1: 2022, y2: 2026, eng: 'bj-160-200', fuel: 'gasolina', tank: 12.0, tires: tir('100/80-17', '130/70-17', 28, 32, 28, 34) }
      ]
    },
    {
      brand: 'Bajaj', model: 'Dominar 200', body: 'street', variants: [
        { id: 'bj-dom200', label: '199,5 cc Líquido ABS', y1: 2022, y2: 2026, eng: 'bj-160-200', fuel: 'gasolina', tank: 12.0, tires: tir('100/80-17', '130/70-17', 28, 32, 28, 34) }
      ]
    },
    {
      brand: 'Bajaj', model: 'Dominar 250', body: 'street', variants: [
        { id: 'bj-dom250', label: '248,8 cc DOHC Líquido ABS', y1: 2024, y2: 2026, eng: 'bj-250-400', fuel: 'gasolina', tank: 13.0, tires: tir('100/80-17', '130/70-17', 29, 32, 29, 34) }
      ]
    },
    {
      brand: 'Bajaj', model: 'Dominar 400', body: 'street', variants: [
        { id: 'bj-dom400', label: '373,3 cc DOHC Líquido ABS', y1: 2022, y2: 2026, eng: 'bj-250-400', fuel: 'gasolina', tank: 13.0, tires: tir('110/70 R17', '150/60 R17', 29, 32, 29, 34) }
      ]
    },
    {
      brand: 'KTM', model: '200 Duke', body: 'naked', variants: [
        { id: 'ktm-duke200', label: '199,5 cc Líquido ABS', y1: 2015, y2: 2025, eng: 'bj-160-200', fuel: 'gasolina', tank: 13.4, tires: tir('110/70 R17', '150/60 R17', 29, 29, 29, 32) }
      ]
    },
    {
      brand: 'KTM', model: '390 Duke', body: 'naked', variants: [
        { id: 'ktm-duke390', label: '373 / 399 cc DOHC Líquido ABS', y1: 2015, y2: 2026, eng: 'bj-250-400', fuel: 'gasolina', tank: 15.0, tires: tir('110/70 R17', '150/60 R17', 29, 29, 29, 32) }
      ]
    },
    {
      brand: 'KTM', model: '390 Adventure', body: 'trail', variants: [
        { id: 'ktm-adv390', label: '373 cc DOHC Líquido ABS', y1: 2021, y2: 2026, eng: 'bj-250-400', fuel: 'gasolina', tank: 14.5, tires: tir('100/90-19', '130/80-17', 29, 29, 29, 32) }
      ]
    },
    {
      brand: 'Dafra', model: 'Apache RTR 200', body: 'street', variants: [
        { id: 'df-apache200', label: '197,7 cc ABS', y1: 2019, y2: 2026, eng: 'df-190-300', fuel: 'gasolina', tank: 12.0, tires: tir('90/90-17', '130/70-17', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Dafra', model: 'NH 190', body: 'trail', variants: [
        { id: 'df-nh190', label: '183 cc Líquido CBS', y1: 2020, y2: 2026, eng: 'df-190-300', fuel: 'gasolina', tank: 11.0, oilLiters: 1.0, tires: tir('100/90-19', '130/80-17', 26, 29, 26, 33) }
      ]
    },
    {
      brand: 'Dafra', model: 'NH 300', body: 'trail', variants: [
        { id: 'df-nh300', label: '278 cc Líquido ABS', y1: 2023, y2: 2026, eng: 'df-190-300', fuel: 'gasolina', tank: 11.0, oilLiters: 1.4, tires: tir('100/90-19', '130/80-17', 28, 32, 28, 36) }
      ]
    },
    {
      brand: 'Dafra', model: 'Citycom 300i', body: 'scooter', variants: [
        { id: 'df-citycom300', label: '263 / 278 cc HD CVT', y1: 2011, y2: 2025, eng: 'df-scooter-300', fuel: 'gasolina', tank: 10.0, tires: tir('110/70-16', '130/70-16', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Dafra', model: 'Cruisym 300', body: 'scooter', variants: [
        { id: 'df-cruisym300', label: '278 cc ABS CVT', y1: 2021, y2: 2026, eng: 'df-scooter-300', fuel: 'gasolina', tank: 12.0, tires: tir('120/70-14', '140/60-13', 29, 33, 29, 36) }
      ]
    },
    {
      brand: 'Shineray', model: 'Worker 125', body: 'street', variants: [
        { id: 'sh-worker125', label: '123 cc (Standard / Cross)', y1: 2021, y2: 2026, eng: 'sh-125-175', fuel: 'gasolina', tank: 14.0, oilLiters: 0.9, tires: tir('2.75-18', '90/90-18', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Shineray', model: 'Jet 125', body: 'scooter', variants: [
        { id: 'sh-jet125', label: '123 cc (2X / SS Injeção)', y1: 2018, y2: 2026, eng: 'sh-125-175', fuel: 'gasolina', tank: 3.0, oilLiters: 0.9, tires: tir('2.50-17', '80/100-14', 25, 29, 25, 33) }
      ]
    },
    {
      brand: 'Shineray', model: 'SHI 175', body: 'trail', variants: [
        { id: 'sh-shi175', label: '173 cc EFI Injeção', y1: 2023, y2: 2026, eng: 'sh-125-175', fuel: 'gasolina', tank: 15.0, tires: tir('90/90-19', '110/90-17', 22, 25, 22, 29) }
      ]
    },

    /* ===================== DUCATI ===================== */
    {
      brand: 'Ducati', model: 'Scrambler Icon', body: 'naked', variants: [
        { id: 'dc-scrambler800', label: '803 cc L-Twin Desmo (Ar)', y1: 2016, y2: 2026, eng: 'dc-v2-desmo', fuel: 'gasolina', tank: 13.5, tires: tir('110/80 R18', '180/55 R17', 33, 36, 36, 40) }
      ]
    },
    {
      brand: 'Ducati', model: 'Monster', body: 'naked', variants: [
        { id: 'dc-monster-937', label: '797 / 821 / 937 cc L-Twin Desmo', y1: 2015, y2: 2026, eng: 'dc-v2-desmo', fuel: 'gasolina', tank: 14.0, tires: tir('120/70 ZR17', '180/55 ZR17', 34, 36, 36, 42) }
      ]
    },
    {
      brand: 'Ducati', model: 'Multistrada V2', body: 'trail', variants: [
        { id: 'dc-multi-v2', label: '937 cc L-Twin Testastretta (950 / V2 S)', y1: 2019, y2: 2026, eng: 'dc-v2-desmo', fuel: 'gasolina', tank: 20.0, tires: tir('120/70 ZR19', '170/60 ZR17', 35, 36, 36, 42) }
      ]
    },
    {
      brand: 'Ducati', model: 'Multistrada V4', body: 'trail', variants: [
        { id: 'dc-multi-v4', label: '1.158 cc V4 Granturismo (S / Rally / Pikes Peak)', y1: 2022, y2: 2026, eng: 'dc-v4', fuel: 'gasolina', tank: 22.0, oilLiters: 3.6, tires: tir('120/70 ZR19', '170/60 ZR17', 35, 36, 36, 42) }
      ]
    },
    {
      brand: 'Ducati', model: 'Panigale V2', body: 'sport', variants: [
        { id: 'dc-panigale-v2', label: '955 cc Superquadro L-Twin', y1: 2020, y2: 2026, eng: 'dc-v2-desmo', fuel: 'gasolina', tank: 17.0, tires: tir('120/70 ZR17', '180/60 ZR17', 33, 30, 36, 36) }
      ]
    },
    {
      brand: 'Ducati', model: 'Panigale V4', body: 'sport', variants: [
        { id: 'dc-panigale-v4', label: '1.103 cc Desmosedici Stradale V4 (STD / S)', y1: 2018, y2: 2026, eng: 'dc-v4', fuel: 'gasolina', tank: 16.0, tires: tir('120/70 ZR17', '200/60 ZR17', 33, 30, 36, 36) }
      ]
    },

    /* ===================== HARLEY-DAVIDSON ===================== */
    {
      brand: 'Harley-Davidson', model: 'Iron 883', body: 'custom', variants: [
        { id: 'hd-iron883', label: '883 cc Evolution V-Twin (Correia)', y1: 2010, y2: 2021, eng: 'hd-evo', fuel: 'gasolina', tank: 12.5, tires: tir('100/90 B19', '150/80 B16', 36, 40, 36, 42) }
      ]
    },
    {
      brand: 'Harley-Davidson', model: 'Forty-Eight', body: 'custom', variants: [
        { id: 'hd-48-1200', label: '1.202 cc Evolution V-Twin (Correia)', y1: 2011, y2: 2021, eng: 'hd-evo', fuel: 'gasolina', tank: 7.9, tires: tir('130/90 B16', '150/80 B16', 36, 40, 36, 42) }
      ]
    },
    {
      brand: 'Harley-Davidson', model: 'Sportster S', body: 'custom', variants: [
        { id: 'hd-sportsters', label: '1.252 cc Revolution Max 1250T', y1: 2022, y2: 2026, eng: 'hd-revmax', fuel: 'gasolina', tank: 11.8, tires: tir('160/70 TR17', '180/70 R16', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Harley-Davidson', model: 'Fat Bob', body: 'custom', variants: [
        { id: 'hd-fatbob-114', label: '114 (1.868 cc) Milwaukee-Eight', y1: 2018, y2: 2026, eng: 'hd-m8', fuel: 'gasolina', tank: 13.6, tires: tir('150/80-16', '180/70 B16', 36, 40, 36, 42) }
      ]
    },
    {
      brand: 'Harley-Davidson', model: 'Fat Boy', body: 'custom', variants: [
        { id: 'hd-fatboy-114', label: '103 / 114 (1.868 cc) Milwaukee-Eight', y1: 2012, y2: 2026, eng: 'hd-m8', fuel: 'gasolina', tank: 18.9, tires: tir('160/60 R18', '240/40 R18', 36, 42, 36, 42) }
      ]
    },
    {
      brand: 'Harley-Davidson', model: 'Heritage Classic', body: 'custom', variants: [
        { id: 'hd-heritage-114', label: '114 (1.868 cc) Milwaukee-Eight', y1: 2018, y2: 2026, eng: 'hd-m8', fuel: 'gasolina', tank: 18.9, tires: tir('130/90 B16', '150/80 B16', 36, 40, 36, 42) }
      ]
    },
    {
      brand: 'Harley-Davidson', model: 'Street Glide', body: 'custom', variants: [
        { id: 'hd-streetglide', label: '107 / 114 / 117 Milwaukee-Eight Touring', y1: 2017, y2: 2026, eng: 'hd-m8', fuel: 'gasolina', tank: 22.7, tires: tir('130/60 B19', '180/55 B18', 36, 40, 36, 42) }
      ]
    },
    {
      brand: 'Harley-Davidson', model: 'Road Glide', body: 'custom', variants: [
        { id: 'hd-roadglide', label: '114 / 117 Milwaukee-Eight Touring', y1: 2017, y2: 2026, eng: 'hd-m8', fuel: 'gasolina', tank: 22.7, tires: tir('130/60 B19', '180/55 B18', 36, 40, 36, 42) }
      ]
    },
    {
      brand: 'Harley-Davidson', model: 'Pan America 1250', body: 'trail', variants: [
        { id: 'hd-panamerica', label: '1.252 cc Revolution Max 1250 Special', y1: 2022, y2: 2026, eng: 'hd-revmax', fuel: 'gasolina', tank: 21.2, tires: tir('120/70 R19', '170/60 R17', 36, 42, 36, 42) }
      ]
    }
  ];

  /* =========================================================================
   * 3. EXPANSÃO E INTEGRAÇÃO AO CATÁLOGO FIPE (CARROS + MOTOS SEPARADOS)
   * ========================================================================= */
  const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const L = global.RIDE_LIBRARY || (global.RIDE_LIBRARY = []);
  const S = global.RIDE_VEHICLE_SPECS || (global.RIDE_VEHICLE_SPECS = {});

  // Garante kind: 'car' nos itens de carros já carregados
  for (const item of L) {
    if (!item.kind) item.kind = 'car';
  }

  for (const m of MOTO_MODELS) {
    for (const v of m.variants) {
      const base = MOTO_ENGINES[v.eng];
      if (!base) continue;
      const body = v.body || m.body;
      const yearsStr = v.y1 === v.y2 ? String(v.y1) : `${v.y1}–${v.y2}`;
      const libEntry = {
        id: v.id,
        kind: 'moto',
        brand: m.brand,
        model: m.model,
        version: v.label,
        years: yearsStr,
        yearFrom: v.y1,
        yearTo: v.y2,
        body,
        fuel: v.fuel,
        tank: v.tank
      };
      L.push(libEntry);

      const spec = clone(base);
      spec.kind = 'moto';
      spec.engine = v.label;
      if (v.oilLiters && spec.oil) spec.oil.liters = v.oilLiters;
      if (v.tires) spec.tires = clone(v.tires);
      if (v.filters) spec.filters = Object.assign({}, spec.filters || {}, v.filters);
      if (v.notes) spec.notes = v.notes;
      S[v.id] = spec;
    }
  }

  /* Reconstrói RIDE_CATALOG com suporte a filtro por tipo ('car' | 'moto' | 'all') */
  const POPULAR_CARS = ['Chevrolet', 'Volkswagen', 'Fiat', 'Ford', 'Toyota', 'Honda', 'Hyundai', 'Renault', 'Nissan', 'Jeep', 'Peugeot', 'Citroën', 'BYD', 'GWM', 'Caoa Chery', 'Mitsubishi'];
  const POPULAR_MOTOS = ['Honda', 'Yamaha', 'Kawasaki', 'Suzuki', 'BMW', 'Triumph', 'Royal Enfield', 'Bajaj', 'Haojue', 'Dafra', 'Ducati', 'Harley-Davidson', 'KTM', 'Shineray'];

  function buildIndex(kindFilter) {
    const bMap = new Map();
    const mMap = new Map();
    for (const item of L) {
      if (kindFilter && kindFilter !== 'all' && item.kind !== kindFilter) continue;
      const mk = `${item.kind}|||${item.brand}|||${item.model}`;
      if (!mMap.has(mk)) {
        mMap.set(mk, { kind: item.kind, brand: item.brand, model: item.model, body: item.body, variants: [] });
      }
      mMap.get(mk).variants.push(item);
    }
    for (const m of mMap.values()) {
      const y1 = Math.min(...m.variants.map(v => v.yearFrom));
      const y2 = Math.max(...m.variants.map(v => v.yearTo));
      const rec = {
        kind: m.kind,
        brand: m.brand,
        model: m.model,
        body: m.body,
        yearFrom: y1,
        yearTo: y2,
        years: y1 === y2 ? String(y1) : `${y1}–${y2}`,
        variantCount: m.variants.length,
        variants: m.variants
      };
      if (!bMap.has(m.brand)) bMap.set(m.brand, []);
      bMap.get(m.brand).push(rec);
    }
    return bMap;
  }

  const idxCache = {
    car: buildIndex('car'),
    moto: buildIndex('moto'),
    all: buildIndex('all')
  };
  const getMap = (kind = 'car') => idxCache[kind] || idxCache.car;
  const aliases = global.RIDE_ID_ALIASES || {};

  global.RIDE_CATALOG = {
    brands(kind = 'car') {
      const pop = kind === 'moto' ? POPULAR_MOTOS : POPULAR_CARS;
      return [...getMap(kind).entries()]
        .map(([name, models]) => ({ name, modelCount: models.length, variantCount: models.reduce((s, m) => s + m.variantCount, 0) }))
        .sort((a, b) => {
          const ia = pop.indexOf(a.name), ib = pop.indexOf(b.name);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return a.name.localeCompare(b.name, 'pt-BR');
        });
    },
    modelsByBrand(brand, kind = 'car') {
      const list = getMap(kind).get(brand) || [];
      return list.slice().sort((a, b) => a.model.localeCompare(b.model, 'pt-BR'));
    },
    allModels(kind = 'car') {
      const out = [];
      for (const list of getMap(kind).values()) out.push(...list);
      return out.sort((a, b) => (a.brand + ' ' + a.model).localeCompare(b.brand + ' ' + b.model, 'pt-BR'));
    },
    yearsByModel(brand, model, kind = 'car') {
      const m = (getMap(kind).get(brand) || []).find(x => x.model === model);
      if (!m) return [];
      const ys = new Set();
      for (const v of m.variants) {
        for (let y = v.yearFrom; y <= v.yearTo; y++) ys.add(y);
      }
      return [...ys].sort((a, b) => b - a);
    },
    variantsByModelYear(brand, model, year, kind = 'car') {
      const m = (getMap(kind).get(brand) || []).find(x => x.model === model);
      if (!m) return [];
      const yr = Number(year);
      if (!yr) return m.variants.slice();
      return m.variants.filter(v => yr >= v.yearFrom && yr <= v.yearTo);
    },
    resolveId(id) {
      return aliases[id] || id;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
