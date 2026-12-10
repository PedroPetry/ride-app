/* Ride — Base de Veículos & Fichas Técnicas Mecânicas (Brasil · v3 estilo FIPE)
 * Estrutura hierárquica: Marca -> Modelo (separado) -> Ano -> Motorização (separada)
 * 100% offline, compatível com Ride/www/index.html (RIDE_CATALOG + RIDE_LIBRARY + RIDE_VEHICLE_SPECS)
 * Aviso: Valores de referência; confirme sempre no manual do proprietário do veículo.
 */
(function (global) {
  'use strict';

  const oil = (viscosity, type, norm, liters, intervalKm = 10000, intervalMonths = 12, severeKm = 5000) => ({
    viscosity, type, norm, liters, intervalKm, intervalMonths, severeKm
  });
  const tr = (manualSpec, manualLiters, autoSpec = null, autoLiters = null) => ({
    manualSpec, manualLiters, autoSpec, autoLiters
  });
  const flt = (o, a, c, f) => ({ oil: o, air: a, cabin: c, fuel: f });
  const tir = (size, psiFront, psiRear, psiLoadedFront, psiLoadedRear) => ({
    size, psiFront, psiRear, psiLoadedFront, psiLoadedRear
  });
  const fld = (brake, coolant) => ({ brake, coolant });
  const itv = (sparkPlugsKm, beltType, beltKm, brakeFluidMonths = 24) => ({
    sparkPlugsKm, beltType, beltKm, brakeFluidMonths
  });

  const SEV_5K = 'Em uso severo (trânsito intenso ou trajetos curtos), antecipe a troca de óleo para 5.000 km ou 6 meses.';
  const SEV_D = 'Em uso severo (estrada de terra ou carga pesada), antecipe óleo e filtro de diesel para 10.000 km ou 6 meses.';

  /* =========================================================================
   * 1. FAMÍLIAS DE MOTORIZAÇÃO (especificações mecânicas exatas por motor)
   * ========================================================================= */
  const ENGINES = {
    /* ---------- CHEVROLET / GM ---------- */
    'gm-chevette-ohc': {
      engine: 'OHC 8V (Chevette)',
      oil: oil('20W-50', 'Mineral', 'API SJ / SL', 3.5, 5000, 6, 3000),
      transmission: tr('SAE 80W-90 API GL-4 (Diferencial 80W-90 GL-5: 1,1L)', 1.4),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil AR6069 / Fram CA3295', 'Não possui', 'Tecfil GU85 / universal carburado'),
      fluids: fld('DOT 3 / DOT 4', 'Aditivo Inorgânico / Etilenoglicol 50/50'),
      intervals: itv(20000, 'Correia dentada', 50000, 24),
      notes: 'Motor OHC longitudinal de tração traseira. Verifique também o óleo do diferencial traseiro (SAE 80W-90 GL-5) a cada 30.000 km.'
    },
    'gm-opala-4c': {
      engine: '2.5 8V 4 cilindros (151 / 151-S)',
      oil: oil('20W-50', 'Mineral', 'API SJ / SL', 4.0, 5000, 6, 3000),
      transmission: tr('SAE 80W-90 API GL-4 (Diferencial 85W-90 GL-5)', 1.6, 'ATF Dexron II / III', 7.0),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil AR6061', 'Não possui', 'Tecfil GU85 / universal'),
      fluids: fld('DOT 3 / DOT 4', 'Aditivo Inorgânico / Etilenoglicol 50/50'),
      intervals: itv(20000, 'Engrenagens de comando (sem correia)', null, 24),
      notes: 'Motor ferro fundido com comando no bloco por engrenagens. Óleo mineral 20W-50 com troca a cada 5.000 km ou 6 meses.'
    },
    'gm-opala-6c': {
      engine: '4.1 12V 6 cilindros (250 / 250-S)',
      oil: oil('20W-50', 'Mineral', 'API SJ / SL', 4.5, 5000, 6, 3000),
      transmission: tr('SAE 80W-90 API GL-4 (Diferencial 85W-90 GL-5)', 1.8, 'ATF Dexron II / III', 7.5),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil AR6063', 'Não possui', 'Tecfil GU85 / GI04'),
      fluids: fld('DOT 3 / DOT 4', 'Aditivo Etilenoglicol 50/50'),
      intervals: itv(20000, 'Engrenagens de comando (sem correia)', null, 24),
      notes: 'Clássico 6 cilindros em linha (4.1L). Capacidade de 4,5L com filtro (5,0L no Omega 4.1 MPFI com 15W-40).'
    },
    'gm-fam2-8v': {
      engine: 'Família II 1.8 / 2.0 8V (Monza / Kadett / Vectra / Astra)',
      oil: oil('15W-40', 'Semissintético (ou 5W-30 sintético nos FlexPower)', 'API SL / SN', 4.25, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4 (F18 / F17)', 1.8, 'ATF Dexron III (AF20)', 7.0),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil ARL8830', 'Tecfil ACP002', 'Tecfil GI04/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Motor GM Família II. Troque correia dentada, tensor e verifique bomba d\'água a cada 60.000 km. ' + SEV_5K
    },
    'gm-fam2-16v': {
      engine: 'Família II 2.0 / 2.2 / 2.4 16V',
      oil: oil('5W-30', '100% Sintético (ou 15W-40 semissintético)', 'API SN / ACEA A3/B4', 4.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4', 1.9, 'ATF Dexron III / VI', 7.2),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil ARL8830', 'Tecfil ACP002', 'Tecfil GI04/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(30000, 'Correia dentada', 50000, 24),
      notes: 'Motor 16V exige atenção rigorosa à correia dentada e rolamentos (troca preventiva a cada 50.000 km).'
    },
    'gm-fam1-8v': {
      engine: 'Família I 1.0 / 1.4 / 1.6 / 1.8 8V (MPFI / VHC / Econo.Flex)',
      oil: oil('5W-30', '100% Sintético (ou 15W-40 nos modelos até 2005)', 'API SN / GM dexos1', 3.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4 (F15 / F17)', 1.6, 'ATF Dexron VI (se AT)', 6.5),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil ARL8831', 'Tecfil ACP003', 'Tecfil GI04/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Família I GM (VHC, VHC-E, Econo.Flex). Usa 3,5L com filtro; troque a correia dentada a cada 60.000 km. ' + SEV_5K
    },
    'gm-spe4-10': {
      engine: '1.0 8V SPE/4 Flex',
      oil: oil('0W-20', '100% Sintético', 'GM dexos1 Gen 3 / API SP (ou 5W-30 até 2016)', 3.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4', 1.6),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil ARL8832', 'Tecfil ACP005', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Modelos 2017+ usam 0W-20 dexos1; 2013–2016 usam 5W-30 dexos1 (3,5L). ' + SEV_5K
    },
    'gm-spe4-14': {
      engine: '1.4 8V SPE/4 Flex',
      oil: oil('0W-20', '100% Sintético', 'GM dexos1 Gen 3 / API SP (ou 5W-30 até 2016)', 3.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4', 1.6, 'ATF Dexron VI (GF6 6M)', 8.0),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil ARL8832', 'Tecfil ACP005', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Modelos 2017+ usam 0W-20 dexos1; 2013–2016 usam 5W-30 dexos1. Câmbio automático GF6 usa ATF Dexron VI.'
    },
    'gm-spe4-18': {
      engine: '1.8 8V SPE/4 ECO Flex',
      oil: oil('0W-20', '100% Sintético', 'GM dexos1 Gen 3 (ou 5W-30 até 2016)', 3.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4', 1.6, 'ATF Dexron VI (GF6 6M)', 8.0),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil ARL8832', 'Tecfil ACP005', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Motor 1.8 8V SPE/4 (Cobalt / Spin). 2017+ usa 0W-20 dexos1; 2012–2016 usa 5W-30 dexos1. ' + SEV_5K
    },
    'gm-css-10': {
      engine: '1.0 12V Aspirado CSS Prime Flex (3 cil.)',
      oil: oil('5W-30', '100% Sintético', 'GM dexos1 Gen 3 (OBRIGATÓRIO)', 3.75, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4 (6M)', 1.7),
      filters: flt('Tecfil PSL619 / Mann W6025', 'Tecfil ARL8835 / Mann C22040', 'Tecfil ACP007', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(40000, 'Correia dentada banhada a óleo', 240000, 24),
      notes: 'CRÍTICO: Use EXCLUSIVAMENTE óleo homologado GM dexos1 Gen 3 (5W-30). Óleo fora da norma degrada a correia banhada a óleo.'
    },
    'gm-css-10t': {
      engine: '1.0 12V Turbo CSS Prime Flex (3 cil.)',
      oil: oil('5W-30', '100% Sintético', 'GM dexos1 Gen 3 (OBRIGATÓRIO)', 3.75, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4 (6M)', 1.7, 'ATF Dexron VI (GF6 6M)', 8.0),
      filters: flt('Tecfil PSL619 / Mann W6025', 'Tecfil ARL8835 / Mann C22040', 'Tecfil ACP007', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(40000, 'Correia dentada banhada a óleo', 240000, 24),
      notes: 'CRÍTICO: Use EXCLUSIVAMENTE óleo homologado GM dexos1 Gen 3 (5W-30) para preservar a correia banhada a óleo e a turbina.'
    },
    'gm-css-12t': {
      engine: '1.2 12V Turbo CSS Prime Flex (3 cil.)',
      oil: oil('5W-30', '100% Sintético', 'GM dexos1 Gen 3 (OBRIGATÓRIO)', 3.75, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4 (6M)', 1.7, 'ATF Dexron VI (GF6 6M)', 8.0),
      filters: flt('Tecfil PSL619 / Mann W6025', 'Tecfil ARL8835 / Mann C22040', 'Tecfil ACP007', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(40000, 'Correia dentada banhada a óleo', 240000, 24),
      notes: 'CRÍTICO: Motor 1.2 Turbo com correia banhada a óleo exige exclusivamente 5W-30 GM dexos1 Gen 3.'
    },
    'gm-ecotec-18': {
      engine: '1.8 16V Ecotec Flex',
      oil: oil('5W-30', '100% Sintético', 'GM dexos1 Gen 3', 4.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4', 1.8, 'ATF Dexron VI (GF6 6M)', 8.0),
      filters: flt('Tecfil PEL2005 / Mann HU612/2x', 'Tecfil ARL8833', 'Tecfil ACP006', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(40000, 'Correia dentada', 60000, 24),
      notes: 'Motor Ecotec 1.8 16V (Cruze G1 / Tracker G2 2014–2016). Usa filtro refil (PEL2005) e 4,5L de 5W-30 dexos1.'
    },
    'gm-ecotec-14t': {
      engine: '1.4 16V Turbo Ecotec Flex (Injeção Direta)',
      oil: oil('0W-20', '100% Sintético', 'GM dexos1 Gen 3 / API SP (anti-LSPI)', 4.0, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF Dexron VI (GF6 6M)', 8.0),
      filters: flt('Tecfil PSL619 / Mann W6025', 'Tecfil ARL8836', 'Tecfil ACP006', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.4 Turbo injeção direta: exija 0W-20 dexos1 Gen 3 (proteção anti-LSPI). Corrente de comando.'
    },
    'gm-equinox-15t': {
      engine: '1.5 16V Turbo Gasolina (Injeção Direta)',
      oil: oil('0W-20', '100% Sintético', 'GM dexos1 Gen 3 / API SP', 4.0, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF Dexron VI (6M / 8M)', 8.0),
      filters: flt('Tecfil PSL619 / ACDelco PF64', 'Tecfil ARL8838', 'Tecfil ACP006', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.5 Turbo gasolina (4,0L de 0W-20 dexos1 Gen 3). ' + SEV_5K
    },
    'gm-equinox-20t': {
      engine: '2.0 16V Turbo Gasolina (262 cv)',
      oil: oil('5W-30', '100% Sintético', 'GM dexos1 Gen 3 / API SP', 4.7, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF Dexron VI (9M)', 9.0),
      filters: flt('ACDelco PF64 / Mann W7056', 'Tecfil ARL8838', 'Tecfil ACP006', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Motor 2.0 Turbo 262 cv usa 4,7L de 5W-30 dexos1 Gen 3 e câmbio automático de 9 marchas.'
    },
    'gm-captiva-24': {
      engine: '2.4 16V Ecotec Gasolina',
      oil: oil('5W-30', '100% Sintético', 'GM dexos1 Gen 3', 4.7, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF Dexron VI (6M)', 8.2),
      filters: flt('Tecfil PEL2004 / Mann HU6007x', 'Tecfil ARL8837', 'Tecfil ACP009', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Captiva 2.4 Ecotec (4,7L 5W-30). Verifique periodicamente o nível do óleo e do câmbio automático GF6.'
    },
    'gm-captiva-v6': {
      engine: '3.0 / 3.6 V6 24V Gasolina',
      oil: oil('5W-30', '100% Sintético', 'GM dexos1 Gen 3', 5.2, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF Dexron VI (6M)', 8.5),
      filters: flt('Tecfil PSL619 / ACDelco PF63', 'Tecfil ARL8837', 'Tecfil ACP009', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Motor V6 (5,2L de 5W-30). Troque o fluido do câmbio automático a cada 60.000 km.'
    },
    'gm-s10-25flex': {
      engine: '2.5 16V SIDI Flex (Injeção Direta)',
      oil: oil('5W-30', '100% Sintético', 'GM dexos1 Gen 3', 4.7, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4 (6M)', 2.4, 'ATF Dexron VI (6M)', 9.5),
      filters: flt('ACDelco PF64 / Tecfil PSL619', 'Tecfil ARL8834', 'Tecfil ACP008', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'S10 2.5 Flex injeção direta (4,7L de 5W-30 dexos1). ' + SEV_5K
    },
    'gm-s10-24flex': {
      engine: '2.4 8V FlexPower',
      oil: oil('5W-30', '100% Sintético (ou 15W-40 Semi)', 'API SN / GM dexos1', 4.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 API GL-4 (Diferencial 85W-90 GL-5)', 2.2),
      filters: flt('Tecfil PSL619 / Mann W712/22', 'Tecfil ARL8834', 'Tecfil ACP008', 'Tecfil GI04/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Motor 2.4 8V Família II longitudinal (S10 / Blazer). Troque correia dentada a cada 60.000 km.'
    },
    'gm-duramax-28d': {
      engine: '2.8 16V Duramax Turbo Diesel',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'GM dexos2 / ACEA C3', 5.7, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 GL-4 (6M)', 2.5, 'ATF Dexron VI (6M / 8M)', 10.5),
      filters: flt('Tecfil PEL2008 / Mann HU711/51x', 'Tecfil ARL8834 / Mann C27012', 'Tecfil ACP008', 'Tecfil PEC3023'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(null, 'Correia dentada', 160000, 24),
      notes: 'S10 / Trailblazer 2.8 Duramax: exige 5W-30 dexos2 (5,7L) para proteger DPF. Troque filtro de diesel a cada 10.000 km.'
    },
    'gm-mwm-28d': {
      engine: '2.8 Turbo Diesel MWM Sprint',
      oil: oil('15W-40', 'Mineral / Semissintético Diesel', 'API CI-4 / ACEA E7', 7.5, 10000, 12, 5000),
      transmission: tr('SAE 80W-90 / ATF Dexron III (ZF/Eaton)', 2.4),
      filters: flt('Tecfil PSL339 / Mann W940/25', 'Tecfil ARS8830', 'Tecfil ACP008', 'Tecfil PSC410'),
      fluids: fld('DOT 4', 'Aditivo Orgânico 50/50'),
      intervals: itv(null, 'Engrenagens de comando (sem correia)', null, 24),
      notes: 'Motor MWM Sprint 2.8 (S10 / Blazer até 2011): comando por engrenagens, 7,5L de 15W-40 API CI-4.'
    },
    'gm-silverado-v8': {
      engine: '5.3 V8 EcoTec3 Gasolina',
      oil: oil('0W-20', '100% Sintético', 'GM dexos1 Gen 3 / API SP', 7.6, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF Dexron ULV (10M)', 11.0),
      filters: flt('ACDelco PF63 / Wega WO-133', 'ACDelco A3244C', 'ACDelco CF196', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Dex-Cool (50/50)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Silverado 5.3 V8 com desativação dinâmica de cilindros (DFM): use exclusivamente 0W-20 dexos1 Gen 3 (7,6L).'
    },

    /* ---------- VOLKSWAGEN ---------- */
    'vw-ar-1600': {
      engine: '1.3 / 1.5 / 1.6 Boxer Refrigerado a Ar (Fusca / Brasília / Kombi)',
      oil: oil('20W-50', 'Mineral', 'API SJ / SL (com zinco ZDDP)', 2.5, 5000, 6, 3000),
      transmission: tr('SAE 80W-90 API GL-4 (Câmbio/Diferencial)', 2.5),
      filters: flt('Peneira lavável no cárter (sem filtro de papel)', 'Filtro de ar seco ou banho de óleo', 'Não possui', 'Tecfil GU85 / universal'),
      fluids: fld('DOT 3 / DOT 4', 'Refrigerado a ar (não usa água/aditivo)'),
      intervals: itv(15000, 'Engrenagens de comando (sem correia)', null, 24),
      notes: 'Motor VW a ar leva apenas 2,5L de óleo mineral 20W-50. Limpe a peneira do cárter a cada troca (3.000 a 5.000 km) e regule válvulas a cada 10.000 km.'
    },
    'vw-ap': {
      engine: '1.6 / 1.8 / 2.0 8V AP (Alta Performance)',
      oil: oil('20W-50', 'Mineral (ou 15W-40 Semissintético)', 'API SL / SN', 3.5, 5000, 6, 4000),
      transmission: tr('SAE 75W-90 / 80W-90 API GL-4', 2.0),
      filters: flt('Tecfil PSL560 / Mann W719/4', 'Tecfil ARL6090', 'Não possui / opcional', 'Tecfil GI04/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12 (50/50)'),
      intervals: itv(25000, 'Correia dentada', 50000, 24),
      notes: 'Clássico motor VW AP (longitudinal). Usa 3,5L com filtro (3,8L nos 2.0). Troca de correia dentada simples a cada 50.000 km.'
    },
    'vw-ea111-10': {
      engine: '1.0 8V EA111 VHT Flex',
      oil: oil('5W-40', '100% Sintético', 'VW 502 00 / API SN', 3.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (MQ200)', 1.9),
      filters: flt('Tecfil PSL545 / Mann W712/53', 'Tecfil ARL6096 / Mann C2998', 'Tecfil ACP706', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12 / G13 (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'EA111 exige 5W-40 100% sintético norma VW 502 00 (3,5L) e trocas rigorosas a cada 5.000–7.500 km para evitar borra e desgaste de comando.'
    },
    'vw-ea111-14': {
      engine: '1.4 8V EA111 TotalFlex (Kombi)',
      oil: oil('5W-40', '100% Sintético', 'VW 502 00 / API SN', 4.0, 10000, 12, 5000),
      transmission: tr('SAE 80W-90 API GL-4', 2.5),
      filters: flt('Tecfil PSL545 / Mann W712/53', 'Tecfil ARL6094', 'Não possui', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12 (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Kombi 1.4 Flex (refrigerada a água): 4,0L de 5W-40 VW 502 00. Atenção ao sistema de arrefecimento (tubulação longa até o radiador dianteiro).'
    },
    'vw-ea111-16': {
      engine: '1.6 8V EA111 VHT Flex',
      oil: oil('5W-40', '100% Sintético', 'VW 502 00 / API SN', 4.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (MQ200)', 1.9),
      filters: flt('Tecfil PSL545 / Mann W712/53', 'Tecfil ARL6096 / Mann C2998', 'Tecfil ACP706', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12 / G13 (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Motor 1.6 8V EA111 (4,0L de 5W-40 VW 502 00). ' + SEV_5K
    },
    'vw-ea113-20': {
      engine: '2.0 8V EA113 TotalFlex',
      oil: oil('5W-40', '100% Sintético', 'VW 502 00 / API SN', 4.2, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (MQ250)', 2.0, 'ATF T-WS (Tiptronic AQ250 6M)', 6.5),
      filters: flt('Tecfil PSL560 / Mann W719/30', 'Tecfil ARL6091', 'Tecfil ACP706', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12 / G13 (50/50)'),
      intervals: itv(40000, 'Correia dentada', 90000, 24),
      notes: 'Motor 2.0 8V aspirado (Jetta Comfortline 2011–2016 / Golf Mk4 / Bora / Polo 2.0): robusto, 4,2L de 5W-40 VW 502 00.'
    },
    'vw-ea211-10mpi': {
      engine: '1.0 12V MPI EA211 Flex (3 cil.)',
      oil: oil('5W-40', '100% Sintético (ou 0W-20 VW 508 88 nos 2022+)', 'VW 508 88', 3.4, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (MQ200)', 1.9),
      filters: flt('Tecfil PSL560 / Mann W712/95', 'Tecfil ARL6096 / Mann C2998', 'Tecfil ACP102', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12evo / G13 (50/50)'),
      intervals: itv(40000, 'Correia dentada', 120000, 24),
      notes: 'Motor EA211 1.0 3 cil. aspirado (3,4L). Modelos 2022+ saem de fábrica com 0W-20 norma VW 508 88.'
    },
    'vw-ea211-16msi': {
      engine: '1.6 16V MSI EA211 Flex',
      oil: oil('5W-40', '100% Sintético (ou 0W-20 VW 508 88 nos 2022+)', 'VW 508 88', 4.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (MQ200)', 1.9, 'ATF T-WS (AQ160 6M)', 5.5),
      filters: flt('Tecfil PSL560 / Mann W712/95', 'Tecfil ARL6079 / Mann C27009', 'Tecfil ACP102', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12evo / G13 (50/50)'),
      intervals: itv(40000, 'Correia dentada', 120000, 24),
      notes: 'Motor 1.6 16V MSI EA211 (4,0L). Correia dentada reforçada com troca prevista aos 120.000 km (inspecionar aos 60.000 km).'
    },
    'vw-ea211-10tsi': {
      engine: '1.0 12V TSI EA211 Flex (170 / 200 TSI)',
      oil: oil('5W-40', '100% Sintético (ou 0W-20 VW 508 88 nos 2022+)', 'VW 508 88 (OBRIGATÓRIO)', 4.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (MQ200)', 1.9, 'ATF T-WS (AQ160 / AQ250 6M)', 6.0),
      filters: flt('Tecfil PSL560 / Mann W712/95', 'Tecfil ARL6079 / Mann C27009', 'Tecfil ACP102', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12evo / G13 (50/50)'),
      intervals: itv(40000, 'Correia dentada', 120000, 24),
      notes: 'Motor 1.0 TSI injeção direta exige norma VW 508 88 (4,0L). Modelos 2022+ usam 0W-20 VW 508 88; até 2021 usam 5W-40 VW 508 88.'
    },
    'vw-ea211-14tsi': {
      engine: '1.4 16V 250 TSI EA211 Flex',
      oil: oil('5W-40', '100% Sintético (ou 0W-20 VW 508 88 nos 2022+)', 'VW 508 88', 4.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (MQ250)', 2.0, 'ATF T-WS (AQ250 6M) / DSG DQ200', 6.5),
      filters: flt('Tecfil PSL560 / Mann W712/95', 'Tecfil ARL6079 / Mann C27009', 'Tecfil ACP210', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12evo (50/50)'),
      intervals: itv(40000, 'Correia dentada', 120000, 24),
      notes: 'Motor 1.4 250 TSI (EA211) usa 4,3L com filtro. Diferente do 2.0 EA888: usa correia dentada (120.000 km) e câmbio Tiptronic AQ250.'
    },
    'vw-25-5cil': {
      engine: '2.5 20V Aspirado 5 cilindros (Gasolina)',
      oil: oil('5W-40', '100% Sintético', 'VW 502 00', 6.0, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF T-WS (Tiptronic 09G 6M)', 7.0),
      filters: flt('Tecfil PEL673 / Mann HU719/6x', 'Tecfil ARL6092', 'Tecfil ACP706', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12 / G13 (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Clássico 2.5 5 cilindros (Jetta Mk5): leva 6,0L de 5W-40 VW 502 00 e usa filtro refil.'
    },
    'vw-ea888-20tsi': {
      engine: '2.0 16V TSI EA888 (200 / 211 / 220 cv) Gasolina',
      oil: oil('5W-40', '100% Sintético', 'VW 502 00 / ACEA A3/B4', 4.7, 10000, 12, 5000),
      transmission: tr(null, null, 'Fluido DSG G 052 182 (DQ250 6M banhado a óleo)', 6.0),
      filters: flt('Mann W719/45 (Gen2) / HU6013z (Gen3)', 'Tecfil ARL6078 / Mann C30005', 'Tecfil ACP210', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12evo / G13 (50/50)'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Motor 2.0 TSI EA888: Gen2 (200 cv) usa 4,7L e filtro blindado; Gen3 (211/220 cv) usa 5,7L e filtro refil HU6013z. Troque o óleo do câmbio DSG (DQ250) a cada 60.000 km!'
    },
    'vw-ea888-gli': {
      engine: '2.0 16V 350 TSI EA888 Gen3 (230 / 231 cv) Gasolina',
      oil: oil('0W-20', '100% Sintético', 'VW 508 00 (ou 5W-40 VW 502 00 nos 2019–2021)', 5.7, 10000, 12, 5000),
      transmission: tr(null, null, 'Fluido DSG (DQ250 6M / DQ381 7M — troca a cada 60.000 km)', 6.0),
      filters: flt('Mann HU6013z / Mahle OX1217D', 'Mann C30005 / Tecfil ARL6078', 'Tecfil ACP210', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico G12evo (50/50)'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'EA888 Gen3 (Jetta GLI / Golf GTI / Tiguan R-Line): usa 5,7L de óleo e filtro refil. Troca do óleo do câmbio DSG banhado a óleo obrigatória a cada 60.000 km.'
    },
    'vw-18t-20v': {
      engine: '1.8 20V Turbo (EA113) Gasolina',
      oil: oil('5W-40', '100% Sintético', 'VW 502 00', 4.5, 5000, 6, 4000),
      transmission: tr('SAE 75W-90 API GL-4', 2.0, 'ATF Tiptronic G 052 162', 7.0),
      filters: flt('Mann W719/30 / Tecfil PSL560', 'Tecfil ARL6091', 'Tecfil ACP706', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G12 (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Golf GTI Mk4 / Audi A3 1.8T 20V: motor sensível a borra, troque 5W-40 sintético VW 502 00 a cada 5.000 km.'
    },
    'vw-tdi-20': {
      engine: '2.0 16V TDI Turbo / Biturbo Diesel',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'VW 507 00 / ACEA C3', 7.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4 (6M)', 2.2, 'ZF 8HP (Lifeguard 8)', 8.5),
      filters: flt('Tecfil PEL675 / Mann HU7008z', 'Tecfil ARS2869 / Mann C28136/1', 'Tecfil ACP103', 'Tecfil PSC752'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G13 (50/50)'),
      intervals: itv(null, 'Correia dentada', 90000, 24),
      notes: 'Amarok 2.0 TDI exige óleo Low SAPS VW 507 00 (7,0L) para não entupir DPF. Troque correia dentada aos 90.000 km.'
    },
    'vw-tdi-30v6': {
      engine: '3.0 V6 24V TDI Turbo Diesel',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'VW 507 00 / ACEA C3', 8.0, 10000, 12, 5000),
      transmission: tr(null, null, 'ZF 8HP (Lifeguard 8)', 8.5),
      filters: flt('Mann HU7012z / Tecfil PEL678', 'Tecfil ARS2869 / Mann C28136/1', 'Tecfil ACP103', 'Tecfil PSC752'),
      fluids: fld('DOT 4', 'Aditivo Orgânico G13 (50/50)'),
      intervals: itv(null, 'Corrente de comando', null, 24),
      notes: 'Amarok V6 3.0 TDI usa 8,0L de 5W-30 VW 507 00 e corrente de comando (sem correia dentada).'
    },

    /* ---------- FIAT / JEEP / RAM / STELLANTIS ---------- */
    'fiat-fiasa': {
      engine: '1.0 / 1.3 / 1.5 8V Fiasa',
      oil: oil('20W-50', 'Mineral (ou 15W-40 Semissintético)', 'API SJ / SL', 3.5, 5000, 6, 4000),
      transmission: tr('SAE 80W-90 API GL-4', 2.0),
      filters: flt('Tecfil PSL55 / Mann W712/16', 'Tecfil AR9620', 'Não possui', 'Tecfil GI04/7'),
      fluids: fld('DOT 3 / DOT 4', 'Paraflu Orgânico / Inorgânico 50/50'),
      intervals: itv(20000, 'Correia dentada', 50000, 24),
      notes: 'Clássico motor Fiat Fiasa (147 / Uno Mille antigo / Palio 1996–2000 / Premio / Elba). Troca simples a cada 5.000 km.'
    },
    'fiat-fire-10': {
      engine: '1.0 8V Fire / Fire Evo Flex',
      oil: oil('5W-30', '100% Sintético (ou 15W-40 Semi nos até 2010)', 'Fiat 9.55535-G1 / API SN', 2.7, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.0),
      filters: flt('Tecfil PSL55 / Mann W610/3', 'Tecfil ARL4150', 'Tecfil ACP906', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico UP 50/50'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Motor Fire 1.0 usa apenas 2,7L com filtro (não coloque 3 litros inteiros). Troque correia dentada e tensor a cada 60.000 km.'
    },
    'fiat-fire-14': {
      engine: '1.4 8V Fire / Fire Evo Flex',
      oil: oil('5W-30', '100% Sintético', 'Fiat 9.55535-G1 / API SN', 2.7, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.0),
      filters: flt('Tecfil PSL55 / Mann W610/3', 'Tecfil ARL4150', 'Tecfil ACP906', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico UP 50/50'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Motor Fire 1.4 8V usa 2,7L com filtro. Troque correia dentada a cada 60.000 km. ' + SEV_5K
    },
    'fiat-firefly-10': {
      engine: '1.0 6V Firefly Flex (3 cil.)',
      oil: oil('0W-20', '100% Sintético', 'Fiat 9.55535-GSX / API SP / ILSAC GF-6', 3.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.0),
      filters: flt('Tecfil PSL56 / Mann W712/30', 'Tecfil ARL4158', 'Tecfil ACP907', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico OAT 50/50'),
      intervals: itv(30000, 'Corrente de comando', null, 24),
      notes: 'Firefly 1.0 3 cil.: exatamente 3,0L de 0W-20 API SP (GSX) e corrente de comando. ' + SEV_5K
    },
    'fiat-firefly-13': {
      engine: '1.3 8V Firefly Flex (4 cil.)',
      oil: oil('0W-20', '100% Sintético', 'Fiat 9.55535-GSX / API SP / ILSAC GF-6', 3.4, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.0, 'CVT Aisin (NS-3 / FE)', 7.0),
      filters: flt('Tecfil PSL56 / Mann W712/30', 'Tecfil ARL4158', 'Tecfil ACP907', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico OAT 50/50'),
      intervals: itv(30000, 'Corrente de comando', null, 24),
      notes: 'Firefly 1.3 4 cil.: 3,4L de 0W-20 API SP (GSX) e corrente de comando. ' + SEV_5K
    },
    'fiat-etorq-16': {
      engine: '1.6 16V E.torQ Flex',
      oil: oil('5W-30', '100% Sintético', 'Fiat 9.55535-G1 / API SN', 4.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.0),
      filters: flt('Tecfil PEL119 / Mann HU711/6z', 'Tecfil ARL4155', 'Tecfil ACP906', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico UP 50/50'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Motor E.torQ 1.6 16V usa 4,3L de 5W-30, filtro refil PEL119 e corrente de comando.'
    },
    'fiat-etorq-18': {
      engine: '1.8 16V E.torQ / E.torQ Evo Flex',
      oil: oil('5W-30', '100% Sintético', 'Fiat 9.55535-G1 / API SN', 4.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.0, 'ATF AW-1 (Aisin AT6 6M)', 6.5),
      filters: flt('Tecfil PEL119 / Mann HU711/6z', 'Tecfil ARL4155', 'Tecfil ACP906', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico UP 50/50'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Motor E.torQ 1.8 16V (Renegade / Toro / Argo / Cronos / Strada / Bravo / Linea): 4,3L de 5W-30 e corrente de comando. No AT6, fique atento ao trocador de calor.'
    },
    'fiat-tjet-14': {
      engine: '1.4 16V T-Jet Turbo Gasolina',
      oil: oil('5W-40', '100% Sintético', 'Fiat 9.55535-S2 / ACEA C3', 3.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4', 2.0),
      filters: flt('Tecfil PEL118 / Mann HU614x', 'Tecfil ARL4154', 'Tecfil ACP906', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico UP 50/50'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Punto / Bravo T-Jet: usa 3,3L de 5W-40 ACEA C3 (norma S2) e velas de irídio.'
    },
    'fiat-t200-10': {
      engine: '1.0 12V GSE Turbo 200 Flex (3 cil.)',
      oil: oil('0W-30', '100% Sintético', 'Fiat 9.55535-GS1 / ACEA C2 / API SP', 4.0, 10000, 12, 5000),
      transmission: tr(null, null, 'CVT Aisin (7 marchas simuladas)', 7.2),
      filters: flt('Tecfil PSL56 / Mann W712/30', 'Tecfil ARL4162 / Wega FAP4061', 'Tecfil ACP907', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico OAT 50/50'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Motor Turbo 200 (Stellantis: Pulse / Fastback / Strada / 208 / 2008 / C3 / Basalt): exige 0W-30 norma GS1 / ACEA C2 (4,0L).'
    },
    'fiat-t270-13': {
      engine: '1.3 16V GSE Turbo 270 Flex (4 cil.)',
      oil: oil('0W-30', '100% Sintético', 'Fiat 9.55535-GS1 / ACEA C2 / API SP', 4.3, 12000, 12, 6000),
      transmission: tr(null, null, 'ATF AW-1 (Aisin AT6 6M)', 6.5),
      filters: flt('Tecfil PSL56 / Mann W712/30', 'Tecfil ARL4159 / Wega FAP4058', 'Tecfil ACP908', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico OAT 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Motor T270 1.3 Turbo (185 cv): exige 4,3L de 0W-30 GS1 / ACEA C2. Intervalo de 12.000 km (6.000 km em uso severo).'
    },
    'fiat-multijet-20d': {
      engine: '2.0 16V MultiJet Turbo Diesel (TD350 / TD380)',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'Fiat 9.55535-DS1 / ACEA C2', 4.6, 20000, 12, 10000),
      transmission: tr(null, null, 'ZF 9HP (Lifeguard 9)', 6.5),
      filters: flt('Tecfil PEL677 / Mann HU8006z', 'Tecfil ARL4156 / Mann C24026', 'Tecfil ACP908', 'Tecfil PEC3041'),
      fluids: fld('DOT 4', 'Paraflu Orgânico OAT 50/50'),
      intervals: itv(null, 'Correia dentada', 100000, 24),
      notes: 'Motor 2.0 Diesel Stellantis exige 5W-30 Low SAPS (ACEA C2 / DS1) para preservar o DPF. ' + SEV_D
    },
    'fiat-titano-22d': {
      engine: '2.2 16V Turbo Diesel',
      oil: oil('0W-30', '100% Sintético Low SAPS', 'PSA B71 2312 / ACEA C2', 6.2, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 GL-4 (6M)', 2.4, 'ATF AW-1 (Aisin 6M / ZF 8M)', 8.5),
      filters: flt('Tecfil PEL715 / Mann HU711/51x', 'Tecfil ARL4165', 'Tecfil ACP914', 'Tecfil PEC3045'),
      fluids: fld('DOT 4', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(null, 'Correia dentada', 120000, 24),
      notes: 'Fiat Titano / Rampage 2.2 Diesel: óleo Low SAPS ACEA C2 (6,2L). ' + SEV_D
    },
    'fiat-marea-5c': {
      engine: '2.0 / 2.4 20V 5 cilindros (Fivetech) Gasolina',
      oil: oil('15W-40', 'Semissintético (ou 5W-40 Sintético)', 'API SN / ACEA A3/B4', 4.9, 5000, 6, 4000),
      transmission: tr('SAE 75W-80 API GL-4', 2.0),
      filters: flt('Tecfil PSL55 / Mann W712/16', 'Tecfil ARL4142', 'Tecfil ACP901', 'Tecfil GI04/7'),
      fluids: fld('DOT 4', 'Paraflu Orgânico 50/50'),
      intervals: itv(30000, 'Correia dentada', 50000, 24),
      notes: 'Fivetech 5 cilindros: troque óleo a cada 5.000 km e correia dentada rigorosamente a cada 50.000 km.'
    },
    'fiat-tempra-20': {
      engine: '2.0 8V / 16V Gasolina',
      oil: oil('20W-50', 'Mineral (ou 15W-40 Semissintético)', 'API SJ / SL', 4.5, 5000, 6, 4000),
      transmission: tr('SAE 80W-90 API GL-4', 2.0),
      filters: flt('Tecfil PSL55 / Mann W712/16', 'Tecfil ARL4140', 'Não possui', 'Tecfil GI04/7'),
      fluids: fld('DOT 4', 'Paraflu 50/50'),
      intervals: itv(25000, 'Correia dentada', 50000, 24),
      notes: 'Motor Lampredi 2.0 (Tempra): 4,5L com filtro, troca de correia dentada a cada 50.000 km.'
    },
    'jeep-tigershark-20': {
      engine: '2.0 16V Tigershark Flex',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A / MS-6395', 4.7, 12000, 12, 6000),
      transmission: tr(null, null, 'ATF AW-1 (Aisin AT6 6M)', 6.5),
      filters: flt('Tecfil PSL145 / Mopar MO-899', 'Tecfil ARL4156', 'Tecfil ACP908', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Mopar OAT (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Compass 2.0 Flex (2017–2021): 4,7L de 5W-30. Atenção ao trocador de calor do câmbio AT6.'
    },
    'jeep-hurricane-20': {
      engine: '2.0 16V Turbo Hurricane 4 Gasolina (272 cv)',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A / MS-13340', 5.0, 12000, 12, 6000),
      transmission: tr(null, null, 'ZF 9HP / 8HP (Lifeguard 8/9)', 7.5),
      filters: flt('Mopar MO-339 / Mann W7030', 'Tecfil ARL4164', 'Tecfil ACP908', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Mopar OAT (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Motor 2.0 Turbo Hurricane 272 cv (Rampage / Compass / Commander / Wrangler): exige 5W-30 MS-13340 (5,0L) e gasolina de boa qualidade.'
    },
    'jeep-pentastar-36': {
      engine: '3.6 V6 24V Pentastar Gasolina',
      oil: oil('5W-20', '100% Sintético (ou 0W-20 nos 2018+)', 'MS-6395 / API SP', 5.6, 12000, 12, 6000),
      transmission: tr(null, null, 'ZF 8HP (Lifeguard 8)', 8.5),
      filters: flt('Mopar MO-349 / Mann HU7018z', 'Mann C30130', 'Tecfil ACP909', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Mopar OAT (50/50)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Motor Pentastar 3.6 V6 (Wrangler / Grand Cherokee / Journey): 5,6L de 5W-20 / 0W-20.'
    },
    'ram-hemi-57': {
      engine: '5.7 V8 HEMI Gasolina (400 cv)',
      oil: oil('5W-20', '100% Sintético', 'MS-6395 / API SP', 6.6, 12000, 12, 6000),
      transmission: tr(null, null, 'ZF 8HP75 (Lifeguard 8)', 9.0),
      filters: flt('Mopar MO-339 / Mann W7030', 'Mopar 68386779AA', 'Mopar 68406048AA', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Mopar OAT 10 Anos (50/50)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Motor 5.7 V8 HEMI com MDS (desativação de cilindros): use estritamente 5W-20 (6,6L).'
    },
    'ram-cummins-67': {
      engine: '6.7 24V Turbo Diesel Cummins (6 cil.)',
      oil: oil('15W-40', 'Sintético / Semissintético Diesel (ou 10W-30 CK-4)', 'API CK-4 / CES 20086', 11.4, 24000, 12, 12000),
      transmission: tr(null, null, 'ATF+4 (68RFE / Aisin AS69RC)', 13.0),
      filters: flt('Fleetguard LF16035 / Mopar MO-285', 'Mopar 68517554AA', 'Mopar 68406048AA', 'Mopar 68157291AA (duplo)'),
      fluids: fld('DOT 4', 'Mopar OAT 50/50'),
      intervals: itv(null, 'Engrenagens de comando (sem correia)', null, 24),
      notes: 'RAM 2500 / 3500 Cummins 6.7: 11,4L de óleo API CK-4 e dois filtros de diesel (frontal e chassi).'
    },

    /* ---------- FORD ---------- */
    'ford-cht': {
      engine: '1.6 8V CHT / AE (Corcel / Del Rey / Escort / Pampa)',
      oil: oil('20W-50', 'Mineral', 'API SJ / SL', 3.5, 5000, 6, 3000),
      transmission: tr('SAE 80W-90 API GL-4', 2.2),
      filters: flt('Tecfil PSL55 / Mann W712/16', 'Tecfil AR6064', 'Não possui', 'Tecfil GU85 / universal'),
      fluids: fld('DOT 3 / DOT 4', 'Aditivo Etilenoglicol 50/50'),
      intervals: itv(20000, 'Corrente de comando', null, 24),
      notes: 'Clássico motor Ford CHT (comando no bloco por corrente): 3,5L de óleo mineral 20W-50.'
    },
    'ford-rocam-10': {
      engine: '1.0 8V Zetec Rocam Flex',
      oil: oil('5W-30', '100% Sintético (ou Semissintético)', 'Ford WSS-M2C913-C / API SN', 4.1, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 API GL-4 (IB5)', 2.3),
      filters: flt('Tecfil PSL145 / Mann W7015', 'Tecfil ARL7101', 'Tecfil ACP720', 'Tecfil GI04/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(30000, 'Corrente de comando', null, 24),
      notes: 'Zetec Rocam usa corrente de comando e 4,1L de 5W-30. Atenção redobrada à carcaça da válvula termostática (evite superaquecimento).'
    },
    'ford-rocam-16': {
      engine: '1.6 8V Zetec Rocam Flex',
      oil: oil('5W-30', '100% Sintético', 'Ford WSS-M2C913-C / D / API SN', 4.1, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 API GL-4 (IB5)', 2.3),
      filters: flt('Tecfil PSL145 / Mann W7015', 'Tecfil ARL7101', 'Tecfil ACP720', 'Tecfil GI04/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(30000, 'Corrente de comando', null, 24),
      notes: 'Zetec Rocam 1.6 (Fiesta / Ka / EcoSport G1 / Courier / Focus Mk1): corrente de comando, 4,1L de 5W-30.'
    },
    'ford-tivct-10': {
      engine: '1.0 12V Ti-VCT Flex (3 cil.)',
      oil: oil('5W-20', '100% Sintético', 'Ford WSS-M2C948-B (OBRIGATÓRIO)', 4.05, 10000, 12, 5000),
      transmission: tr('SAE 75W FE API GL-4 (IB5)', 2.3),
      filters: flt('Tecfil PSL145 / Mann W7015', 'Tecfil ARL7108', 'Tecfil ACP722', 'Tecfil GI50/7'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(40000, 'Correia dentada banhada a óleo', 240000, 24),
      notes: 'CRÍTICO: Ford Ka 1.0 3 cil. possui correia banhada a óleo — use EXCLUSIVAMENTE 5W-20 norma WSS-M2C948-B (4,05L).'
    },
    'ford-sigma-15': {
      engine: '1.5 16V Sigma Flex',
      oil: oil('5W-30', '100% Sintético', 'Ford WSS-M2C913-D / API SN', 4.05, 10000, 12, 5000),
      transmission: tr('SAE 75W FE API GL-4 (IB5)', 2.3),
      filters: flt('Tecfil PSL145 / Mann W7015', 'Tecfil ARL7104', 'Tecfil ACP721', 'Tecfil GI50/7'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(40000, 'Correia dentada', 160000, 24),
      notes: 'Motor Sigma 1.5 16V (Ka / New Fiesta): 4,05L de 5W-30 WSS-M2C913-D. Correia dentada seca (troca recomendada aos 100.000–160.000 km).'
    },
    'ford-sigma-16': {
      engine: '1.6 16V Sigma Ti-VCT Flex',
      oil: oil('5W-30', '100% Sintético', 'Ford WSS-M2C913-D / API SN', 4.05, 10000, 12, 5000),
      transmission: tr('SAE 75W FE API GL-4 (IB5)', 2.3, 'Dual-Clutch PowerShift (seco, óleo interno 1,7L)', 1.7),
      filters: flt('Tecfil PSL145 / Mann W7015', 'Tecfil ARL7104', 'Tecfil ACP721', 'Tecfil GI50/7'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(40000, 'Correia dentada', 160000, 24),
      notes: 'Motor Sigma 1.6 16V (New Fiesta / Focus / EcoSport): 4,05L de 5W-30 WSS-M2C913-D.'
    },
    'ford-dragon-15': {
      engine: '1.5 12V Dragon Ti-VCT Flex (3 cil.)',
      oil: oil('5W-20', '100% Sintético', 'Ford WSS-M2C948-B (OBRIGATÓRIO)', 4.1, 10000, 12, 5000),
      transmission: tr('SAE 75W FE (MX65)', 1.7, 'ATF Mercon ULV (6F15 6M)', 8.0),
      filters: flt('Tecfil PSL145 / Mann W7015', 'Tecfil ARL7109', 'Tecfil ACP722', 'Tecfil GI50/7'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(40000, 'Correia dentada banhada a óleo', 240000, 24),
      notes: 'CRÍTICO: Motor 1.5 Dragon 3 cil. (Ka / EcoSport 2018+) tem correia banhada a óleo — exija 5W-20 WSS-M2C948-B.'
    },
    'ford-duratec-20': {
      engine: '2.0 16V Duratec Flex / Direct Flex',
      oil: oil('5W-30', '100% Sintético', 'Ford WSS-M2C913-D / API SP', 4.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 API GL-4', 2.0, 'ATF Mercon LV (6F35) / PowerShift', 8.5),
      filters: flt('Tecfil PSL145 / Mann W7015', 'Tecfil ARL7105', 'Tecfil ACP723', 'Tecfil GI50/7'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Duratec 2.0 / 2.0 Direct Flex (Focus / EcoSport): 4,3L de 5W-30 e corrente de comando.'
    },
    'ford-ecoboost-10': {
      engine: '1.0 12V EcoBoost Turbo Gasolina',
      oil: oil('5W-20', '100% Sintético', 'Ford WSS-M2C948-B (OBRIGATÓRIO)', 4.1, 10000, 12, 5000),
      transmission: tr(null, null, 'PowerShift 6M', 1.7),
      filters: flt('Mann W7015 / Tecfil PSL145', 'Tecfil ARL7104', 'Tecfil ACP721', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(40000, 'Correia dentada banhada a óleo', 200000, 24),
      notes: 'EcoBoost 1.0 (New Fiesta): obrigatório 5W-20 WSS-M2C948-B por conta da correia banhada a óleo.'
    },
    'ford-ecoboost-15': {
      engine: '1.5 16V EcoBoost Turbo Gasolina',
      oil: oil('5W-30', '100% Sintético', 'Ford WSS-M2C961-A1 / API SP', 4.5, 10000, 12, 5000),
      transmission: tr(null, null, 'DCT 7M banhada a óleo / CVT', 6.0),
      filters: flt('Motorcraft FL-910S / Mann W7015', 'Tecfil ARL7115', 'Tecfil ACP727', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft Amarelo 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Territory 1.5 EcoBoost: 4,5L de 5W-30 API SP. ' + SEV_5K
    },
    'ford-ecoboost-20': {
      engine: '2.0 16V EcoBoost Turbo Gasolina',
      oil: oil('5W-30', '100% Sintético', 'Ford WSS-M2C961-A1 / API SP', 5.4, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF Mercon ULV / LV (6M / 8M)', 9.0),
      filters: flt('Motorcraft FL-910S / Mann W7015', 'Tecfil ARL7112', 'Tecfil ACP726', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Motor 2.0 EcoBoost (Fusion / Maverick / Bronco Sport): 5,4L de 5W-30 API SP. Use gasolina de alta octanagem.'
    },
    'ford-duratec-25': {
      engine: '2.5 16V Duratec Flex',
      oil: oil('5W-20', '100% Sintético (ou 5W-30 WSS-M2C913-D)', 'Ford WSS-M2C945-A / API SP', 5.4, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4', 2.4, 'ATF Mercon LV (6F35 6M)', 8.5),
      filters: flt('Motorcraft FL-910S / Tecfil PSL145', 'Tecfil ARL7106', 'Tecfil ACP724', 'Tecfil GI50/7'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Duratec 2.5 Flex (Fusion / Ranger Flex): 5,4L com filtro e corrente de comando.'
    },
    'ford-hybrid-25': {
      engine: '2.5 16V Atkinson Hybrid (Gasolina + Elétrico)',
      oil: oil('0W-20', '100% Sintético', 'Ford WSS-M2C962-A1 / API SP', 5.4, 10000, 12, 5000),
      transmission: tr(null, null, 'eCVT (Mercon ULV)', 4.5),
      filters: flt('Tecfil PSL145 / Mann W7015', 'Tecfil ARL7112', 'Tecfil ACP726', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft Amarelo 50/50'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Híbrido Ford (Maverick / Fusion Hybrid): 5,4L de 0W-20 API SP e transmissão eCVT sem embreagem.'
    },
    'ford-ranger-22d': {
      engine: '2.2 16V Duratorq Turbo Diesel',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'Ford WSS-M2C913-D / ACEA C2', 8.6, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4 (MT82 6M)', 2.7, 'ATF Mercon LV (6R80 6M)', 10.5),
      filters: flt('Tecfil PEL115 / Mann HU7002z', 'Tecfil ARS7106 / Mann C23027', 'Tecfil ACP725', 'Tecfil PEC3024'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(null, 'Corrente de comando', null, 24),
      notes: 'Ranger 2.2 Diesel (2013–2023): 8,6L de 5W-30 e corrente de comando. ' + SEV_D
    },
    'ford-ranger-32d': {
      engine: '3.2 20V Duratorq 5 cilindros Turbo Diesel',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'Ford WSS-M2C913-D / ACEA C2', 9.8, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4 (MT82 6M)', 2.7, 'ATF Mercon LV (6R80 6M)', 10.5),
      filters: flt('Tecfil PEL115 / Mann HU7002z', 'Tecfil ARS7106 / Mann C23027', 'Tecfil ACP725', 'Tecfil PEC3024'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft 50/50'),
      intervals: itv(null, 'Corrente de comando', null, 24),
      notes: 'Ranger 3.2 5 cilindros Diesel (2013–2023): cárter grande de 9,8L de 5W-30! ' + SEV_D
    },
    'ford-ecoblue-20d': {
      engine: '2.0 16V EcoBlue Panther Turbo Diesel',
      oil: oil('0W-30', '100% Sintético Low SAPS', 'Ford WSS-M2C950-A / ACEA C2', 6.7, 10000, 12, 5000),
      transmission: tr('SAE 75W FE (6M)', 2.4, 'ATF Mercon ULV (6M / 10M)', 11.0),
      filters: flt('Motorcraft FL-2127 / Mann HU7032z', 'Tecfil ARS7110', 'Tecfil ACP725', 'Tecfil PEC3046'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft Amarelo 50/50'),
      intervals: itv(null, 'Correia banhada a óleo (EcoBlue)', 160000, 24),
      notes: 'Nova Ranger 2.0 EcoBlue (2024+): obrigatório 0W-30 WSS-M2C950-A (6,7L) por conta da correia banhada a óleo.'
    },
    'ford-v6-30d': {
      engine: '3.0 V6 24V Lion Turbo Diesel (250 cv)',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'Ford WSS-M2C950-A / ACEA C2', 6.6, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF Mercon ULV (10R80 10M)', 12.0),
      filters: flt('Motorcraft FL-2081 / Mann HU7049z', 'Tecfil ARS7110', 'Tecfil ACP725', 'Tecfil PEC3046'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico Motorcraft Amarelo 50/50'),
      intervals: itv(null, 'Correia dentada', 160000, 24),
      notes: 'Nova Ranger V6 3.0 Diesel (2024+): 6,6L de 5W-30 Low SAPS e câmbio automático de 10 marchas.'
    },

    /* ---------- TOYOTA ---------- */
    'ty-vvti-13': {
      engine: '1.3 16V Dual VVT-i Flex',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 3.4, 10000, 12, 5000),
      transmission: tr('SAE 75W API GL-4 (6M)', 1.9, 'ATF WS / CVT FE', 6.5),
      filters: flt('Tecfil PSL135 / Mann W68/3', 'Tecfil ARL2208', 'Tecfil ACP887', 'Tecfil GI50/7'),
      fluids: fld('DOT 3 / DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.3 Dual VVT-i (Etios / Yaris): 3,4L de 5W-30, corrente de comando e velas de irídio para 100.000 km.'
    },
    'ty-vvti-15': {
      engine: '1.5 16V Dual VVT-i Flex',
      oil: oil('5W-30', '100% Sintético (ou 0W-20 nos 2022+)', 'API SP / ILSAC GF-6A', 3.7, 10000, 12, 5000),
      transmission: tr('SAE 75W API GL-4 (6M)', 1.9, 'CVT Fluid FE (Toyota)', 7.0),
      filters: flt('Tecfil PSL135 / Mann W68/3', 'Tecfil ARL2208 / Mann C25008', 'Tecfil ACP887', 'Tecfil GI50/7'),
      fluids: fld('DOT 3 / DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.5 Dual VVT-i (Etios / Yaris): 3,7L com filtro. Troque o fluido do CVT a cada 60.000–80.000 km.'
    },
    'ty-vvti-18': {
      engine: '1.8 16V VVT-i / Dual VVT-i Flex',
      oil: oil('5W-30', '100% Sintético (ou 10W-30 nos até 2011)', 'API SP / ILSAC GF-6A', 4.2, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4', 2.0, 'ATF WS / CVT Fluid FE', 7.2),
      filters: flt('Tecfil PSL135 / Mann W68/3 (ou PEL110 nos 2012+)', 'Tecfil ARL2205', 'Tecfil ACP887', 'Filtro interno no tanque'),
      fluids: fld('DOT 3 / DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Corolla / Fielder 1.8: 4,2L de óleo, corrente de comando. Corolla G11 (2015–2019) usa filtro refil PEL110.'
    },
    'ty-vvti-20': {
      engine: '2.0 16V Dual VVT-i Flex (G10 / G11)',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 4.2, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF WS (4M até 2014) / CVT Fluid FE (2015+)', 7.5),
      filters: flt('Tecfil PEL110 / Mann HU6006z', 'Tecfil ARL2207', 'Tecfil ACP887', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Corolla 2.0 G10/G11 (2011–2019): 4,2L de 5W-30, filtro refil PEL110 e corrente de comando.'
    },
    'ty-dyn-20': {
      engine: '2.0 16V Dynamic Force Flex (Injeção Direta + Indireta)',
      oil: oil('0W-20', '100% Sintético (ou 0W-16 API SP)', 'API SP / ILSAC GF-6A', 4.3, 10000, 12, 5000),
      transmission: tr(null, null, 'Direct Shift CVT (CVT Fluid FE)', 7.8),
      filters: flt('Tecfil PSL135 / Mann W68/3', 'Tecfil ARL2211 / Mann C24005', 'Tecfil ACP887', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Motor Dynamic Force 2.0 (Corolla G12 / Corolla Cross): 4,3L de 0W-20 API SP (ou 0W-16). ' + SEV_5K
    },
    'ty-hybrid-18': {
      engine: '1.8 16V Atkinson Hybrid Flex',
      oil: oil('0W-20', '100% Sintético (ou 0W-16)', 'API SP / ILSAC GF-6A', 4.2, 10000, 12, 5000),
      transmission: tr(null, null, 'eCVT (Toyota ATF WS)', 3.8),
      filters: flt('Tecfil PSL135 / Mann W68/3', 'Tecfil ARL2212 / Mann C24005', 'Tecfil ACP887', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Híbrido Toyota 1.8 (Corolla / Corolla Cross / Prius): limpe regularmente o filtro de ventilação da bateria sob o banco traseiro.'
    },
    'ty-hybrid-25': {
      engine: '2.5 16V Dynamic Force Hybrid (Gasolina + Elétrico)',
      oil: oil('0W-16', '100% Sintético (ou 0W-20 API SP)', 'API SP / ILSAC GF-6B', 4.5, 10000, 12, 5000),
      transmission: tr(null, null, 'eCVT (Toyota ATF WS)', 4.2),
      filters: flt('Tecfil PSL135 / Mann W68/3', 'Tecfil ARL2213', 'Tecfil ACP887', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'RAV4 / Camry 2.5 Hybrid: 4,5L de 0W-16 ou 0W-20 API SP.'
    },
    'ty-hilux-27': {
      engine: '2.7 16V Dual VVT-i Flex',
      oil: oil('5W-30', '100% Sintético (ou 10W-30)', 'API SP / ILSAC GF-6A', 5.6, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4', 2.6, 'ATF WS (6M)', 9.5),
      filters: flt('Tecfil PSL340 / Mann W712/83', 'Tecfil ARS2209', 'Tecfil ACP887', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Hilux / SW4 2.7 Flex: 5,6L de 5W-30 e corrente de comando.'
    },
    'ty-hilux-30d': {
      engine: '3.0 16V D-4D Turbo Diesel (1KD-FTV)',
      oil: oil('5W-30', '100% Sintético (ou 15W-40 CI-4 até 2011)', 'ACEA B5 / API CI-4 / DL-1', 6.9, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4', 2.6, 'ATF WS (4M / 5M)', 9.5),
      filters: flt('Tecfil PSL340 / Mann W712/83', 'Tecfil ARS2206', 'Tecfil ACP887', 'Tecfil PEC3021'),
      fluids: fld('DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(null, 'Correia dentada', 150000, 24),
      notes: 'Hilux / SW4 3.0 D-4D (2006–2015): 6,9L de óleo. Possui correia dentada com troca aos 150.000 km (luz T-BELT no painel).'
    },
    'ty-hilux-28d': {
      engine: '2.8 16V D-4D Turbo Diesel (1GD-FTV)',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'ACEA C2 / JASO DL-1', 7.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4 (6M)', 2.7, 'ATF WS (6M)', 9.8),
      filters: flt('Tecfil PSL340 / Mann W712/83', 'Tecfil ARS2209 / Mann C23107', 'Tecfil ACP887', 'Tecfil PEC3026'),
      fluids: fld('DOT 4', 'Toyota Super Long Life Coolant (Rosa)'),
      intervals: itv(null, 'Corrente de comando', null, 24),
      notes: 'Hilux / SW4 2.8 D-4D (2016+): 7,5L de 5W-30 Low SAPS (C2 / DL-1) para preservar DPF e corrente de comando.'
    },

    /* ---------- HONDA ---------- */
    'hn-ivtec-14': {
      engine: '1.4 8V i-DSI / 16V i-VTEC Flex',
      oil: oil('0W-20', '100% Sintético (ou 10W-30 nos até 2008)', 'API SP / ILSAC GF-6A', 3.6, 10000, 12, 5000),
      transmission: tr('Honda MTF', 1.5, 'Honda ATF DW-1 / HMMF (CVT G1)', 4.0),
      filters: flt('Tecfil PSL55 / Mann W610/6', 'Tecfil ARL2345', 'Tecfil ACP845', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Honda Long Life Antifreeze Tipo 2 (Azul)'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Fit 1.4: atenção no Fit G1 i-DSI (usa 8 velas!). No CVT G1 use exclusivamente Honda HMMF / CVTF (troca a cada 40.000 km).'
    },
    'hn-ivtec-15': {
      engine: '1.5 16V i-VTEC Flex',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 3.6, 10000, 12, 5000),
      transmission: tr('Honda MTF', 1.5, 'Honda HCF-2 (CVT) / ATF DW-1 (5M)', 4.5),
      filters: flt('Tecfil PSL55 / Mann W610/6', 'Tecfil ARL2347', 'Tecfil ACP845', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Honda Long Life Antifreeze Tipo 2 (Azul)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Honda 1.5 i-VTEC (Fit / City / WR-V): 3,6L de 0W-20. Troque o fluido do CVT (Honda HCF-2) a cada 40.000 km.'
    },
    'hn-di-15': {
      engine: '1.5 16V DI i-VTEC Flex (Injeção Direta)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 3.5, 10000, 12, 5000),
      transmission: tr(null, null, 'Honda HCF-2 (CVT)', 4.5),
      filters: flt('Tecfil PSL55 / Mann W610/6', 'Tecfil ARL2349 / Wega JFA0429', 'Tecfil ACP845', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Honda Long Life Antifreeze Tipo 2 (Azul)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Novo 1.5 DI aspirado (City / HR-V 2022+): 3,5L de 0W-20 API SP. Troque fluido CVT (HCF-2) a cada 40.000 km.'
    },
    'hn-turbo-15': {
      engine: '1.5 16V Turbo DI (Gasolina / Flex)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 3.7, 10000, 12, 5000),
      transmission: tr(null, null, 'Honda HCF-2 (CVT)', 4.8),
      filters: flt('Tecfil PSL55 / Mann W610/6', 'Tecfil ARL2350', 'Tecfil ACP845', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Honda Long Life Antifreeze Tipo 2 (Azul)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Honda 1.5 Turbo (Civic Touring / HR-V Touring / CR-V): 3,7L de 0W-20 API SP (anti-LSPI). Troque HCF-2 a cada 40.000 km.'
    },
    'hn-ivtec-18': {
      engine: '1.8 16V i-VTEC Flex',
      oil: oil('0W-20', '100% Sintético (ou 10W-30 nos G8 até 2011)', 'API SP / ILSAC GF-6A', 3.7, 10000, 12, 5000),
      transmission: tr('Honda MTF', 1.9, 'Honda ATF DW-1 (5M) / HCF-2 (CVT)', 4.5),
      filters: flt('Tecfil PSL55 / Mann W610/6', 'Tecfil ARL2346', 'Tecfil ACP845', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Honda Long Life Antifreeze Tipo 2 (Azul)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Honda 1.8 i-VTEC (Civic G8/G9 / HR-V 2016–2021): 3,7L de 0W-20 e corrente de comando. Fluido do câmbio a cada 40.000 km.'
    },
    'hn-ivtec-20': {
      engine: '2.0 16V i-VTEC Flex',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 4.2, 10000, 12, 5000),
      transmission: tr('Honda MTF', 1.9, 'Honda HCF-2 (CVT) / ATF DW-1 (5M)', 4.8),
      filters: flt('Tecfil PSL55 / Mann W610/6', 'Tecfil ARL2348', 'Tecfil ACP845', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Honda Long Life Antifreeze Tipo 2 (Azul)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Honda 2.0 aspirado (Civic G9/G10 / CR-V / ZR-V): 4,2L de 0W-20 API SP e corrente de comando.'
    },
    'hn-ehev-20': {
      engine: '2.0 16V e:HEV Híbrido (Gasolina + Elétrico)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 4.0, 10000, 12, 5000),
      transmission: tr(null, null, 'e-CVT (Honda ATF DW-1)', 2.5),
      filters: flt('Tecfil PSL55 / Mann W610/6', 'Tecfil ARL2351 / Mann C22048', 'Tecfil ACP845', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Honda Long Life Antifreeze Tipo 2 (Azul)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Sistema híbrido e:HEV (Civic G11 / CR-V / Accord): 4,0L de 0W-20 API SP.'
    },

    /* ---------- HYUNDAI & KIA ---------- */
    'hy-kappa-10': {
      engine: '1.0 12V Kappa Flex (3 cil.)',
      oil: oil('5W-30', '100% Sintético (ou 0W-20 nos 2023+)', 'API SP / ILSAC GF-6A', 3.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4', 1.9),
      filters: flt('Tecfil PSL134 / Mann W7023', 'Tecfil ARL2337 / Mann C25016', 'Tecfil ACP303', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Etilenoglicol 50/50'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Kappa 1.0 aspirado (HB20 / HB20S / Picanto): 3,0L de 5W-30 API SP e corrente de comando.'
    },
    'hy-tgdi-10': {
      engine: '1.0 12V Kappa TGDI Turbo Flex (Injeção Direta)',
      oil: oil('5W-30', '100% Sintético (ou 0W-20 API SP nos 2023+)', 'API SP / ILSAC GF-6A', 3.6, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4 (6M)', 1.9, 'ATF SP-IV (6M)', 6.8),
      filters: flt('Tecfil PSL134 / Mann W7023', 'Tecfil ARL2342 / Mann C26031', 'Tecfil ACP305', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Etilenoglicol 50/50'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.0 TGDI injeção direta (HB20 / Creta / Stonic): use exclusivamente API SP (anti-LSPI), 3,6L.'
    },
    'hy-gamma-16': {
      engine: '1.6 16V Gamma Flex',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 3.6, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4', 1.9, 'ATF SP-IV (6M)', 6.8),
      filters: flt('Tecfil PSL134 / Mann W811/80', 'Tecfil ARL2337', 'Tecfil ACP303', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Etilenoglicol 50/50'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.6 Gamma (HB20 / Creta / Soul / Cerato / i30): 3,6L de 5W-30 e corrente de comando.'
    },
    'hy-tgdi-16': {
      engine: '1.6 16V TGDI Turbo Gasolina (Injeção Direta)',
      oil: oil('5W-30', '100% Sintético (ou 0W-20 API SP nos 2023+)', 'API SP / ILSAC GF-6A', 4.5, 10000, 12, 5000),
      transmission: tr(null, null, 'DCT 7M (seco, óleo interno SAE 70W)', 1.9),
      filters: flt('Mann W811/80 / Tecfil PSL134', 'Tecfil ARL2344', 'Tecfil ACP305', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Etilenoglicol 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.6 Turbo GDI (New Tucson / Creta Ultimate 2025+ / Sportage Hybrid): 4,5L de óleo API SP.'
    },
    'hy-nu-20': {
      engine: '2.0 16V Nu / Beta Flex',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 4.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 API GL-4', 2.0, 'ATF SP-IV (6M)', 7.2),
      filters: flt('Tecfil PSL134 / Mann W811/80', 'Tecfil ARL2340', 'Tecfil ACP304', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Etilenoglicol 50/50'),
      intervals: itv(60000, 'Corrente de comando (Beta até 2012: correia 60k)', null, 24),
      notes: 'Motor 2.0 Hyundai/Kia (Creta / ix35 / Tucson / Sportage / Cerato / Elantra): 4,0L de 5W-30. Atenção: Tucson/i30 antigos (motor Beta até 2012) usam correia dentada (60.000 km).'
    },
    'hy-v6-30': {
      engine: '3.0 / 3.3 / 3.5 V6 24V Gasolina',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 5.7, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF SP-IV (6M)', 7.8),
      filters: flt('Tecfil PEL116 / Mann HU7027z', 'Tecfil ARL2341', 'Tecfil ACP304', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Etilenoglicol 50/50'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'V6 Lambda Hyundai/Kia (Azera / Santa Fe / Sorento / Carnival): 5,7L de 5W-30 e corrente de comando.'
    },

    /* ---------- RENAULT ---------- */
    'rn-d4d-10': {
      engine: '1.0 16V Hi-Flex (D4D)',
      oil: oil('10W-40', 'Semissintético (ou 5W-40 Sintético)', 'API SN / Renault RN0700', 4.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4+ (JB / JH)', 2.8),
      filters: flt('Tecfil PSL77 / Mann W66', 'Tecfil ARL5135', 'Tecfil ACP903', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Glaceol RX Tipo D (50/50)'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Motor D4D 1.0 16V (Clio / Sandero / Logan até 2016): 4,0L de 10W-40. Troque correia dentada a cada 60.000 km.'
    },
    'rn-k4m-16': {
      engine: '1.6 16V Hi-Flex (K4M) / 1.6 8V (K7M)',
      oil: oil('10W-40', 'Semissintético (ou 5W-40 Sintético)', 'API SN / Renault RN0700', 4.8, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4+ (JH3 / JR5)', 2.8, 'ATF D3 / LT71141 (AL4/DP0 4M)', 6.0),
      filters: flt('Tecfil PSL77 / Mann W75/3', 'Tecfil ARL5140', 'Tecfil ACP904', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Glaceol RX Tipo D (50/50)'),
      intervals: itv(40000, 'Correia dentada', 60000, 24),
      notes: 'Motor K4M 1.6 16V (4,8L; K7M 8V usa 3,5L). Troque a correia dentada rigorosamente a cada 60.000 km.'
    },
    'rn-sce-10': {
      engine: '1.0 12V SCe Flex (3 cil.)',
      oil: oil('10W-40', 'Semissintético / Sintético', 'API SP / Renault RN0700', 3.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4+', 2.5),
      filters: flt('Tecfil PSL77 / Mann W75/3', 'Tecfil ARL5144 / Mann C23009', 'Tecfil ACP911', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Glaceol RX Tipo D (50/50)'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.0 SCe 3 cil. (Kwid / Sandero / Logan / Stepway 2017+): 3,0L (3,6L no Sandero/Logan) e corrente de comando.'
    },
    'rn-sce-16': {
      engine: '1.6 16V SCe Flex (H4M)',
      oil: oil('10W-40', 'Sintético (ou 5W-30 API SP)', 'API SP / Renault RN0700', 4.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4+', 2.5, 'CVT NS-3 (X-Tronic)', 7.0),
      filters: flt('Tecfil PSL77 / Mann W75/3', 'Tecfil ARL5143 / Mann C27030', 'Tecfil ACP904', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Glaceol RX Tipo D (50/50)'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.6 SCe (origem Nissan HR16): 4,3L com filtro e corrente de comando. No CVT X-Tronic, troque fluido NS-3 a cada 60.000 km.'
    },
    'rn-f4r-20': {
      engine: '2.0 16V Flex (F4R)',
      oil: oil('5W-40', '100% Sintético (ou 10W-40)', 'Renault RN0700 / RN0710', 5.4, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4+ (TL4 / TL8)', 2.5, 'ATF LT71141 (DP2 4M)', 6.0),
      filters: flt('Tecfil PSL77 / Mann W75/3', 'Tecfil ARL5141', 'Tecfil ACP904', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Glaceol RX Tipo D (50/50)'),
      intervals: itv(40000, 'Correia dentada', 60000, 24),
      notes: 'Motor F4R 2.0 16V (Duster / Oroch / Captur / Sandero R.S. / Mégane): 5,4L de 5W-40 e correia dentada a cada 60.000 km.'
    },
    'rn-tce-10': {
      engine: '1.0 12V TCe Turbo Flex (3 cil.)',
      oil: oil('5W-30', '100% Sintético', 'Renault RN17 / ACEA C3', 4.1, 10000, 12, 5000),
      transmission: tr('SAE 75W API GL-4 (6M)', 2.0, 'DCT 6M banhada a óleo (DW23)', 4.0),
      filters: flt('Tecfil PEL710 / Mann HU10002z', 'Tecfil ARL5150', 'Tecfil ACP912', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Glaceol RX Tipo D (50/50)'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Kardian 1.0 TCe: exige 5W-30 norma RN17 / ACEA C3 (4,1L). Câmbio automatizado de dupla embreagem banhada a óleo.'
    },
    'rn-tce-13': {
      engine: '1.3 16V TCe Turbo Flex (Injeção Direta)',
      oil: oil('5W-30', '100% Sintético', 'Renault RN17 / ACEA C3', 5.4, 10000, 12, 5000),
      transmission: tr(null, null, 'CVT NS-3 (X-Tronic 8M simuladas)', 7.5),
      filters: flt('Mann HU10002z / Tecfil PEL710', 'Tecfil ARL5149', 'Tecfil ACP904', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Glaceol RX Tipo D (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.3 TCe Turbo (Duster / Oroch / Captur): 5,4L de 5W-30 RN17 e corrente de comando.'
    },

    /* ---------- NISSAN ---------- */
    'ns-hr10': {
      engine: '1.0 12V Flex (3 cil. HR10DE)',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 3.4, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.5),
      filters: flt('Tecfil PSL145 / Mann W67/1', 'Tecfil ARL1654', 'Tecfil ACP895', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life (Azul/Verde)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'March / Versa 1.0 3 cil.: 3,4L de 5W-30 e corrente de comando (versão 1.0 16V 2012–2014 usa motor Renault D4D com correia dentada).'
    },
    'ns-hr16': {
      engine: '1.6 16V Flex (HR16DE)',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 4.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.5, 'Nissan CVT Fluid NS-3 (X-Tronic)', 7.0),
      filters: flt('Tecfil PSL145 / Mann W67/1', 'Tecfil ARL1655 / Mann C24021', 'Tecfil ACP895', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life (Azul/Verde)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Motor HR16DE 1.6 (Kicks / Versa / March / Livina): 4,3L de 5W-30. Troque fluido do CVT (NS-3) a cada 60.000 km.'
    },
    'ns-mr18': {
      engine: '1.8 16V Flex (MR18DE)',
      oil: oil('5W-30', '100% Sintético', 'API SN / ILSAC GF-5', 4.4, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 GL-4 (6M)', 2.3, 'Nissan Matic D (AT 4M)', 7.5),
      filters: flt('Tecfil PSL145 / Mann W67/1', 'Tecfil ARL1652', 'Tecfil ACP892', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Tiida / Livina 1.8 (MR18DE): 4,4L de 5W-30 e corrente de comando.'
    },
    'ns-mr20de': {
      engine: '2.0 16V Flex (MR20DE)',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 4.4, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 GL-4 (6M)', 2.3, 'Nissan CVT Fluid NS-2 / NS-3', 7.5),
      filters: flt('Tecfil PSL145 / Mann W67/1', 'Tecfil ARL1653', 'Tecfil ACP893', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Sentra (2008–2020) / Fluence 2.0: motor MR20DE (4,4L de 5W-30). Troque o fluido do CVT a cada 60.000 km.'
    },
    'ns-mr20dd': {
      engine: '2.0 16V Gasolina Injeção Direta (MR20DD)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 4.0, 10000, 12, 5000),
      transmission: tr(null, null, 'Nissan CVT Fluid NS-3 (X-Tronic 8M)', 7.5),
      filters: flt('Tecfil PSL145 / Mann W67/1', 'Tecfil ARL1658', 'Tecfil ACP896', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life Azul'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Novo Sentra (2023+): motor MR20DD injeção direta (4,0L de 0W-20 API SP).'
    },
    'ns-yd25d': {
      engine: '2.5 16V Turbo Diesel (YD25)',
      oil: oil('5W-30', '100% Sintético (ou 15W-40 CI-4 até 2012)', 'ACEA C3 / API CI-4', 6.9, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 GL-4 (6M)', 3.2, 'Nissan Matic S (AT 5M)', 10.0),
      filters: flt('Tecfil PSL146 / Mann W920/48', 'Tecfil ARS1650', 'Tecfil ACP894', 'Tecfil PSC498'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life'),
      intervals: itv(null, 'Corrente de comando', null, 24),
      notes: 'Frontier 2.5 Diesel (2008–2016): 6,9L de óleo e corrente de comando. ' + SEV_D
    },
    'ns-ys23d': {
      engine: '2.3 16V Turbo / Biturbo Diesel (YS23)',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'ACEA C4 / Renault RN0720', 6.8, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 GL-4 (6M)', 2.8, 'Nissan Matic S (AT 7M)', 9.5),
      filters: flt('Tecfil PEL711 / Mann HU7026z', 'Tecfil ARS1655', 'Tecfil ACP897', 'Tecfil PEC3038'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life'),
      intervals: itv(null, 'Corrente de comando', null, 24),
      notes: 'Frontier 2.3 Diesel (2017+): exige 6,8L de 5W-30 Low SAPS (ACEA C4 / RN0720) para proteger o DPF.'
    },

    /* ---------- PEUGEOT & CITROËN (PSA) ---------- */
    'psa-tu3-14': {
      engine: '1.4 8V Flex (TU3JP)',
      oil: oil('10W-40', 'Semissintético (ou 5W-40 Sintético)', 'PSA B71 2296 / API SN', 3.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (MA5)', 2.0),
      filters: flt('Tecfil PEL703 / Mann HU711/51x', 'Tecfil ARL5050', 'Tecfil ACP505', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico PSA 50/50'),
      intervals: itv(30000, 'Correia dentada', 60000, 24),
      notes: 'Motor 1.4 8V PSA (206 / 207 / C3 / Hoggar): 3,0L de óleo. Cuide bem do arrefecimento (use sempre aditivo 50/50 para preservar a junta do cabeçote).'
    },
    'psa-tu4-15': {
      engine: '1.5 8V Flex (TU4M)',
      oil: oil('5W-30', '100% Sintético', 'PSA B71 2290 / ACEA C2', 3.2, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (MA5)', 2.0),
      filters: flt('Tecfil PEL703 / Mann HU711/51x', 'Tecfil ARL5055', 'Tecfil ACP507', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico PSA 50/50'),
      intervals: itv(30000, 'Correia dentada', 70000, 24),
      notes: 'Motor 1.5 8V (208 / C3 2013–2016): 3,2L de 5W-30 ACEA C2 e correia dentada a cada 70.000 km.'
    },
    'psa-eb2-12': {
      engine: '1.2 12V PureTech Flex (3 cil.)',
      oil: oil('0W-30', '100% Sintético', 'PSA B71 2312 / ACEA C2 (OBRIGATÓRIO)', 3.25, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.0),
      filters: flt('Tecfil PSL55 / Purflux LS923', 'Tecfil ARL5060', 'Tecfil ACP507', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico PSA 50/50'),
      intervals: itv(40000, 'Correia dentada banhada a óleo', 80000, 24),
      notes: 'CRÍTICO: Motor 1.2 PureTech (208 / C3 2016–2020) usa correia banhada a óleo — exija 0W-30 PSA B71 2312 e inspecione a correia a cada revisão.'
    },
    'psa-ec5-16': {
      engine: '1.6 16V EC5 / TU5JP4 Flex',
      oil: oil('5W-30', '100% Sintético (ou 0W-30 PSA B71 2312)', 'PSA B71 2290 / ACEA C2', 3.5, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4 (BE4)', 2.0, 'ATF AW-1 (Aisin AT6 6M) / AL4 (4M)', 6.5),
      filters: flt('Tecfil PEL703 / Mann HU711/51x', 'Tecfil ARL5056', 'Tecfil ACP507', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico PSA 50/50'),
      intervals: itv(40000, 'Correia dentada', 70000, 24),
      notes: 'Motor EC5 1.6 16V (extremamente confiável): 3,5L de 5W-30 ACEA C2, filtro refil PEL703, correia dentada aos 70.000 km.'
    },
    'psa-ew10-20': {
      engine: '2.0 16V Flex (EW10A)',
      oil: oil('5W-40', '100% Sintético (ou 10W-40)', 'PSA B71 2296 / ACEA A3/B4', 4.25, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 API GL-4', 2.0, 'ATF LT71141 (AL4 4M) / AW-1 (AT6 6M)', 6.5),
      filters: flt('Tecfil PEL703 / Mann HU711/51x', 'Tecfil ARL5052', 'Tecfil ACP506', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico PSA 50/50'),
      intervals: itv(40000, 'Correia dentada', 70000, 24),
      notes: 'Motor 2.0 16V EW10A (307 / 308 / 408 / C4 / Xsara Picasso): 4,25L de 5W-40 e correia dentada aos 70.000 km.'
    },
    'psa-thp-16': {
      engine: '1.6 16V THP Turbo (Gasolina / Flex)',
      oil: oil('5W-30', '100% Sintético Low SAPS (ou 0W-30 B71 2312)', 'PSA B71 2290 / ACEA C2', 4.25, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF AW-1 (Aisin AT6 6M)', 6.5),
      filters: flt('Tecfil PEL703 / Mann HU711/51x', 'Tecfil ARL5058', 'Tecfil ACP508', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico PSA 50/50'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Motor 1.6 THP (165 / 173 cv): 4,25L de 5W-30 ACEA C2 (ou 0W-30 B71 2312). Troque a cada 5.000–7.500 km em uso urbano.'
    },

    /* ---------- BYD / GWM / ELÉTRICOS & HÍBRIDOS ---------- */
    'byd-ev': {
      engine: '100% Elétrico · Bateria Blade LFP',
      oil: null,
      transmission: tr(null, null, 'Fluido do Redutor (EV Gear Oil / BOT 383 — troca aos 40.000–60.000 km)', 0.9),
      filters: flt(null, null, 'Filtro de Cabine PM2.5 (troca anual)', null),
      fluids: fld('DOT 4', 'Fluido dielétrico de arrefecimento da bateria (a cada 4 anos / 100.000 km)'),
      intervals: itv(null, 'Sem correia/corrente (tração elétrica)', null, 24),
      notes: '100% Elétrico: não utiliza óleo de motor nem velas! Foque em rodízio/calibragem dos pneus, filtro de cabine PM2.5, fluido de freio e óleo do redutor.',
      isElectric: true,
      electric: { reducerFluidKm: 40000, coolantKm: 100000, batteryCheckKm: 20000 }
    },
    'byd-dmi-15': {
      engine: '1.5 16V DM-i Híbrido Plug-in (Gasolina + Elétrico)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 3.8, 12000, 12, 6000),
      transmission: tr(null, null, 'Sistema EHS (Fluido BYD EHS / ATF — troca aos 48.000 km)', 3.0),
      filters: flt('BYD 473QE-1012010 / Tecfil PSL135', 'BYD HA2H-1109130', 'BYD SC2E-8121211 (PM2.5)', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Longa Duração 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Híbrido Plug-in DM-i (Song Plus / Song Pro / King): 3,8L de 0W-20 API SP (troca a cada 12.000 km ou 12 meses).'
    },
    'byd-dmo-15t': {
      engine: '1.5 Turbo DMO Híbrido Plug-in (437 cv)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 4.3, 12000, 12, 6000),
      transmission: tr(null, null, 'Sistema DMO (Redutores dianteiro e traseiro)', 2.5),
      filters: flt('BYD 476ZQD-1012010', 'BYD Original', 'BYD PM2.5', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Longa Duração 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'BYD Shark DMO: motor 1.5 Turbo atua como gerador/tração; use 0W-20 API SP (4,3L).'
    },
    'gwm-ev': {
      engine: '100% Elétrico (171 cv)',
      oil: null,
      transmission: tr(null, null, 'Fluido do Redutor EV (troca aos 48.000 km)', 1.0),
      filters: flt(null, null, 'Filtro de Cabine PM2.5 (troca anual)', null),
      fluids: fld('DOT 4', 'Fluido arrefecimento bateria/inversor (a cada 4 anos)'),
      intervals: itv(null, 'Sem correia/corrente (tração elétrica)', null, 24),
      notes: '100% Elétrico: sem óleo de motor nem velas. Revise pneus, filtro de cabine, fluido de freio e redutor.',
      isElectric: true,
      electric: { reducerFluidKm: 48000, coolantKm: 96000, batteryCheckKm: 24000 }
    },
    'gwm-hev-15t': {
      engine: '1.5 16V Turbo Híbrido (HEV / PHEV)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ACEA C5', 4.3, 12000, 12, 6000),
      transmission: tr(null, null, 'DHT 2 marchas híbrida (Fluido DHT)', 3.8),
      filters: flt('GWM 1017100XEB02 / Mann W610/3', 'GWM Original', 'GWM PM2.5', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Haval H6 HEV / PHEV / GT: 4,3L de 0W-20 API SP / ACEA C5, revisão a cada 12.000 km ou 12 meses.'
    },
    'gwm-tank-20t': {
      engine: '2.0 16V Turbo Hi4-T Híbrido Plug-in (394 cv)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ACEA C5', 5.2, 12000, 12, 6000),
      transmission: tr(null, null, 'HAT 9M (9 marchas híbrida)', 9.0),
      filters: flt('GWM Original', 'GWM Original', 'GWM PM2.5', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Tank 300 Hi4-T: 5,2L de 0W-20 API SP / C5. Verifique também diferenciais após uso off-road severo.'
    },
    'generic-ev': {
      engine: '100% Elétrico',
      oil: null,
      transmission: tr(null, null, 'Fluido do Redutor EV (troca aos 40.000–60.000 km)', 0.9),
      filters: flt(null, null, 'Filtro de Cabine (troca anual)', null),
      fluids: fld('DOT 4', 'Fluido de arrefecimento da bateria/inversor'),
      intervals: itv(null, 'Sem correia/corrente (tração elétrica)', null, 24),
      notes: 'Veículo 100% elétrico: não usa óleo de motor nem velas. Foque em calibragem/rodízio dos pneus, fluido de freio, filtro de cabine e redutor.',
      isElectric: true,
      electric: { reducerFluidKm: 40000, coolantKm: 100000, batteryCheckKm: 20000 }
    },

    /* ---------- CAOA CHERY ---------- */
    'ch-acteco-15': {
      engine: '1.5 16V Flex Aspirado (Acteco)',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 4.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4', 2.2, 'CVT / AT4', 6.5),
      filters: flt('Tecfil PSL55 / Mann W712/83', 'Tecfil ARL9608', 'Tecfil ACP920', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(40000, 'Correia dentada (ou corrente no 1.5T)', 60000, 24),
      notes: 'Chery 1.5 aspirado (Celer / Tiggo 2): 4,3L de 5W-30.'
    },
    'ch-acteco-15t': {
      engine: '1.5 16V Turbo Flex / MHEV 48V (Acteco)',
      oil: oil('5W-30', '100% Sintético', 'API SP / ACEA C3', 4.7, 10000, 12, 5000),
      transmission: tr(null, null, 'CVT 9M simuladas (CVT Fluid) / DCT 6M', 7.0),
      filters: flt('Chery 480-1012010 / Mann W712/83', 'Tecfil ARL9612', 'Tecfil ACP922', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(40000, 'Corrente de comando', null, 24),
      notes: 'Caoa Chery 1.5 Turbo (Tiggo 5x / Tiggo 7 Sport / Arrizo 6): 4,7L de 5W-30 API SP / C3 e corrente de comando.'
    },
    'ch-tgdi-16': {
      engine: '1.6 16V TGDI Turbo Gasolina (Injeção Direta)',
      oil: oil('5W-30', '100% Sintético (ou 0W-20 API SP)', 'API SP / ACEA C3', 4.5, 10000, 12, 5000),
      transmission: tr(null, null, 'DCT 7M banhada a óleo (Getrag 7DCT300)', 4.5),
      filters: flt('Chery F4J16-1012010 / Wega JFO-0H01', 'Tecfil ARL9614', 'Tecfil ACP922', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Caoa Chery 1.6 TGDI (Tiggo 7 Pro / Tiggo 8 / Jaecoo 7): 4,5L de 5W-30 API SP. Troque óleo da DCT banhada aos 60.000 km.'
    },

    /* ---------- MITSUBISHI ---------- */
    'mt-4d56-25d': {
      engine: '2.5 8V Turbo Diesel (4D56)',
      oil: oil('15W-40', 'Mineral / Semissintético Diesel', 'API CI-4 / ACEA E7', 6.5, 7500, 6, 5000),
      transmission: tr('SAE 75W-90 GL-4 (Diferenciais 80W-90 GL-5)', 2.5, 'ATF SP-III', 8.5),
      filters: flt('Tecfil PSL325 / Mann W940/34', 'Tecfil ARS3010', 'Tecfil ACP860', 'Tecfil PSC498'),
      fluids: fld('DOT 4', 'Aditivo Orgânico 50/50'),
      intervals: itv(null, 'Correia dentada (dupla: comando + balanceiro)', 80000, 24),
      notes: 'L200 Outdoor / Sport / Pajero Sport antiga (4D56): 6,5L de 15W-40. Troque ambas as correias dentadas a cada 80.000 km.'
    },
    'mt-4m41-32d': {
      engine: '3.2 16V Turbo Diesel (4M41)',
      oil: oil('5W-30', '100% Sintético (ou 15W-40 CI-4 até 2012)', 'ACEA C3 / API CI-4 / CJ-4', 9.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 GL-4', 2.8, 'DiaQueen ATF PA / SP-III (5M)', 9.5),
      filters: flt('Tecfil PSL333 / Mann W930/26', 'Tecfil ARS3015', 'Tecfil ACP862', 'Tecfil PEC3022'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life 50/50'),
      intervals: itv(null, 'Corrente de comando', null, 24),
      notes: 'L200 Triton / Pajero Dakar / Full 3.2 Diesel: cárter de 9,3L e corrente de comando.'
    },
    'mt-4n15-24d': {
      engine: '2.4 16V MIVEC Turbo Diesel (4N15)',
      oil: oil('5W-30', '100% Sintético Low SAPS', 'ACEA C2 / C3 / JASO DL-1', 8.4, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 GL-4 (6M)', 2.6, 'Mitsubishi ATF-PA / Aisin AW-1 (6M / 8M)', 9.5),
      filters: flt('Tecfil PSL335 / Mann W8023', 'Tecfil ARS3018', 'Tecfil ACP864', 'Tecfil PEC3036'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life 50/50'),
      intervals: itv(null, 'Corrente de comando', null, 24),
      notes: 'L200 Triton / Pajero Sport 2.4 MIVEC Diesel (2017+): 8,4L de 5W-30 Low SAPS (C2/C3) para preservar o DPF.'
    },
    'mt-4g94-20': {
      engine: '2.0 16V Flex (4G94 — Pajero TR4)',
      oil: oil('10W-40', 'Semissintético (ou 5W-30 Sintético)', 'API SN / ILSAC GF-5', 3.8, 10000, 12, 5000),
      transmission: tr('SAE 75W-85 GL-4', 2.2, 'DiaQueen ATF SP-III (4M)', 7.2),
      filters: flt('Tecfil PSL134 / Mann W610/3', 'Tecfil ARL3012', 'Tecfil ACP861', 'Tecfil GI50/7'),
      fluids: fld('DOT 4', 'Aditivo Orgânico 50/50'),
      intervals: itv(40000, 'Correia dentada', 80000, 24),
      notes: 'Pajero TR4 2.0: 3,8L de óleo, correia dentada a cada 80.000 km. Revise também os fluidos dos diferenciais 4x4.'
    },
    'mt-4b11-20': {
      engine: '2.0 16V MIVEC (Gasolina / Flex — 4B11)',
      oil: oil('5W-30', '100% Sintético (ou 0W-20)', 'API SP / ILSAC GF-6A', 4.3, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 GL-4', 2.2, 'DiaQueen CVTF-J4 (CVT)', 7.5),
      filters: flt('Tecfil PSL134 / Mann W610/3', 'Tecfil ARL3016', 'Tecfil ACP863', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life 50/50'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'ASX / Lancer / Outlander 2.0 MIVEC: 4,3L de 5W-30 e corrente de comando. Troque fluido do CVT (J4) a cada 50.000 km.'
    },
    'mt-4b40-15t': {
      engine: '1.5 16V Turbo MIVEC Gasolina (4B40)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 4.3, 10000, 12, 5000),
      transmission: tr(null, null, 'DiaQueen CVTF-J4 (CVT 8M)', 7.5),
      filters: flt('Tecfil PSL134 / Mann W610/3', 'Tecfil ARL3019', 'Tecfil ACP863', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Long Life 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Eclipse Cross 1.5 Turbo: 4,3L de 0W-20 API SP (anti-LSPI).'
    },

    /* ---------- SUZUKI / SUBARU ---------- */
    'sz-m13a': {
      engine: '1.3 16V Gasolina (M13A)',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 4.0, 10000, 12, 5000),
      transmission: tr('SAE 75W-90 GL-4 (Diferenciais 80W-90 GL-5)', 1.3),
      filters: flt('Tecfil PSL135 / Mann W610/1', 'Tecfil ARL2220', 'Tecfil ACP880', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Jimny 1.3: 4,0L de 5W-30 e corrente de comando. Após trilhas com água/lama, verifique óleo dos diferenciais.'
    },
    'sz-k15b': {
      engine: '1.5 16V Gasolina (K15B)',
      oil: oil('0W-20', '100% Sintético (ou 5W-30 API SP)', 'API SP / ILSAC GF-6A', 3.6, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 GL-4', 1.3, 'ATF AW-1 (AT 4M)', 5.6),
      filters: flt('Tecfil PSL135 / Mann W610/1', 'Tecfil ARL2224', 'Tecfil ACP882', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico Azul/Verde 50/50'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Jimny Sierra 1.5 (K15B): 3,6L de 0W-20 API SP e corrente de comando.'
    },
    'sz-m16a': {
      engine: '1.6 16V Gasolina (M16A)',
      oil: oil('5W-30', '100% Sintético (ou 0W-20)', 'API SP / ILSAC GF-6A', 3.9, 10000, 12, 5000),
      transmission: tr('SAE 75W-80 GL-4', 2.2, 'ATF AW-1 (Aisin 6M)', 6.5),
      filters: flt('Tecfil PSL135 / Mann W610/1', 'Tecfil ARL2222', 'Tecfil ACP881', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico 50/50'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Vitara / S-Cross / Swift 1.6 (M16A): 3,9L de 5W-30 e corrente de comando.'
    },
    'sz-k14c': {
      engine: '1.4 16V Boosterjet Turbo Gasolina (K14C)',
      oil: oil('5W-30', '100% Sintético', 'API SP / ILSAC GF-6A', 3.3, 10000, 12, 5000),
      transmission: tr(null, null, 'ATF AW-1 (Aisin 6M)', 6.5),
      filters: flt('Tecfil PSL135 / Mann W610/1', 'Tecfil ARL2223', 'Tecfil ACP881', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Aditivo Orgânico 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Vitara / S-Cross 1.4 Boosterjet Turbo: 3,3L de 5W-30 API SP.'
    },
    'sub-fb20': {
      engine: '2.0 16V Boxer Gasolina / e-Boxer (FB20)',
      oil: oil('0W-20', '100% Sintético', 'API SP / ILSAC GF-6A', 4.8, 10000, 12, 5000),
      transmission: tr(null, null, 'Subaru CVTF-II (Lineartronic)', 11.0),
      filters: flt('Mann W67/1 / Subaru 15208AA160', 'Mann C2201', 'Tecfil ACP889', 'Filtro interno no tanque'),
      fluids: fld('DOT 4', 'Subaru Super Coolant (Azul)'),
      intervals: itv(100000, 'Corrente de comando', null, 24),
      notes: 'Motor Boxer 2.0 (Forester / XV / Impreza): 4,8L de 0W-20 API SP, corrente de comando e tração integral AWD.'
    },

    /* ---------- PREMIUM (BMW / AUDI / MERCEDES / VOLVO / LAND ROVER / MINI) ---------- */
    'bmw-n20': {
      engine: '2.0 16V TwinPower Turbo Flex (N20)',
      oil: oil('5W-30', '100% Sintético', 'BMW Longlife-01 / ACEA A3/B4', 5.0, 10000, 12, 6000),
      transmission: tr(null, null, 'ZF 8HP45 (Lifeguard 8 — troca aos 80.000 km)', 8.5),
      filters: flt('Mann HU816x / Mahle OX387D', 'Mann C24025', 'Mann CUK25001', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'BMW Antifreeze Azul / HT-12 (50/50)'),
      intervals: itv(50000, 'Corrente de comando', null, 24),
      notes: 'BMW N20 (320i / 328i / X1 / X3 2013–2019): 5,0L de 5W-30 LL-01. Atenção às guias da corrente de comando acima de 100.000 km.'
    },
    'bmw-b48': {
      engine: '2.0 16V TwinPower Turbo Flex (B48)',
      oil: oil('0W-20', '100% Sintético (ou 5W-30 BMW LL-04)', 'BMW Longlife-17 FE+ / LL-04', 5.25, 10000, 12, 6000),
      transmission: tr(null, null, 'ZF 8HP50 / DCT 7M', 8.5),
      filters: flt('Mann HU6014/1z / Mahle OX813/2D', 'Mann C28037', 'Mann CUK23014', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'BMW HT-12 Verde (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'BMW B48 (320i G20 / 330i / X1 / Mini Cooper S): 5,25L de 0W-20 LL-17 FE+ ou 5W-30 LL-04.'
    },
    'bmw-b38': {
      engine: '1.5 12V TwinPower Turbo (B38 — 3 cil.)',
      oil: oil('0W-20', '100% Sintético (ou 5W-30 LL-04)', 'BMW Longlife-17 FE+ / LL-04', 4.25, 10000, 12, 6000),
      transmission: tr(null, null, 'Aisin 6M / Steptronic DCT 7M', 6.5),
      filters: flt('Mann HU6014/1z', 'Mann C22018', 'Mann CUK23014', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'BMW HT-12 (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'BMW 118i / X1 sDrive18i / Mini Cooper 1.5T: 4,25L com filtro.'
    },
    'mb-m270': {
      engine: '1.6 16V Turbo Flex / Gasolina (M270 / M274)',
      oil: oil('5W-40', '100% Sintético (ou 5W-30)', 'MB 229.5 / ACEA A3/B4', 5.8, 10000, 12, 6000),
      transmission: tr(null, null, '7G-Tronic / 7G-DCT (MB 236.15 / 236.21)', 7.0),
      filters: flt('Mann HU711/6z', 'Mann C27006', 'Mann CUK26007', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 Plus', 'MB 325.0 / 326.0 (50/50)'),
      intervals: itv(50000, 'Corrente de comando', null, 24),
      notes: 'Mercedes 1.6 Turbo (A200 / CLA200 / GLA200 / C180 até 2019): 5,8L (7,0L no C180 longitudinal) de 5W-40 MB 229.5.'
    },
    'mb-m264': {
      engine: '1.5 / 2.0 16V Turbo EQ Boost (M264 / M254)',
      oil: oil('0W-20', '100% Sintético (ou 5W-30 MB 229.52)', 'MB 229.71 / MB 229.52', 6.0, 10000, 12, 6000),
      transmission: tr(null, null, '9G-Tronic (MB 236.17)', 9.0),
      filters: flt('Mann HU6015z', 'Mann C26017', 'Mann CUK26023', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 Plus', 'MB 325.6 Rosa (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Mercedes M264/M254 híbrido leve 48V (C200 / C300 / GLC): 6,0L de 0W-20 MB 229.71 ou 5W-30 MB 229.52.'
    },
    'mb-m282': {
      engine: '1.3 16V Turbo Gasolina (M282)',
      oil: oil('5W-30', '100% Sintético', 'MB 229.52 / ACEA C3', 5.1, 10000, 12, 6000),
      transmission: tr(null, null, '7G-DCT (MB 236.21)', 6.0),
      filters: flt('Mann HU10002z', 'Mann C27038', 'Mann CUK26023', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 Plus', 'MB 325.6 Rosa (50/50)'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Mercedes A200 / CLA200 / GLA200 1.3 Turbo (2019+): 5,1L de 5W-30 MB 229.52.'
    },
    'vv-t5': {
      engine: '2.0 16V Turbo Drive-E (T4 / T5 / T8 Híbrido)',
      oil: oil('0W-20', '100% Sintético', 'Volvo VCC RBS0-2AE / ACEA C5', 5.6, 10000, 12, 6000),
      transmission: tr(null, null, 'Aisin TG-81SC 8M (ATF AW-1)', 7.0),
      filters: flt('Mann HU8014z', 'Mann C29021', 'Mann CUK34003', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'Volvo Coolant OAT 50/50'),
      intervals: itv(60000, 'Correia dentada', 120000, 24),
      notes: 'Volvo Drive-E 2.0 Turbo (XC40 / XC60): obrigatório 0W-20 norma VCC RBS0-2AE (5,6L).'
    },
    'lr-ingenium-20': {
      engine: '2.0 16V Turbo Ingenium Flex / Si4',
      oil: oil('0W-20', '100% Sintético (ou 5W-30 WSS-M2C913-D no Si4)', 'STJLR.51.5122 / ACEA C5', 6.5, 10000, 12, 5000),
      transmission: tr(null, null, 'ZF 9HP (Lifeguard 9)', 6.5),
      filters: flt('Mann HU7029z (Ingenium) / W7015 (Si4)', 'Mann C28019', 'Mann CUK2733', 'Filtro interno no tanque'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(60000, 'Corrente de comando', null, 24),
      notes: 'Evoque / Discovery Sport 2.0 Flex Ingenium (2018+): 6,5L de 0W-20 STJLR.51.5122. Versões Si4 (2012–2017): 5,4L de 5W-30.'
    },
    'lr-diesel-20': {
      engine: '2.0 16V Ingenium Turbo Diesel',
      oil: oil('0W-30', '100% Sintético Low SAPS', 'STJLR.03.5007 / ACEA C2', 6.5, 10000, 12, 5000),
      transmission: tr(null, null, 'ZF 9HP (Lifeguard 9)', 6.5),
      filters: flt('Mann HU7030z', 'Mann C28019', 'Mann CUK2733', 'Mann WK8056'),
      fluids: fld('DOT 4 LV', 'Aditivo Orgânico OAT 50/50'),
      intervals: itv(null, 'Corrente de comando', null, 24),
      notes: 'Evoque / Discovery Sport 2.0 Diesel Ingenium: 6,5L de 0W-30 STJLR.03.5007. Troque a cada 8.000–10.000 km.'
    }
  };

  /* =========================================================================
   * 2. CATÁLOGO SEPARADO: Marca -> Modelo -> [Motorizações por faixa de ano]
   *    Formato de cada motorização (variant):
   *    { id, label, y1, y2, eng, body, fuel, tank, tires, filters?, notes?, oilLiters? }
   * ========================================================================= */
  const MODELS = [
    /* ===================== CHEVROLET ===================== */
    {
      brand: 'Chevrolet', model: 'Chevette', body: 'sedan', variants: [
        { id: 'gm-chevette-14', label: '1.4 8V OHC', y1: 1973, y2: 1982, eng: 'gm-chevette-ohc', fuel: 'gasolina', tank: 45, tires: tir('165/80 R13', 26, 28, 28, 32) },
        { id: 'gm-chevette-16', label: '1.6 / 1.6/S 8V OHC', y1: 1982, y2: 1993, eng: 'gm-chevette-ohc', fuel: 'gasolina', tank: 58, tires: tir('175/70 R13', 26, 28, 28, 32) },
        { id: 'gm-chevette-10', label: '1.0 8V Junior', y1: 1992, y2: 1993, eng: 'gm-chevette-ohc', fuel: 'gasolina', tank: 58, tires: tir('165/70 R13', 26, 28, 28, 32) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Marajó', body: 'sedan', variants: [
        { id: 'gm-marajo-16', label: '1.6 / 1.6/S 8V OHC', y1: 1980, y2: 1989, eng: 'gm-chevette-ohc', fuel: 'gasolina', tank: 45, tires: tir('175/70 R13', 26, 28, 28, 34) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Chevy 500', body: 'pickup', variants: [
        { id: 'gm-chevy500-16', label: '1.6 / 1.6/S 8V OHC', y1: 1983, y2: 1995, eng: 'gm-chevette-ohc', fuel: 'gasolina', tank: 58, tires: tir('175/70 R13', 26, 32, 28, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Opala', body: 'sedan', variants: [
        { id: 'gm-opala-25', label: '2.5 8V 4 cil. (151 / 151-S)', y1: 1969, y2: 1992, eng: 'gm-opala-4c', fuel: 'gasolina', tank: 65, tires: tir('195/70 R14', 28, 28, 30, 34) },
        { id: 'gm-opala-41', label: '4.1 12V 6 cil. (250 / 250-S)', y1: 1971, y2: 1992, eng: 'gm-opala-6c', fuel: 'gasolina', tank: 84, tires: tir('195/70 R14', 30, 30, 32, 36) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Caravan', body: 'sedan', variants: [
        { id: 'gm-caravan-25', label: '2.5 8V 4 cil.', y1: 1975, y2: 1992, eng: 'gm-opala-4c', fuel: 'gasolina', tank: 65, tires: tir('195/70 R14', 28, 30, 30, 36) },
        { id: 'gm-caravan-41', label: '4.1 12V 6 cil.', y1: 1975, y2: 1992, eng: 'gm-opala-6c', fuel: 'gasolina', tank: 65, tires: tir('195/70 R14', 30, 32, 32, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Monza', body: 'sedan', variants: [
        { id: 'gm-monza-18', label: '1.8 8V (Carburado / EFI)', y1: 1982, y2: 1996, eng: 'gm-fam2-8v', fuel: 'gasolina', tank: 57, tires: tir('185/70 R13', 28, 28, 30, 34) },
        { id: 'gm-monza-20', label: '2.0 8V (Carburado / EFI / MPFI)', y1: 1986, y2: 1996, eng: 'gm-fam2-8v', fuel: 'gasolina', tank: 57, tires: tir('185/65 R14', 29, 29, 31, 35) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Kadett', body: 'hatch', variants: [
        { id: 'gm-kadett-18', label: '1.8 8V (Carburado / EFI)', y1: 1989, y2: 1997, eng: 'gm-fam2-8v', fuel: 'gasolina', tank: 60, tires: tir('175/70 R13', 28, 28, 30, 34) },
        { id: 'gm-kadett-20', label: '2.0 8V (GS / GSi / MPFI)', y1: 1989, y2: 1998, eng: 'gm-fam2-8v', fuel: 'gasolina', tank: 60, tires: tir('185/60 R14', 29, 29, 31, 35) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Omega', body: 'sedan', variants: [
        { id: 'gm-omega-20', label: '2.0 / 2.2 8V MPFI', y1: 1992, y2: 1998, eng: 'gm-fam2-8v', fuel: 'gasolina', tank: 75, tires: tir('195/65 R15', 30, 30, 32, 36) },
        { id: 'gm-omega-41', label: '4.1 12V 6 cil. MPFI', y1: 1995, y2: 1998, eng: 'gm-opala-6c', fuel: 'gasolina', tank: 75, oilLiters: 5.0, tires: tir('195/65 R15', 32, 32, 34, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Corsa Hatch', body: 'hatch', variants: [
        { id: 'gm-corsa-h-10', label: '1.0 8V (EFI / MPFI / VHC)', y1: 1994, y2: 2009, eng: 'gm-fam1-8v', fuel: 'flex', tank: 46, tires: tir('165/70 R13', 28, 28, 30, 32) },
        { id: 'gm-corsa-h-14', label: '1.4 8V Econo.Flex', y1: 2007, y2: 2012, eng: 'gm-fam1-8v', fuel: 'flex', tank: 44, tires: tir('175/65 R14', 29, 28, 31, 33) },
        { id: 'gm-corsa-h-16', label: '1.6 8V / 16V MPFI', y1: 1995, y2: 2002, eng: 'gm-fam1-8v', fuel: 'gasolina', tank: 46, tires: tir('175/65 R14', 29, 28, 31, 33) },
        { id: 'gm-corsa-h-18', label: '1.8 8V FlexPower', y1: 2002, y2: 2009, eng: 'gm-fam1-8v', fuel: 'flex', tank: 44, tires: tir('185/60 R14', 30, 29, 32, 34) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Corsa Sedan', body: 'sedan', variants: [
        { id: 'gm-corsa-s-10', label: '1.0 8V (MPFI / VHC)', y1: 1996, y2: 2009, eng: 'gm-fam1-8v', fuel: 'flex', tank: 46, tires: tir('165/70 R13', 28, 28, 30, 34) },
        { id: 'gm-corsa-s-14', label: '1.4 8V Econo.Flex', y1: 2007, y2: 2012, eng: 'gm-fam1-8v', fuel: 'flex', tank: 44, tires: tir('175/65 R14', 29, 29, 31, 35) },
        { id: 'gm-corsa-s-18', label: '1.8 8V FlexPower', y1: 2002, y2: 2009, eng: 'gm-fam1-8v', fuel: 'flex', tank: 44, tires: tir('185/60 R14', 30, 30, 32, 35) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Classic', body: 'sedan', variants: [
        { id: 'gm-classic-10', label: '1.0 8V VHC / VHC-E Flex', y1: 2003, y2: 2016, eng: 'gm-fam1-8v', fuel: 'flex', tank: 54, tires: tir('165/70 R13', 28, 28, 30, 34) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Celta', body: 'hatch', variants: [
        { id: 'gm-celta-10', label: '1.0 8V VHC / VHC-E Flex', y1: 2000, y2: 2015, eng: 'gm-fam1-8v', fuel: 'flex', tank: 54, tires: tir('165/70 R13', 28, 28, 30, 32) },
        { id: 'gm-celta-14', label: '1.4 8V MPFI', y1: 2003, y2: 2007, eng: 'gm-fam1-8v', fuel: 'gasolina', tank: 48, tires: tir('175/65 R14', 29, 28, 31, 33) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Prisma', body: 'sedan', variants: [
        { id: 'gm-prisma-g1-14', label: '1.0 / 1.4 8V Econo.Flex (G1)', y1: 2006, y2: 2012, eng: 'gm-fam1-8v', fuel: 'flex', tank: 54, tires: tir('175/65 R14', 29, 29, 31, 34) },
        { id: 'gm-prisma-10', label: '1.0 8V SPE/4 Flex (G2 / Joy Plus)', y1: 2013, y2: 2021, eng: 'gm-spe4-10', fuel: 'flex', tank: 54, tires: tir('185/65 R15', 32, 32, 34, 36) },
        { id: 'gm-prisma-14', label: '1.4 8V SPE/4 Flex (G2)', y1: 2013, y2: 2019, eng: 'gm-spe4-14', fuel: 'flex', tank: 54, tires: tir('185/65 R15', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Agile', body: 'hatch', variants: [
        { id: 'gm-agile-14', label: '1.4 8V Econo.Flex', y1: 2009, y2: 2014, eng: 'gm-fam1-8v', fuel: 'flex', tank: 54, tires: tir('185/60 R15', 30, 30, 32, 34) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Astra', body: 'hatch', variants: [
        { id: 'gm-astra-18', label: '1.8 8V MPFI', y1: 1999, y2: 2004, eng: 'gm-fam2-8v', fuel: 'gasolina', tank: 52, tires: tir('195/60 R15', 30, 29, 32, 34) },
        { id: 'gm-astra-20', label: '2.0 8V FlexPower', y1: 1999, y2: 2011, eng: 'gm-fam2-8v', fuel: 'flex', tank: 52, tires: tir('205/55 R16', 31, 30, 33, 35) },
        { id: 'gm-astra-20-16v', label: '2.0 16V GSi', y1: 1999, y2: 2005, eng: 'gm-fam2-16v', fuel: 'gasolina', tank: 52, tires: tir('205/55 R16', 32, 30, 34, 36) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Vectra', body: 'sedan', variants: [
        { id: 'gm-vectra-20-8v', label: '2.0 8V (MPFI / FlexPower)', y1: 1996, y2: 2011, eng: 'gm-fam2-8v', fuel: 'flex', tank: 52, tires: tir('205/55 R16', 31, 30, 33, 35) },
        { id: 'gm-vectra-22-16v', label: '2.0 / 2.2 / 2.4 16V', y1: 1996, y2: 2009, eng: 'gm-fam2-16v', fuel: 'flex', tank: 58, tires: tir('215/45 R17', 32, 31, 34, 36) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Meriva', body: 'suv', variants: [
        { id: 'gm-meriva-14', label: '1.4 8V Econo.Flex', y1: 2008, y2: 2012, eng: 'gm-fam1-8v', fuel: 'flex', tank: 52, tires: tir('185/60 R15', 30, 30, 32, 35) },
        { id: 'gm-meriva-18', label: '1.8 8V FlexPower', y1: 2002, y2: 2012, eng: 'gm-fam1-8v', fuel: 'flex', tank: 52, tires: tir('185/60 R15', 30, 30, 32, 35) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Zafira', body: 'suv', variants: [
        { id: 'gm-zafira-20', label: '2.0 8V FlexPower (7 lugares)', y1: 2001, y2: 2012, eng: 'gm-fam2-8v', fuel: 'flex', tank: 58, tires: tir('205/55 R16', 32, 32, 35, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Cobalt', body: 'sedan', variants: [
        { id: 'gm-cobalt-14', label: '1.4 8V Econo.Flex', y1: 2011, y2: 2016, eng: 'gm-fam1-8v', fuel: 'flex', tank: 54, tires: tir('195/65 R15', 32, 32, 34, 36) },
        { id: 'gm-cobalt-18', label: '1.8 8V SPE/4 Flex', y1: 2012, y2: 2020, eng: 'gm-spe4-18', fuel: 'flex', tank: 54, tires: tir('195/65 R15', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Spin', body: 'suv', variants: [
        { id: 'gm-spin-18', label: '1.8 8V SPE/4 Flex', y1: 2012, y2: 2026, eng: 'gm-spe4-18', fuel: 'flex', tank: 53, tires: tir('205/60 R16', 35, 35, 35, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Onix', body: 'hatch', variants: [
        { id: 'gm-onix-g1-10', label: '1.0 8V SPE/4 (G1 / Joy)', y1: 2013, y2: 2021, eng: 'gm-spe4-10', fuel: 'flex', tank: 54, tires: tir('185/65 R15', 32, 32, 34, 36) },
        { id: 'gm-onix-g1-14', label: '1.4 8V SPE/4 (G1)', y1: 2013, y2: 2019, eng: 'gm-spe4-14', fuel: 'flex', tank: 54, tires: tir('185/65 R15', 32, 32, 34, 36) },
        { id: 'gm-onix-g2-10', label: '1.0 12V Aspirado CSS Prime (G2)', y1: 2020, y2: 2026, eng: 'gm-css-10', fuel: 'flex', tank: 44, tires: tir('185/65 R15', 35, 35, 35, 38) },
        { id: 'gm-onix', label: '1.0 12V Turbo CSS Prime (G2 / RS)', y1: 2020, y2: 2026, eng: 'gm-css-10t', fuel: 'flex', tank: 44, tires: tir('195/55 R16', 35, 35, 35, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Onix Plus', body: 'sedan', variants: [
        { id: 'gm-onixplus-10', label: '1.0 12V Aspirado CSS Prime', y1: 2020, y2: 2026, eng: 'gm-css-10', fuel: 'flex', tank: 44, tires: tir('185/65 R15', 35, 35, 35, 38) },
        { id: 'gm-onixplus', label: '1.0 12V Turbo CSS Prime', y1: 2020, y2: 2026, eng: 'gm-css-10t', fuel: 'flex', tank: 44, tires: tir('195/55 R16', 35, 35, 35, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Cruze', body: 'sedan', variants: [
        { id: 'gm-cruze-18', label: '1.8 16V Ecotec Flex (G1)', y1: 2011, y2: 2016, eng: 'gm-ecotec-18', fuel: 'flex', tank: 60, tires: tir('225/50 R17', 32, 32, 35, 36) },
        { id: 'gm-cruze-14t', label: '1.4 16V Turbo Ecotec Flex (G2)', y1: 2016, y2: 2023, eng: 'gm-ecotec-14t', fuel: 'flex', tank: 52, tires: tir('215/50 R17', 35, 35, 36, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Cruze Sport6', body: 'hatch', variants: [
        { id: 'gm-cruzes6-18', label: '1.8 16V Ecotec Flex (G1)', y1: 2012, y2: 2016, eng: 'gm-ecotec-18', fuel: 'flex', tank: 60, tires: tir('225/50 R17', 32, 32, 35, 36) },
        { id: 'gm-cruzes6-14t', label: '1.4 16V Turbo Ecotec Flex (G2 / RS)', y1: 2017, y2: 2023, eng: 'gm-ecotec-14t', fuel: 'flex', tank: 52, tires: tir('215/50 R17', 35, 35, 36, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Tracker', body: 'suv', variants: [
        { id: 'gm-tracker-18', label: '1.8 16V Ecotec Flex', y1: 2014, y2: 2016, eng: 'gm-ecotec-18', fuel: 'flex', tank: 53, tires: tir('215/55 R18', 35, 35, 36, 38) },
        { id: 'gm-tracker-14t', label: '1.4 16V Turbo Ecotec Flex', y1: 2017, y2: 2019, eng: 'gm-ecotec-14t', fuel: 'flex', tank: 53, tires: tir('215/55 R18', 35, 35, 36, 38) },
        { id: 'gm-tracker-10t', label: '1.0 12V Turbo CSS Prime', y1: 2020, y2: 2026, eng: 'gm-css-10t', fuel: 'flex', tank: 44, tires: tir('215/55 R17', 35, 35, 36, 39) },
        { id: 'gm-tracker-12t', label: '1.2 12V Turbo CSS Prime (Premier / RS)', y1: 2020, y2: 2026, eng: 'gm-css-12t', fuel: 'flex', tank: 44, tires: tir('215/55 R17', 35, 35, 36, 39) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Montana', body: 'pickup', variants: [
        { id: 'gm-montana-18', label: '1.8 8V FlexPower (G1)', y1: 2004, y2: 2010, eng: 'gm-fam1-8v', fuel: 'flex', tank: 56, tires: tir('185/60 R15', 30, 34, 32, 42) },
        { id: 'gm-montana-14', label: '1.4 8V Econo.Flex (G1 / G2)', y1: 2007, y2: 2021, eng: 'gm-fam1-8v', fuel: 'flex', tank: 56, tires: tir('185/65 R15', 30, 35, 32, 42) },
        { id: 'gm-montana-12t', label: '1.2 12V Turbo CSS Prime (G3 Nova)', y1: 2023, y2: 2026, eng: 'gm-css-12t', fuel: 'flex', tank: 44, tires: tir('215/55 R17', 35, 35, 36, 42) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Captiva', body: 'suv', variants: [
        { id: 'gm-captiva-24', label: '2.4 16V Ecotec Gasolina', y1: 2009, y2: 2017, eng: 'gm-captiva-24', fuel: 'gasolina', tank: 73, tires: tir('235/60 R17', 33, 33, 35, 38) },
        { id: 'gm-captiva-v6', label: '3.0 / 3.6 V6 AWD', y1: 2008, y2: 2013, eng: 'gm-captiva-v6', fuel: 'gasolina', tank: 73, tires: tir('235/60 R17', 34, 34, 36, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Equinox', body: 'suv', variants: [
        { id: 'gm-equinox-20t', label: '2.0 16V Turbo (262 cv)', y1: 2018, y2: 2020, eng: 'gm-equinox-20t', fuel: 'gasolina', tank: 59, tires: tir('235/50 R19', 35, 35, 36, 38) },
        { id: 'gm-equinox-15t', label: '1.5 16V Turbo (172 / 177 cv)', y1: 2020, y2: 2026, eng: 'gm-equinox-15t', fuel: 'gasolina', tank: 56, tires: tir('225/60 R18', 35, 35, 36, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Blazer', body: 'suv', variants: [
        { id: 'gm-blazer-24', label: '2.4 8V FlexPower', y1: 2001, y2: 2011, eng: 'gm-s10-24flex', fuel: 'flex', tank: 68, tires: tir('235/75 R15', 30, 32, 32, 36) },
        { id: 'gm-blazer-28d', label: '2.8 Turbo Diesel MWM', y1: 2000, y2: 2009, eng: 'gm-mwm-28d', fuel: 'diesel', tank: 68, tires: tir('235/75 R15', 32, 34, 34, 38) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'S10', body: 'pickup', variants: [
        { id: 'gm-s10-24', label: '2.4 8V FlexPower', y1: 2001, y2: 2016, eng: 'gm-s10-24flex', fuel: 'flex', tank: 76, tires: tir('245/70 R16', 32, 34, 34, 42) },
        { id: 'gm-s10-mwm28', label: '2.8 Turbo Diesel MWM Sprint', y1: 2000, y2: 2011, eng: 'gm-mwm-28d', fuel: 'diesel', tank: 76, tires: tir('235/75 R15', 32, 34, 34, 44) },
        { id: 'gm-s10-25flex', label: '2.5 16V SIDI Flex', y1: 2015, y2: 2022, eng: 'gm-s10-25flex', fuel: 'flex', tank: 76, tires: tir('265/60 R18', 35, 35, 35, 42) },
        { id: 'gm-s10-28d', label: '2.8 16V Duramax Turbo Diesel', y1: 2012, y2: 2026, eng: 'gm-duramax-28d', fuel: 'diesel', tank: 76, tires: tir('265/60 R18', 35, 35, 35, 44) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Trailblazer', body: 'suv', variants: [
        { id: 'gm-trailblazer-28d', label: '2.8 16V Duramax Turbo Diesel', y1: 2013, y2: 2026, eng: 'gm-duramax-28d', fuel: 'diesel', tank: 76, tires: tir('265/60 R18', 35, 35, 36, 40) }
      ]
    },
    {
      brand: 'Chevrolet', model: 'Silverado', body: 'pickup', variants: [
        { id: 'gm-silverado-53', label: '5.3 V8 EcoTec3 High Country', y1: 2024, y2: 2026, eng: 'gm-silverado-v8', fuel: 'gasolina', tank: 91, tires: tir('275/60 R20', 36, 36, 38, 44) }
      ]
    },

    /* ===================== VOLKSWAGEN ===================== */
    {
      brand: 'Volkswagen', model: 'Fusca', body: 'hatch', variants: [
        { id: 'vw-fusca-1300', label: '1300 / 1500 Boxer Ar', y1: 1967, y2: 1983, eng: 'vw-ar-1600', fuel: 'gasolina', tank: 41, tires: tir('155/80 R15', 22, 26, 24, 30) },
        { id: 'vw-fusca-1600', label: '1600 Boxer Ar (Itamar / Fafá)', y1: 1974, y2: 1996, eng: 'vw-ar-1600', fuel: 'gasolina', tank: 41, tires: tir('165/80 R15', 22, 28, 24, 30) },
        { id: 'vw-fusca-20tsi', label: '2.0 TSI (EA888)', y1: 2013, y2: 2016, eng: 'vw-ea888-20tsi', fuel: 'gasolina', tank: 55, tires: tir('215/55 R17', 32, 32, 35, 36) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Brasília', body: 'hatch', variants: [
        { id: 'vw-brasilia-1600', label: '1600 Boxer Ar', y1: 1973, y2: 1982, eng: 'vw-ar-1600', fuel: 'gasolina', tank: 46, tires: tir('165/80 R14', 22, 28, 24, 30) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Kombi', body: 'suv', variants: [
        { id: 'vw-kombi-1600', label: '1600 Boxer Ar', y1: 1975, y2: 2005, eng: 'vw-ar-1600', fuel: 'gasolina', tank: 45, tires: tir('185 R14C', 32, 42, 35, 48) },
        { id: 'vw-kombi-14', label: '1.4 8V EA111 TotalFlex', y1: 2006, y2: 2014, eng: 'vw-ea111-14', fuel: 'flex', tank: 45, tires: tir('185 R14C', 34, 42, 36, 48) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Gol', body: 'hatch', variants: [
        { id: 'vw-gol-ap16', label: '1.6 8V AP (Quadrado / Bola / G3 / G4)', y1: 1985, y2: 2008, eng: 'vw-ap', fuel: 'flex', tank: 51, tires: tir('175/70 R13', 28, 28, 30, 32) },
        { id: 'vw-gol-ap18', label: '1.8 / 2.0 8V AP (GL / GTS / GTi)', y1: 1987, y2: 2008, eng: 'vw-ap', fuel: 'gasolina', tank: 51, tires: tir('185/60 R14', 29, 28, 31, 33) },
        { id: 'vw-gol-ea111-10', label: '1.0 8V EA111 (G4 / G5 / G6)', y1: 2005, y2: 2016, eng: 'vw-ea111-10', fuel: 'flex', tank: 55, tires: tir('175/70 R14', 29, 28, 32, 34) },
        { id: 'vw-gol-ea111-16', label: '1.6 8V EA111 (G5 / G6)', y1: 2008, y2: 2016, eng: 'vw-ea111-16', fuel: 'flex', tank: 55, tires: tir('195/55 R15', 30, 29, 32, 34) },
        { id: 'vw-gol-10mpi', label: '1.0 12V MPI EA211 (G7 / G8)', y1: 2016, y2: 2023, eng: 'vw-ea211-10mpi', fuel: 'flex', tank: 55, tires: tir('185/65 R14', 30, 28, 32, 34) },
        { id: 'vw-gol-16msi', label: '1.6 16V MSI EA211 (G7 / G8)', y1: 2016, y2: 2022, eng: 'vw-ea211-16msi', fuel: 'flex', tank: 55, tires: tir('195/55 R15', 30, 29, 32, 35) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Parati', body: 'sedan', variants: [
        { id: 'vw-parati-ap16', label: '1.6 / 1.8 8V AP', y1: 1985, y2: 2012, eng: 'vw-ap', fuel: 'flex', tank: 51, tires: tir('185/60 R14', 29, 30, 31, 35) },
        { id: 'vw-parati-10', label: '1.0 16V / 1.0 Turbo (AT)', y1: 1998, y2: 2004, eng: 'vw-ea111-10', fuel: 'gasolina', tank: 51, tires: tir('185/60 R14', 29, 30, 31, 35) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Santana', body: 'sedan', variants: [
        { id: 'vw-santana-ap18', label: '1.8 / 2.0 8V AP', y1: 1984, y2: 2006, eng: 'vw-ap', fuel: 'gasolina', tank: 72, tires: tir('185/65 R14', 29, 29, 31, 35) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Voyage', body: 'sedan', variants: [
        { id: 'vw-voyage-ap', label: '1.6 / 1.8 8V AP (Quadrado)', y1: 1985, y2: 1995, eng: 'vw-ap', fuel: 'gasolina', tank: 55, tires: tir('175/70 R13', 28, 28, 30, 34) },
        { id: 'vw-voyage-ea111-10', label: '1.0 8V EA111', y1: 2009, y2: 2016, eng: 'vw-ea111-10', fuel: 'flex', tank: 55, tires: tir('175/70 R14', 30, 28, 32, 34) },
        { id: 'vw-voyage-ea111-16', label: '1.6 8V EA111', y1: 2009, y2: 2018, eng: 'vw-ea111-16', fuel: 'flex', tank: 55, tires: tir('195/55 R15', 30, 29, 32, 35) },
        { id: 'vw-voyage-10mpi', label: '1.0 12V MPI EA211', y1: 2016, y2: 2023, eng: 'vw-ea211-10mpi', fuel: 'flex', tank: 55, tires: tir('185/65 R14', 30, 28, 32, 34) },
        { id: 'vw-voyage-16msi', label: '1.6 16V MSI EA211', y1: 2018, y2: 2022, eng: 'vw-ea211-16msi', fuel: 'flex', tank: 55, tires: tir('195/55 R15', 30, 29, 32, 35) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Saveiro', body: 'pickup', variants: [
        { id: 'vw-saveiro-ap', label: '1.6 / 1.8 8V AP (Quadrada / G2–G4)', y1: 1985, y2: 2009, eng: 'vw-ap', fuel: 'flex', tank: 53, tires: tir('175/70 R14', 28, 34, 30, 42) },
        { id: 'vw-saveiro-ea111', label: '1.6 8V EA111 (G5 / G6 / G7)', y1: 2010, y2: 2022, eng: 'vw-ea111-16', fuel: 'flex', tank: 55, tires: tir('205/60 R15', 30, 34, 33, 42) },
        { id: 'vw-saveiro-16msi', label: '1.6 16V MSI EA211 (Cross / Extreme / Robust)', y1: 2014, y2: 2026, eng: 'vw-ea211-16msi', fuel: 'flex', tank: 55, tires: tir('205/60 R15', 30, 34, 33, 42) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Fox', body: 'hatch', variants: [
        { id: 'vw-fox-ea111-10', label: '1.0 8V EA111', y1: 2004, y2: 2015, eng: 'vw-ea111-10', fuel: 'flex', tank: 50, tires: tir('175/70 R14', 30, 28, 32, 34) },
        { id: 'vw-fox-ea111-16', label: '1.6 8V EA111', y1: 2004, y2: 2021, eng: 'vw-ea111-16', fuel: 'flex', tank: 50, tires: tir('195/55 R15', 30, 29, 32, 35) },
        { id: 'vw-fox-10mpi', label: '1.0 12V MPI EA211 (BlueMotion)', y1: 2014, y2: 2018, eng: 'vw-ea211-10mpi', fuel: 'flex', tank: 50, tires: tir('175/70 R14', 32, 30, 34, 36) },
        { id: 'vw-fox-16msi', label: '1.6 16V MSI EA211 (Pepper / Highline)', y1: 2015, y2: 2018, eng: 'vw-ea211-16msi', fuel: 'flex', tank: 50, tires: tir('195/55 R15', 31, 29, 33, 35) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'CrossFox', body: 'hatch', variants: [
        { id: 'vw-crossfox-ea111', label: '1.6 8V EA111', y1: 2005, y2: 2014, eng: 'vw-ea111-16', fuel: 'flex', tank: 50, tires: tir('205/60 R15', 30, 30, 32, 36) },
        { id: 'vw-crossfox-16msi', label: '1.6 16V MSI EA211', y1: 2015, y2: 2018, eng: 'vw-ea211-16msi', fuel: 'flex', tank: 50, tires: tir('205/60 R15', 30, 30, 32, 36) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'SpaceFox', body: 'suv', variants: [
        { id: 'vw-spacefox-ea111', label: '1.6 8V EA111', y1: 2006, y2: 2019, eng: 'vw-ea111-16', fuel: 'flex', tank: 50, tires: tir('195/55 R15', 30, 30, 33, 38) },
        { id: 'vw-spacefox-16msi', label: '1.6 16V MSI EA211', y1: 2015, y2: 2018, eng: 'vw-ea211-16msi', fuel: 'flex', tank: 50, tires: tir('195/55 R15', 30, 30, 33, 38) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Up!', body: 'hatch', variants: [
        { id: 'vw-up-mpi', label: '1.0 12V MPI (EA211 Aspirado)', y1: 2014, y2: 2020, eng: 'vw-ea211-10mpi', fuel: 'flex', tank: 50, tires: tir('175/70 R14', 32, 30, 34, 36) },
        { id: 'vw-up-tsi', label: '1.0 12V 170 TSI (EA211 Turbo)', y1: 2016, y2: 2021, eng: 'vw-ea211-10tsi', fuel: 'flex', tank: 50, tires: tir('185/60 R15', 33, 31, 35, 36) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Polo', body: 'hatch', variants: [
        { id: 'vw-polo-ea111', label: '1.6 8V (EA111 — Geração anterior)', y1: 2002, y2: 2014, eng: 'vw-ea111-16', fuel: 'flex', tank: 45, tires: tir('195/55 R15', 30, 28, 32, 34) },
        { id: 'vw-polo-20', label: '2.0 8V (EA113 — GT / Sportline)', y1: 2002, y2: 2014, eng: 'vw-ea113-20', fuel: 'flex', tank: 45, tires: tir('195/55 R15', 31, 29, 33, 35) },
        { id: 'vw-polo-10mpi', label: '1.0 12V MPI (Track / Robust / MPI)', y1: 2018, y2: 2026, eng: 'vw-ea211-10mpi', fuel: 'flex', tank: 52, tires: tir('185/65 R15', 32, 30, 35, 38) },
        { id: 'vw-polo-16msi', label: '1.6 16V MSI (EA211)', y1: 2018, y2: 2022, eng: 'vw-ea211-16msi', fuel: 'flex', tank: 52, tires: tir('185/65 R15', 32, 30, 35, 38) },
        { id: 'vw-polo-170tsi', label: '1.0 170 TSI (Sense / TSI / Comfortline)', y1: 2023, y2: 2026, eng: 'vw-ea211-10tsi', fuel: 'flex', tank: 52, tires: tir('195/55 R16', 32, 30, 35, 38) },
        { id: 'vw-polo-200tsi', label: '1.0 200 TSI (Comfortline / Highline)', y1: 2018, y2: 2022, eng: 'vw-ea211-10tsi', fuel: 'flex', tank: 52, tires: tir('205/50 R17', 33, 31, 36, 38) },
        { id: 'vw-polo-gts', label: '1.4 250 TSI GTS (EA211)', y1: 2020, y2: 2025, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 52, tires: tir('205/45 R18', 35, 33, 36, 39) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Virtus', body: 'sedan', variants: [
        { id: 'vw-virtus-16msi', label: '1.6 16V MSI (EA211)', y1: 2018, y2: 2022, eng: 'vw-ea211-16msi', fuel: 'flex', tank: 52, tires: tir('195/65 R15', 32, 30, 35, 38) },
        { id: 'vw-virtus-170tsi', label: '1.0 170 TSI (TSI / Sense)', y1: 2023, y2: 2026, eng: 'vw-ea211-10tsi', fuel: 'flex', tank: 52, tires: tir('205/55 R16', 32, 30, 35, 38) },
        { id: 'vw-virtus-200tsi', label: '1.0 200 TSI (Comfortline / Highline)', y1: 2018, y2: 2026, eng: 'vw-ea211-10tsi', fuel: 'flex', tank: 52, tires: tir('205/50 R17', 33, 31, 36, 39) },
        { id: 'vw-virtus-250tsi', label: '1.4 250 TSI (GTS / Exclusive)', y1: 2020, y2: 2026, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 52, tires: tir('205/45 R18', 35, 33, 36, 40) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Nivus', body: 'suv', variants: [
        { id: 'vw-nivus-200tsi', label: '1.0 200 TSI (Sense / Comfortline / Highline)', y1: 2020, y2: 2026, eng: 'vw-ea211-10tsi', fuel: 'flex', tank: 52, tires: tir('205/55 R17', 33, 31, 36, 39) },
        { id: 'vw-nivus-gts', label: '1.4 250 TSI GTS (EA211)', y1: 2025, y2: 2026, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 52, tires: tir('215/45 R18', 35, 33, 36, 40) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'T-Cross', body: 'suv', variants: [
        { id: 'vw-tcross-200tsi', label: '1.0 200 TSI (Sense / 200 TSI / Comfortline)', y1: 2019, y2: 2026, eng: 'vw-ea211-10tsi', fuel: 'flex', tank: 52, tires: tir('205/55 R17', 33, 31, 36, 40) },
        { id: 'vw-tcross-250tsi', label: '1.4 250 TSI (Highline / Extreme)', y1: 2019, y2: 2026, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 52, tires: tir('205/55 R17', 33, 31, 36, 40) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Tera', body: 'suv', variants: [
        { id: 'vw-tera-mpi', label: '1.0 12V MPI (EA211)', y1: 2025, y2: 2026, eng: 'vw-ea211-10mpi', fuel: 'flex', tank: 50, tires: tir('195/65 R15', 32, 30, 35, 38) },
        { id: 'vw-tera-170tsi', label: '1.0 170 TSI (Comfort / High)', y1: 2025, y2: 2026, eng: 'vw-ea211-10tsi', fuel: 'flex', tank: 50, tires: tir('205/55 R17', 33, 31, 36, 38) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Taos', body: 'suv', variants: [
        { id: 'vw-taos-250tsi', label: '1.4 250 TSI (Comfortline / Highline)', y1: 2021, y2: 2026, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 51, tires: tir('215/55 R18', 33, 33, 36, 41) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Golf', body: 'hatch', variants: [
        { id: 'vw-golf-mk4-16', label: '1.6 8V (Mk4 / Mk4,5 — EA111)', y1: 1999, y2: 2013, eng: 'vw-ea111-16', fuel: 'flex', tank: 55, tires: tir('195/65 R15', 30, 29, 32, 35) },
        { id: 'vw-golf-mk4-20', label: '2.0 8V (Mk4 / Mk4,5 — EA113)', y1: 1999, y2: 2013, eng: 'vw-ea113-20', fuel: 'flex', tank: 55, tires: tir('205/55 R16', 31, 30, 33, 36) },
        { id: 'vw-golf-mk4-18t', label: '1.8 20V Turbo GTI (Mk4)', y1: 1999, y2: 2009, eng: 'vw-18t-20v', fuel: 'gasolina', tank: 55, tires: tir('205/55 R16', 32, 30, 34, 36) },
        { id: 'vw-golf-mk7-10tsi', label: '1.0 200 TSI (Mk7)', y1: 2017, y2: 2019, eng: 'vw-ea211-10tsi', fuel: 'flex', tank: 50, tires: tir('205/55 R16', 32, 32, 35, 38) },
        { id: 'vw-golf-mk7-14tsi', label: '1.4 TSI (Mk7 — EA211)', y1: 2014, y2: 2019, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 50, tires: tir('225/45 R17', 33, 33, 36, 39) },
        { id: 'vw-golf-mk7-gti', label: '2.0 TSI GTI (Mk7 — EA888 220/230 cv)', y1: 2014, y2: 2019, eng: 'vw-ea888-gli', fuel: 'gasolina', tank: 50, tires: tir('225/45 R17', 35, 35, 38, 40) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Bora', body: 'sedan', variants: [
        { id: 'vw-bora-20', label: '2.0 8V (EA113)', y1: 2000, y2: 2011, eng: 'vw-ea113-20', fuel: 'gasolina', tank: 55, tires: tir('195/65 R15', 30, 30, 33, 36) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Jetta', body: 'sedan', variants: [
        { id: 'vw-jetta-25', label: '2.5 20V Aspirado (5 cil. — Mk5)', y1: 2006, y2: 2010, eng: 'vw-25-5cil', fuel: 'gasolina', tank: 55, tires: tir('225/45 R17', 32, 32, 35, 38) },
        { id: 'vw-jetta-20flex', label: '2.0 8V TotalFlex (Comfortline — EA113)', y1: 2011, y2: 2016, eng: 'vw-ea113-20', fuel: 'flex', tank: 55, tires: tir('205/55 R16', 32, 32, 35, 38) },
        { id: 'vw-jetta-20tsi', label: '2.0 TSI Highline (EA888 200/211 cv)', y1: 2011, y2: 2018, eng: 'vw-ea888-20tsi', fuel: 'gasolina', tank: 55, tires: tir('225/45 R17', 33, 33, 36, 39) },
        { id: 'vw-jetta-14tsi', label: '1.4 250 TSI (EA211 — Trendline / Comfortline / R-Line)', y1: 2016, y2: 2020, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 50, tires: tir('205/55 R17', 33, 33, 36, 38) },
        { id: 'vw-jetta-gli', label: '2.0 350 TSI GLI (EA888 Gen3 — 230/231 cv)', y1: 2019, y2: 2026, eng: 'vw-ea888-gli', fuel: 'gasolina', tank: 50, tires: tir('225/45 R18', 36, 36, 38, 41) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Passat', body: 'sedan', variants: [
        { id: 'vw-passat-20tsi', label: '2.0 TSI (EA888 200/211/220 cv)', y1: 2007, y2: 2020, eng: 'vw-ea888-20tsi', fuel: 'gasolina', tank: 66, tires: tir('235/45 R18', 35, 35, 38, 41) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Tiguan', body: 'suv', variants: [
        { id: 'vw-tiguan-g1-20tsi', label: '2.0 TSI (G1 — EA888 200 cv)', y1: 2009, y2: 2016, eng: 'vw-ea888-20tsi', fuel: 'gasolina', tank: 64, tires: tir('235/55 R17', 33, 33, 36, 39) },
        { id: 'vw-tiguan-14tsi', label: '1.4 250 TSI (Allspace — EA211)', y1: 2017, y2: 2021, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 58, tires: tir('235/55 R18', 35, 35, 38, 41) },
        { id: 'vw-tiguan-rline', label: '2.0 300 / 350 TSI R-Line (Allspace — EA888)', y1: 2018, y2: 2026, eng: 'vw-ea888-gli', fuel: 'gasolina', tank: 60, tires: tir('255/45 R19', 36, 36, 39, 42) }
      ]
    },
    {
      brand: 'Volkswagen', model: 'Amarok', body: 'pickup', variants: [
        { id: 'vw-amarok-20tdi', label: '2.0 16V TDI Turbo / Biturbo Diesel', y1: 2010, y2: 2022, eng: 'vw-tdi-20', fuel: 'diesel', tank: 80, tires: tir('245/65 R17', 32, 32, 35, 44) },
        { id: 'vw-amarok-v6', label: '3.0 V6 TDI Turbo Diesel (225 / 258 cv)', y1: 2018, y2: 2026, eng: 'vw-tdi-30v6', fuel: 'diesel', tank: 80, tires: tir('255/55 R19', 33, 33, 36, 44) }
      ]
    },

    /* ===================== FIAT ===================== */
    {
      brand: 'Fiat', model: '147', body: 'hatch', variants: [
        { id: 'fiat-147-fiasa', label: '1050 / 1300 8V Fiasa', y1: 1976, y2: 1987, eng: 'fiat-fiasa', fuel: 'gasolina', tank: 38, tires: tir('145/80 R13', 26, 26, 28, 30) }
      ]
    },
    {
      brand: 'Fiat', model: 'Uno', body: 'hatch', variants: [
        { id: 'fiat-uno-fiasa', label: '1.0 / 1.3 / 1.5 Fiasa (Mille / CS / SX)', y1: 1984, y2: 2001, eng: 'fiat-fiasa', fuel: 'gasolina', tank: 50, tires: tir('165/70 R13', 28, 28, 30, 32) },
        { id: 'fiat-uno-fire10', label: '1.0 8V Fire / Fire Evo (Mille / Vivace / Way)', y1: 2001, y2: 2021, eng: 'fiat-fire-10', fuel: 'flex', tank: 48, tires: tir('175/65 R14', 28, 28, 31, 31) },
        { id: 'fiat-uno-fire14', label: '1.4 8V Fire Evo (Attractive / Way / Sporting)', y1: 2010, y2: 2016, eng: 'fiat-fire-14', fuel: 'flex', tank: 48, tires: tir('175/65 R14', 29, 28, 31, 32) },
        { id: 'fiat-uno-firefly10', label: '1.0 6V Firefly (3 cil.)', y1: 2017, y2: 2021, eng: 'fiat-firefly-10', fuel: 'flex', tank: 48, tires: tir('175/65 R14', 30, 29, 32, 33) },
        { id: 'fiat-uno-firefly13', label: '1.3 8V Firefly (4 cil.)', y1: 2017, y2: 2021, eng: 'fiat-firefly-13', fuel: 'flex', tank: 48, tires: tir('185/60 R15', 31, 30, 33, 34) }
      ]
    },
    {
      brand: 'Fiat', model: 'Palio', body: 'hatch', variants: [
        { id: 'fiat-palio-fiasa', label: '1.0 / 1.5 8V Fiasa (G1)', y1: 1996, y2: 2000, eng: 'fiat-fiasa', fuel: 'gasolina', tank: 48, tires: tir('165/70 R13', 28, 28, 30, 32) },
        { id: 'fiat-palio-fire10', label: '1.0 8V Fire / Fire Evo', y1: 2001, y2: 2017, eng: 'fiat-fire-10', fuel: 'flex', tank: 48, tires: tir('175/65 R14', 28, 28, 31, 32) },
        { id: 'fiat-palio-fire14', label: '1.4 8V Fire / Fire Evo', y1: 2005, y2: 2017, eng: 'fiat-fire-14', fuel: 'flex', tank: 48, tires: tir('175/65 R14', 29, 28, 31, 32) },
        { id: 'fiat-palio-etorq16', label: '1.6 16V E.torQ (Essence / Sporting)', y1: 2011, y2: 2017, eng: 'fiat-etorq-16', fuel: 'flex', tank: 48, tires: tir('195/55 R16', 31, 30, 33, 34) }
      ]
    },
    {
      brand: 'Fiat', model: 'Palio Weekend', body: 'sedan', variants: [
        { id: 'fiat-paliow-14', label: '1.4 8V Fire Flex', y1: 2005, y2: 2020, eng: 'fiat-fire-14', fuel: 'flex', tank: 51, tires: tir('185/65 R14', 30, 30, 32, 36) },
        { id: 'fiat-paliow-18', label: '1.6 / 1.8 16V E.torQ (Adventure / Trekking)', y1: 2011, y2: 2020, eng: 'fiat-etorq-18', fuel: 'flex', tank: 51, tires: tir('205/70 R15', 30, 32, 32, 36) }
      ]
    },
    {
      brand: 'Fiat', model: 'Siena', body: 'sedan', variants: [
        { id: 'fiat-siena-fire10', label: '1.0 8V Fire Flex', y1: 2001, y2: 2016, eng: 'fiat-fire-10', fuel: 'flex', tank: 48, tires: tir('175/65 R14', 29, 29, 31, 34) },
        { id: 'fiat-siena-fire14', label: '1.4 8V Fire / Tetrafuel', y1: 2005, y2: 2016, eng: 'fiat-fire-14', fuel: 'flex', tank: 48, tires: tir('185/65 R14', 30, 30, 32, 34) }
      ]
    },
    {
      brand: 'Fiat', model: 'Grand Siena', body: 'sedan', variants: [
        { id: 'fiat-grandsiena-10', label: '1.0 8V Fire Evo', y1: 2016, y2: 2021, eng: 'fiat-fire-10', fuel: 'flex', tank: 48, tires: tir('185/65 R14', 30, 30, 32, 34) },
        { id: 'fiat-grandsiena-14', label: '1.4 8V Fire Evo', y1: 2012, y2: 2021, eng: 'fiat-fire-14', fuel: 'flex', tank: 48, tires: tir('185/65 R14', 30, 30, 32, 34) },
        { id: 'fiat-grandsiena-16', label: '1.6 16V E.torQ', y1: 2012, y2: 2018, eng: 'fiat-etorq-16', fuel: 'flex', tank: 48, tires: tir('195/55 R16', 31, 30, 33, 35) }
      ]
    },
    {
      brand: 'Fiat', model: 'Mobi', body: 'hatch', variants: [
        { id: 'fiat-mobi-fire', label: '1.0 8V Fire Evo', y1: 2016, y2: 2024, eng: 'fiat-fire-10', fuel: 'flex', tank: 47, tires: tir('175/65 R14', 30, 28, 32, 32) },
        { id: 'fiat-mobi-firefly', label: '1.0 6V Firefly (Drive / 2025+)', y1: 2017, y2: 2026, eng: 'fiat-firefly-10', fuel: 'flex', tank: 47, tires: tir('175/65 R14', 30, 28, 32, 32) }
      ]
    },
    {
      brand: 'Fiat', model: 'Argo', body: 'hatch', variants: [
        { id: 'fiat-argo-10', label: '1.0 6V Firefly (3 cil.)', y1: 2017, y2: 2026, eng: 'fiat-firefly-10', fuel: 'flex', tank: 48, tires: tir('175/65 R14', 32, 30, 34, 34) },
        { id: 'fiat-argo-13', label: '1.3 8V Firefly (Drive / Trekking)', y1: 2017, y2: 2026, eng: 'fiat-firefly-13', fuel: 'flex', tank: 48, tires: tir('185/60 R15', 32, 30, 34, 34) },
        { id: 'fiat-argo-18', label: '1.8 16V E.torQ (Precision / HGT)', y1: 2017, y2: 2021, eng: 'fiat-etorq-18', fuel: 'flex', tank: 48, tires: tir('205/50 R17', 33, 31, 35, 35) }
      ]
    },
    {
      brand: 'Fiat', model: 'Cronos', body: 'sedan', variants: [
        { id: 'fiat-cronos-10', label: '1.0 6V Firefly (3 cil.)', y1: 2022, y2: 2026, eng: 'fiat-firefly-10', fuel: 'flex', tank: 48, tires: tir('185/60 R15', 32, 30, 34, 36) },
        { id: 'fiat-cronos-13', label: '1.3 8V Firefly (Drive / Precision CVT)', y1: 2018, y2: 2026, eng: 'fiat-firefly-13', fuel: 'flex', tank: 48, tires: tir('185/60 R15', 32, 30, 34, 36) },
        { id: 'fiat-cronos-18', label: '1.8 16V E.torQ (Precision / HGT)', y1: 2018, y2: 2021, eng: 'fiat-etorq-18', fuel: 'flex', tank: 48, tires: tir('205/50 R17', 33, 31, 35, 37) }
      ]
    },
    {
      brand: 'Fiat', model: 'Punto', body: 'hatch', variants: [
        { id: 'fiat-punto-14', label: '1.4 8V Fire / Attractive', y1: 2007, y2: 2017, eng: 'fiat-fire-14', fuel: 'flex', tank: 48, tires: tir('195/60 R15', 30, 28, 32, 32) },
        { id: 'fiat-punto-16', label: '1.6 16V E.torQ (Essence)', y1: 2011, y2: 2017, eng: 'fiat-etorq-16', fuel: 'flex', tank: 48, tires: tir('195/55 R16', 31, 29, 33, 33) },
        { id: 'fiat-punto-18', label: '1.8 16V E.torQ (Sporting / Blackmotion)', y1: 2011, y2: 2017, eng: 'fiat-etorq-18', fuel: 'flex', tank: 48, tires: tir('195/55 R16', 31, 29, 33, 33) },
        { id: 'fiat-punto-tjet', label: '1.4 16V T-Jet Turbo', y1: 2009, y2: 2016, eng: 'fiat-tjet-14', fuel: 'gasolina', tank: 48, tires: tir('205/50 R17', 32, 30, 34, 34) }
      ]
    },
    {
      brand: 'Fiat', model: 'Bravo', body: 'hatch', variants: [
        { id: 'fiat-bravo-18', label: '1.8 16V E.torQ', y1: 2011, y2: 2016, eng: 'fiat-etorq-18', fuel: 'flex', tank: 58, tires: tir('205/55 R16', 32, 30, 34, 35) },
        { id: 'fiat-bravo-tjet', label: '1.4 16V T-Jet Turbo', y1: 2011, y2: 2016, eng: 'fiat-tjet-14', fuel: 'gasolina', tank: 58, tires: tir('215/45 R17', 33, 31, 35, 36) }
      ]
    },
    {
      brand: 'Fiat', model: 'Stilo', body: 'hatch', variants: [
        { id: 'fiat-stilo-18', label: '1.8 8V Flex (Motor GM Família I)', y1: 2003, y2: 2011, eng: 'gm-fam1-8v', fuel: 'flex', tank: 58, tires: tir('205/55 R16', 31, 30, 33, 35) }
      ]
    },
    {
      brand: 'Fiat', model: 'Linea', body: 'sedan', variants: [
        { id: 'fiat-linea-18', label: '1.8 16V E.torQ', y1: 2011, y2: 2016, eng: 'fiat-etorq-18', fuel: 'flex', tank: 48, tires: tir('195/55 R16', 31, 30, 33, 35) },
        { id: 'fiat-linea-tjet', label: '1.4 16V T-Jet Turbo', y1: 2009, y2: 2012, eng: 'fiat-tjet-14', fuel: 'gasolina', tank: 48, tires: tir('205/50 R17', 32, 31, 34, 36) }
      ]
    },
    {
      brand: 'Fiat', model: 'Idea', body: 'suv', variants: [
        { id: 'fiat-idea-14', label: '1.4 8V Fire Flex', y1: 2006, y2: 2016, eng: 'fiat-fire-14', fuel: 'flex', tank: 48, tires: tir('195/60 R15', 30, 30, 32, 35) },
        { id: 'fiat-idea-16', label: '1.6 16V E.torQ (Essence)', y1: 2011, y2: 2016, eng: 'fiat-etorq-16', fuel: 'flex', tank: 48, tires: tir('195/60 R15', 30, 30, 32, 35) },
        { id: 'fiat-idea-18', label: '1.8 16V E.torQ (Adventure / Sporting)', y1: 2011, y2: 2016, eng: 'fiat-etorq-18', fuel: 'flex', tank: 48, tires: tir('205/70 R15', 31, 31, 33, 36) }
      ]
    },
    {
      brand: 'Fiat', model: 'Doblò', body: 'suv', variants: [
        { id: 'fiat-doblo-14', label: '1.4 8V Fire Flex', y1: 2010, y2: 2016, eng: 'fiat-fire-14', fuel: 'flex', tank: 60, tires: tir('185/65 R15', 32, 35, 35, 42) },
        { id: 'fiat-doblo-18', label: '1.8 16V E.torQ (Essence / Adventure)', y1: 2011, y2: 2021, eng: 'fiat-etorq-18', fuel: 'flex', tank: 60, tires: tir('195/65 R15', 32, 36, 35, 42) }
      ]
    },
    {
      brand: 'Fiat', model: 'Tempra', body: 'sedan', variants: [
        { id: 'fiat-tempra-20', label: '2.0 8V / 16V (Ouro / HLX / SX)', y1: 1992, y2: 1999, eng: 'fiat-tempra-20', fuel: 'gasolina', tank: 65, tires: tir('195/60 R14', 29, 29, 31, 35) }
      ]
    },
    {
      brand: 'Fiat', model: 'Marea', body: 'sedan', variants: [
        { id: 'fiat-marea-20', label: '2.0 / 2.4 20V 5 cil. (ELX / HLX)', y1: 1999, y2: 2007, eng: 'fiat-marea-5c', fuel: 'gasolina', tank: 63, tires: tir('195/60 R15', 31, 30, 33, 35) }
      ]
    },
    {
      brand: 'Fiat', model: 'Fiorino', body: 'pickup', variants: [
        { id: 'fiat-fiorino-14', label: '1.4 8V Fire / Fire Evo Flex', y1: 2014, y2: 2025, eng: 'fiat-fire-14', fuel: 'flex', tank: 58, tires: tir('175/70 R14C', 36, 44, 38, 50) },
        { id: 'fiat-fiorino-13', label: '1.3 8V Firefly Flex', y1: 2025, y2: 2026, eng: 'fiat-firefly-13', fuel: 'flex', tank: 55, tires: tir('175/70 R14C', 36, 44, 38, 50) }
      ]
    },
    {
      brand: 'Fiat', model: 'Pulse', body: 'suv', variants: [
        { id: 'fiat-pulse-13', label: '1.3 8V Firefly (Drive)', y1: 2021, y2: 2026, eng: 'fiat-firefly-13', fuel: 'flex', tank: 47, tires: tir('195/60 R16', 32, 30, 35, 35) },
        { id: 'fiat-pulse-t200', label: '1.0 Turbo 200 (Audace / Impetus / Hybrid)', y1: 2021, y2: 2026, eng: 'fiat-t200-10', fuel: 'flex', tank: 47, tires: tir('205/50 R17', 33, 31, 35, 36) },
        { id: 'fiat-pulse-abarth', label: '1.3 Turbo 270 Abarth (185 cv)', y1: 2023, y2: 2026, eng: 'fiat-t270-13', fuel: 'flex', tank: 47, tires: tir('215/50 R17', 35, 33, 36, 38) }
      ]
    },
    {
      brand: 'Fiat', model: 'Fastback', body: 'suv', variants: [
        { id: 'fiat-fastback-t200', label: '1.0 Turbo 200 (Audace / Impetus / Hybrid)', y1: 2022, y2: 2026, eng: 'fiat-t200-10', fuel: 'flex', tank: 47, tires: tir('205/50 R17', 33, 32, 36, 36) },
        { id: 'fiat-fastback-t270', label: '1.3 Turbo 270 (Limited Edition / Abarth)', y1: 2022, y2: 2026, eng: 'fiat-t270-13', fuel: 'flex', tank: 47, tires: tir('215/45 R18', 35, 33, 36, 38) }
      ]
    },
    {
      brand: 'Fiat', model: 'Strada', body: 'pickup', variants: [
        { id: 'fiat-strada-fire14', label: '1.4 8V Fire / Fire Evo (Working / Endurance)', y1: 2006, y2: 2023, eng: 'fiat-fire-14', fuel: 'flex', tank: 58, tires: tir('175/70 R14', 30, 35, 32, 42) },
        { id: 'fiat-strada-etorq18', label: '1.6 / 1.8 16V E.torQ (Trekking / Adventure)', y1: 2011, y2: 2020, eng: 'fiat-etorq-18', fuel: 'flex', tank: 58, tires: tir('205/70 R15', 31, 36, 33, 44) },
        { id: 'fiat-strada-13', label: '1.3 8V Firefly (Freedom / Volcano / Endurance)', y1: 2020, y2: 2026, eng: 'fiat-firefly-13', fuel: 'flex', tank: 55, tires: tir('195/65 R15', 32, 36, 35, 44) },
        { id: 'fiat-strada-t200', label: '1.0 Turbo 200 (Ultra / Ranch CVT)', y1: 2024, y2: 2026, eng: 'fiat-t200-10', fuel: 'flex', tank: 55, tires: tir('205/55 R16', 33, 36, 35, 44) }
      ]
    },
    {
      brand: 'Fiat', model: 'Toro', body: 'pickup', variants: [
        { id: 'fiat-toro-18', label: '1.8 16V E.torQ Flex (Endurance / Freedom)', y1: 2016, y2: 2021, eng: 'fiat-etorq-18', fuel: 'flex', tank: 60, tires: tir('215/65 R16', 35, 35, 36, 42) },
        { id: 'fiat-toro-t270', label: '1.3 Turbo 270 Flex (185 cv)', y1: 2022, y2: 2026, eng: 'fiat-t270-13', fuel: 'flex', tank: 55, tires: tir('225/60 R18', 35, 35, 36, 42) },
        { id: 'fiat-toro-20d', label: '2.0 MultiJet Turbo Diesel (4x4)', y1: 2016, y2: 2025, eng: 'fiat-multijet-20d', fuel: 'diesel', tank: 60, tires: tir('225/65 R17', 35, 35, 36, 42) },
        { id: 'fiat-toro-22d', label: '2.2 MultiJet Turbo Diesel (200 cv — 4x4)', y1: 2025, y2: 2026, eng: 'fiat-titano-22d', fuel: 'diesel', tank: 60, tires: tir('225/60 R18', 35, 35, 36, 42) }
      ]
    },
    {
      brand: 'Fiat', model: 'Titano', body: 'pickup', variants: [
        { id: 'fiat-titano-22d', label: '2.2 16V Turbo Diesel (4x4)', y1: 2024, y2: 2026, eng: 'fiat-titano-22d', fuel: 'diesel', tank: 80, tires: tir('265/60 R18', 34, 34, 36, 44) }
      ]
    },

    /* ===================== FORD ===================== */
    {
      brand: 'Ford', model: 'Corcel II', body: 'sedan', variants: [
        { id: 'ford-corcel2-16', label: '1.6 8V CHT', y1: 1978, y2: 1986, eng: 'ford-cht', fuel: 'gasolina', tank: 57, tires: tir('165/80 R13', 26, 28, 28, 32) }
      ]
    },
    {
      brand: 'Ford', model: 'Del Rey', body: 'sedan', variants: [
        { id: 'ford-delrey-16', label: '1.6 8V CHT', y1: 1981, y2: 1989, eng: 'ford-cht', fuel: 'gasolina', tank: 57, tires: tir('185/70 R13', 28, 28, 30, 34) },
        { id: 'ford-delrey-18', label: '1.8 8V AP', y1: 1989, y2: 1991, eng: 'vw-ap', fuel: 'gasolina', tank: 57, tires: tir('185/70 R13', 28, 28, 30, 34) }
      ]
    },
    {
      brand: 'Ford', model: 'Pampa', body: 'pickup', variants: [
        { id: 'ford-pampa-16', label: '1.6 8V CHT', y1: 1982, y2: 1997, eng: 'ford-cht', fuel: 'gasolina', tank: 58, tires: tir('175/70 R13', 28, 36, 30, 44) },
        { id: 'ford-pampa-18', label: '1.8 8V AP', y1: 1990, y2: 1997, eng: 'vw-ap', fuel: 'gasolina', tank: 58, tires: tir('175/70 R13', 28, 36, 30, 44) }
      ]
    },
    {
      brand: 'Ford', model: 'Escort', body: 'hatch', variants: [
        { id: 'ford-escort-cht', label: '1.6 8V CHT / Hobby', y1: 1984, y2: 1996, eng: 'ford-cht', fuel: 'gasolina', tank: 47, tires: tir('175/70 R13', 28, 28, 30, 32) },
        { id: 'ford-escort-ap', label: '1.8 / 2.0 8V AP (XR3 / Guarujá / GLX)', y1: 1989, y2: 1996, eng: 'vw-ap', fuel: 'gasolina', tank: 55, tires: tir('185/60 R14', 29, 28, 31, 34) },
        { id: 'ford-escort-rocam', label: '1.6 8V Zetec Rocam / 1.8 16V Zetec', y1: 1997, y2: 2003, eng: 'ford-rocam-16', fuel: 'gasolina', tank: 55, tires: tir('185/65 R14', 30, 29, 32, 34) }
      ]
    },
    {
      brand: 'Ford', model: 'Ka', body: 'hatch', variants: [
        { id: 'ford-ka-rocam10', label: '1.0 8V Zetec Rocam (G1 / G2)', y1: 1999, y2: 2013, eng: 'ford-rocam-10', fuel: 'flex', tank: 45, tires: tir('175/65 R14', 29, 28, 31, 32) },
        { id: 'ford-ka-rocam16', label: '1.6 8V Zetec Rocam (XR / Sport)', y1: 2001, y2: 2013, eng: 'ford-rocam-16', fuel: 'flex', tank: 45, tires: tir('195/55 R15', 30, 28, 32, 33) },
        { id: 'ford-ka-10tivct', label: '1.0 12V Ti-VCT 3 cil. (G3)', y1: 2015, y2: 2021, eng: 'ford-tivct-10', fuel: 'flex', tank: 51, tires: tir('175/65 R14', 30, 30, 33, 35) },
        { id: 'ford-ka-15sigma', label: '1.5 16V Sigma (G3)', y1: 2015, y2: 2018, eng: 'ford-sigma-15', fuel: 'flex', tank: 51, tires: tir('195/55 R15', 30, 30, 33, 35) },
        { id: 'ford-ka-15dragon', label: '1.5 12V Dragon 3 cil. (G3 — AT6 / MT)', y1: 2019, y2: 2021, eng: 'ford-dragon-15', fuel: 'flex', tank: 51, tires: tir('195/55 R15', 31, 30, 33, 35) }
      ]
    },
    {
      brand: 'Ford', model: 'Ka Sedan', body: 'sedan', variants: [
        { id: 'ford-kasedan-10', label: '1.0 12V Ti-VCT (3 cil.)', y1: 2015, y2: 2021, eng: 'ford-tivct-10', fuel: 'flex', tank: 51, tires: tir('175/65 R14', 30, 30, 33, 36) },
        { id: 'ford-kasedan-15sigma', label: '1.5 16V Sigma', y1: 2015, y2: 2018, eng: 'ford-sigma-15', fuel: 'flex', tank: 51, tires: tir('195/55 R15', 30, 30, 33, 36) },
        { id: 'ford-kasedan-15dragon', label: '1.5 12V Dragon (3 cil. — AT6 / MT)', y1: 2019, y2: 2021, eng: 'ford-dragon-15', fuel: 'flex', tank: 51, tires: tir('195/55 R15', 31, 30, 33, 36) }
      ]
    },
    {
      brand: 'Ford', model: 'Fiesta', body: 'hatch', variants: [
        { id: 'ford-fiesta-rocam10', label: '1.0 8V Zetec Rocam', y1: 2000, y2: 2014, eng: 'ford-rocam-10', fuel: 'flex', tank: 45, tires: tir('175/65 R14', 30, 28, 32, 34) },
        { id: 'ford-fiesta-rocam16', label: '1.6 8V Zetec Rocam', y1: 2000, y2: 2014, eng: 'ford-rocam-16', fuel: 'flex', tank: 45, tires: tir('175/65 R14', 30, 28, 32, 34) }
      ]
    },
    {
      brand: 'Ford', model: 'Fiesta Sedan', body: 'sedan', variants: [
        { id: 'ford-fiestas-rocam10', label: '1.0 8V Zetec Rocam', y1: 2005, y2: 2014, eng: 'ford-rocam-10', fuel: 'flex', tank: 45, tires: tir('175/65 R14', 30, 29, 32, 35) },
        { id: 'ford-fiestas-rocam16', label: '1.6 8V Zetec Rocam', y1: 2005, y2: 2014, eng: 'ford-rocam-16', fuel: 'flex', tank: 45, tires: tir('175/65 R14', 30, 29, 32, 35) }
      ]
    },
    {
      brand: 'Ford', model: 'New Fiesta', body: 'hatch', variants: [
        { id: 'ford-newfiesta-15', label: '1.5 16V Sigma', y1: 2013, y2: 2016, eng: 'ford-sigma-15', fuel: 'flex', tank: 51, tires: tir('195/55 R15', 30, 29, 33, 35) },
        { id: 'ford-newfiesta-16', label: '1.6 16V Sigma Ti-VCT', y1: 2011, y2: 2019, eng: 'ford-sigma-16', fuel: 'flex', tank: 51, tires: tir('195/50 R16', 32, 30, 34, 36) },
        { id: 'ford-newfiesta-10t', label: '1.0 12V EcoBoost Turbo', y1: 2016, y2: 2018, eng: 'ford-ecoboost-10', fuel: 'gasolina', tank: 51, tires: tir('195/50 R16', 32, 30, 34, 36) }
      ]
    },
    {
      brand: 'Ford', model: 'New Fiesta Sedan', body: 'sedan', variants: [
        { id: 'ford-newfiestas-16', label: '1.6 16V Sigma Ti-VCT', y1: 2011, y2: 2018, eng: 'ford-sigma-16', fuel: 'flex', tank: 51, tires: tir('195/50 R16', 32, 30, 34, 36) }
      ]
    },
    {
      brand: 'Ford', model: 'EcoSport', body: 'suv', variants: [
        { id: 'ford-eco-rocam16', label: '1.6 8V Zetec Rocam (G1)', y1: 2003, y2: 2012, eng: 'ford-rocam-16', fuel: 'flex', tank: 54, tires: tir('205/65 R15', 30, 30, 33, 36) },
        { id: 'ford-eco-duratec20', label: '2.0 16V Duratec (G1 / G2 até 2017)', y1: 2004, y2: 2017, eng: 'ford-duratec-20', fuel: 'flex', tank: 52, tires: tir('205/60 R16', 31, 31, 34, 38) },
        { id: 'ford-eco-sigma16', label: '1.6 16V Sigma (G2)', y1: 2013, y2: 2017, eng: 'ford-sigma-16', fuel: 'flex', tank: 52, tires: tir('205/65 R15', 30, 30, 33, 36) },
        { id: 'ford-eco-dragon15', label: '1.5 12V Dragon 3 cil. (G2 Facelift)', y1: 2018, y2: 2021, eng: 'ford-dragon-15', fuel: 'flex', tank: 52, tires: tir('205/60 R16', 31, 31, 34, 38) },
        { id: 'ford-eco-direct20', label: '2.0 16V Direct Flex (Storm / Titanium)', y1: 2018, y2: 2021, eng: 'ford-duratec-20', fuel: 'flex', tank: 52, tires: tir('205/50 R17', 33, 33, 35, 38) }
      ]
    },
    {
      brand: 'Ford', model: 'Focus', body: 'hatch', variants: [
        { id: 'ford-focus-rocam16', label: '1.6 8V Zetec Rocam (Mk1 / Mk2)', y1: 2004, y2: 2010, eng: 'ford-rocam-16', fuel: 'flex', tank: 55, tires: tir('195/60 R15', 30, 30, 33, 36) },
        { id: 'ford-focus-sigma16', label: '1.6 16V Sigma (Mk2,5 / Mk3)', y1: 2010, y2: 2019, eng: 'ford-sigma-16', fuel: 'flex', tank: 55, tires: tir('205/55 R16', 32, 32, 35, 38) },
        { id: 'ford-focus-duratec20', label: '2.0 16V Duratec / Direct Flex (Mk2 / Mk3)', y1: 2004, y2: 2019, eng: 'ford-duratec-20', fuel: 'flex', tank: 55, tires: tir('215/50 R17', 33, 33, 36, 39) }
      ]
    },
    {
      brand: 'Ford', model: 'Focus Fastback', body: 'sedan', variants: [
        { id: 'ford-focusfb-20', label: '2.0 16V Direct Flex', y1: 2014, y2: 2019, eng: 'ford-duratec-20', fuel: 'flex', tank: 55, tires: tir('215/50 R17', 33, 33, 36, 39) }
      ]
    },
    {
      brand: 'Ford', model: 'Fusion', body: 'sedan', variants: [
        { id: 'ford-fusion-25', label: '2.5 16V Duratec (Gasolina / Flex)', y1: 2010, y2: 2018, eng: 'ford-duratec-25', fuel: 'flex', tank: 62, tires: tir('235/45 R18', 33, 33, 36, 38) },
        { id: 'ford-fusion-20t', label: '2.0 16V EcoBoost Turbo (FWD / AWD)', y1: 2013, y2: 2020, eng: 'ford-ecoboost-20', fuel: 'gasolina', tank: 62, tires: tir('235/45 R18', 35, 35, 37, 39) },
        { id: 'ford-fusion-hyb', label: '2.0 / 2.5 Hybrid', y1: 2013, y2: 2020, eng: 'ford-hybrid-25', fuel: 'hibrido', tank: 53, tires: tir('235/45 R18', 35, 35, 37, 39) }
      ]
    },
    {
      brand: 'Ford', model: 'Territory', body: 'suv', variants: [
        { id: 'ford-territory-15t', label: '1.5 16V EcoBoost Turbo', y1: 2021, y2: 2026, eng: 'ford-ecoboost-15', fuel: 'gasolina', tank: 60, tires: tir('235/50 R19', 34, 34, 36, 38) }
      ]
    },
    {
      brand: 'Ford', model: 'Bronco Sport', body: 'suv', variants: [
        { id: 'ford-bronco-20t', label: '2.0 16V EcoBoost Turbo Wildtrak 4x4', y1: 2021, y2: 2026, eng: 'ford-ecoboost-20', fuel: 'gasolina', tank: 64, tires: tir('225/65 R17', 35, 35, 37, 39) }
      ]
    },
    {
      brand: 'Ford', model: 'Maverick', body: 'pickup', variants: [
        { id: 'ford-maverick-20t', label: '2.0 16V EcoBoost Turbo AWD (Lariat FX4)', y1: 2022, y2: 2026, eng: 'ford-ecoboost-20', fuel: 'gasolina', tank: 67, tires: tir('225/65 R17', 35, 35, 36, 40) },
        { id: 'ford-maverick-hyb', label: '2.5 Atkinson Hybrid', y1: 2023, y2: 2026, eng: 'ford-hybrid-25', fuel: 'hibrido', tank: 52, tires: tir('225/60 R18', 35, 35, 36, 40) }
      ]
    },
    {
      brand: 'Ford', model: 'Ranger', body: 'pickup', variants: [
        { id: 'ford-ranger-25flex', label: '2.5 16V Duratec Flex', y1: 2013, y2: 2019, eng: 'ford-duratec-25', fuel: 'flex', tank: 80, tires: tir('265/65 R17', 35, 35, 36, 44) },
        { id: 'ford-ranger-22d', label: '2.2 16V Duratorq Turbo Diesel', y1: 2013, y2: 2023, eng: 'ford-ranger-22d', fuel: 'diesel', tank: 80, tires: tir('265/65 R17', 35, 35, 36, 44) },
        { id: 'ford-ranger-32d', label: '3.2 20V Duratorq 5 cil. Turbo Diesel', y1: 2013, y2: 2023, eng: 'ford-ranger-32d', fuel: 'diesel', tank: 80, tires: tir('265/60 R18', 35, 35, 36, 44) },
        { id: 'ford-ranger-20d', label: '2.0 16V EcoBlue Turbo Diesel (Nova Geração)', y1: 2024, y2: 2026, eng: 'ford-ecoblue-20d', fuel: 'diesel', tank: 80, tires: tir('255/70 R17', 35, 35, 36, 44) },
        { id: 'ford-ranger-v6', label: '3.0 V6 Turbo Diesel (250 cv — Nova Geração)', y1: 2024, y2: 2026, eng: 'ford-v6-30d', fuel: 'diesel', tank: 80, tires: tir('255/65 R18', 35, 35, 36, 44) }
      ]
    },

    /* ===================== TOYOTA ===================== */
    {
      brand: 'Toyota', model: 'Etios Hatch', body: 'hatch', variants: [
        { id: 'ty-etios-h-13', label: '1.3 16V Dual VVT-i', y1: 2012, y2: 2021, eng: 'ty-vvti-13', fuel: 'flex', tank: 45, tires: tir('175/65 R14', 32, 32, 34, 36) },
        { id: 'ty-etios-h-15', label: '1.5 16V Dual VVT-i', y1: 2012, y2: 2021, eng: 'ty-vvti-15', fuel: 'flex', tank: 45, tires: tir('185/60 R15', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Toyota', model: 'Etios Sedã', body: 'sedan', variants: [
        { id: 'ty-etios-s-15', label: '1.5 16V Dual VVT-i', y1: 2012, y2: 2021, eng: 'ty-vvti-15', fuel: 'flex', tank: 45, tires: tir('185/60 R15', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Toyota', model: 'Yaris Hatch', body: 'hatch', variants: [
        { id: 'ty-yaris-h-13', label: '1.3 16V Dual VVT-i', y1: 2018, y2: 2021, eng: 'ty-vvti-13', fuel: 'flex', tank: 45, tires: tir('185/60 R15', 32, 32, 34, 36) },
        { id: 'ty-yaris-h-15', label: '1.5 16V Dual VVT-i', y1: 2018, y2: 2026, eng: 'ty-vvti-15', fuel: 'flex', tank: 45, tires: tir('185/60 R15', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Toyota', model: 'Yaris Sedã', body: 'sedan', variants: [
        { id: 'ty-yaris-s-15', label: '1.5 16V Dual VVT-i', y1: 2018, y2: 2026, eng: 'ty-vvti-15', fuel: 'flex', tank: 45, tires: tir('185/60 R15', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Toyota', model: 'Fielder', body: 'sedan', variants: [
        { id: 'ty-fielder-18', label: '1.8 16V VVT-i (Gasolina / Flex)', y1: 2004, y2: 2008, eng: 'ty-vvti-18', fuel: 'flex', tank: 55, tires: tir('195/60 R15', 30, 30, 33, 36) }
      ]
    },
    {
      brand: 'Toyota', model: 'Corolla', body: 'sedan', variants: [
        { id: 'ty-corolla-g9-18', label: '1.8 16V VVT-i (G9 Brad)', y1: 2003, y2: 2008, eng: 'ty-vvti-18', fuel: 'flex', tank: 55, tires: tir('195/60 R15', 30, 30, 32, 34) },
        { id: 'ty-corolla-g10-18', label: '1.8 16V Dual VVT-i (G10 / G11 — GLi)', y1: 2009, y2: 2019, eng: 'ty-vvti-18', fuel: 'flex', tank: 60, tires: tir('205/55 R16', 32, 32, 34, 35) },
        { id: 'ty-corolla-g11-20', label: '2.0 16V Dual VVT-i (G10 / G11 — XEi / Altis)', y1: 2011, y2: 2019, eng: 'ty-vvti-20', fuel: 'flex', tank: 60, tires: tir('205/55 R16', 32, 32, 34, 35) },
        { id: 'ty-corolla-20dyn', label: '2.0 16V Dynamic Force (G12 — GLi / XEi / Altis / GR-S)', y1: 2020, y2: 2026, eng: 'ty-dyn-20', fuel: 'flex', tank: 50, tires: tir('225/45 R17', 33, 32, 35, 36) },
        { id: 'ty-corolla-hyb', label: '1.8 16V Hybrid Flex (G12 — Altis Hybrid)', y1: 2020, y2: 2026, eng: 'ty-hybrid-18', fuel: 'hibrido', tank: 43, tires: tir('225/45 R17', 33, 32, 35, 36) }
      ]
    },
    {
      brand: 'Toyota', model: 'Corolla Cross', body: 'suv', variants: [
        { id: 'ty-ccross-20', label: '2.0 16V Dynamic Force (XR / XRE / GR-S / XRX)', y1: 2021, y2: 2026, eng: 'ty-dyn-20', fuel: 'flex', tank: 47, tires: tir('225/50 R18', 33, 33, 35, 37) },
        { id: 'ty-ccross-hyb', label: '1.8 16V Hybrid Flex (XRV / XRX Hybrid)', y1: 2021, y2: 2026, eng: 'ty-hybrid-18', fuel: 'hibrido', tank: 36, tires: tir('225/50 R18', 33, 33, 35, 37) }
      ]
    },
    {
      brand: 'Toyota', model: 'RAV4', body: 'suv', variants: [
        { id: 'ty-rav4-20', label: '2.0 16V Dual VVT-i Gasolina', y1: 2013, y2: 2018, eng: 'ty-vvti-20', fuel: 'gasolina', tank: 60, tires: tir('225/65 R17', 32, 32, 34, 36) },
        { id: 'ty-rav4-hyb', label: '2.5 16V Hybrid / Plug-in Hybrid', y1: 2019, y2: 2026, eng: 'ty-hybrid-25', fuel: 'hibrido', tank: 55, tires: tir('225/60 R18', 33, 33, 35, 37) }
      ]
    },
    {
      brand: 'Toyota', model: 'Hilux', body: 'pickup', variants: [
        { id: 'ty-hilux-27', label: '2.7 16V Dual VVT-i Flex', y1: 2009, y2: 2022, eng: 'ty-hilux-27', fuel: 'flex', tank: 80, tires: tir('265/65 R17', 32, 32, 35, 42) },
        { id: 'ty-hilux-30d', label: '3.0 16V D-4D Turbo Diesel', y1: 2006, y2: 2015, eng: 'ty-hilux-30d', fuel: 'diesel', tank: 80, tires: tir('265/65 R17', 32, 32, 35, 42) },
        { id: 'ty-hilux-28d', label: '2.8 16V D-4D Turbo Diesel (177 / 204 / 224 cv)', y1: 2016, y2: 2026, eng: 'ty-hilux-28d', fuel: 'diesel', tank: 80, tires: tir('265/60 R18', 32, 32, 35, 42) }
      ]
    },
    {
      brand: 'Toyota', model: 'SW4', body: 'suv', variants: [
        { id: 'ty-sw4-27', label: '2.7 16V Dual VVT-i Flex', y1: 2009, y2: 2021, eng: 'ty-hilux-27', fuel: 'flex', tank: 80, tires: tir('265/65 R17', 32, 32, 34, 38) },
        { id: 'ty-sw4-30d', label: '3.0 16V D-4D Turbo Diesel', y1: 2006, y2: 2015, eng: 'ty-hilux-30d', fuel: 'diesel', tank: 80, tires: tir('265/65 R17', 32, 32, 34, 38) },
        { id: 'ty-sw4-28d', label: '2.8 16V D-4D Turbo Diesel', y1: 2016, y2: 2026, eng: 'ty-hilux-28d', fuel: 'diesel', tank: 80, tires: tir('265/60 R18', 32, 32, 35, 38) }
      ]
    },

    /* ===================== HONDA ===================== */
    {
      brand: 'Honda', model: 'Fit', body: 'hatch', variants: [
        { id: 'hn-fit-14', label: '1.4 i-DSI / i-VTEC (G1 / G2)', y1: 2003, y2: 2014, eng: 'hn-ivtec-14', fuel: 'flex', tank: 42, tires: tir('175/65 R15', 32, 30, 33, 34) },
        { id: 'hn-fit-15', label: '1.5 16V i-VTEC (G1 / G2 / G3)', y1: 2005, y2: 2021, eng: 'hn-ivtec-15', fuel: 'flex', tank: 45, tires: tir('185/60 R15', 32, 30, 33, 34) }
      ]
    },
    {
      brand: 'Honda', model: 'City Sedã', body: 'sedan', variants: [
        { id: 'hn-citys-15', label: '1.5 16V i-VTEC (G1 / G2)', y1: 2009, y2: 2021, eng: 'hn-ivtec-15', fuel: 'flex', tank: 46, tires: tir('185/55 R16', 32, 30, 33, 34) },
        { id: 'hn-citys-15di', label: '1.5 16V DI i-VTEC (Nova Geração)', y1: 2022, y2: 2026, eng: 'hn-di-15', fuel: 'flex', tank: 44, tires: tir('185/55 R16', 32, 30, 33, 34) }
      ]
    },
    {
      brand: 'Honda', model: 'City Hatch', body: 'hatch', variants: [
        { id: 'hn-cityh-15di', label: '1.5 16V DI i-VTEC', y1: 2022, y2: 2026, eng: 'hn-di-15', fuel: 'flex', tank: 39.5, tires: tir('185/55 R16', 32, 30, 33, 34) }
      ]
    },
    {
      brand: 'Honda', model: 'Civic', body: 'sedan', variants: [
        { id: 'hn-civic-18', label: '1.8 16V i-VTEC (G8 New Civic / G9 LXS)', y1: 2007, y2: 2016, eng: 'hn-ivtec-18', fuel: 'flex', tank: 57, tires: tir('205/55 R16', 32, 32, 34, 34) },
        { id: 'hn-civic-20', label: '2.0 16V i-VTEC FlexOne (G9 LXR-EXR / G10 LX-Sport-EXL)', y1: 2013, y2: 2021, eng: 'hn-ivtec-20', fuel: 'flex', tank: 56, tires: tir('215/50 R17', 33, 32, 35, 35) },
        { id: 'hn-civic-15t', label: '1.5 16V Turbo Touring (G10)', y1: 2017, y2: 2021, eng: 'hn-turbo-15', fuel: 'gasolina', tank: 56, tires: tir('215/50 R17', 33, 32, 35, 35) },
        { id: 'hn-civic-ehev', label: '2.0 e:HEV Híbrido (G11)', y1: 2023, y2: 2026, eng: 'hn-ehev-20', fuel: 'hibrido', tank: 40, tires: tir('215/50 R17', 33, 32, 35, 35) }
      ]
    },
    {
      brand: 'Honda', model: 'HR-V', body: 'suv', variants: [
        { id: 'hn-hrv-18', label: '1.8 16V i-VTEC (G1)', y1: 2016, y2: 2021, eng: 'hn-ivtec-18', fuel: 'flex', tank: 51, tires: tir('215/55 R17', 32, 30, 34, 35) },
        { id: 'hn-hrv-15t-g1', label: '1.5 16V Turbo Touring (G1)', y1: 2020, y2: 2021, eng: 'hn-turbo-15', fuel: 'gasolina', tank: 51, tires: tir('215/55 R17', 32, 30, 34, 35) },
        { id: 'hn-hrv-15di', label: '1.5 16V DI i-VTEC Aspirado (G2 — EX / EXL)', y1: 2023, y2: 2026, eng: 'hn-di-15', fuel: 'flex', tank: 50, tires: tir('215/60 R17', 32, 30, 34, 35) },
        { id: 'hn-hrv-15t-g2', label: '1.5 16V DI Turbo Flex (G2 — Advance / Touring)', y1: 2023, y2: 2026, eng: 'hn-turbo-15', fuel: 'flex', tank: 50, tires: tir('215/60 R17', 33, 31, 35, 36) }
      ]
    },
    {
      brand: 'Honda', model: 'WR-V', body: 'suv', variants: [
        { id: 'hn-wrv-15', label: '1.5 16V i-VTEC', y1: 2017, y2: 2026, eng: 'hn-ivtec-15', fuel: 'flex', tank: 45, tires: tir('195/60 R16', 32, 30, 34, 35) }
      ]
    },
    {
      brand: 'Honda', model: 'ZR-V', body: 'suv', variants: [
        { id: 'hn-zrv-20', label: '2.0 16V i-VTEC Gasolina (Touring)', y1: 2024, y2: 2026, eng: 'hn-ivtec-20', fuel: 'gasolina', tank: 53, tires: tir('215/60 R17', 33, 32, 35, 36) }
      ]
    },
    {
      brand: 'Honda', model: 'CR-V', body: 'suv', variants: [
        { id: 'hn-crv-20', label: '2.0 16V i-VTEC (Gasolina / Flex)', y1: 2008, y2: 2017, eng: 'hn-ivtec-20', fuel: 'flex', tank: 58, tires: tir('225/65 R17', 32, 32, 34, 36) },
        { id: 'hn-crv-15t', label: '1.5 16V Turbo Touring AWD', y1: 2018, y2: 2022, eng: 'hn-turbo-15', fuel: 'gasolina', tank: 57, tires: tir('235/60 R18', 33, 33, 35, 37) },
        { id: 'hn-crv-ehev', label: '2.0 e:HEV Advanced Hybrid AWD', y1: 2024, y2: 2026, eng: 'hn-ehev-20', fuel: 'hibrido', tank: 53, tires: tir('235/55 R19', 35, 35, 37, 38) }
      ]
    },

    /* ===================== HYUNDAI ===================== */
    {
      brand: 'Hyundai', model: 'HB20', body: 'hatch', variants: [
        { id: 'hy-hb20-10', label: '1.0 12V Kappa Aspirado', y1: 2012, y2: 2026, eng: 'hy-kappa-10', fuel: 'flex', tank: 50, tires: tir('185/60 R15', 32, 32, 34, 36) },
        { id: 'hy-hb20-10t', label: '1.0 12V Kappa TGDI Turbo', y1: 2016, y2: 2026, eng: 'hy-tgdi-10', fuel: 'flex', tank: 50, tires: tir('195/55 R16', 33, 32, 35, 36) },
        { id: 'hy-hb20-16', label: '1.6 16V Gamma Flex', y1: 2012, y2: 2021, eng: 'hy-gamma-16', fuel: 'flex', tank: 50, tires: tir('185/60 R15', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Hyundai', model: 'HB20S', body: 'sedan', variants: [
        { id: 'hy-hb20s-10', label: '1.0 12V Kappa Aspirado', y1: 2013, y2: 2026, eng: 'hy-kappa-10', fuel: 'flex', tank: 50, tires: tir('185/60 R15', 32, 32, 34, 36) },
        { id: 'hy-hb20s-10t', label: '1.0 12V Kappa TGDI Turbo', y1: 2016, y2: 2026, eng: 'hy-tgdi-10', fuel: 'flex', tank: 50, tires: tir('195/55 R16', 33, 32, 35, 36) },
        { id: 'hy-hb20s-16', label: '1.6 16V Gamma Flex', y1: 2013, y2: 2021, eng: 'hy-gamma-16', fuel: 'flex', tank: 50, tires: tir('185/60 R15', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Hyundai', model: 'Creta', body: 'suv', variants: [
        { id: 'hy-creta-16', label: '1.6 16V Gamma Flex (G1 / Action)', y1: 2017, y2: 2024, eng: 'hy-gamma-16', fuel: 'flex', tank: 55, tires: tir('205/65 R16', 33, 33, 35, 38) },
        { id: 'hy-creta-20', label: '2.0 16V Nu Flex (Prestige / Ultimate)', y1: 2017, y2: 2024, eng: 'hy-nu-20', fuel: 'flex', tank: 55, tires: tir('215/60 R17', 33, 33, 35, 38) },
        { id: 'hy-creta-10t', label: '1.0 12V Kappa TGDI Turbo', y1: 2022, y2: 2026, eng: 'hy-tgdi-10', fuel: 'flex', tank: 50, tires: tir('215/60 R17', 33, 33, 35, 38) },
        { id: 'hy-creta-16t', label: '1.6 16V TGDI Turbo (Ultimate 2025+)', y1: 2025, y2: 2026, eng: 'hy-tgdi-16', fuel: 'gasolina', tank: 50, tires: tir('215/55 R18', 34, 34, 36, 38) }
      ]
    },
    {
      brand: 'Hyundai', model: 'Tucson', body: 'suv', variants: [
        { id: 'hy-tucson-20', label: '2.0 16V (Gasolina / Flex — G1)', y1: 2005, y2: 2018, eng: 'hy-nu-20', fuel: 'flex', tank: 58, tires: tir('235/60 R16', 30, 30, 33, 35) },
        { id: 'hy-tucson-16t', label: '1.6 16V TGDI Turbo (New Tucson)', y1: 2017, y2: 2025, eng: 'hy-tgdi-16', fuel: 'gasolina', tank: 62, tires: tir('225/55 R18', 35, 35, 37, 38) }
      ]
    },
    {
      brand: 'Hyundai', model: 'ix35', body: 'suv', variants: [
        { id: 'hy-ix35-20', label: '2.0 16V Flex', y1: 2011, y2: 2022, eng: 'hy-nu-20', fuel: 'flex', tank: 58, tires: tir('225/55 R18', 33, 33, 35, 37) }
      ]
    },
    {
      brand: 'Hyundai', model: 'i30', body: 'hatch', variants: [
        { id: 'hy-i30-20', label: '2.0 16V Gasolina (G1)', y1: 2009, y2: 2012, eng: 'hy-nu-20', fuel: 'gasolina', tank: 53, tires: tir('225/45 R17', 32, 32, 34, 36) },
        { id: 'hy-i30-16', label: '1.6 16V Flex (G2)', y1: 2013, y2: 2014, eng: 'hy-gamma-16', fuel: 'flex', tank: 53, tires: tir('225/45 R17', 32, 32, 34, 36) },
        { id: 'hy-i30-18', label: '1.8 16V Gasolina (G2)', y1: 2014, y2: 2016, eng: 'hy-nu-20', fuel: 'gasolina', tank: 53, tires: tir('225/45 R17', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Hyundai', model: 'Elantra', body: 'sedan', variants: [
        { id: 'hy-elantra-18', label: '1.8 16V Gasolina', y1: 2012, y2: 2013, eng: 'hy-nu-20', fuel: 'gasolina', tank: 50, tires: tir('215/45 R17', 32, 32, 34, 36) },
        { id: 'hy-elantra-20', label: '2.0 16V Flex', y1: 2014, y2: 2019, eng: 'hy-nu-20', fuel: 'flex', tank: 50, tires: tir('215/45 R17', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Hyundai', model: 'Azera', body: 'sedan', variants: [
        { id: 'hy-azera-v6', label: '3.0 / 3.3 V6 24V Gasolina', y1: 2008, y2: 2020, eng: 'hy-v6-30', fuel: 'gasolina', tank: 70, tires: tir('245/45 R18', 33, 33, 35, 37) }
      ]
    },
    {
      brand: 'Hyundai', model: 'Santa Fe', body: 'suv', variants: [
        { id: 'hy-santafe-v6', label: '3.3 / 3.5 V6 24V Gasolina', y1: 2010, y2: 2020, eng: 'hy-v6-30', fuel: 'gasolina', tank: 64, tires: tir('235/60 R18', 33, 33, 35, 38) }
      ]
    },

    /* ===================== JEEP ===================== */
    {
      brand: 'Jeep', model: 'Renegade', body: 'suv', variants: [
        { id: 'jp-renegade-18', label: '1.8 16V E.torQ Flex', y1: 2015, y2: 2021, eng: 'fiat-etorq-18', fuel: 'flex', tank: 60, tires: tir('215/65 R16', 32, 32, 35, 38) },
        { id: 'jp-renegade-20d', label: '2.0 MultiJet Turbo Diesel 4x4', y1: 2015, y2: 2021, eng: 'fiat-multijet-20d', fuel: 'diesel', tank: 60, tires: tir('215/60 R17', 33, 33, 35, 38) },
        { id: 'jp-renegade-t270', label: '1.3 Turbo 270 Flex (185 cv — 4x2 / 4x4)', y1: 2022, y2: 2026, eng: 'fiat-t270-13', fuel: 'flex', tank: 55, tires: tir('215/60 R17', 32, 32, 35, 38) }
      ]
    },
    {
      brand: 'Jeep', model: 'Compass', body: 'suv', variants: [
        { id: 'jp-compass-20flex', label: '2.0 16V Tigershark Flex', y1: 2017, y2: 2021, eng: 'jeep-tigershark-20', fuel: 'flex', tank: 60, tires: tir('225/55 R18', 32, 32, 35, 38) },
        { id: 'jp-compass-20d', label: '2.0 MultiJet Turbo Diesel TD350 4x4', y1: 2017, y2: 2024, eng: 'fiat-multijet-20d', fuel: 'diesel', tank: 60, tires: tir('225/55 R18', 33, 33, 35, 38) },
        { id: 'jp-compass', label: '1.3 Turbo 270 Flex (185 cv)', y1: 2022, y2: 2026, eng: 'fiat-t270-13', fuel: 'flex', tank: 55, tires: tir('225/55 R18', 32, 32, 35, 38) },
        { id: 'jp-compass-20t', label: '2.0 Turbo Hurricane 4x4 (272 cv — Blackhawk / Overland)', y1: 2025, y2: 2026, eng: 'jeep-hurricane-20', fuel: 'gasolina', tank: 55, tires: tir('235/45 R19', 35, 35, 37, 40) }
      ]
    },
    {
      brand: 'Jeep', model: 'Commander', body: 'suv', variants: [
        { id: 'jp-commander-t270', label: '1.3 Turbo 270 Flex (7 lugares)', y1: 2022, y2: 2026, eng: 'fiat-t270-13', fuel: 'flex', tank: 61, tires: tir('235/50 R19', 34, 34, 36, 40) },
        { id: 'jp-commander-20d', label: '2.0 MultiJet Turbo Diesel TD380 4x4', y1: 2022, y2: 2025, eng: 'fiat-multijet-20d', fuel: 'diesel', tank: 61, tires: tir('235/50 R19', 34, 34, 36, 40) },
        { id: 'jp-commander-22d', label: '2.2 MultiJet Turbo Diesel (200 cv — 4x4)', y1: 2025, y2: 2026, eng: 'fiat-titano-22d', fuel: 'diesel', tank: 61, tires: tir('235/50 R19', 34, 34, 36, 40) },
        { id: 'jp-commander-20t', label: '2.0 Turbo Hurricane 4x4 (272 cv — Blackhawk)', y1: 2025, y2: 2026, eng: 'jeep-hurricane-20', fuel: 'gasolina', tank: 61, tires: tir('235/50 R19', 35, 35, 37, 40) }
      ]
    },
    {
      brand: 'Jeep', model: 'Wrangler', body: 'suv', variants: [
        { id: 'jp-wrangler-v6', label: '3.6 V6 Pentastar (JK)', y1: 2012, y2: 2018, eng: 'jeep-pentastar-36', fuel: 'gasolina', tank: 85, tires: tir('245/75 R17', 35, 35, 37, 37) },
        { id: 'jp-wrangler-20t', label: '2.0 Turbo Hurricane (JL — Sahara / Rubicon)', y1: 2019, y2: 2026, eng: 'jeep-hurricane-20', fuel: 'gasolina', tank: 81, tires: tir('255/75 R17', 37, 37, 39, 39) }
      ]
    },

    /* ===================== RAM ===================== */
    {
      brand: 'RAM', model: 'Rampage', body: 'pickup', variants: [
        { id: 'ram-rampage-20d', label: '2.0 MultiJet Turbo Diesel (Rebel / Laramie)', y1: 2023, y2: 2024, eng: 'fiat-multijet-20d', fuel: 'diesel', tank: 60, tires: tir('235/65 R17', 35, 35, 36, 42) },
        { id: 'ram-rampage-22d', label: '2.2 MultiJet Turbo Diesel (200 cv)', y1: 2025, y2: 2026, eng: 'fiat-titano-22d', fuel: 'diesel', tank: 60, tires: tir('235/60 R18', 35, 35, 36, 42) },
        { id: 'ram-rampage-20t', label: '2.0 Turbo Hurricane 4 (272 cv — R/T / Rebel / Laramie)', y1: 2023, y2: 2026, eng: 'jeep-hurricane-20', fuel: 'gasolina', tank: 55, tires: tir('235/55 R19', 36, 36, 38, 42) }
      ]
    },
    {
      brand: 'RAM', model: '1500', body: 'pickup', variants: [
        { id: 'ram-1500-v8', label: '5.7 V8 HEMI (Rebel / Classic / Limited)', y1: 2021, y2: 2024, eng: 'ram-hemi-57', fuel: 'gasolina', tank: 98, tires: tir('275/70 R18', 38, 38, 42, 46) }
      ]
    },
    {
      brand: 'RAM', model: '2500', body: 'pickup', variants: [
        { id: 'ram-2500-67', label: '6.7 Cummins Turbo Diesel 4x4', y1: 2012, y2: 2026, eng: 'ram-cummins-67', fuel: 'diesel', tank: 117, tires: tir('275/70 R18', 55, 65, 60, 75) }
      ]
    },
    {
      brand: 'RAM', model: '3500', body: 'pickup', variants: [
        { id: 'ram-3500-67', label: '6.7 Cummins Turbo Diesel 4x4', y1: 2022, y2: 2026, eng: 'ram-cummins-67', fuel: 'diesel', tank: 117, tires: tir('275/70 R18', 60, 70, 65, 80) }
      ]
    },

    /* ===================== RENAULT ===================== */
    {
      brand: 'Renault', model: 'Clio', body: 'hatch', variants: [
        { id: 'rn-clio-10', label: '1.0 16V Hi-Flex (D4D)', y1: 2003, y2: 2016, eng: 'rn-d4d-10', fuel: 'flex', tank: 50, tires: tir('175/70 R13', 30, 28, 32, 32) },
        { id: 'rn-clio-16', label: '1.6 16V Hi-Flex (K4M)', y1: 2003, y2: 2009, eng: 'rn-k4m-16', fuel: 'flex', tank: 50, tires: tir('175/65 R14', 30, 28, 32, 32) }
      ]
    },
    {
      brand: 'Renault', model: 'Kwid', body: 'hatch', variants: [
        { id: 'rn-kwid-10', label: '1.0 12V SCe Flex', y1: 2017, y2: 2026, eng: 'rn-sce-10', fuel: 'flex', tank: 38, tires: tir('165/70 R14', 29, 29, 32, 34) },
        { id: 'rn-kwid-etech', label: 'E-Tech 100% Elétrico (65 cv)', y1: 2022, y2: 2026, eng: 'generic-ev', fuel: 'eletrico', tank: 26.8, tires: tir('165/70 R14', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Renault', model: 'Sandero', body: 'hatch', variants: [
        { id: 'rn-sandero-d4d', label: '1.0 16V Hi-Flex (D4D)', y1: 2008, y2: 2016, eng: 'rn-d4d-10', fuel: 'flex', tank: 50, tires: tir('185/65 R15', 30, 30, 33, 35) },
        { id: 'rn-sandero-k4m', label: '1.6 8V / 16V Hi-Flex (K7M / K4M)', y1: 2008, y2: 2016, eng: 'rn-k4m-16', fuel: 'flex', tank: 50, tires: tir('185/65 R15', 30, 30, 33, 35) },
        { id: 'rn-sandero-sce10', label: '1.0 12V SCe (3 cil.)', y1: 2017, y2: 2023, eng: 'rn-sce-10', fuel: 'flex', tank: 50, oilLiters: 3.6, tires: tir('185/65 R15', 30, 30, 33, 35) },
        { id: 'rn-sandero-sce16', label: '1.6 16V SCe Flex', y1: 2017, y2: 2022, eng: 'rn-sce-16', fuel: 'flex', tank: 50, tires: tir('185/65 R15', 31, 30, 33, 35) },
        { id: 'rn-sandero-rs', label: '2.0 16V R.S. (F4R)', y1: 2016, y2: 2022, eng: 'rn-f4r-20', fuel: 'flex', tank: 50, tires: tir('205/45 R17', 33, 31, 35, 35) }
      ]
    },
    {
      brand: 'Renault', model: 'Stepway', body: 'hatch', variants: [
        { id: 'rn-stepway-10', label: '1.0 12V SCe (Zen)', y1: 2022, y2: 2025, eng: 'rn-sce-10', fuel: 'flex', tank: 50, oilLiters: 3.6, tires: tir('205/55 R16', 32, 30, 34, 36) },
        { id: 'rn-stepway-16', label: '1.6 16V SCe (MT / CVT)', y1: 2017, y2: 2025, eng: 'rn-sce-16', fuel: 'flex', tank: 50, tires: tir('205/55 R16', 32, 30, 34, 36) }
      ]
    },
    {
      brand: 'Renault', model: 'Logan', body: 'sedan', variants: [
        { id: 'rn-logan-d4d', label: '1.0 16V Hi-Flex (D4D)', y1: 2008, y2: 2016, eng: 'rn-d4d-10', fuel: 'flex', tank: 50, tires: tir('185/65 R15', 30, 30, 33, 36) },
        { id: 'rn-logan-k4m', label: '1.6 8V / 16V Hi-Flex', y1: 2008, y2: 2016, eng: 'rn-k4m-16', fuel: 'flex', tank: 50, tires: tir('185/65 R15', 30, 30, 33, 36) },
        { id: 'rn-logan-sce10', label: '1.0 12V SCe (3 cil.)', y1: 2017, y2: 2024, eng: 'rn-sce-10', fuel: 'flex', tank: 50, oilLiters: 3.6, tires: tir('185/65 R15', 30, 30, 33, 36) },
        { id: 'rn-logan-sce16', label: '1.6 16V SCe', y1: 2017, y2: 2022, eng: 'rn-sce-16', fuel: 'flex', tank: 50, tires: tir('185/65 R15', 31, 30, 33, 36) }
      ]
    },
    {
      brand: 'Renault', model: 'Duster', body: 'suv', variants: [
        { id: 'rn-duster-k4m', label: '1.6 16V Hi-Flex (K4M)', y1: 2012, y2: 2016, eng: 'rn-k4m-16', fuel: 'flex', tank: 50, tires: tir('215/65 R16', 30, 30, 33, 35) },
        { id: 'rn-duster-20', label: '2.0 16V Flex (F4R — 4x2 / 4x4)', y1: 2012, y2: 2020, eng: 'rn-f4r-20', fuel: 'flex', tank: 50, tires: tir('215/65 R16', 32, 32, 34, 36) },
        { id: 'rn-duster-sce16', label: '1.6 16V SCe (MT / CVT)', y1: 2017, y2: 2026, eng: 'rn-sce-16', fuel: 'flex', tank: 50, tires: tir('215/60 R17', 32, 32, 34, 36) },
        { id: 'rn-duster-13t', label: '1.3 16V TCe Turbo (Iconic / Plus)', y1: 2022, y2: 2026, eng: 'rn-tce-13', fuel: 'flex', tank: 46, tires: tir('215/60 R17', 33, 33, 35, 37) }
      ]
    },
    {
      brand: 'Renault', model: 'Oroch', body: 'pickup', variants: [
        { id: 'rn-oroch-sce16', label: '1.6 16V SCe Flex', y1: 2016, y2: 2026, eng: 'rn-sce-16', fuel: 'flex', tank: 50, tires: tir('215/65 R16', 32, 35, 34, 42) },
        { id: 'rn-oroch-20', label: '2.0 16V Flex (F4R)', y1: 2016, y2: 2022, eng: 'rn-f4r-20', fuel: 'flex', tank: 50, tires: tir('215/65 R16', 32, 35, 34, 42) },
        { id: 'rn-oroch-13t', label: '1.3 16V TCe Turbo (Outsider)', y1: 2023, y2: 2026, eng: 'rn-tce-13', fuel: 'flex', tank: 45, tires: tir('215/65 R16', 33, 35, 35, 42) }
      ]
    },
    {
      brand: 'Renault', model: 'Captur', body: 'suv', variants: [
        { id: 'rn-captur-16', label: '1.6 16V SCe', y1: 2017, y2: 2021, eng: 'rn-sce-16', fuel: 'flex', tank: 50, tires: tir('215/60 R17', 32, 30, 34, 36) },
        { id: 'rn-captur-20', label: '2.0 16V Flex (F4R)', y1: 2017, y2: 2021, eng: 'rn-f4r-20', fuel: 'flex', tank: 50, tires: tir('215/60 R17', 32, 30, 34, 36) },
        { id: 'rn-captur-13t', label: '1.3 16V TCe Turbo', y1: 2022, y2: 2023, eng: 'rn-tce-13', fuel: 'flex', tank: 50, tires: tir('215/60 R17', 33, 31, 35, 36) }
      ]
    },
    {
      brand: 'Renault', model: 'Kardian', body: 'suv', variants: [
        { id: 'rn-kardian-10t', label: '1.0 12V TCe Turbo Flex', y1: 2024, y2: 2026, eng: 'rn-tce-10', fuel: 'flex', tank: 50, tires: tir('205/55 R17', 32, 30, 35, 36) }
      ]
    },
    {
      brand: 'Renault', model: 'Fluence', body: 'sedan', variants: [
        { id: 'rn-fluence-20', label: '2.0 16V Flex (MR20DE)', y1: 2011, y2: 2018, eng: 'ns-mr20de', fuel: 'flex', tank: 60, tires: tir('205/60 R16', 32, 30, 34, 36) }
      ]
    },
    {
      brand: 'Renault', model: 'Mégane', body: 'sedan', variants: [
        { id: 'rn-megane-16', label: '1.6 16V Hi-Flex (K4M)', y1: 2006, y2: 2013, eng: 'rn-k4m-16', fuel: 'flex', tank: 60, tires: tir('205/55 R16', 32, 30, 34, 35) },
        { id: 'rn-megane-20', label: '2.0 16V (F4R)', y1: 2006, y2: 2011, eng: 'rn-f4r-20', fuel: 'gasolina', tank: 60, tires: tir('205/55 R16', 32, 30, 34, 35) }
      ]
    },

    /* ===================== NISSAN ===================== */
    {
      brand: 'Nissan', model: 'March', body: 'hatch', variants: [
        { id: 'ns-march-10', label: '1.0 12V 3 cil. Flex', y1: 2012, y2: 2020, eng: 'ns-hr10', fuel: 'flex', tank: 41, tires: tir('175/60 R15', 32, 30, 34, 35) },
        { id: 'ns-march-16', label: '1.6 16V Flex (HR16DE)', y1: 2012, y2: 2020, eng: 'ns-hr16', fuel: 'flex', tank: 41, tires: tir('185/55 R16', 32, 30, 34, 35) }
      ]
    },
    {
      brand: 'Nissan', model: 'Versa', body: 'sedan', variants: [
        { id: 'ns-versa-10', label: '1.0 12V 3 cil. Flex', y1: 2015, y2: 2020, eng: 'ns-hr10', fuel: 'flex', tank: 41, tires: tir('185/65 R15', 32, 30, 34, 36) },
        { id: 'ns-versa-16', label: '1.6 16V Flex (HR16DE — V-Drive / Novo Versa)', y1: 2012, y2: 2026, eng: 'ns-hr16', fuel: 'flex', tank: 41, tires: tir('205/55 R16', 33, 30, 35, 36) }
      ]
    },
    {
      brand: 'Nissan', model: 'Kicks', body: 'suv', variants: [
        { id: 'ns-kicks-16', label: '1.6 16V Flex (HR16DE — e Kicks Play)', y1: 2017, y2: 2026, eng: 'ns-hr16', fuel: 'flex', tank: 41, tires: tir('205/55 R17', 33, 30, 35, 36) }
      ]
    },
    {
      brand: 'Nissan', model: 'Tiida', body: 'hatch', variants: [
        { id: 'ns-tiida-18', label: '1.8 16V Flex (MR18DE)', y1: 2008, y2: 2013, eng: 'ns-mr18', fuel: 'flex', tank: 52, tires: tir('195/55 R16', 32, 30, 34, 35) }
      ]
    },
    {
      brand: 'Nissan', model: 'Livina', body: 'suv', variants: [
        { id: 'ns-livina-16', label: '1.6 16V Flex (K4M)', y1: 2009, y2: 2014, eng: 'rn-k4m-16', fuel: 'flex', tank: 50, tires: tir('185/65 R15', 32, 32, 34, 36) },
        { id: 'ns-livina-18', label: '1.8 16V Flex (MR18DE / X-Gear / Grand Livina)', y1: 2009, y2: 2014, eng: 'ns-mr18', fuel: 'flex', tank: 50, tires: tir('185/65 R15', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Nissan', model: 'Sentra', body: 'sedan', variants: [
        { id: 'ns-sentra-mr20de', label: '2.0 16V Flex (MR20DE — B16 / B17)', y1: 2008, y2: 2020, eng: 'ns-mr20de', fuel: 'flex', tank: 52, tires: tir('205/50 R17', 33, 33, 35, 36) },
        { id: 'ns-sentra-mr20dd', label: '2.0 16V Gasolina Injeção Direta (B18 Novo Sentra)', y1: 2023, y2: 2026, eng: 'ns-mr20dd', fuel: 'gasolina', tank: 47, tires: tir('215/50 R17', 33, 33, 35, 36) }
      ]
    },
    {
      brand: 'Nissan', model: 'Frontier', body: 'pickup', variants: [
        { id: 'ns-frontier-25d', label: '2.5 16V Turbo Diesel (YD25)', y1: 2008, y2: 2016, eng: 'ns-yd25d', fuel: 'diesel', tank: 80, tires: tir('255/70 R16', 32, 34, 35, 42) },
        { id: 'ns-frontier-23d', label: '2.3 16V Turbo / Biturbo Diesel (YS23)', y1: 2017, y2: 2026, eng: 'ns-ys23d', fuel: 'diesel', tank: 73, tires: tir('255/60 R18', 33, 33, 35, 42) }
      ]
    },

    /* ===================== PEUGEOT ===================== */
    {
      brand: 'Peugeot', model: '206', body: 'hatch', variants: [
        { id: 'pg-206-14', label: '1.4 8V Flex (TU3)', y1: 2004, y2: 2010, eng: 'psa-tu3-14', fuel: 'flex', tank: 50, tires: tir('175/65 R14', 30, 30, 32, 34) },
        { id: 'pg-206-16', label: '1.6 16V Flex (TU5JP4)', y1: 2001, y2: 2008, eng: 'psa-ec5-16', fuel: 'flex', tank: 50, tires: tir('185/65 R14', 30, 30, 32, 34) }
      ]
    },
    {
      brand: 'Peugeot', model: '207', body: 'hatch', variants: [
        { id: 'pg-207-14', label: '1.4 8V Flex (Hatch / Passion / SW)', y1: 2009, y2: 2015, eng: 'psa-tu3-14', fuel: 'flex', tank: 50, tires: tir('175/65 R14', 30, 30, 32, 34) },
        { id: 'pg-207-16', label: '1.6 16V Flex (XS)', y1: 2009, y2: 2013, eng: 'psa-ec5-16', fuel: 'flex', tank: 50, tires: tir('185/60 R15', 31, 30, 33, 34) }
      ]
    },
    {
      brand: 'Peugeot', model: 'Hoggar', body: 'pickup', variants: [
        { id: 'pg-hoggar-14', label: '1.4 8V Flex', y1: 2011, y2: 2014, eng: 'psa-tu3-14', fuel: 'flex', tank: 55, tires: tir('175/70 R14', 30, 36, 32, 44) },
        { id: 'pg-hoggar-16', label: '1.6 16V Flex (Escapade)', y1: 2011, y2: 2014, eng: 'psa-ec5-16', fuel: 'flex', tank: 55, tires: tir('185/65 R15', 30, 36, 32, 44) }
      ]
    },
    {
      brand: 'Peugeot', model: '208', body: 'hatch', variants: [
        { id: 'pg-208-15', label: '1.5 8V Flex (G1)', y1: 2013, y2: 2016, eng: 'psa-tu4-15', fuel: 'flex', tank: 55, tires: tir('195/60 R15', 32, 30, 34, 36) },
        { id: 'pg-208-12', label: '1.2 12V PureTech 3 cil. (G1)', y1: 2016, y2: 2020, eng: 'psa-eb2-12', fuel: 'flex', tank: 55, tires: tir('195/60 R15', 32, 30, 34, 36) },
        { id: 'pg-208-16', label: '1.6 16V EC5 Flex (G1 / G2)', y1: 2013, y2: 2024, eng: 'psa-ec5-16', fuel: 'flex', tank: 47, tires: tir('195/55 R16', 32, 32, 35, 36) },
        { id: 'pg-208-10', label: '1.0 6V Firefly (G2 — Like / Style / Active)', y1: 2023, y2: 2026, eng: 'fiat-firefly-10', fuel: 'flex', tank: 47, tires: tir('195/55 R16', 32, 32, 35, 36) },
        { id: 'pg-208-t200', label: '1.0 Turbo 200 (G2 — Allure / GT / Hybrid)', y1: 2024, y2: 2026, eng: 'fiat-t200-10', fuel: 'flex', tank: 47, tires: tir('205/45 R17', 33, 32, 35, 36) },
        { id: 'pg-208-gt-thp', label: '1.6 16V THP GT (G1)', y1: 2016, y2: 2020, eng: 'psa-thp-16', fuel: 'flex', tank: 55, tires: tir('205/45 R17', 34, 32, 36, 36) }
      ]
    },
    {
      brand: 'Peugeot', model: '2008', body: 'suv', variants: [
        { id: 'pg-2008-16', label: '1.6 16V EC5 Flex (G1)', y1: 2015, y2: 2024, eng: 'psa-ec5-16', fuel: 'flex', tank: 55, tires: tir('205/60 R16', 32, 32, 35, 37) },
        { id: 'pg-2008-thp', label: '1.6 16V THP Turbo (G1 — Griffe)', y1: 2015, y2: 2024, eng: 'psa-thp-16', fuel: 'flex', tank: 55, tires: tir('205/60 R16', 33, 32, 35, 38) },
        { id: 'pg-2008-t200', label: '1.0 Turbo 200 (Nova Geração G2)', y1: 2025, y2: 2026, eng: 'fiat-t200-10', fuel: 'flex', tank: 47, tires: tir('215/60 R17', 32, 32, 35, 38) }
      ]
    },
    {
      brand: 'Peugeot', model: '307', body: 'hatch', variants: [
        { id: 'pg-307-16', label: '1.6 16V Flex', y1: 2003, y2: 2012, eng: 'psa-ec5-16', fuel: 'flex', tank: 60, tires: tir('205/55 R16', 32, 32, 35, 37) },
        { id: 'pg-307-20', label: '2.0 16V (Gasolina / Flex)', y1: 2003, y2: 2012, eng: 'psa-ew10-20', fuel: 'flex', tank: 60, tires: tir('205/55 R16', 32, 32, 35, 37) }
      ]
    },
    {
      brand: 'Peugeot', model: '308', body: 'hatch', variants: [
        { id: 'pg-308-16', label: '1.6 16V EC5 Flex', y1: 2012, y2: 2016, eng: 'psa-ec5-16', fuel: 'flex', tank: 60, tires: tir('205/55 R16', 32, 32, 35, 37) },
        { id: 'pg-308-20', label: '2.0 16V Flex (EW10A)', y1: 2012, y2: 2016, eng: 'psa-ew10-20', fuel: 'flex', tank: 60, tires: tir('225/45 R17', 33, 33, 35, 38) },
        { id: 'pg-308-thp', label: '1.6 16V THP Turbo (Griffe / Business)', y1: 2013, y2: 2019, eng: 'psa-thp-16', fuel: 'flex', tank: 60, tires: tir('225/45 R17', 34, 34, 36, 39) }
      ]
    },
    {
      brand: 'Peugeot', model: '408', body: 'sedan', variants: [
        { id: 'pg-408-20', label: '2.0 16V Flex (EW10A)', y1: 2011, y2: 2016, eng: 'psa-ew10-20', fuel: 'flex', tank: 60, tires: tir('225/45 R17', 33, 33, 35, 38) },
        { id: 'pg-408-thp', label: '1.6 16V THP Turbo', y1: 2012, y2: 2019, eng: 'psa-thp-16', fuel: 'flex', tank: 60, tires: tir('225/45 R17', 34, 34, 36, 39) }
      ]
    },
    {
      brand: 'Peugeot', model: '3008', body: 'suv', variants: [
        { id: 'pg-3008-thp', label: '1.6 16V THP Turbo', y1: 2011, y2: 2025, eng: 'psa-thp-16', fuel: 'gasolina', tank: 53, tires: tir('235/50 R19', 33, 33, 36, 38) }
      ]
    },

    /* ===================== CITROËN ===================== */
    {
      brand: 'Citroën', model: 'C3', body: 'hatch', variants: [
        { id: 'ct-c3-14', label: '1.4 8V Flex (G1)', y1: 2004, y2: 2012, eng: 'psa-tu3-14', fuel: 'flex', tank: 47, tires: tir('185/60 R15', 30, 30, 32, 34) },
        { id: 'ct-c3-15', label: '1.5 8V Flex (G2)', y1: 2013, y2: 2016, eng: 'psa-tu4-15', fuel: 'flex', tank: 55, tires: tir('195/60 R15', 31, 30, 33, 35) },
        { id: 'ct-c3-12', label: '1.2 12V PureTech 3 cil. (G2)', y1: 2016, y2: 2021, eng: 'psa-eb2-12', fuel: 'flex', tank: 55, tires: tir('195/60 R15', 32, 30, 34, 35) },
        { id: 'ct-c3-16', label: '1.6 16V EC5 Flex (G1 / G2 / G3)', y1: 2004, y2: 2024, eng: 'psa-ec5-16', fuel: 'flex', tank: 47, tires: tir('195/65 R15', 32, 32, 35, 36) },
        { id: 'ct-c3-10', label: '1.0 6V Firefly (G3 — Live / Feel)', y1: 2023, y2: 2026, eng: 'fiat-firefly-10', fuel: 'flex', tank: 47, tires: tir('195/65 R15', 32, 32, 35, 36) },
        { id: 'ct-c3-t200', label: '1.0 Turbo 200 (G3 — You!)', y1: 2025, y2: 2026, eng: 'fiat-t200-10', fuel: 'flex', tank: 47, tires: tir('195/65 R15', 33, 32, 35, 36) }
      ]
    },
    {
      brand: 'Citroën', model: 'C3 Aircross', body: 'suv', variants: [
        { id: 'ct-aircross-16', label: '1.6 16V EC5 Flex (G1)', y1: 2011, y2: 2020, eng: 'psa-ec5-16', fuel: 'flex', tank: 55, tires: tir('205/60 R16', 32, 32, 35, 37) },
        { id: 'ct-aircross-t200', label: '1.0 Turbo 200 (Novo C3 Aircross 5/7 lugares)', y1: 2024, y2: 2026, eng: 'fiat-t200-10', fuel: 'flex', tank: 47, tires: tir('215/60 R17', 33, 33, 36, 40) }
      ]
    },
    {
      brand: 'Citroën', model: 'Basalt', body: 'suv', variants: [
        { id: 'ct-basalt-10', label: '1.0 6V Firefly (Feel)', y1: 2025, y2: 2026, eng: 'fiat-firefly-10', fuel: 'flex', tank: 47, tires: tir('205/60 R16', 32, 32, 35, 36) },
        { id: 'ct-basalt-t200', label: '1.0 Turbo 200 (Feel / Shine)', y1: 2025, y2: 2026, eng: 'fiat-t200-10', fuel: 'flex', tank: 47, tires: tir('205/60 R16', 33, 32, 35, 37) }
      ]
    },
    {
      brand: 'Citroën', model: 'C4 Cactus', body: 'suv', variants: [
        { id: 'ct-cactus-16', label: '1.6 16V EC5 Flex (Live / Feel)', y1: 2018, y2: 2024, eng: 'psa-ec5-16', fuel: 'flex', tank: 55, tires: tir('205/55 R17', 32, 32, 35, 36) },
        { id: 'ct-cactus-thp', label: '1.6 16V THP Turbo (Shine)', y1: 2018, y2: 2024, eng: 'psa-thp-16', fuel: 'flex', tank: 55, tires: tir('205/55 R17', 33, 32, 35, 37) }
      ]
    },
    {
      brand: 'Citroën', model: 'C4 Lounge', body: 'sedan', variants: [
        { id: 'ct-c4lounge-20', label: '2.0 16V Flex (EW10A)', y1: 2014, y2: 2016, eng: 'psa-ew10-20', fuel: 'flex', tank: 60, tires: tir('225/45 R17', 33, 33, 35, 38) },
        { id: 'ct-c4lounge-thp', label: '1.6 16V THP Turbo Flex', y1: 2014, y2: 2020, eng: 'psa-thp-16', fuel: 'flex', tank: 60, tires: tir('225/45 R17', 34, 34, 36, 39) }
      ]
    },
    {
      brand: 'Citroën', model: 'C4 Hatch', body: 'hatch', variants: [
        { id: 'ct-c4h-16', label: '1.6 16V Flex', y1: 2009, y2: 2014, eng: 'psa-ec5-16', fuel: 'flex', tank: 60, tires: tir('205/55 R16', 32, 32, 35, 37) },
        { id: 'ct-c4h-20', label: '2.0 16V Flex (EW10A)', y1: 2009, y2: 2014, eng: 'psa-ew10-20', fuel: 'flex', tank: 60, tires: tir('205/55 R16', 32, 32, 35, 37) }
      ]
    },
    {
      brand: 'Citroën', model: 'C4 Pallas', body: 'sedan', variants: [
        { id: 'ct-c4pallas-20', label: '2.0 16V Flex (EW10A)', y1: 2007, y2: 2013, eng: 'psa-ew10-20', fuel: 'flex', tank: 60, tires: tir('215/55 R16', 32, 32, 35, 38) }
      ]
    },

    /* ===================== BYD ===================== */
    {
      brand: 'BYD', model: 'Dolphin Mini', body: 'hatch', variants: [
        { id: 'byd-dolphin-mini', label: 'EV 38 kWh (75 cv — 100% Elétrico)', y1: 2024, y2: 2026, eng: 'byd-ev', fuel: 'eletrico', tank: 38.0, tires: tir('175/55 R16', 36, 36, 38, 38) }
      ]
    },
    {
      brand: 'BYD', model: 'Dolphin', body: 'hatch', variants: [
        { id: 'byd-dolphin-gs', label: 'GS 44,9 kWh (95 cv — 100% Elétrico)', y1: 2023, y2: 2026, eng: 'byd-ev', fuel: 'eletrico', tank: 44.9, tires: tir('195/60 R16', 36, 36, 38, 38) },
        { id: 'byd-dolphin-plus', label: 'Plus 60,5 kWh (204 cv — 100% Elétrico)', y1: 2023, y2: 2026, eng: 'byd-ev', fuel: 'eletrico', tank: 60.5, tires: tir('205/50 R17', 36, 36, 38, 38) }
      ]
    },
    {
      brand: 'BYD', model: 'Yuan Pro', body: 'suv', variants: [
        { id: 'byd-yuan-pro', label: 'EV 45,1 kWh (177 cv — 100% Elétrico)', y1: 2024, y2: 2026, eng: 'byd-ev', fuel: 'eletrico', tank: 45.1, tires: tir('215/60 R17', 36, 36, 38, 38) }
      ]
    },
    {
      brand: 'BYD', model: 'Yuan Plus', body: 'suv', variants: [
        { id: 'byd-yuan-plus', label: 'EV 60,5 kWh (204 cv — 100% Elétrico)', y1: 2023, y2: 2026, eng: 'byd-ev', fuel: 'eletrico', tank: 60.5, tires: tir('215/55 R18', 36, 36, 38, 38) }
      ]
    },
    {
      brand: 'BYD', model: 'Song Pro', body: 'suv', variants: [
        { id: 'byd-songpro', label: '1.5 DM-i Híbrido Plug-in (GL / GS)', y1: 2024, y2: 2026, eng: 'byd-dmi-15', fuel: 'hibrido', tank: 52, tires: tir('225/60 R18', 36, 36, 38, 38) }
      ]
    },
    {
      brand: 'BYD', model: 'Song Plus', body: 'suv', variants: [
        { id: 'byd-songplus', label: '1.5 DM-i Híbrido Plug-in', y1: 2023, y2: 2026, eng: 'byd-dmi-15', fuel: 'hibrido', tank: 52, tires: tir('235/50 R19', 36, 36, 38, 38) }
      ]
    },
    {
      brand: 'BYD', model: 'King', body: 'sedan', variants: [
        { id: 'byd-king', label: '1.5 DM-i Híbrido Plug-in (GL / GS)', y1: 2024, y2: 2026, eng: 'byd-dmi-15', fuel: 'hibrido', tank: 48, tires: tir('215/55 R17', 35, 35, 37, 37) }
      ]
    },
    {
      brand: 'BYD', model: 'Seal', body: 'sedan', variants: [
        { id: 'byd-seal', label: 'AWD 82,5 kWh (531 cv — 100% Elétrico)', y1: 2023, y2: 2026, eng: 'byd-ev', fuel: 'eletrico', tank: 82.5, tires: tir('235/45 R19', 38, 38, 40, 40) }
      ]
    },
    {
      brand: 'BYD', model: 'Shark', body: 'pickup', variants: [
        { id: 'byd-shark', label: '1.5 Turbo DMO Híbrido Plug-in (437 cv)', y1: 2024, y2: 2026, eng: 'byd-dmo-15t', fuel: 'hibrido', tank: 60, tires: tir('265/65 R18', 36, 36, 38, 42) }
      ]
    },

    /* ===================== GWM ===================== */
    {
      brand: 'GWM', model: 'Ora 03', body: 'hatch', variants: [
        { id: 'gwm-ora-skin', label: 'Skin 48 kWh (171 cv — 100% Elétrico)', y1: 2023, y2: 2026, eng: 'gwm-ev', fuel: 'eletrico', tank: 48.0, tires: tir('215/50 R18', 36, 36, 38, 38) },
        { id: 'gwm-ora-gt', label: 'GT 63 kWh (171 cv — 100% Elétrico)', y1: 2023, y2: 2026, eng: 'gwm-ev', fuel: 'eletrico', tank: 63.0, tires: tir('215/50 R18', 36, 36, 38, 38) }
      ]
    },
    {
      brand: 'GWM', model: 'Haval H6', body: 'suv', variants: [
        { id: 'gwm-h6-hev', label: '1.5 Turbo HEV2 (243 cv — Híbrido)', y1: 2023, y2: 2026, eng: 'gwm-hev-15t', fuel: 'hibrido', tank: 60, tires: tir('225/55 R19', 36, 36, 38, 38) },
        { id: 'gwm-h6-phev', label: '1.5 Turbo PHEV19 / PHEV34 / GT (Plug-in)', y1: 2023, y2: 2026, eng: 'gwm-hev-15t', fuel: 'hibrido', tank: 55, tires: tir('235/55 R19', 36, 36, 38, 38) }
      ]
    },
    {
      brand: 'GWM', model: 'Tank 300', body: 'suv', variants: [
        { id: 'gwm-tank300', label: '2.0 Turbo Hi4-T Híbrido Plug-in (394 cv)', y1: 2025, y2: 2026, eng: 'gwm-tank-20t', fuel: 'hibrido', tank: 70, tires: tir('265/60 R18', 35, 35, 38, 40) }
      ]
    },

    /* ===================== CAOA CHERY ===================== */
    {
      brand: 'Caoa Chery', model: 'Tiggo 2', body: 'suv', variants: [
        { id: 'ch-tiggo2-15', label: '1.5 16V Flex', y1: 2018, y2: 2022, eng: 'ch-acteco-15', fuel: 'flex', tank: 50, tires: tir('205/55 R16', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Caoa Chery', model: 'Tiggo 5x', body: 'suv', variants: [
        { id: 'ch-tiggo5x-15t', label: '1.5 Turbo Flex (Sport / Pro)', y1: 2019, y2: 2026, eng: 'ch-acteco-15t', fuel: 'flex', tank: 51, tires: tir('215/55 R18', 33, 33, 35, 37) },
        { id: 'ch-tiggo5x-hyb', label: '1.5 Turbo Pro Hybrid Max Drive (48V)', y1: 2022, y2: 2026, eng: 'ch-acteco-15t', fuel: 'hibrido', tank: 51, tires: tir('215/55 R18', 33, 33, 35, 37) }
      ]
    },
    {
      brand: 'Caoa Chery', model: 'Tiggo 7', body: 'suv', variants: [
        { id: 'ch-tiggo7-15t', label: '1.5 Turbo Flex (Sport / T / TXS)', y1: 2019, y2: 2026, eng: 'ch-acteco-15t', fuel: 'flex', tank: 51, tires: tir('225/60 R18', 34, 34, 36, 38) },
        { id: 'ch-tiggo7-16t', label: '1.6 TGDI Turbo (Pro Max Drive)', y1: 2022, y2: 2026, eng: 'ch-tgdi-16', fuel: 'gasolina', tank: 51, tires: tir('225/60 R18', 34, 34, 36, 38) },
        { id: 'ch-tiggo7-hyb', label: '1.5 Turbo Pro Hybrid (48V)', y1: 2022, y2: 2026, eng: 'ch-acteco-15t', fuel: 'hibrido', tank: 51, tires: tir('225/60 R18', 34, 34, 36, 38) }
      ]
    },
    {
      brand: 'Caoa Chery', model: 'Tiggo 8', body: 'suv', variants: [
        { id: 'ch-tiggo8-16t', label: '1.6 TGDI Turbo (TXS / Pro — 7 lugares)', y1: 2020, y2: 2026, eng: 'ch-tgdi-16', fuel: 'gasolina', tank: 51, tires: tir('235/55 R18', 35, 35, 37, 39) }
      ]
    },
    {
      brand: 'Caoa Chery', model: 'Arrizo 6', body: 'sedan', variants: [
        { id: 'ch-arrizo6-15t', label: '1.5 Turbo Flex / Pro Hybrid', y1: 2020, y2: 2025, eng: 'ch-acteco-15t', fuel: 'flex', tank: 48, tires: tir('205/50 R17', 33, 33, 35, 37) }
      ]
    },

    /* ===================== MITSUBISHI ===================== */
    {
      brand: 'Mitsubishi', model: 'L200 Outdoor', body: 'pickup', variants: [
        { id: 'mt-l200out-25d', label: '2.5 Turbo Diesel (4D56 — Outdoor / Sport / Savana)', y1: 2004, y2: 2012, eng: 'mt-4d56-25d', fuel: 'diesel', tank: 75, tires: tir('265/70 R16', 32, 34, 34, 42) }
      ]
    },
    {
      brand: 'Mitsubishi', model: 'L200 Triton', body: 'pickup', variants: [
        { id: 'mt-l200-32d', label: '3.2 16V Turbo Diesel (4M41)', y1: 2008, y2: 2018, eng: 'mt-4m41-32d', fuel: 'diesel', tank: 75, tires: tir('265/70 R16', 32, 34, 35, 42) },
        { id: 'mt-l200-24d', label: '2.4 16V MIVEC Turbo Diesel (Sport / Nova Triton)', y1: 2017, y2: 2026, eng: 'mt-4n15-24d', fuel: 'diesel', tank: 75, tires: tir('265/60 R18', 33, 33, 35, 42) }
      ]
    },
    {
      brand: 'Mitsubishi', model: 'Pajero TR4', body: 'suv', variants: [
        { id: 'mt-tr4-20', label: '2.0 16V Flex (4x2 / 4x4)', y1: 2003, y2: 2015, eng: 'mt-4g94-20', fuel: 'flex', tank: 72, tires: tir('225/70 R16', 30, 30, 32, 35) }
      ]
    },
    {
      brand: 'Mitsubishi', model: 'Pajero Dakar', body: 'suv', variants: [
        { id: 'mt-dakar-32d', label: '3.2 16V Turbo Diesel 4x4', y1: 2009, y2: 2016, eng: 'mt-4m41-32d', fuel: 'diesel', tank: 70, tires: tir('265/65 R17', 32, 32, 35, 38) }
      ]
    },
    {
      brand: 'Mitsubishi', model: 'Pajero Sport', body: 'suv', variants: [
        { id: 'mt-pajerosport-25d', label: '2.5 Turbo Diesel (Antiga 4D56)', y1: 2004, y2: 2011, eng: 'mt-4d56-25d', fuel: 'diesel', tank: 74, tires: tir('265/70 R16', 32, 32, 34, 38) },
        { id: 'mt-pajerosport-24d', label: '2.4 16V MIVEC Turbo Diesel (Nova Geração)', y1: 2019, y2: 2026, eng: 'mt-4n15-24d', fuel: 'diesel', tank: 68, tires: tir('265/60 R18', 32, 32, 35, 38) }
      ]
    },
    {
      brand: 'Mitsubishi', model: 'ASX', body: 'suv', variants: [
        { id: 'mt-asx-20', label: '2.0 16V MIVEC (e Outlander Sport)', y1: 2011, y2: 2022, eng: 'mt-4b11-20', fuel: 'flex', tank: 63, tires: tir('225/55 R18', 33, 33, 35, 37) }
      ]
    },
    {
      brand: 'Mitsubishi', model: 'Eclipse Cross', body: 'suv', variants: [
        { id: 'mt-eclipsecross-15t', label: '1.5 16V Turbo MIVEC', y1: 2019, y2: 2026, eng: 'mt-4b40-15t', fuel: 'gasolina', tank: 63, tires: tir('225/55 R18', 34, 34, 36, 38) }
      ]
    },
    {
      brand: 'Mitsubishi', model: 'Outlander', body: 'suv', variants: [
        { id: 'mt-outlander-20', label: '2.0 16V MIVEC', y1: 2011, y2: 2022, eng: 'mt-4b11-20', fuel: 'gasolina', tank: 63, tires: tir('225/55 R18', 33, 33, 35, 38) }
      ]
    },
    {
      brand: 'Mitsubishi', model: 'Lancer', body: 'sedan', variants: [
        { id: 'mt-lancer-20', label: '2.0 16V MIVEC (MT / CVT)', y1: 2012, y2: 2019, eng: 'mt-4b11-20', fuel: 'gasolina', tank: 59, tires: tir('215/45 R18', 32, 32, 34, 36) }
      ]
    },

    /* ===================== KIA ===================== */
    {
      brand: 'Kia', model: 'Picanto', body: 'hatch', variants: [
        { id: 'ki-picanto-10', label: '1.0 12V Kappa Flex', y1: 2012, y2: 2018, eng: 'hy-kappa-10', fuel: 'flex', tank: 35, tires: tir('165/60 R14', 32, 32, 34, 34) }
      ]
    },
    {
      brand: 'Kia', model: 'Soul', body: 'suv', variants: [
        { id: 'ki-soul-16', label: '1.6 16V Flex (Gamma)', y1: 2009, y2: 2019, eng: 'hy-gamma-16', fuel: 'flex', tank: 54, tires: tir('205/55 R16', 32, 32, 34, 36) }
      ]
    },
    {
      brand: 'Kia', model: 'Cerato', body: 'sedan', variants: [
        { id: 'ki-cerato-16', label: '1.6 16V Flex (Gamma)', y1: 2009, y2: 2019, eng: 'hy-gamma-16', fuel: 'flex', tank: 50, tires: tir('205/55 R16', 32, 32, 34, 36) },
        { id: 'ki-cerato-20', label: '2.0 16V Flex (Nu — Nova Geração)', y1: 2020, y2: 2022, eng: 'hy-nu-20', fuel: 'flex', tank: 50, tires: tir('205/55 R16', 33, 33, 35, 36) }
      ]
    },
    {
      brand: 'Kia', model: 'Stonic', body: 'suv', variants: [
        { id: 'ki-stonic-10t', label: '1.0 TGDI Híbrido Leve 48V', y1: 2022, y2: 2026, eng: 'hy-tgdi-10', fuel: 'hibrido', tank: 45, tires: tir('205/55 R17', 33, 33, 35, 36) }
      ]
    },
    {
      brand: 'Kia', model: 'Sportage', body: 'suv', variants: [
        { id: 'ki-sportage-20', label: '2.0 16V Flex (Nu)', y1: 2011, y2: 2022, eng: 'hy-nu-20', fuel: 'flex', tank: 62, tires: tir('225/55 R18', 33, 33, 35, 38) },
        { id: 'ki-sportage-16t', label: '1.6 TGDI MHEV Híbrido (48V)', y1: 2023, y2: 2026, eng: 'hy-tgdi-16', fuel: 'hibrido', tank: 54, tires: tir('235/50 R19', 35, 35, 37, 39) }
      ]
    },
    {
      brand: 'Kia', model: 'Sorento', body: 'suv', variants: [
        { id: 'ki-sorento-v6', label: '3.5 V6 24V Gasolina (7 lugares)', y1: 2011, y2: 2020, eng: 'hy-v6-30', fuel: 'gasolina', tank: 71, tires: tir('235/55 R19', 34, 34, 36, 38) }
      ]
    },

    /* ===================== SUZUKI ===================== */
    {
      brand: 'Suzuki', model: 'Jimny', body: 'suv', variants: [
        { id: 'sz-jimny-13', label: '1.3 16V 4x4 (M13A)', y1: 2009, y2: 2022, eng: 'sz-m13a', fuel: 'gasolina', tank: 40, tires: tir('205/70 R15', 26, 26, 28, 29) }
      ]
    },
    {
      brand: 'Suzuki', model: 'Jimny Sierra', body: 'suv', variants: [
        { id: 'sz-jimny-15', label: '1.5 16V 4x4 (K15B)', y1: 2020, y2: 2026, eng: 'sz-k15b', fuel: 'gasolina', tank: 40, tires: tir('195/80 R15', 26, 26, 28, 29) }
      ]
    },
    {
      brand: 'Suzuki', model: 'Vitara', body: 'suv', variants: [
        { id: 'sz-vitara-16', label: '1.6 16V (M16A)', y1: 2017, y2: 2022, eng: 'sz-m16a', fuel: 'gasolina', tank: 47, tires: tir('215/55 R17', 33, 33, 35, 36) },
        { id: 'sz-vitara-14t', label: '1.4 16V Boosterjet Turbo (4Sport)', y1: 2017, y2: 2022, eng: 'sz-k14c', fuel: 'gasolina', tank: 47, tires: tir('215/55 R17', 33, 33, 35, 36) }
      ]
    },
    {
      brand: 'Suzuki', model: 'S-Cross', body: 'suv', variants: [
        { id: 'sz-scross-16', label: '1.6 16V (M16A)', y1: 2015, y2: 2020, eng: 'sz-m16a', fuel: 'gasolina', tank: 47, tires: tir('215/55 R17', 33, 33, 35, 36) },
        { id: 'sz-scross-14t', label: '1.4 16V Boosterjet Turbo', y1: 2017, y2: 2022, eng: 'sz-k14c', fuel: 'gasolina', tank: 47, tires: tir('215/55 R17', 33, 33, 35, 36) }
      ]
    },

    /* ===================== BMW ===================== */
    {
      brand: 'BMW', model: 'Série 1', body: 'hatch', variants: [
        { id: 'bmw-118i-15t', label: '118i 1.5 TwinPower Turbo (B38)', y1: 2016, y2: 2024, eng: 'bmw-b38', fuel: 'gasolina', tank: 50, tires: tir('225/45 R17', 32, 35, 36, 40) },
        { id: 'bmw-120i-20t', label: '120i 2.0 TwinPower Turbo (N20 / B48)', y1: 2015, y2: 2019, eng: 'bmw-n20', fuel: 'flex', tank: 52, tires: tir('225/45 R17', 32, 35, 36, 40) }
      ]
    },
    {
      brand: 'BMW', model: 'Série 3', body: 'sedan', variants: [
        { id: 'bmw-320i-n20', label: '320i / 328i 2.0 TwinPower Turbo (F30 — N20)', y1: 2013, y2: 2019, eng: 'bmw-n20', fuel: 'flex', tank: 60, tires: tir('225/50 R17', 32, 35, 36, 41) },
        { id: 'bmw-320i-b48', label: '320i / 330i 2.0 TwinPower Turbo (G20 — B48)', y1: 2019, y2: 2026, eng: 'bmw-b48', fuel: 'flex', tank: 59, tires: tir('225/45 R18', 35, 38, 38, 42) }
      ]
    },
    {
      brand: 'BMW', model: 'X1', body: 'suv', variants: [
        { id: 'bmw-x1-18i', label: 'sDrive18i 1.5 TwinPower Turbo (B38)', y1: 2023, y2: 2026, eng: 'bmw-b38', fuel: 'gasolina', tank: 54, tires: tir('225/55 R18', 35, 35, 38, 41) },
        { id: 'bmw-x1-20i', label: 'sDrive20i 2.0 TwinPower Turbo (F48 / U11 — B48)', y1: 2016, y2: 2026, eng: 'bmw-b48', fuel: 'flex', tank: 51, tires: tir('225/50 R18', 35, 35, 38, 41) }
      ]
    },
    {
      brand: 'BMW', model: 'X3', body: 'suv', variants: [
        { id: 'bmw-x3-20i', label: 'xDrive20i / xDrive30i 2.0 Turbo', y1: 2013, y2: 2025, eng: 'bmw-b48', fuel: 'gasolina', tank: 65, tires: tir('245/50 R19', 33, 36, 36, 41) }
      ]
    },

    /* ===================== AUDI ===================== */
    {
      brand: 'Audi', model: 'A1', body: 'hatch', variants: [
        { id: 'au-a1-14t', label: '1.4 TFSI (EA211)', y1: 2011, y2: 2018, eng: 'vw-ea211-14tsi', fuel: 'gasolina', tank: 45, tires: tir('215/45 R16', 33, 30, 36, 36) }
      ]
    },
    {
      brand: 'Audi', model: 'A3', body: 'sedan', variants: [
        { id: 'au-a3-14t', label: '1.4 TFSI (EA211 — Sedan / Sportback)', y1: 2014, y2: 2020, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 50, tires: tir('225/45 R17', 33, 33, 36, 39) },
        { id: 'au-a3-18t', label: '1.8 TFSI (EA888 Gen3)', y1: 2014, y2: 2016, eng: 'vw-ea888-gli', fuel: 'gasolina', tank: 50, tires: tir('225/45 R17', 34, 34, 37, 40) },
        { id: 'au-a3-20t', label: '2.0 TFSI (EA888 — 204 / 220 cv)', y1: 2016, y2: 2026, eng: 'vw-ea888-gli', fuel: 'gasolina', tank: 50, tires: tir('225/40 R18', 35, 35, 38, 41) }
      ]
    },
    {
      brand: 'Audi', model: 'A4', body: 'sedan', variants: [
        { id: 'au-a4-20t', label: '2.0 TFSI (EA888 — 190 / 204 / 252 cv)', y1: 2015, y2: 2026, eng: 'vw-ea888-gli', fuel: 'gasolina', tank: 54, tires: tir('245/40 R18', 35, 35, 38, 41) }
      ]
    },
    {
      brand: 'Audi', model: 'Q3', body: 'suv', variants: [
        { id: 'au-q3-14t', label: '1.4 TFSI (EA211)', y1: 2016, y2: 2021, eng: 'vw-ea211-14tsi', fuel: 'flex', tank: 60, tires: tir('235/55 R18', 34, 34, 37, 40) },
        { id: 'au-q3-20t', label: '2.0 TFSI Quattro (EA888 — 231 cv)', y1: 2013, y2: 2026, eng: 'vw-ea888-gli', fuel: 'gasolina', tank: 60, tires: tir('235/50 R19', 35, 35, 38, 41) }
      ]
    },
    {
      brand: 'Audi', model: 'Q5', body: 'suv', variants: [
        { id: 'au-q5-20t', label: '2.0 TFSI Quattro (EA888)', y1: 2013, y2: 2026, eng: 'vw-ea888-gli', fuel: 'gasolina', tank: 70, tires: tir('235/55 R19', 35, 35, 38, 41) }
      ]
    },

    /* ===================== MERCEDES-BENZ ===================== */
    {
      brand: 'Mercedes-Benz', model: 'Classe A', body: 'hatch', variants: [
        { id: 'mb-a200-16t', label: 'A200 1.6 Turbo (W176 — M270)', y1: 2013, y2: 2018, eng: 'mb-m270', fuel: 'flex', tank: 50, tires: tir('225/45 R17', 35, 32, 38, 38) },
        { id: 'mb-a200-13t', label: 'A200 1.3 Turbo (W177 — M282)', y1: 2019, y2: 2026, eng: 'mb-m282', fuel: 'gasolina', tank: 43, tires: tir('225/45 R18', 36, 33, 39, 39) }
      ]
    },
    {
      brand: 'Mercedes-Benz', model: 'CLA', body: 'sedan', variants: [
        { id: 'mb-cla200-16t', label: 'CLA 200 1.6 Turbo (C117 — M270)', y1: 2014, y2: 2019, eng: 'mb-m270', fuel: 'flex', tank: 50, tires: tir('225/40 R18', 36, 33, 39, 39) },
        { id: 'mb-cla200-13t', label: 'CLA 200 1.3 Turbo (C118 — M282)', y1: 2020, y2: 2026, eng: 'mb-m282', fuel: 'gasolina', tank: 43, tires: tir('225/45 R18', 36, 33, 39, 39) }
      ]
    },
    {
      brand: 'Mercedes-Benz', model: 'GLA', body: 'suv', variants: [
        { id: 'mb-gla200-16t', label: 'GLA 200 1.6 Turbo (X156 — M270)', y1: 2015, y2: 2020, eng: 'mb-m270', fuel: 'flex', tank: 50, tires: tir('235/50 R18', 35, 33, 38, 38) },
        { id: 'mb-gla200-13t', label: 'GLA 200 1.3 Turbo (H247 — M282)', y1: 2021, y2: 2026, eng: 'mb-m282', fuel: 'gasolina', tank: 43, tires: tir('235/50 R19', 36, 34, 39, 39) }
      ]
    },
    {
      brand: 'Mercedes-Benz', model: 'Classe C', body: 'sedan', variants: [
        { id: 'mb-c180-16t', label: 'C180 1.6 Turbo (W205 — M274)', y1: 2015, y2: 2020, eng: 'mb-m270', fuel: 'flex', tank: 66, oilLiters: 7.0, tires: tir('225/50 R17', 35, 35, 38, 41) },
        { id: 'mb-c200-15eq', label: 'C200 1.5 Turbo EQ Boost (W205 / W206 — M264)', y1: 2019, y2: 2026, eng: 'mb-m264', fuel: 'hibrido', tank: 66, tires: tir('225/45 R18', 36, 36, 39, 42) },
        { id: 'mb-c300-20t', label: 'C300 2.0 Turbo (W205 / W206 — M264/M254)', y1: 2019, y2: 2026, eng: 'mb-m264', fuel: 'hibrido', tank: 66, tires: tir('225/45 R18', 36, 36, 39, 42) }
      ]
    },

    /* ===================== VOLVO / LAND ROVER / SUBARU / MINI / JAC / OMODA / DODGE ===================== */
    {
      brand: 'Volvo', model: 'EX30', body: 'suv', variants: [
        { id: 'vv-ex30', label: 'Core / Plus / Ultra (51 / 69 kWh — 100% Elétrico)', y1: 2024, y2: 2026, eng: 'generic-ev', fuel: 'eletrico', tank: 69.0, tires: tir('245/45 R19', 39, 39, 42, 42) }
      ]
    },
    {
      brand: 'Volvo', model: 'XC40', body: 'suv', variants: [
        { id: 'vv-xc40-t4', label: 'T4 / T5 2.0 Turbo (Drive-E)', y1: 2018, y2: 2021, eng: 'vv-t5', fuel: 'gasolina', tank: 54, tires: tir('235/50 R19', 36, 36, 39, 39) },
        { id: 'vv-xc40-ev', label: 'Recharge / EX40 (100% Elétrico)', y1: 2022, y2: 2026, eng: 'generic-ev', fuel: 'eletrico', tank: 78.0, tires: tir('235/50 R19', 39, 39, 42, 42) }
      ]
    },
    {
      brand: 'Volvo', model: 'XC60', body: 'suv', variants: [
        { id: 'vv-xc60-t5', label: 'T5 / T8 Recharge 2.0 Turbo (Drive-E)', y1: 2018, y2: 2026, eng: 'vv-t5', fuel: 'hibrido', tank: 71, tires: tir('235/55 R19', 36, 36, 39, 41) }
      ]
    },
    {
      brand: 'Land Rover', model: 'Range Rover Evoque', body: 'suv', variants: [
        { id: 'lr-evoque-20', label: '2.0 Turbo Flex / Si4 (Ingenium)', y1: 2012, y2: 2026, eng: 'lr-ingenium-20', fuel: 'flex', tank: 67, tires: tir('235/50 R20', 34, 34, 37, 40) },
        { id: 'lr-evoque-20d', label: '2.0 Ingenium Turbo Diesel', y1: 2016, y2: 2020, eng: 'lr-diesel-20', fuel: 'diesel', tank: 65, tires: tir('235/50 R20', 34, 34, 37, 40) }
      ]
    },
    {
      brand: 'Land Rover', model: 'Discovery Sport', body: 'suv', variants: [
        { id: 'lr-discosport-20', label: '2.0 Turbo Flex / Si4 (Ingenium)', y1: 2015, y2: 2026, eng: 'lr-ingenium-20', fuel: 'flex', tank: 67, tires: tir('235/55 R19', 34, 34, 37, 41) },
        { id: 'lr-discosport-20d', label: '2.0 Ingenium Turbo Diesel', y1: 2016, y2: 2024, eng: 'lr-diesel-20', fuel: 'diesel', tank: 65, tires: tir('235/55 R19', 34, 34, 37, 41) }
      ]
    },
    {
      brand: 'Subaru', model: 'Forester', body: 'suv', variants: [
        { id: 'sub-forester-20', label: '2.0 16V Boxer / e-Boxer AWD', y1: 2014, y2: 2025, eng: 'sub-fb20', fuel: 'gasolina', tank: 63, tires: tir('225/55 R18', 33, 32, 35, 36) }
      ]
    },
    {
      brand: 'Subaru', model: 'XV', body: 'suv', variants: [
        { id: 'sub-xv-20', label: '2.0 16V Boxer AWD (Crosstrek)', y1: 2013, y2: 2025, eng: 'sub-fb20', fuel: 'gasolina', tank: 63, tires: tir('225/55 R18', 33, 32, 35, 36) }
      ]
    },
    {
      brand: 'Mini', model: 'Cooper', body: 'hatch', variants: [
        { id: 'mini-cooper-15t', label: '1.5 TwinPower Turbo (B38)', y1: 2015, y2: 2024, eng: 'bmw-b38', fuel: 'gasolina', tank: 40, tires: tir('195/55 R16', 35, 32, 38, 36) },
        { id: 'mini-coopers-20t', label: 'Cooper S / JCW 2.0 TwinPower Turbo (B48)', y1: 2015, y2: 2026, eng: 'bmw-b48', fuel: 'gasolina', tank: 44, tires: tir('205/45 R17', 36, 33, 39, 38) }
      ]
    },
    {
      brand: 'JAC', model: 'E-JS1', body: 'hatch', variants: [
        { id: 'jac-ejs1', label: 'EV 30,2 kWh (62 cv — 100% Elétrico)', y1: 2022, y2: 2026, eng: 'generic-ev', fuel: 'eletrico', tank: 30.2, tires: tir('165/65 R14', 35, 35, 37, 37) }
      ]
    },
    {
      brand: 'Omoda / Jaecoo', model: 'Omoda E5', body: 'suv', variants: [
        { id: 'om-omoda-e5', label: 'EV 61 kWh (204 cv — 100% Elétrico)', y1: 2025, y2: 2026, eng: 'generic-ev', fuel: 'eletrico', tank: 61.0, tires: tir('215/55 R18', 36, 36, 38, 38) }
      ]
    },
    {
      brand: 'Omoda / Jaecoo', model: 'Jaecoo 7', body: 'suv', variants: [
        { id: 'om-jaecoo-7', label: '1.5 / 1.6 Turbo SHS Híbrido Plug-in', y1: 2025, y2: 2026, eng: 'ch-tgdi-16', fuel: 'hibrido', tank: 60, tires: tir('235/50 R19', 35, 35, 37, 39) }
      ]
    },
    {
      brand: 'Dodge', model: 'Journey', body: 'suv', variants: [
        { id: 'dg-journey-36', label: '3.6 V6 Pentastar (R/T)', y1: 2012, y2: 2018, eng: 'jeep-pentastar-36', fuel: 'gasolina', tank: 77, tires: tir('225/55 R19', 36, 36, 38, 40) }
      ]
    }
  ];

  /* =========================================================================
   * 3. EXPANSÃO EM TEMPO DE CARGA -> RIDE_LIBRARY + RIDE_VEHICLE_SPECS + RIDE_CATALOG
   * ========================================================================= */
  const RIDE_LIBRARY = [];
  const RIDE_VEHICLE_SPECS = {};
  const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));

  for (const m of MODELS) {
    for (const v of m.variants) {
      const base = ENGINES[v.eng];
      if (!base) continue;
      const body = v.body || m.body;
      const yearsStr = v.y1 === v.y2 ? String(v.y1) : `${v.y1}–${v.y2}`;
      const libEntry = {
        id: v.id,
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
      RIDE_LIBRARY.push(libEntry);

      const spec = clone(base);
      spec.engine = `${v.label}${base.engine && !v.label.toLowerCase().includes(base.engine.split(' ')[0].toLowerCase()) ? '' : ''}`;
      if (v.oilLiters && spec.oil) spec.oil.liters = v.oilLiters;
      if (v.tires) spec.tires = clone(v.tires);
      if (v.filters) spec.filters = Object.assign({}, spec.filters || {}, v.filters);
      if (v.notes) spec.notes = v.notes;
      RIDE_VEHICLE_SPECS[v.id] = spec;
    }
  }

  /* Aliases de compatibilidade para IDs antigos (v1 / v2) já salvos em contas existentes */
  const RIDE_ID_ALIASES = {
    'fiat-mobi': 'fiat-mobi-firefly',
    'fiat-argo': 'fiat-argo-13',
    'fiat-cronos': 'fiat-cronos-13',
    'fiat-pulse': 'fiat-pulse-t200',
    'fiat-fastback': 'fiat-fastback-t200',
    'fiat-strada': 'fiat-strada-13',
    'fiat-strada-fire': 'fiat-strada-fire14',
    'fiat-toro': 'fiat-toro-20d',
    'fiat-palio-fire': 'fiat-palio-fire10',
    'fiat-uno-fire': 'fiat-uno-fire10',
    'fiat-siena': 'fiat-siena-fire14',
    'fiat-punto': 'fiat-punto-14',
    'fiat-fiorino': 'fiat-fiorino-14',
    'fiat-idea': 'fiat-idea-16',
    'fiat-doblo': 'fiat-doblo-18',
    'fiat-titano': 'fiat-titano-22d',
    'fiat-stilo': 'fiat-stilo-18',
    'vw-gol': 'vw-gol-10mpi',
    'vw-gol-ea111': 'vw-gol-ea111-10',
    'vw-voyage': 'vw-voyage-10mpi',
    'vw-fox': 'vw-fox-ea111-16',
    'vw-up': 'vw-up-tsi',
    'vw-polo': 'vw-polo-200tsi',
    'vw-virtus': 'vw-virtus-200tsi',
    'vw-nivus': 'vw-nivus-200tsi',
    'vw-tcross': 'vw-tcross-200tsi',
    'vw-taos': 'vw-taos-250tsi',
    'vw-saveiro': 'vw-saveiro-16msi',
    'vw-amarok': 'vw-amarok-v6',
    'vw-jetta': 'vw-jetta-14tsi',
    'vw-golf': 'vw-golf-mk7-14tsi',
    'vw-tera': 'vw-tera-170tsi',
    'vw-tiguan': 'vw-tiguan-14tsi',
    'vw-spacefox': 'vw-spacefox-ea111',
    'gm-onix-g1': 'gm-onix-g1-10',
    'gm-tracker': 'gm-tracker-10t',
    'gm-montana': 'gm-montana-12t',
    'gm-s10': 'gm-s10-28d',
    'gm-celta': 'gm-celta-10',
    'gm-classic': 'gm-classic-10',
    'gm-prisma': 'gm-prisma-14',
    'gm-cobalt': 'gm-cobalt-18',
    'gm-spin': 'gm-spin-18',
    'gm-cruze': 'gm-cruze-14t',
    'gm-equinox': 'gm-equinox-15t',
    'gm-trailblazer': 'gm-trailblazer-28d',
    'gm-vectra': 'gm-vectra-20-8v',
    'gm-agile': 'gm-agile-14',
    'gm-meriva': 'gm-meriva-18',
    'gm-onix-rs': 'gm-onix',
    'hy-hb20': 'hy-hb20-10t',
    'hy-hb20s': 'hy-hb20s-10t',
    'hy-creta': 'hy-creta-10t',
    'hy-ix35': 'hy-ix35-20',
    'hy-tucson': 'hy-tucson-16t',
    'hy-i30': 'hy-i30-20',
    'hy-azera': 'hy-azera-v6',
    'ty-etios': 'ty-etios-h-15',
    'ty-yaris': 'ty-yaris-h-15',
    'ty-corolla': 'ty-corolla-20dyn',
    'ty-corolla-g11': 'ty-corolla-g11-20',
    'ty-corollacross': 'ty-ccross-hyb',
    'ty-hilux': 'ty-hilux-28d',
    'ty-hilux-flex': 'ty-hilux-27',
    'ty-sw4': 'ty-sw4-28d',
    'ty-rav4': 'ty-rav4-hyb',
    'ty-fielders': 'ty-fielder-18',
    'hn-fit': 'hn-fit-15',
    'hn-city': 'hn-citys-15di',
    'hn-civic': 'hn-civic-ehev',
    'hn-civic-g9': 'hn-civic-18',
    'hn-hrv': 'hn-hrv-15di',
    'hn-wrv': 'hn-wrv-15',
    'hn-crv': 'hn-crv-15t',
    'jp-renegade': 'jp-renegade-t270',
    'jp-commander': 'jp-commander-20d',
    'jp-wrangler': 'jp-wrangler-20t',
    'ram-rampage': 'ram-rampage-20d',
    'rn-kwid': 'rn-kwid-10',
    'rn-sandero': 'rn-sandero-sce16',
    'rn-logan': 'rn-logan-sce16',
    'rn-duster': 'rn-duster-sce16',
    'rn-oroch': 'rn-oroch-sce16',
    'rn-captur': 'rn-captur-16',
    'rn-kardian': 'rn-kardian-10t',
    'rn-stepway': 'rn-stepway-16',
    'rn-fluences': 'rn-fluence-20',
    'rn-clio': 'rn-clio-10',
    'ns-kicks': 'ns-kicks-16',
    'ns-versa': 'ns-versa-16',
    'ns-march': 'ns-march-16',
    'ns-sentra': 'ns-sentra-mr20dd',
    'ns-frontier': 'ns-frontier-23d',
    'ns-livina': 'ns-livina-18',
    'fd-ka': 'ford-ka-10tivct',
    'fd-fiesta': 'ford-newfiesta-16',
    'fd-ecosport': 'ford-eco-dragon15',
    'fd-ecosport-g1': 'ford-eco-rocam16',
    'fd-focus': 'ford-focus-duratec20',
    'fd-ranger': 'ford-ranger-v6',
    'fd-maverick': 'ford-maverick-hyb',
    'fd-territory': 'ford-territory-15t',
    'fd-fusion': 'ford-fusion-20t',
    'pg-208': 'pg-208-t200',
    'pg-2008': 'pg-2008-t200',
    'pg-3008': 'pg-3008-thp',
    'pg-308': 'pg-308-thp',
    'pe-207': 'pg-207-14',
    'ct-c3': 'ct-c3-10',
    'ct-c3-g1': 'ct-c3-14',
    'ct-c4cactus': 'ct-cactus-16',
    'ct-basalt': 'ct-basalt-t200',
    'ct-c4lounge': 'ct-c4lounge-thp',
    'byd-dolphin': 'byd-dolphin-gs',
    'gwm-haval-h6': 'gwm-h6-phev',
    'gwm-ora-03': 'gwm-ora-skin',
    'ch-tiggo5x': 'ch-tiggo5x-15t',
    'ch-tiggo7': 'ch-tiggo7-16t',
    'ch-tiggo8': 'ch-tiggo8-16t',
    'ch-arrizo6': 'ch-arrizo6-15t',
    'mt-l200': 'mt-l200-24d',
    'mt-pajerosport': 'mt-pajerosport-24d',
    'mt-asx': 'mt-asx-20',
    'mt-eclipsecross': 'mt-eclipsecross-15t',
    'ki-cerato': 'ki-cerato-20',
    'ki-sportage': 'ki-sportage-16t',
    'ki-stonic': 'ki-stonic-10t',
    'sz-jimny': 'sz-jimny-15',
    'sz-vitara': 'sz-vitara-14t',
    'bmw-320i': 'bmw-320i-b48',
    'bmw-x1': 'bmw-x1-20i',
    'au-a3': 'au-a3-14t',
    'mb-c180': 'mb-c180-16t',
    'lr-evoque': 'lr-evoque-20',
    'ca-jac-ejs1': 'jac-ejs1',
    'om-omoda5': 'om-omoda-e5',
    'sub-forester': 'sub-forester-20'
  };
  for (const [oldId, newId] of Object.entries(RIDE_ID_ALIASES)) {
    if (!RIDE_VEHICLE_SPECS[oldId] && RIDE_VEHICLE_SPECS[newId]) {
      RIDE_VEHICLE_SPECS[oldId] = RIDE_VEHICLE_SPECS[newId];
    }
  }

  /* =========================================================================
   * 4. API HIERÁRQUICA ESTILO TABELA FIPE (Marca -> Modelo -> Ano -> Motorização)
   * ========================================================================= */
  const POPULAR_BRANDS = ['Chevrolet', 'Volkswagen', 'Fiat', 'Ford', 'Toyota', 'Honda', 'Hyundai', 'Renault', 'Nissan', 'Jeep', 'Peugeot', 'Citroën', 'BYD', 'GWM', 'Caoa Chery', 'Mitsubishi'];

  const brandMap = new Map();
  for (const m of MODELS) {
    if (!brandMap.has(m.brand)) brandMap.set(m.brand, []);
    const y1 = Math.min(...m.variants.map(v => v.y1));
    const y2 = Math.max(...m.variants.map(v => v.y2));
    brandMap.get(m.brand).push({
      brand: m.brand,
      model: m.model,
      body: m.body,
      yearFrom: y1,
      yearTo: y2,
      years: y1 === y2 ? String(y1) : `${y1}–${y2}`,
      variantCount: m.variants.length,
      variants: m.variants.map(v => RIDE_LIBRARY.find(l => l.id === v.id)).filter(Boolean)
    });
  }

  const RIDE_CATALOG = {
    brands() {
      return [...brandMap.entries()]
        .map(([name, models]) => ({ name, modelCount: models.length, variantCount: models.reduce((s, m) => s + m.variantCount, 0) }))
        .sort((a, b) => {
          const ia = POPULAR_BRANDS.indexOf(a.name), ib = POPULAR_BRANDS.indexOf(b.name);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return a.name.localeCompare(b.name, 'pt-BR');
        });
    },
    modelsByBrand(brand) {
      const list = brandMap.get(brand) || [];
      return list.slice().sort((a, b) => a.model.localeCompare(b.model, 'pt-BR'));
    },
    allModels() {
      const out = [];
      for (const list of brandMap.values()) out.push(...list);
      return out.sort((a, b) => (a.brand + ' ' + a.model).localeCompare(b.brand + ' ' + b.model, 'pt-BR'));
    },
    yearsByModel(brand, model) {
      const m = (brandMap.get(brand) || []).find(x => x.model === model);
      if (!m) return [];
      const ys = new Set();
      for (const v of m.variants) {
        for (let y = v.yearFrom; y <= v.yearTo; y++) ys.add(y);
      }
      return [...ys].sort((a, b) => b - a);
    },
    variantsByModelYear(brand, model, year) {
      const m = (brandMap.get(brand) || []).find(x => x.model === model);
      if (!m) return [];
      const yr = Number(year);
      if (!yr) return m.variants.slice();
      return m.variants.filter(v => yr >= v.yearFrom && yr <= v.yearTo);
    },
    resolveId(id) {
      return RIDE_ID_ALIASES[id] || id;
    }
  };

  global.RIDE_CATALOG = RIDE_CATALOG;
  global.RIDE_LIBRARY = RIDE_LIBRARY;
  global.RIDE_VEHICLE_SPECS = RIDE_VEHICLE_SPECS;
  global.RIDE_ID_ALIASES = RIDE_ID_ALIASES;
})(typeof window !== 'undefined' ? window : globalThis);
