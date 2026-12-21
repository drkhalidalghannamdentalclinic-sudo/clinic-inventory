// Smart voice search (TEST BUILD) — better speech capture + phonetic matching of Arabic/English item names.
// Used by voice-test.html only, until it is approved and merged into index.html.
(function(){
const MATCH_SYN = [
  ['composite','كومبوزيت','كمبوزيت','كومبوزيت','كومبوسيت','composit'],
  ['flowable','فلوابل','فلو','flow','فلوبل'],
  ['bond','بوند','bonding','لاصق'],
  ['etch','ايتش','اتش','etching','etchant'],
  ['file','files','فايل','فايلات','فايلز'],
  ['gutta','gatta','جوتا','جتا','جاتا','جوتابركا','جاتابركا'],
  ['percha','بركا','برشا'],
  ['paper','ورق','بيبر'],
  ['point','points','بوينت','بوينتات','سن'],
  ['gloves','glove','جوانتي','جوانتيات','جوانتى','قفاز','قفازات'],
  ['nitrile','نيتريل','نايترايل'],
  ['latex','لاتكس'],
  ['mask','masks','ماسك','ماسكات','كمامه','كمامات'],
  ['floss','فلوس','خيط'],
  ['suture','sutures','خيط','جراحي','جراحى'],
  ['gauze','شاش'],
  ['cotton','قطن'],
  ['alcohol','كحول'],
  ['saline','سالاين','محلول'],
  ['wedge','wedges','ويدج','ويدجات'],
  ['disc','discs','ديسك','ديسكات','قرص'],
  ['cement','سيمنت','اسمنت','سمنت'],
  ['ionomer','ايونومر','أيونومر'],
  ['glass','جلاس'],
  ['rubber','رابر','ربر'],
  ['dam','دام'],
  ['wire','wires','واير','اسلاك','سلك'],
  ['bracket','brackets','براكيت','براكيتات'],
  ['tube','tubes','تيوب'],
  ['elastic','elastics','الاستيك','ايلاستيك'],
  ['syringe','syringes','سرنجه','سرنجات','سرنجة','سرنجه'],
  ['needle','needles','ابره','ابر','إبرة'],
  ['anesthetic','anaesthetic','بنج','مخدر'],
  ['sealer','سيلر'],
  ['matrix','باند','ماتركس'],
  ['impression','مقاس','انطباع'],
  ['alginate','الجينيت','الجينات'],
  ['polish','polishing','تلميع','بولش'],
  ['strip','strips','شرائط','شريط'],
  ['post','بوست','posts'],
  ['fiber','فايبر','fibre'],
  ['towel','towels','تاول','مناديل'],
  ['spray','سبراي'],
  ['gown','جاون','gowns'],
  ['cup','cups','كوب','اكواب'],
  ['edta','اديتا'],
  ['hypochlorite','هيبوكلورايت','كلور','clorox'],
  ['chlorhexidine','كلوروهيكسدين','chx'],
  ['bleaching','whitening','تبييض','تبيض'],
  ['kit','طقم','كيت'],
  ['dental','اسنان','سنان','اسنانى'],
  ['fuji','فوجي','فوجى','فوجي'],
  ['capsule','capsules','كبسوله','كبسولات','كبسولة'],
  ['u','upper','اعلي','علوي','علوى','فوق'],
  ['l','lower','اسفل','سفلي','سفلى','تحت'],
  ['wood','wooden','خشب'],
  ['orange','برتقالي','برتقالى'],
];
const MATCH_STOP = new Set(['من','في','على','مع','او','أو','و','box','pcs','pc','pack','علبه','علبة','عبوه','عبوة','باكت','قطعه','قطعة','حبه','حبة','عدد','نوع','size','مقاس','the','of','and','for','ml','gm','mg']);
const _synMap = (() => { const m = new Map(); MATCH_SYN.forEach(g => g.forEach(w => m.set(normAr(w), normAr(g[0])))); return m; })();
function normAr(s){
  return String(s == null ? '' : s).toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
}
function matchTokens(name){
  let s = normAr(name).replace(/([a-z]+\d+[a-z]*)\s+([a-z]{1,3})\b/g, '$1$2').replace(/\b(\d+)\s*%/g, '$1pct ');
  s = s.replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ');
  const out = [];
  s.split(' ').forEach(t => {
    if(!t || MATCH_STOP.has(t)) return;
    const c = _synMap.get(t) || t;
    if(!out.includes(c)) out.push(c);
  });
  return out;
}
const isCritTok = t => /\d/.test(t) || t === 'u' || t === 'l';
function _trigrams(str){ const s = normAr(str).replace(/[^a-z0-9\u0600-\u06FF]/g, ''); const g = new Set(); for(let i = 0; i < s.length - 2; i++) g.add(s.substr(i, 3)); return g; }
function _dice(a, b){ if(!a.size || !b.size) return 0; let c = 0; a.forEach(x => { if(b.has(x)) c++; }); return 2 * c / (a.size + b.size); }


// ---- SEARCH synonyms: a word may belong to several groups (خيط = floss / suture). Arabic, English, Egyptian slang.
const SEARCH_SYN_EXTRA = [
  ['gloves','glove','جوانتي','جوانتيات','جوانتى','جلافز','جلوفز','جلوف','قفاز','قفازات','كفوف','جونتي'],
  ['composite','كومبوزيت','كمبوزيت','كومبوسيت','كمبوسيت','resin','ريزن','ريزين','حشو ابيض','تجميلي'],
  ['mask','masks','ماسك','ماسكات','كمامه','كمامات','face mask'],
  ['shield','فيس','شيلد','واقي','face shield'],
  ['syringe','syringes','سرنجه','سرنجات','سرنجة','حقنه','حقن'],
  ['anesthetic','anaesthetic','anesthesia','بنج','مخدر','تخدير','بنچ','lidocaine','ليدوكايين','articaine','ارتيكايين'],
  ['needle','needles','سن','سنون','ابره','ابر','tip','tips','تيب'],
  ['file','files','فايل','فايلات','فايلز','مبرد','مبارد','rotary','روتاري','endo'],
  ['endo','root','canal','حشو عصب','عصب','اعصاب','عصب'],
  ['suture','sutures','خيط','خياطه','غرز','جراحي','جراحى','silk'],
  ['floss','خيط','فلوس','خيط اسنان'],
  ['gauze','شاش'],
  ['cotton','قطن','رول قطن','cotton roll'],
  ['tissue','tissues','مناديل','منديل','كلينكس','بكر'],
  ['towel','towels','تاول','فوطه','فوط','بيب','bib','مريله'],
  ['suction','ساكشن','شفاط','سحب','ejector'],
  ['tray','trays','تراي','تراى','طبق','صينيه'],
  ['impression','مقاس','مقاسات','طبعه'],
  ['rubberbase','ربربيز','silicone','سيليكون','light body'],
  ['alginate','الجينيت','الجينات','ألجينيت','الجينيت'],
  ['stone','ستون','جبس','plaster'],
  ['wire','wires','واير','اسلاك','سلك','ارش','arch'],
  ['matrix','باند','بندات','ماتركس','ماتريكس','band','bands','sectional','سيكشنال'],
  ['wedge','wedges','ويدج','ويدجات','وتد','اوتاد'],
  ['disc','discs','ديسك','ديسكات','قرص','اقراص','سوفليكس'],
  ['rubbercup','ربر كب','rubber cup','كب','فرشه تلميع'],
  ['dam','رابردام','رابر دام','عازل','rubberdam'],
  ['cement','سيمنت','سيمينت','اسمنت','سمنت','لزق','لاصق','لصق'],
  ['flowable','فلوابل','فلو','flow','فلوبل'],
  ['bond','بوند','bonding','adhesive','اداهيسف'],
  ['etch','ايتش','اتش','etching','etchant','حمض','اسيد','acid'],
  ['hypochlorite','هيبوكلورايت','كلور','clorox','كلوركس','صوديوم','sodium','naocl'],
  ['gutta','gatta','جوتا','جتا','جاتا','جوتابركا','جاتابركا','جوتا بيرشا'],
  ['paper','ورق','بيبر','كربون','carbon','articulating'],
  ['bracket','brackets','براكيت','براكيتات','تقويم'],
  ['elastic','elastics','الاستيك','ايلاستيك','استك','استيك','اساتك','مطاط'],
  ['chain','سلسله','تشين','power chain','باور'],
  ['bleaching','whitening','تبييض','تبيض','تفتيح'],
  ['fluoride','فلورايد','فلوريد'],
  ['blade','blades','مشرط','مشارط','scalpel','شفره'],
  ['capsule','capsules','كبسوله','كبسولات','كبسولة','كابسول'],
  ['post','بوست','posts','دعامه','دعامات'],
  ['gown','جاون','gowns','روب','بالطو'],
  ['overshoes','اوفرشوز','اوڤرشوز','شوز','كفر','غطاء حذاء'],
  ['cap','هيدكاب','كاب','غطاء راس','غطا'],
  ['cover','غطاء','غطا','كفر','wraping','رابنج','تغليف','wrap'],
  ['sterilization','تعقيم','معقم','pouch','بوتش','اوتوكلاف','autoclave'],
  ['disinfectant','تطهير','مطهر','ديتول','سبراي','spray','معقم'],
  ['oil','زيت','lubricant'],
  ['handpiece','هاندبيس','توربينه','موتور'],
  ['soap','صابون','هاند واش'],
  ['freshener','معطر','معطرات','ريحه'],
  ['cup','cups','كوب','اكواب','كوبايات','كوبايه'],
  ['bag','bags','كيس','اكياس'],
  ['water','ماء','مايه','ميه','مياه'],
  ['temporary','مؤقت','موقت','مؤقته','temp','تمب'],
  ['crown','كراون','كروان','تاج','تيجان'],
  ['polish','polishing','تلميع','بولش','بولشنج'],
  ['calcium','كالسيوم','calcium hydroxide','دايكال','dycal'],
  ['mta','ام تي ايه','بايوسيراميك','bioceramic','biocal','بايوكال','theracal','ثيراكال','تيراكال'],
  ['sealer','سيلر','ceraseal','سيراسيل'],
  ['envelope','اظرف','ظرف','ظروف'],
  ['prescription','روشته','روشتات','روشتة'],
  ['card','كروت','كارت','كارته'],
  ['wax','شمع'],
  ['vaseline','فازلين','vazeline'],
  ['hemostatic','هيموستوب','وقف نزيف','نزيف','hemosponge','هيموسبونج','سبونج'],
];
const _concepts = (() => {
  const m = new Map();
  const add = (w, id) => { w = normAr(w).trim(); if(!w) return; if(!m.has(w)) m.set(w, new Set()); m.get(w).add(id); };
  MATCH_SYN.concat(SEARCH_SYN_EXTRA).forEach(g => { const id = normAr(g[0]); g.forEach(w => { add(w, id); w.split(/\s+/).length > 1 && add(w.replace(/\s+/g, ''), id); }); });
  return m;
})();
function stripAr(t){ return t.replace(/^(وال|بال|لل|ال)(?=[\u0600-\u06FF]{3})/, ''); }
function conceptsOf(t){
  const out = new Set();
  [t, stripAr(t), t.replace(/(ات|ين|ون|s|es)$/, ''), stripAr(t).replace(/(ات|ين|ون)$/, ''), t.replace(/ه$/, ''), t + 'ه'].forEach(v => { const c = _concepts.get(v); c && c.forEach(x => out.add(x)); });
  return out;
}
// words of a name/query without synonym replacement; two-word phrases from the synonym list stay together too
function sTokens(str){
  let s = normAr(str).replace(/([a-z]+\d+[a-z]*)\s+([a-z]{1,3})\b/g, '$1$2').replace(/\b(\d+)\s*%/g, '$1pct ');
  s = s.replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ').trim();
  const words = s.split(' ').filter(t => t && !MATCH_STOP.has(t));
  const out = [];
  for(let i = 0; i < words.length; i++){
    const two = words[i] + ' ' + (words[i+1] || '');
    if(words[i+1] && _concepts.has(two)){ out.push(two); i++; continue; }
    if(!out.includes(words[i])) out.push(words[i]);
  }
  return out;
}
const _cpc = new Map();
function conceptPrefix(q){       // synonym words that start with what was typed so far (2+ letters)
  if(_cpc.has(q)) return _cpc.get(q);
  const out = new Set();
  if(q.length >= 2) _concepts.forEach((ids, w) => { if(w.length > q.length && (w.startsWith(q) || stripAr(w).startsWith(q))) ids.forEach(x => out.add(x)); });
  _cpc.set(q, out); return out;
}
const _cc = new Map();
const cOf = t => { let c = _cc.get(t); if(!c){ c = conceptsOf(t); _cc.set(t, c); } return c; };

// ---- phonetic key: lets «اونو» match «UNO», «كومبوسيت» match «composite», «بيسكو» match «Bisco»
const AR2LAT = {'ب':'b','ت':'t','ث':'s','ج':'g','ح':'h','خ':'k','د':'d','ذ':'z','ر':'r','ز':'z','س':'s','ش':'s','ص':'s','ض':'d','ط':'t','ظ':'z','غ':'g','ف':'f','ق':'k','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','پ':'b','ڤ':'f','گ':'g','ڨ':'g','ا':'A','ع':'A','و':'U','ي':'I','ء':''};
// key with 3 vowel classes (A / I / U) so «اونو» = UNO but ≠ ENA
const _pk = new Map();
function phonKey(tok){
  if(_pk.has(tok)) return _pk.get(tok);
  const r = phonKey0(tok); _pk.set(tok, r); return r;
}
function phonKey0(tok){
  let s = normAr(tok);
  if(/[\u0600-\u06FF]/.test(s)){
    s = s.replace(/^ا(?=[وي])/, '').replace(/^ال(?=[\u0600-\u06FF]{3})/, '');
    s = s.replace(/[\u0600-\u06FF]/g, ch => (AR2LAT[ch] != null ? AR2LAT[ch] : ''));
  } else {
    s = s.replace(/ph/g,'f').replace(/th/g,'t').replace(/sh|ch/g,'s').replace(/kh/g,'k').replace(/gh/g,'g').replace(/ck/g,'k').replace(/qu/g,'k')
      .replace(/x/g,'ks').replace(/c(?=[eiy])/g,'s').replace(/[cq]/g,'k').replace(/p/g,'b').replace(/v/g,'f').replace(/j/g,'g')
      .replace(/[ae]/g, m => m === 'a' ? 'A' : 'I').replace(/[iy]/g,'I').replace(/[ouw]/g,'U');
  }
  s = s.replace(/z/g,'s').replace(/[^a-zAIU0-9]/g,'');
  s = s.replace(/[AIU]+/g, m => m[0]).replace(/(.)\1+/g, '$1');     // vowel run -> first vowel; doubled letters -> one
  if(s.length > 3) s = s.replace(/[AIU]$/, '');
  return s;
}
const skel = k => k.replace(/[AIUh]/g, '');
function lev1(a, b){   // true when edit distance <= 1
  if(Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while(i < a.length && j < b.length){
    if(a[i] === b[j]){ i++; j++; continue; }
    if(++d > 1) return false;
    if(a.length > b.length) i++; else if(b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
// similarity of two tokens: 1 exact, 0.9 sounds the same, 0.85 start of the word, 0.8 nearly the same sound
function tokSim(q, t){
  if(q === t) return 1;
  if(stripAr(q) === stripAr(t)) return 0.97;
  const cq = cOf(q); if(cq.size){ const ct = cOf(t); for(const x of cq) if(ct.has(x)) return 0.95; }
  if(t.length === 1 && LETW[q] === t) return 0.95;      // «زد» = Z , «سي» = C
  if(q.length <= 2 && !/\d/.test(q)){                                   // typing the first letters: words that start with them
    if(t.startsWith(q) || stripAr(t).startsWith(q)) return 0.8;
    if(t.includes(' ') && t.split(' ').some(x => x.startsWith(q))) return 0.8;
    const cp = conceptPrefix(q); if(cp.size){ const ct = cOf(t); for(const x of cp) if(ct.has(x)) return 0.7; }
    const pq = phonKey(q), pt = phonKey(t);
    return (pq && /[a-z]/.test(pq) && pt.startsWith(pq)) ? (pq.length >= 2 ? 0.75 : 0.6) : 0;    // «ك» also finds Composite, «c» also finds كومبوزيت
  }
  if(/\d/.test(q) || /\d/.test(t)) return t.startsWith(q) ? (q.length >= 3 ? 0.85 : 0.7) : 0;   // sizes/shades: whole number or the start of it while typing
  const pq = phonKey(q), pt = phonKey(t);
  if(pq.length >= 2 && pq === pt) return 0.9;
  const sq = skel(pq), st = skel(pt);
  if(sq.length >= 4 && sq === st) return 0.9;
  if(q.length >= 3 && t.startsWith(q)) return 0.85;
  if(pq.length >= 2 && pt.length > pq.length && pt.startsWith(pq) && /[a-z]/.test(pq)) return 0.8;   // «اون» -> UNO
  if(pq.length >= 6 && lev1(pq, pt)) return 0.8;
  const cp = conceptPrefix(q); if(cp.size){ const ct = cOf(t); for(const x of cp) if(ct.has(x)) return 0.75; }   // «جلا» -> جلافز -> جوانتي
  return 0;
}
// spoken numbers / letters -> written: «زد ثري فيفتي» -> z350 , «باند خمسة» -> باند 5
const NUMW = {'زيرو':0,'zero':0,'صفر':0,'ون':1,'one':1,'واحد':1,'تو':2,'two':2,'اتنين':2,'اثنين':2,'ثري':3,'تري':3,'three':3,'تلاته':3,'ثلاثه':3,'فور':4,'four':4,'اربعه':4,'فايف':5,'five':5,'خمسه':5,'سكس':6,'six':6,'سته':6,'سفن':7,'seven':7,'سبعه':7,'ايت':8,'eight':8,'تمانيه':8,'ثمانيه':8,'ناين':9,'nine':9,'تسعه':9,'تن':10,'ten':10,'عشره':10,'حداشر':11,'اتناشر':12,'طلاشر':13,'تلتاشر':13,'اربعتاشر':14,'اربعطاشر':14,'ستاشر':16,'سطاشر':16,'سبعتاشر':17,'سبعطاشر':17,'تمنتاشر':18,'تمنطاشر':18,'تسعتاشر':19,'تسعطاشر':19,'twelve':12,'تولف':12,'خمستاشر':15,'fifteen':15,'فيفتين':15,'تونتي':20,'twenty':20,'عشرين':20,'ثيرتي':30,'تيرتي':30,'thirty':30,'تلاتين':30,'ثلاثين':30,'خمسه وعشرين':25,'خمسطاشر':15,'عشرين':20,'فورتي':40,'forty':40,'اربعين':40,'اتنين':2,'ثلاث':3,'تلات':3,'خمس':5,'ست':6,'سبع':7,'تمن':8,'تسع':9,'عشر':10,'فيفتي':50,'fifty':50,'خمسين':50,'سكستي':60,'sixty':60,'ستين':60,'سفنتي':70,'seventy':70,'سبعين':70,'ايتي':80,'eighty':80,'تمانين':80};
const LETW = {'اي':'a','ايه':'a','زد':'z','زي':'z','اتش':'h','كيه':'k','كي':'k','ام':'m','ار':'r','بي':'b','سي':'c','دي':'d','تي':'t','اكس':'x','واي':'y','جي':'g','اف':'f','ان':'n','يو':'u'};
function spokenNorm(q){
  const toks = normAr(q).split(/\s+/).filter(Boolean).map(t => NUMW[t] != null ? String(NUMW[t]) : t);
  const out = [];
  for(let i = 0; i < toks.length; i++){
    let t = toks[i];
    if(/^\d$/.test(t) && /^[1-9]0$/.test(toks[i+1] || '')){ t = t + toks[i+1]; i++; }          // ثري فيفتي -> 350
    else if(/^[2-9]0$/.test(t) && /^[1-9]$/.test(toks[i+1] || '')){ t = String(+t + +toks[i+1]); i++; }
    const prev = out[out.length - 1];
    if(/^\d+$/.test(t) && prev && prev.letter){ prev.v += t; prev.letter = false; continue; }       // زد 350 -> z350
    out.push({ v: LETW[t] && /^\d/.test(toks[i+1] || '') ? LETW[t] : t, letter: !!(LETW[t] && /^\d/.test(toks[i+1] || '')) });
  }
  return out.map(o => o.v).join(' ');
}
function buildIndex(items, nameOf, usageOf){
  const df = new Map();
  const rows = items.map(it => { const nm = nameOf(it); const toks = sTokens(nm); toks.forEach(t => df.set(t, (df.get(t) || 0) + 1)); return { it, nm, toks, utoks: usageOf ? sTokens(usageOf(it) || '') : [], tri: _trigrams(nm) }; });
  const N = Math.max(1, rows.length);
  return { rows, w: t => Math.log(1 + N / (df.get(t) || 0.5)) };
}
function coverage(q, toks, w){
  if(!toks.length) return 0;
  const sim = u => { let b = 0; toks.forEach(x => { const s = tokSim(u, x); if(s > b) b = s; }); return b; };
  const bests = q.map(t => {
    let best = sim(t);
    if(best < 0.8 && t.length >= 6 && !t.includes(' ')) for(let k = 3; k <= t.length - 3; k++){ const v = Math.min(sim(t.slice(0, k)), sim(t.slice(k))) * 0.9; if(v > best) best = v; }   // «ميتابوند» = Meta + بوند
    return best;
  });
  for(let i = 0; i + 1 < q.length; i++){            // «ايفر اكس» = everX
    const j = sim(q[i] + q[i+1]);
    if(j > Math.max(bests[i], bests[i+1])){ bests[i] = j; bests[i+1] = j; }
  }
  let got = 0, tot = 0;
  q.forEach((t, i) => { const wt = Math.min(w(t), 4) + 0.5; tot += wt; got += wt * bests[i]; });
  return tot ? got / tot : 0;
}
// SEARCH: returns { hits:[{it,score}], related:[{it,score}] }  — related = same kind as the best hits
function smartSearch(query, items, nameOf, usageOf, limit){
  query = spokenNorm(query);
  const q = sTokens(query); if(!q.length) return { hits: [], related: [] };
  const { rows, w } = buildIndex(items, nameOf, usageOf);
  const qt = _trigrams(query);
  const scored = rows.map(r => {
    let score = coverage(q, r.toks, w);
    score = Math.max(score, 0.85 * _dice(qt, r.tri), 0.7 * coverage(q, r.utoks, w));
    const nn = normAr(r.nm);
    if(nn.startsWith(normAr(query).trim())) score += 0.05; else if(nn.includes(normAr(query).trim())) score += 0.03;
    return { r, it: r.it, score };
  });
  const hits = scored.filter(x => x.score >= 0.55).sort((a, b) => b.score - a.score || a.r.nm.length - b.r.nm.length);
  // same kind: items whose first word means the same as a top hit's first word (e.g. other composites, other gloves)
  const heads = new Set(); hits.slice(0, 3).forEach(h => { const hd = h.r.toks[0]; if(hd && q.some(t => tokSim(t, hd) >= 0.9)) heads.add(hd); });
  const inHits = new Set(hits.map(h => h.it));
  const related = heads.size ? scored.filter(x => !inHits.has(x.it) && x.r.toks[0] && [...heads].some(h => tokSim(h, x.r.toks[0]) >= 0.9))
    .sort((a, b) => a.r.nm.localeCompare(b.r.nm, 'ar')) : [];
  const strip = a => a.map(x => ({ it: x.it, score: Math.min(1, x.score) }));
  return { hits: strip(limit ? hits.slice(0, limit) : hits), related: strip(limit ? related.slice(0, limit) : related) };
}
function searchItems(query, items, nameOf, limit){ return smartSearch(query, items, nameOf, null, limit).hits; }

// ---- speech capture
function geminiPrompt(vocab){
  return 'أنت بتكتب كلام موظف في عيادة أسنان مصرية بيدوّر على صنف في المخزن. اكتب اللي اتقال بالظبط بدون أي إضافة.\n' +
    'مهم: لو ذكر اسم صنف أو ماركة من القايمة دي، اكتبه بنفس الكتابة اللي في القايمة (الأسماء الإنجليزي تفضل بحروف إنجليزي، مثلاً «أونو» تتكتب UNO، و«زد ثري فيفتي» تتكتب Z350).\n' +
    'الأرقام اكتبها أرقام. ممنوع تكتب أي شرح أو علامات تنصيص.\n\nقايمة الأصناف:\n' + vocab.join('\n');
}
async function geminiTranscribe(blob, mime, apiKey, vocab){
  const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onloadend = () => { const s = r.result || ''; res(s.substring(s.indexOf(',') + 1)); }; r.onerror = rej; r.readAsDataURL(blob); });
  let last = null;
  for(const model of ['gemini-flash-latest', 'gemini-flash-lite-latest']){
    try{
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: (mime || 'audio/webm').split(';')[0], data: b64 } }, { text: geminiPrompt(vocab) }] }], generationConfig: { temperature: 0 } }), signal: ctl.signal
      }).finally(() => clearTimeout(to));
      if(!res.ok) throw new Error('Gemini ' + res.status);
      const j = await res.json();
      const t = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts[0] && j.candidates[0].content.parts[0].text;
      if(t) return t.replace(/["'«»]/g, '').trim();
    }catch(e){ last = e; }
  }
  throw last || new Error('Gemini');
}
// opts: { engine:'auto'|'native'|'gemini', apiKey, vocab, silenceMs, maxMs, onState(text), onText(text), onLevel(0..1), onDone(text), onError(msg) }
function listen(opts){
  const silenceMs = opts.silenceMs || 2500, maxMs = opts.maxMs || 30000;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let engine = opts.engine || 'auto';
  if(engine === 'auto') engine = opts.apiKey ? 'gemini' : 'native';
  if(engine === 'native' && !SR) engine = 'gemini';
  if(engine === 'gemini' && !opts.apiKey){ opts.onError && opts.onError('مفيش مفتاح Gemini على الجهاز ده'); return { stop(){} }; }
  let finished = false;
  const done = t => { if(finished) return; finished = true; opts.onDone && opts.onDone((t || '').trim()); };

  if(engine === 'native'){
    const rec = new SR(); rec.lang = 'ar-EG'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    const finals = []; let interim = '', spoke = false, last = Date.now(); const t0 = Date.now(); let wantStop = false;
    const addFinal = t => { t = t.trim(); if(!t) return; const p = finals[finals.length - 1]; if(p && t.startsWith(p)) finals[finals.length - 1] = t; else if(!(p && p.startsWith(t))) finals.push(t); };
    const cur = () => (finals.join(' ') + ' ' + interim).replace(/\s+/g, ' ').trim();
    rec.onresult = e => { interim = ''; for(let i = e.resultIndex; i < e.results.length; i++){ const t = e.results[i][0].transcript; if(e.results[i].isFinal) addFinal(t); else interim += ' ' + t; } spoke = true; last = Date.now(); opts.onText && opts.onText(cur()); };
    rec.onerror = e => { if(e.error === 'no-speech' || e.error === 'aborted') return; if(e.error === 'not-allowed'){ wantStop = true; clearInterval(tick); opts.onError && opts.onError('اسمح للبرنامج يستخدم الميكروفون'); finished = true; } };
    rec.onend = () => {
      if(finished) return;
      if(!wantStop && Date.now() - t0 < maxMs && (!spoke || Date.now() - last < silenceMs)){ try{ rec.start(); return; }catch(e){} }   // phone stopped by itself: keep listening
      clearInterval(tick); done(cur());
    };
    const tick = setInterval(() => { if((spoke && Date.now() - last > silenceMs) || Date.now() - t0 > maxMs){ wantStop = true; try{ rec.stop(); }catch(e){ clearInterval(tick); done(cur()); } } }, 250);
    opts.onState && opts.onState('🎙️ اتكلم براحتك… هوقف لوحدي لما تسكت ثانيتين ونص');
    try{ rec.start(); }catch(e){ clearInterval(tick); opts.onError && opts.onError('تعذر تشغيل الميكروفون'); finished = true; }
    return { engine, stop(){ wantStop = true; try{ rec.stop(); }catch(e){} } };
  }

  // gemini: record, wait for a real pause (adaptive to room noise), then transcribe with the item list as vocabulary
  let api = { engine, stop(){ wantStop = true; if(mr && mr.state === 'recording') mr.stop(); } };
  let mr = null, wantStop = false;
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(stream => {
    let mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg', 'audio/mp4'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
    try{ mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }catch(e){ mr = new MediaRecorder(stream); }
    const chunks = []; mr.ondataavailable = e => { if(e.data && e.data.size) chunks.push(e.data); };
    const AC = window.AudioContext || window.webkitAudioContext; let ac = null, iv = null;
    const t0 = Date.now(); let floor = null, spoke = false, quietSince = null;
    if(AC){
      ac = new AC(); const src = ac.createMediaStreamSource(stream); const an = ac.createAnalyser(); an.fftSize = 512; src.connect(an);
      const buf = new Uint8Array(an.fftSize);
      iv = setInterval(() => {
        an.getByteTimeDomainData(buf); let sum = 0; for(let i = 0; i < buf.length; i++){ const v = (buf[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / buf.length);
        if(Date.now() - t0 < 500){ floor = floor == null ? rms : Math.max(floor, rms); return; }   // measure room noise first
        const thr = Math.max(0.02, (floor || 0.01) * 2.2);
        opts.onLevel && opts.onLevel(Math.min(1, rms / (thr * 3)));
        if(rms > thr){ spoke = true; quietSince = null; }
        else if(spoke){ quietSince = quietSince || Date.now(); if(Date.now() - quietSince > silenceMs && mr.state === 'recording') mr.stop(); }
        if(Date.now() - t0 > maxMs && mr.state === 'recording') mr.stop();
      }, 100);
    }
    const cleanup = () => { clearInterval(iv); try{ ac && ac.close(); }catch(e){} stream.getTracks().forEach(t => t.stop()); };
    mr.onstop = async () => {
      cleanup();
      const blob = new Blob(chunks, { type: mr.mimeType || mime || 'audio/webm' });
      if(blob.size < 1500){ opts.onError && opts.onError('ماسمعتش صوت كفاية — قرّب الموبايل واتكلم تاني'); finished = true; return; }
      opts.onState && opts.onState('⏳ بفهم الكلام…');
      try{ const t = await geminiTranscribe(blob, blob.type, opts.apiKey, opts.vocab || []); opts.onText && opts.onText(t); done(t); }
      catch(e){ opts.onError && opts.onError('تعذر تحويل الصوت (' + (e.message || e) + ')'); finished = true; }
    };
    mr.start(250);
    opts.onState && opts.onState('🎙️ اتكلم براحتك… هوقف لوحدي لما تسكت ثانيتين ونص');
  }).catch(() => { opts.onError && opts.onError('اسمح للبرنامج يستخدم الميكروفون'); finished = true; });
  return api;
}

window.SmartVoice = { smartSearch, sTokens, conceptsOf, spokenNorm, normAr, matchTokens, phonKey, tokSim, searchItems, listen, geminiPrompt };
})();
