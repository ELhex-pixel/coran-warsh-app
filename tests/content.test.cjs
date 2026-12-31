/* Tests المحتوى : أذكار, أدعية, رقية, quiz, بث (v101 : rangés par domaine, assertions inchangées). */
const { test, assert, fs, vm, QuranInteraction, angularDifference, buildTodayPlan, compassHeadingFromEvent, doubleTapScale, pageFromSwipe, pinchScale, shouldNotifyAppUpdate, sectionForTab, updateAlignmentHysteresis, qiblaArcProgress, updateHeroQiblaHysteresis, compassNeedsCalibration, readAppSource, readPageSource, loadPrayerContext, loadPrayerNormalizer } = require('./helpers.cjs');

test('Quran and hadith quiz questions include their sourced Arabic passages', () => {
  const html = readPageSource();
  const bankMatch = html.match(/const GENERAL_QUIZ = (\[[\s\S]*?\n\]);/);
  assert.ok(bankMatch, 'general quiz question bank should exist');
  const questions = vm.runInNewContext(bankMatch[1]);
  const textQuestions = questions.filter(question =>
    ['ayahs','stories','hadith'].includes(question.topic)
  );
  assert.ok(textQuestions.length > 0);
  assert.ok(textQuestions.every(question =>
    typeof question.passage === 'string' && question.passage.length > 0 &&
    typeof question.sourceUrl === 'string' && question.sourceUrl.startsWith('https://')
  ));
  assert.ok(questions.every(question =>
    typeof question.source === 'string' && question.source.length > 0 &&
    typeof question.sourceUrl === 'string' && question.sourceUrl.startsWith('https://') &&
    !/[A-Za-z]/.test(question.q + question.explanation + (question.passage || ''))
  ));
  assert.ok(questions.length >= 30, 'expected an enriched general quiz bank');
  assert.ok(questions.filter(question => question.topic === 'hadith').length >= 10);
  assert.ok(questions.filter(question => question.topic === 'stories').length >= 6);
  assert.ok(questions.filter(question => question.topic === 'surahs').length >= 7);
});

test('quiz quotes Quran passages and introduces hadith passages as prophetic speech', () => {
  const html = readPageSource();
  const rendererMatch = html.match(/function renderQuizQuestion\(\)\{([\s\S]*?)\n\}\s*function answerQuiz/);
  assert.ok(rendererMatch, 'quiz question renderer should exist');
  const elements = {
    quizProgress:{},
    quizScore:{},
    quizPassage:{},
    quizQuestion:{},
    quizImageWrap:{style:{}},
    quizImg:{removeAttribute(){}},
    quizOptions:{appendChild(){}},
    quizFeedback:{style:{}},
    quizNextBtn:{style:{}}
  };
  const context = {
    quizState:{questions:[{topic:'hadith',q:'ما معنى الحديث؟',passage:'نص الحديث',options:['أ'],answer:'أ'}],index:0,score:0},
    document:{
      getElementById(id){ return elements[id]; },
      createElement(){ return {}; }
    }
  };
  vm.createContext(context);
  vm.runInContext(`function renderQuizQuestion(){${rendererMatch[1]}\n}\nglobalThis.renderQuizQuestion=renderQuizQuestion;`, context);
  context.renderQuizQuestion();
  assert.equal(elements.quizPassage.textContent, 'قال رسول الله صلى الله عليه وسلم: «نص الحديث»');
  assert.equal(elements.quizPassage.hidden, false);
  assert.equal(elements.quizQuestion.textContent, 'ما معنى الحديث؟');

  context.quizState.questions[0] = {
    topic:'ayahs',q:'ما معنى الآية؟',passage:'نص الآية',options:['أ'],answer:'أ'
  };
  context.renderQuizQuestion();
  assert.equal(elements.quizPassage.textContent, '«نص الآية»');

  context.quizState.questions[0].passage = '';
  context.renderQuizQuestion();
  assert.equal(elements.quizPassage.hidden, true);
});

