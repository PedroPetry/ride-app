# Ride — como instalar

O Ride funciona de dois jeitos. O primeiro é rápido e não precisa programar. O segundo é o que liga o **início automático da viagem pelo Bluetooth**, o **GPS com a tela bloqueada**, o **Android Auto** e o **CarPlay**.

## O que cada jeito faz

| Recurso | App pelo navegador (PWA) | App nativo (Android) | App nativo (iPhone) |
|---|---|---|---|
| Contas offline, gastos, garagem com a foto do seu veículo, temas | Sim | Sim | Sim |
| GPS atualiza o odômetro | Só com o app aberto na tela | Sim, com a tela bloqueada | Sim, com a tela bloqueada |
| Reconhece o rádio do carro e escolhe o perfil | Não sozinho. Use o atalho (veja abaixo) | Sim, mesmo com o Ride fechado | Sim (áudio Bluetooth do carro) |
| Começa e termina a viagem ao conectar/desconectar | Pelo atalho | Sim | Sim |
| **Viagem automática** (percebe o movimento e pergunta se era o seu veículo) | Só simulação (Ajustes › Simular) | Sim, mesmo com o Ride fechado | Sim, com limites (veja a seção abaixo) |
| Google Maps (abrir a rota e anotar destino) | Sim | Sim | Sim |
| Tela no Android Auto | Não | Sim | Não |
| Tela no CarPlay | Não | Não | Sim, depois que a Apple liberar (veja abaixo) |

**Foto do veículo:** em **Garagem › (seu veículo)** você adiciona a foto do seu veículo (no iPhone, tirando na hora ou da fototeca; no Android e no navegador, da galeria). Ela aparece no Painel, na Garagem e no seletor de veículos, fica só no aparelho e entra no backup.

**Mapa do percurso:** na aba **Viagens**, o mapa mostra o trajeto da viagem sobre um mapa de ruas (OpenStreetMap). Dá para arrastar, aproximar (botões, roda do mouse ou dois dedos) e voltar ao percurso inteiro. O botão **Abrir no Google Maps** abre a rota com a origem, o destino e até 8 pontos do caminho. O mapa precisa de internet; os trechos já vistos ficam guardados no PWA, e sem internet aparece só o traçado. Em **Ajustes › Mostrar o mapa no percurso** dá para desligar.

*Provedor do mapa:* o app usa os servidores públicos do OpenStreetMap, que pedem uso leve. Para publicar o app em loja, troque por um provedor próprio (MapTiler, Stadia, Mapbox...): em `www/index.html`, procure `tile.openstreetmap.org` e troque pelo endereço do provedor (mantendo `{z}/{x}/{y}` e a chave dele).

Os apps de navegação **não entregam a sua localização para outros apps**. Por isso o Ride mede a viagem com o GPS do celular e usa o Google Maps para navegar: o botão **Ir com o Google Maps** abre a rota (já com a navegação ligada) e anota o destino na viagem.

---

## 1. App instalado pelo navegador (iPhone, Android e computador)

A pasta `www` é o app completo. Funciona offline e guarda a conta e os dados só no aparelho.

1. Coloque a pasta `www` num endereço com **https**. O jeito mais simples é arrastar a pasta para o Netlify Drop (app.netlify.com/drop), que é gratuito e já entrega o link com https.
2. Abra o link no celular:
   - **iPhone:** abra no **Safari**, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.
   - **Android:** abra no **Chrome** e toque em **Instalar app** (ou menu ⋮ › Instalar app).
   - **Computador:** abra no **Chrome** ou no **Edge** e clique no ícone de instalar, na barra de endereço.
3. Abra o Ride pelo ícone. Na primeira viagem ele pede acesso à localização.

### Início automático no modo navegador (atalho)

Navegador nenhum avisa a página quando o celular conecta no rádio. Para ter o início automático mesmo assim, use um atalho do próprio celular que abre o Ride com um link.

Em **Garagem › (seu veículo) › Conexão** o Ride mostra os links prontos para o seu veículo. Eles têm este formato:

- Ao conectar: `https://SEU-ENDEREÇO/?bt=on&dev=NOME-DO-RÁDIO`
- Ao desconectar: `https://SEU-ENDEREÇO/?bt=off&dev=NOME-DO-RÁDIO`

