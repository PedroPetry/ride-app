-- ============================================================================
-- RIDE — BANCO SUPABASE PARA PAINEL WEB ADM (OFERTAS, AFILIADOS E MÉTRICAS)
-- ============================================================================
-- Como usar:
-- 1. Crie um projeto gratuito em https://supabase.com
-- 2. Vá em SQL Editor -> New query, cole este arquivo inteiro e clique em RUN.
-- 3. Em Authentication -> Users -> Add user, crie os logins (e-mail/senha)
--    seu e do seu amigo (marque "Auto Confirm User").
-- 4. No final deste script (ou em Table Editor -> admin_users), cadastre os
--    mesmos e-mails na tabela `admin_users` para liberar acesso de escrita.
-- ============================================================================

-- 1. Schema privado (não exposto na API pública) + tabela de administradores
create schema if not exists private;
revoke all on schema private from public;

create table if not exists public.admin_users (
  email text primary key,
  name text not null default '',
  created_at timestamptz not null default now()
);

-- Função auxiliar em schema privado (não acessível como RPC público)
create or replace function private.is_ride_admin()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function private.is_ride_admin() from public;
grant execute on function private.is_ride_admin() to authenticated;

-- 2. Configuração global de afiliados (1 linha única id = 1)
create table if not exists public.affiliate_config (
  id integer primary key check (id = 1),
  enabled boolean not null default true,
  ml_enabled boolean not null default true,
  ml_matt_word text not null default '',
  ml_matt_tool text not null default '',
  amazon_enabled boolean not null default true,
  amazon_tag text not null default '',
  cache_hours integer not null default 6,
  updated_at timestamptz not null default now()
);

insert into public.affiliate_config (id, enabled, ml_enabled, amazon_enabled)
values (1, true, true, true)
on conflict (id) do nothing;

-- 3. Catálogo curado de ofertas (Nível 2 — gerenciado pelo Painel ADM)
create table if not exists public.offers (
  id text primary key,
  active boolean not null default true,
  topic text not null default 'oil',
  match_tags text[] not null default '{}',
  vehicle_type text not null default 'both' check (vehicle_type in ('car', 'moto', 'both')),
  store text not null default 'ml' check (store in ('ml', 'amazon')),
  brand text not null default '',
  title text not null,
  subtitle text not null default '',
  price_hint text not null default '',
  badge text not null default '',
  query text not null default '',
  url text not null default '',
  priority integer not null default 100,
  updated_at timestamptz not null default now()
);

create index if not exists idx_offers_active_topic on public.offers (active, topic, priority);

-- 4. Métricas anônimas de cliques (app envia sem login; só ADMs leem)
create table if not exists public.offer_clicks (
  id bigint generated always as identity primary key,
  offer_id text not null default '',
  offer_title text not null default '',
  topic text not null default 'all',
  store text not null default 'ml',
  vehicle_label text not null default '',
  vehicle_kind text not null default 'car',
  created_at timestamptz not null default now()
);

create index if not exists idx_offer_clicks_created_at on public.offer_clicks (created_at desc);
create index if not exists idx_offer_clicks_store on public.offer_clicks (store);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — PROTEÇÃO TOTAL DOS DADOS
-- ============================================================================
alter table public.admin_users enable row level security;
alter table public.affiliate_config enable row level security;
alter table public.offers enable row level security;
alter table public.offer_clicks enable row level security;

-- admin_users: somente ADMs podem ver e gerenciar outros ADMs
drop policy if exists "admins_select_admin_users" on public.admin_users;
create policy "admins_select_admin_users" on public.admin_users
  for select to authenticated using ((select private.is_ride_admin()));
drop policy if exists "admins_insert_admin_users" on public.admin_users;
create policy "admins_insert_admin_users" on public.admin_users
  for insert to authenticated with check ((select private.is_ride_admin()));
drop policy if exists "admins_update_admin_users" on public.admin_users;
create policy "admins_update_admin_users" on public.admin_users
  for update to authenticated using ((select private.is_ride_admin())) with check ((select private.is_ride_admin()));
drop policy if exists "admins_delete_admin_users" on public.admin_users;
create policy "admins_delete_admin_users" on public.admin_users
  for delete to authenticated using ((select private.is_ride_admin()));

-- affiliate_config: leitura pública para o app; escrita só para ADMs
drop policy if exists "public_read_affiliate_config" on public.affiliate_config;
create policy "public_read_affiliate_config" on public.affiliate_config
  for select to anon, authenticated using (true);
drop policy if exists "admins_insert_affiliate_config" on public.affiliate_config;
create policy "admins_insert_affiliate_config" on public.affiliate_config
  for insert to authenticated with check ((select private.is_ride_admin()));
