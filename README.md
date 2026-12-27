# Programme Coran (PWA)

Application web installable (PWA) pour le suivi du Coran (Warsh) :
- 3 mushafs au choix (الأصبهاني / التجويد الملون / الشاطبية), ouverture en plein écran à la dernière page lue, zoom tactile, panoramique et changement de page par glissement
- Suivi تلاوة / حفظ / مراجعة قريبة / مراجعة بعيدة
- Cartes automatiques « وردك اليوم », générées selon les objectifs quotidiens, avec marquage direct depuis le mushaf
- Quiz réglable (5, 10 ou 15 questions) : révision par pages/parties et culture coranique filtrable (sourates, versets, récits), avec explications et références Dalail
- Mode clair / sombre, bouton d'installation PWA et indicateur hors ligne
- Fonctionne hors ligne après la première visite; les pages du mushaf doivent être téléchargées dans les paramètres (cache persistant conservé lors des mises à jour)
- Signale une seule fois chaque nouvelle version en ligne et n'installe la mise à jour qu'après un clic sur « تحديث التطبيق »

## Nouvelle interface (accueil, prières, Qibla, contenus)
- Interface modernisée (fond ivoire `#F2F2F1`, cartes blanches, accents ardoise et dorés, IBM Plex Sans Arabic, commandes du Mushaf harmonisées sans modifier les pages du Coran) : l'accueil est réduit à l'essentiel (v55) — la carte blanche à 5 raccourcis (المصحف، المواقيت، الأذكار، القبلة، السبحة) puis la carte « وردك الآن » ouvrant l'écran de suivi existant ; les tuiles البث المباشر / الرقية / الدعاء / الجمعة, la section البث المباشر, la carte تقدم الحفظ et la ligne المصحف ont été retirées de l'accueil (ces contenus restent accessibles depuis l'onglet المحتوى) ; la navigation basse الرئيسية / وردي / المحتوى / القائمة est une pastille flottante ardoise bordée d'un filet clair, avec l'onglet actif posé dans un grand cercle doré surélevé au-dessus de la pastille, icône blanche et libellé doré
- Accueil à l'image de Nusuk (v53) : grand en-tête en dégradé dont les couleurs suivent le moment de la journée — فجر indigo, شروق puis ظهر turquoise, عصر orange chaud, مغرب pourpre, عشاء bleu nuit — et qui s'assombrit progressivement à mesure que le temps passe jusqu'à la prière suivante (fondu doux au changement de période). L'en-tête affiche le lieu, le compte à rebours jusqu'à la prochaine prière (secondes affichées sous une heure, préfixe « غداً، » après العشاء), le nom de la prière et son heure au format 12 h, puis la phrase exacte de la prière affichée avec emoji (v54 : الفجر « خير ما بدأت به ذكر الله 🌅 », الظهر « قف وأرح نفسك بالصلاة ☀️ », العصر « مالت الشمس 🌤️، فقم إلى الصلاة », العشاء « سكينة تختتم بها يومك 🤲 » ; phrase propre à l'app pour الشروق et المغرب). Un arc de dôme porte un badge Kaaba blanc au sommet et un repère doré à chevron qui avance le long de l'arc (début de l'intervalle au bout droit, milieu de l'intervalle au sommet, heure de la prière suivante au bout gauche), avec un trait lumineux entre la Kaaba et le repère. Au défilement, l'en-tête se replie en barre compacte (nom, heure, compte à rebours, barre dorée de progression) et le contenu suit sans espace vide. Aucune fonction Hajj, Omra ou boutique n'est reprise des applications citées en exemple
- écran الصلاة en plein écran sur une seule page, sans défilement (v51, style Mawaqit adapté aux couleurs de l'app) : l'en-tête de l'app est masqué, la navigation basse reste visible ; en haut le nom de la ville et la méthode de calcul, chevron rond en haut à droite ouvrant إعدادات الصلاة والقبلة (méthode, ville, adhan, alertes, permissions) ; grande boussole centrale avec anneau fin, badge Kaaba ivoire en haut de l'anneau, flèche blanche centrée sur l'anneau orientée vers la Qibla et petit repère doré à chevron (même style que celui de l'accueil, v54) posé sur l'anneau, aligné sur la flèche et relié à elle par une traînée pointillée qui ne dépasse pas de l'autre côté ; libellés en arc le long de l'anneau (distance à la Kaaba à gauche, altitude à droite) ; consigne dorée au centre bas de l'anneau (« انعطف يميناً / يساراً », « القبلة أمامك مباشرة ») ; date grégorienne et hégirienne ; puis les 6 prières, une ligne chacune (nom, icône son / vibration / silencieux, heure au format 12 h ص / م), la prochaine prière surlignée en pastille. Fond ardoise ( → ) tant que la Qibla n'est pas trouvée ; dès que la flèche est alignée sur la Qibla (±3°, vibration une fois si activée), tout l'écran passe en ivoire/doré (dégradé ambre en haut, arcs translucides, textes ardoise, prochaine prière en pastille blanche) puis revient à l'ardoise quand on s'éloigne. Calcul local hors ligne (méthode UOIF par défaut, modifiable : الجزائر, MWL, أم القرى, Égypte, المغرب, كراتشي, ISNA, مخصصة), GPS automatique (demandé une fois à l'ouverture de l'écran, suivi de position tant que l'écran est ouvert) ou choix de ville, boussole activée automatiquement si le navigateur le permet (sinon bouton « تفعيل بوصلة الجهاز », et sur iOS permission demandée au premier toucher) ; l'API vibration n'est pas prise en charge par les apps web iPhone, notifications et réglage sonore séparés pour chaque prière
- Mosquée et إقامة (v52) : depuis l'écran الصلاة → chevron → « المسجد والمواقيت », l'app propose les mosquées proches de la position actuelle (OpenStreetMap / Overpass, attribution © OpenStreetMap contributors), triées par distance et filtrables par nom (Paris → mosquées parisiennes, Sidi Bel Abbès → mosquées de la région, Istanbul → camii locaux). En choisissant une mosquée, son nom devient le lieu affiché et les horaires sont calculés localement à ses coordonnées (sans internet, méthode du pays de la mosquée via country-coder) ; la Qibla reste calculée depuis la position de l'utilisateur. Le choix est enregistré et peut être annulé. L'écran إعدادات المواقيت permet de régler un délai d'iqama (0–60 min) par prière, affiché en pastille « +N » à côté de l'heure dans la liste (aucune pastille si 0)
- écran المحتوى : الأذكار، الأدعية، الرقية، الجمعة، السبحة، البث المباشر، المكتبة — textes exclusivement issus du Coran et de hadiths authentiques, avec références affichées, recherche et favoris
- écran القائمة : filtres, grille de cartes et lignes de réglages (اللغة، الإعدادات، المساعدة، الشروط، سياسة الخصوصية، تسجيل الخروج)
- Aucune fonction Hajj, Omra, voyage ou boutique ; toutes les données existantes (`quran_program_v4`) sont conservées, les nouveaux réglages sont stockés sous `state.nx`

### Sources des textes et du calcul
- Horaires : formules astronomiques standards (NOAA / AlAdhan). Vérifié contre `api.aladhan.com` pour Alger (méthodes UOIF et Algérie).
- Qibla : angle et distance great-circle vers la Kaaba (21.422487° N, 39.826206° E).
- Mosquées proches : OpenStreetMap via l'API Overpass (requête `nwr["amenity"="place_of_worship"]["religion"="muslim"](around:…)` autour de la position, sans clé) ; seule la liste est téléchargée, le calcul des horaires reste local.
- Calendrier hégirien : calendrier islamique civil tabulaire (approximatif, peut différer d'un jour selon la vision locale).
- Invocations : Coran (sourate/verset) et hadiths sahihs (Bukhari, Muslim, Abu Dawud, Tirmidhi) avec numéros de référence ; aucune invocation inventée.
- Adhan : 15 récitations (`Adhan mp3/azan1.mp3` à `azan15.mp3`) avec écoute préalable et cache hors ligne permanent (`quran-adhan-audio`). Touchez une prière pour régler séparément **صوت واهتزاز**, **اهتزاز فقط** ou **صامت**, et choisir parmi les 15 morceaux. Les nouvelles installations démarrent avec l'adhan 1 pour الفجر, l'adhan 15 pour العشاء et les autres prières silencieuses; les préférences déjà enregistrées sont conservées.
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
- Code natif de l'adhan : `android/app/src/main/java/io/github/elhex_pixel/qurani/` — `AdhanSchedulerPlugin.java` (pont JS `AdhanScheduler`), `AdhanScheduler.java` (planification AlarmManager + persistance), `AdhanAlarmReceiver.java`, `AdhanService.java` (lecture MediaPlayer + vibration en service de premier plan), `AdhanAlertActivity.java` (écran plein écran type réveil), `BootReceiver.java` (replanification). Côté web, `app-new.js` construit le planning via `buildAdhanSchedule` (`interaction-logic.js`) et synchronise chaque changement de réglage.

### Construire l'APK
Dans le dossier `android/` :
```bash
export JAVA_HOME="C:/Program Files/Android/Android Studio/jbr"
./gradlew assembleRelease
```
Sortie : `android/app/build/outputs/apk/release/app-release.apk`, à copier vers `downloads/coran-warsh.apk`.

La signature release utilise `android/keystore.properties` → `android/keystore/qurani-release.jks` (alias `qurani`, valable 10 000 jours). Ces deux fichiers sont **ignorés par Git** : à sauvegarder hors du dépôt et à ne jamais publier. Sans ce keystore, les mises à jour de l'APK ne pourront plus être installées par-dessus l'app existante.

La PWA publiée sur GitHub Pages reste utilisable sur iPhone et Android via « Ajouter à l'écran d'accueil » ; seules les fonctionnalités natives (adhan en arrière-plan, alarme plein écran) sont réservées à l'APK Android.
