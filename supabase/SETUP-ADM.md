# Ride — Como colocar o Painel Web ADM + Supabase no ar (5 minutos, R$ 0/mês)

Este guia configura o banco de dados **Supabase** (plano gratuito) para controlar as ofertas, tags de afiliado e acompanhar métricas de cliques do **Ride** sem precisar gerar novo APK toda vez que quiser mudar um link ou promoção.

---

## Passo 1 — Criar o projeto grátis no Supabase
1. Acesse https://supabase.com e crie sua conta gratuita.
2. Clique em **New project**, dê o nome `ride-app`, escolha uma senha forte para o banco e a região **South America (São Paulo)**.
3. Aguarde ~1 minuto o projeto ficar pronto.

## Passo 2 — Criar as tabelas e regras de segurança (RLS)
1. No menu esquerdo do Supabase, clique em **SQL Editor** → **New query**.
2. Abra o arquivo `supabase/schema.sql`, copie todo o conteúdo, cole no editor e clique em **Run**.
3. Isso cria automaticamente:
   - `admin_users` (lista fechada dos e-mails autorizados a editar)
   - `affiliate_config` (tags do Mercado Livre e Amazon + liga/desliga global)
   - `offers` (ofertas curadas e links curtos `meli.la`)
   - `offer_clicks` (cliques anônimos enviados pelo app para o Dashboard)
   - Todas as regras de segurança (**RLS**): usuários comuns do app só podem **ler** ofertas ativas e **enviar** cliques; **somente vocês dois** podem editar ofertas, trocar tags ou ver métricas.

## Passo 3 — Criar os logins de ADM (você e seu amigo)
1. No Supabase, vá em **Authentication** → **Users** → **Add user** → **Create new user**.
2. Crie o usuário com o **seu e-mail e senha** (deixe marcado **Auto Confirm User**).
3. Repita para criar o login do **seu amigo**.
4. Agora autorize os dois e-mails como ADMs rodando este SQL no **SQL Editor** (troque pelos e-mails reais):
   ```sql
   insert into public.admin_users (email, name) values
     ('seu-email@gmail.com', 'Pedro'),
     ('email-do-amigo@gmail.com', 'Amigo')
   on conflict (email) do nothing;
   ```
5. *(Recomendado)* Em **Authentication** → **Providers** → **Email**, desmarque **Allow new users to sign up** se quiser impedir cadastros públicos — só vocês dois existirão no Auth!

## Passo 4 — Pegar a URL e a Chave Pública (`anon key`)
1. No Supabase, vá em **Project Settings** (engrenagem) → **API** (ou **Data API / API Keys**).
2. Copie dois valores:
   - **Project URL** (ex.: `https://abcdefghijkl.supabase.co`)
   - **`anon` / `publishable` key** (chave pública segura para usar no app graças ao RLS)

## Passo 5 — Conectar o App e o Painel ADM
1. No app Ride, abra `www/offers-catalog.js` e cole os 2 valores em `SUPABASE_CONFIG`:
   ```js
   const SUPABASE_CONFIG = {
     url: 'https://SEU-PROJETO.supabase.co',
     anonKey: 'SUA-CHAVE-ANON-AQUI',
     cacheHours: 6,
   };
   ```
2. No Painel Web ADM, abra `admin/index.html` e (opcionalmente) cole os mesmos 2 valores em `DEFAULT_SUPABASE` no topo do script — ou digite direto na tela de login do painel (eles ficam salvos no seu navegador).

## Passo 6 — Como acessar / hospedar o Painel ADM
- **No computador agora mesmo:** basta abrir `admin/index.html` no Chrome/Edge e fazer login com seu e-mail e senha!
- **Para acessar do celular ou compartilhar com seu amigo (grátis):**
  - **GitHub Pages:** suba a pasta `admin/` (ou ative Pages no repositório) — ou publique só a pasta `admin/` grátis no **Cloudflare Pages** / **Vercel** (basta arrastar a pasta `admin/` no painel do Cloudflare Pages ou Netlify Drop e você ganha uma URL HTTPS na hora!).
  - Como o painel só funciona com login + verificação na tabela `admin_users` no servidor do Supabase, mesmo sendo uma página estática ninguém fora vocês dois consegue entrar ou alterar nada.
