/* Tests صلاة الجمعة v132 : heures exactes Mawaqit, aucun défaut inventé. */
const { test, assert, fs, loadPrayerContext, loadPrayerNormalizer, readPageSource } = require('./helpers.cjs');

const ctx = loadPrayerContext();
const mosque = { name: 'Institut Ibn Badis', lat: 48.8967, lon: 2.2078 };

test('v132: jumua/jumua2 Mawaqit repris exactement, sans arrondi ni décalage', () => {
  assert.deepEqual(
    { ...ctx.nxJumuahFromMawaqitItem({ jumua: '12:45', jumua2: '13:30' }) },
    { first: '12:45', second: '13:30' });
  assert.deepEqual(
    { ...ctx.nxJumuahFromMawaqitItem({ jumua: '13:05' }) },
    { first: '13:05', second: '' });
  // valeurs invalides ou absentes : rien, jamais une heure inventée
  assert.deepEqual({ ...ctx.nxJumuahFromMawaqitItem({}) }, { first: '', second: '' });
  assert.deepEqual({ ...ctx.nxJumuahFromMawaqitItem({ jumua: 'midi', jumua2: '13:30' }) },
    { first: '', second: '' });
  assert.equal(ctx.nxJumuahFromMawaqitItem(null), null);
});

test('v132: jumuaAsDuhr utilise le الظهر exact de Mawaqit', () => {
  const item = { jumuaAsDuhr: true, times: ['06:49', '08:44', '12:55', '14:46', '17:06', '18:46'] };
  assert.deepEqual({ ...ctx.nxJumuahFromMawaqitItem(item) }, { first: '12:55', second: '' });
});

test('v132: correspondance mosquée sûre uniquement (Institut Ibn Badis)', () => {
  const items = [
    { name: 'Mosquée Essalam', latitude: 48.90, longitude: 2.21, jumua: '13:00' },
    { name: 'Institut Ibn Badis', latitude: 48.8967, longitude: 2.2078, jumua: '12:45', jumua2: '13:30' }
  ];
  const match = ctx.nxJumuahMatchMawaqit(items, mosque);
  assert.equal(match.name, 'Institut Ibn Badis');
  // aucune mosquée correspondante : pas d'heure d'une autre mosquée
  assert.equal(ctx.nxJumuahMatchMawaqit([items[0]], mosque), null);
  assert.equal(ctx.nxJumuahMatchMawaqit([], mosque), null);
});

test('v133: Institut Ibn Badis, heures vérifiées intégrées (Mawaqit bloque la lecture directe)', () => {
  const nx = { mosque, jumuah: { first: '', second: '', edited: false }, jumuahMawaqit: null };
  assert.deepEqual({ ...ctx.nxJumuahTimes(nx) }, { first: '12:45', second: '13:30', source: 'mawaqit' });
  // autre mosquée : aucune heure inventée
  const other = { mosque: { name: 'Mosquée Essalam', lat: 48.90, lon: 2.21 },
    jumuah: { first: '', second: '', edited: false }, jumuahMawaqit: null };
  assert.deepEqual({ ...ctx.nxJumuahTimes(other) }, { first: '', second: '', source: '' });
  // même nom mais loin de Nanterre : pas d'heure intégrée
  const far = { mosque: { name: 'Institut Ibn Badis', lat: 43.3, lon: 5.4 },
    jumuah: { first: '', second: '', edited: false }, jumuahMawaqit: null };
  assert.equal(ctx.nxJumuahTimes(far).first, '');
  // cache Mawaqit de la mosquée choisie : affiché tel quel
  nx.jumuahMawaqit = { mosqueName: 'Institut Ibn Badis', lat: mosque.lat, lon: mosque.lon,
    first: '12:45', second: '13:30', at: Date.now() };
  assert.deepEqual({ ...ctx.nxJumuahTimes(nx) },
    { first: '12:45', second: '13:30', source: 'mawaqit' });
  // cache d'une autre mosquée ou périmé : ignoré
  nx.jumuahMawaqit.mosqueName = 'Autre mosquée';
  assert.equal(ctx.nxJumuahTimes(nx).first, '12:45'); // repli vérifié intégré
  nx.jumuahMawaqit.mosqueName = 'Institut Ibn Badis';
  nx.jumuahMawaqit.at = Date.now() - 8 * 24 * 3600 * 1000;
  assert.equal(ctx.nxJumuahTimes(nx).first, '12:45'); // cache périmé, repli vérifié
  // réglage manuel de l'utilisateur : prioritaire, clairement le sien
  nx.jumuah = { first: '12:50', second: '', edited: true };
  assert.deepEqual({ ...ctx.nxJumuahTimes(nx) },
    { first: '12:50', second: '', source: 'manual' });
});

test('v132: vendredi seulement', () => {
  assert.equal(ctx.nxIsFriday(new Date(2027, 0, 1, 12), {}), true);  // vendredi 1er janv. 2027
  assert.equal(ctx.nxIsFriday(new Date(2027, 0, 2, 12), {}), false); // samedi
  assert.equal(ctx.nxIsFriday(new Date(2026, 11, 31, 12), {}), false); // jeudi
});

test('v132: état normalisé, heures invalides rejetées', () => {
  const state = { nx: { jumuah: { first: '25:99', second: '13:30', edited: true },
    jumuahMawaqit: { mosqueName: 'Institut Ibn Badis', lat: 48.8967, lon: 2.2078,
      first: '12:45', second: '13:30', at: Date.now() } } };
  loadPrayerNormalizer()(state);
  assert.deepEqual({ ...state.nx.jumuah }, { first: '', second: '13:30', edited: true });
  assert.equal(state.nx.jumuahMawaqit.first, '12:45');
  assert.equal(state.nx.jumuahMawaqit.second, '13:30');
});

test('v132: carte en bas de l’écran الصلاة et réglages présents, version synchronisée', () => {
  const html = readPageSource();
  const section = html.match(/<section class="section" id="prayers">[\s\S]*?<\/section>/)[0];
  assert.match(section, /id="nxPrayerList"[\s\S]*id="nxJumuahCard"/);
  const prayer = fs.readFileSync(require.resolve('../js/prayer.js'), 'utf8');
  assert.match(prayer, /mawaqit\.net\/api\/2\.0\/mosque\/search/);
  assert.match(prayer, /nxSetJumuah\('first'/);
  assert.match(prayer, /nxSetJumuah\('second'/);
  assert.ok(!prayer.includes('nxJumuahPreset'), 'aucune heure par défaut codée en dur');
  assert.ok(fs.readFileSync(require.resolve('../version.json'), 'utf8').includes('quran-program-v139'));
});
