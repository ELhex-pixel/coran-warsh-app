const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const QuranInteraction = require('../interaction-logic.js');
const {
  angularDifference,
  compassHeadingFromEvent,
  doubleTapScale,
  pageFromSwipe,
  pinchScale,
  shouldNotifyAppUpdate,
  updateAlignmentHysteresis
} = require('../interaction-logic.js');

function loadPrayerNormalizer(){
  const context = {
    window:{ QuranInteraction },
    document:{
      addEventListener(){},
      getElementById(){ return { addEventListener(){} }; }
    },
    console,
    setInterval,
    setTimeout
  };
  vm.createContext(context);
  const source = fs.readFileSync(require.resolve('../app-new.js'), 'utf8');
  vm.runInContext(`${source}\nglobalThis.__normalizePrayerState=nxNormalizeState;`, context);
  return context.__normalizePrayerState;
}

test('new installs use the requested per-prayer Adhan defaults', () => {
  const state = {};
  loadPrayerNormalizer()(state);
  const preferences = state.nx;
  assert.equal(preferences.modes.fajr, 'audio');
  assert.equal(preferences.adhans.fajr, 1);
  assert.equal(preferences.modes.isha, 'audio');
  assert.equal(preferences.adhans.isha, 15);
  for(const prayer of ['sunrise','dhuhr','asr','maghrib']){
    assert.equal(preferences.modes[prayer], 'silent');
  }
  assert.equal(preferences.alerts.fajr, true);
});

test('saved Adhan modes and tracks override defaults while legacy settings remain intact', () => {
  const state = { nx:{
    modes: { fajr:'vibrate', isha:'silent' },
    adhans: { fajr:7, isha:0 },
    alerts: { fajr:true },
    qiblaVibrate:true
  }};
  loadPrayerNormalizer()(state);
  const saved = state.nx;
  assert.equal(saved.modes.fajr, 'vibrate');
  assert.equal(saved.adhans.fajr, 7);
  assert.equal(saved.modes.isha, 'silent');
  assert.equal(saved.adhans.isha, 0);
  assert.equal(saved.modes.dhuhr, 'audio');
  assert.equal(saved.qiblaVibrate, true);
  assert.deepEqual(saved.adhans, { fajr:7, isha:0 });
});

test('Qibla angle comparison handles north and wraparound', () => {
  assert.equal(angularDifference(359, 1), 2);
  assert.equal(angularDifference(1, 359), 2);
  assert.equal(angularDifference(180, 0), 180);
});

test('Qibla compass heading normalizes iOS and absolute orientation readings', () => {
  assert.equal(compassHeadingFromEvent({ webkitCompassHeading: 361, alpha: 12, absolute: true }), 1);
  assert.equal(compassHeadingFromEvent({ alpha: 90, absolute: true }), 270);
  assert.equal(compassHeadingFromEvent({ alpha: 0, absolute: false }), null);
  assert.equal(compassHeadingFromEvent(null), null);
});

test('Qibla haptics fire once until alignment moves beyond the re-arm threshold', () => {
  const first = updateAlignmentHysteresis(true, 2.9);
  assert.deepEqual(first, { aligned:true, armed:false, shouldVibrate:true });
  assert.deepEqual(updateAlignmentHysteresis(first.armed, 0), {
    aligned:true, armed:false, shouldVibrate:false
  });
  const notRearmed = updateAlignmentHysteresis(first.armed, 8);
  assert.deepEqual(notRearmed, { aligned:false, armed:false, shouldVibrate:false });
  assert.deepEqual(updateAlignmentHysteresis(notRearmed.armed, 8.1), {
    aligned:false, armed:true, shouldVibrate:false
  });
  assert.equal(updateAlignmentHysteresis(true, 3).shouldVibrate, false);
});

test('Mushaf swipe changes pages only when unzoomed and respects page bounds', () => {
  assert.equal(pageFromSwipe(40, -60, 1), 41);
  assert.equal(pageFromSwipe(40, 60, 1), 39);
  assert.equal(pageFromSwipe(40, -60, 1.5), null);
  assert.equal(pageFromSwipe(40, 20, 1), null);
  assert.equal(pageFromSwipe(1, 60, 1), 1);
  assert.equal(pageFromSwipe(604, -60, 1), 604);
});

test('Mushaf pinch and double tap zoom stay within the supported scale range', () => {
  assert.equal(pinchScale(1, 100, 200), 2);
  assert.equal(pinchScale(3, 100, 200), 4);
  assert.equal(pinchScale(2, 100, 20), 1);
  assert.equal(pinchScale(2, 0, 20), 2);
  assert.equal(doubleTapScale(1), 2);
  assert.equal(doubleTapScale(2), 1);
});

test('app update notification appears only once for each deployed version', () => {
  assert.equal(shouldNotifyAppUpdate('', 'deploy-1'), true);
  assert.equal(shouldNotifyAppUpdate('deploy-1', 'deploy-1'), false);
  assert.equal(shouldNotifyAppUpdate('deploy-1', 'deploy-2'), true);
  assert.equal(shouldNotifyAppUpdate('deploy-1', ''), false);
});
