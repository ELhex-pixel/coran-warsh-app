# Programme Coran (PWA)

Application web installable (PWA) pour le suivi du Coran (Warsh) :
- 3 mushafs au choix (الأصبهاني / التجويد الملون / الشاطبية), ouverture en plein écran à la dernière page lue, zoom tactile, panoramique et changement de page par glissement
- Suivi تلاوة / حفظ / مراجعة قريبة / مراجعة بعيدة
- Cartes automatiques « وردك اليوم », générées selon les objectifs quotidiens, avec marquage direct depuis le mushaf
- Quiz réglable (5, 10 ou 15 questions) : révision par pages/parties et culture coranique filtrable (sourates, versets, récits), avec explications et références Dalail
- Mode clair / sombre, bouton d'installation PWA et indicateur hors ligne
- Fonctionne hors ligne après la première visite; les pages du mushaf doivent être téléchargées dans les paramètres (cache persistant conservé lors des mises à jour)
- Signale une seule fois chaque nouvelle version en ligne et n'installe la mise à jour qu'après un clic sur « تحديث التطبيق » (le service worker attend ce clic, jamais de versions mélangées)
- Jeu رحلة الأجزاء : carte du désert, pages-étapes, mushaf intégré au jeu, mini-défis, points نور, coffres, 20 badges, défi quiz du jour et statistiques
- Navigation 5 onglets (الرئيسية / المصحف / الرحلة / الصلاة / المزيد), recherche globale (sourates, récitateurs, أذكار/أدعية, mot dans le texte ورش, tolérante aux diacritiques), favoris ⭐ (sourates, récitateurs, textes — épinglés en haut de leurs sections et sur l'accueil), réglages par rubriques repliables
- Progression protégée : copie de secours automatique, restauration si les données sont illisibles, import/reset avec aperçu et sauvegarde préalable

- Journal détaillé des versions : voir [CHANGELOG.md](CHANGELOG.md)

### Sources des textes et du calcul
- Horaires : formules astronomiques standards (NOAA / AlAdhan). Vérifié contre `api.aladhan.com` pour Alger (méthodes UOIF et Algérie).
- Qibla : angle et distance great-circle vers la Kaaba (21.422487° N, 39.826206° E).
- Mosquées proches : OpenStreetMap via l'API Overpass (requête `nwr["amenity"="place_of_worship"]["religion"="muslim"](around:…)` autour de la position, sans clé) ; seule la liste est téléchargée, le calcul des horaires reste local.
- Calendrier hégirien : calendrier islamique civil tabulaire (approximatif, peut différer d'un jour selon la vision locale).
- Invocations : Coran (sourate/verset) et hadiths sahihs (Bukhari, Muslim, Abu Dawud, Tirmidhi) avec numéros de référence ; aucune invocation inventée.
- Adhan : 15 récitations (`Adhan mp3/azan1.mp3` à `azan15.mp3`) avec écoute préalable et cache hors ligne permanent (`quran-adhan-audio`). Touchez une prière pour régler séparément **صوت واهتزاز**, **اهتزاز فقط** ou **صامت**, et choisir parmi les 15 morceaux. Les nouvelles installations démarrent avec l'adhan 1 pour الفجر, l'adhan 15 pour العشاء et les autres prières silencieuses; les préférences déjà enregistrées sont conservées.
- Lecteur en notification / écran verrouillé (v102) : tous les lecteurs (contenu, récitateurs, mushafs, jeu, adhan) publient une Media Session complète (titre/artiste réels, contrôles, position). Sur Android natif, le plugin `QuranMedia` + `MediaPlaybackService` affichent une vraie notification média avec contrôles ; le son reste joué par la WebView. Notification adhan balayable (glissement = enlève la notification, l'adhan continue ; bouton « إيقاف » = tout arrêter) et, à la fin de l'adhan, notification « انتهى أذان … » qui reste jusqu'au balayage. Notifications opt-in dans les réglages ⏰ : rappel 5 minutes avant l'adhan et دعاء اليوم (douas vérifiées de l'app) — planifiées par AlarmManager sur Android, app ouverte seulement sur le web/iPhone. Noms des muezzins : non prouvés par les fichiers sources (ID3 sans noms), donc non affichés plutôt que devinés.
- Adhan en arrière-plan / app fermée (APK Android v49 uniquement) : l'application native planifie les 8 prochains jours d'alertes via `AlarmManager` (alarmes exactes `setExactAndAllowWhileIdle`, repli `setAndAllowWhileIdle`) et les reprogramme au démarrage du téléphone, au changement d'heure/fuseau et après mise à jour de l'app. À l'heure de la prière, un service de premier plan `mediaPlayback` joue l'adhan complet embarqué dans l'APK (`assets/adhan/azanN.mp3`, canal audio alarme), affiche une notification avec bouton « إيقاف » et lance un écran plein écran de type réveil (au-dessus de l'écran de verrouillage) avec « إيقاف الأذان ». Les modes **صوت واهتزاز** (adhan + vibration), **اهتزاز فقط** (vibration + écran) et **صامت** (notification seule, pas d'écran) sont respectés. Sur le web (PWA / iPhone), l'adhan ne fonctionne que lorsque l'application est ouverte.

### Alertes et permissions Android (APK v49)
Autorisations demandées par l'app (écran إعدادات الصلاة والقبلة → alertes natives) :
- **Notifications** (`POST_NOTIFICATIONS`) : obligatoires pour l'alerte.
- **Alarmes exactes** (`SCHEDULE_EXACT_ALARM` / `USE_EXACT_ALARM`) : pour sonner à la minute près ; à autoriser dans Paramètres → Alarmes et rappels.
- **Écran plein écran** (`USE_FULL_SCREEN_INTENT`) : pour l'écran type réveil sur téléphone verrouillé.
- **Batterie sans restriction** : recommandé pour que le constructeur n'arrête pas le service.
- **Localisation** (`ACCESS_FINE_LOCATION`) : pour le GPS des horaires de prière.
L'écran des alertes natives affiche l'état de chaque permission et propose « اختبار الأذان » pour vérifier immédiatement son, vibration, notification et écran plein écran.

## Utilisation
Ouvrir index.html via un serveur web / GitHub Pages, puis "Ajouter à l'écran d'accueil".

## Installation Android (APK v49 — coque native Capacitor)
Après le téléchargement, ouvrir le fichier APK depuis la notification de téléchargement ou le dossier Downloads du téléphone, puis confirmer l'installation. Ouvrir l'URL APK dans Google/Chrome ne lance pas l'installation.

- **Nouveau package `io.github.elhex_pixel.qurani` et nouvelle signature (v49)** : l'APK n'est plus une Trusted Web Activity. Il faut **désinstaller l'ancienne application** avant d'installer cette version (données locales de l'ancienne app non transférées : réglages et progression à refaire).
- L'APK est une coque Capacitor 9 qui charge le site publié `https://elhex-pixel.github.io/coran-warsh-app/` dans une WebView (plus besoin d'assetlinks.json). Le code Android est dans `android/` (Capacitor 9.2.1, Gradle 9.8.2, AGP 9.4.1, compileSdk 37, minSdk 26, Java 25 / JBR d'Android Studio).
- Les 15 adhans sont embarqués dans l'APK (`assets/adhan/azanN.mp3`) au build par la tâche Gradle `syncAdhanAssets` depuis le dossier `Adhan mp3/`.
- Code natif de l'adhan : `android/app/src/main/java/io/github/elhex_pixel/qurani/` — `AdhanSchedulerPlugin.java` (pont JS `AdhanScheduler`), `AdhanScheduler.java` (planification AlarmManager + persistance), `AdhanAlarmReceiver.java`, `AdhanService.java` (lecture MediaPlayer + vibration en service de premier plan), `AdhanAlertActivity.java` (écran plein écran type réveil), `BootReceiver.java` (replanification). Côté web, `js/content.js` construit le planning via `buildAdhanSchedule` (`interaction-logic.js`) et synchronise chaque changement de réglage.

### Construire l'APK
Dans le dossier `android/` :
```bash
export JAVA_HOME="C:/Program Files/Android/Android Studio/jbr"
./gradlew assembleRelease
```
Sortie : `android/app/build/outputs/apk/release/app-release.apk`, à copier vers `downloads/coran-warsh.apk`.

La signature release utilise `android/keystore.properties` → `android/keystore/qurani-release.jks` (alias `qurani`, valable 10 000 jours). Ces deux fichiers sont **ignorés par Git** : à sauvegarder hors du dépôt et à ne jamais publier. Sans ce keystore, les mises à jour de l'APK ne pourront plus être installées par-dessus l'app existante.

La PWA publiée sur GitHub Pages reste utilisable sur iPhone et Android via « Ajouter à l'écran d'accueil » ; seules les fonctionnalités natives (adhan en arrière-plan, alarme plein écran) sont réservées à l'APK Android.

## Développement

- Lancement local : servir le dossier par un serveur statique (ex. `python3 -m http.server`) puis ouvrir `index.html`. Le service worker exige http(s) ou localhost.
- Tests : `npm test` (suites par domaine dans `tests/*.test.cjs` : app, prayer, readers, content, game, screens ; helpers partagés `tests/helpers.cjs`). Certains tests exigent les dossiers de pages mushaf complets (clone non sparse).
- Bump de version : `python3 scripts/bump-version.py <numero>` — met à jour `version.json`, `sw.js` (CACHE_NAME) et `js/app-core.js` (APP_BUILD) en une fois. Ajouter ensuite l'entrée dans `CHANGELOG.md`.

### Architecture du code (v101)
Scripts classiques chargés dans cet ordre par `index.html` (pas de bundler, portée globale partagée, tout est précaché par `sw.js`) :
- `vendor/adhan.umd.min.js`, `prayer-methods-config.js`, `interaction-logic.js` : bibliothèques et logique pure testée.
- `js/core.js` : constantes, villes/pays, contenu Dalail, bus audio central, mini-lecteur de contenu, normalisation de `state.nx`.
- `js/prayer.js` : horaires, القبلة, navigation, en-tête/hero, écran الصلاة, GPS, mosquées, panneaux, profil.
- `js/content.js` : الأذكار/الأدعية/الرقية/السبحة/المكتبة, menu, الأذان et pont natif.
- `js/game.js` : رحلة الأجزاء (jeu, badges, quiz du jour), statistiques, gestionnaire hors-ligne.
- `js/home.js` : carte تقدم الحفظ de l'accueil et initialisation `nxInit`.
- `js/reciters.js` : listes de récitateurs par mushaf et mini-lecteur تلاوات الشيوخ.
- `js/readers.js` : lecteur de texte UNIQUE `nxMakeTextReader(cfg)` instancié pour ورش (profils الأصبهاني/الشاطبية/التجويد) et حفص ; anciens noms `nxWarsh*`/`nxHafs*` en alias fins. Une correction audio/texte se fait à un seul endroit.
- `js/reader-image.js` : lecteur des مصاحف en images (surlignage des آيات, تلاوة suivie), déjà paramétré par mushaf.
- `js/screens.js` : recherche globale et favoris.
- `js/app-core.js` : script historique (وردي, suivi, mushaf images, quiz, réglages, `init()`), chargé en dernier.

Ajouter une fonctionnalité : choisir le module du domaine (ou en créer un chargé avant `js/app-core.js` + l'ajouter aux `ASSETS` de `sw.js` et à `APP_MODULES` de `tests/helpers.cjs`), garder les données sous `state.nx` avec normalisation dans `js/core.js`, ajouter un test dans la suite du domaine, bumper la version.
- Déploiement : push sur `master` (GitHub Pages sert le site) ; la branche `elhex-pixel-modernisation-app-islamique` reçoit les mêmes changements.
- Mise à jour côté utilisateur : la nouvelle version attend le clic sur « تحديث التطبيق » avant de s'activer, puis l'app se recharge proprement.
