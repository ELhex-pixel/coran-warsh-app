const test=require('node:test'); const assert=require('node:assert/strict');
const fs=require('node:fs'); const vm=require('node:vm');
function load(){const ctx={console};vm.createContext(ctx);const src=fs.readFileSync(require.resolve('../js/game.js'),'utf8');
 vm.runInContext(src.slice(src.indexOf('function nxGameWords'),src.indexOf('/* Validation')),ctx);return ctx;}
test('v153 Fatiha : 3 questions uniquement Fatiha, jamais hors page',()=>{
  const c=load();
  const fatiha=[
   {sura_no:1,sura_name_ar:'الفاتحة',aya_no:1,aya_text:'الحمد لله رب العالمين'},
   {sura_no:1,sura_name_ar:'الفاتحة',aya_no:2,aya_text:'الرحمن الرحيم'},
   {sura_no:1,sura_name_ar:'الفاتحة',aya_no:3,aya_text:'ملك يوم الدين'},
   {sura_no:1,sura_name_ar:'الفاتحة',aya_no:4,aya_text:'إياك نعبد وإياك نستعين'},
   {sura_no:1,sura_name_ar:'الفاتحة',aya_no:5,aya_text:'اهدنا الصراط المستقيم'},
   {sura_no:1,sura_name_ar:'الفاتحة',aya_no:6,aya_text:'صراط الذين أنعمت عليهم'},
   {sura_no:1,sura_name_ar:'الفاتحة',aya_no:7,aya_text:'غير المغضوب عليهم ولا الضالين'}];
  for(const seed of ['1:2027-01-01','1:2027-01-02','1:2027-06-15']){
    const qs=c.nxGameChallenges(fatiha,seed,1);
    assert.equal(qs.length,3,seed);
    assert.ok(qs.every(q=>q.sura_no===1),seed);
  }
  const src=fs.readFileSync(require.resolve('../js/game.js'),'utf8');
  assert.doesNotMatch(src,/extraAyat/);
});
test('v153 icône paramètres الصلاة mosquée+engrenage doré',()=>{
  const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
  assert.match(html,/nx-prayer-settings-icon/);
  assert.match(html,/aria-label="إعدادات المواقيت"/);
});
