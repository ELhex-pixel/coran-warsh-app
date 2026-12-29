const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const QuranInteraction = require('../interaction-logic.js');
const {
  angularDifference,
  buildTodayPlan,
  compassHeadingFromEvent,
  doubleTapScale,
  pageFromSwipe,
  pinchScale,
  shouldNotifyAppUpdate,
  sectionForTab,
  updateAlignmentHysteresis,
  qiblaArcProgress,
  updateHeroQiblaHysteresis,
  compassNeedsCalibration
} = require('../interaction-logic.js');

/* v101 : le code est découpé en modules js/* chargés dans cet ordre par
   index.html (scripts classiques). Les tests lisent la concaténation des
   modules = l'ancien app-new.js, et la page = index.html + js/app-core.js
   (ancien script inline). */
const APP_MODULES = ['js/core.js','js/prayer.js','js/content.js','js/game.js','js/home.js','js/reciters.js','js/readers.js','js/reader-image.js','js/screens.js'];
function readAppSource(){
  return APP_MODULES.map(f=>fs.readFileSync(require.resolve('../'+f),'utf8')).join('\n').replace(/\r\n/g,'\n');
}
function readPageSource(){
  const html = fs.readFileSync(require.resolve('../index.html'),'utf8');
  const core = fs.readFileSync(require.resolve('../js/app-core.js'),'utf8');
  return (html+'\n'+core).replace(/\r\n/g,'\n');
}

function loadPrayerContext(){
  const context = {
    window:{ QuranInteraction },
    document:{
      addEventListener(){},
      getElementById(){ return { addEventListener(){} }; }
    },
    console,
    n:(v)=>String(v),
    setInterval,
    setTimeout,
    clearTimeout,
    clearInterval
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(require.resolve('../vendor/adhan.umd.min.js'), 'utf8'), context);
  context.window.adhan = context.adhan;
  vm.runInContext(fs.readFileSync(require.resolve('../vendor/country-coder.iife.min.js'), 'utf8'), context);
  context.window.countryCoder = context.countryCoder;
  const config = fs.readFileSync(require.resolve('../prayer-methods-config.js'), 'utf8');
  vm.runInContext(config, context);
  const source = readAppSource();
  vm.runInContext(`${source}
globalThis.__normalizePrayerState=nxNormalizeState;
globalThis.__parseMosques=nxParseMosques;
globalThis.__overpassQuery=nxOverpassQuery;
globalThis.__calcCoords=nxCalcCoords;
globalThis.__effectiveMethod=nxEffectiveMethod;
globalThis.__calcPrayers=nxCalcPrayers;
globalThis.__placeLabel=nxPlaceLabel;
globalThis.__heroPeriod=nxHeroPeriod;
globalThis.__heroPalette=nxHeroPalette;
globalThis.__heroGradient=nxHeroGradientCss;
globalThis.__heroMood=nxHeroMood;
globalThis.__remainText=nxRemainText;
globalThis.__nextPrayerSec=nxNextPrayerSec;
globalThis.__time12=nxTime12;\nglobalThis.__preciseLocate=nxPreciseLocate;\nglobalThis.__parseReverse=nxParseReverseGeocode;\nglobalThis.__gpsStatus=nxGpsStatusText;\nglobalThis.__targetTz=nxTargetTimeZone;\nglobalThis.__journeyData=nxJourneyData;\nglobalThis.__journeyStreak=nxJourneyStreak;\nglobalThis.__journeyBadges=NX_JOURNEY_BADGES;globalThis.__gameJuzPages=nxGameJuzPages;globalThis.__gameChallenge=nxGameChallenge;globalThis.__gameWords=nxGameWords;globalThis.__gameNormWord=nxGameNormWord;globalThis.__gameAward=nxGameAward;globalThis.__gameClaimChest=nxGameClaimChest;globalThis.__gameChestValue=nxGameChestValue;globalThis.__gameQuestDone=nxGameQuestDone;globalThis.__gameNormalize=nxGameNormalize;globalThis.__gameRepeatStep=nxGameRepeatStep;globalThis.__gameAyaSegment=nxGameAyaSegment;globalThis.__gameClampSel=nxGameClampSel;globalThis.__gameRateNext=nxGameRateNext;globalThis.__gameNormalizeRepeat=nxGameNormalizeRepeat;globalThis.__gameNormalizeRate=nxGameNormalizeRate;globalThis.__gameBadges=NX_GAME_BADGES;globalThis.__gameBadgeStats=nxGameBadgeStats;globalThis.__gameBadgesEval=nxGameBadgesEval;globalThis.__gameBadgesInitSilent=nxGameBadgesInitSilent;globalThis.__gameBadgesCollect=nxGameBadgesCollect;globalThis.__gameNextBadge=nxGameNextBadge;globalThis.__gamePraise=nxGamePraise;globalThis.__gameBadgesSync=nxGameBadgesSync;globalThis.__quizIndex=nxGameQuizIndex;globalThis.__quizAnswer=nxGameQuizAnswer;globalThis.__quizDone=nxGameQuizDone;globalThis.__quizPool=nxGameQuizPool;globalThis.__quizOfDay=nxGameQuizOfDay;globalThis.__statsBestStreak=nxStatsBestStreak;globalThis.__statsHeatmap=nxStatsHeatmap;globalThis.__statsHifzByWeek=nxStatsHifzByWeek;globalThis.__offlineCat=nxOfflineCatForCache;globalThis.__fmtBytes=nxFmtBytes;globalThis.__safeHttps=nxSafeHttpsUrl;globalThis.__todayKey=nxTodayKey;`, context);
  return context;
}
function loadPrayerNormalizer(){
  return loadPrayerContext().__normalizePrayerState;
}

module.exports = { test, assert, fs, vm, QuranInteraction, angularDifference, buildTodayPlan, compassHeadingFromEvent, doubleTapScale, pageFromSwipe, pinchScale, shouldNotifyAppUpdate, sectionForTab, updateAlignmentHysteresis, qiblaArcProgress, updateHeroQiblaHysteresis, compassNeedsCalibration, readAppSource, readPageSource, loadPrayerContext, loadPrayerNormalizer, APP_MODULES };