drop policy if exists "admins_update_affiliate_config" on public.affiliate_config;
create policy "admins_update_affiliate_config" on public.affiliate_config
  for update to authenticated using ((select private.is_ride_admin())) with check ((select private.is_ride_admin()));
drop policy if exists "admins_delete_affiliate_config" on public.affiliate_config;
create policy "admins_delete_affiliate_config" on public.affiliate_config
  for delete to authenticated using ((select private.is_ride_admin()));

-- offers: público lê apenas ofertas ativas; ADMs leem e editam todas
drop policy if exists "public_read_active_offers" on public.offers;
create policy "public_read_active_offers" on public.offers
  for select to anon using (active = true);
drop policy if exists "admins_read_all_offers" on public.offers;
create policy "admins_read_all_offers" on public.offers
  for select to authenticated using ((select private.is_ride_admin()) or active = true);
drop policy if exists "admins_insert_offers" on public.offers;
create policy "admins_insert_offers" on public.offers
  for insert to authenticated with check ((select private.is_ride_admin()));
drop policy if exists "admins_update_offers" on public.offers;
create policy "admins_update_offers" on public.offers
  for update to authenticated using ((select private.is_ride_admin())) with check ((select private.is_ride_admin()));
drop policy if exists "admins_delete_offers" on public.offers;
create policy "admins_delete_offers" on public.offers
  for delete to authenticated using ((select private.is_ride_admin()));

-- offer_clicks: app (anon) pode APENAS inserir clique; só ADMs podem consultar/apagar
drop policy if exists "public_insert_offer_clicks" on public.offer_clicks;
create policy "public_insert_offer_clicks" on public.offer_clicks
  for insert to anon, authenticated
  with check (char_length(offer_title) <= 180 and char_length(vehicle_label) <= 120);

drop policy if exists "admins_read_offer_clicks" on public.offer_clicks;
create policy "admins_read_offer_clicks" on public.offer_clicks
  for select to authenticated
  using ((select private.is_ride_admin()));

drop policy if exists "admins_delete_offer_clicks" on public.offer_clicks;
create policy "admins_delete_offer_clicks" on public.offer_clicks
  for delete to authenticated
  using ((select private.is_ride_admin()));

-- Permissões explícitas de tabela para Data API (combinadas com o RLS acima)
grant usage on schema public to anon, authenticated;
grant select on public.affiliate_config, public.offers to anon, authenticated;
grant insert on public.offer_clicks to anon, authenticated;
grant select, insert, update, delete on public.admin_users, public.affiliate_config, public.offers to authenticated;
grant select, delete on public.offer_clicks to authenticated;

