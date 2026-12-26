# Ride — Como ativar o Login com Google no Supabase (3 minutos)

O código do app Ride já está pronto com **Login com Google (OAuth PKCE)** + **Sincronização automática em nuvem** (offline-first). Falta apenas ligar o provedor Google no seu projeto Supabase:

---

## Passo 1 — Criar a credencial no Google Cloud Console
1. Acesse https://console.cloud.google.com/apis/credentials (crie um projeto gratuito chamado `Ride App` se não tiver).
2. Se pedir, configure rapidamente a **Tela de consentimento OAuth** (*Externo* → nome do app `Ride`, e-mail de suporte `petrypedroh@gmail.com`).
3. Volte em **Credenciais → + Criar credenciais → ID do cliente OAuth**.
4. Escolha o tipo: **Aplicativo da Web** *(sim, mesmo para Android/iOS! O Ride usa o fluxo OAuth PKCE via deep link `ride://auth-callback`, então não precisa configurar SHA-1)*.
5. Em **URIs de redirecionamento autorizados**, adicione exatamente:
   ```
   https://jambqljcidagcrlvolgs.supabase.co/auth/v1/callback
   ```
6. Clique em **Criar** e copie o **ID do cliente (Client ID)** e a **Chave secreta (Client Secret)**.

---

## Passo 2 — Ativar o Google no Supabase
1. Abra os provedores de login do projeto `Ride App`:
   https://supabase.com/dashboard/project/jambqljcidagcrlvolgs/auth/providers
2. Clique em **Google**, ative o switch **Enable Sign in with Google**.
3. Cole o **Client ID** e o **Client Secret** do Passo 1 e clique em **Save**.

---

## Passo 3 — Liberar o retorno para o App Android/iOS (`ride://auth-callback`)
1. Abra a configuração de URLs do Supabase:
   https://supabase.com/dashboard/project/jambqljcidagcrlvolgs/auth/url-configuration
2. Em **Redirect URLs**, clique em **Add URL** e adicione:
   ```
   ride://auth-callback
   ```
   *(Se também for testar no navegador local ou GitHub Pages, adicione também a URL do site lá.)*
3. Clique em **Save**.

Pronto! Ao tocar em **Continuar com Google** no app Ride, o celular abre o login do Google, volta automaticamente para o app, cria/abre a conta e sincroniza a garagem, gastos, viagens e lembretes com segurança (RLS individual por usuário).
