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
- Interface modernisée (fond ivoire `#F2F2F1`, cartes blanches, accents ardoise et dorés, IBM Plex Sans Arabic, commandes du Mushaf harmonisées sans modifier les pages du Coran) : 4 raccourcis, carte « prochaine prière » avec mini-boussole, tuiles السبحة / البث المباشر / الرقية / الدعاء / الجمعة, carte « وردك الآن » ouvrant l'écran de suivi existant, navigation basse الرئيسية / وردي / المحتوى / القائمة
- écran الصلاة : calcul local hors ligne des 6 prières (méthode UOIF par défaut, modifiable : الجزائر, MWL, أم القرى, Égypte, المغرب, كراتشي, ISNA, مخصصة), GPS automatique ou choix de ville, boussole Qibla (angle, distance, altitude, consigne) avec vibration à l'alignement sur les navigateurs compatibles et indicateur visuel vert; l'API vibration n'est pas prise en charge par les apps web iPhone, dates grégorienne et hégirienne, notifications et réglage sonore séparés pour chaque prière
- écran المحتوى : الأذكار، الأدعية، الرقية، الجمعة، السبحة، البث المباشر، المكتبة — textes exclusivement issus du Coran et de hadiths authentiques, avec références affichées, recherche et favoris
- écran القائمة : filtres, grille de cartes et lignes de réglages (اللغة، الإعدادات، المساعدة، الشروط، سياسة الخصوصية، تسجيل الخروج)
- Aucune fonction Hajj, Omra, voyage ou boutique ; toutes les données existantes (`quran_program_v4`) sont conservées, les nouveaux réglages sont stockés sous `state.nx`

### Sources des textes et du calcul
- Horaires : formules astronomiques standards (NOAA / AlAdhan). Vérifié contre `api.aladhan.com` pour Alger (méthodes UOIF et Algérie).
- Qibla : angle et distance great-circle vers la Kaaba (21.422487° N, 39.826206° E).
- Calendrier hégirien : calendrier islamique civil tabulaire (approximatif, peut différer d'un jour selon la vision locale).
- Invocations : Coran (sourate/verset) et hadiths sahihs (Bukhari, Muslim, Abu Dawud, Tirmidhi) avec numéros de référence ; aucune invocation inventée.
- Adhan : 15 récitations (`Adhan mp3/azan1.mp3` à `azan15.mp3`) avec écoute préalable et cache hors ligne permanent (`quran-adhan-audio`). Touchez une prière pour régler séparément **صوت واهتزاز**, **اهتزاز فقط** ou **صامت**, et choisir parmi les 15 morceaux. Les nouvelles installations démarrent avec l'adhan 1 pour الفجر, l'adhan 15 pour العشاء et les autres prières silencieuses; les préférences déjà enregistrées sont conservées.

## Utilisation
Ouvrir index.html via un serveur web / GitHub Pages, puis "Ajouter à l'écran d'accueil".

## Installation Android
Après le téléchargement, ouvrir le fichier APK depuis la notification de téléchargement ou le dossier Downloads du téléphone, puis confirmer l'installation. Ouvrir l'URL APK dans Google/Chrome ne lance pas l'installation.

L'APK est une Trusted Web Activity. Pour qu'elle s'ouvre en plein écran sans barre d'adresse Chrome, Android doit trouver les Digital Asset Links à la racine du domaine. Le fichier est publié ici : `https://elhex-pixel.github.io/.well-known/assetlinks.json` (dépôt GitHub Pages `ELhex-pixel/ELhex-pixel.github.io`). Si l'APK est signé avec une nouvelle clé, il faut aussi mettre à jour l'empreinte dans ce fichier.