-- ============================================================================
-- SEED INICIAL DE OFERTAS CURADAS (EDITE OU TROQUE POR LINKS MELI.LA NO PAINEL)
-- ============================================================================
insert into public.offers (id, active, topic, match_tags, vehicle_type, store, brand, title, subtitle, price_hint, badge, query, url, priority)
values
  ('car-oil-0w20-mobil', true, 'oil', ARRAY['oil:0W-20'], 'car', 'ml', 'Mobil / Shell', 'Óleo 0W-20 100% Sintético API SP / ILSAC GF-6', 'Indicado para motores modernos de baixa viscosidade (Honda, Toyota, VW, Hyundai, Jeep)', 'a partir de ~R$ 54/L', 'Viscosidade exata', 'oleo 0w20 sintetico api sp kit 4 litros', '', 10),
  ('car-oil-5w30-dexos', true, 'oil', ARRAY['oil:5W-30'], 'car', 'ml', 'ACDelco / Mobil', 'Óleo 5W-30 100% Sintético Dexos1 / API SP', 'Proteção contra pré-ignição (LSPI) em motores turbo e aspirados flex', 'a partir de ~R$ 44/L', 'Mais vendido', 'oleo 5w30 sintetico dexos1 kit 4 litros', '', 10),
  ('car-oil-5w40-vw', true, 'oil', ARRAY['oil:5W-40'], 'car', 'ml', 'Castrol / Shell', 'Óleo 5W-40 100% Sintético VW 502 / 508 88', 'Alta estabilidade térmica para motores TSI, EA111, EA211, Renault e Fiat', 'a partir de ~R$ 49/L', 'Norma exata', 'oleo 5w40 sintetico vw 508 88 kit 4 litros', '', 10),
  ('car-oil-10w40-semi', true, 'oil', ARRAY['oil:10W-40'], 'car', 'ml', 'Mobil / Shell', 'Óleo 10W-40 Semissintético API SN / SL', 'Equilíbrio entre proteção e custo para uso urbano diário', 'a partir de ~R$ 36/L', 'Bom custo-benefício', 'oleo 10w40 semissintetico carro kit 4 litros', '', 20),
  ('car-oil-20w50-classic', true, 'oil', ARRAY['oil:20W-50'], 'car', 'ml', 'Mobil / Lubrax', 'Óleo 20W-50 Mineral Alta Quilometragem', 'Ideal para motores clássicos (Chevette, Gol AP, Fusca, Uno, Opala)', 'a partir de ~R$ 28/L', 'Clássicos', 'oleo 20w50 mineral carro kit 4 litros', '', 20),
  ('moto-oil-10w30-honda', true, 'oil', ARRAY['moto-oil:10W-30'], 'moto', 'ml', 'Pro Honda / Mobil', 'Óleo Moto 10W-30 4T Semissintético JASO MA2', 'Padrão Honda (CG 160, Biz, Bros, Pop, CB Twister, PCX)', 'a partir de ~R$ 36/L', 'Mais vendido', 'oleo moto 10w30 jaso ma2 pro honda mobil', '', 10),
  ('moto-oil-10w40-motul', true, 'oil', ARRAY['moto-oil:10W-40'], 'moto', 'ml', 'Motul 5100 / 7100', 'Óleo Moto 10W-40 4T Ester JASO MA2', 'Alta proteção para embreagem úmida em médias e altas cilindradas', 'a partir de ~R$ 62/L', 'Preferido das motos', 'oleo motul 5100 10w40 4t moto jaso ma2', '', 10),
  ('moto-oil-15w50-motul', true, 'oil', ARRAY['moto-oil:15W-50'], 'moto', 'ml', 'Motul / Yamalube', 'Óleo Moto 15W-50 4T JASO MA2', 'Recomendado para big trails e motores de alta temperatura', 'a partir de ~R$ 68/L', 'Viscosidade exata', 'oleo moto 15w50 4t motul 5100 jaso ma2', '', 15),
  ('moto-oil-20w50-yamalube', true, 'oil', ARRAY['moto-oil:20W-50'], 'moto', 'ml', 'Yamalube / Mobil', 'Óleo Moto 20W-50 4T Mineral JASO MA2', 'Indicado para motos urbanas refrigeradas a ar (Factor, Fazer 250, Lander, XTZ)', 'a partir de ~R$ 32/L', 'Viscosidade exata', 'oleo moto 20w50 4t yamalube mobil jaso ma2', '', 15),
  ('fluid-dot4-bosch', true, 'brake', ARRAY['fluid:DOT4'], 'both', 'ml', 'Bosch / ATE / Varga', 'Fluido de Freio DOT 4 (500 ml)', 'Alto ponto de ebulição · indicado para troca preventiva a cada 24 meses', '~R$ 26 a R$ 42', 'Segurança', 'fluido de freio dot 4 bosch varga 500ml', '', 20),
  ('moto-chain-motul', true, 'chain', ARRAY['moto:chain'], 'moto', 'ml', 'Motul C1 + C2', 'Kit Limpa Corrente + Lubrificante Motul Chain Lube', 'Aumenta em até 2x a vida útil do kit relação (pinhão, coroa e corrente)', '~R$ 110 a R$ 155', 'Combo moto', 'kit motul c1 c2 lubrificante corrente moto', '', 15),
  ('tires-calibrador-portatil', true, 'tires', ARRAY['general:tires'], 'both', 'ml', 'Xiaomi / Portátil', 'Compressor Calibrador Digital Portátil (até 150 PSI)', 'Calibre na pressão exata da sua ficha técnica em casa ou na estrada', '~R$ 130 a R$ 240', 'Muito útil', 'calibrador compressor pneu portatil digital carro moto', '', 30)
on conflict (id) do nothing;

-- ============================================================================
-- IMPORTANTE: DESCOMENTE E RODE COM OS E-MAILS REAIS DE VOCÊS DOIS!
-- ============================================================================
-- insert into public.admin_users (email, name) values
--   ('seu-email@gmail.com', 'Pedro'),
--   ('email-do-amigo@gmail.com', 'Sócio')
-- on conflict (email) do nothing;


-- ============================================================================
-- 5. SINCRONIZAÇÃO EM NUVEM POR USUÁRIO (LOGIN GOOGLE / SUPABASE AUTH)
-- ============================================================================
create table if not exists public.user_cloud_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  display_name text not null default '',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_cloud_data enable row level security;

drop policy if exists "users_select_own_cloud_data" on public.user_cloud_data;
create policy "users_select_own_cloud_data" on public.user_cloud_data
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "users_insert_own_cloud_data" on public.user_cloud_data;
create policy "users_insert_own_cloud_data" on public.user_cloud_data
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "users_update_own_cloud_data" on public.user_cloud_data;
create policy "users_update_own_cloud_data" on public.user_cloud_data
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users_delete_own_cloud_data" on public.user_cloud_data;
create policy "users_delete_own_cloud_data" on public.user_cloud_data
  for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_cloud_data to authenticated;
