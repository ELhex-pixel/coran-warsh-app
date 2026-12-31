const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = f => fs.readFileSync(require.resolve('../' + f), 'utf8');

test('v130 audit: versions synchronisees (update loop fix)', () => {
  const v = JSON.parse(read('version.json')).version;
  assert.ok(read('sw.js').includes(`const CACHE_NAME = '${v}'`));
  assert.ok(read('js/app-core.js').includes(`const APP_BUILD='${v}'`));
  assert.ok(!read('js/content.js').includes("appVersion: 'quran-program-"));
});

test('v130 audit: reset, quiz edges, game distractors, reciter listKey', () => {
  const core = read('js/app-core.js');
  assert.ok(core.includes('nxNormalizeState(state)'));
  assert.ok(core.includes("type==='next' && p<604"));
  const game = read('js/game.js');
  assert.ok(game.includes('usedIdx'));
  assert.ok(game.includes('if(nxGamePlay !== P) return;'));
  assert.ok(read('js/reciters.js').includes('nxPlaySurah(nxQCur.idx, nb.next, nxQCur.listKey)'));
});

test('v130 audit: i18n religious skip + sw precache icons css + cdn cache', () => {
  const i18n = read('js/i18n.js');
  for (const s of ['.nx-unknown-text', '.nx-dua-fold p', '.nx-game-quiz-source', '.nx-fav-title', '#quizFeedback'])
    assert.ok(i18n.includes(s), s);
  const sw = read('sw.js');
  assert.ok(sw.includes("'./icons/islamicons.css'"));
  assert.ok(sw.includes("url.hostname === 'cdn.mp3quran.net'"));
});
