# تقرير ملفات الصوت / Audio association report

- أذكار الصباح والمساء + الأدعية: مطابقة نصية صارمة مع رقم الحصن في المصدر، دون أي تخمين.
- الاستماع المتواصل: ملفان من archive.org (فارس عباد، audio/mpeg + CORS).
- الرقية: 3 ملفات أصلية فقط (الغامدي، القطامي، الدوسري) منقولة كما هي إلى `audio/ruqya/` في المستودع، بعناوينها الموثقة من ملاحظات إصدار `ruqyah-backup-20261217` وبالتحقق من sha256، دون إسناد أي ملف إلى نص بعينه.

## Matched
- adhkar: 78
- dua: 6
- continuous: 2
- ruqya: 3 (v92 : الغامدي، القطامي، الدوسري — originaux hébergés dans le dépôt, audio/ruqya/)

## Missing / unverified
- `r-735-5403` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-735-5404` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-735-5405` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-735-5406` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-735-5407` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-735-5408` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-735-5409` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-735-5410` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-735-5411` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-1727-2185` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-1727-2186` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-1727-2191-47` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-1727-2191-49` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-1727-2194` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-1727-2203-67` (ruqya): release contains full recitations only; no per-text audio mapping
- `r-1727-2203-68` (ruqya): release contains full recitations only; no per-text audio mapping
- `g-195` (adhkar/general): no verified text+number match in upstream sources
- `d-74` (dua): no verified text+number match in upstream sources
- `d-2-201` (dua): no verified text+number match in upstream sources
- `d-20-114` (dua): no verified text+number match in upstream sources
- `d-20-25-28` (dua): no verified text+number match in upstream sources
- `d-14-40` (dua): no verified text+number match in upstream sources
- `d-3-147` (dua): no verified text+number match in upstream sources
- `d-3-8` (dua): no verified text+number match in upstream sources

## Link checks
- checked: 82
- ok: 82
- failed: 0
- rechecked v89 (Range bytes=0-1023) : 82/82 URLs répondent 206 ; hisnmuslim.com et raw.githubusercontent.com envoient Access-Control-Allow-Origin: * ; les releases GitHub (continu + ruqya) sont opaques (pas de CORS) et ne sont plus mises en cache par le service worker
- v92 ruqya locale : 3 fichiers originaux vérifiés par taille + sha256 contre la release source, servis même origine (audio/mpeg)