**iPhone:** app **Atalhos › Automação › Criar automação pessoal › Bluetooth** → escolha o rádio do carro → ação **Abrir URL** com o link de conectar. Faça outra para "Desconecta".

**Android:** use o Tasker, o MacroDroid ou as Rotinas do Modos e Rotinas (Samsung): gatilho "Bluetooth conectado ao rádio" → ação "Abrir link".

Se preferir não usar atalho, o botão **Iniciar viagem** continua funcionando na hora, na aba Viagens.

---

## 2. App nativo (Android Auto, CarPlay, Bluetooth e GPS em segundo plano)

Precisa de um computador com **Node.js 18 ou mais novo**, do **Android Studio** para Android e de um **Mac com Xcode** para iPhone.

```bash
cd Ride
npm install
npm run setup:android    # no Android
npm run setup:ios        # no iPhone (no Mac)
npm run android          # abre o Android Studio   (ou: npm run ios)
```

O script `scripts/setup-native.mjs` configura sozinho as permissões, o link `ride://`, o segundo plano e a cena do CarPlay. Pode rodar de novo quando quiser.

> **Importante:** este código nativo foi escrito e revisado, mas **ainda não foi compilado nem testado num aparelho de verdade**. Espere ajustes na primeira compilação (nomes de classes, versões das bibliotecas). Teste no seu celular e no seu veículo antes de confiar nele no dia a dia. Isso vale em dobro para a **viagem automática** (Android: reconhecimento de atividade e notificações com botões; iPhone: movimento significativo, Movimento e Fitness e notificações). A parte que aparece na tela do app foi testada no navegador.

### Android

1. Rode os comandos acima e, no Android Studio, aperte **Run** com o celular ligado por cabo (depuração USB ativada).
2. Abra o Ride, vá em **Garagem › seu veículo › Conexão › Cadastrar rádio** e escolha o rádio do veículo na lista de aparelhos já pareados. O Ride pede estas permissões, e todas são necessárias:
   - **Dispositivos próximos** (Bluetooth), para saber quando conecta no rádio;
   - **Localização › Permitir o tempo todo**, para medir com a tela bloqueada;
   - **Notificações**, para mostrar a viagem em andamento;
   - **Atividade física**, só se você ligar a **Viagem automática**.
3. Em **Configurações do celular › Apps › Ride › Bateria**, escolha **Sem restrições**. Marcas como Xiaomi, Samsung, Huawei e Oppo encerram apps em segundo plano e, sem isso, a viagem pode parar.
4. Conecte o celular ao rádio: o Ride escolhe o carro e começa a viagem. Ao desligar o carro ele espera o tempo que você definiu (2 minutos por padrão) e salva a viagem.

**Android Auto.** O Ride aparece na tela do carro com carro atual, distância e tempo da viagem, próxima manutenção, botões de iniciar/encerrar e **Navegar**, que abre o aplicativo de navegação do carro (o Google Maps, se for o escolhido no Android Auto). Como o Ride não vem da Play Store, ligue o modo desenvolvedor:

1. No celular: **Configurações › Android Auto** → toque 10 vezes em **Versão** → menu ⋮ › **Configurações do desenvolvedor** → marque **Fontes desconhecidas**.
2. Conecte o celular ao carro. O Ride aparece na lista de apps do Android Auto.

Para publicar na Play Store, o Android Auto exige que o app seja aprovado na categoria correspondente. A categoria usada aqui (locais/POI) é uma escolha inicial e pode ser recusada pela revisão do Google.

### iPhone

1. Rode `npm run setup:ios` num Mac e abra no Xcode (`npm run ios`). Escolha o seu time em **Signing & Capabilities**.
2. Abra o Ride, cadastre o rádio em **Garagem › seu veículo › Conexão** e aceite a localização **Sempre**. No iPhone o Ride reconhece o carro pela saída de áudio Bluetooth ou CarPlay. Fones de ouvido também usam essa saída; se o Ride perguntar sobre um aparelho que não é carro, toque em **Não é de carro**.
3. O início automático em segundo plano no iPhone depende do sistema acordar o app. Os primeiros metros da viagem podem não ser medidos.

**CarPlay.** A Apple só permite CarPlay para apps que ela aprova:

