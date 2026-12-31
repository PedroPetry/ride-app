// Ride — prepares the native projects after `npx cap add android` / `npx cap add ios`.
// Adds what the Ride plugin needs: location texts, background GPS, ride:// links, CarPlay scene and entitlement.
// Safe to run more than once.
// CarPlay entitlement: added by default. Xcode will not sign the app until Apple approves "CarPlay driving task" for your team;
// until then run with RIDE_CARPLAY=0 (or --no-carplay) to build the iPhone app without it (the CarPlay scene stays inert).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = process.cwd();
const carplay = !(process.env.RIDE_CARPLAY === '0' || process.argv.includes('--no-carplay'));
const ok = m => console.log('  ✓ ' + m);
const warn = m => console.log('  ! ' + m);

function loadPlist() {
  for (const p of ['plist', '@capacitor/cli/node_modules/plist']) { try { return require(p); } catch {} }
  throw new Error('Pacote "plist" não encontrado. Rode: npm i -D plist');
}
const union = (a, b) => Array.from(new Set([...(Array.isArray(a) ? a : []), ...b]));

// ---------- iOS ----------
const iosApp = path.join(root, 'ios/App/App');
if (fs.existsSync(path.join(iosApp, 'Info.plist'))) {
  console.log('iOS');
  const plist = loadPlist();
  const infoPath = path.join(iosApp, 'Info.plist');
  const p = plist.parse(fs.readFileSync(infoPath, 'utf8'));
  p.NSLocationWhenInUseUsageDescription = 'O Ride usa a localização para medir a distância das viagens e atualizar o odômetro do seu carro.';
  p.NSLocationAlwaysAndWhenInUseUsageDescription = 'Com "Sempre", o Ride começa e termina as viagens sozinho quando o iPhone conecta ao rádio do carro, ou quando percebe que você está em movimento, mesmo com o app fechado.';
  // Viagem automática: o Ride pergunta ao iOS se o iPhone está num veículo (Movimento e Fitness) antes de gravar
  p.NSMotionUsageDescription = 'O Ride usa o movimento do iPhone para perceber quando você está num veículo e perguntar se quer gravar a viagem.';
  // Foto do carro (seletor de imagem do iOS: câmera e fototeca)
  p.NSCameraUsageDescription = 'O Ride usa a câmera para fotografar o seu veículo e as ordens de serviço.';
  p.NSPhotoLibraryUsageDescription = 'O Ride usa suas fotos para você escolher a foto do seu carro.';
  p.UIBackgroundModes = union(p.UIBackgroundModes, ['location']);
  const types = Array.isArray(p.CFBundleURLTypes) ? p.CFBundleURLTypes : [];
  if (!types.some(t => (t.CFBundleURLSchemes || []).includes('ride'))) types.push({ CFBundleURLName: 'app.ride.carro', CFBundleURLSchemes: ['ride'] });
  p.CFBundleURLTypes = types;
  delete p.UIMainStoryboardFile; // the phone scene loads Main.storyboard itself
  // CarPlay is a second scene of the same app, so multiple scenes must be on only when CarPlay is enabled.
  // The delegate classes are @objc(...) named in the plugin, so no module prefix is needed.
  const sceneConfigs = {
    UIWindowSceneSessionRoleApplication: [{ UISceneClassName: 'UIWindowScene', UISceneConfigurationName: 'Phone', UISceneDelegateClassName: 'RidePhoneSceneDelegate' }],
  };
  if (carplay) {
    sceneConfigs.CPTemplateApplicationSceneSessionRoleApplication = [{ UISceneClassName: 'CPTemplateApplicationScene', UISceneConfigurationName: 'CarPlay', UISceneDelegateClassName: 'RideCarPlaySceneDelegate' }];
  }
  p.UIApplicationSceneManifest = {
    UIApplicationSupportsMultipleScenes: carplay,
    UISceneConfigurations: sceneConfigs,
  };
  fs.writeFileSync(infoPath, plist.build(p));
  ok(`Info.plist: localização, segundo plano, links ride://${carplay ? ' e cena do CarPlay' : ' (sem CarPlay)'}`);

  // iOS relaunches the app in the background for location events without creating a window or the web view, so the
  // plugin's trip watcher is started from AppDelegate (RideBoot is looked up by name: no import, works with CocoaPods and SPM).
  const adPath = path.join(iosApp, 'AppDelegate.swift');
  if (fs.existsSync(adPath)) {
    let ad = fs.readFileSync(adPath, 'utf8');
    if (ad.includes('RideBoot')) ok('AppDelegate: início em segundo plano já configurado');
    else {
      const re = /(func application\(_ application: UIApplication, didFinishLaunchingWithOptions[^\n]*\{[ \t]*\r?\n)/;
      if (re.test(ad)) {
        ad = ad.replace(re, `$1        // Ride: starts the trip watcher when iOS relaunches the app in the background (location wake-up)\n        _ = (NSClassFromString("RideBoot") as AnyObject?)?.perform(NSSelectorFromString("boot"))\n`);
        fs.writeFileSync(adPath, ad);
        ok('AppDelegate: o Ride acorda em segundo plano quando o iOS reabre o app');
      } else warn('AppDelegate.swift diferente do padrão: adicione em didFinishLaunchingWithOptions: _ = (NSClassFromString("RideBoot") as AnyObject?)?.perform(NSSelectorFromString("boot"))');
    }
  } else warn('AppDelegate.swift não encontrado (início automático em segundo plano no iPhone fica desligado).');

  if (carplay) {
    const entPath = path.join(iosApp, 'App.entitlements');
    const ent = fs.existsSync(entPath) ? plist.parse(fs.readFileSync(entPath, 'utf8')) : {};
    ent['com.apple.developer.carplay-driving-task'] = true;
    fs.writeFileSync(entPath, plist.build(ent));
    ok('App.entitlements: CarPlay (tarefa de direção)');

    const pbxPath = path.join(root, 'ios/App/App.xcodeproj/project.pbxproj');
    if (fs.existsSync(pbxPath)) {
      let s = fs.readFileSync(pbxPath, 'utf8');
      if (!s.includes('CODE_SIGN_ENTITLEMENTS')) {
        const n = (s.match(/\n\s*INFOPLIST_FILE = App\/Info\.plist;/g) || []).length;
        s = s.replace(/(\n([ \t]*)INFOPLIST_FILE = App\/Info\.plist;)/g, '$1\n$2CODE_SIGN_ENTITLEMENTS = App/App.entitlements;');
        fs.writeFileSync(pbxPath, s);
        if (n) ok('Projeto Xcode: arquivo de entitlements ligado ao app'); else warn('Não achei INFOPLIST_FILE no projeto Xcode: em Signing & Capabilities adicione CarPlay ou aponte CODE_SIGN_ENTITLEMENTS para App/App.entitlements.');
      } else ok('Projeto Xcode: entitlements já configurado');
    }
    warn('CarPlay só aparece no carro depois que a Apple liberar o entitlement "CarPlay driving task" para a sua conta (veja LEIA-ME). Sem a liberação o Xcode não assina o app: rode com RIDE_CARPLAY=0.');
  } else warn('CarPlay desligado (RIDE_CARPLAY=0): sem o entitlement. Rode de novo sem essa opção quando a Apple liberar.');
} else warn('Pasta ios não encontrada (rode "npx cap add ios" num Mac).');

// ---------- Android ----------
const manPath = path.join(root, 'android/app/src/main/AndroidManifest.xml');
if (fs.existsSync(manPath)) {
  console.log('Android');
  let m = fs.readFileSync(manPath, 'utf8');
  if (!m.includes('android:scheme="ride"')) {
    const filter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="ride" />
            </intent-filter>
`;
    const i = m.indexOf('</activity>');
    if (i > 0) { m = m.slice(0, i) + filter + '        ' + m.slice(i); fs.writeFileSync(manPath, m); ok('Links ride:// abrem o Ride (atalhos e rotinas)'); }
    else warn('Não achei a <activity> principal para adicionar os links ride://');
  } else ok('Links ride:// já configurados');
  ok('Bluetooth, GPS em segundo plano e Android Auto entram pelo plugin (manifest mesclado automaticamente)');
  const fpPath = path.join(root, 'android/app/src/main/res/xml/file_paths.xml');
  if (fs.existsSync(fpPath)) {
    let fp = fs.readFileSync(fpPath, 'utf8');
    if (!fp.includes('<cache-path')) {
      fp = fp.replace('</paths>', '    <cache-path name="my_cache_images" path="." />\n</paths>');
      fs.writeFileSync(fpPath, fp);
      ok('file_paths.xml: cache-path adicionado para câmera nativa');
    }
  }
} else warn('Pasta android não encontrada (rode "npx cap add android").');

console.log('\nPronto. Agora rode: npx cap sync');
