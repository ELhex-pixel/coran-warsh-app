(function(root, factory){
  const api = factory();
  if(typeof module === 'object' && module.exports) module.exports = api;
  else root.QuranInteraction = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function(){
  const PRAYER_KEYS = ['fajr','sunrise','dhuhr','asr','maghrib','isha'];
  const NEW_INSTALL_MODES = {
    fajr:'audio', sunrise:'silent', dhuhr:'silent', asr:'silent', maghrib:'silent', isha:'audio'
  };
  const LEGACY_MODES = {
    fajr:'audio', sunrise:'vibrate', dhuhr:'audio', asr:'audio', maghrib:'audio', isha:'audio'
  };
  const NEW_INSTALL_TRACKS = { fajr:1, isha:15 };

  function normalizePrayerPreferences(saved, useNewInstallDefaults){
    const defaults = useNewInstallDefaults ? NEW_INSTALL_MODES : LEGACY_MODES;
    const modes = {};
    const adhans = useNewInstallDefaults ? Object.assign({}, NEW_INSTALL_TRACKS) : {};
    for(const key of PRAYER_KEYS){
      const mode = saved && saved.modes && saved.modes[key];
      modes[key] = ['audio','vibrate','silent'].includes(mode) ? mode : defaults[key];
      const track = saved && saved.adhans && saved.adhans[key];
      if(track !== undefined && track !== null && track !== '' && track !== 'default'){
        const number = Number(track);
        if(Number.isFinite(number) && number >= 0 && number <= 15) adhans[key] = Math.floor(number);
      }
    }
    return { modes, adhans };
  }

  function angularDifference(first, second){
    const delta = ((first - second + 540) % 360) - 180;
    return Math.abs(delta);
  }

  function compassHeadingFromEvent(event){
    if(!event || typeof event !== 'object') return null;
    if(Number.isFinite(event.webkitCompassHeading)){
      return ((event.webkitCompassHeading % 360) + 360) % 360;
    }
    if(event.absolute === true && Number.isFinite(event.alpha)){
      return ((360 - event.alpha) % 360 + 360) % 360;
    }
    return null;
  }

  function updateAlignmentHysteresis(armed, difference){
    const aligned = difference < 3;
    const rearmed = difference > 8 ? true : armed;
    return {
      aligned,
      armed: aligned && rearmed ? false : rearmed,
      shouldVibrate: aligned && rearmed
    };
  }

  function pageFromSwipe(page, deltaX, scale, threshold){
    if(scale > 1.01 || Math.abs(deltaX) < (threshold || 48)) return null;
    return Math.max(1, Math.min(604, page + (deltaX < 0 ? 1 : -1)));
  }

  function pinchScale(startScale, startDistance, currentDistance){
    if(startDistance <= 0) return startScale;
    return Math.max(1, Math.min(4, startScale * currentDistance / startDistance));
  }

  function doubleTapScale(scale){
    return scale > 1.01 ? 1 : 2;
  }

  function shouldNotifyAppUpdate(lastNotifiedVersion, currentVersion){
    return !!currentVersion && currentVersion !== lastNotifiedVersion;
  }

  return { normalizePrayerPreferences, angularDifference, compassHeadingFromEvent, updateAlignmentHysteresis, pageFromSwipe, pinchScale, doubleTapScale, shouldNotifyAppUpdate };
});