test('dalail content JSON (v84) is sourced, verified, offline and carries repetition counters', () => {
  const app = readAppSource();
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const content = JSON.parse(fs.readFileSync(require.resolve('../content/data/content_v84.json'), 'utf8'));
  assert.equal(content.version, 84);
  assert.equal(content.source, 'dalail');
  assert.deepEqual(content.verification.quotes, { checked: 116, matched: 116, verbatim: 114 });
  assert.equal(content.verification.hadiths.phrases, 102);
  assert.equal(content.verification.hadiths.items, 123);
  const sections = content.sections;
  assert.deepEqual(sections.adhkar.categories.map(c => c.key), ['morning', 'evening', 'general']);
  assert.deepEqual(sections.adhkar.categories.map(c => c.label), ['أذكار الصباح', 'أذكار المساء', 'أذكار عامة']);
  assert.deepEqual(sections.adhkar.categories.map(c => c.items.length), [22, 20, 37]);
  const otherCounts = { dua: 13, ruqya: 16, friday: 13, revelation: 10, benefits: 13 };
  for (const [view, len] of Object.entries(otherCounts)) assert.equal(sections[view].length, len, view + ' count');
  const adhkar = sections.adhkar.categories.flatMap(c => c.items);
  const all = [...adhkar, ...Object.keys(otherCounts).flatMap(v => sections[v])];
  const ids = new Set(all.map(it => it.id));
  assert.equal(ids.size, all.length, 'ids must be unique');
  for (const it of all) {
    assert.ok(it.id && it.ref, 'id and ref required');
    assert.match(it.text, /[\u0600-\u06FF]/, `${it.id} Arabic text`);
    assert.doesNotMatch(it.text, /[A-Za-z]/, `${it.id} no Latin characters`);
    assert.ok(it.book && it.page, `${it.id} keeps book and page`);
    assert.equal(typeof it.author, 'string');
    assert.equal(typeof it.volume, 'string');
    assert.match(it.sourceUrl, /^https:\/\/(chat\.dalail\.ai\/library\/sh\/\d+\/page\/\d+\?page_id=\d+|chat\.dalail\.ai\/mushaf\/page\/\d+)$/, `${it.id} verified source URL`);
    if (it.book === 'القرآن الكريم') {
      assert.equal(it.hukm, '', `${it.id} Quran verse has no hadith grade`);
    } else {
      assert.ok(['صحيح', 'حسن', 'حسن صحيح', 'جيد'].includes(it.hukm), `${it.id} hukm`);
      assert.ok(it.hukmSrc && it.hukmSrc.length > 3, `${it.id} hukm source`);
      assert.ok(it.author && it.death, `${it.id} author and death`);
    }
    if (['حصن المسلم من أذكار الكتاب والسنة', 'رياض الصالحين - ت الفحل', 'لباب النقول'].includes(it.book)) {
      assert.equal(it.volume, '', `${it.id} volume stays empty when Dalail has no volume`);
      assert.match(it.ref, / ص /, `${it.id} page reference`);
    } else if (it.book !== 'القرآن الكريم') {
      assert.match(it.volume, /^\d+$/, `${it.id} volume`);
    }
  }
  assert.ok(all.some(it => Array.isArray(it.tz) && it.tz.length), 'lookup_hadith takhrij present');
  assert.ok(all.some(it => it.tzEd), 'edition footnote grades present');
  assert.ok(adhkar.every(it => Number.isInteger(it.rep) && it.rep >= 1));
  assert.ok(adhkar.every(it => ['أذكار الصباح', 'أذكار المساء', 'أذكار عامة'].includes(it.cat)));
  const repeated = adhkar.filter(it => it.rep > 1);
  assert.ok(repeated.length >= 20, 'repetition counters required');
  assert.ok(repeated.every(it => it.repLabel), 'repeated adhkar carry a label');
  assert.equal(adhkar.find(it => it.id === 'm-83').rep, 7);
  assert.equal(adhkar.find(it => it.id === 'm-93').rep, 100);
  assert.equal(content.excludedWeak.length, 5, 'weak texts excluded');
  assert.equal(content.unknownJudgment.length, 18, 'unknown judgments listed');
  for (const x of [...content.excludedWeak, ...content.unknownJudgment]) {
    assert.ok(!ids.has(x.id), `${x.id} must not be rendered as a regular item`);
    assert.ok(x.ref && x.reason, `${x.id} documented`);
    assert.ok(['adhkar', 'dua', 'ruqya', 'friday', 'revelation', 'benefits'].includes(x.section), `${x.id} section`);
  }
  assert.match(app, /const NX_CONTENT_URL = 'content\/data\/content_v84\.json';/);
  assert.match(app, /const NX_ADHKAR_CATS = \['morning','evening','general'\];/);
  assert.match(app, /function nxLoadContent\(\)/);
  assert.match(app, /function nxAdhkarCat\(key\)/);
  assert.match(app, /function nxAdhkarTap\(id\)/);
  assert.match(app, /function nxAdhkarReset\(id\)/);
  assert.match(app, /function nxContentNotesBox\(view\)/);
  assert.match(app, /class="nx-dua-hukm"/);
  assert.match(app, /class="nx-dua-note"/);
  assert.match(app, /class="nx-adhkar-count/);
  assert.match(app, /class="nx-unknown-box"/);
  assert.match(app, /nx-dua-source[^>]*href="\$\{nxEsc\(nxSafeHttpsUrl\(it\.sourceUrl\)\)\}"/); // v100 : URL https validée + échappée
  assert.doesNotMatch(app, /const NX_ADHKAR_CORE|const NX_DUAS|const NX_RUQYA|const NX_FRIDAY|const NX_EVENING|const NX_REVELATION|const NX_BENEFITS/);
  const assetsBlock = sw.slice(sw.indexOf('const ASSETS = ['), sw.indexOf('];', sw.indexOf('const ASSETS = [')));
  assert.ok(assetsBlock.includes("'./content/data/content_v84.json'"), 'JSON precached offline');
});

test('live cards link to the requested Makkah and Madinah YouTube streams', () => {
  const app = readAppSource();
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(app.match(/const NX_LIVE = \[[\s\S]*?\n\];/)[0] + '\nthis.NX_LIVE = NX_LIVE;', sandbox);
  const makkah = sandbox.NX_LIVE.find(l => l.key === 'makkah');
  const medina = sandbox.NX_LIVE.find(l => l.key === 'medina');
  assert.equal(makkah.video, 'https://www.youtube.com/@SaudiQuranTv/live');
  assert.equal(medina.video, 'https://www.youtube.com/@SaudiSunnahTv/live');
  assert.match(app, /data-live-play="\$\{l\.key\}"/);
  assert.match(app, /embed\/live_stream\?channel=/);
});

test('evening adhkar categories, revelation causes, Quran benefits and unknown/weak boxes are wired', () => {
  const app = readAppSource();
  const html = readPageSource();
  const content = JSON.parse(fs.readFileSync(require.resolve('../content/data/content_v84.json'), 'utf8'));
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(app.match(/const NX_CONTENT_VIEWS = \[[\s\S]*?\n\];/)[0] + '\nthis.NX_CONTENT_VIEWS = NX_CONTENT_VIEWS;', sandbox);
  const keys = sandbox.NX_CONTENT_VIEWS.map(v => v.key);
  for (const key of ['revelation', 'benefits']) {
    assert.ok(keys.includes(key), `content view ${key} should be registered`);
    assert.match(app, new RegExp(`'${key}'`));
    assert.match(html, new RegExp(`nxGo\\('content',\\{view:'${key}'\\}\\)`));
  }
  for (const removed of ['evening', 'adhkar-general']) {
    assert.ok(!keys.includes(removed), `separate ${removed} view should be removed`);
    assert.doesNotMatch(html, new RegExp(`nxGo\\('content',\\{view:'${removed}'\\}\\)`));
  }
  assert.match(app, /out\.contentView = \['adhkar','dua','ruqya','friday','revelation','benefits','tasbih','live','library'\]/);
  const evening = content.sections.adhkar.categories.find(c => c.key === 'evening');
  assert.equal(evening.label, 'أذكار المساء');
  assert.ok(evening.items.some(it => /أمسينا/.test(it.text)), 'true evening adhkar included');
  for (const view of ['revelation', 'benefits']) {
    const items = content.sections[view];
    assert.ok(items.length >= 10, `${view} entries`);
    for (const it of items) {
      assert.match(it.text, /[\u0600-\u06FF]/, `${view} ${it.id} Arabic`);
      assert.doesNotMatch(it.text, /[A-Za-z]/, `${view} ${it.id} no Latin`);
      assert.ok(it.ref, `${view} ${it.id} ref`);
      assert.match(it.sourceUrl, /^https:\/\/(shamela\.ws\/book\/|chat\.dalail\.ai\/)/, `${view} ${it.id} source`);
    }
  }
  for (const it of content.sections.revelation) {
    assert.equal(it.cat, 'أسباب النزول');
    assert.ok(it.extra && it.extra.length > 20, 'revelation cause should be quoted: ' + it.id);
    assert.match(it.quranUrl, /^https:\/\/chat\.dalail\.ai\/mushaf\/page\/\d+$/);
    assert.match(it.sourceUrl, /^https:\/\/chat\.dalail\.ai\/library\/sh\/\d+\/page\/\d+\?page_id=\d+$/);
    assert.ok(it.hukm && it.hukmSrc, 'revelation item keeps its grade: ' + it.id);
  }
  assert.ok(content.sections.benefits.some(it => it.cat === 'آية' && it.book === 'القرآن الكريم'));
  assert.ok(content.sections.benefits.some(it => it.cat === 'حديث' && it.hukm));
  assert.match(app, /class="nx-dua-extra"/);
  assert.match(app, /nxSafeHttpsUrl\(it\.quranUrl\) \? `<a class="nx-dua-source"/); // v100
  assert.match(app, /it\.cat === 'أسباب النزول' \? 'سبب النزول' : 'شرح'/);
  assert.match(app, /nxContentNotesBox\(view\)/);
  const normalize = loadPrayerNormalizer();
  for (const key of ['revelation', 'benefits']) {
    const state = { nx: { contentView: key } };
    normalize(state);
    assert.equal(state.nx.contentView, key);
  }
  for (const oldKey of ['evening', 'adhkar-general']) {
    const state = { nx: { contentView: oldKey } };
    normalize(state);
    assert.equal(state.nx.contentView, 'adhkar', `${oldKey} should fall back to adhkar`);
  }
  const todayKey = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const state = { nx: { contentView: 'adhkar', adhkarCat: 'evening', adhkarCounts: { 'm-83': 7, 'e-76': 2, 'bad key': 5, 'x-1': -3, 'z-9': 99999, '2000-01-01:m-1': 4, [todayKey + ':m-2']: 3 } } };
  normalize(state);
  assert.equal(state.nx.contentView, 'adhkar');
  assert.equal(state.nx.adhkarCat, 'evening');
  // v100 : compteurs datés — anciennes clés rattachées à aujourd'hui, autres jours purgés
  assert.deepEqual({ ...state.nx.adhkarCounts }, { [todayKey + ':m-83']: 7, [todayKey + ':e-76']: 2, [todayKey + ':z-9']: 1000, [todayKey + ':m-2']: 3 });
  const fallback = { nx: { adhkarCat: 'nope' } };
  normalize(fallback);
  assert.equal(fallback.nx.adhkarCat, 'morning');
  assert.deepEqual({ ...fallback.nx.adhkarCounts }, {});
});

test('own YouTube, TikTok and Instagram channels are linked without tracking parameters (v104)', () => {
  const app = readAppSource();
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(app.match(/const NX_LIVE_ICON = [^\n]+;/)[0] +
    app.match(/const NX_OWN_CHANNELS = \{[\s\S]*?\};/)[0] +
    app.match(/const NX_CHANNEL_ICONS = \{[\s\S]*?\n\};/)[0] +
    app.match(/function nxOwnChannelsHtml\(\)\{[\s\S]*?\n\}/)[0] +
    '\nthis.NX_OWN_CHANNELS = NX_OWN_CHANNELS; this.nxOwnChannelsHtml = nxOwnChannelsHtml;', sandbox);
  assert.equal(sandbox.NX_OWN_CHANNELS.tiktok, 'https://www.tiktok.com/@quran.abdelhafid');
  assert.equal(sandbox.NX_OWN_CHANNELS.youtube, 'https://www.youtube.com/@quran.abdelhafid');
  assert.equal(sandbox.NX_OWN_CHANNELS.instagram, 'https://www.instagram.com/quran.abdelhafid/');
  const html = sandbox.nxOwnChannelsHtml();
  assert.match(html, /قنواتنا/);
  assert.match(html, /href="https:\/\/www\.tiktok\.com\/@quran\.abdelhafid"/);
  assert.match(html, /href="https:\/\/www\.youtube\.com\/@quran\.abdelhafid"/);
  assert.match(html, /href="https:\/\/www\.instagram\.com\/quran\.abdelhafid\/"/);
  assert.doesNotMatch(html, /_t=|_r=/);
  // v119 : petit pied intégré à la carte du direct, plus de carte autonome ni sous-titres
  assert.match(html, /nx-channels-foot/);
  assert.match(html, /@quran\.abdelhafid/);
  assert.doesNotMatch(html, /nx-channels-card|nx-channel-btn|فيديوهات وشورتس|شورتس قرآنية|ريلز قرآنية/);
  const page = readPageSource();
  const liveBand = page.indexOf('id="homeLiveBand"');
  const homeChannels = page.indexOf('id="homeChannels"');
  const progCard = page.indexOf('id="homeProgCard"');
  assert.ok(liveBand > -1 && homeChannels > liveBand && progCard > homeChannels, 'homeChannels intégré dans la carte du direct, avant تقدم الحفظ');
  assert.equal(page.match(/id="homeChannels"/g).length, 1);
  assert.match(app, /nx-live-wrap/);
});

test('general quiz bank is enriched with dalail sources (v66)', () => {
  const html = readPageSource();
  const bankMatch = html.match(/const GENERAL_QUIZ = (\[[\s\S]*?\n\]);/);
  assert.ok(bankMatch, 'general quiz question bank should exist');
  const questions = vm.runInNewContext(bankMatch[1]);
  const count = (topic) => questions.filter(question => question.topic === topic).length;
  assert.equal(questions.length, 84);
  assert.equal(count('surahs'), 20);
  assert.equal(count('ayahs'), 24);
  assert.equal(count('stories'), 16);
  assert.equal(count('hadith'), 24);
  assert.equal(new Set(questions.map(question => question.q)).size, questions.length);
  const dalail = questions.filter(question => question.sourceUrl.startsWith('https://chat.dalail.ai/'));
  assert.ok(dalail.length >= 50, 'at least 50 questions must cite dalail');
  for(const question of questions){
    assert.ok(Array.isArray(question.options) && question.options.length === 4, question.q);
    assert.equal(new Set(question.options).size, 4, question.q);
    assert.ok(question.options.includes(question.answer), question.q);
    assert.match(question.sourceUrl, /^https:\/\//, question.q);
  }
  const mushaf = dalail.filter(question => question.sourceUrl.startsWith('https://chat.dalail.ai/mushaf/page/'));
  const library = dalail.filter(question => /^https:\/\/chat\.dalail\.ai\/library\/sh\/\d+\/page\/\d+\?page_id=\d+$/.test(question.sourceUrl));
  assert.equal(mushaf.length + library.length, dalail.length);
  assert.ok(library.length >= 14, 'new hadith questions cite dalail library pages');
  const surahPages = {
    'القرآن الكريم — البقرة 2:43': 7, 'القرآن الكريم — البقرة 2:153': 23, 'القرآن الكريم — الكافرون 109:6': 603,
    'القرآن الكريم — الكوثر 108:1': 602, 'القرآن الكريم — النصر 110:1': 603, 'القرآن الكريم — المسد 111:1': 603,
    'القرآن الكريم — التكاثر 102:1': 600, 'القرآن الكريم — الفيل 105:1': 601, 'القرآن الكريم — الماعون 107:1': 602,
    'القرآن الكريم — الناس 114:1': 604, 'القرآن الكريم — الشرح 94:6': 596, 'القرآن الكريم — الحجر 15:9': 262,
    'القرآن الكريم — الذاريات 51:56': 523, 'القرآن الكريم — طه 20:114': 320, 'القرآن الكريم — الطلاق 65:2': 558,
    'القرآن الكريم — الصافات 37:142': 451, 'القرآن الكريم — النمل 27:16': 378, 'القرآن الكريم — الأنبياء 21:83': 329,
    'القرآن الكريم — آل عمران 3:38': 55, 'القرآن الكريم — البقرة 2:251': 41, 'القرآن الكريم — الشعراء 26:32': 368,
    'القرآن الكريم — مريم 19:25': 306, 'القرآن الكريم — القصص 28:76': 394, 'القرآن الكريم — الأعراف 7:73': 159,
    'القرآن الكريم — البقرة 2:127': 20
  };
  for(const [source, page] of Object.entries(surahPages)){
    const question = questions.find(item => item.source === source);
    assert.ok(question, source + ' should exist');
    assert.equal(question.sourceUrl, 'https://chat.dalail.ai/mushaf/page/' + page, source);
    assert.ok(question.passage && question.passage.length > 0, source);
  }
  const surahMeta = {
    'دلائل — بيانات سورة البقرة': 2, 'دلائل — بيانات سورة آل عمران': 50, 'دلائل — بيانات سورة الأنعام': 128,
    'دلائل — بيانات سورة العلق': 597, 'دلائل — بيانات سورة النصر': 603, 'دلائل — بيانات سورة الكوثر': 602,
    'دلائل — بيانات سورة يس': 440, 'دلائل — بيانات سورة الكهف': 293, 'دلائل — بيانات سورة الملك': 562,
    'دلائل — بيانات سورة مريم': 305, 'دلائل — بيانات سورة المجادلة': 542, 'دلائل — بيانات سورة الحديد': 537,
    'دلائل — بيانات سورة المدثر': 575
  };
  for(const [source, page] of Object.entries(surahMeta)){
    const question = questions.find(item => item.source === source);
    assert.ok(question, source + ' should exist');
    assert.equal(question.sourceUrl, 'https://chat.dalail.ai/mushaf/page/' + page, source);
    assert.ok(!question.passage, source + ' is a metadata question');
  }
  const hadithCounts = {'صحيح مسلم (223، التركية)':1,'صحيح مسلم (47، التركية)':1,'صحيح مسلم (482، التركية)':1,'صحيح مسلم (1955، التركية)':1,'صحيح مسلم (2137، التركية)':1,'سنن الترمذي (1956، ت شاكر)':1,'صحيح البخاري (6011، ط السلطانية)':1};
  for(const [source, n] of Object.entries(hadithCounts)){
    assert.equal(questions.filter(item => item.source === source).length, n, source);
  }
  assert.match(html, /const APP_BUILD='quran-program-v\d+';/);
});

test('chaque دعاء de أذكار عامة et الأدعية porte un titre qui dit à quoi il sert (v87)', () => {
  const app = readAppSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const content = JSON.parse(fs.readFileSync(require.resolve('../content/data/content_v84.json'), 'utf8'));
  const cats = content.sections.adhkar.categories;
  const general = cats.find(c => c.key === 'general').items;
  const dua = content.sections.dua;
  for (const it of [...general, ...dua]) {
    assert.ok(it.title && /[\u0600-\u06FF]/.test(it.title), `${it.id} title`);
    assert.doesNotMatch(it.title, /[0-9٠-٩]/, `${it.id} title without chapter number`);
    assert.doesNotMatch(it.title, /[A-Za-z]/, `${it.id} title no Latin`);
  }
  for (const c of cats.filter(c => c.key !== 'general')) {
    assert.ok(c.items.every(it => !it.title), 'morning/evening keep their category header only');
  }
  const byId = Object.fromEntries([...general, ...dua].map(it => [it.id, it]));
  assert.equal(byId['d-74'].title, 'دُعَاءُ صَلَاةِ الِاسْتِخَارَةِ');
  assert.match(byId['g-20'].title, /دُعَاءُ دُخُولِ المَسْجِدِ/);
  assert.match(byId['g-10'].title, /دُخُولِ الْخَلاءِ/);
  assert.match(byId['g-9'].title, /وَضَعَ ثَوْبَهُ/);
  assert.match(byId['g-19'].title, /الذَّهَابِ إِلَى الْمَسْجِدِ/);
  for (const id of ['g-6', 'g-9', 'g-10', 'g-11', 'g-12', 'g-13', 'g-14', 'g-15', 'g-16', 'g-17', 'g-18', 'g-19']) {
    assert.ok(byId[id], `new hisn item ${id}`);
    assert.match(byId[id].sourceUrl, /^https:\/\/chat\.dalail\.ai\/library\/sh\/31307\/page\/\d+\?page_id=\d+$/, `${id} source`);
    assert.ok(byId[id].hukm && byId[id].hukmSrc, `${id} hukm`);
    assert.equal(byId[id].book, 'حصن المسلم من أذكار الكتاب والسنة');
  }
  assert.deepEqual(general.map(it => it.id).slice(0, 14), ['g-5', 'g-6', 'g-7', 'g-9', 'g-10', 'g-11', 'g-12', 'g-13', 'g-14', 'g-15', 'g-16', 'g-17', 'g-18', 'g-19']);
  assert.equal(byId['g-17'].page, '20-21');
  assert.equal(byId['g-19'].page, '21-22');
  assert.equal(byId['g-18'].note, 'ثُمَّ لِيُسَلِّمْ عَلَى أَهْلِهِ');
  assert.ok(!byId['g-8'], 'contested hadith kept out');
  assert.ok(app.includes('${it.title ? `<h3 class="nx-dua-title">${nxEsc(it.title)}</h3>` : \'\'}'), 'title rendered in card (échappé v100)');
  assert.ok(app.includes("const search = [it.title, it.text,"), 'title searchable');
  assert.ok(app.includes("const bare = s => s.replace(/[\\u0640\\u064B-\\u065F\\u0670\\u06D6-\\u06ED]/g,'');"), 'search ignores harakat');
  assert.ok(app.includes("c.classList.toggle('nx-hidden', q && !bare(c.dataset.search).includes(q));"), 'filter compares bare text');
  assert.ok(app.includes("const lines = it.title ? [it.title, it.text] : [it.text];"), 'title copied');
  assert.ok(css.includes('.nx-dua-title{margin:0 0 8px;padding-inline-start:10px;border-inline-start:3px solid #D9A14B;'), 'title style');
  assert.ok(css.includes('body.nx.dark .nx-dua-title{color:#7BD3AD}'), 'title dark style');
});

test('v89: shaykh-filtered audio for adhkar, douas and ruqya, without missing-file counter', () => {
  const content = JSON.parse(fs.readFileSync(require.resolve('../content/data/content_v84.json'), 'utf8'));
  const m = JSON.parse(fs.readFileSync(require.resolve('../content/data/audio-manifest-v1.json'), 'utf8'));
  const app = readAppSource();
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  const report = fs.readFileSync(require.resolve('../content/data/audio-report-v1.md'), 'utf8');

  const allIds = new Set([
    ...content.sections.adhkar.categories.flatMap(c => c.items.map(it => it.id)),
    ...content.sections.dua.map(it => it.id),
    ...content.sections.ruqya.map(it => it.id)
  ]);
  assert.ok(Object.keys(m.items).length >= 80, 'wide per-text coverage');
  for (const [id, rec] of Object.entries(m.items)) {
    assert.ok(allIds.has(id), 'known content id: ' + id);
    assert.match(rec.url, /^https:\/\/(www\.hisnmuslim\.com\/audio\/ar\/\d+\.mp3|server8\.mp3quran\.net\/afs\/\d+\.mp3|raw\.githubusercontent\.com\/rn0x\/Adhkar-json\/main\/audio\/[^/]+\.mp3)$/, 'verified source URL: ' + rec.url);
    assert.ok(rec.score >= 0.80, 'strict text match: ' + id);
    assert.ok(rec.source && rec.sourceLabel, 'source recorded: ' + id);
  }
  assert.deepEqual(m.continuous.map(c => c.id).sort(), ['adhkar-masaa', 'adhkar-sabah']);
  for (const c of m.continuous) assert.match(c.url, /^https:\/\/archive\.org\/download\/way2sona_20160320_2316\/athkar_0[56]\.mp3$/);
  assert.equal(m.ruqya.length, 3, 'only the 3 best ruqya shaykhs (v92)');
  for (const r of m.ruqya) assert.ok(r.shaykh, 'ruqya shaykh tagged: ' + r.title);
  for (const r of m.ruqya) assert.match(r.url, /^audio\/ruqya\/ruqyah-(ghamdi|qatami|dosari)\.mp3$/, 'ruqya hosted in repo: ' + r.url);
  const missingIds = new Set(m.missing.map(x => x.id));
  for (const it of content.sections.ruqya) assert.ok(missingIds.has(it.id), 'ruqya full recitations not assigned per text: ' + it.id);
  assert.ok(missingIds.has('g-195') && missingIds.has('d-74'), 'unmatched texts reported');
  assert.match(report, /checked: \d+/);
  assert.match(report, /failed: 0/);

  assert.ok(app.includes("const NX_AUDIO_URL = 'content/data/audio-manifest-v1.json';"), 'manifest loaded at demand');
  assert.ok(app.includes("nxContentAudio.preload = 'auto';"), 'fresh Audio element preloads on tap (iOS)');
  assert.ok(app.includes('nxContentAudio.load();'), 'explicit load() before play (iOS)');
  assert.ok(app.includes('nxContentAudio.src = rec.url;'), 'audio requested only on tap');
  assert.ok(app.includes("nxContentAudio.crossOrigin = 'anonymous';"), 'CORS audio cached readably');
  assert.ok(sw.includes("statusText: 'Partial Content'"), 'offline Range support');
  assert.ok(sw.includes("url.hostname === 'raw.githubusercontent.com'"), 'raw GitHub audio cached offline');
  assert.ok(sw.includes("response.type !== 'opaque'"), 'opaque/partial audio never cached as full files');
  assert.ok(sw.includes('Number(cr[1]) === Number(cr[2]) - 1'), '206 cached only when it covers the whole file');
  assert.ok(app.includes('function nxAudioContinuousHtml(cat)'), 'continuous morning/evening listening');
  assert.ok(app.includes("cat === 'morning' ? 'adhkar-sabah' : cat === 'evening' ? 'adhkar-masaa' : null"), 'sabah shows only morning audio, masaa only evening, general none');
  assert.ok(app.includes('function nxAudioRuqyaHtml()'), 'ruqya shaykh filter');
  assert.ok(app.includes('nx-audio-filter'), 'shaykhs presented as filter chips');
  assert.ok(app.includes('function nxRuqyaShaykh(file)'), 'ruqya shaykh selection');
  assert.ok(app.includes('function nxAudioDuaHtml()'), 'dua voice/shaykh filter');
  assert.ok(app.includes('function nxDuaVoice(voice)'), 'dua voice selection');
  assert.ok(!app.includes('الصوت الموثّق:'), 'no raw verified-audio counter in UI');
  assert.ok(!app.includes('ملف غير متوفر'), 'no missing-file counter in UI');
  assert.ok(!app.includes('nx-audio-missing'), 'no missing-audio badge on cards');
  assert.ok(!app.includes('function nxShowAudioMissing'), 'missing-files sheet removed');
  assert.ok(app.includes('${nxAudioButton(id, view)}'), 'audio button on every text card');
  assert.ok(css.includes('.nx-audio-btn') && css.includes('.nx-audio-row'), 'audio styles');
  assert.ok(sw.includes("const CONTENT_AUDIO_CACHE = 'quran-content-audio-v2';"), 'offline audio cache');
  assert.ok(sw.includes('const isContentAudio ='), 'content audio interception');
  assert.ok(sw.includes("'./content/data/audio-manifest-v1.json'"), 'manifest precached');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v115'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v115'"));
  assert.ok(readPageSource().includes("const APP_BUILD='quran-program-v115';"));
});

test('Adhkar continu archive.org lisible iOS, ruqya locale 3 shaykhs (v92)', () => {
  const app = readAppSource();
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = readPageSource();
  const manifest = JSON.parse(fs.readFileSync(require.resolve('../content/data/audio-manifest-v1.json'), 'utf8'));
  // Le SW n'intercepte plus les releases GitHub (302 opaque Range = lecture cassée
  // sur Chrome Android/WebView) ; seuls les hôtes CORS restent interceptés.
  const audioBlock = sw.slice(sw.indexOf('const isContentAudio'), sw.indexOf('if (isContentAudio)'));
  assert.ok(!audioBlock.includes('release-assets'), 'SW does not intercept release-assets');
  assert.ok(!audioBlock.includes('releases'), 'SW does not intercept GitHub releases');
  for (const host of ['www.hisnmuslim.com', 'server8.mp3quran.net', 'raw.githubusercontent.com']) {
    assert.ok(audioBlock.includes(host), 'CORS host still intercepted for offline cache: ' + host);
  }
  // v91 : adhkar continu depuis archive.org (audio/mpeg + CORS, lisible iOS).
  // v92 : ruqya réduite aux 3 meilleurs, originaux hébergés dans le dépôt.
  assert.strictEqual(manifest.continuous.length, 2, 'two continuous adhkar files');
  for (const c of manifest.continuous) assert.ok(c.url.startsWith('https://archive.org/download/way2sona_20160320_2316/athkar_0'), 'continuous from archive.org: ' + c.id);
  assert.ok(audioBlock.includes('archive.org'), 'archive.org intercepted for offline cache');
  assert.ok(app.includes('archive\\.org'), 'player requests archive.org with CORS');
  assert.strictEqual(manifest.ruqya.filter(r => r.shaykh).length, 3, '3 ruqya shaykhs');
  for (const r of manifest.ruqya) assert.match(r.url, /^audio\/ruqya\/ruqyah-(ghamdi|qatami|dosari)\.mp3$/, 'ruqya local: ' + r.file);
  // Adhkar continu et ruqya locale cachables hors-ligne ; plus de note iPhone.
  assert.ok(app.includes('ويُحفظ للعمل دون اتصال'), 'offline cache promise back for continuous adhkar');
  assert.ok(app.includes('تُحمّل عند الطلب وتُحفظ للعمل دون اتصال'), 'ruqya offline cache announced');
  assert.ok(!app.includes('على iPhone قد يتعذّر تشغيلها حالياً'), 'ruqya iPhone failure note removed');
  // Retry unique aussi en streaming direct (pas seulement CORS).
  assert.ok(app.includes('if(!nxContentAudioRetried && nxContentAudioUrl)'), 'single retry incl. direct streaming');
  // Acquis v89 inchangés.
  assert.ok(app.includes("cat === 'morning' ? 'adhkar-sabah' : cat === 'evening' ? 'adhkar-masaa' : null"), 'sabah morning only, masaa evening only');
  assert.ok(app.includes('function nxAudioRuqyaHtml()') && app.includes('nx-audio-filter'), 'ruqya shaykh filter chips');
  assert.ok(app.includes('function nxAudioDuaHtml()'), 'dua voice filter');
  assert.ok(!app.includes('الصوت الموثّق:') && !app.includes('ملف غير متوفر'), 'no missing-file counter');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v115'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v115'"));
  assert.ok(html.includes("const APP_BUILD='quran-program-v115';"));
});

test('v92: ruqya 3 originaux dans le dépôt, sha vérifiés, SW même origine', () => {
  const crypto = require('node:crypto');
  const manifest = JSON.parse(fs.readFileSync(require.resolve('../content/data/audio-manifest-v1.json'), 'utf8'));
  const app = readAppSource();
  const sw = fs.readFileSync(require.resolve('../sw.js'), 'utf8').replace(/\r\n/g, '\n');
  const script = fs.readFileSync(require.resolve('../scripts/build-audio-manifest.py'), 'utf8');
  assert.deepEqual(manifest.ruqya.map(r => r.shaykh), ['سعد الغامدي', 'ناصر القطامي', 'ياسر الدوسري'], 'the 3 best ruqya shaykhs');
  assert.deepEqual(manifest.ruqya.map(r => r.url), [
    'audio/ruqya/ruqyah-ghamdi.mp3',
    'audio/ruqya/ruqyah-qatami.mp3',
    'audio/ruqya/ruqyah-dosari.mp3'
  ], 'same-origin ruqya URLs');
  for (const r of manifest.ruqya) {
    const buf = fs.readFileSync(require.resolve('../' + r.url));
    assert.equal(buf.length, r.size, 'local size matches manifest: ' + r.file);
    assert.ok(buf.length < 100 * 1024 * 1024, 'under GitHub 100MB file limit: ' + r.file);
    assert.equal(crypto.createHash('sha256').update(buf).digest('hex'), r.sha256, 'original sha256 preserved: ' + r.file);
    assert.match(r.originalUrl, /^https:\/\/github\.com\/Abduallahali12\/tilawat-audio\/releases\/download\/ruqyah-backup-20261217\//, 'original source recorded: ' + r.file);
    assert.ok(script.includes(r.url), 'build script knows local path: ' + r.url);
  }
  for (const gone of ['صلاح الهاشم', 'أحمد بن عبدالعزيز النفيس', 'عبد العزيز الزهراني', 'هشام المقدشي', 'محمد البخيت']) {
    assert.ok(!script.includes(gone), 'removed shaykh absent from build script: ' + gone);
  }
  assert.ok(sw.includes('isLocalRuqya'), 'SW intercepts same-origin ruqya for offline cache');
  assert.ok(sw.includes('audio\\/ruqya\\/ruqyah-(ghamdi|qatami|dosari)'), 'SW ruqya path pattern');
  assert.ok(!app.includes('على iPhone قد يتعذّر'), 'no iPhone failure note');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v115'));
  assert.ok(sw.includes("CACHE_NAME = 'quran-program-v115'"));
});

test('v93: mini-lecteur contenu curseur + vitesse x2, vitesse sur tous les lecteurs', () => {
  const app = readAppSource();
  const html = readPageSource();
  const css = fs.readFileSync(require.resolve('../style-new.css'), 'utf8');
  // Markup lecteur + boutons vitesse partout
  for (const marker of ['id="nxContentPlayer"', 'id="nxCpSeek"', 'oninput="nxContentSeekInput(this.value)"', 'onchange="nxContentSeek(this.value)"',
    'id="nxCpRate"', 'id="nxQpRate"', 'id="nxWarshApRate"', 'id="nxHafsApRate"', 'onclick="nxAudioRateCycle()"',
    'onclick="nxContentPlayPause()"', 'onclick="nxStopContentAudio()"', 'aria-label="موضع الصوت"']) {
    assert.ok(html.includes(marker), 'markup v93: ' + marker);
  }
  assert.ok(css.includes('.nx-cp-seek::-webkit-slider-thumb'), 'gros pouce curseur tactile');
  assert.ok(css.includes('.nx-rate-btn{'), 'style bouton vitesse');
  assert.ok(app.includes('const NX_AUDIO_RATES = [1, 1.25, 1.5, 1.75, 2];'), 'cycle vitesses jusqu a x2');
  assert.ok(app.includes('audioRate:1'), 'vitesse mémorisée par défaut');
  // Logique réelle dans un faux Audio / faux DOM
  const els = {};
  const mkEl = () => ({ textContent:'', innerHTML:'', value:0, classList:{ toggle(){}, add(){}, remove(){} }, setAttribute(){}, style:{} });
  const listeners = {};
  class FakeAudio {
    constructor(){ this.paused = true; this.ended = false; this.currentTime = 0; this.duration = 4609; this.playbackRate = 1; this.src = ''; }
    addEventListener(ev, fn){ (listeners[ev] = listeners[ev] || []).push(fn); }
    removeAttribute(){}
    load(){}
    pause(){ this.paused = true; }
    play(){ this.paused = false; return Promise.resolve(); }
  }
  const context = {
    console, setInterval, setTimeout,
    Audio: FakeAudio,
    document: {
      body: { classList: { toggle(){} } },
      getElementById(id){ return els[id] || (els[id] = mkEl()); },
      querySelectorAll(){ return []; },
      addEventListener(){}
    },
    navigator: {},
    state: { nx: { audioRate: 1 } },
    saveState(){},
    showToast(){},
    NX_CONTENT_INDEX: {}
  };
  vm.createContext(context);
  const start = app.indexOf('const NX_AUDIO_URL');
  const end = app.indexOf('function nxAudioButton');
  const fmtStart = app.indexOf('function nxFmtTime');
  const fmtEnd = app.indexOf('\n}', fmtStart) + 2;
  vm.runInContext(app.slice(start, end) + '\n' + app.slice(fmtStart, fmtEnd) + `
    globalThis.__play = nxPlayContentAudio;
    globalThis.__cycle = nxAudioRateCycle;
    globalThis.__seek = nxContentSeek;
    globalThis.__seekInput = nxContentSeekInput;
    globalThis.__fmt = nxFmtTime;
    globalThis.__setAudio = (m) => { NX_AUDIO = m; };
    globalThis.__get = () => ({ key: nxContentAudioKey, audio: nxContentAudio, rate: nxAudioRate() });
    globalThis.__stop = nxStopContentAudio;
  `, context);
  context.__setAudio({
    items: {}, continuous: [],
    ruqya: [{ file: 'ruqyah-dosari.mp3', title: 'رقية ياسر الدوسري', shaykh: 'ياسر الدوسري', url: 'audio/ruqya/ruqyah-dosari.mp3', size: 29119487 }]
  });
  assert.equal(context.__fmt(65), '1:05');
  assert.equal(context.__fmt(4609), '1:16:49', 'h:mm:ss pour longue ruqya');
  context.__play('ruqya:ruqyah-dosari.mp3');
  let st = context.__get();
  assert.equal(st.key, 'ruqya:ruqyah-dosari.mp3');
  assert.equal(st.audio.paused, false, 'lecture démarrée');
  // Curseur : glissement affiche le temps visé sans seeker, relâchement seeke
  context.__seekInput(500);
  assert.equal(els.nxCpCur.textContent, '38:24', 'temps visé pendant le drag');
  assert.equal(st.audio.currentTime, 0, 'pas de seek pendant le drag');
  context.__seek(500);
  assert.ok(Math.abs(st.audio.currentTime - 2304.5) < 0.01, 'seek au milieu: ' + st.audio.currentTime);
  // Vitesse : cycle complet jusqu à x2 puis retour 1x, appliquée et mémorisée
  const seen = [context.__cycle(), context.__cycle(), context.__cycle(), context.__cycle(), context.__cycle()];
  assert.deepEqual(seen, [1.25, 1.5, 1.75, 2, 1], 'cycle 1 -> 2 -> 1');
  context.__cycle(); context.__cycle(); context.__cycle(); context.__cycle();
  assert.equal(context.__get().rate, 2);
  assert.equal(st.audio.playbackRate, 2, 'playbackRate appliqué immédiatement');
  assert.equal(context.state.nx.audioRate, 2, 'vitesse persistée dans state');
  assert.equal(els.nxCpRate.textContent, '2×');
  // Fermeture : lecteur masqué, clé effacée
  context.__stop();
  st = context.__get();
  assert.equal(st.key, '', 'lecteur fermé après stop');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v115'));
});
