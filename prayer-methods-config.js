/* ==========================================================================
   prayer-methods-config.js — CONFIGURATION UNIQUE des méthodes de prière
   --------------------------------------------------------------------------
   Pour corriger une méthode, un angle ou l'association d'un pays, modifier
   UNIQUEMENT ce fichier (aucune ville ni aucun pays n'est codé en dur ailleurs).
   - Les calculs sont effectués par la bibliothèque `adhan` (vendor/adhan.umd.min.js).
   - Le code pays ISO 3166-1 alpha-2 est obtenu hors ligne depuis le GPS par
     `@rapideditor/country-coder` (vendor/country-coder.iife.min.js).
   ========================================================================== */
window.PRAYER_METHODS_CONFIG = (function (adhan) {
  'use strict';

  /* Dépression solaire au coucher (réfraction + rayon solaire) : aligne Maghrib
     sur la référence UOIF / AlAdhan (0,95°). Ne pas modifier sans vérification. */
  const MAGHRIB_ANGLE = 0.95;

  /* Définition des méthodes : soit `factory` (méthode native de adhan),
     soit `angles: [fajr°, isha°]` pour les méthodes à angles personnalisés. */
  const METHODS = {
    UOIF:         { label: 'UOIF (12° / 12°)',              source: 'اتحاد المنظمات الإسلامية في فرنسا (12° / 12°)', angles: [12, 12] },
    ALGERIA:      { label: 'الجزائر (18° / 17°)',           source: 'وزارة الشؤون الدينية الجزائرية (18° / 17°)', angles: [18, 17] },
    TUNISIA:      { label: 'تونس (18° / 18°)',              source: 'المفتيّة التونسية (18° / 18°)', angles: [18, 18] },
    MOROCCO:      { label: 'المغرب (19° / 17°)',            source: 'وزارة الأوقاف والشؤون الإسلامية بالمغرب (19° / 17°)', angles: [19, 17] },
    UMM_AL_QURA:  { label: 'أم القرى',                     source: 'جامعة أم القرى بمكة (18.5° / 90 دقيقة)', factory: 'UmmAlQura' },
    EGYPTIAN:     { label: 'الهيئة المصرية',                source: 'الهيئة المصرية العامة للمساحة (19.5° / 17.5°)', factory: 'Egyptian' },
    DUBAI:        { label: 'دبي',                          source: 'دائرة الشؤون الإسلامية بدبي (18.2° / 18.2°)', factory: 'Dubai' },
    QATAR:        { label: 'قطر',                          source: 'وزارة الأوقاف القطرية (18° / 90 دقيقة)', factory: 'Qatar' },
    KUWAIT:       { label: 'الكويت',                       source: 'وزارة الأوقاف الكويتية (18° / 17.5°)', factory: 'Kuwait' },
    TURKEY:       { label: 'تركيا (ديانت)',                source: 'رئاسة الشؤون الدينية التركية (18° / 17°)', factory: 'Turkey' },
    TEHRAN:       { label: 'طهران',                        source: 'معهد الجيوفيزياء بجامعة طهران (17.7° / 14°)', factory: 'Tehran' },
    KARACHI:      { label: 'جامعة كراتشي',                 source: 'جامعة العلوم الإسلامية بكراتشي (18° / 18°)', factory: 'Karachi' },
    NORTH_AMERICA:{ label: 'أمريكا الشمالية (ISNA)',       source: 'الجمعية الإسلامية بأمريكا الشمالية (15° / 15°)', factory: 'NorthAmerica' },
    SINGAPORE:    { label: 'سنغافورة',                     source: 'مجلس الشؤون الإسلامية بسنغافورة (20° / 18°)', factory: 'Singapore' },
    MWL:          { label: 'رابطة العالم الإسلامي',        source: 'رابطة العالم الإسلامي (18° / 17°)', factory: 'MuslimWorldLeague' }
  };

  /* Anciennes clés conservées pour ne pas casser les réglages déjà enregistrés */
  const ALIASES = {
    MAKKAH: 'UMM_AL_QURA',
    EGYPT: 'EGYPTIAN',
    ISNA: 'NORTH_AMERICA',
    CUSTOM: 'MWL'
  };

  /* Table unique pays ISO 3166-1 alpha-2 -> méthode.
     Tout pays absent utilise DEFAULT_METHOD (MuslimWorldLeague). */
  const COUNTRY_METHODS = {
    FR: 'UOIF',          // 12° / 12°
    DZ: 'ALGERIA',       // 18° / 17°
    TN: 'TUNISIA',       // 18° / 18°
    MA: 'MOROCCO',       // 19° / 17°
    SA: 'UMM_AL_QURA',
    EG: 'EGYPTIAN',
    AE: 'DUBAI',
    QA: 'QATAR',
    KW: 'KUWAIT',
    TR: 'TURKEY',
    IR: 'TEHRAN',
    PK: 'KARACHI',
    US: 'NORTH_AMERICA',
    CA: 'NORTH_AMERICA',
    SG: 'SINGAPORE'
  };
  const DEFAULT_METHOD = 'MWL';

  function resolveMethod(key) {
    const k = ALIASES[key] || key;
    return Object.prototype.hasOwnProperty.call(METHODS, k) ? k : DEFAULT_METHOD;
  }
  function methodForCountry(countryCode) {
    const code = typeof countryCode === 'string' ? countryCode.trim().toUpperCase() : '';
    return COUNTRY_METHODS[code] || DEFAULT_METHOD;
  }
  function createParams(key, opts) {
    const o = opts || {};
    const k = resolveMethod(key);
    const def = METHODS[k];
    const p = def.factory
      ? adhan.CalculationMethod[def.factory]()
      : new adhan.CalculationParameters(k, def.angles[0], def.angles[1]);
    if (!p.maghribAngle) p.maghribAngle = MAGHRIB_ANGLE;
    // Hautes latitudes : règle de l'angle crépusculaire (portion de nuit = angle/60),
    // alignée sur AlAdhan/UOIF. La règle « recommandée » d'adhan (septième de la nuit
    // au-delà de 48°) décalait Fajr/Isha d'été à Paris de ~27 min (vérifié v94 :
    // Paris 21/06/2026 UOIF 04:13/23:32 en TwilightAngle, comme AlAdhan méthode 12).
    p.highLatitudeRule = adhan.HighLatitudeRule.TwilightAngle;
    p.polarCircleResolution = adhan.PolarCircleResolution.AqrabBalad;
    p.rounding = adhan.Rounding.Nearest;
    p.madhab = o.asr === 'hanafi' ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;
    const a = o.adjust || {};
    p.adjustments = {
      fajr: a.fajr || 0, sunrise: a.sunrise || 0, dhuhr: a.dhuhr || 0,
      asr: a.asr || 0, maghrib: a.maghrib || 0, isha: a.isha || 0
    };
    return p;
  }

  return {
    METHODS, ALIASES, COUNTRY_METHODS, DEFAULT_METHOD, MAGHRIB_ANGLE,
    resolveMethod, methodForCountry, createParams
  };
})(window.adhan);