1. Peça o *entitlement* **CarPlay (Driving Task)** em developer.apple.com/contact/carplay, explicando que o app mostra dados do carro e atalhos de navegação. A resposta pode levar dias ou semanas.
2. Enquanto não vier, compile sem ele para o app instalar normalmente: `RIDE_CARPLAY=0 npm run setup:ios`.
3. Quando a Apple liberar, rode `npm run setup:ios` sem a variável, gere o perfil de provisionamento com o CarPlay e compile de novo.

---

## Viagem automática (moto, carro sem Bluetooth, esqueci de iniciar)

Para quando você esquece de iniciar a viagem, ou anda de moto, que não tem rádio Bluetooth. O Ride percebe que você está em movimento, grava, e **pergunta se era o seu veículo antes de somar qualquer quilômetro ao odômetro**.

**Como ligar:** **Ajustes › Viagem automática › Detectar viagem em movimento**. O Ride pede as permissões na hora. Os limites vêm prontos: **30 km/h por mais de 15 segundos** (por isso andar de bicicleta ou a pé nunca dispara) e **7 dias** para responder. Dá para mudar os três.

**O que acontece:**

1. O celular percebe que você está num veículo e o Ride começa a gravar, sem avisar nada.
2. Passou de 30 km/h por mais de 15 segundos? Aí é viagem de verdade. O Ride aponta o trecho que você já tinha andado (a partir da última posição conhecida) e manda a **primeira pergunta**, uma notificação **sem som**: *"Movimento detectado. Era o seu veículo?"*, com um botão por veículo e **Não fui eu**.
3. Parou por **5 minutos**? A viagem termina sozinha. Se ninguém respondeu, vem a **segunda pergunta**: *"Você fez uma viagem de X km?"*, com os mesmos botões.
4. **Sim, (veículo)** soma os km ao odômetro daquele veículo. **Não fui eu** (carona, ônibus, outro veículo) joga a viagem inteira fora.
5. Sem resposta, a viagem fica como **pendente** na aba **Viagens** (card "Viagens para confirmar") por 7 dias e depois some sozinha. Nada entra no odômetro sem você confirmar.

Se o celular estiver ligado a um rádio Bluetooth que não é de nenhum dos seus veículos, o Ride avisa na pergunta que pode ter sido carona. É só uma dica, a decisão é sua.

**Android:** usa o reconhecimento de atividade do Google ("em veículo"), que gasta pouca bateria e funciona com o Ride fechado. Permissões: **Atividade física**, **Localização › Permitir o tempo todo**, **Notificações** e bateria **Sem restrições**. Depois de reiniciar o celular ou atualizar o Ride, o registro é refeito sozinho.

**iPhone:** acorda pelo "movimento significativo de localização" (cerca de 500 m) e confirma pelo **Movimento e Fitness**. Precisa de localização **Sempre**, **Movimento e Fitness** e **Notificações**. O trecho andado antes de o iPhone acordar é só uma estimativa em linha reta, e não funciona se você fechar o Ride à força no seletor de apps.

**Limites que valem para os dois:**

- O trecho que você andou antes de o Ride perceber o movimento é **aproximado**. Quando existe, a pergunta e a lista mostram "Inclui cerca de X km do começo".
- O reconhecimento de atividade pode demorar de 30 segundos a 2 minutos para notar. Moto costuma ser reconhecida como veículo, mas isso depende do aparelho.
- Ônibus, trem e carona também podem disparar a pergunta. Responda **Não fui eu**.
- Viagens com menos de 300 m sem resposta são descartadas sozinhas.

**Como testar (sem sair de casa):** em **Ajustes › Viagem automática**, toque em **Simular**. Aparece uma viagem pendente igual à real, para você ver os cartões e as respostas. **Como testar de verdade:** ligue a opção, aceite as permissões, saia de moto ou de carro sem iniciar nada e passe de 30 km/h por mais de 15 segundos. Se a notificação não vier, confira as permissões e a bateria (Android) ou o Movimento e Fitness (iPhone).

---

## Seus dados

- Cada conta fica salva só no aparelho em que foi criada. Nada vai para a internet.
- Para levar os dados de um aparelho para outro (ou fazer cópia de segurança): **Ajustes › Exportar backup** num aparelho e **Ajustes › Importar backup** no outro.
- O Ride só abre o Google Maps quando você toca em **Ir com o Google Maps** (ou em **Abrir no Google Maps**, no mapa do percurso). O destino e as anotações da viagem ficam só no seu aparelho.
