# Programme Coran (PWA)

Application web installable (PWA) pour le suivi du Coran (Warsh) :
- 3 mushafs au choix (الأصبهاني / التجويد الملون / الشاطبية)
- Suivi تلاوة / حفظ / مراجعة قريبة / مراجعة بعيدة
- Cartes automatiques "وردك الآن", générées selon les objectifs quotidiens
- Quiz (révision + informations islamiques)
- Fonctionne hors ligne après la première visite; les pages du mushaf doivent être téléchargées dans les paramètres
- Détecte les nouvelles versions en ligne et affiche un bouton « تحديث التطبيق » pour recharger l'application

## Utilisation
Ouvrir index.html via un serveur web / GitHub Pages, puis "Ajouter à l'écran d'accueil".

## Installation Android
Après le téléchargement, ouvrir le fichier APK depuis la notification de téléchargement ou le dossier Downloads du téléphone, puis confirmer l'installation. Ouvrir l'URL APK dans Google/Chrome ne lance pas l'installation.

L'APK est une Trusted Web Activity. Pour qu'elle s'ouvre en plein écran sans barre d'adresse Chrome, Android doit trouver les Digital Asset Links à la racine du domaine. Le fichier est publié ici : `https://elhex-pixel.github.io/.well-known/assetlinks.json` (dépôt GitHub Pages `ELhex-pixel/ELhex-pixel.github.io`). Si l'APK est signé avec une nouvelle clé, il faut aussi mettre à jour l'empreinte dans ce fichier.
