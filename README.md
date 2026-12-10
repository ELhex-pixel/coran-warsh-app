# Programme Coran (PWA)

Application web installable (PWA) pour le suivi du Coran (Warsh) :
- 3 mushafs au choix (الأصبهاني / التجويد الملون / الشاطبية)
- Suivi تلاوة / حفظ / مراجعة قريبة / مراجعة بعيدة
- Cartes automatiques "وردك الآن", générées selon les objectifs quotidiens
- Quiz (révision + informations islamiques)
- Fonctionne hors ligne après la première visite; les pages du mushaf doivent être téléchargées dans les paramètres

## Utilisation
Ouvrir index.html via un serveur web / GitHub Pages, puis "Ajouter à l'écran d'accueil".

## Installation Android
Après le téléchargement, ouvrir le fichier APK depuis la notification de téléchargement ou le dossier Downloads du téléphone, puis confirmer l'installation. Ouvrir l'URL APK dans Google/Chrome ne lance pas l'installation.

L'APK est une Trusted Web Activity. Pour qu'elle s'ouvre en plein écran sans barre d'adresse Chrome, Android doit trouver les Digital Asset Links à la racine du domaine, à `https://elhex-pixel.github.io/.well-known/assetlinks.json`. Sur GitHub Pages de type projet, le fichier `.well-known/assetlinks.json` de ce dépôt est servi sous `/coran-warsh-app/` et ne satisfait pas cette vérification. Il faut publier le même fichier dans le dépôt GitHub Pages racine (`ELhex-pixel.github.io`) ou utiliser un domaine personnalisé et y héberger le fichier.
