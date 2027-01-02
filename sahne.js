// Sahne: şarkının sözleri bütün sayfaya tebeşirle yazılır, sözde geçen şey de çizgi çizgi resmedilir. Sahne açıkken Rude çekilir, sayfa bütünüyle resme kalır.
// Sözler şarkının kendi dilinde, olduğu gibi yazılır.
// Çizimler. Her şarkının kendi dört resmi vardır, hangileri olduğu şifreli listede "cizim" alanında durur ve başka şarkıda çıkmaz.
const ESKI_CIZIM = ["gece", "galaksi", "gezegen", "ay", "yildiz", "goz", "deniz", "yagmur", "kus", "cicek", "ates", "gunes", "saat", "yol", "balon", "ucurtma", "kagitucak", "araba", "kapi", "ev", "kelebek", "agac", "fener", "plak", "mum", "salincak", "telefon", "tac", "balik", "merdiven", "dag", "anahtar", "sise", "kadeh", "sehir", "lamba", "kedi", "bisiklet", "elmas", "telkuslari", "zarf", "gul", "kumsaati", "kopru", "pusula", "karahindiba", "ampul", "kahve", "pencere"];
// Listede resmi belirtilmemiş (yeni eklenen) şarkılara buradan dağıtılır. Kelimeler şarkının sözüyle en çok tutanı seçer.
const YEDEK_CIZIM = {
  ay: "=ay =ayı =ayın moon gece =night =tonight 夜 月",
  yildiz: "yıldız =star =stars =shine 星",
  cicek: "çiçek flower =gül bahar aşk sevda 花",
  gece: "rüya dream =sleep 夢",
  galaksi: "=sky sonsuz evren uzay gökyüzü =space 空",
  balon: "=up =air =high uç 風",
  kagitucak: "=away =goodbye =gitti =go mektup",
  agac: "=fall yaprak sonbahar orman =tree",
  plak: "şarkı =song =music =dance dans 歌",
  salincak: "çocuk =child =young =baby",
  sise: "deniz dalga =sea ocean 海",
  anahtar: "=open =door =secret =find",
  kedi: "=alone yalnız =wait =stay",
  ampul: "düşün =think =know =mind ışık =light",
  pusula: "=way =lost =follow yol =road",
  fide: "=new =start =grow =life hayat",
};
// Kelimenin başına bakılır. "=" ile başlayan kelime tam olmalı. Japonca boşluksuzdur, satırın içinde aranır.
function kelimeVar(metin, kelimeler) {
  // İngilizce "I" ile Türkçe "I" ayrı küçülür, ikisine de bakılır.
  const k = [metin.toLocaleLowerCase("tr"), metin.toLowerCase()].flatMap(s => s.replace(/['’]\p{L}*/gu, "").split(/[^\p{L}]+/u)).filter(Boolean);
  return kelimeler.split(" ").reduce((n, s) => n + (s && k.some(x => /[\u3040-\u9fff]/.test(s) ? x.includes(s) : s[0] === "=" ? x === s.slice(1) : x.startsWith(s)) ? 1 : 0), 0);
}
// Şarkı için [[resim, kelimeler]]. Listede yoksa yedeklerden, öteki yeni şarkılarınkine değmeden dört tane ayrılır.
function cizimBul(sarki, hepsi) {
  if (sarki.cizim?.length) return sarki.cizim;
  const dolu = new Map(Object.keys(YEDEK_CIZIM).map(k => [k, 0]));
  for (const s of hepsi.filter(s => s.soz && !s.cizim?.length && !s.zambak && !s.takanaka && !s.evren)) {
    const sec = [...dolu.keys()].map((k, i) => [dolu.get(k) * 1000 - kelimeVar(s.soz, YEDEK_CIZIM[k]) * 20 + i, k]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]);
    if (s.url === sarki.url) return sec.map(k => [k, YEDEK_CIZIM[k]]);
    for (const k of sec) dolu.set(k, dolu.get(k) + 1);
  }
  return Object.entries(YEDEK_CIZIM).slice(0, 4);
}
// Şarkının dünyası. Listede yoksa adından hep aynı ikili seçilir, kullanılmış ikililere girilmez.
const GOKLER = ["yildiz", "ay", "bulut", "yagmur", "kar", "gunes", "baloncuk", "nota", "yaprak", "kus", "konfeti", "lamba", "girdap", "kuyruklu"];
const ZEMINLER = ["tepe", "deniz", "sehir", "orman", "cayir", "yol", "oda", "col", "sahne", "uzay", "dag", "sualti", "cit", "kiyi", "ray", "cati"];
function ortamBul(sarki, hepsi) {
  if (sarki.ortam) return sarki.ortam.split(" ");
  const dolu = new Set(hepsi.map(s => (s.ortam || "").split(" ").slice(0, 2).join(" ")));
  let n = [...sarki.url].reduce((a, h) => (a * 31 + h.codePointAt(0)) % 99991, 7), cift;
  for (let i = 0; i < 224; i++, n++) { cift = [GOKLER[n % 14], ZEMINLER[Math.floor(n / 14) % 16]]; if (!dolu.has(cift.join(" "))) break; }
  const his = { huzun: "huzun", sinir: "firtina", mutluluk: "nese", huzur: "sakin" }[sarki.mod];
  return his ? [...cift, his] : cift;
}
// Söz metni: düz satırlar ya da LRC ([dk:sn.ss] satır). Zamanı olmayan satırlar şarkıya yayılır.
function sozOku(metin, sure = 240) {
  const l = [];
  let zamanli = false;
  for (const ham of metin.split(/\r?\n/)) {
    const z = [...ham.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)], s = ham.replace(/\[[^\]]*\]/g, "").trim();
    if (z.length) { zamanli = true; for (const m of z) l.push({ t: +m[1] * 60 + +m[2].replace(":", "."), metin: s }); }
    else if (s) l.push({ t: null, metin: s });
  }
  if (zamanli) return l.filter(x => x.t != null).sort((a, b) => a.t - b.t);
  const bas = sure * .07, top = l.reduce((t, x) => t + 12 + x.metin.length, 0);
  let t = bas;
  for (const x of l) { x.t = t; t += (12 + x.metin.length) / top * sure * .86; }
  return l;
}
// Hangi saniyede hangi resme, hangi kadrajla geçileceği. Resim sözünden az önce gelir. Aynı resim yeniden gelirse kadrajı değişir.
const OMUR_SN = 10, KADRAJ_SIRA = [0, 5, 1, 4, 6, 3, 2];
function sozPlani(satirlar, cizim) {
  const sozlu = satirlar.filter(s => s.metin), plan = [], son = {}, kac = {};
  if (!sozlu.length) return { bas: 1e9, soz: 1e9, plan };
  const ilk = sozlu[0].t, bitis = sozlu.at(-1).t;
  // Başta Rude görünür. Giriş uzunsa 12. saniyeden sonra resimler başlar.
  const bas = Math.min(Math.max(0, ilk - 2), 12), an = sozlu.map(s => ({ ...s }));
  // Uzun çalgı bölümlerinde de resimler sürer.
  for (let i = -1; i < sozlu.length; i++) for (let t = i < 0 ? bas : sozlu[i].t + OMUR_SN; t < (i < 0 ? ilk - 6 : (sozlu[i + 1]?.t ?? bitis + 200) - 6); t += OMUR_SN) an.push({ t, metin: "" });
  an.sort((a, b) => a.t - b.t);
  let simdi = null;
  for (const s of an) {
    const once = plan.at(-1), uyan = s.metin ? cizim.map(([k, l]) => [kelimeVar(s.metin, l), k]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]) : [];
    if (once && s.t - once.t < (uyan.some(k => k !== simdi && !(son[k] > s.t - 30)) ? 6 : OMUR_SN)) continue;
    // Sözde geçen resim gelir. Az önce çıktıysa en uzun süredir görünmeyene yer verir.
    const sirali = cizim.map(x => x[0]).filter(k => k !== simdi).sort((a, b) => (son[a] ?? -1) - (son[b] ?? -1));
    const git = uyan.find(k => k !== simdi && !(son[k] > s.t - 30)) || sirali[0] || simdi;
    if (!git) continue;
    const t = Math.max(bas, s.t - 1.2), n = kac[git] = (kac[git] ?? -1) + 1;
    plan.push({ t, sekil: simdi = git, kadraj: KADRAJ_SIRA[n % 7], boya: n % 3 });
    son[git] = t;
  }
  return { bas, soz: bitis, plan };
}
const cekimPlani = (() => {
// --- Klip: her söz satırı bir çekimdir. Kelimeler oyunculara ne yapacağını, gökyüzüne ve zemine ne olacağını söyler. ---
// hareket adayları | kelimeler. Aday çoksa en uzun süredir oynanmayan seçilir.
const OYUN = {};
const HAVA = {}, YER = {};
for (const s of `konus|mister sister someone persuasion misunderstanding
saril|gentle satisfaction 守
zipla|live
ver|reciprocation
sasir|ise 気
ic|乾 みほして
don|まわれ
uzan|さしてくれ
saril|やさしく
evet|それでいい
dokun|えりもと
tut|のこらず あなた
gul|あきさせ
bak|すれてる いけれど
isaret|ひとつも
yuru|walk go going gone goin step follow path comin' ramble journey morning
kos|run rush chase escape fast flee hurry hustle race quick dash river flies fled
dans ikidans|dance dancing party swing move motion saturday disco groove rhythm sweat lounge
zipla|jump high kick happy alive free hoo woo freed fun special super amazing glorious
dus|fall drop float crash spill slip loose overboard
uc|fly soar sky angel heaven wind above heavenly bird wing ascend ascending cloud hover admiration
otur salin|sit stay seat linger rest slow lay chair still sittin' peace quite simple layin'
uyu|sleep bed tired asleep sleepless night
agla|cry tear sad sorrow blue weep miserable lonely shame blues desperation desolate miss missed missing suffer
dusun|think thought wonder believe mind understand know reason idea imagine trust doubt figure knew doing confused wisdom plan understanding consider
isaret|this that there here these those such it's point
sarki|sing song music melody voice ooh oh whoa yeah aah haa la na radio vibe uh
bagir|scream shout call name aloud yell loud blast violence command
saril|hold arm hug close near tight tender safe hug wrap warm home closer homie fit wrapped entwined body skin intimately
op|kiss lip mouth taste
eltut|together hand share us belong friend with both along lover two same touch-hand married forever always
tut|have got keep take own catch mine get grab carry gimme bring use had has valuable need
ver|give gave gift offer lend pay owed trade giving givin' deserve transaction serve
kapi|door open leave house key room opened openly knock enter into inside outside doorstep
git|away goodbye leave left apart gone far distance distant without separate nowhere
gel|come back return again closer arrive came meet reappear
bekle|wait time hour minute moment till until hesitate while late later soon last momentary day always sooner month today tomorrow day's days times five twenty decades september lately
sur|drive ride car road highway mile wheel lamborghini drivin' turn-wheel passenger travel tractor
yuz|swim sea ocean wave river fish water shore bay fishes coast
bat|sink deep down bottom drown under low beneath underneath deepest
tirman|climb up rise top raise higher hill build grow over grown raised built half growing hillside above
dovus|fight hit war punch blame against gun beat kicked bullied fought swore battered guns rough power
kir|break broken tear crash apart crack destroy punctured half split ruining torture
yan|burn fire hot flame warm heat burnin' chemistry desire summer
titre|cold shiver shake freeze ice chill tremble weak winter thin
parla|shine light golden bright gold glow sun sunshine star radiant glitter day diamond shining everlasting neon flash
kork|scare scared afraid fear danger hell devil creep weirdo phantoms worms weird demon creatures gruesome sneaky lurks
sasir|why what who how maybe whatever where when if question somehow wonder funny notion strange
hayir|no not never don't can't won't ain't nothing none isn't didn't haven't couldn't wouldn't wasn't hasn't deny resist without impossible
evet|yes right good sure agree true fine well perfect okay surely truth promise understood course
gul|smile laugh happy funny joy fun enjoy happiness beautiful pretty sweet nice sweetest charming handsome
sakla|hide secret lie cover behind pretend alibi lies lying lurk deception steal sakla
bak|look see eye watch stare find search view saw face seem vision staring watching eyes seen eyed found stares visions notice show looking
duy|listen hear sound ear heard sound hears listenin' silence
dua|pray please god faith soul beg hope knee forgive prayer surrender amends praying knees devotion hopeless wish grace
ic|drink drunk drunken bar glass wine drinking lounge poison antidote
konus|say tell talk said word speak story told asked explain letter reply ask says saying line confess stories poet tells letters today's
don|turn around spin change world round changed changing earth twist circle bend universe
kalabalik|everybody people everything all everyone they every world crowd them brothers many million others anyone each everyday survivors tons trillion town friends
kucuk|little small child kid boy girl baby young babe younger youngsters children tiny childish babe childhood lifetime brief
yalniz|alone one only single myself lonely empty lost nobody zero each self space-alone somewhere
oyna|play game chance trick toy fool try magic trying player throw odds future fools
tasi|bag pack trip travel heavy weight load baggage world-weight leaving journey package bags moving crawling
semsiye|rain storm weather tempests save wet harmless disarm
yat|die dead end kill over death dying ended ending finish ends ending's endings forgotten forget die-away wasted
yara|hurt pain scar blood cure doctor wound sick bleed heal hurts ills medicine bleeding care needs
delir|crazy mad insane head confused dizzy high-head mind haunt lose careless obsession reckless babe's wrong wrongs
guc|strong power brave stronger hard force must can could gonna gotta pressure able persist fearless stand
uzan|want need wish reach desire wanna craving hope wanted wants attention would should try-reach gotta
dokun|feel touch felt feeling finger sense feelin' touched feels connection fingers
ruya|dream dreaming dreams imagine fantasy dreamed
yurek|heart love beat inside breathe breath breathing heartbeat breathes soul hearts lungs chest breast
cicek saril ikidans|love darling honey dear loved lover romance adore lovin' valentine affection sweetheart devotion
balon|lose let fade loose released fading free lifted lost feather
foto|remember memory picture recall movies photo remind memories media reminds movie forget-me reminder past album song-memory
yaz|write line letter book page read sign rule rules stories poet plot signed story designed
it|push stop shut resist wall block stand against pressure walls stopping trying prevent
cek|pull drag rope pick steal picked stitch tie gravity thread hanging hang
yemek|cake cherry sugar eat sweet icing food eaten dinner hungry pantry salty
dolas|another some different other something thing things between through across everywhere anywhere
ayna|self mirror myself me face reflection beautiful gown dressed hair clothes blonde colour color dress leather shape
bekle|夜 夜更 時間 今 今夜 一度 最後 朝 秋
dusun|想 確 思 記憶 戸惑 知
uzan|欲 願 届 求 遠
agla|泣 憂鬱 傷 離
konus|言葉 声 伝 言 囁
ruya|夢 夢見 寝顔
saril|抱 添 連 身体 恋人
ikidans|遊 酔 乱 回 グラス
cicek|愛 恋 花束 バラ
yurek|胸 心 息 焦
bak|見守 視線 瞳 見 色
yan|焼 真夏 熱 太陽
semsiye|雨音 降 台風 雨
git|去 抜 空
eltut|手 合 同 二人 逢 私
parla|キラキラ 華 ピンク 嬉
sakla|秘 裏切 誘惑
kos|急 動 出
kalabalik|都会 街並 多
yuru|程 生 ペース
op|甘 染`.split("\n")) { const [h, l] = s.split("|"); for (const k of l.split(" ")) { const o = OYUN[k] ||= []; for (const a of h.split(" ")) if (!o.includes(a)) o.push(a); } }
for (const s of `yildiz|star stars night tonight midnight nights dark darkened 夜 今夜 夜更
ay|moon moonlight sleep sleepless
bulut|sky skies cloud air heaven heavenly above float haze breathe 空
yagmur|rain cry crying tears storm tempests weather sad 雨音 台風 降 泣
kar|cold winter snow freeze chill ice shiver bleed
gunes|sun sunshine day morning summer golden shine warm hot light bright 太陽 真夏 朝
baloncuk|sea ocean water deep drown sink river swim fish fishes bottom drink drinking
nota|sing song songs music radio sound listen melody hear aloud
yaprak|leaf leaves autumn september fall forgotten fade past 秋
kus|bird birds fly wings free dove feather angel
konfeti|party celebrate happy birthday saturday cake yeah woo hoo special jumped
lamba|dance dancing city street neon town lounge party kiss 都会 街並 グラス
girdap|crazy around spin confused mind turn world head magic dizzy haunt 乱 酔
kuyruklu|wish space dream dreams dreaming universe star heavens hope eternity 夢 願`.split("\n")) { const [h, l] = s.split("|"); for (const k of l.split(" ")) HAVA[k] ||= h; }
for (const s of `yol|road highway drive ride car miles way lamborghini drivin' street
sehir|city cities town towns neon 都会 街並
deniz|sea ocean wave float river sail swim 
kiyi|shore bay coast beach sand umi vancouver's
dag|mountain hills top climb ascending strong
tepe|hill hillside hiking high sky
orman|wood forest tree creatures haunt hunt animal
cayir|garden flower farmhouse clover country summer grow beautiful
oda|home room bed house door sleep inside kitchen pantry wall walls doorstep 寝顔
uzay|space world earth universe orbit planet star somewhere
sahne|stage sing show dance music play song movies dancing
sualti|deep bottom sink under fishes drown beneath worms
cit|farm front apart between belong fence
col|cowboys desert alone dry lonely burn hot highway-sand
ray|train leave leaving travel escape journey trip
cati|roof night neon top window midnight`.split("\n")) { const [h, l] = s.split("|"); for (const k of l.trim().split(" ")) YER[k] ||= h; }
const IKILI = new Set(["anlas", "yuzuk", "ip", "gozgoze", "fisilda", "ikidans", "saril", "op", "eltut", "ver", "dokun", "cicek", "it", "cek"]);
const BOSTA = ["sarki", "dans", "yuru", "otur", "salin", "don", "bak", "balon", "isaret", "ikidans", "eltut", "dusun", "zipla", "tasi", "foto"];
// Hikâye: yabancılar, yakınlaşma, birlikte. Sözsüz yerlerde müziğe göre sakin ya da canlı olanı oynanır.
const PERDE = [
  ["a:dolas b:otur a:yalniz b:bekle a:bak b:salin a:ruya b:yaz a:otur b:foto", "a:kos b:dans a:zipla b:don a:dans b:oyna a:don b:zipla"],
  ["ab:gel ab:otur ab:bak ab:konus ab:oyna ab:salin a:cicek ab:yemek", "ab:dans ab:zipla ab:kos ab:don ab:oyna ab:sur ab:gul"],
  ["ab:ikidans ab:eltut ab:saril ab:semsiye ab:ruya ab:foto ab:salin ab:otur", "ab:dans ab:ikidans ab:zipla ab:kalabalik ab:don ab:sur ab:parla"],
].map(l => l.map(s => s.split(" ")));
// Kendi klibi olan dünyalar: zemini bunlardan biriyse şarkı o dünyada kalır.
const TEMALAR = {
  garaj: { gok: ["garajgunduz", "garajgece", "garajyagmur"], zemin: ["garaj", "garajkapi"], son: ["a.duy", "a.yurek", "a.sarki"].map(s => s.replace(".", ":")), perde: [["a:duy a:radyo a:bak", "a:direksiyon a:sarki a:radyo"], ["a:radyo a:duy ab:gozgoze ab:konus", "a:direksiyon ab:sarki a:bagir"], ["ab:sarki a:agla ab:gozgoze a:duy a:radyo", "a:direksiyon a:bagir a:sarki a:radyo"]] },
  balo: { gok: ["balosus", "balospot", "balobaloncuk"], zemin: ["balopist", "balomasa"], son: ["ab:ikidans", "ab:saril", "ab:op"], perde: [["a:sarki a:gitar ab:ikidans ab:gozgoze", "a:gitar a:sarki ab:ikidans"], ["a:sarki ab:ikidans ab:gozgoze a:gitar", "ab:ikidans a:gitar a:sarki"], ["ab:ikidans a:sarki ab:saril a:gitar", "a:gitar ab:ikidans a:sarki ab:saril"]] },
  suc: { gok: ["gunbatimi", "neon", "helikopter"], zemin: ["sahil", "bulvar", "catilar"], son: ["ab:sur", "ab:eltut", "ab:dans", "ab:foto"], perde: [["a:yuru b:bekle a:otur b:konus a:tasi b:bak", "a:kos b:sur a:tasi b:kos a:sur b:dans"], ["ab:konus ab:gel ab:ver ab:bak ab:sur ab:ic", "ab:sur ab:kos ab:dans ab:zipla"], ["ab:sur ab:foto ab:otur ab:ic ab:eltut", "ab:sur ab:dans ab:kalabalik ab:parla ab:zipla"]] },
  maymun: { gok: ["sarmasik", "safak", "atesbocegi"], zemin: ["cangil", "selale", "tapinak"], son: ["ab:ikidans", "ab:saril", "ab:dans", "ab:salin"], perde: [["a:salin b:otur a:yemek b:tirman a:dolas b:oyna", "a:zipla b:dans a:dans b:salin a:tirman b:zipla"], ["ab:salin ab:yemek ab:gel ab:oyna ab:otur", "ab:dans ab:zipla ab:kalabalik ab:don"], ["ab:ikidans ab:salin ab:eltut ab:saril ab:oyna", "ab:dans ab:zipla ab:kalabalik ab:ikidans ab:don ab:oyna"]] },
  araba: { gok: ["kanyon", "isiklar", "bulut"], zemin: ["pist", "kasaba", "yol66"], son: ["ab:kos", "ab:yuru", "ab:don", "ab:sur"], perde: [["a:yuru b:bekle a:bak b:yuru a:ic b:don", "a:kos b:kos a:zipla b:sur a:don b:zipla"], ["ab:yuru ab:gel ab:konus ab:bak b:ic ab:sarki", "ab:kos ab:sur ab:zipla ab:don ab:dans"], ["ab:yuru ab:salin ab:konus ab:sarki ab:eltut", "ab:kos ab:sur ab:kalabalik ab:zipla ab:dans ab:don"]] },
  kiyamet: { gok: ["kiyamet", "tutulma", "kul"], zemin: ["yikik", "catlak", "lav"], son: ["ab:saril", "ab:eltut", "ab:otur", "ab:ikidans"], perde: [["a:yalniz b:bak a:dolas b:otur a:bak b:yalniz", "a:kos b:sasir a:bak b:kos a:sasir"], ["ab:bak ab:otur ab:gel ab:uzan ab:sasir", "ab:kos ab:sasir ab:dokun ab:gel"], ["ab:eltut ab:otur ab:ikidans ab:saril ab:semsiye", "ab:ikidans ab:saril ab:eltut ab:kos"]] },
};
Object.assign(TEMALAR, {
  derin: { gok: ["derinisik", "derinsuru", "derinkaranlik"], zemin: ["mercan", "batik", "cukur"], son: ["ab:yuz", "ab:eltut", "ab:sur"], perde: [["a:yuz b:yuz a:bak b:dolas a:isik", "a:yuz b:yuz a:sur"], ["ab:yuz ab:bak ab:uzan ab:dokun", "ab:sur ab:yuz ab:uzan"], ["ab:eltut ab:yuz ab:dokun ab:bak", "ab:sur ab:yuz ab:uzan"]] },
  kale: { gok: ["kalebayrak", "kalefirtina", "kaleejder"], zemin: ["surlar", "meydan", "taht"], son: ["ab:dans", "ab:eltut", "a:kral"], perde: [["a:kral b:bak a:yuru b:dua", "a:dovus b:kos a:sur"], ["ab:bak ab:konus ab:sur", "ab:sur a:dovus ab:kos"], ["ab:ikidans ab:eltut ab:sur", "ab:dans ab:sur ab:ikidans"]] },
  karavan: { gok: ["yolbatimi", "yolgece", "yolbulut"], zemin: ["asfalt", "benzin", "kampyeri"], son: ["ab:sur", "ab:kamp", "ab:eltut"], perde: [["ab:sur a:tasi b:harita a:foto", "ab:sur ab:kos"], ["ab:sur ab:kamp ab:harita ab:bak", "ab:sur ab:dans ab:kos"], ["ab:kamp ab:sur ab:ruya ab:salin", "ab:sur ab:dans ab:uzan"]] },
  tren: { gok: ["trengece", "trenkar", "trentunel"], zemin: ["peron", "vagon", "kopru"], son: ["b:git", "a:yalniz", "ab:dokun"], perde: [["a:bekle b:bak a:saat b:tasi", "ab:kos a:kork b:kos"], ["ab:sur ab:bak a:dusun b:uyu", "ab:kos ab:titre ab:uzan"], ["a:yalniz b:git ab:dokun a:bak", "a:bagir b:git ab:uzan"]] },
});
for (const k in TEMALAR) TEMALAR[k].perde = TEMALAR[k].perde.map(l => l.map(s => s.split(" ")));
const temaBul = ortam => Object.keys(TEMALAR).find(k => TEMALAR[k].zemin.includes(ortam?.[1]));
// Şarkının duygusu. yerine: o duyguya uymayan hareketin yerine geçenler, yakin: oyuncuların en çok ne kadar yaklaşacağı.
const DUYGULAR = {
  nese: { gok: ["gunes", "konfeti", "kus", "bulut", "yildiz"], son: "kavusma", yakin: 1, yerine: "agla:sasir yalniz:otur" },
  ask: { gok: ["yildiz", "ay", "kus", "kuyruklu", "gunes"], son: "kavusma", yakin: 1, yerine: "kalabalik:ikidans,salin zipla:don,salin kos:eltut,gel dovus:cek bagir:sarki guc:uzan", bosta: "sarki salin eltut ikidans bak cicek foto otur dusun yuru",
    perde: ["a:bak b:salin a:dusun b:otur a:dolas b:yaz a:cicek", "a:dolas b:don a:salin b:sarki a:yuru", "ab:gel ab:otur ab:bak ab:konus ab:salin ab:cicek ab:dokun", "ab:dokun ab:salin ab:ikidans ab:sur ab:don", "ab:ikidans ab:eltut ab:saril ab:otur ab:foto ab:ruya ab:salin", "ab:ikidans ab:don ab:saril ab:eltut ab:salin"] },
  sakin: { gok: ["ay", "yildiz", "bulut", "kuyruklu", "yaprak"], son: "uzak", yakin: .8, yerine: "kalabalik:yuru,bak zipla:uzan,bak dans:salin,yuru gul:bak bagir:sarki dovus:bak guc:uzan parla:uzan", bosta: "yuru sur bak salin duy otur dusun uzan sarki",
    perde: ["a:sur b:bak a:dusun b:duy a:yuru b:otur", "a:sur b:yuru a:uzan b:salin", "ab:sur ab:bak ab:duy ab:otur ab:yuru", "ab:sur ab:yuru ab:salin ab:uzan", "ab:sur ab:otur ab:uzan ab:salin ab:eltut ab:ruya", "ab:sur ab:eltut ab:yuru ab:uzan"] },
  buruk: { gok: ["kuyruklu", "yaprak", "lamba", "yildiz", "girdap"], son: "uzak", yakin: .75, yerine: "kalabalik:kos,uzan gul:bak zipla:kos,uzan parla:uzan evet:bak balon:uzan", bosta: "kos yuru uzan don dans bak sarki dusun dokun duy",
    perde: ["a:dolas b:bak a:dusun b:yuru a:duy b:uzan", "a:kos b:uzan a:dans b:kos a:don", "ab:bak ab:gel ab:duy ab:yuru ab:dokun", "ab:kos ab:dans ab:uzan ab:don ab:dokun", "ab:uzan ab:dokun ab:otur ab:eltut ab:bak", "ab:kos ab:dans ab:uzan ab:ikidans ab:don"] },
  ozlem: { gok: ["yildiz", "ay", "yaprak", "yagmur", "kuyruklu"], son: "uzak", yakin: .5, yerine: "kalabalik:bak,uzan zipla:uzan dans:salin,ikidans gul:bak,foto parla:uzan evet:bak oyna:foto,otur don:dolas guc:uzan yemek:otur kos:git,uzan balon:uzan", bosta: "bak uzan foto dusun otur ruya yaz dokun duy bekle salin",
    perde: ["a:foto b:bak a:yaz b:bekle a:dusun b:otur", "a:uzan b:dolas a:yuru b:bak", "ab:uzan ab:bak a:yaz b:foto ab:ruya a:duy", "ab:uzan ab:dokun ab:salin ab:yuru", "ab:dokun ab:ruya ab:uzan a:foto b:bak ab:otur", "ab:uzan ab:dokun ab:ikidans ab:salin"] },
  huzun: { gok: ["yagmur", "ay", "yaprak", "kar", "bulut"], son: "ayrilik", yakin: .45, yerine: "kalabalik:yalniz,bak zipla:uzan,bak dans:bak,otur gul:dusun,bak parla:uzan evet:dusun oyna:otur,foto don:dolas guc:titre salin:otur,bak yemek:otur ic:otur kos:git,yuru balon:uzan cicek:foto sarki:dua,duy op:dokun sur:yuru", bosta: "otur bak yalniz dusun semsiye foto uzan dua bekle duy",
    perde: ["a:yalniz b:bak a:otur b:dusun a:foto b:bekle", "a:yuru b:uzan a:agla b:dolas", "a:otur b:git ab:bak a:dusun b:yalniz ab:uzan", "a:uzan b:git ab:dokun a:agla", "b:git a:yalniz ab:bak a:foto b:dua ab:dokun", "a:agla b:git ab:uzan ab:dokun a:titre"] },
  karanlik: { gok: ["yagmur", "girdap", "ay", "yaprak", "kar"], son: "ayrilik", yakin: .35, yerine: "kalabalik:sakla,bak zipla:titre,bak dans:titre,bak gul:bak parla:uzan evet:bak oyna:sakla don:dolas salin:otur yemek:otur ic:otur balon:uzan cicek:bak sarki:duy,dua op:dokun foto:bak sur:yuru ikidans:dokun saril:dokun", bosta: "bak yalniz sakla titre dusun dolas otur kork uzan duy",
    perde: ["a:sakla b:yalniz a:bak b:dolas a:dusun", "a:titre b:bak a:kork b:dolas", "a:yalniz b:bak ab:bak a:sakla b:git", "a:titre ab:uzan b:git a:kork", "a:yalniz b:git ab:uzan a:bak a:sakla", "a:bagir b:git ab:uzan a:titre a:delir"] },
  firtina: { gok: ["yagmur", "girdap", "kuyruklu", "yaprak", "kus"], son: "uzak", yakin: .6, yerine: "kalabalik:bagir,kos salin:uzan gul:bagir yemek:bak cicek:bak ikidans:cek balon:uzan saril:cek", bosta: "kos bagir dovus uzan delir bak guc zipla dusun",
    perde: ["a:dusun b:bak a:dolas b:yalniz", "a:kos b:bagir a:dovus b:delir", "ab:bak ab:uzan ab:dolas ab:dusun", "ab:kos ab:bagir ab:cek ab:guc", "ab:uzan ab:dokun ab:bak ab:kos", "ab:kos ab:bagir ab:guc ab:delir ab:zipla"] },
};
for (const D of Object.values(DUYGULAR)) {
  D.yerine = Object.fromEntries(D.yerine.split(" ").map(s => { const [a, b] = s.split(":"); return [a, b.split(",")]; }));
  D.bosta = D.bosta ? D.bosta.split(" ") : BOSTA; if (D.perde) { const l = D.perde.map(s => s.split(" ")); D.perde = [[l[0], l[1]], [l[2], l[3]], [l[4], l[5]]]; } else D.perde = PERDE;
}
const SONLAR = { kavusma: ["ab:saril", "ab:eltut", "ab:ikidans", "ab:op", "ab:salin"], ayrilik: ["ab:git", "a:yalniz", "b:git", "b:bak", "a:agla"], uzak: ["ab:dokun", "ab:bak", "ab:uzan", "ab:salin", "ab:ruya"] };
const ACI = /\b(cry|cryin|crying|tears?|alone|lonely|goodbye|leave|leavin|leaving|left|gone|lost|lose|losing|hurts?|broke|broken|dead|die|dying|miss|hell|hate|never|end|ends|creep|weirdo|sorry|ghost|fade)\b/g, TATLI = /\b(love|loves|loving|lover|together|hold|holding|dance|dancing|kiss|forever|home|happy|baby|sunshine|heaven|smile|warm|alive|shine|golden|beautiful)\b/g;
const ERKEN = ["i", "i'm", "i'd", "i'll", "i've", "my", "me", "mine", "he", "him", "his", "私"], SEN = ["you", "you're", "you've", "you'd", "you'll", "your", "yours", "ya", "she", "her", "she's", "she'd", "baby", "babe", "君"], BIZ = ["we", "we're", "we've", "we'll", "us", "our", "they", "everybody", "together", "two", "both"];
const OLUMSUZ = new Set(["don't", "can't", "won't", "ain't", "never", "not", "no", "isn't", "didn't", "couldn't", "wouldn't", "wasn't", "haven't", "without"]);
// Çekimli kelimenin sözlükteki hali.
function kokBul(l, k) {
  const d = [k, k.replace(/'s$/, ""), k.replace(/s$/, ""), k.replace(/es$/, ""), k.replace(/(ing|in'|ed|d|er|ly)$/, ""), k.replace(/(ing|in'|ed)$/, "e"), k.replace(/(.)\1(ing|in'|ed)$/, "$1")];
  for (const a of d) if (a && Object.hasOwn(l, a)) return l[a];
  return null;
}
// Satırlardan çekim listesi: { t, son, vur: [{ t, kim, h, eksi, oz }], iki, tek, kare, nesne, gok, zemin, gecis, kam }. Bir şarkıda iki çekim aynı olmaz.
// Elle yazılmış sahne: "a.kos b.bak/uzan #2 ^ay _deniz | ..." a söyleyen, b öteki, / ötekinin aynı andaki hali, # resim, ^ gök, _ yer, | tekrarında sıradaki.
function yonetOku(m) { const r = { vur: [], oz: -1, gok: null, zemin: null }; for (const p of m.trim().split(/\s+/)) { const q = p.slice(1); if (p[0] === "#") r.oz = +q; else if (p[0] === "^") r.gok = q; else if (p[0] === "_") r.zemin = q; else if (p) { const [kim, l] = p.split("."), [h, o] = l.split("/"), y = a => a?.replace(/-$/, ""); r.vur.push({ kim: IKILI.has(y(h)) ? "ab" : kim, h: y(h), eksi: h.endsWith("-"), ...(o && !IKILI.has(y(h)) ? { o: y(o), oe: o.endsWith("-") } : {}) }); } } return r; }
// Sekiz resimli şarkıda ilk yarının resimleri önde, sonradan gelen dördü arkadadır.
const temelSay = n => n > 7 ? n - 4 : n;
function cekimPlani(satirlar, cizim, ortam, bas, yonet) {
  const sozlu = satirlar.filter(s => s.metin && s.t >= 0), cek = [];
  if (!sozlu.length) return cek;
  const resim = cizim.map(k => k[0]), temel = temelSay(resim.length), tohum = [...resim.slice(0, temel).join("") + ortam[0] + ortam[1]].reduce((a, h) => (a * 33 + h.codePointAt(0)) % 99991, 5), nk = (a, b) => { const s = Math.sin((a + tohum % 977) * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const benzersiz = [...new Set(sozlu.map(s => s.metin.toLowerCase()))], kez = {}, havuz = yonet ? yonet[0].trim().split(/\s+/).filter(Boolean) : [], hav = i => (havuz.find(p => p[0] === i) || "").slice(1).split(",").filter(Boolean);
  const kac = {}, sonra = {}, imza = new Set(), karma = (l, n) => l.map((a, i) => [nk(i, n), a]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  for (const s of sozlu) kac[s.metin.toLowerCase()] = (kac[s.metin.toLowerCase()] || 0) + 1;
  // Son: sözler tatlıysa kavuşurlar, acıysa ayrılırlar, arada kalırsa biri bir dünyada öteki başka dünyada uzanır.
  const metin = sozlu.map(s => s.metin.toLowerCase()).join(" "), fark = (metin.match(TATLI) || []).length - (metin.match(ACI) || []).length, D = DUYGULAR[ortam[2]], son = D ? D.son : fark > 4 ? "kavusma" : fark < -2 ? "ayrilik" : "uzak";
  const ilkNak = Math.min(sozlu.findIndex(s => kac[s.metin.toLowerCase()] > 1) >>> 0, Math.floor(sozlu.length * .3)), t0 = sozlu[0].t, t1 = sozlu.at(-1).t, tn = sozlu[ilkNak].t;
  // Uzun çalgıda da klip sürer.
  const an = [];
  sozlu.forEach((s, i) => { const d = sozlu[i + 1]?.t ?? s.t + 200; const e = s === sozlu.at(-1) ? 4.5 : 7.5; an.push({ ...s, son: Math.min(d, s.t + e) }); for (let t = s.t + e; t < d - 2.5; t += 5) an.push({ t, metin: "", son: Math.min(d, t + 5) }); });
  for (let t = sozlu[0].t - 5; t > bas - 4; t -= 5) an.unshift({ t: Math.max(0, t), metin: "", son: t + 5 });
  const tema = TEMALAR[temaBul(ortam)], zem = karma((tema ? tema.zemin : hav("_").length ? hav("_") : ZEMINLER).filter(z => z !== ortam[1]), 71), gok = karma((tema ? tema.gok : hav("^").length ? hav("^") : D ? D.gok : GOKLER).filter(z => z !== ortam[0]), 72);
  // "~" sözsüz bölümlerin hikâyesi, "||" ardından gelenler son sözden sonraki kapanış.
  const [hikaye, kapanis] = (yonet?.at(-1)?.[0] === "~" ? yonet.at(-1).slice(1).split("||") : ["", ""]).concat("").map(h => h ? h.split("|").map(yonetOku) : []); let anlat = 0, kapat = 0, nakNo = 0;
  let bolum = 0, dolu = 0, nakarat = null, sira = 0;
  an.forEach((s, no) => {
    const sessiz = s.metin ? null : s.t > t1 ? kapanis.length ? kapanis[kapat++ % kapanis.length] : null : hikaye.length ? hikaye[anlat++ % hikaye.length] : null, satir = s.metin && yonet?.[1 + benzersiz.indexOf(s.metin.toLowerCase())]?.split("|"), yn = sessiz ? { ...sessiz, vur: sessiz.vur.map(v => ({ ...v })) } : satir && yonetOku(satir[(kez[s.metin.toLowerCase()] = (kez[s.metin.toLowerCase()] ?? -1) + 1) % satir.length]), ham = s.metin.toLowerCase().replace(/[’‘`]/g, "'"), cin = /[\u3040-\u9fff]/.test(ham), tekrar = (kac[ham] || 0) > 1;
    // Yer: nakarat hep şarkının kendi dünyasında geçer, kıtalar başka yerlerde.
    if (no && (s.t - an[no - 1].son > 2 || dolu >= 5 || tekrar !== nakarat && dolu >= 2)) { bolum++; dolu = 0; }
    if (!dolu) { if (tekrar && !nakarat) nakNo++; nakarat = tekrar; }
    dolu++;
    const kel = cin ? [] : [...ham.matchAll(/[a-zçğıöşü']+/g)].map(m => ({ k: m[0].replace(/^'(?!cause|til|bout)/, ""), y: m.index / ham.length }));
    if (cin) for (const k of Object.keys(OYUN)) if (/[\u3040-\u9fff]/.test(k)) { const y = ham.indexOf(k); if (y >= 0 && !kel.some(q => Math.abs(q.y - y / ham.length) < .01 && q.k.length >= k.length)) kel.push({ k, y: y / ham.length }); }
    kel.sort((a, b) => a.y - b.y);
    const ben = kel.some(q => ERKEN.includes(q.k)), sen = kel.some(q => SEN.includes(q.k)), biz = kel.some(q => BIZ.includes(q.k)), sec = l => { const i = l.map((a, j) => [sonra[a] ?? -99 + nk(j, no) , a]).sort((a, b) => a[0] - b[0])[0][1]; sonra[i] = no; return i; };
    const genel = biz || ben && sen ? "ab" : sen ? "b" : ben ? "a" : ["a", "ab", "b"][Math.floor(nk(no, 3) * 3)], sure = Math.min((s.son - s.t) * .88, .8 + ham.length * (cin ? .2 : .075));
    let hepsi = [], gk = null, zm = null, oz = null;
    if (!yn) kel.forEach((q, i) => {
      gk ||= (h => h === "konfeti" && !/^(nese|ask)$/.test(ortam[2] || "nese") || h === "gunes" && ortam[2] === "karanlik" ? null : h)(kokBul(HAVA, q.k)); zm ||= kokBul(YER, q.k);
      const d = resim.findIndex((_, j) => kelimeVar(cin ? ham : q.k, cizim[j][1]) > 0);
      if (d >= 0 && !oz) oz = { i: d, t: s.t + q.y * sure };
      const l = kokBul(OYUN, q.k);
      if (!l) return;
      // Anlamı zayıf kelimeler yalnızca başka bir şey yoksa oynanır.
      const zayif = /^(it's|this|that|there|here|these|those|such|all|one|with|when|where|if|what|have|has|had|got|get|take|use|no|not|don't|can't|won't|ain't|isn't|didn't|couldn't|wouldn't|wasn't|haven't|never|can|could|must|would|should|some|other|another|thing|things|something|into|through|between|me|up|down|over|oh|ooh|yeah|i|us|them|they|only|well|go|going|way|like|who|how|why|same|maybe|know|always|need|want|wanna|gotta|gonna)$/.test(q.k);
      let kim = genel;
      for (let j = i - 1; j >= Math.max(0, i - 4); j--) { if (ERKEN.includes(kel[j].k)) { kim = "a"; break; } if (SEN.includes(kel[j].k)) { kim = "b"; break; } if (BIZ.includes(kel[j].k)) { kim = "ab"; break; } }
      const eksi = !OLUMSUZ.has(q.k) && kel.slice(Math.max(0, i - 2), i).some(z => OLUMSUZ.has(z.k));
      hepsi.push({ t: s.t + q.y * sure, kim, l, eksi, zayif });
    });
    if (hepsi.some(v => !v.zayif)) hepsi = hepsi.filter(v => !v.zayif || v.l[0] === "hayir" && !hepsi.some(z => z.eksi));
    // Vuruşlar arasında en az bir saniye kalır ki hareket okunsun.
    const vur = [], bosta = D ? D.bosta : BOSTA, uyar = h => D?.yerine[h] ? sec(D.yerine[h]) : h;
    for (const v of hepsi) { if (vur.length > 2 || vur.length && v.t - vur.at(-1).t < .95) continue; let h = uyar(sec(v.l)); if (h === "yat" && temaBul(ortam) === "kiyamet") h = sec(["sasir", "uzan", "kos", "bak"]); if (vur.at(-1)?.h === h) continue; if (!vur.length && cek.at(-1)?.vur[0].h === h) h = sec(bosta.filter(b => b !== h)); vur.push({ t: v.t, kim: IKILI.has(h) ? "ab" : v.kim, h, eksi: v.eksi }); }
    if (yn) { yn.vur.forEach((v, i) => { const e = s.t + i * (s.son - s.t) / yn.vur.length; if (!i || s.son - e > .7) vur.push({ t: e, ...v }); }); gk = yn.gok; zm = yn.zemin; if (yn.oz >= 0) oz = { i: yn.oz, t: s.t + .25 }; }
    const p = (s.t - t0) / Math.max(1, t1 - t0), perde = s.t < tn ? 0 : p < .62 ? 1 : 2, bitti = s.t > t1, yari = p >= .5 && temel < resim.length;
    // İkinci yarıda şarkının yeni resimleri gelir: önce sözü tutan, yoksa biri eski biri yeni.
    if (yari && s.metin) { const d = resim.findIndex((_, j) => j >= temel && kelimeVar(ham, cizim[j][1]) > 0); if (d >= 0) oz = { i: d, t: oz?.t ?? s.t + .25 }; else if (oz && oz.i < temel && no % 2) oz.i = temel + oz.i % (resim.length - temel); }
    let yakin = Math.max(0, Math.min(1, .05 + .85 * p + (nakarat ? .2 : 0)));
    if (son === "ayrilik" && p > .75) yakin *= Math.max(0, 1 - (p - .75) * 4);
    yakin = Math.min(yakin, D ? D.yakin : son === "uzak" ? .55 : 1);
    // Sözsüz çekim: iki hali hazırlanır, hangisinin oynanacağını başladığı andaki müzik seçer.
    let hal = null;
    if (!s.metin && !yn) {
      const yap = (l, adet) => { const n = []; for (let i = 0; i < adet; i++) { const uy = l.filter(a => !n.some(v => v.h === a.split(":")[1]) && (n.length || cek.at(-1)?.vur[0].h !== a.split(":")[1])), h = sec(uy.map(a => a.split(":")[1])), kim = uy.find(a => a.endsWith(":" + h)).split(":")[0]; n.push({ t: s.t + i * (s.son - s.t) / adet, kim: IKILI.has(h) ? "ab" : kim, h, eksi: false }); } return n; };
      hal = bitti ? [yap(tema && son === "kavusma" ? tema.son : SONLAR[son], 1)] : (tema ? tema.perde.map(l => l.map(m => D && tema !== TEMALAR.balo ? m.map(a => { const [k, h] = a.split(":"); return D.yerine[h] ? k + ":" + D.yerine[h][0] : a; }) : m)) : D ? D.perde : PERDE)[perde].map(l => yap(l, s.son - s.t > 4 ? 2 : 1));
      vur.push(...hal[0]);
    }
    if (!vur.length) { const h = oz ? uyar(sec(["bak", "isaret", "zipla", "otur", "foto"])) : sec(bosta); vur.push({ t: s.t, kim: IKILI.has(h) ? "ab" : genel, h, eksi: false }); }
    vur[0].t = s.t;
    const ikiMi = l => l.some(v => v.kim === "ab" || v.o) || l.some(v => v.kim !== l[0].kim), iki = s.metin && !yn && genel === "ab" || ikiMi(vur);
    const kisa = s.son - s.t < 1.5, adaylar = karma(kisa ? [1, 2, 4, 5, 6] : iki ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6, 7], no + 200).filter(k => !yn || yn.oz >= 0 || k !== 3), once = cek.at(-1);
    const c = { t: s.t, son: s.son, vur, iki, tek: iki ? null : vur[0].kim, oz, metin: s.metin, no, perde, yakin, nakarat, nakNo, yari, bitti, hal: hal && hal.map(l => ({ vur: l, iki: ikiMi(l), tek: ikiMi(l) ? null : l[0].kim })), zemin: yn && zm || (nakarat ? ortam[1] : !tema && zm || zem[bolum % zem.length]), gok: (yn || !tema) && gk || (nakarat ? ortam[0] : gok[bolum % gok.length]), gecis: no ? (once?.gecis + 1 + Math.floor(nk(no, 5) * 4)) % 6 : 5, kam: Math.floor(nk(no, 6) * 7) };
    let bulundu = false;
    for (let d = 0; d < 12 && !bulundu; d++) for (const k of adaylar) {
      if (once && k === once.kare) continue;
      const sirali = yari ? resim.slice(temel).flatMap((_, j) => j < temel ? [temel + j, j] : [temel + j]) : resim.slice(0, temel).map((_, j) => j), n = resim.length ? [oz ? oz.i : sirali[(sira + d) % sirali.length]] : [], n0 = Math.max(0, sirali.indexOf(n[0])); for (let j = 1; j < Math.min(3, sirali.length); j++) n.push(sirali[(n0 + j + (d > 5 ? 1 : 0)) % sirali.length]);
      const im = [(hal ? hal.flat() : vur).map(v => v.kim + v.h + (v.eksi ? "-" : "") + (v.o ? "/" + v.o : "")).join(), k, [...new Set(n)].join(), c.zemin, c.gok].join("|");
      if (imza.has(im)) continue;
      imza.add(im); c.kare = bitti && !tema && son === "uzak" && !(no % 2) && iki ? 8 : k; c.nesne = [...new Set(n)]; c.imza = im; bulundu = true; break;
    }
    if (!bulundu) { c.kare = adaylar[0]; c.nesne = resim.map((_, i) => i).slice(yari ? temel : 0).slice(0, 3); c.imza = "x" + no; }
    sira++;
    cek.push(c);
  });
  // Son söz satırında da oyuncular hikâyelerini bitirir.
  cek.sonu = D || !tema ? son : "kavusma"; cek.duygu = D ? ortam[2] : "nese"; cek.tema = temaBul(ortam);
  return cek;
}
cekimPlani.temel = temelSay;
cekimPlani.tema = temaBul;
return cekimPlani;
})();
// Satır satır çizim dili. Her çizgi ";" ile ayrılır: renk (a ak, k kızıl, s sarı, m mavi; büyük harf ince çizgi), "~" kıvrımlı, "o" çember (x y r [ry] [açılar]),
// "i" aynadaki eşiyle, "xN,dx,dy" yan yana N kez, "rN,x,y" çevresinde N kez. Sayılar onda birdir. "@" ardından gelen çizgilerin hareketidir:
// s sallanır, h yarım sarkaç, d döner, b yukarı aşağı, y sağa sola, n hafifçe büyür, p yanar söner, u süzülüp kaybolur.
const CIZIM = {
  // Şarkıların ikinci yarısında gelen resimler: her şarkıya dört tane daha.
  pil: "@b .04 1;a -6 -10 6 -10 6 12 -6 12 -6 -10;s -2.5 -10 -2.5 -13 2.5 -13 2.5 -10;@p 2;k -4 7 4 7 4 10 -4 10 -4 7;s -4 2.5 4 2.5 4 5.5 -4 5.5 -4 2.5;m -4 -2 4 -2 4 1 -4 1 -4 -2;a i 9 -4 12 -6;a i 9 2 12.5 2",
  kronometre: "a o 0 2 10;A o 0 2 8;k -2 -8 -2 -11.5 2 -11.5 2 -8;s -3.5 -13.5 3.5 -13.5;a 7.5 -6 10 -8.5;A r12,0,2 0 -5 0 -3.5;@d 0 2 .8;k 0 2 0 -5;@-;s o 0 2 1",
  cuzdan: "s -12 -5 10 -5 10 10 -12 10 -12 -5;S -10.5 -3.5 8.5 -3.5;k 4 0 12 0 12 5 4 5 4 0;a o 7 2.5 .9;@b .06 1.6;m -9 -5 -7 -11 6 -11 7 -5;M o -.5 -8 1.6;m -5 -11 -3 -14 9 -12.5 9 -5",
  kaykay: "@s 0 4 .07 1.6;k~ -14 -2 -11 2 -7 3 7 3 11 2 14 -2;k~ -14 -3.5 -11 .2 -7 1.2 7 1.2 11 .2 14 -3.5;s i o 7 6 2.3;A i o 7 6 .8;@u -5 0 .5;m -14 5 -18 5;m -14 8 -17 8",
  cilek: "@s 0 -9 .06 1;k~ 0 12 -8 4 -9 -4 -4 -7 0 -6 4 -7 9 -4 8 4 0 12;m -7 -7 -3 -8 0 -12 3 -8 7 -7 3 -5 0 -6.5 -3 -5 -7 -7;S x3,4,0 -4 -2 -4 -.5;S x2,4,0 -2 2 -2 3.5;S 0 6 0 7.5;S i 5.5 1 5.5 2.3",
  mikser: "a -12 -10 8 -10 11 -7 11 -3 -12 -3 -12 -10;a 4 -3 7 10 12 10 11 -3;k o -3 -6.5 1.4;a -10 12 13 12;s~ -14 3 -12 11 -6 12 0 11 2 3;s -14 3 2 3;@d -6 1 .0;@y .04 7;m~ -6 -3 -9 2 -6 7 -3 2 -6 -3;M -6 -3 -6 7",
  merdane: "@s 0 0 .16 1.4;s~ -8 5 -9 1 -7 -1 6 -7 9 -6 10 -2 8 0 -5 6 -8 5;k -8.5 3 -13.5 5.5;k 9.5 -4 14.5 -6.5;S -5 2.5 5 -2.5;@u 0 -3 .3;a o -4 -6 .6;a o 2 -9 .6;a o 7 5 .6",
  kurabiye: "s~ 0 -10 -7 -7.5 -10 0 -7 7.5 0 10 7.5 7 10 1 6.5 1.5 6 -2 3 -3 3.5 -7 0 -10;k o -4 -3 1.5;k o -2 4 1.6;k o 3 5.5 1.2;k o -6 2 1;k o -.5 -6 1;@u 1.5 4 .4;s o 9 -5 .7;s o 11 -2 .5",
  cerceve: "@s 0 -15 .05 .9;s -10 -7 10 -7 10 12 -10 12 -10 -7;s -7.5 -4.5 7.5 -4.5 7.5 9.5 -7.5 9.5 -7.5 -4.5;A -10 -7 -7.5 -4.5;A 10 -7 7.5 -4.5;A -10 12 -7.5 9.5;A 10 12 7.5 9.5;a 0 -15 -6 -7;a 0 -15 6 -7;@p .8;M~ -3 6 -3 2 0 1 3 2 3 6;M o 0 -1.5 2",
  postakutu: "m~ -8 -10 -10 -5 -10 1 8 1 8 -5 6 -10 -8 -10;m~ -8 -10 -6 -8 -6 1;a -2 1 -2 13;a 1.5 1 1.5 13;@s 6 -4 .25 .8;k 6 -4 6 -12 11 -12 11 -9 6 -9;@b .07 1.3;a -15 -5 -9 -5 -9 -1 -15 -1 -15 -5;A -15 -5 -12 -2.7 -9 -5",
  sandalye: "s -6 -13 -6 12;s 5 -13 5 2;s -6 -13 5 -13;S -6 -9 5 -9;S -6 -5 5 -5;k -6 2 5 2 9 5 -3 5 -6 2;s -3 5 -3 13;s 9 5 9 13;s 5 5 5 11",
  kazak: "@s 0 -11 .05 .9;k -5 -10 -12 -4 -14 6 -10 7 -8 0 -8 11 8 11 8 0 10 7 14 6 12 -4 5 -10 2 -8 -2 -8 -5 -10;s x4,4,0 -7.5 2 -5.5 0 -3.5 2;s x4,4,0 -7.5 5 -5.5 3 -3.5 5;A -8 9 8 9;A i 10.3 5 13.7 4",
  yastik: "@n 0 0 .04 1;a~ -12 -8 -4 -7 4 -7.5 12 -9 10.5 0 12 8 3 7 -4 7.5 -12 8 -10.5 0 -12 -8;M~ -6 -4 -3 -2 -4 1;M~ 5 4 3 2 4.5 -1;@u 3 -5 .3;s~ 8 -10 10 -12 9 -13;s~ -9 -10 -7 -13 -9 -14;a~ 12 2 15 0 14 -3",
  gecelamba: "s -7 -2 -4 -12 4 -12 7 -2 -7 -2;a 0 -2 0 8;k~ -5 11 -4 8 4 8 5 11 -5 11;S o -2.5 -7 .8;S o 2 -5 .8;S o 1.5 -9.5 .7;@p 1.5;S i 5 1 9 7;S i 2.5 1 4 7;S i 9 -4 13 -2",
  ayicik: "@s 0 11 .05 1.2;s i o 5 -11 2.5;s o 0 -7 6;s~ -4.5 -2 -7 5 -4 11 4 11 7 5 4.5 -2;s i~ 5 0 10 2 9 5 6 4;s i o 5 11 3 2.5;a o 0 -5 2.3 1.8;k o 0 -5.8 .8;k i o 2.5 -8.5 .6;a o 0 5 3 3.5",
  terlik: "@s 0 8 .06 1.1;k~ -13 6 -12 2 -6 0 -2 -3 2 -1 1 6 -4 8 -13 6;S~ -5.5 .5 -3 3 1.5 3.5;k~ 1 9 2 5 8 3 12 0 15 2 14 9 9 11 1 9;S~ 8.5 3.5 11 6 14.5 6.5;a i o 7 -12 .1;a o -5 -4 1.6;a o 9 -1.5 1.6",
  bank: "s -13 -5 13 -5 13 -2 -13 -2 -13 -5;s -13 -.5 13 -.5 13 2 -13 2 -13 -.5;s -14 4 14 4 14 6 -14 6 -14 4;a i 9 -7 9 13;a i 9 9 12 13;@b .05 1;k o 0 -9 1.2;K~ 0 -8 1 -6 0 -5.2",
  soru: "@s 0 11 .12 1.3;k~ -6 -6 -5 -12 0 -14 6 -12 7 -6 3 -2 0 1 0 5;k o 0 10.5 1.6;@p 2;s i 10 -9 13 -11;s i 11 -4 14.5 -4;s i 10 1 13 3",
  cikolata: "k -12 -4 12 -4 12 9 -12 9 -12 -4;a x3,7.5,0 -11 -2.5 -4.5 -2.5 -4.5 2 -11 2 -11 -2.5;a x3,7.5,0 -11 3.5 -4.5 3.5 -4.5 8 -11 8 -11 3.5;s o -7.7 -.2 1.4;s o 7.3 -.2 1.4;s o -.2 5.7 1.4;@s -12 -4 .06 1;k -12 -4 -9 -12 14 -12 12 -4;s~ 1 -8 -3 -11 -4 -8 1 -8 5 -11 6 -8 1 -8",
  papatya: "m~ 0 -3 1 5 0 13;m~ 0 8 5 5 8 6 5 9 0 8;@s 0 -5 .15 1;a r9,0,-5 0 -7.5 -1.7 -11 0 -13 1.7 -11 0 -7.5;s o 0 -5 2.6;@u 2 6 .25;a~ 8 -6 10 -4 9 -2 7.5 -4 8 -6",
  cizme: "s~ -4 -13 5 -13 4 -2 6 3 13 6 14 9;s 14 9 -4 9 -4 -2;s~ -4 -2 -5 -8 -4 -13;s -4 9 -4 12 1 12 1.5 9;k~ -3 -9 0 -6 -1 -3 2 0;k~ 3.5 -9 1 -6 2 -3;@d -7 7 1;a r6,-7,7 -7 5.6 -7 3.6",
  kement: "@y .06 1.5;s o 1 -6 9 4;S o 1 -6 7.8 3.2;s~ -7 -3.5 -9 2 -4 5 2 4 5 8 0 12 -6 10 -3 7 4 10;k o -7.3 -3.6 1.2",
  atbasi: "@s 4 12 .06 1.2;k~ 9 12 9 3 6 -6 0 -11 -3 -10 -5 -6 -12 1 -12 4 -9 5 -4 1 -1 1 -2 6 -4 12 9 12;k 0 -11 1 -15 3.5 -10;a o -3.5 -5.5 .8;s~ 3.5 -10 8 -8 10 -2 11 5;S~ 5 -7 8 -3 9 2;S -9 1 -3 -3;K o -11 2.2 .4",
  hale: "@b .07 1.2;s o 0 -6 9 3;S o 0 -6 7.2 1.9;@p 2;s i 4 1 5.5 6;s 0 1.5 0 8;s i 8 -1 12 2;a i 9 -11 12 -13;a 0 -11.5 0 -15",
  bilet: "@s 0 0 .1 1;a -13 -6 13 -6 13 -2 11 0 13 2 13 6 -13 6 -13 2 -11 0 -13 -2 -13 -6;K 5 -5 5 -3;K 5 -1.5 5 .5;K 5 2 5 4;k -9 -2.5 1 -2.5;A -9 .5 2 .5;A -9 3 -1 3;s o 8.7 0 1.6",
  makas: "@s 0 0 .05 1.4;a 0 0 -7 -13;a 0 0 -3.5 -14;a -7 -13 -3.5 -14;a 0 0 7 -13;a 0 0 3.5 -14;a 7 -13 3.5 -14;a o 0 0 .9;k 0 0 -4 5;k 0 0 4 5;k i o 5.5 8.5 3.8;K i o 5.5 8.5 2.2",
  mektup: "@s 0 0 .07 .9;a -9 -12 6 -12 9 -9 9 12 -9 12 -9 -12;A 6 -12 6 -9 9 -9;M~ -6 -7 -3 -8 0 -7 3 -8;M~ -6 -3.5 -2 -4.5 2 -3.5 6 -4.5;M~ -6 0 -2 -1 2 0 6 -1;M~ -6 3.5 -3 2.5 0 3.5;k~ 1 8 3 5.5 4 8.5 6 6.5 7 8",
  termos: "m -5 -5 5 -5 5 12 -5 12 -5 -5;k -4 -5 -4 -9 4 -9 4 -5;k -3 -9 -3 -12 3 -12 3 -9;a~ 5 -2 9 -1 9 6 5 7;s -5 0 5 0;s -5 7 5 7;@u 1 -4 .3;a~ -9 -6 -10 -8 -8.5 -10;a~ 8 -7 7 -9 9 -11",
  tup: "@b .05 1;s~ -5 12 -5 -4 -3 -8 3 -8 5 -4 5 12 -5 12;a -2 -8 -2 -11 2 -11 2 -8;k -4 -12.5 4 -12.5;S -5 0 5 0;S -5 6 5 6;m~ 2 -10 9 -11 11 -4 9 2;k o 9 4 2.2;@u 0 -6 .35;m o 11 0 .8;m o 13 -4 .6",
  palet: "@s 0 -10 .1 1.5;m -7 -11 -3 -11 -2.5 -5 -1 11 -12 11 -8 -5 -7 -11;M -7 -3 -9.5 10;M -5.3 -3 -6.3 10;M -4 -3 -3.3 10;k 4 -12 8 -11.5 8.5 -5 13 9 3 11 3 -5 4 -12;K 5 -3 5.5 10;K 6.5 -3 8 9.5;K 7.5 -3 10.5 9",
  simit: "@s 0 0 .1 .9;a o 0 0 11;a o 0 0 5;k 3.5 -3.5 8 -8 10.7 -3 5 -1;k -3.5 -3.5 -8 -8 -10.7 -3 -5 -1;k -3.5 3.5 -8 8 -3 10.7 -1 5;k 3.5 3.5 8 8 10.7 3 5 1;s i~ 11 -5 14 0 11 5",
  istiridye: "@s -10 4 .05 1;m~ -11 3 -9 -7 0 -11 9 -7 11 3;M -8 2 -5 -8;M -3 1 -1.5 -10;M 2 1 3 -10;M 6.5 2 7 -7.5;@-;m~ -11 4 -6 9 0 10 6 9 11 4 -11 4;@p 2;a o 0 3.5 2.6;s i 5 -1 7 -3",
  paten: "a -6 -12 3 -12 4 -4 10 -1 11 4 -7 4 -6 -12;K x3,0,2.6 -3 -9 2 -9.5;k -7 4 11 4 10 6.5 -6 6.5 -7 4;@d -3.5 9.5 2;s o -3.5 9.5 2.6;S -3.5 7.5 -3.5 11.5;@d 7.5 9.5 2;s o 7.5 9.5 2.6;S 7.5 7.5 7.5 11.5;@u -5 0 .5;m -10 8 -14 8;m -10 11 -13 11",
  yelpaze: "@s 0 10 .1 1.3;k~ -14 -3 -9 -9 0 -12 9 -9 14 -3;k 0 11 -14 -3;k 0 11 14 -3;K 0 11 -9 -9;K 0 11 -4.5 -11.3;K 0 11 0 -12;K 0 11 4.5 -11.3;K 0 11 9 -9;s~ -7 -1 -3.5 -3 0 -3.5 3.5 -3 7 -1;s o 0 11 1",
  elaynasi: "@s 0 12 .06 1;s o 0 -5 8 9;S o 0 -5 6.3 7.3;k -1.3 4 -1.3 13 1.3 13 1.3 4;A -3.5 -5 0 -9;A -2 -2 3 -8;@p 2;a 9 -13 9 -16;a 11 -12 13 -14",
  hediye: "@n 0 2 .03 1.8;m -9 -2 9 -2 9 11 -9 11 -9 -2;m -11 -6 11 -6 11 -2 -11 -2 -11 -6;k -1.7 -6 1.7 -6 1.7 11 -1.7 11 -1.7 -6;k~ 0 -6 -6 -12 -8 -8 0 -6;k~ 0 -6 6 -12 8 -8 0 -6",
  evrakcanta: "@s 0 -10 .05 1;s -13 -5 13 -5 13 9 -13 9 -13 -5;a~ -4 -5 -4 -9 4 -9 4 -5;S -13 1 13 1;k -2 -1 2 -1 2 3 -2 3 -2 -1;S i 9.5 -5 9.5 1;@b .05 1.4;a -8 -5 -7 -8 -5 -5.5",
  kultablasi: "m~ -11 3 -8 9 8 9 11 3;m o 0 3 11 3;@-;a -2 2 9 -3 10 -1.5 -1 4;k 7.5 -2.3 10 -3.6 10.7 -2 8.6 -.8;@u 0 -4 .25;A~ 11 -5 9 -8 12 -11 10 -14;A~ 13 -6 15 -9 13 -12",
  dolmakalem: "@s 8 -11 .06 1.2;k 9 -14 13 -10 3 0 -1 -4 9 -14;s -1 -4 3 0 -4 5 -6 3 -1 -4;a -4 5 -6 3 -8 7 -4 5;A 7 -12 11 -8;m~ -8 7 -11 9 -8 11 -4 9 0 11 4 9 8 11",
  yagmurluk: "@s 0 -13 .05 1;s 0 -12 -6 -8 -10 11 10 11 6 -8 0 -12;s~ -4 -9 -4 -14 0 -16 4 -14 4 -9;S 0 -8 0 11;k x3,0,5 o 1.8 -4 .7;s -6 -8 -13 3 -10 5 -7.3 0;s 6 -8 13 3 10 5 7.3 0;@u 0 5 .5;m -13 -12 -13 -9.5;m 12 -12 12 -9.5",
  hindistancevizi: "s~ -10 1 -8 9 0 12 8 9 10 1 -10 1;a o 0 1 10 3;k 2 2 7 -12 10 -13;@s 0 1 .08 1.4;m~ -6 0 -10 -6 -6 -10 -2 -6 -6 0;M -6 -1 -6 -8;S~ -6 5 -3 7 -5 9;S~ 4 5 2 7 5 9",
  hasirsapka: "@s 0 4 .05 1;s~ -14 4 -8 7.5 0 8.5 8 7.5 14 4 8 1.5 0 1 -8 1.5 -14 4;s~ -6.5 3 -6 -5 0 -8 6 -5 6.5 3;k~ -6.6 2 0 4 6.6 2;k~ -6.4 -.5 0 1.3 6.4 -.5;k~ 6 2 11 5 13 10;S~ -4 -3 0 -4.5 4 -3",
  gunesgozlugu: "@s 0 0 .06 1;k~ -13 -4 -7 -6 -2 -4 -2.5 2 -7 5 -12 2 -13 -4;k~ 13 -4 7 -6 2 -4 2.5 2 7 5 12 2 13 -4;k~ -2 -3 0 -4.5 2 -3;a -10 1 -6 -4;a 5 1 9 -4;k i 13 -4 15 -6;@p 2;s 0 -10 0 -13;s i 5 -10 7 -12.5",
  denizkabugu: "@s 0 9 .06 1;s~ 0 10 -9 4 -12 -3 -8 -9 0 -11 8 -9 12 -3 9 4 0 10;S 0 9 -8 -6;S 0 9 -4 -9;S 0 9 0 -10;S 0 9 4 -9;S 0 9 8 -6;k~ -4 8 -5 12 0 11 5 12 4 8",
  yangintupu: "k~ -5 12 -5 -5 -2 -8 2 -8 5 -5 5 12 -5 12;a -2 -8 -2 -11 5 -11;a -3 -13 5 -12;a~ 2 -10 -9 -12 -11 -4 -9 4;s -3 0 3 0 3 6 -3 6 -3 0;@u -4 1 .5;a o -11 7 1.2;a o -12 10 1.7;a o -8 10 1.1",
  buz: "@s 0 3 .05 1;m -9 -5 1 -9 10 -5 10 6 0 11 -9 6 -9 -5;m -9 -5 0 -1 10 -5;m 0 -1 0 11;A -6 0 -3 1.5;A -6 3.5 -4 4.5;A 3 2 6 0;@u 0 5 .4;m~ -6 11 -7 13 -6 14 -5 13 -6 11;m~ 6 10 5 12.5 6 13.5 7 12.5 6 10",
  tava: "@s 10 2 .07 1.6;a o -3 2 10 6;A o -3 2 8.3 4.7;a 6.5 0 15 -5;a 7 2 15.5 -3;s~ -8 2 -6 -1 -2 -1.5 2 0 2 3 -2 5 -6 4 -8 2;k o -3 1.6 1.8;@u 0 -5 .35;A~ -6 -6 -7 -8 -5.5 -10;A~ 0 -7 1 -9 -.5 -11",
  soba: "a -8 -6 8 -6 8 9 -8 9 -8 -6;a i 6 9 7 12;a 1 -6 1 -14 5 -14 5 -6;k -5 -2 5 -2 5 5 -5 5 -5 -2;@n 0 5 .08 4;s~ -3 5 -3 2 0 -1 1.5 1.5 3 1 3 5;@-;a x4,3,0 -4.5 7 -3.5 7;@u 1 -4 .35;A~ 3 -15 5 -16 3 -17",
  kandil: "s~ -12 1 -8 7 2 8 8 4 14 -2 9 -1 4 -1 -12 1;s -4 8 -6 12 4 12 2 8;s~ -12 1 -14 -3 -10 -4 -9 0;k~ -3 -1 0 -4 3 -1;k o 0 -5.5 1;@n 14 -3 .09 4;k~ 14 -3 11.5 -6 14 -11 16 -6 14 -3;@p 2;S r5,14,-7 14 -13 14 -15",
  tesbih: "@s 0 -12 .07 1;s r14,0,-2 o 0 -11.5 1.5;k o 0 9.5 1.8;m 0 11 0 13;m 0 13 -2 16;m 0 13 0 16.5;m 0 13 2 16",
  vitray: "a~ -9 12 -9 -5 -5 -11 0 -14 5 -11 9 -5 9 12;a -9 12 9 12;k 0 -14 0 12;k -9 1 9 1;s o 0 -5 3.6;m -9 1 -3 -3;m 9 1 3 -3;m -9 12 0 4 9 12;@p 1;S i 11 -8 14 -10;S i 12 0 15 0",
  guvercin: "@b .06 1.3;a~ -12 2 -7 -1 -2 1 3 -3 7 -7 10 -7 11 -5 14 -4 11 -3 9 3 3 8 -3 7 -12 2;@s 1 0 .14 2.2;a~ 2 -1 -2 -9 -8 -12 -7 -6 -2 1;A~ -1 -2 -4 -6 -6 -9;@-;k o 10.3 -5.3 .4;m~ 13 -3.5 14 -1 16 0;m~ 15 -.5 17 -2 17 0 15 -.5",
  fiskiye: "a~ -12 4 -8 10 8 10 12 4 -12 4;a -3 10 -4 13 4 13 3 10;a -1 4 -1 -4 1 -4 1 4;@y .05 1.6;m~ 0 -5 -3 -11 -7 -9 -9 2;m~ 0 -5 3 -11 7 -9 9 2;m~ 0 -5 -1.5 -9 -4 -6 -5 2;m~ 0 -5 1.5 -9 4 -6 5 2;m 0 -5 0 -13",
  kelebekagi: "@s -8 12 .08 1.1;s -10 13 3 -4;s o 7 -8 6 4;a~ 1.5 -6 4 4 10 7 13 1 13 -7;A~ 4 -4 7 1 11 5;A~ 8 -4 8 1 7 5;A~ 12 -5 9 0 5 3;@b .12 2;k~ -6 -8 -10 -12 -10 -7 -6 -8 -2 -12 -2 -7 -6 -8",
  ruj: "s -4 2 4 2 4 12 -4 12 -4 2;a -3 -3 3 -3 3 2 -3 2 -3 -3;k -2.5 -3 -2.5 -10 2.5 -13 2.5 -3 -2.5 -3;S -4 5 4 5;a 8 1 14 1 14 12 8 12 8 1;@p 2;s i 7 -9 9 -11;s i 8 -5 11 -5",
  ugurbocegi: "@y .05 1.2;k~ -11 7 -9 -2 0 -7 8 -3 10 7 -11 7;a~ 9 1 13 0 14 4 10 7;K~ 0 -7 1 0 0 7;a o -5 1 1.5;a o 4.5 0 1.4;a o -2.5 4.5 1;a o 6 4.3 1;a~ 12 0 13 -3 15 -4;a~ 13 .5 15 -1 16.5 -1;a x3,6,0 -6 7 -7 10",
  igne: "@s 0 0 .14 1;a 9 -13 11 -11 -11 12 9 -13;A 8 -11 9.3 -9.8;k~ 8.5 -11 3 -14 -3 -10 -2 -4 4 -3 6 3 0 6 4 11 10 9",
  dugme: "@d 0 0 .25;m o 0 0 10;M o 0 0 8;a i o 2.3 -2.3 1.2;a i o 2.3 2.3 1.2;@-;k~ -2.3 -2.3 0 0 2.3 2.3 8 6 13 5 15 9;k -2.3 2.3 2.3 -2.3",
  kukla: "s -9 -14 9 -14;s 0 -15.5 0 -12.5;@s 0 -14 .07 1.4;A -8 -14 -7 1;A 8 -14 7 1;A 0 -14 0 -6;a o 0 -3.5 3;k -3 0 3 0 4 7 -4 7 -3 0;k -3 .5 -7 1.5;k 3 .5 7 1.5;m -2 7 -3.5 13;m 2 7 3.5 13;s 0 -6.5 -2.5 -6 0 -10 2.5 -6 0 -6.5",
  sakiz: "@n 2 -3 .09 1.4;k o 3 -3 8;K~ -2 -6 0 -8.5 3 -9;@-;s -14 5 -4 5 -4 11 -14 11 -14 5;s -14 5 -12 2 -2 2 -4 5;s -2 2 -2 8 -4 11;k~ -4 8 0 9 2 5",
  altinmikrofon: "@s 0 12 .09 1.3;s o 0 -8 5.5;S -5 -10 5 -10;S -5.5 -8 5.5 -8;S -5 -6 5 -6;S 0 -13.5 0 -2.5;a -3.5 -3.5 3.5 -3.5 2.3 0 -2.3 0 -3.5 -3.5;m -2.3 0 -1.5 13 1.5 13 2.3 0;k o 0 3 .8;@p 3;k i 8 -12 11 -14;k i 9 -7 12.5 -7",
  otelanahtari: "@s 0 -12 .1 1.4;k -4 -5 4 -5 5 12 -5 12 -4 -5;s o 0 -9 4;a~ -1.5 6 -1.5 0 1.5 0 1.5 6;A -3 9 3 9;s 3 -8 11 -4;s 9 -5 8 -2;s 11 -4 10 -1",
  taksi: "@b .03 3;s -14 3 -13 -1 -7 -2 -4 -7 5 -7 8 -2 13 -1 14 3 14 6 -14 6 -14 3;a -5.5 -2 -3.3 -5.5 0 -5.5 0 -2 -5.5 -2;a 1.5 -2 1.5 -5.5 4.3 -5.5 6.3 -2 1.5 -2;k -2.5 -7 -2.5 -10 3.5 -10 3.5 -7;a x7,4,0 -13 1.5 -11 1.5;a i o 8 6.5 2.8;@p 3;s 14.5 2 18 1",
  yildizgozluk: "@s 0 0 .07 1.5;k -7 -7 -5 -3 -1 -2.5 -4 .5 -3.5 5 -7 3 -11 5 -10 .5 -13.5 -2.5 -9 -3 -7 -7;k 7 -7 9 -3 13.5 -2.5 10 .5 11 5 7 3 3.5 5 4 .5 1 -2.5 5 -3 7 -7;k -1.5 -1.5 1.5 -1.5;s i -8 0 -6 -3;s i 12.5 -3 15 -6",
  disli: "@d -3 2 .6;s o -3 2 6.5;S o -3 2 2;s r9,-3,2 -4.5 -4.3 -4.3 -7 -1.7 -7 -1.5 -4.3;@d 9 -7 -.9;k o 9 -7 3.6;K o 9 -7 1;k r7,9,-7 8 -10.4 8.2 -12.3 9.8 -12.3 10 -10.4",
  yoyo: "@b .28 2.6;a 0 -24 0 0;k o 0 4 7;K o 0 4 5;s o 0 4 2;@d 0 4 2;S r5,0,4 0 1 0 -.5;@-",
  rulet: "@d 0 0 .5;s o 0 0 12;a o 0 0 9;k r6,0,0 0 -9 0 -12;k r6,0,0 -5 -7.5 -4 -4.5;A r12,0,0 0 -5 0 -9;s o 0 0 3;a r4,0,0 0 -1 0 -5;@d 0 0 -1.4;a o 0 -10.5 1",
  sarkac: "s -8 -14 8 -14;s i 7 -14 11 13;s -12 13 12 13;@s 0 -14 .42 1.7;a 0 -14 0 3;k o 0 6 3;@-;S~ -9 6 -5 9 0 10 5 9 9 6",
  kalkan: "@s 0 -12 .04 1;m~ 0 13 -8 7 -10 -2 -10 -10 0 -12 10 -10 10 -2 8 7 0 13;a 0 -12 0 13;a -10 -3 10 -3;k 2 -10 8 -9 8 -5 2 -5 2 -10;k -2 0 -8 0 -7 5 -2 9 -2 0;s i o 5 2 1.5",
  mizrak: "@s 0 14 .05 1;s -1 14 -1 -8;s 1 14 1 -8;a 0 -16 -3 -9 0 -7 3 -9 0 -16;@y .05 2;k 1 -6 13 -7 9 -3 13 1 1 0 1 -6;K 3 -3 7 -3.3",
  migfer: "a~ -8 11 -9 -2 -6 -8 0 -10 6 -8 9 -2 8 11 -8 11;a -8.5 -1 0 1 8.5 -1;A 0 1 0 10;A -6 2 -2 3;A 6 2 2 3;A x3,0,2.2 2 5.5 5 5;A x3,0,2.2 -2 5.5 -5 5;@s 0 -10 .1 2;k~ 0 -10 -4 -14 -11 -13 -14 -7 -9 -9 -4 -8 0 -10",
  borazan: "@s -6 0 .07 1.5;s -13 -1 2 -2.5 2 2.5 -13 1 -13 -1;s~ 2 -2.5 8 -4 13 -9;s~ 2 2.5 8 4 13 9;s o 13 0 2 9;k -8 1.5 -9 11 -6 8 -3 11 -2 2;@u 4 0 .6;a 17 -4 20 -6;a 17 0 20 0;a 17 4 20 6",
  kestane: "s~ -11 2 -8 -6 0 -11 8 -6 11 2 6 7 0 8 -6 7 -11 2;a~ -10 4 -5 2 0 3 5 2 10 4 6 7 0 8 -6 7 -10 4;S~ 0 -11 -1 -6 1 -3;K~ -5 -5 -7 -2 -7 0;@s 9 10 .1 1;k~ 9 13 6 9 9 5 14 6 15 10 9 13;K 9 13 12 8",
  denizfeneri: "a -4 -5 4 -5 6 11 -6 11 -4 -5;k -4.5 -1 4.5 -1 5 3 -5 3 -4.5 -1;k -5.4 7 5.4 7 6 11 -6 11 -5.4 7;s -3 -10 3 -10 3 -5 -3 -5 -3 -10;k -4 -10 0 -14 4 -10 -4 -10;@p 1.4;s 4 -8.5 15 -12;s 4 -7 15 -5;s -4 -8.5 -15 -12;s -4 -7 -15 -5;@y .05 1;m~ -14 12 -9 13.5 -4 12 1 13.5 6 12 11 13.5",
  kartpostal: "@s 0 0 .08 .9;a -13 -9 13 -9 13 9 -13 9 -13 -9;k 7 -7 11 -7 11 -2 7 -2 7 -7;A 1 -7 1 7;M~ -11 2 -8 0 -5 2 -2 0 -.5 1;s o -6 -4 1.9;M~ -11 5 -8 3 -5 5 -2 3 -.5 4;A 4 2 11 2;A 4 5 9 5",
  yagmurbotu: "@s 0 11 .05 1.2;s~ -10 -9 -3 -9 -3 4 1 6 2 10 -10 10 -10 -9;S -10 -6 -3 -6;k~ 2 -11 9 -10 8 3 12 5 13 9 1 9 2 -11;K 2 -8 8.8 -7;@u 0 -4 .5;m -12 12 -14 9;m 15 11 17 8;m -1 13 -1 10",
  teleskop: "@s 0 0 .07 .8;m -12 4 -10 8 8 -2 6 -7 -12 4;m 6 -8 9 -1 14 -4 11 -11 6 -8;a -12 5 -14 7;@-;a -2 3 -7 14;a -2 3 3 14;a -2 3 -2 14;s o -2 3 1.2;@p 2;s 15 -14 15 -11;s 13.5 -12.5 16.5 -12.5;s o 9 -15 .6",
  uzaykaski: "@s 0 10 .06 .9;a o 0 -2 11;s~ -8 -4 -4 -8 4 -8 8 -4 7 3 0 5 -7 3 -8 -4;S~ -5 -3 -3 -5.5 0 -6;k -8 9 8 9 9 12 -9 12 -8 9;a i o 11.5 -2 1.8 3;k 11 -9 13 -14;k o 13 -14.5 .8",
  kapsul: "@b .08 1;a -4 -9 4 -9 10 6 -10 6 -4 -9;k -10 6 -8 9 8 9 10 6;m o 0 -1 3;A -6.5 -2 -3.5 -2;A 3.5 -2 6.5 -2;@y .05 1;s -4 -9 -9 -17;s 4 -9 9 -17;@n 0 9 .15 5;s~ -5 10 -3 14 0 11 3 14 5 10",
  tulum: "@y .05 .8;a~ -5 -9 -9 -6 -11 3 -8 4 -6 -2 -6 12 -1 12 0 4 1 12 6 12 6 -2 8 4 11 3 9 -6 5 -9 -5 -9;k -3 -5 3 -5 3 -1 -3 -1 -3 -5;s o -1.5 -3 .6;m o 1.5 -3 .6;A -6 9 -1 9;A 1 9 6 9;s~ 3 -2 8 8 14 5 16 10;m -4 -9 -3 -12 3 -12 4 -9",
  duduk: "@s -4 0 .12 2.4;k o -5 2 7;k -5 -5 12 -6 12 -1 1.5 0;a 2 -5.3 5 -5.5 5 -3;K o -5 2 3.2;s~ -11 -2 -14 -7 -9 -11 -3 -9;@u 0 -4 .6;s 12 -9 15 -12;s 9 -9 10 -13;s 14 -6 18 -7",
  maytap: "@s -6 13 .06 1.3;a -7 14 1 -3;@p 4;s r8,2,-5 2 -7.5 2 -14;k r8,2,-5 2.8 -8 4.3 -12.5;a r8,2,-5 o 3.5 -11 .5;@n 2 -5 .2 6;s o 2 -5 1.5",
  trambolin: "m o 0 4 13 3.5;a o 0 4 10.5 2.3;a i 10 6 11 13;a i 4 7.5 4 13.5;@b .5 3;k o 0 -7 2.8;K~ -2.6 -7.5 0 -6 2.6 -7.5;@p 3;s i 4 0 5 -3;s 0 0 0 -3",
  boyakutusu: "a -8 -4 8 -4 7 11 -7 11 -8 -4;a o 0 -4 8 2.2;k~ -8 -3 -6 4 -4 0 -2 6 0 1 2 3 4 -1 8 -3;s~ -8 -4 -9 -12 0 -15 9 -12 8 -4;@s 12 10 .1 1.2;s 10 10 14 -2;m 13 -2 15.5 -1.3 17 -6 14 -8 13 -2",
  cadir: "s 0 -11 -14 10 14 10 0 -11;k 0 -11 -5 10;k 0 -11 5 10;K -5 10 0 2 5 10;a 0 -11 0 -14;a i 14 10 16 12;@p 1.2;S o 0 6 1.3;S i 2.5 4 4 2.5;@y .06 2;m 0 -14 5 -13 0 -12",
  kampsapkasi: "@b .05 1;s~ -9 2 -8 -6 0 -9 8 -6 9 2;s~ -9 2 0 4.5 9 2 15 6 7 7.5 0 7 -9 2;k o 0 -2.5 2.6;S 0 -9 0 -5;S~ -5 -8 -6 -3 -5 2.5;S~ 5 -8 6 -3 5 2.5;a o 0 -9.5 .8",
  lastik: "@d 0 0 .9;a o 0 0 12;a o 0 0 7;A r16,0,0 0 -12 0 -10;s o 0 0 2.2;s r5,0,0 0 -2.2 0 -7;S r5,0,0 o 0 -4.5 .6",
  benzinpompasi: "k -8 -12 4 -12 4 12 -8 12 -8 -12;a -6 -10 2 -10 2 -4 -6 -4 -6 -10;A -4 -7 0 -7;s o -2 2 2.6;a -10 12 6 12;@y .04 1;a~ 4 0 8 1 8 9 12 9 12 -6 9 -9;a 9 -9 7 -11;@u 0 5 .5;s~ 9 -4 8 -2 9 -1 10 -2 9 -4",
  eldivencift: "@s 0 11 .07 1.1;a~ -11 12 -12 0 -12 -7 -10 -7 -9.5 -1 -9 -10 -7 -10 -6.8 -1 -6 -9 -4 -9 -4.5 1 -2 -2 0 -1 -4 6 -4 12 -11 12;A -11 9 -4 9;k~ 4 13 3 2 4 -5 6 -5 6 1 7 -8 9 -8 8.7 1 10 -7 12 -7 11 3 13 0 15 1 11 8 11 13 4 13;K 4 10 11 10",
  havapompasi: "m -3 -2 3 -2 3 11 -3 11 -3 -2;a -7 11 7 11;@b .22 2.4;a 0 -2 0 -10;k -6 -10 6 -10;@-;s~ 3 9 9 8 10 2 14 3;@u 4 0 .8;a 15 2 17 1;a 15 4 17 5;M -3 2 3 2;M -3 6 3 6",
  yakacicegi: "@s 0 10 .07 1;k r7,0,-5 o 0 -8.5 2.3;s o 0 -5 2.2;m~ 0 -1 1 6 -1 13;m~ 0 4 -6 1 -9 4 -5 7 0 4;m~ 0 6 6 3 9 6 5 9 0 6;a 3 11 -6 8;a o 3.8 11.3 1",
  mendil: "@s 0 10 .05 1;a -10 0 10 0 9 13 -9 13 -10 0;k -7 0 -8 -7 -3 -3 0 -12 3 -4 8 -8 7 0 -7 0;K -3 -3 -2 0;K 0 -12 .5 0;K 3 -4 3.5 0;S -7 4 7 4",
  murekkep: "m~ -8 11 -9 3 -4 0 -4 -4 4 -4 4 0 9 3 8 11 -8 11;k -5 -7 5 -7 5 -4 -5 -4 -5 -7;a -5 4 5 4 5 9 -5 9 -5 4;M~ -3 7 -1 5.5 1 7.5 3 6;@b .05 1.2;s~ 9 -3 8 -10 14 -16 15 -8 9 -3;S 7 0 13 -12",
  cingirak: "@s 0 12 .2 3.4;k o 0 -6 7;K~ -6.8 -7 0 -4.5 6.8 -7;s -1.2 1 -1.2 10 1.2 10 1.2 1;m o 0 12 2.3;s o -2.5 -9 .7;s o 2.5 -9 .7;@p 4;a i 10 -10 12.5 -12;a i 10.5 -4 13.5 -3",
  kurekler: "s -12 12 6 -8;s 12 12 -6 -8;s~ 5 -7 6 -14 12 -15 12 -9 7 -6 5 -7;s~ -5 -7 -6 -14 -12 -15 -12 -9 -7 -6 -5 -7;@y .07 1;m~ -14 8 -9 6 -4 8 1 6 6 8 11 6 15 8;m~ -12 13 -7 11 -2 13 3 11 8 13",
  nilufer: "@b .05 1;k~ 0 4 -4 -3 0 -11 4 -3 0 4;k~ 0 4 -8 1 -9 -7 -3 -4 0 4;k~ 0 4 8 1 9 -7 3 -4 0 4;a~ 0 4 -9 4 -13 -1 -7 -1 0 4;a~ 0 4 9 4 13 -1 7 -1 0 4;s o 0 0 1.2;m o 0 7 13 3;M~ -14 12 -7 11 0 12.5 7 11 14 12",
  denizati: "@b .07 1.3;s~ 1 -11 -4 -12 -6 -8 -11 -7 -11 -5 -5 -5 -2 -3 -3 2 0 6 3 9 1 13 -3 12 -2 10;s~ 1 -11 6 -7 5 -1 7 4 7 9 3 14 -2 14;k~ 6 -5 11 -6 11 0 6 0;a o -4.5 -9 .6;S -2 -2 4 -3;S -2 1 5 1;S 0 5 6 5",
  yengec: "@y .08 2;k~ -9 3 -8 -3 0 -5 8 -3 9 3 5 7 -5 7 -9 3;k i 3 -5 3.5 -9;a i o 3.6 -10 1.3;k i~ 8 -1 13 -3 13 -8;k i~ 13 -7 9 -10 11 -14 13 -11 16 -13 16 -8 13 -7;k i 8 4 13 6 13 10;k i 6 6 9 9 8 12;K~ -3 3 0 4.5 3 3",
  yosundemeti: "@y .12 1.2;m~ -6 13 -9 6 -5 0 -8 -6 -5 -12;m~ 0 13 3 6 -2 0 2 -7 -1 -15;m~ 6 13 9 6 5 1 9 -5 6 -10;m x2,0,-7 2 6 7 3;m x2,0,-7 -6 6 -11 3;m 0 -4 4 -8;@u 0 -5 .3;a o -11 -6 .9;a o 11 -4 .7",
  mercandal: "k~ 0 13 -1 5 -5 0 -6 -8;k~ -.5 6 4 1 4 -6 7 -12;k~ -4.5 1 -10 -2 -11 -7;k~ 4 -2 9 -4 12 -3;k~ -5.5 -4 -2 -9 -2 -13;k~ 2 3 8 4 10 2;s o -6 -9 1.1;s o 7 -13 1.1;s o -11 -8 1;s o 12.7 -3 1;s o -2 -14 1;@u 0 -4 .3;m o 0 -3 .7",
  tornavida: "@s 0 0 .1 1.1;k~ -3 -14 3 -14 4 -9 2.5 -3 -2.5 -3 -4 -9 -3 -14;K -1.3 -13 -1.3 -5;K 1.3 -13 1.3 -5;a -1.2 -3 -1.2 9 1.2 9 1.2 -3;a -1.2 9 -2 12 2 12 1.2 9",
  amfi: "a -11 -11 11 -11 11 12 -11 12 -11 -11;s -11 -6 11 -6;k x5,4,0 o -8 -8.5 1;@n 0 3 .05 5;m o 0 3 7;M o 0 3 4.5;a o 0 3 1.8;@-;a~ -4 -11 -4 -14 4 -14 4 -11;@p 3;s i 14 -3 17 -5;s i 14 3 17.5 3",
  ingilizanahtari: "@s 0 0 .12 1;a -2 -5 -5 -8 -5 -13 -2 -10 2 -10 5 -13 5 -8 2 -5 2 6 5 9 4 13 0 14 -4 13 -5 9 -2 6 -2 -5;A o 0 10 1.8;A -.2 -3 -.2 4;@p 2;s 9 -12 11 -14;s 10 -8 13 -8",
  dikizaynasi: "a 0 -14 0 -8;a~ -13 -6 -9 -8 9 -8 13 -6 13 1 9 3 -9 3 -13 1 -13 -6;M~ -11 -5 11 -5;M -4 2 -2 -6;s o 7 -2.5 1.7;@s 0 3 .14 1.6;k 0 3 0 7;k o 0 10 3;K~ -2 9.5 0 11 2 9.5",
  kirikayna: "a~ 0 -14 -9 -10 -11 0 -8 10 0 14 8 10 11 0 9 -10 0 -14;A 1 -2 -9 -9;A 1 -2 6 -12;A 1 -2 10 3;A 1 -2 -2 13;A 1 -2 -10 4;A -3.5 -5.5 -5 1;A 4 -7.5 6.5 .5;@u 1 4 .4;m 9 8 12 10 9 12 9 8;m -12 9 -10 12 -13 13 -12 9",
  anahtardeligi: "s~ -8 -13 8 -13 9 0 8 13 -8 13 -9 0 -8 -13;k o 0 -4 3.6;k -1.6 -1 -3 8 3 8 1.6 -1;S i o 5.5 -10.5 .7;S i o 5.5 10.5 .7;@y .07 .7;a o 0 -4 1.4",
  kapuson: "@s 0 12 .04 .8;m~ -12 13 -10 2 -8 -8 0 -14 8 -8 10 2 12 13;m~ -5.5 1 -5 -6 0 -9 5 -6 5.5 1 0 5 -5.5 1;M~ -3 5 -4 9 -3 12;M~ 3 5 4 9 3 12;@p .6;a i o 2 -2 .7;A~ -1.5 2 0 1.3 1.5 2",
  civi: "a -5 -12 5 -12 5 -10 -5 -10 -5 -12;a -1.6 -10 -1.2 7 0 12 1.2 7 1.6 -10;@s 12 2 .2 2;k 7 -6 15 -2 13 2 5 -2 7 -6;s 10 0 5 11;@p 3;s i 8 13 10 15",
  hizgosterge: "a o 0 2 12 12 160 380;a -11.5 6.5 11.5 6.5;s -10 0 -7.7 .5;s -7 -6.5 -5.5 -4.6;s 0 -9.5 0 -7;s 7 -6.5 5.5 -4.6;k 10 0 7.7 .5;@s 0 2 .9 1.1;k 0 2 0 -6.5;@-;k o 0 2 1.5",
  damalibayrak: "@s -9 13 .05 1.4;s -9 14 -9 -13;@y .07 2.2;a -9 -12 12 -12 12 2 -9 2 -9 -12;a -9 -12 -3.8 -12 -3.8 -8.5 -9 -8.5 -9 -12;a 1.5 -12 6.7 -12 6.7 -8.5 1.5 -8.5 1.5 -12;a -3.8 -8.5 1.5 -8.5 1.5 -5 -3.8 -5 -3.8 -8.5;a 6.7 -8.5 12 -8.5 12 -5 6.7 -5 6.7 -8.5;a -9 -5 -3.8 -5 -3.8 -1.5 -9 -1.5 -9 -5;a 1.5 -5 6.7 -5 6.7 -1.5 1.5 -1.5 1.5 -5",
  benzinbidonu: "@s 0 8 .05 1;k -9 -5 -6 -9 9 -9 9 12 -9 12 -9 -5;k -3 -9 -3 -12 6 -12 6 -9;k -9 -6 -13 -10 -11 -12 -7 -8;K -6 -5 6 9;K 6 -5 -6 9;@u -3 3 .6;s~ -14 -9 -15 -7 -14 -6 -13 -7 -14 -9",
  motorblok: "@y .03 7;a -9 -3 9 -3 9 9 -9 9 -9 -3;k -7 -8 7 -8 7 -3 -7 -3 -7 -8;K x5,2.7,0 -5.5 -7.5 -5.5 -3.5;@d 0 3 2;s o 0 3 3.8;S r5,0,3 0 3 0 -.8;@-;a 9 0 13 0 13 5 9 5;m~ -9 2 -13 2 -13 -6 -9 -7;@u 0 -5 .6;A o -4 -11 1.2;A o 3 -11 1.5",
  muzsalkimi: "@s 0 -12 .08 1.2;s~ 0 -11 -8 -7 -11 2 -9 7 -6 1 -1 -6 0 -11;s~ 0 -11 -4 -3 -4 7 -1 11 1 6 1 -3 0 -11;s~ 0 -11 4 -5 7 4 11 7 11 0 7 -8 0 -11;a -1.5 -14 1.5 -14 1 -11 -1 -11 -1.5 -14;S~ -2 -7 -2 1 -1 7;S~ 3 -8 7 -2 9 3",
  papagan: "@s 0 8 .06 1.4;k~ -3 -13 4 -13 7 -7 6 2 3 8 -2 6 -5 -1 -5 -8 -3 -13;s~ 7 -10 11 -9 11 -5 7 -6;a o 3.5 -9.5 1;m~ -5 -5 -8 2 -6 8 -1 4;M~ -5 -1 -5 3 -3 5;k~ 0 7 -3 12 -5 16;m~ 2 8 1 12 0 16;a -12 8 12 8",
  totemdirek: "s -6 -13 6 -13 6 13 -6 13 -6 -13;k -6 -4.5 6 -4.5;k -6 4.5 6 4.5;a i o 2.7 -10 1.3;k -3 -6.5 3 -6.5;m -6 -11 -13 -14 -12 -8 -6 -7;m 6 -11 13 -14 12 -8 6 -7;a i 1.5 -1.5 4.5 -1.5;k~ -3 2 0 3.5 3 2;a i o 2.7 7.5 1.2;K x4,2,0 -4 10 -3 12 -2 10",
  durbun: "@s 0 0 .06 1;a -9 -9 -4 -9 -2.5 8 -12 8 -9 -9;a 9 -9 4 -9 2.5 8 12 8 9 -9;a -3 -4 3 -4 3 1 -3 1;k i -9 -12 -4 -12 -4 -9 -9 -9 -9 -12;m i o 7.2 8 4.7 2;s~ -9 -10 -14 -4 -13 6 -6 14 6 14 13 6 14 -4 9 -10",
  sepet: "s -12 -1 12 -1 9 11 -9 11 -12 -1;s~ -9 -1 -8 -12 8 -12 9 -1;S -11 3 11 3;S -10 7 10 7;S x5,4,0 -8 -1 -7 11;k~ -12 -1 -6 -4 0 -2 6 -4 12 -1;@b .04 1;a 3 -4 4 -9 6 -9 7 -3.5",
  limonata: "a -7 -6 7 -6 5 12 -5 12 -7 -6;s -6.5 -1 6.5 -1 5 12 -5 12 -6.5 -1;@s 0 12 .03 2;k 1 8 5 -13 8 -14;@-;s o 7 -6 4.2;S r6,7,-6 7 -6 7 -9.5;m -3 1 0 1 0 4 -3 4 -3 1;m 1 5 3.5 5 3.5 7.5 1 7.5 1 5",
  gokfeneri: "@b .1 .9;s~ -6 9 -10 -3 -7 -12 0 -14 7 -12 10 -3 6 9 -6 9;S~ -3 9 -5 -3 -2.5 -13.5;S~ 3 9 5 -3 2.5 -13.5;k o 0 9 6 1.3;@n 0 9 .15 4;k~ 0 9.5 -2 7 0 3 2 7 0 9.5;@p 2;S i 12 -6 14.5 -7;S i 12 0 15 0",
  samanbalya: "s o -5 3 9;S o -5 3 6.5;S o -5 3 4;S o -5 3 1.7;s~ -5 -6 6 -7 14 0 13 9 9 12 -5 12;S~ 0 -4 8 -4 11 2;S 7 9 12 8;k~ -2 -6 5 -2 6 11;@s 13 -8 .1 1;m 12 -3 14 -14;s 14 -14 12 -11;s 14 -14 16 -11",
  sutgugumu: "a~ -4 -9 -4 -6 -8 -2 -8 11 8 11 8 -2 4 -6 4 -9;a -5 -12 5 -12 5 -9 -5 -9 -5 -12;A~ -8 1 0 2.5 8 1;A~ -8 7 0 8.5 8 7;a i~ 7 -4 11 -3 10 2 8 2;@u 0 5 .4;a~ 10 6 9 8 10 9 11 8 10 6",
  yeldegirmeni: "s -4 -3 4 -3 7 13 -7 13 -4 -3;k -5 -3 0 -8 5 -3 -5 -3;a -1.8 13 -1.8 8 1.8 8 1.8 13;@d 0 -4 .8;a r4,0,-4 0 -4 0 -16 3.5 -16 3.5 -7 0 -7;A r4,0,-4 0 -10 3.5 -10;A r4,0,-4 0 -13 3.5 -13;k o 0 -4 1",
  simsek: "@p 5;s 3 -15 -8 1 -1 1 -4 14 9 -4 2 -4 7 -15 3 -15;@y .05 6;a -12 -8 -14 -5 -11 -4 -13 -1;a 12 2 14 5 11 6 13 9;@p 3;m i 11 -12 14 -14",
  miknatis: "@s 0 0 .1 1.4;k~ -10 -10 -10 2 -6 9 0 11 6 9 10 2 10 -10 5 -10 5 2 0 6 -5 2 -5 -10 -10 -10;a i 5 -10 10 -10 10 -6 5 -6 5 -10;@p 4;s~ -4 -13 0 -15 4 -13;s~ -2 -10.5 0 -11.5 2 -10.5;m i 12 -12 14 -15",
  tokmak: "@s 8 12 .22 2.2;s -7 -12 5 -14 7 -4 -5 -2 -7 -12;S -4 -12.5 -2 -2.5;S 3 -13.5 5 -3.5;k 1 -3 7 13 9.5 12 3.5 -3.5;@p 4;a -9 2 -12 4;a -7 4 -8 8;a -11 -1 -15 -1",
  deneysisesi: "a~ -3 -13 -3 -5 -10 9 -8 12 8 12 10 9 3 -5 3 -13;a -4.5 -13 4.5 -13;k~ -7 3 -3 4.5 1 2.5 7 3 10 9 8 12 -8 12 -10 9 -7 3;@u 0 -6 .5;s o -2 2 1.1;s o 2.5 0 .8;s o 0 -6 .9;k o 1 -14 1",
  kolcicegi: "@s 0 8 .05 1;k~ -11 7 -4 10 4 10 11 7;k~ -11 5 -4 8 4 8 11 5;a r6,-3,0 o -3 -4.5 2.3;s o -3 0 2;s r6,5,-2 o 5 -5.3 1.7;k o 5 -2 1.4;m~ -8 3 -13 2 -13 -2 -8 -1;m~ 9 1 13 -2 12 -6;@y .06 1.3;k~ 0 9 -3 13 -1 16;k~ 1 9 4 12 3 16",
  panckasesi: "m~ -13 -3 -10 6 0 9 10 6 13 -3;k o 0 -3 13 3.3;m -4 9 -5 13 5 13 4 9;s o -4 -3.5 2;s o 4 -3 1.7;@s 6 -4 .07 1.2;a 5 -3 10 -14;a~ 10 -14 13 -15 13 -12;@-;A~ -9 1 -6 5;@u 0 -4 .4;K o -2 -7 .7;K o 2 -8 .5",
  notasehpasi: "@s 0 13 .03 1;a -11 -12 0 -10 11 -12 11 0 0 2 -11 0 -11 -12;A 0 -10 0 2;M -9 -8.5 -2 -7.3;M -9 -5.5 -2 -4.3;M 2 -7.3 9 -8.5;M 2 -4.3 9 -5.5;k o -6.5 -4.5 1;k -5.5 -4.5 -5.5 -9;k o 5 -5 1;k 6 -5 6 -9.5;s 0 2 0 9;s 0 9 -6 14;s 0 9 6 14;s 0 9 0 14",
  samdan: "s 0 12 0 -5;s -6 13 6 13;s -4 11 4 11;s~ -9 -4 -8 3 0 4 8 3 9 -4;a x3,9,0 -10 -10 -8 -10 -8 -4 -10 -4 -10 -10;@n -9 -10 .15 4;k~ -9 -10 -10.3 -12 -9 -15 -7.7 -12 -9 -10;@n 0 -10 .15 4.5;k~ 0 -10 -1.3 -12 0 -15 1.3 -12 0 -10;@n 9 -10 .15 3.7;k~ 9 -10 7.7 -12 9 -15 10.3 -12 9 -10",
  portakal: "@s 0 0 .07 1;s o -3 1 9;S o -3 1 7.5;S r8,-3,1 -3 1 -3 -6.3;k o 8 -6 5.5;m~ 8 -11 11 -15 15 -14 13 -11 8 -11;K o 7 -7 .3;K o 10 -5 .3",
  balkavanozu: "s~ -8 -6 -9 8 -7 12 7 12 9 8 8 -6 -8 -6;k -7 -10 7 -10 7 -6 -7 -6 -7 -10;a -6 0 6 0 6 7 -6 7 -6 0;k x3,3,0 -4 3.5 -3 2 -1.7 3.5 -3 5 -4 3.5;@s 10 -12 .12 1;s 12 -16 6 -10;@u 0 5 .3;S~ 9 -1 8 2 9 4 10 2 9 -1",
  sandalet: "@s 0 8 .05 1;s~ -9 12 -11 4 -9 -6 -5 -10 -2 -6 -2 4 -3 12 -9 12;k~ -10 2 -6 -4 -2 1;s~ 4 13 3 4 4 -6 8 -10 11 -6 11 4 10 13 4 13;k~ 3.5 1 7.5 -4 11 1;k -6 -4 -6 -7;k 7.5 -4 7.5 -7",
  ruzgarhorozu: "a 0 13 0 -3;a -6 13 6 13;a -9 3 9 3;k -9 3 -6.5 1;k -9 3 -6.5 5;A x2,16,0 -8 6 -8 9;@y .12 1.1;s~ -8 -12 -9 -5 -4 -3 4 -3 7 -8 10 -9 8 -12 5 -12 2 -7 -2 -7 -8 -12;k~ 5 -12 5.5 -14.5 7 -13 8.5 -14.5 8 -12;a o 7 -10.5 .4;s -12 -1.5 12 -1.5;s 12 -1.5 9.5 -3.5",
  canakanten: "@s 0 5 .12 .6;a~ -13 -6 -9 4 0 7 9 4 13 -6 -13 -6;A~ -8 -6 -5 1 0 3.5 5 1 8 -6;s 0 5 0 -11;S -7 -5 0 -11;S 7 -5 0 -11;k o 0 -12 1.3;@-;a 0 7 -5 14;a 0 7 5 14;a -7 14 7 14;@p 2.5;m~ 4 -14 6 -12 5 -9;m~ 7 -16 10.5 -12.5 9 -8",
  tuplutv: "a~ -13 -6 -12 -7 12 -7 13 -6 13 10 12 11 -12 11 -13 10 -13 -6;m~ -10 -4 -3 -5 4 -4 4.5 2 4 8 -3 9 -10 8 -10.5 2 -10 -4;k o 8.5 -2 1.6;k o 8.5 3 1.6;a i 8 11 9 14;a 0 -7 -6 -14;a 0 -7 6 -14;@p 6;M -8 -1 2 -1;M -8 2 2 2;M -8 5 2 5",
  yildizkavanozu: "m~ -8 -7 -9 8 -7 12 7 12 9 8 8 -7;s -7 -11 7 -11 7 -7 -7 -7 -7 -11;@p 2;s r5,-3,6 -3 6 -3 3.5;s r5,3,1 3 1 3 -2;s r5,-3,-2 -3 -2 -3 -4;s r5,4,8 4 8 4 6;@u 2 -5 .3;s r5,0,-13 0 -13 0 -14.5",
  takimyildizi: "@d 0 0 .06;M -12 4 -6 -3 0 -1 5 -8 11 -10;M 0 -1 3 7 11 9 13 2;M 0 -1 -5 9 3 7;@p 2;s o -12 4 1.1;s o -6 -3 1.4;s o 0 -1 1.8;s o 5 -8 1.3;s o 11 -10 1.6;s o 3 7 1.3;s o 11 9 1;s o 13 2 .9;s o -5 9 1.5",
  siren: "k~ -7 5 -7 -5 -4 -9 4 -9 7 -5 7 5 -7 5;a -11 5 11 5 11 11 -11 11 -11 5;@d 0 -2 1.5;s -4 -4 4 -4 4 0 -4 0 -4 -4;@p 4;k i 10 -6 14 -8;k i 10 -1 15 -1;k i 6 -12 8.5 -15.5;k 0 -12 0 -16",
  dinozor: "@s 0 11 .05 1.3;m~ -15 6 -8 4 -4 -2 0 -5 1 -12 5 -15 12 -14 13 -10 7 -8 7 -1 5 4 4 7 -2 8 -8 8 -15 6;m 2 7 2 13 5 13;m -3 8 -3 13 0 13;m 7 -4 10 -3 10 -1;a o 7 -12 .7;A 8 -9 8.7 -10.3 9.5 -9 10.3 -10.5;s -6 1 -6.5 -3 -3.5 -2.7;s -2.5 -4 -2 -7.5 .5 -6",
  telsiz: "a -6 -6 6 -6 6 13 -6 13 -6 -6;k 4 -6 4 -16;k o 4 -16.5 .6;A x4,0,1.7 -4 -3.5 4 -3.5;s -4 4 4 4 4 7 -4 7 -4 4;k o -2.5 10 1.1;s o 2.5 10 1.1;@p 3;m~ 8 -13 10 -10 8 -7;m~ 11 -15 14 -10 11 -5;m~ -8 -13 -10 -10 -8 -7",
  konserve: "a -7 -7 -7 9;a 7 -7 7 9;a o 0 -7 7 2.3;a~ -7 9 0 11.5 7 9;k -7 -3 7 -3 7 6 -7 6 -7 -3;s o 0 1.5 2.5;@s -6 -8 .1 1.2;a~ -6 -8 -8 -13 0 -15 5 -12 6 -8;@b .06 1.5;s 10 -3 10 8;s x3,1.3,0 8.7 -3 8.7 -8",
  ariyolu: "@b .14 2;s~ 4 2 -1 -2 -7 0 -8 5 -4 8 2 7 4 2;a~ -5 -1 -5 7.7;a~ -2 -2 -1.5 7.9;a o 5.5 3 2.6;a~ -3 -2 -7 -10 -1 -11 0 -3;a~ 0 -2 2 -10 6 -7 2 0;A~ 7 1 9 -2;@-;S~ -11 6 -14 9 -11 12 -8 10 -12 14",
  siginak: "k -12 -1 0 -11 12 -1 -12 -1;k -10 -1 10 -1 10 12 -10 12 -10 -1;a -5 2 5 2 5 12 -5 12 -5 2;A -5 2 5 12;A 5 2 -5 12;a o 0 -5 1.8;s -12 12 12 12;@s 6 -6 .06 1;A 9 -4 9 -9 12 -9",
  sifir: "@n 0 -1 .03 .9;s o 0 -1 7 10;s o 0 -1 4.3 7;@p 1.5;k r12,0,-1 0 -12.3 0 -14.5;@-;a -14 12 14 12;A x7,4,0 -13 12 -11 14",
  civciv: "a -8 1 -5 -2 -3 1 0 -2 3 1 5 -2 8 1;a~ -8 1 -8 7 -4 11 0 12 4 11 8 7 8 1;@b .05 2;s o 0 -4 5.5 5 155 385;k -1.5 -3.6 0 -2 1.5 -3.6 -1.5 -3.6;a o -2.2 -5.5 .5;a o 2.2 -5.5 .5;s~ 0 -9 -1.5 -11;s~ 0 -9 1 -11.5;@b .09 1.5;a~ -6 -12 -4 -16 0 -17 4 -16 6 -12;a -6 -12 -4 -14 -2 -12 0 -14 2 -12 4 -14 6 -12",
  zar: "a -10 -3 0 -3 0 8 -10 8 -10 -3;a -10 -3 -6 -8 5 -8 0 -3;a 5 -8 5 3 0 8;k o -7.5 -.5 .7;k o -5 2.5 .7;k o -2.5 5.5 .7;m o -2.5 -5.5 1 .5;m o 2 -1.5 .5 .8;m o 3.5 2 .5 .8;@s 10 6 .12 1.3;s 7 2 14 4 12 11 5 9 7 2;k o 8 4.5 .6;k o 11 8.5 .6",
  neon: "k -11 -8 3 -8 3 -12 13 -4.5 3 3 3 -1 -11 -1 -11 -8;a -3 -1 -3 12;a -1 -1 -1 12;a -6 12 2 12;@p 3;s o -8.5 -4.5 .7;s o -5.5 -4.5 .7;s o -2.5 -4.5 .7;s o .5 -4.5 .7;s o 3.5 -4.5 .7;s o 6.5 -4.5 .7;m x2,20,0 -11 5 -8 5",
  pasta: "a -10 4 10 4 10 11 -10 11 -10 4;a -6 -3 6 -3 6 4 -6 4 -6 -3;k~ -10 5 -8 7.5 -6 5 -4 7.5 -2 5 0 7.5 2 5 4 7.5 6 5 8 7.5 10 5;k~ -6 -2 -4.5 .3 -3 -2 -1.5 .3 0 -2 1.5 .3 3 -2 4.5 .3 6 -2;s 0 -3 0 -8;m -13 11.5 13 11.5;@n 0 -8 .08 4;s~ 0 -8 -1.3 -10 0 -13 1.3 -10 0 -8",
  kiraz: "@s 2 -12 .07 1;k o -5 6 4.6;k o 6 7 4.6;m~ -5 1.5 -3 -5 2 -12;m~ 6 2.5 5 -4 2 -12;m~ 2 -12 6 -15 11 -12 7 -9 2 -12;M 3 -12 9 -12;A~ -7.5 4.5 -6.5 3.2;A~ 3.5 5.5 4.5 4.2",
  takvim: "a -10 -8 10 -8 10 11 -10 11 -10 -8;k -10 -3.5 10 -3.5;a i 5 -10 5 -6;M x4,4.6,0 -8.3 -1.5 -5.8 -1.5 -5.8 1 -8.3 1 -8.3 -1.5;M x4,4.6,0 -8.3 2.5 -5.8 2.5 -5.8 5 -8.3 5 -8.3 2.5;M x4,4.6,0 -8.3 6.5 -5.8 6.5 -5.8 9 -8.3 9 -8.3 6.5;@n 6.8 7.7 .1 1.6;s o 6.8 7.7 2.5",
  yapboz: "@s 0 0 .07 .8;m~ -8 -8 -2 -8 -3 -11 0 -13 3 -11 2 -8 8 -8 8 -2 11 -3 13 0 11 3 8 2 8 8 2 8 3 5 0 3 -3 5 -2 8 -8 8 -8 2 -5 3 -3 0 -5 -3 -8 -2 -8 -8;@p 2;s 10 -10 12 -12;s -10 10 -12 12;s 11 9 13 11",
  polaroid: "@s 0 -12 .06 .9;a -9 -11 9 -11 9 11 -9 11 -9 -11;m -7 -9 7 -9 7 4 -7 4 -7 -9;s o -2.6 -2.5 2;k o 2.6 -2.5 2;s~ -6 4 -5 .5 -2.6 -.3 0 4;k~ 0 4 .5 .5 2.6 -.3 5.5 .8 6 4;A~ -4 8 -2 7 0 8 2 7 4 8;k o 0 -12 .9",
  yuzuk: "s o 0 4 8;s o 0 4 6.2;m -4.5 -8 -2.5 -11 2.5 -11 4.5 -8 0 -4 -4.5 -8;M -4.5 -8 4.5 -8;M -1.5 -8 0 -4 1.5 -8;@p 2;a i 7 -13 9 -15;a i 8 -9 11 -9.5;a 0 -13 0 -15.5",
  kaset: "a -13 -8 13 -8 13 9 -13 9 -13 -8;k -11 -6 11 -6 11 4 -11 4 -11 -6;a -8 9 -6.5 5.5 6.5 5.5 8 9;s -3 -3 3 -3 3 1.5 -3 1.5 -3 -3;M -9 -4.5 9 -4.5;@d -6.5 -.8 .9;s o -6.5 -.8 2.3;S r3,-6.5,-.8 -6.5 -1.6 -6.5 -2.8;@d 6.5 -.8 .9;s o 6.5 -.8 2.3;S r3,6.5,-.8 6.5 -1.6 6.5 -2.8;@y .05 1.4;k~ 0 9 2 12 6 10.5 9 13 14 11.5",
  yatak: "@b .05 .8;a -11 -7 -11 4;a 11 -3 11 4;a -11 3 11 3;k~ -7 -1 -2 -2.5 5 -1.5 11 -.5;s~ -10.5 0 -9.5 -3.5 -5 -3.5 -4 -.5 -8 .5 -10.5 0;m~ -12 8 -13 5 -9 5 -6 4 -2 6 2 4.5 6 6 10 5 13 7.5 11 10 -10 10 -12 8;@u 3 -5 .12;s -2 -6 1 -6 -2 -3 1 -3;s 2 -10 4.5 -10 2 -7.5 4.5 -7.5",
  dusyakalayan: "@s 0 -15 .06 .9;a 0 -15 0 -12;k o 0 -4 8;A r8,0,-4 0 -12 4.2 -7.5;A r8,0,-4 0 -8.5 2.6 -5.4;s o 0 -4 1.2;m 0 4 0 7;m i 5 2.2 5 5;s~ 0 7 -1.5 9.5 0 13 1.5 9.5 0 7;k i~ 5 5 3.5 7.5 5 11 6.5 7.5 5 5",
  buyutec: "@s 0 0 .12 .8;a o -3 -4 8;A o -3 -4 6.6;k 2.5 2.5 10 11 11.7 9.5 4.2 1;s~ -5.5 -6 -4.5 -8 -1.8 -8 -.8 -6 -3 -4 -3 -2;s -3 0 -3 .6",
  durak: "a -12 -8 7 -8;a -11 -8 -11 11;a 6 -8 6 11;k -8 4 3 4;k -6 4 -6 11;k 1 4 1 11;K -8 1 3 1;s 11 -7 11 11;s o 11 -9.5 2.6;S 10 -10.3 12 -10.3 12 -8.7 10 -8.7 10 -10.3;m -15 11 15 11;@u -1 4 .5;M x6,3,0 -10 -6 -10.5 -4",
  sapka: "@s 0 5 .04 1;k~ -14 1 -11 6 0 8 11 6 14 1 10 3.5 0 5 -10 3.5 -14 1;k~ -7 4 -7.5 -5 -4 -9.5 0 -7 4 -9.5 7.5 -5 7 4;s~ -7.2 .5 0 2.5 7.2 .5;s~ -7 3 0 5 7 3;@p 2;a r5,0,-13 0 -14.6 .9 -13.9",
  kanat: "@b .05 1;a i~ 1.5 7 2 -3 6 -9 13 -11 12 -7 13.5 -5 11 -3 12 -1 9 1 9 3 6 4 4 8 1.5 7;A i~ 3.5 -1 6.5 -5.5 11 -8;A i~ 3.5 2 6.5 -1.5 10 -3.5;A i~ 3.5 5 5.5 2 8 1;s o 0 -13 4 1.2",
  nal: "@s 0 -11 .07 .9;a~ -6.5 11 -9 3 -8 -5 -4 -10 0 -11 4 -10 8 -5 9 3 6.5 11;a~ -3.2 10 -5.5 3 -5 -3 -2.5 -6.5 0 -7.3 2.5 -6.5 5 -3 5.5 3 3.2 10;a i 6.5 11 3.2 10;k i o 7 2 .5;k i o 6.3 -3 .5;k i o 3.5 -7.8 .5",
  kaktus: "m~ -2.5 11 -3 -8 0 -12 3 -8 2.5 11;m~ -3 2 -9 1 -9.5 -5 -8 -6 -6.7 -4 -6.3 -1.5 -3 -1;m~ 3 4 8.5 3 9.3 -2 8 -3.7 6.6 -2 6 .5 3 1;M 0 -9 0 9;k r5,0,-13 0 -13 1 -15.3 -1 -15.3 0 -13;s -13 11 13 11;s o 11 -12 2.6;@p 1.5;S r8,11,-12 11 -15.3 11 -16.5",
  klaket: "a -11 -3 11 -3 11 10 -11 10 -11 -3;M -8 1 8 1;M -8 4 8 4;M -8 7 2 7;@s -11 -4 .1 1.3;k -11 -4 10 -9 9.2 -12 -12 -7 -11 -4;k x4,5,-1.2 -8.5 -4.7 -6.8 -8.2",
  bavul: "@b .03 1.5;k -11 -5 11 -5 11 9 -11 9 -11 -5;a~ -4 -5 -4 -9 4 -9 4 -5;s i 7 -5 7 9;m o 0 2 3;M -2 2 2 2;a i o 8 10.2 1.1",
  kafes: "s~ -8 9 -8 -4 0 -12 8 -4 8 9;s -9 9 9 9;S~ -4 9 -4 -5 0 -12 4 -5 4 9;S 0 9 0 -12;s o 0 -13.2 1;k 8 -2 12.5 -4 12.5 5 8 7;K 10 -3 10 6;@b .12 2.2;a~ -15 -9 -13 -12 -12 -10 -11 -12 -9 -9",
  kar: "@d 0 -1 .15;a r6,0,-1 0 -1 0 -13;m r6,0,-1 -3 -12 0 -9 3 -12;m r6,0,-1 -2.3 -7.5 0 -5.3 2.3 -7.5",
  dalgic: "s o 0 -3 9;k o 0 -3 5.2;K o 0 -3 4;K -3.5 -5 3.5 -5;s i~ 7.5 2.5 11 7 11 11;s -11 11 11 11;s i o 9.3 -3 1.3 2.3;s~ 0 -12 4 -15 9 -14 13 -16;@u 0 -6 .2;m o 13 -6 1;m o 14.5 -2 .7;m o -13 -4 .9",
  capa: "@s 0 -12 .07 .8;a o 0 -11 2;a 0 -9 0 9;a -5 -6 5 -6;a i~ 0 9 6 8 10 2;a i 7.3 3.8 10 2 11 5;k~ 0 -13 4 -15 8 -13 12 -16;@u 0 -6 .2;m o 7 -2 .8;m o -8 -3 .6;m o -10 -7 .8",
  ruzgargulu: "a 0 0 0 13;@d 0 -3 1.1;k r4,0,-3 0 -3 0 -12.5 6.5 -8.5 0 -3;s o 0 -3 1.1",
  topuklu: "k~ -12 8 -7 6.5 -2 2 3 -3 7 -7 11 -7.5;k~ 11 -7.5 10.5 -3 9.5 0;k 9.5 0 10 11 8.3 11 7 1;k~ 7 1 3 5 -3 9.5 -10 10.5 -12 8;K~ -8 7.5 -4 7 1 2 6 -3;s~ -7 6 -10 2 -6 3.5 -3 1 -5 5;@p 2;a r4,3,-12 3 -12.7 3 -15",
  yonca: "@s 0 12 .05 1;m r4,0,-4 0 -4 -4 -6.5 -4.2 -10 -1.6 -11.5 0 -10 1.6 -11.5 4.2 -10 4 -6.5 0 -4;M r4,0,-4 0 -4.8 0 -8.5;m~ 0 -3 1.3 4 -2 12",
  bumerang: "@d 0 -1 .9;k~ -11 6 -7 -5 0 -10 7 -5 11 6 8 7.5 4 0 0 -4 -4 0 -8 7.5 -11 6;S i~ 3 -5.5 6.5 0",
  semsiye: "@s 0 12 .05 1;k~ -13 0 -10 -8 0 -12 10 -8 13 0;k~ -13 0 -9 -2 -4.5 0 0 -2 4.5 0 9 -2 13 0;K i~ 0 -12 3.8 -7 4.5 0;a 0 -12 0 -14;a 0 -1.5 0 9;a~ 0 9 1.2 11.5 3.3 11.5 4 9",
  uzgunbulut: "@b .04 1;a~ -11 2 -13 -2 -9 -5 -7 -10 -1 -12 4 -9 9 -8 12 -3 11 2 6 4 -7 4 -11 2;m i o 3 -4 .7;m~ -2.5 1 0 -.7 2.5 1;@u 0 5 .3;m x5,5,0 -10 5 -10.5 7.5",
  daktilo: "m -11 1 11 1 13 11 -13 11 -11 1;m -9 1 -8 -4 8 -4 9 1;a -6 -4 -6 -14 6 -14 6 -4;A -4 -11 4 -11;A -4 -8.5 4 -8.5;A -4 -6 0 -6;k x6,4,0 o -10 4 .9;k x6,4,0 o -10 7.8 .9;s i o 9.5 -3 1.2",
  kravat: "@s 0 -12 .05 1;k -3 -12 3 -12 1.7 -8 -1.7 -8 -3 -12;k -1.7 -8 -5 7 0 12 5 7 1.7 -8;s -2.8 -2 2.5 -5;s -4 3 3.6 -1;s -4.5 7 4.6 3;@-;a i 2.5 -13 7 -15.5 10 -9 3 -8",
  maske: "@s 0 0 .05 1;s~ -10.5 -6 -5 -8.5 0 -6 5 -8.5 10.5 -6 9.5 2 5 5 2 1.5 0 .5 -2 1.5 -5 5 -9.5 2 -10.5 -6;a i~ 2.3 -2 5 -4 7.5 -2.5 5 -.5 2.3 -2;k i~ 7 -8 8 -13 12 -15 11 -9 8.5 -7.5;a 10 1 13 11",
  palmiye: "s~ -3 11 -1.5 3 .5 -5;s~ 0 11 .8 4 2 -5;a~ -13 11 0 10 13 11;M~ -13 13 -6 12.3 0 13 6 12.3 13 13;k o 0 -3.7 1;k o 2.7 -3.5 1;@s 1 -5 .06 1;m~ 1 -5 6 -10 12 -7 8 -7.5 1 -5;m~ 1 -5 8 -5.5 11 0 7 -3 1 -5;m~ 1 -5 -4 -11 -10 -9 -5 -8.5 1 -5;m~ 1 -5 -6 -6 -10 -1 -5 -4 1 -5;m~ 1 -5 2 -12 7 -14 4 -10 1 -5",
  dudak: "@n 0 0 .03 .9;k~ -12 0 -5 -5.5 -2 -6.5 0 -4.8 2 -6.5 5 -5.5 12 0;k~ -12 0 -5 6.5 0 8 5 6.5 12 0;k~ -12 0 -4 -.8 0 .6 4 -.8 12 0;A~ -4 4.5 0 5.8 3 5;@p 2;s i 11 -8 13 -10;s 0 -10 0 -12.5",
  termometre: "a~ -2 4.5 -2 -11 0 -13 2 -11 2 4.5;a o 0 8 4.2 4.2 -62 242;k o 0 8 2.6;A x5,0,3 4 -9 6.5 -9;@n 0 6 .12 .8;k 0 5.4 0 -7;@u 0 -5 .25;s~ -7 0 -8 -2 -6 -4 -7 -6;s~ 10 2 9 0 11 -2 10 -4",
  kibrit: "@s 0 12 .04 1;s -1 12 -1 -2.6;s 1 12 1 -2.6;s -1 12 1 12;k o 0 -4.3 1.9;@n 0 -2 .06 3.5;k~ 0 -1.5 -5 -4.5 -4 -9 0 -15.5 3 -10 5 -5 0 -1.5;s~ -2.5 -6 -1.5 -9 0 -11 1.5 -8 2.5 -6",
  biber: "@s 4 -9 .08 1;k~ 4 -8 8.5 -4 7 3 0 9 -9 11.5 -11.5 10 -5 7 -1 2 0 -4 1 -7 4 -8;m~ 1.5 -7 4 -10 8 -7 6 -6 4 -7.5 1.5 -7;m~ 4 -10 4 -13 7 -15;A~ 5.5 -3 5 1 2 5;@u 0 -4 .25;s~ -7 1 -8 -1 -6 -3;s~ -10 3 -11 1 -9 -1",
  can: "a 0 -16 0 -13;a o 0 -12 1.2;@s 0 -12 .13 1.6;s~ 0 -10.8 -5 -9 -6.5 -2 -7.5 4 -10.5 8 0 9.5 10.5 8 7.5 4 6.5 -2 5 -9 0 -10.8;S~ -7.6 4 0 5.5 7.6 4;K~ -3.5 -7 -4.5 -2 -5 1;k o 0 11 1.6;@p 2;m i~ 11 -6 13 -2 12.5 2;m i~ 14 -8 16 -2 15 4",
  copkutusu: "a -7 -4 -5.5 11 5.5 11 7 -4;a -9 -4 9 -4;A i 3 -1.5 2.5 9;A 0 -1.5 0 9;@s -9 -5 .1 1.2;k -9 -6 9 -8;k~ -2 -6.8 -1.5 -9.2 1.5 -9.5 2 -7.3;@u 0 4 .25;s~ 11 -13 13 -12 13 -10 11 -9.5 10 -11 11 -13",
  kilit: "s -8 -1 8 -1 8 11 -8 11 -8 -1;k o 0 4 1.7;k 0 5.6 0 8.5;S -6 1 -6 9;@b .05 .9;a~ -5.3 -1 -5.7 -8 0 -12.5 5.7 -8 5.3 -1;a~ -3.2 -1 -3.5 -7 0 -10 3.5 -7 3.2 -1",
  gokkusagi: "k o 0 6 13 13 180 360;s o 0 6 11 11 180 360;m o 0 6 9 9 180 360;@b .04 1;a i~ 8 8 7 5.5 9.5 4.5 12 3 14 5 16 7 13.5 9 8 8",
  arp: "s~ -7 11 -8.5 -4 -6 -13 -2 -11 2 -8 6 -9 9 -12;s 9 -12 6 4 -7 11;@p 2;A -5 -11.5 -5 9.5;A -3 -11 -3 8.3;A -1 -9.5 -1 7;A 1 -8 1 6;A 3 -8 3 5;A 5 -8.5 5 4;@u 2 -5 .2;k o 11 -3 .9;k 11.9 -3 11.9 -7 13.5 -6",
  makara: "s -6 -10 6 -10 6 -7 -6 -7 -6 -10;s -6 8 6 8 6 11 -6 11 -6 8;k x7,0,2 -4.5 -6 4.5 -5;@y .05 1.2;k~ 4.5 7 9 4 12 8 8 11 9 13 14 12",
  soytari: "@s 0 9 .05 1.2;k~ -7 5 -8 -5 -13 -3;m~ -13 -3 -8 -11 -2 -5;s~ -2 -5 0 -13 2 -5;m~ 2 -5 8 -11 13 -3;k~ 13 -3 8 -5 7 5;a~ -7 5 0 7 7 5;a~ -7.3 8 0 10 7.3 8;a i 7 5 7.3 8;s i o 13.3 -1.5 1.3;s o 0 -14.3 1.3",
  parfum: "m -7 -2 7 -2 8 11 -8 11 -7 -2;M~ -7.3 3 0 4 7.3 3;a -2 -2 -2 -5 2 -5 2 -2;s -3 -5 3 -5 3 -9 -3 -9 -3 -5;k~ -3 -7 -8 -6 -10 -2;k o -10 0 2;@u 4 -3 .2;s o 6 -8 .5;s o 8 -10.5 .7;s o 8.5 -7 .5;s o 11 -9 .8",
  kartkule: "k x3,8,0 -12 11 -8 3 -4 11;a -10 3 10 3;m x2,8,0 -8 3 -4 -5 0 3;a -6 -5 6 -5;@s 0 -5 .05 1.2;s -4 -5 0 -13 4 -5;@-;A -15 11 15 11",
  kokteyl: "a -10 -10 10 -10 0 1 -10 -10;a 0 1 0 10.5;a~ -5 11.5 0 10.5 5 11.5;k~ -7.3 -7 -3 -7.6 3 -6.4 7.3 -7;s o 8 -11.5 2.8;S 8 -14.3 8 -8.7;m 2 -3 -5 -14;m o 1 -4.6 1.2;@u 0 -2 .3;s o -3 -4.5 .4;s o -1 -2.5 .4",
  buket: "a -9 -1 0 12 9 -1;a~ -9 -1 -4.5 1 0 -1 4.5 1 9 -1;m~ 0 7 4 5 5 9 0 7 -4 5 -5 9 0 7;@s 0 6 .04 1;k r6,-5,-5 -5 -5 -6.3 -8 -3.7 -8 -5 -5;s r6,5,-5 5 -5 3.7 -8 6.3 -8 5 -5;k r6,0,-10 0 -10 -1.3 -13 1.3 -13 0 -10;m i~ 9 -2 12.5 -4 11 -8 9 -2",
  disko: "a 0 -16 0 -10;a o 0 -1 9;A o 0 -1 4 9;A 0 -10 0 8;A -8 -5 8 -5;A -9 -1 9 -1;A -8 3 8 3;@p 3;s i 11 -8 14 -10;k i 11.5 -1 15 -1;m i 10 6 12.5 8;s r4,-4,-4 -4 -4.5 -4 -7;s r4,4,1 4 .5 4 -1.5",
  topac: "@s 0 12 .13 2.4;k~ -9 -3 -7 4 0 11.5 7 4 9 -3;k o 0 -3 9 2.5;s~ -8.3 1 0 4 8.3 1;a 0 -4 0 -12;a o 0 -12.8 .9;@-;M~ -9 12.3 0 13.5 9 12.3;@p 3;m i~ 11 -5 13 -2 11 1",
  hortum: "@y .07 2.2;m o 0 -12 12 2.5;@y .1 2.5;m o 1 -8 9 2;a o 0 -4 6.8 1.7;@y .07 3;a o -1 0 4.8 1.3;m o 0 4 3.3 1;m o 1 7.5 2.2 .8;@-;s~ -12 12 -4 10.5 4 10.5 12 12;@d 0 -2 .9;k -11 -2 -8 -2 -8 1 -11 1 -11 -2;s 11 2 13 0",
  vantilator: "a o 0 -4 10;A r8,0,-4 0 -7.5 0 -14;s o 0 -4 1.5;a i 1 6 1.5 10;a~ -7 12 0 9.5 7 12 -7 12;@d 0 -4 2.4;m r3,0,-4 0 -4 -4 -8 -1 -12.5 3.5 -10 0 -4",
  donmedolap: "a -7 12 0 -3 7 12;a -10 12 10 12;s o 0 -3 1.2;@d 0 -3 .25;a o 0 -3 10.5;A r8,0,-3 0 -3 0 -13.5;k r8,0,-3 -1.4 -12.4 1.4 -12.4 1.4 -15 -1.4 -15 -1.4 -12.4",
  kale: "a -11 11 -11 -6 -9 -6 -9 -4 -7 -4 -7 -6 -5 -6 -5 1 5 1 5 -6 7 -6 7 -4 9 -4 9 -6 11 -6 11 11 -11 11;a -3 1 -3 -8 3 -8 3 1;k -4 -8 0 -13 4 -8 -4 -8;m~ -2.5 11 -2.5 6 0 4 2.5 6 2.5 11;s i 8 -1 8 2;s 0 -5.5 0 -3;@y .03 3;k 0 -13 0 -16.5 4 -15.5 0 -14.5",
  kilic: "@s 0 6 .05 .8;a -1.6 5 -1.6 -12 0 -15.5 1.6 -12 1.6 5;A 0 -13 0 5;s -6 5 6 5 6 6.8 -6 6.8 -6 5;k i 1 7 1 11;s o 0 12 1.2;@p 1.6;s r4,5,-9 5 -9.7 5 -12.5;s r4,-6,-3 -6 -3.5 -6 -5.5",
  yaprak: "@s 0 0 .2 .9;k~ 0 9 -5 6 -8.5 0 -6 -7 0 -14 6 -7 8.5 0 5 6 0 9;k 0 13 0 -11;K i 0 5 5 1;K i 0 0 6.3 -4;K i 0 -5 4.5 -8.5;@y .08 1.1;S~ -12 8 -9 10 -12 12;S~ 12 -12 9 -10 12 -8",
  plajsemsiye: "k~ -12 -3 -9 -10 0 -12.5 9 -10 12 -3 -12 -3;S i~ 0 -12.5 4 -8 4.5 -3;a 0 -3 0 10;s~ -14 10 -5 9 5 10.5 14 10;@b .07 1.6;k o 9 6 2.9;K~ 6.3 5.3 9 6 11.5 5;@y .05 1;m~ -14 13 -9 12 -4 13 1 12 6 13 11 12 14 13",
  ufo: "@b .07 1.2;a o 0 -5 12 3.4;m~ -6 -7 -5 -12 0 -14 5 -12 6 -7;@p 2.5;s i o 8 -4.5 .8;s i o 3 -3.3 .8;@p .8;S i 4 -1 8 11;S o 0 11 8 1.5",
  roket: "@b .06 2;a~ -4 6 -5.3 -3 0 -14.5 5.3 -3 4 6 -4 6;m o 0 -3 2.3;k i~ 4.5 1 8 4 8 10 4 6;k~ -3.6 -8 0 -7 3.6 -8;@n 0 7 .1 5;s~ -2.5 7 -2 10 0 14 2 10 2.5 7;@p 1.5;s r4,11,-9 11 -9.5 11 -11.5;s r4,-11,-4 -11 -4.5 -11 -6.5",
  uzayli: "@s 0 9 .05 1.1;m~ 0 9 -5 4 -8.5 -3 -6.5 -10 0 -13 6.5 -10 8.5 -3 5 4 0 9;a i~ 1.5 .5 2 -4 6.5 -6 5.8 -1.5 1.5 .5;M~ -1.8 5 0 5.8 1.8 5;s i~ 3 -12 5 -14 5.5 -15;s i o 5.7 -16 .9",
  fotomakine: "a -12 -5 12 -5 12 9 -12 9 -12 -5;a -5 -5 -3 -9 3 -9 5 -5;m o 0 2 5.5;m o 0 2 3;M~ -1.5 1 -.5 .3;k o 9 -2 1;s -10 -7 -7 -7 -7 -5;@p 1.3;s r8,-8.5,-11 -8.5 -12 -8.5 -14.5",
  megafon: "@s -6 0 .05 1.3;k -5 -3 7 -10 7 8 -5 2 -5 -3;k -5 -3 -9 -3 -9 2 -5 2;a -6 2.2 -4 9 -1.5 9 -2.7 3.2;@p 2.5;s~ 9.5 -5 11.5 -1 9.5 3;s~ 12 -8 15 -1 12 6",
  havaifisek: "@n 0 -5 .1 1;s r12,0,-5 0 -8 0 -13.5;k r12,0,-5 1 -7.5 1.8 -10;@n 8 6 .12 1.3;k r8,8,6 8 4.3 8 1.3;@n -8 7 .12 1.6;m r8,-8,7 -8 5.3 -8 2.3",
  karavan: "@b .02 4;a~ -12 6 -12 -4 -9 -9 5 -9 9 -4 9 6 -12 6;k -12 0 2 0;m -9.5 -6 -3 -6 -3 -2 -9.5 -2 -9.5 -6;a 3 6 3 -6 7 -6 7 6;s o 4 0 .4;a o -5 7 2.7;A o -5 7 1;a 9 5 14 5;@u -7 0 .5;s x4,7,0 -7 11.5 -3.5 11.5",
  harita: "s -12 -7 -4 -10 4 -7 12 -10 12 7 4 10 -4 7 -12 10 -12 -7;S -4 -10 -4 7;S 4 -7 4 10;m~ -9 6 -7 0 -2 3 1 -3 5 1 7 -3;@n 8.5 -5.5 .15 1.5;k 7 -7 10 -4;k 10 -7 7 -4",
  tabela: "a i .8 12 .8 -13;s 1 -12 9 -12 12 -9.5 9 -7 1 -7 1 -12;k -1 -5 -9 -5 -12 -2.5 -9 0 -1 0 -1 -5;m 1 2 8 2 10.5 4 8 6 1 6 1 2;S 3 -9.5 8 -9.5;K -8 -2.5 -3 -2.5;M 3 4 7 4;s~ -7 12 0 11 7 12",
  papyon: "@s 0 0 .05 1.2;k i~ 1.5 -1.5 7 -6.5 11.5 -5.5 10.5 0 11.5 5.5 7 6.5 1.5 1.5;k -1.7 -2.2 1.7 -2.2 1.7 2.2 -1.7 2.2 -1.7 -2.2;K i~ 2 0 4.5 -1 7 -2;s i o 7.5 2 .5;s i o 8.5 -3 .5;s i o 5.5 3.2 .5",
  dikis: "a -11 11 7.5 -9;a -11 11 9.5 -7.5;a~ 7.5 -9 11 -12 9.5 -7.5;s o 6 6 4.3;S o 6 6 3.2;S x2,1.8,0 o 5.1 5.1 .4;S x2,1.8,0 o 5.1 6.9 .4;@y .05 1.1;k~ 9.3 -9.5 14 -12 9 -16 1 -11 -5 -14 -12 -9 -8 -3 -13 1",
  ceket: "m -4 -11 -11 -7 -12.5 6 -9.5 6.5 -8 -2 -8 11 8 11 8 -2 9.5 6.5 12.5 6 11 -7 4 -11;a i 4 -11 5 -4 0 3;m 0 3 0 11;k o 1.6 5.5 .5;k o 1.6 8.5 .5;s 4 0 6.5 0;M i 3.5 6.5 6.5 6;A~ -4 -11 0 -9.5 4 -11",
  kayik: "@b .05 1;s~ -12 2 -8 8 8 8 12 2;s~ -12 2 0 4 12 2;a~ -5 3 0 2 5 3;k 1 -3 9 11;k~ 9 11 12 13.5 11 10 9 9;@y .05 1;m~ -15 9 -10 8 -5 9.5 0 8.5 5 9.5 10 8 15 9;m~ -13 12 -8 11 -3 12.5 2 11.5 7 12.5 12 11",
  gazete: "@s 0 0 .04 .9;a -9 -12 9 -12 9 11 -9 11 -9 -12;k -7 -9.5 7 -9.5;k -7 -7.5 7 -7.5;m -7 -5 0 -5 0 2.5 -7 2.5 -7 -5;M -6.5 2 -4 -1.5 -2.5 .5 -1 -2;A x4,0,2.2 2 -4.5 7 -4.5;A x3,0,2 -7 5 7 5",
  tuykalem: "@s -7 9 .05 1.3;a~ -7.5 9.5 -1 0 6 -8 11 -14;m~ -3 2.5 -5 -5 2 -12 11 -14 10 -5 4 1 -3 2.5;M 1 -2 -1 -6;M 4 -5.5 2.5 -10;M 3 -4 7.5 -4.5;@-;s~ -12 11 -8 10 -5 12 -2 10 1 12 4 10.5 9 11.5",
  besik: "@s 0 -3 .08 1.2;s~ -10 -2 -9 6 9 6 10 -2;s -10 -2 10 -2;s~ 10 -2 10.5 -10 5 -11.5 2 -2;S~ 10 -6 7 -7 4 -7;k~ -11 8 -5 11 5 11 11 8;k i 7 6 7 10.5;M i 3 0 3 4;M 0 0 0 4;@b .05 1.4;m r5,-7,-9 -7 -10.6 -6 -9.8;s o -3 -12 1",
  ahtapot: "@b .04 1;k~ -6 1 -8.5 -6 -5 -12 0 -13.5 5 -12 8.5 -6 6 1;a i o 3 -5 1.6;a i o 3 -4.7 .4;K~ -1.5 -1.3 0 -.5 1.5 -1.3;@y .05 1.6;k i~ 6 1 9 5 13 5 12 2;k i~ 4 1 5 7 9 11 11 8;k i~ 1.5 1 1 7 3 12 5 10",
  denizanasi: "@b .07 1;m~ -9 -2 -7.5 -10 0 -13.5 7.5 -10 9 -2;m~ -9 -2 -6 0 -3 -2 0 0 3 -2 6 0 9 -2;M~ -5 -8 -2 -11;@y .07 1.7;k x4,4,0~ -6 0 -5 4 -7 8 -5 12;@u 0 -4 .2;a o 11 -6 .8;a o -12 -3 .6",
  olta: "s~ -13 12 -3 -4 9 -14;A 9 -14 9 3;k o -8 4 1.7;@s 9 -14 .06 1.3;a~ 9 3 9 8 6.5 8.7 5.3 6;k~ 7 8 4.5 10 8 11.5 5.5 13.5;@y .05 1;m~ -6 1 -2 0 2 1 6 0 10 1 14 0",
  suseni: "@s 0 12 .04 1;m~ 0 1 -5 -4 -4.5 -11 0 -14 4.5 -11 5 -4 0 1;M 0 -1 0 -10;m i~ 0 1 6 -3.5 11.5 0 10 6 5 5.5 0 1;s i~ 1.8 1.3 5 2 8 3;a 0 1 0 12;a~ 0 12 -5 8 -7 3 -3 7 0 12;a~ 0 12 5 9 8 6 3 8 0 12",
  kirikvazo: "m~ -4 -11 -3 -7 -8.5 -1 -7 7 -4 11 4 11 7 7 8.5 -1 3 -7 4 -11;m -4 -11 4 -11;k 3 -8 0 -4 3.5 -1 -1.5 2.5 2 6 0 9;K 0 -4 -4 -3;K 3.5 -1 6 1;@s 11 10 .1 1;a 10 9 13 8 12.5 11 10 9;@s -11 10 .1 1.3;a -12.5 10 -9.5 9 -10 12 -12.5 10",
  gozluk: "@b .03 1;a i o 5.7 0 4.8;a~ -1 -1 0 -2 1 -1;a i~ 10.4 -1 13.5 -3.5 14.5 0;M i 4 -1 6 -3.3;M i 5 .5 8 -3;@p 1.5;s i 9 -8 11 -10.5;s 0 -8 0 -11",
  tuy: "@s 0 0 .2 .8;a~ 3 13 0 4 -1 -5 2 -14;a~ .5 6 -5.5 2 -7.5 -5 -3 -11 2 -14 5.5 -7 5.5 0 .5 6;A -1 -3 -6 -5.5;A -.3 1 -5 -1;A -.5 -6 -4 -9;A -.5 -2 4.5 -5;A .2 3 4.7 0;@-;m~ -7 13 0 12.3 7 13",
  karakoyun: "@b .02 2;k~ -9 3 -12 0 -10 -4 -7 -7 -3 -6 0 -8 4 -6 7 -4 8 0 6 4 2 5.5 -3 5 -6 5.5 -9 3;a~ 6 -5 7 -10 11 -10.5 13 -6 11 -2.5 7 -3;a o 9.8 -7.3 .4;a~ 7 -9.5 4.5 -11 5 -8;a x2,3,0 -6 5.5 -6 11;a x2,3,0 2 5.5 2 11;K~ -5 -2 -3 0 -1 -2;K~ 1 -1 3 1 5 -1;@-;m -15 11 15 11;m x5,6,0 -13 11 -12.5 9.3",
  orumcek: "@s 0 -16 .06 1;A 0 -17 0 -5;k o 0 -2.5 3;k o 0 4 4.8;k i 3 -2.5 7 -7 10 -5;k i 4 1 9 -2 12 2;k i 4.7 4 10 4 12 9;k i 4 7 7.5 8.5 8 13;a i o 1.2 -3 .5;S -2 3 2 5;S 2 3 -2 5",
  ayakkabi: "@s -10 9 .04 2.5;a~ -11 7 -11.5 -5 -8 -6.5 -4.5 -6 0 -.5 7 1.5 11.5 4 12 7;k -12 7 12.5 7 12.5 10 -12 10 -12 7;s x3,2.4,2.2 -4 -3 -1 -5.2;m~ -10 2 -5 4.5 1 3.5;@p 4;M -15.5 -2 -13 -2;M -16 2 -13.5 2;M -15.5 6 -13.5 6",
  trafik: "a -5 -14 5 -14 5 8 -5 8 -5 -14;a i 1 8 1 13;a i 5 -9 8 -11;a i 5 -2.5 8 -4.5;@p .9;k o 0 -9.5 2.7;@p 1.1;s o 0 -3 2.7;@p 1.3;m o 0 3.7 2.7",
  direksiyon: "@s 0 -1 .4 .8;a o 0 -1 11;a o 0 -1 9;a~ -9 -2 0 -4 9 -2;a~ -8.7 1 -3 1 -2 7.5;a~ 8.7 1 3 1 2 7.5;k o 0 -.5 2.2",
  kamyon: "@b .02 5;m -13 -9 4 -9 4 5 -13 5 -13 -9;k 4 -3 9 -3 12.5 1 12.5 5 4 5;A 6 -1.5 8.5 -1.5 10.3 1 6 1 6 -1.5;a o -8 6 2.8;a o 8 6 2.8;M x3,4,0 -9 -7 -9 3;@u -8 0 .6;s x4,8,0 -11 11 -7 11",
  maymun: "@s 0 8 .06 1.3;k o 0 -3 9;k i o 10.3 -4 3;s~ 0 -7 -4 -10 -7.3 -6 -5 -1 -6 3.5 0 6 6 3.5 5 -1 7.3 -6 4 -10 0 -7;a i o 3 -5 .9;A~ -3 2 0 4 3 2;A i .8 -.7 1.3 -.3;k~ -2 -12 0 -14 1 -12",
  hazine: "s -11 0 11 0 11 10 -11 10 -11 0;s i 7 0 7 10;k -2 -1 2 -1 2 4 -2 4 -2 -1;s~ -11 -3 -11 -9 0 -11 11 -9 11 -3 -11 -3;m -11 0 -11 -3;m 11 0 11 -3;@p 1.7;a i 6 -13 7.5 -15.5;a 0 -13 0 -16;a i 12.5 -9 15 -11",
  davul: "k o 0 -4 11 3;k i 11 -4 11 7;k~ -11 7 0 11 11 7;s -11 -3 -8 9 -4 -1 0 11 4 -1 8 9 11 -3;@s -13 -14 .12 3;a -13 -14 -4 -5;a o -3.6 -4.6 .7;@s 13 -14 .12 3.7;a 13 -14 4 -5;a o 3.6 -4.6 .7",
  gunbatimi: "s o 0 3 8 8 180 360;@p 1;s 0 -7 0 -10.5;s i 5.5 -5.3 7.5 -8.3;s i 9.3 -1 12.5 -2.7;@y .05 1;m~ -15 3 -8 3.6 0 3 8 3.6 15 3;k -9 6 9 6;s -6.5 8.6 6.5 8.6;k -4 11 4 11",
  kulaklik: "@s 0 -12 .05 1.2;a~ -9.3 2 -10 -6 0 -13 10 -6 9.3 2;A~ -7.8 0 -8.3 -5 0 -11 8.3 -5 7.8 0;k i~ 9 -1 12 0 12 8 9 9.5 7 8 7 0 9 -1;@u 1 -6 .22;s o -1 5 1;s 0 5 0 0 2.5 1;m o 2.5 9 .9;m 3.4 9 3.4 5 5.5 6",
  aycicek: "m~ 0 4 .7 9 0 13;m i~ 0 10 4 6 8 7 0 10;@s 0 -5 .12 .7;s r12,0,-5 0 -9 -1.9 -11.5 0 -14.5 1.9 -11.5 0 -9;k o 0 -5 3.9;K -2.8 -7 2.8 -3;K -2.8 -3 2.8 -7;K 0 -8.5 0 -1.5",
  yelkenli: "@s 0 8 .05 1;s~ -11.5 5 -7 10 7 10 11.5 5 -11.5 5;a 0 5 0 -15;k~ 1 -14 7.5 -6 9 3 1 3 1 -14;m~ -1 -12 -5.5 -5 -8 3 -1 3 -1 -12;@y .05 1;m~ -15 9 -10 8 -5 10 0 9 5 10 10 8 15 9;m~ -12 12 -7 11 -2 12.5 3 11.5 8 12.5 13 11.5",
  bayrak: "a -7 12 -7 -14;a o -7 -15 .8;s~ -14 12 -7 11 2 12 14 11.5;@y .04 2;k~ -7 -5 -2 -7 3 -4 10 -6;k~ -7 4 -2 2 3 5 10 3;k~ 10 -6 9.5 -2 10 3;@y .05 2.4;M~ -6.5 -.5 -2 -2.5 3 .5 9 -1.5",
  traktor: "@b .02 5;a o -5 5 6;a o -5 5 2.4;a o 8.5 8 3;k -8 -2 -7 -12 2 -12 3 -2;m -5.5 -10 .5 -10 1.3 -4 -6 -4 -5.5 -10;k 3 -2 12 -2 12 5 2 5;a 9 -2 9 -7;s x3,2,0 5 0 5 3;@u 2 -4 .3;a o 9 -9 .8;a o 10 -11 1.2",
  atlikarinca: "k -12.5 -6 0 -13.5 12.5 -6 -12.5 -6;k~ -12.5 -6 -10 -3.5 -7.5 -6 -5 -3.5 -2.5 -6 0 -3.5 2.5 -6 5 -3.5 7.5 -6 10 -3.5 12.5 -6;s -12 11 12 11;s 0 -5 0 11;S i 7 -4.5 7 11;@b .09 1.5;a i~ 3 2 3.5 5 4 2.5 9 2.8 9.5 6 10 2 10.5 -1 12.5 0 12 -2.5 10 -3 8.5 .3 4 0 3 2",
  newton: "a -11 -10 11 -10;a i 11 -10 12 11;a -14 11 14 11;A x3,4,0 -4 -10 -4 4;a x3,4,0 o -4 6 1.9;@h -8 -10 .5 2.6 0;A -8 -10 -8 4;k o -8 6 1.9;@h 8 -10 -.5 2.6 3.14;A 8 -10 8 4;k o 8 6 1.9",
  terazi: "s 0 -12 0 9;s -5 11.5 0 9 5 11.5 -5 11.5;s o 0 -12.5 .8;@s 0 -10 .12 .9;s~ -9.5 -9 0 -10.5 9.5 -9;A i 9.5 -9 6 1;A i 9.5 -9 13 1;k i~ 5.5 1 9.5 4.5 13.5 1 5.5 1",
  domino: "a x3,4,0 4 -6 6.3 -6 6.3 8 4 8 4 -6;K x3,4,0 4 1 6.3 1;a -15 8.5 15 8.5;@s 0 8 .05 1.4;k -2 8 -6 -5.5 -3.8 -6.3 .3 7.5 -2 8;@s -6 8 .03 1.4;s -8 8 -14 -4 -12 -5 -5.7 7.3 -8 8",
  melek: "@b .05 1;s o 0 -14 3 .8;a o 0 -9 3;a~ -2 -6 -4 2 -7 10 0 11.5 7 10 4 2 2 -6;m i~ 3 -3 7 -10 13 -9 12 -3 9 -1 4 1;M i~ 5 -3 8 -6 11 -6;A~ -2 0 0 1.5 2 0;A i o 1 -9.3 .3",
  sonsuz: "@s 0 0 .05 .8;k~ 0 0 5 -6.5 10 -6 13 0 10 6 5 6.5 0 0 -5 -6.5 -10 -6 -13 0 -10 6 -5 6.5 0 0;s~ 1.5 0 5.5 -4.3 9.5 -3.8 11 0 9.5 3.8 5.5 4.3 1.5 0;s~ -1.5 0 -5.5 -4.3 -9.5 -3.8 -11 0 -9.5 3.8 -5.5 4.3 -1.5 0;@p 1.7;a i r4,0,-10 0 -10.5 0 -12.5",
  kupa: "s~ -7 -12 -6.3 -2 0 3 6.3 -2 7 -12;s -8 -12 8 -12;s i~ 7 -10 12.5 -10.5 11.5 -4 5.7 -2;s i 1 3 1 7;k -5.5 11.5 -4 7 4 7 5.5 11.5 -5.5 11.5;k 0 -10 1 -7.5 3.5 -7.3 1.6 -5.6 2.2 -3 0 -4.4 -2.2 -3 -1.6 -5.6 -3.5 -7.3 -1 -7.5 0 -10;@p 2;a i 11 -13 13 -15",
  petek: "s x3,8,0 -8 -4.6 -4 -2.3 -4 2.3 -8 4.6 -12 2.3 -12 -2.3 -8 -4.6;s x2,8,0 -4 2.3 0 4.6 0 9.2 -4 11.5 -8 9.2 -8 4.6 -4 2.3;S~ -2.5 0 0 1.5 2.5 0;@b .12 2.5;k o 5 -10 3.3 2.2;K 4 -12 4 -8;K 6 -12 6 -8;a~ 5 -12 2.5 -15.5 5.5 -15.5 5 -12;k~ 2.3 -11.3 .5 -13",
  basak: "@s 0 13 .06 1;s~ 0 13 .7 3 0 -13;s i x5,0,3.6~ 0 -7 3.3 -9 3.8 -12.5 .8 -11 0 -7;@s 0 13 .08 .9;k~ -1 13 -4 5 -9 -2;k x3,1.5,2.3~ -9 -2 -12 -3 -12.5 -6 -9.5 -5 -9 -2;k~ 1 13 4 6 9 0;k x3,-1.5,2.3~ 9 0 12 -1 12.5 -4 9.5 -3 9 0",
  uydu: "@s 0 0 .12 .7;a -3 -4 3 -4 3 4 -3 4 -3 -4;m i 4 -3 13 -3 13 3 4 3 4 -3;M i 7 -3 7 3;M i 10 -3 10 3;a i 3 0 4 0;a 0 -4 0 -7;a~ -3.5 -10 0 -7 3.5 -10;s o 0 -10 .8;k o 0 0 1.5;@p 2.5;s~ -2.5 -13 0 -14 2.5 -13;s~ -4 -15.5 0 -17 4 -15.5",
  astronot: "@s 0 0 .12 .6;a o 0 -8 6;m o 0 -8 4.6 3.5;M~ -3 -9.3 -1.5 -10.5;a~ -4.5 -3.5 -6 3 -5 7 5 7 6 3 4.5 -3.5;a i~ 5.3 -2 9 -4 12 -7 13 -5 10 -1 6 2;a i 4.5 7 5.5 12 1.5 12 1 7;k -2.2 0 2.2 0 2.2 4 -2.2 4 -2.2 0;s~ -5.5 4 -11 7 -9 11 -15 12",
  koltuk: "k~ -7 1 -8 -9 0 -12.5 8 -9 7 1;k i~ 7 1 9 -2.5 12 -1 12 5 11.5 9 7 9;k~ -7 3 0 1.5 7 3;k -7 9 7 9;a i 9 9 9.5 12;K i o 3 -6 .4;K o 0 -4 .4;@p .8;S i 7 -16 13 7",
  kure: "m o 0 -4 9;@y .05 .8;s~ -5 -9 -1 -9 -2 -5 -5 -2 -6.5 -5 -5 -9;s~ 2 -6 6 -7 6 -1 3.5 2 1.5 -2 2 -6;s~ -3 1 -1 0 0 2 -2 3 -3 1;@-;a o 0 -4 11 11 -70 110;a -3 7 0 11;a~ -6 12.5 0 11 6 12.5 -6 12.5",
  meteor: "@b .05 2;k~ -9 4 -5 2 -1 4 0 8 -4 11.5 -9 10.5 -10.5 7 -9 4;K o -6.5 6 1.2;K o -3 8 .8;s -1 3 10 -11;s -4 1 4 -10;s 1 7 11 -4;S 0 5 8 -5;@p 1.5;a r4,-9,-9 -9 -9.5 -9 -11.5;a r4,11,8 11 7.5 11 5.5",
  fide: "@s 0 9 .06 1;m~ 0 9 0 2 1 -4;m~ 1 -4 -6 -4 -9.5 -10 -2 -10.5 1 -4;M~ 1 -4 -3 -7 -7 -9;m~ 1 -4 3 -11.5 10.5 -12.5 8 -5 1 -4;M~ 1 -4 5 -8 8 -11;@-;s~ -12 11 -6 8 0 9 6 8 12 11;@p 1.2;k o -11 -14 1.3",
};
const SEKILLER = ["rude", ...ESKI_CIZIM, ...Object.keys(CIZIM)];
function cizimOku(s) {
  const l = [];
  let har = ["-"];
  for (const ham of s.split(";")) {
    const p = ham.trim().split(/\s+/);
    if (p[0][0] === "@") { har = [p[0][1], ...p.slice(1).map(Number)]; continue; }
    const q = { renk: { a: "ak", k: "kizil", s: "sari", m: "mavi" }[p[0][0].toLowerCase()], w: p[0][0] < "a" ? 1.7 : 2.7, egri: false }, sayi = [];
    let daire = false, ayna = false, yan = null, cevre = null;
    for (const k of [p[0].slice(1), ...p.slice(1)]) {
      if (!k) continue;
      if (k.endsWith("~")) q.egri = true;
      const c = k.replace("~", "");
      if (c === "o") daire = true; else if (c === "i") ayna = true;
      else if (c[0] === "x") yan = c.slice(1).split(",").map(Number); else if (c[0] === "r") cevre = c.slice(1).split(",").map(Number);
      else if (c) sayi.push(+c);
    }
    let n = [];
    if (daire) { const [a, b, r1, r2 = r1, o1 = -90, o2 = 275] = sayi, adet = r1 > 5 ? 26 : 12; q.egri = true; for (let i = 0; i <= adet; i++) { const o = (o1 + (o2 - o1) * i / adet) * Math.PI / 180; n.push([a + Math.cos(o) * r1, b + Math.sin(o) * r2]); } }
    else for (let i = 0; i < sayi.length; i += 2) n.push([sayi[i], sayi[i + 1]]);
    let cok = [n];
    if (yan) cok = cok.flatMap(n => Array.from({ length: yan[0] }, (_, i) => n.map(m => [m[0] + yan[1] * i, m[1] + yan[2] * i])));
    if (cevre) cok = cok.flatMap(n => Array.from({ length: cevre[0] }, (_, i) => { const o = i / cevre[0] * 2 * Math.PI, c = Math.cos(o), d = Math.sin(o); return n.map(m => [cevre[1] + (m[0] - cevre[1]) * c - (m[1] - cevre[2]) * d, cevre[2] + (m[0] - cevre[1]) * d + (m[1] - cevre[2]) * c]); }));
    if (ayna) cok = cok.flatMap(n => [n, n.map(m => [-m[0], m[1]])]);
    for (const n of cok) l.push({ ...q, n: n.map(m => [m[0] / 10, m[1] / 10]), har });
  }
  return l;
}
// El yazısı: her harf kalemin gittiği yoldur. "~" ile başlayan yol kıvrılır. x sağa, y aşağı, harfin boyu 1.
const HARF = (() => {
  const h = {};
  for (const s of `A .7|0,1 .35,0 .7,1|.13,.66 .58,.62
B .58|0,0 .02,1|~0,.02 .42,.05 .48,.24 .34,.43 .05,.48|~.05,.48 .48,.53 .58,.76 .4,.96 .02,1
C .62|~.6,.16 .38,0 .1,.18 0,.55 .14,.9 .4,1 .62,.86
D .62|0,0 .02,1|~0,0 .4,.08 .62,.45 .45,.87 .02,1
E .52|0,0 .02,1|0,.02 .5,0|.01,.5 .4,.47|.02,1 .52,.97
F .5|0,0 .02,1|0,.02 .52,0|.01,.48 .4,.46
G .7|~.6,.14 .36,0 .08,.2 0,.58 .16,.93 .42,1 .62,.84 .63,.58|.36,.58 .72,.56
H .62|0,0 .02,1|.6,0 .6,1|.01,.52 .6,.48
I .42|.21,.02 .21,.98|0,.03 .42,0|0,1 .42,.97
J .55|.12,.02 .56,0|~.36,.01 .37,.6 .3,.92 .14,1 0,.82
K .58|0,0 .02,1|.55,.02 .02,.58|.16,.45 .58,1
L .48|0,0 .02,.99 .5,.96
M .8|0,1 .08,0 .4,.62 .72,0 .8,1
N .62|0,1 .03,0 .59,1 .62,0
O .68|~.36,0 .08,.16 0,.52 .12,.9 .38,1 .62,.82 .68,.45 .56,.12 .34,0
P .54|0,0 .02,1|~0,.02 .42,.05 .54,.26 .4,.48 .02,.54
Q .7|~.36,0 .08,.16 0,.52 .12,.9 .38,1 .62,.82 .68,.45 .56,.12 .34,0|.4,.72 .74,1.06
R .58|0,0 .02,1|~0,.02 .42,.05 .52,.25 .38,.46 .03,.52|.2,.5 .58,1
S .54|~.5,.12 .3,0 .08,.1 .08,.34 .42,.55 .52,.82 .28,1 0,.88
T .62|.31,.02 .3,1|0,.03 .62,0
U .6|~0,0 .01,.45 .08,.86 .3,1 .5,.86 .57,.45 .58,0
V .64|0,0 .32,1 .64,0
W .9|0,0 .22,1 .45,.3 .68,1 .9,0
X .6|0,0 .6,1|.58,0 .02,1
Y .6|0,0 .3,.48|.6,0 .3,.5 .28,1
Z .58|.02,.02 .56,0 0,.98 .58,.97
0 .58|~.3,0 .05,.2 0,.55 .12,.93 .32,1 .54,.78 .57,.4 .46,.08 .28,0
1 .3|.02,.2 .2,0 .2,1
2 .54|~.03,.2 .24,0 .48,.16 .42,.45 .02,.97|.02,.97 .54,.95
3 .52|~.04,.08 .34,0 .46,.2 .18,.46 .5,.66 .4,.95 .02,.95
4 .6|.4,1 .4,0 0,.66 .6,.64
5 .52|.48,0 .08,.02 .06,.42|~.06,.42 .4,.42 .5,.7 .34,.98 .02,.94
6 .54|~.44,.02 .12,.3 0,.7 .2,1 .5,.84 .42,.55 .05,.62
7 .54|0,.02 .54,0 .2,1
8 .54|~.46,.12 .24,0 .08,.18 .44,.62 .46,.9 .22,1 .02,.8 .2,.48 .46,.12
9 .54|~.48,.3 .24,.48 .03,.26 .22,0 .48,.14 .46,.6 .3,1
. .1|.05,.93 .07,1
, .14|.1,.9 .02,1.15
' .1|.06,0 .03,.22
" .25|.04,0 .03,.2|.2,0 .19,.2
! .1|.05,0 .05,.7|.05,.94 .06,1
? .46|~.02,.18 .22,0 .44,.18 .22,.44 .2,.7|.2,.94 .21,1
- .36|0,.52 .36,.5
: .1|.05,.35 .06,.42|.05,.85 .06,.92
; .14|.08,.35 .09,.42|.1,.85 .02,1.1
/ .4|.4,0 0,1
& .66|~.62,1 .12,.3 .28,0 .44,.2 .04,.68 .24,1 .62,.58
( .24|~.24,-.05 .03,.3 .03,.75 .24,1.08
) .24|~0,-.05 .21,.3 .21,.75 0,1.08`.split("\n")) {
    const [bas, ...yol] = s.split("|"), [ad, en] = bas.split(" ");
    h[ad] = { en: +en, yol: yol.map(y => ({ egri: y[0] === "~", n: y.replace("~", "").split(" ").map(p => p.split(",").map(Number)) })) };
  }
  return h;
})();
// Harfin üstüne ve altına gelenler: NFD ayrıştırmasındaki işaretler. Ortadan uzaklık.
const ISARET = { "\u0301": [[[-.05, -.1], [.1, -.26]]], "\u0300": [[[.05, -.1], [-.1, -.26]]], "\u0302": [[[-.13, -.1], [0, -.24], [.13, -.1]]], "\u0303": [[[-.15, -.12], [-.05, -.2], [.06, -.12], [.16, -.2]]], "\u0306": [[[-.14, -.24], [0, -.11], [.14, -.24]]], "\u0307": [[[0, -.2], [.02, -.14]]], "\u0308": [[[-.14, -.2], [-.12, -.12]], [[.12, -.2], [.14, -.12]]], "\u030a": [[[0, -.28], [-.09, -.18], [0, -.09], [.09, -.18], [0, -.28]]], "\u0327": [[[0, 1.02], [.07, 1.13], [-.06, 1.24]]] };
const TEBESIR = { mavi: "#8fb0dc", ak: "#dfe6ec", sari: "#eadb8e", kizil: "#dc8f78" };

// hal(): Rude'un o anki { T, M, E, kalp } değerleri. Sözü olmayan şarkıda hiç çizmez.
function sahneKur(tuval, kutu, yaziYeri, hal) {
  const asil = tuval.getContext("2d"), arka = document.createElement("canvas"), arkaX = arka.getContext("2d");
  let x = asil, ortam = null, dunya = 0, dunyaZ = 0, arkaTaze = -1;
  const PI = Math.PI, sakin = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let satirlar = null, sirada, yerOku = () => null, acik = false, yol = 0, calisiyor = false, once = 0, zaman = 0, olcu = 1, renkler = {};
  const RUDE = { sekil: "rude", kadraj: 0, boya: 0 }, KISI = { sekil: "kisi", kadraj: 0, boya: 0 }, okunan = {};
  let eski = RUDE, yeni = RUDE, g = 1, cikis = 1, eskiG = 1, akis = 1, satir = -1, yazi = null, giden = null, plan = sozPlani([], []), siradaCizim = [], siradaOrtam = null, siradaYonet = null, yonet = null, cizim = [], suan = 0, yer = ["yildiz", "tepe"];
  let r = 1, cx = 0, cy = 0, W = 1, H = 1, X = 1, U = 1, A = 1, kaynama = 0, tohum = 0, kalin = 1;
  const kis = v => Math.min(1, Math.max(0, v)), yum = (a, b, v) => { v = kis((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const nk = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const GT = Float32Array.from({ length: 4096 }, (_, i) => nk(i, 1.7) * 2 - 1);
  const gurultu = (a, b) => { const i = Math.floor(a), f = a - i, j = i + Math.floor(b * 37.7), u = GT[j & 4095]; return u + (GT[j + 1 & 4095] - u) * f * f * (3 - 2 * f); };
  // Aynı renk, kalınlık ve ışıktaki çizgiler biriktirilir, tek seferde çizilir. Araya dolgu, kırpma ya da kamera girince boşalır.
  let yigin = new Map();
  function bosalt() {
    if (!yigin.size) return;
    const y = yigin, g = x.globalCompositeOperation, a = x.globalAlpha, w = x.lineWidth, s = x.strokeStyle;
    yigin = new Map();
    x.globalCompositeOperation = "source-over";
    for (const q of y.values()) { x.strokeStyle = q.renk; x.lineWidth = q.w; x.globalAlpha = q.a; ciz0.call(x, q.yol); }
    x.globalCompositeOperation = g; x.globalAlpha = a; x.lineWidth = w; x.strokeStyle = s;
  }
  const ciz0 = CanvasRenderingContext2D.prototype.stroke;
  const biriktir = c => { for (const m of ["save", "restore", "clip", "fill", "stroke", "fillRect", "clearRect", "fillText", "strokeText", "drawImage", "translate", "scale", "rotate", "setTransform"]) { const f = c[m]; c[m] = function (...a) { if (yigin.size) bosalt(); return f.apply(this, a); }; } return c; };
  biriktir(asil); biriktir(arkaX);
  const tuvalYap = () => { const c = document.createElement("canvas"); return { c, x: biriktir(c.getContext("2d")) }; };
  const basla = (c, o, a = 0, b = 0) => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.clearRect(0, 0, c.width, c.height); x.setTransform(o, 0, 0, o, a * o, b * o); x.lineCap = x.lineJoin = "round"; };
  // Dolgu: silme, renk ve tarama tek karoda hazır durur.
  const karolar = {};
  function karo(renk, koyu) {
    const k = renk + koyu; if (karolar[k]) return karolar[k];
    const c = document.createElement("canvas"); c.width = 66; c.height = 110; const q = c.getContext("2d");
    q.fillStyle = "#17181a"; q.fillRect(0, 0, 66, 110); if (koyu) { q.globalAlpha = koyu < 1 ? .2 : .3; q.fillStyle = q.strokeStyle = TEBESIR[renk]; q.fillRect(0, 0, 66, 110); }
    if (koyu) { q.globalAlpha = koyu > 1 ? .7 : koyu < 1 ? .55 : .5; q.lineWidth = koyu < 1 ? 4.4 : 4.8; q.beginPath(); for (let i = -7; i < 13; i++) { q.moveTo(i * 11 - 6.6, 121); q.lineTo(i * 11 + 72.6, -11); } q.stroke(); }
    return karolar[k] = asil.createPattern(c, "repeat");
  }
  function doku(yolu, renk, koyu, alfa) {
    const p = karo(renk, koyu), k = (koyu < 1 ? .59 : .5) * olcu; p.setTransform(new DOMMatrix([k, 0, 0, k, [0, 1.3, -1, .6][kaynama], 0]));
    x.globalCompositeOperation = "source-over"; x.globalAlpha = alfa; x.fillStyle = p; x.fill(yolu);
  }

  // Tebeşirin kâğıda tutunmadığı yerler: çizgilerin üstünden silinen ince taneler.
  const tane = document.createElement("canvas");
  tane.width = tane.height = 256;
  {
    const k = tane.getContext("2d"), d = k.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) { const a = i % 256, b = i >> 8, iri = nk(a >> 1, (b >> 1) + 9); d.data[i * 4 + 3] = 255 * Math.min(1, .75 * yum(.5, 1, nk(a, b)) + .6 * yum(.72, .95, iri)); }
    k.putImageData(d, 0, 0);
  }
  const desen = x.createPattern(tane, "repeat");

  // Noktalardan geçen yumuşak yol.
  const egri = n => {
    if (n.length < 3) return n;
    const c = [];
    for (let i = 0; i < n.length - 1; i++) {
      const a = n[i - 1] || n[i], b = n[i], d = n[i + 1], e = n[i + 2] || d;
      for (let j = 0; j < 6; j++) { const t = j / 6, q = t * t, k = q * t; c.push([0, 1].map(m => .5 * (2 * b[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * q + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * k))); }
    }
    c.push(n.at(-1));
    return c;
  };
  // Tek kalem hareketi, piksel noktalarıyla. p: ne kadarı çizildi. El titremesi saniyede birkaç kez yenilenir, çizgi canlı kalır.
  function kalem(n, renk, en, p = 1, alfa = 1, oyna = 1) {
    const no = ++tohum;
    if (p <= 0 || alfa <= .01) return;
    let boy = 0;
    const L = [0];
    for (let i = 1; i < n.length; i++) L.push(boy += Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]));
    const son = boy * Math.min(1, p), adim = boy < 220 && n.length > 3 && n.length < 14 ? Math.max(1.2, boy / (n.length - 1) / 3) : boy < 30 ? Math.max(1.2, boy / 10) : Math.min(13, boy / 5), c = [];
    for (let s = 0, i = 1; ; s = Math.min(son, s + adim)) {
      while (i < L.length - 1 && L[i] < s) i++;
      const f = L[i] > L[i - 1] ? (s - L[i - 1]) / (L[i] - L[i - 1]) : 0, a = n[i - 1], b = n[i] || a;
      c.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, s]);
      if (s >= son) break;
    }
    const k = oyna * (.5 + en * .22), son1 = c.length - 1;
    for (let g = 0; g < 2; g++) {
      const kay = g ? en * .42 : 0, w = Math.max(.5, Math.round((g ? en * .5 : en * 1.06) * kalin * 4) / 4), al = Math.round((g ? .55 : .93) * Math.min(1, alfa) * 24) / 24;
      if (!al) continue;
      const ad = renk + w + "|" + al; let q = yigin.get(ad); if (!q) yigin.set(ad, q = { renk, w, a: al, yol: new Path2D() });
      const yol = q.yol, b1 = no + kaynama * 77 + kay; let u = 0, v = 0;
      for (let i = 0; i <= son1; i++) {
        const m = c[i], s1 = m[2] / 26, s2 = m[2] / 70, a = m[0] + kay + k * (gurultu(s1, b1) + .6 * gurultu(s2, no + 500)), b = m[1] + kay + k * (gurultu(s1, b1 + 31) + .6 * gurultu(s2, no + 900));
        if (!i) yol.moveTo(a, b); else if (i === son1) yol.lineTo(a, b); else yol.quadraticCurveTo(u, v, (u + a) / 2, (v + b) / 2);
        u = a; v = b;
      }
    }
  }

  // --- Resimler. Birim Rude'un yarıçapı, merkez Rude'un yeri, y aşağı. X: sayfanın yarı eni, U: üstü, A: altı. ---
  // ek(noktalar, renk, kalınlık, kıvrık mı, ne zaman çizilir 0-1, ışık)
  const cember = (a, b, q, q2 = q, bas = 0, son = 2 * PI, adet = 22) => Array.from({ length: adet + 1 }, (_, i) => { const o = bas + (son - bas) * i / adet; return [a + Math.cos(o) * q, b + Math.sin(o) * q2]; });
  const don = (n, o, a = 0, b = 0, s = 1) => n.map(p => [a + (p[0] * Math.cos(o) - p[1] * Math.sin(o)) * s, b + (p[0] * Math.sin(o) + p[1] * Math.cos(o)) * s]);
  // Rude'dan sayfanın kenarına, o yöndeki uzaklık.
  const kenar = (o, alt = A) => 1 / Math.hypot(Math.cos(o) / X, Math.sin(o) / (Math.sin(o) > 0 ? alt : U));
  const yildizlar = (ek, adet, t, boy = 1, bas = 0) => {
    for (let i = 0; i < Math.round(adet * .45); i++) {
      // Sayfaya eşit dağılır, ortadaki resmin üstüne düşmez.
      const a = ((i * .7549 + .13) % 1 * 2 - 1) * X * .95, b = -U * .93 + ((i * .5698 + .37) % 1) * (U + A) * .93, s = (.06 + .075 * nk(i, 3) ** 2) * boy * (.85 + .25 * Math.sin(t * 1.3 + i * 2.4));
      if (Math.hypot(a, b) < 1.25) continue;
      const o = nk(i, 7) * 2, n = [0, 2, 4, 1, 3, 0].map(k => { const c = o + k * 2 * PI / 5; return [a + Math.cos(c) * s, b + Math.sin(c) * s]; });
      ek(n, "sari", 1.5, false, bas + .7 * nk(i, 11), .55 + .45 * Math.sin(t * .9 + i * 1.7) ** 2);
    }
  };
  const hilal = (ek, a, b, s, o = -.5, d = 0) => {
    ek(don(cember(0, 0, 1, 1, .62, 2 * PI - .62), o, a, b, s), "sari", 2.4, true, d);
    ek(don(cember(.5, 0, .67, .62, 1.05, 2 * PI - 1.05), o, a, b, s), "sari", 2.2, true, d + .08);
    for (let i = 0; i < 7; i++) { const c = 2 + i * .38; ek(don([[Math.cos(c) * .95, Math.sin(c) * .95], [Math.cos(c + .12) * .62 - .05, Math.sin(c + .12) * .66]], o, a, b, s), "sari", 1.3, false, d + .12 + i * .02, .5); }
  };
  const bulut = (ek, a, b, s, d, renk = "ak") => {
    ek(don([[-1, .25], [-1.12, 0], [-.85, -.2], [-.62, -.16], [-.5, -.5], [-.1, -.62], [.2, -.4], [.5, -.48], [.75, -.2], [1.02, -.08], [1.05, .2], [.8, .3], [.2, .27], [-.5, .31], [-1, .25]], 0, a, b, s), renk, 2.2, true, d);
    ek(don([[-.35, -.2], [-.2, -.36], [.02, -.34]], 0, a, b, s), renk, 1.4, true, d + .1, .6); ek(don([[.42, -.2], [.58, -.26], [.7, -.12]], 0, a, b, s), renk, 1.4, true, d + .12, .6);
  };
  // İki tepe, arası uçurum: iki yanda oturan iki kişi aynı geceye bakar.
  const tepeler = (ek, d) => {
    const ust = A * .87, kis2 = Math.min(1, X * .3);
    ek([[-X * 1.02, ust - .1], [-X * .8, ust - .2], [-X * .55, ust - .08], [-X * .38, ust + .25], [-X * .24, A * 1.02]], "mavi", 2.2, true, d);
    ek([[X * 1.02, ust - .14], [X * .78, ust - .2], [X * .56, ust - .05], [X * .4, ust + .28], [X * .26, A * 1.02]], "mavi", 2.2, true, d + .05);
    for (const [y, sac] of [[-1, 0], [1, 1]]) {
      const a = y * X * .78, b = ust - .2, s = .5 * kis2 + .16, c = (n, renk, w, e, z, i) => ek(n.map(p => [a + p[0] * s * -y, b + p[1] * s]), renk, w, e, z, i);
      c([[-.5, .02], [-.47, -.42], [-.3, -.72], [0, -.8], [.28, -.72], [.46, -.42], [.5, .02]], "ak", 2, true, d + .2);
      c([[.34, -.3], [.62, -.38], [.86, -.16], [.9, .1]], "ak", 1.8, true, d + .25);
      if (sac) { c([[-.3, -.86], [-.38, -1.2], [-.2, -1.5], [.08, -1.52], [.3, -1.3], [.3, -.95], [.2, -.84]], "kizil", 2, true, d + .24); for (let i = 0; i < 4; i++) c([[-.2 + i * .12, -1.44], [-.26 + i * .14, -1.15], [-.22 + i * .13, -.9]], "kizil", 1.3, true, d + .28, .7); }
      else { c(cember(0, -1.1, .29, .31, .4, 2 * PI + .4), "ak", 2, true, d + .24); c([[-.32, -1.05], [-.34, -1.34], [-.18, -1.28], [-.14, -1.52], [0, -1.34], [.1, -1.54], [.17, -1.3], [.34, -1.36], [.3, -1.08]], "mavi", 1.8, false, d + .28); }
    }
  };
  const RESIM = {
    // Rude'un dönüştüğü kişi: şarkının ilk oyuncusu.
    kisi(ek, t) { const c = (n, renk, w, kivrik, isik = 1) => ek(n.map(m => [m[0] * 2.05, m[1] * 2.05 + .98]), renk, w, kivrik, 0, isik); c.dolu = () => {}; if (oyuncu) kisi(c, { ...DURUS, ...OYNA.dur(t) }, oyuncu[0]); },
    gece(ek, t) { yildizlar(ek, 26, t); hilal(ek, 0, 0, .95, -.5 + .03 * Math.sin(t * .4), .05); tepeler(ek, .3); },
    galaksi(ek, t) {
      for (let k = 0; k < 3; k++) {
        const n = [], bas = k / 3 * 2 * PI;
        for (let i = 0; i <= 26; i++) { const u = i / 26, o = bas + u * 4.6 - t * .05; const q = .12 + (kenar(o) * 1.02 - .12) * u ** 1.15; n.push([Math.cos(o) * q, Math.sin(o) * q]); }
        ek(n, ["mavi", "ak", "kizil"][k], 2.5, true, k * .12);
      }
      for (let i = 0; i < 3; i++) ek(cember(0, 0, .1 + i * .07, .1 + i * .07, i, i + 5.4), i ? "sari" : "ak", 2.6, true, .05 * i);
      yildizlar(ek, 30, t, .8, .2);
    },
    gezegen(ek, t) {
      yildizlar(ek, 22, t, .9, .2);
      const e = -.32, hal = (q, w, renk, d) => { for (const [a, b, on] of [[PI, 2 * PI, 0], [0, PI, 1]]) ek(don(cember(0, 0, q, q * .3, a, b, 26), e), renk, w, true, d + on * .12, 1, on); };
      hal(1.42, 2.4, "sari", 0); hal(Math.max(1.85, Math.min(X * 1.05, 2.3)), 2.2, "sari", .12);
      ek(cember(0, 0, .98, .98, -1.2, 5.3, 34), "mavi", 2.8, true, .04, 1, 1);
      for (const [b, k, w] of [[-.55, .1, 1.4], [-.3, .13, 1.8], [.62, -.12, 1.4]]) { const s = Math.sqrt(.93 - b * b); ek(don([[-s, b + .02], [-s * .5, b + k], [s * .1, b + k * 1.3], [s * .6, b + k], [s, b]], e), "ak", w, true, .16, .7, 1); }
    },
    ay(ek, t) {
      yildizlar(ek, 24, t, .9, .25);
      // Kocaman hilal Rude'u kucaklar.
      const q = Math.min(X * .97, U * .92), a = -.02, c = (p) => don(p, .5 + .03 * Math.sin(t * .3), a, 0);
      ek(c(cember(0, 0, q, q, .75, 2 * PI - .75, 34)), "sari", 3, true, 0);
      const uc = [q * Math.cos(.75), q * Math.sin(.75)], ic = 1.2;
      ek(c([uc, [q * .28, q * .78 * ic / 1.25], [-ic * .5, ic * .98], [-ic, ic * .35], [-ic, -ic * .35], [-ic * .5, -ic * .98], [q * .28, -q * .78 * ic / 1.25], [uc[0], -uc[1]]]), "sari", 2.6, true, .12);
      for (let i = 0; i < 9; i++) { const o = 2 + i * .26, d = .5 + .5 * nk(i, 5); ek(c([[Math.cos(o) * q * .97, Math.sin(o) * q * .97], [Math.cos(o + .05) * (q - (q - ic) * .55 * d), Math.sin(o + .05) * (q - (q - ic) * .55 * d)]]), "sari", 1.3, false, .2 + i * .012, .5); }
      for (const [o, z, s] of [[2.5, .5, .11], [3.3, .45, .15], [3.95, .55, .08]]) ek(c(cember(Math.cos(o) * (ic + (q - ic) * z), Math.sin(o) * (ic + (q - ic) * z), s * (q - ic) * 1.6)), "sari", 1.7, true, .45, .85);
      for (const [i, a] of [-.3, .15, .6].entries()) { const u = .55 + .28 * ((i * 2) % 3), s = .06 * Math.sin(t * .9 + i), b = -.85 + i * .07; ek([[a, b], [a + s, b + u]], "ak", 1.2, false, .35, .6); ek([0, 2, 4, 1, 3, 0].map(k => { const c = -PI / 2 + s * 3 + k * 2 * PI / 5; return [a + s + Math.cos(c) * .17, b + u + .17 + Math.sin(c) * .17]; }), "sari", 2.2, false, .42); }
    },
    yildiz(ek, t) {
      yildizlar(ek, 34, t, 1.5);
      const buyuk = s => Array.from({ length: 11 }, (_, i) => { const o = -PI / 2 + i * PI / 5 + .06 * Math.sin(t * .6), q = (i % 2 ? .44 : 1) * s; return [Math.cos(o) * q, Math.sin(o) * q]; });
      ek(buyuk(1.12), "sari", 3, false, 0);
      for (let i = 0; i < 10; i++) { const o = -PI / 2 + (i + .5) * PI / 5; ek([[Math.cos(o) * (1 + .1 * Math.sin(t * 2 + i)), Math.sin(o) * 1.02], [Math.cos(o) * 1.3, Math.sin(o) * 1.3]], "ak", 1.6, false, .2, .5 + .4 * Math.sin(t * 1.6 + i * 2)); }
      const k = Math.floor(t / 2.6), u = t / 2.6 % 1, a = X * (1.1 - 1.2 * nk(k, 1)), b = -U * (1 - .4 * nk(k, 2)) + (k % 2) * (A + U) * .5, s = u * 2.4 * Math.max(1.6, X * .7);
      if (u < .8) for (let i = 0; i < 3; i++) ek([[a - s * .85 + .12 * i, b + s * .5 + .07 * i], [a - Math.max(0, s - 1.3 + i * .35) * .85 + .12 * i, b + Math.max(0, s - 1.3 + i * .35) * .5 + .07 * i]], i ? "sari" : "ak", 2.4 - i * .5, false, 0, 1 - u);
    },
    goz(ek, t) {
      // Bakış ağır ağır gezinir, kapak ara sıra kısılır.
      const q = X * .98, kp = Math.max(0, Math.sin(t * .45)) ** 60, h = Math.min(1.72, U * .78) - .42 * kp, kap = (s, y, k) => Array.from({ length: 21 }, (_, i) => { const a = i / 10 - 1; return [a * q * k, y * s * (1 - a * a) ** .8 - a * .1]; });
      ek(kap(h, -1, 1), "ak", 3, true, 0); ek(kap(h * .84, 1, 1), "ak", 2.4, true, .08);
      for (let i = 0; i < 11; i++) { const a = -.85 + i * .17, b = -h * (1 - a * a) ** .8 - a * .1, d = (.42 + .2 * (1 - a * a)) * (1 - .3 * kp); ek([[a * q, b], [a * q + a * .22, b - d * .55], [a * q + a * .55, b - d]], "ak", 2, true, .2 + i * .015); }
      const bx = .16 * Math.sin(t * .35);
      ek(cember(bx, 0, 1.02, 1.02, -1, 5.5, 32), "mavi", 2.8, true, .1); ek(cember(bx, 0, .46, .46, 1, 7.5), "ak", 2.8, true, .2);
      for (let i = 0; i < 22; i++) { const o = i / 22 * 2 * PI, s = .56 + .2 * nk(i, 6); ek([[bx + Math.cos(o) * .96, Math.sin(o) * .96], [bx + Math.cos(o) * s, Math.sin(o) * s]], i % 3 ? "mavi" : "sari", 1.5, false, .3 + i * .007, .85); }
      // Gözden süzülen tek damla, sayfanın dibine.
      const u = (t * .16) % 1, a = q * .55, b = h * .7 + (A * .9 - h) * u * u; ek(don([[0, -.3], [-.12, -.02], [-.14, .12], [0, .22], [.14, .12], [.12, -.02], [0, -.3]], 0, a, b + .2, .8), "mavi", 2, true, .5, yum(0, .1, u) * yum(1, .85, u));
      ek([[a, h * .72], [a + .03, b - .12]], "mavi", 1.2, false, .5, .35 * yum(1, .7, u));
      
    },
    deniz(ek, t) {
      for (let k = 0; k < 5; k++) {
        const u = k / 4, b = .55 + (A - .7) * u ** 1.15, gen = .07 + .16 * u, sik = 3.4 - 1.7 * u, n = [];
        for (let i = 0; i <= 44; i++) { const a = (i / 22 - 1) * X * 1.04, f = a * sik + t * (.8 - .3 * u) + k * 2.1; n.push([a, b - gen * (Math.abs(Math.sin(f * .5)) ** 1.5 * 2 - .7)]); }
        ek(n, k % 3 === 1 ? "ak" : "mavi", 1.5 + u, true, k * .06, .6 + .4 * u);
      }
      // Kâğıttan gemi dalgayla yükselip alçalır.
      const a = X * .5 * Math.sin(t * .07 + 1.2), f = a * 3 + t * .76 + 2.1, b = A * .86 - .14 * Math.sin(f), o = .12 * Math.cos(f), c = (p, renk, w, d) => ek(don(p, o, a, b, .46), renk, w, false, d);
      c([[-1, -.25], [-.62, .3], [.62, .3], [1, -.25], [-1, -.25]], "ak", 2.4, .3); c([[-.55, -.25], [0, -1.1], [.55, -.25]], "ak", 2.4, .36); c([[0, -1.1], [0, -.25]], "ak", 1.5, .4); c([[0, -1.1], [0, -1.42], [.3, -1.3], [0, -1.18]], "kizil", 2, .42);
      for (const [q, w, d] of [[-.62, -.62, 0], [.62, -.7, .1]]) { const k = .16 + .03 * Math.sin(t * 3 + d * 20); ek([[q * X - .24, w * U - k * .5], [q * X - .1, w * U - k], [q * X, w * U], [q * X + .1, w * U - k], [q * X + .24, w * U - k * .5]], "ak", 1.9, true, .4 + d); }
      ek(cember(0, .3, .95, .95, PI - .22, 2 * PI + .22), "sari", 3, true, .1); ek(cember(0, .3, .72, .72, PI + .2, 2 * PI - .5), "kizil", 1.6, true, .18, .7);
      for (let i = 0; i < 9; i++) { const o = PI + .3 + i * .32; ek([[Math.cos(o) * 1.22, .3 + Math.sin(o) * 1.22], [Math.cos(o) * (1.45 + .14 * (i % 2)), .3 + Math.sin(o) * (1.45 + .14 * (i % 2))]], "sari", 2, false, .3 + i * .02); }
    },
    yagmur(ek, t) {
      for (let i = -1; i <= 1; i++) bulut(ek, i * Math.max(1.3, X * .7) + .06 * Math.sin(t * .3 + i), -U * (i % 2 ? .8 : .68), .72, .04 * (i + 2), i % 2 ? "mavi" : "ak");
      const adet = Math.round(14 + X * 7);
      for (let i = 0; i < adet; i++) {
        const u = (nk(i, 1) + t * (.34 + .16 * nk(i, 2))) % 1, a = ((i * .618) % 1 * 2 - 1) * X, b = -U * .5 + (A + U * .5) * u;
        // Şemsiyenin altı kuru kalır.
        if (Math.abs(a) < 1.45 && b > -1.5 && b < 1.35) { tohum++; continue; }
        ek([[a, b], [a - .05, b + .26]], i % 4 ? "mavi" : "ak", 1.7, false, .2 + .4 * nk(i, 3), .8 * yum(1, .95, u));
      }
      const o = .05 * Math.sin(t * .7), c = (p, renk, w, k, d) => ek(don(p, o), renk, w, k, d);
      c(cember(0, -.42, 1.5, 1.02, PI, 2 * PI, 20), "kizil", 2.8, true, .1);
      for (let i = 0; i < 5; i++) c([[-1.5 + i * .6, -.42], [-1.2 + i * .6, -.56], [-.9 + i * .6, -.42]], "kizil", 2.2, true, .2 + i * .02);
      c([[0, -1.44], [0, -1.62]], "kizil", 2.4, false, .3); c([[0, -1.42], [-.62, -1.05], [-.9, -.44]], "kizil", 1.6, true, .3); c([[0, -1.42], [.62, -1.05], [.9, -.44]], "kizil", 1.6, true, .32);
      c([[0, -1.42], [.01, .9], [.06, 1.06], [.2, 1.06], [.24, .92]], "ak", 2.6, false, .28);
      for (const [y, renk] of [[-1, "mavi"], [1, "kizil"]]) {
        const a = y * .46, k = (n, w, e = true) => ek(n.map(p => [a + p[0] * y, p[1]]), w ? renk : "ak", 2.1, e, .35);
        k(cember(0, -.05, .2, .22)); k([[-.3, 1.3], [-.3, .62], [-.2, .34], [0, .26], [.2, .34], [.3, .62], [.32, 1.3]]); k([[-.28, .6], [-.42, .42], [-.44, .3]]);
        if (y > 0) k([[-.2, .12], [-.27, -.08], [-.14, -.3], [.1, -.32], [.25, -.12], [.27, .3]], 1); else k([[-.22, -.02], [-.24, -.26], [-.1, -.22], [-.04, -.36], [.08, -.24], [.2, -.3], [.22, -.02]], 1, false);
      }
      for (let i = 0; i < 9; i++) { const u = (t * .5 + nk(i, 8)) % 1, a = (i / 4 - 1) * X * .92, b = A * (.9 + .07 * nk(i, 9)); ek(cember(a, b, .06 + .3 * u, .02 + .08 * u), "mavi", 1.6, true, .5, 1 - u); }
    },
    kus(ek, t) {
      const cirp = Math.sin(t * 1.5), dar = yum(2.9, 1.9, X), u = Math.max(1, X * .62);
      for (const y of [-1, 1]) {
        const c = (a, b, s) => { const o = -(.5 + .2 * cirp) * (.35 + .65 * s) - dar * (.28 + .1 * cirp), p = [a * u, b]; return [y * (.2 + p[0] * Math.cos(o) - p[1] * Math.sin(o)), -.1 + p[0] * Math.sin(o) + p[1] * Math.cos(o)]; };
        ek([[0, .1], [.25, -.3], [.6, -.48], [1, -.4], [1.5, -.02]].map(p => c(p[0], p[1], p[0] / 1.5)), "ak", 2.8, true, 0);
        // Üç sıra tüy: her biri bir ilmek.
        for (const [adet, uz, d, renk] of [[8, 1.15, .08, "ak"], [6, .55, .2, "mavi"]]) for (let i = 0; i < adet; i++) {
          const s = (i + .5) / adet, a = .06 + 1.4 * s, b = .05 - .5 * Math.sin(Math.min(1, s * 1.1) * PI * .8), yon = 1.35 - 1.05 * s, l = uz * (.7 + .45 * Math.sin(s * 2.6)), e = .085 * (1.1 - uz * .25) * u, dx = Math.cos(yon), dy = Math.sin(yon);
          ek([[0, -e], [l * .55, -e * 1.05], [l * .93, -e * .55], [l, 0], [l * .93, e * .55], [l * .55, e * 1.05], [0, e]].map(p => c(a + (p[0] * dx - p[1] * dy) / u, b + p[0] * dy + p[1] * dx, s)), renk, 1.9, true, d + i * .02, .95);
        }
      }
      ek([[0, -.5], [-.24, -.42], [-.34, -.1], [-.28, .35], [0, .85], [.28, .35], [.34, -.1], [.24, -.42], [0, -.5]], "ak", 2.6, true, .05);
      ek([[-.2, -.42], [-.25, -.72], [-.08, -.95], [.14, -.92], [.24, -.7], [.2, -.42]], "ak", 2.6, true, .1); ek([[.22, -.78], [.46, -.68], [.22, -.62]], "sari", 2.2, false, .18); ek([[.06, -.76], [.09, -.72]], "ak", 3, false, .2);
      for (let i = -2; i <= 2; i++) ek([[i * .05, .75], [i * .22 - .07, 1.35], [i * .26, 1.55 - Math.abs(i) * .1], [i * .22 + .09, 1.32], [i * .05 + .03, .75]], i % 2 ? "mavi" : "ak", 2, true, .2);
      // Düşen tüyler sayfa boyunca salınır.
      for (let i = 0; i < 2; i++) { const q = (nk(i, 4) + t * .045) % 1, a = ((i * .618 + .2) % 1 * 2 - 1) * X * .85 + .3 * Math.sin(t * .8 + i * 2), b = 1.1 + (A - 1) * q, o = .6 * Math.cos(t * .8 + i * 2) + .4, f = yum(0, .1, q) * yum(1, .9, q); ek(don([[-.3, 0], [-.1, -.1], [.2, -.08], [.34, 0], [.2, .08], [-.1, .1], [-.3, 0]], o, a, b), "ak", 1.7, true, .4, f); ek(don([[-.44, .02], [.26, 0]], o, a, b), "ak", 1.2, false, .42, .7 * f); }
      yildizlar(ek, 14, t, .8, .3);
    },
    cicek(ek, t) {
      const q = Math.min(X * .99, U * .96), sal = .05 * Math.sin(t * .5);
      for (const [adet, uz, renk, d, kay] of [[8, q, "kizil", 0, 0], [8, .5 + (q - .5) * .62, "ak", .2, .5]]) for (let i = 0; i < adet; i++) {
        const o = (i + kay) / adet * 2 * PI + sal - PI / 2, e = uz * .36, n = [[.48, -.15], [.5 + (uz - .5) * .5, -e], [uz * .93, -e * .62], [uz * .985, -.03], [uz * .96, 0], [uz * .985, .04], [uz * .93, e * .62], [.5 + (uz - .5) * .5, e], [.48, .15]];
        ek(don(n, o), renk, 2.5, true, d + i * .03);
      }
      ek(cember(0, 0, .48), "sari", 2.8, true, .08);
      for (let i = 0; i < 12; i++) { const o = i * 2.4, s = .38 * Math.sqrt(i / 12); ek([[Math.cos(o) * s, Math.sin(o) * s], [Math.cos(o) * s + .04, Math.sin(o) * s + .03]], "sari", 2.4, false, .15 + i * .01); }
      // Sap ve yapraklar sayfanın dibine iner.
      const s = k => .22 * Math.sin(k * 3 + .4) * k + .1 * Math.sin(t * .5) * k, b = k => q * .9 + (A - q * .88) * k;
      for (const k of [-.05, .05]) ek(Array.from({ length: 9 }, (_, i) => [s(i / 8) + k, b(i / 8)]), "mavi", 2.2, true, .35);
      for (const [k, y] of [[.72, -1], [.84, 1]]) { const a = s(k), c = b(k), l = Math.min(1.25, X * .6); ek([[a, c], [a + y * l * .35, c - .4], [a + y * l * .8, c - .42], [a + y * l, c - .55], [a + y * l * .8, c - .14], [a + y * l * .4, c + .02], [a, c]], "mavi", 2.2, true, .45 + k * .2); ek([[a, c], [a + y * l * .5, c - .2], [a + y * l * .9, c - .47]], "mavi", 1.3, true, .5 + k * .2, .6); }
      yildizlar(ek, 12, t, .8, .4);
    },
    ates(ek, t) {
      // Kamp ateşi: iç içe üç alev, altında odunlar.
      const u = Math.min(1.25, U * .55), tb = 1.02;
      for (const [q, renk, w, d] of [[1, "kizil", 3, 0], [.68, "sari", 2.6, .1], [.38, "ak", 2, .2]]) {
        const s = (a, g) => .09 * Math.sin(t * 2.4 + a) * g, h = (1 + .06 * Math.sin(t * 3.1 + q * 9)) * (.35 + .65 * q);
        ek([[-.1, tb], [-.62, tb - .12], [-.95, tb - .55], [-.82 + s(1, 1), tb - 1.05 * h], [-.62 + s(2, 1.4), tb - 1.55 * h], [-.5 + s(2.3, 1), tb - 1.1 * h], [-.3 + s(3, 1.2), tb - 1.5 * h], [-.12 + s(3.6, 2.6), tb - 2.35 * h], [.14 + s(4, 1.6), tb - 1.75 * h], [.3 + s(4.3, 1), tb - 1.3 * h], [.52 + s(5, 1.8), tb - 1.8 * h], [.72 + s(5.5, 1), tb - 1.1 * h], [.92, tb - .6], [.62, tb - .12], [.1, tb]].map(n => [n[0] * q * u, tb + (n[1] - tb) * (u / 1.1)]), renk, w, true, d);
      }
      for (const [o, a] of [[.2, -.1], [-.2, .1]]) { ek(don([[-1.05, -.1], [.95, -.1]], o, a, tb + .22), "ak", 2.3, false, .3); ek(don([[-1.05, .1], [.95, .1]], o, a, tb + .22), "ak", 2.3, false, .32); ek(don(cember(-1.05, 0, .07, .1), o, a, tb + .22), "ak", 1.8, true, .35); ek(don([[-.5, 0], [.2, .02]], o, a, tb + .22), "ak", 1.2, false, .36, .6); }
      // Kıvılcımlar sayfanın dibinden tepesine yükselir.
      for (let i = 0; i < 16; i++) { const v = (nk(i, 1) + t * (.07 + .08 * nk(i, 2))) % 1, a = (nk(i, 3) * 2 - 1) * X * .95 + .22 * Math.sin(t * 1.4 + i), b = A * .95 - (A + U) * v, l = .05 + .07 * nk(i, 6); ek([[a, b], [a + .05 * Math.sin(t * 2 + i), b - l]], i % 3 ? "sari" : "kizil", 2.6, false, .3, yum(0, .1, v) * yum(1, .7, v)); }
      yildizlar(ek, 14, t, .8, .4);
    },
    gunes(ek, t) {
      ek(cember(0, 0, 1.02, 1.02, -.6, 5.9, 32), "sari", 3.2, true, 0); ek(Array.from({ length: 40 }, (_, i) => { const o = i * .5 + t * .1, s = .05 + i * .021; return [Math.cos(o) * s, Math.sin(o) * s]; }), "sari", 1.8, true, .08, .75);
      for (let i = 0; i < 20; i++) { const o = i / 20 * 2 * PI + t * .03, uz = i % 2 ? 1.5 + .06 * Math.sin(t * 1.6 + i) : 1.25 + (kenar(o, A * .55) - 1.25) * (.8 + .1 * Math.sin(t * 1.1 + i * 2)), c = Math.cos(o), s = Math.sin(o);
        if (i % 2) ek([[c * 1.2, s * 1.2], [c * uz, s * uz]], "kizil", 2.4, false, i * .012);
        else ek(Array.from({ length: 9 }, (_, j) => { const q = 1.2 + (uz - 1.2) * j / 8, k = .05 * Math.sin(j * 1.9 + t * 1.5 + i); return [c * q - s * k, s * q + c * k]; }), "sari", 2.8, true, i * .012); }
      bulut(ek, -X * .6 + .1 * Math.sin(t * .15), A * .88, .45, .35); bulut(ek, X * .6 + .1 * Math.sin(t * .13 + 2), A * .9, .38, .4);
    },
    saat(ek, t) {
      const q = Math.min(X * .96, U * .94), cz = (o, a, b) => [[Math.sin(o) * a, -Math.cos(o) * a], [Math.sin(o) * b, -Math.cos(o) * b]];
      ek(cember(0, 0, q, q, -PI / 2, 1.5 * PI + .1, 36), "ak", 3, true, 0);
      for (let i = 0; i < 60; i += 5) { const o = i / 60 * 2 * PI, b = .1; ek(cz(o, q * .9, q * (.9 - b)), i % 5 ? "mavi" : "sari", i % 5 ? 1.3 : 2.8, false, .1 + i * .005, i % 5 ? .7 : 1); }
      const ok = (o, uz, renk, w, d) => { ek(cz(o, -.12, uz), renk, w, false, d); const [, u] = cz(o, 0, uz), [, v] = cz(o - .07, 0, uz - .17), [, z] = cz(o + .07, 0, uz - .17); ek([v, u, z], renk, w, false, d + .06); };
      ok(t * .22 + 1, q * .86, "ak", 3, .3); ok(t * .03 + 4.2, Math.max(1.35, q * .74), "kizil", 3.4, .36);
      ek(cember(0, 0, .07), "ak", 3, true, .28);
      for (const [n, a, b] of [["12", 0, -1], ["3", 1, 0], ["6", 0, 1], ["9", -1, 0]]) { let px = -[...n].reduce((s, h) => s + HARF[h].en + .15, -.15) / 2; for (const h of n) { for (const y of HARF[h].yol) ek(y.n.map(p => [a * q * .68 + (px + p[0]) * .3, b * q * .68 + (p[1] - .5) * .3]), "sari", 2, y.egri, .2); px += HARF[h].en + .15; } }
      yildizlar(ek, 16, t, .7, .4);
    },
    yol(ek, t) {
      const uf = 1.2, dag = [[-1.05, .1], [-.82, -1.15], [-.66, -.72], [-.5, -1.35], [-.24, -.5], [-.1, -.02]], dag2 = [[.05, 0], [.26, -.5], [.4, -.28], [.66, -1.25], [.82, -.7], [1.06, -.05]];
      for (const [n, d] of [[dag, 0], [dag2, .06]]) { ek(n.map(p => [p[0] * X, uf + p[1]]), "mavi", 2.5, false, d); }
      ek([[-.92 * X, uf - .62], [-.84 * X, uf - .8], [-.78 * X, uf - .62], [-.7 * X, uf - .78]], "ak", 1.8, false, .15); ek([[-.58 * X, uf - 1], [-.5 * X, uf - .8], [-.44 * X, uf - 1], [-.38 * X, uf - .86]], "ak", 1.8, false, .16); ek([[.56 * X, uf - .88], [.64 * X, uf - .72], [.7 * X, uf - .9], [.77 * X, uf - .74]], "ak", 1.8, false, .17);
      ek([[-X * 1.02, uf + .02], [X * 1.02, uf]], "mavi", 1.7, false, .1, .7);
      const orta = s => X * .42 * Math.sin((1 - s) * 4.4) * (1 - s) ** .6 * s ** .4, y = s => uf + (A - uf) * s, kn = [-1, 1].map(k => Array.from({ length: 15 }, (_, i) => { const s = i / 14; return [orta(s) + k * (.05 + X * .58 * s), y(s)]; }));
      ek(kn[0], "ak", 2.8, true, .2); ek(kn[1], "ak", 2.8, true, .24);
      for (let i = 0; i < 7; i++) { const s = ((i + t * .35) / 7 % 1) ** 2, e = Math.min(1, s + .03 + .07 * s); ek([[orta(s), y(s)], [orta(e), y(e)]], "sari", 1.4 + 3.4 * s, false, .4, yum(0, .03, s)); }
      // Yol kenarındaki ağaçlar yaklaşıp geçer.
      for (let i = 0; i < 2; i++) {
        const s = ((i * .5 + t * .05) % 1) ** 2, k = i % 2 ? 1 : -1, a = orta(s) + k * (.24 + X * .85 * s), b = y(s), q = .1 + .42 * s, f = yum(0, .05, s) * yum(1, .8, s), c = (n, renk, w) => ek(n.map(p => [a + p[0] * q, b + p[1] * q]), renk, w * (1 + .6 * s), true, .45, f);
        c([[-.1, 0], [-.07, -1]], "ak", 1.5); c([[.1, 0], [.07, -1]], "ak", 1.5);
        c([[-.1, -1], [-.62, -.98], [-.85, -1.4], [-.68, -1.85], [-.3, -2.3], [.2, -2.35], [.62, -2.05], [.85, -1.6], [.66, -1.05], [.1, -1]], "mavi", 1.9); c([[-.45, -1.5], [-.3, -1.85], [0, -2]], "mavi", 1.2);
      }
      hilal(ek, 0, -U * .42, .52, -.5, .3); yildizlar(ek, 18, t, .8, .3);
    },
    // Rude'un tebeşirle çizilmiş hali: küresi, içinde müzikle kıvrılan çizgiler, çevresinde yörüngeleri.
    rude(ek, t) {
      const h = hal(), m = Math.min(1, h.M || 0), e = Math.min(1, h.E || 0), y = 1 + .03 * Math.sin(t * 1.1) + .05 * e;
      ek(Array.from({ length: 31 }, (_, i) => { const o = -2 + i / 30 * 2 * PI * 1.01, q = .82 * y * (1 + (.012 + .03 * m + .02 * e) * Math.sin(o * 3 + t * 1.6) + .015 * Math.sin(o * 5 - t * 2.1)); return [Math.cos(o) * q, Math.sin(o) * q]; }), "kizil", 3.1, true, 0);
      for (let k = 0; k < 4; k++) { const b = -.42 + k * .27, en = Math.sqrt(Math.max(0, .46 - b * b)); ek(Array.from({ length: 11 }, (_, i) => { const a = (i / 5 - 1) * en; return [a, b + (.05 + .1 * m + .07 * e) * Math.sin(a * 5 + t * (1.3 + k * .25) + k * 1.7) * (1 - (i / 5 - 1) ** 2 * .6)]; }), ["sari", "kizil", "mavi", "sari"][k], 2.2, true, .25 + k * .08); }
      ek([[-.52, -.42], [-.38, -.57], [-.2, -.65]], "ak", 2.3, true, .5);
      for (const [o, a, b, renk, v] of [[-.35, 1.32, .38, "ak", .5], [.5, 1.22, .3, "mavi", -.4]]) { const c = o + .05 * Math.sin(t * .6 + a); ek(don(cember(0, 0, a, b, .25, 2 * PI - .25, 34), c), renk, 1.8, true, .5, .8); const q = t * v * 1.6; ek(don(cember(Math.cos(q) * a, Math.sin(q) * b, .05, .05, 0, 2 * PI, 8), c), "sari", 2.6, true, .6); }
    },
    balon(ek, t) {
      const a = .12 * Math.sin(t * .4), b = .1 * Math.sin(t * .7), c = (n, r, w, e, z) => ek(don(n, .04 * Math.sin(t * .5), a, b - .25), r, w, e, z);
      c([[-.28, .8], [-.7, .25], [-.85, -.3], [-.55, -.85], [0, -1.05], [.55, -.85], [.85, -.3], [.7, .25], [.28, .8], [-.28, .8]], "kizil", 2.8, true, 0);
      for (const k of [-.45, 0, .45]) c([[k * .5, .8], [k, .2], [k * 1.1, -.4], [0, -1.05]], "sari", 1.9, true, .15);
      c([[-.26, .8], [-.18, 1.2]], "ak", 1.5, false, .3); c([[.26, .8], [.18, 1.2]], "ak", 1.5, false, .3); c([[-.2, 1.2], [.2, 1.2], [.15, 1.5], [-.15, 1.5], [-.2, 1.2]], "ak", 2.3, false, .35);
      bulut(ek, -X * .68, .75, .32, .4); bulut(ek, X * .7, -.9, .28, .45, "mavi");
    },
    ucurtma(ek, t) {
      const a = .35 + .15 * Math.sin(t * .8), b = -.5 + .1 * Math.sin(t * 1.1), c = (n, r, w, e, z) => ek(don(n, .45 + .12 * Math.sin(t * .9), a, b), r, w, e, z);
      c([[0, -.85], [.55, -.15], [0, .75], [-.55, -.15], [0, -.85]], "kizil", 2.8, false, 0); c([[0, -.85], [0, .75]], "ak", 1.7, false, .12); c([[-.55, -.15], [.55, -.15]], "ak", 1.7, false, .16);
      const n = Array.from({ length: 12 }, (_, i) => { const u = i / 11; return [a - .33 - u * (X * .8 + a - .3) * .8, b + .68 + u * 1.2 + .13 * Math.sin(u * 8 - t * 2) * (1 - u * .4)]; });
      ek(n, "sari", 1.8, true, .25); for (const k of [3, 6, 9]) { const [p, q] = n[k]; ek([[p - .13, q - .1], [p - .1, q + .1], [p + .12, q - .1], [p + .1, q + .1], [p - .13, q - .1]], "mavi", 1.9, false, .4); }
    },
    kagitucak(ek, t) {
      const b = .12 * Math.sin(t * .9), c = (n, r, w, z, i) => ek(don(n, -.12 + .06 * Math.sin(t * .9), .15, b - .1), r, w, false, z, i);
      c([[1.05, -.65], [-1, -.1], [-.3, .15], [1.05, -.65]], "ak", 2.7, 0); c([[-.3, .15], [-.2, .68], [1.05, -.65]], "ak", 2.7, .12); c([[-.2, .68], [.08, .28]], "ak", 1.8, .22); c([[.08, .28], [.5, .5], [1.05, -.65]], "ak", 2.7, .2);
      for (let i = 0; i < 9; i++) { const u = (i + t * .8 % 1) / 9, f = v => [-.6 - v * X * .9 + .55 * Math.sin(v * 5), .25 + v * 1.1 - .5 * Math.sin(v * 6.5)]; ek([f(u), f(u + .05)], "mavi", 1.9, false, .3, 1 - u); }
    },
    araba(ek, t) {
      const z = .02 * Math.sin(t * 9), c = (n, r, w, e, d) => ek(n.map(p => [p[0], p[1] + z + .15]), r, w, e, d);
      c([[-1.3, .5], [-1.35, .1], [-1.2, -.05], [-.75, -.12], [-.45, -.6], [.35, -.62], [.75, -.1], [1.25, .02], [1.35, .2], [1.32, .5]], "kizil", 2.9, false, 0); c([[-.52, .5], [.5, .5]], "kizil", 2.9, false, .1);
      c([[-.58, -.12], [-.36, -.48], [-.05, -.48], [-.05, -.12], [-.58, -.12]], "ak", 1.9, false, .15); c([[.06, -.12], [.06, -.48], [.28, -.48], [.56, -.12], [.06, -.12]], "ak", 1.9, false, .18); c([[1.2, .08], [1.32, .14], [1.22, .22]], "sari", 2.4, true, .25);
      for (const a of [-.9, .9]) { ek(cember(a, .65, .3), "ak", 2.7, true, .2); for (let i = 0; i < 3; i++) { const o = t * 4 + i * PI / 3; ek([[a - Math.cos(o) * .2, .65 - Math.sin(o) * .2], [a + Math.cos(o) * .2, .65 + Math.sin(o) * .2]], "mavi", 1.5, false, .3); } }
      for (let i = 0; i < 5; i++) { const u = ((i / 5 - t * .3) % 1 + 1) % 1, a = (u * 2 - 1) * X; ek([[a, 1.02], [a + .3, 1.02]], "sari", 2.2, false, .3, yum(0, .1, u) * yum(1, .9, u)); }
      for (const [a, b] of [[-1.75, -.1], [-1.7, .2]]) ek([[a, b], [a + .28, b]], "mavi", 1.7, false, .35, .5 + .5 * Math.sin(t * 7 + a)); bulut(ek, -X * .45, -1.35, .32, .35); hilal(ek, X * .6, -1.4, .26, -.5, .35);
    },
    kapi(ek, t) {
      // Aralık kapıdan ışık sızar.
      ek([[-.62, 1.1], [-.62, -1.1], [.62, -1.1], [.62, 1.1]], "ak", 2.9, false, 0); const a = .5 + .06 * Math.sin(t * .6), u = .62 - 1.24 * a;
      ek([[-.62, -1.1], [u - .1, -.92], [u - .1, 1.34], [-.62, 1.1]], "kizil", 2.7, false, .12); for (const [p, q] of [[-.7, -.05], [.15, .95]]) ek([[-.52, p], [u - .22, p + .12], [u - .22, q + .16], [-.52, q], [-.52, p]], "kizil", 1.7, false, .22); ek(cember(u - .2, .16, .05), "sari", 2.4, true, .3);
      for (let i = 0; i < 6; i++) { const k = i / 5; ek([[u + .05 + k * (.5 - u), 1.16], [u - .2 + k * (1.5 - u), 1.16 + .5 + .1 * Math.sin(t + i)]], "sari", 1.9, false, .3 + i * .02, .75); }
      for (let i = 0; i < 5; i++) ek([[.0 + (i % 2) * .25, -.75 + i * .38], [.1 + (i % 2) * .25, -.68 + i * .38]], "sari", 2.2, false, .4, .5 + .5 * Math.sin(t * 1.5 + i * 2));
      ek([[-X, 1.1], [-.62, 1.1]], "mavi", 1.8, false, .1, .7); ek([[.62, 1.1], [X, 1.1]], "mavi", 1.8, false, .1, .7);
    },
    ev(ek, t) {
      ek([[-.8, 1], [-.8, -.1], [.8, -.1], [.8, 1]], "ak", 2.8, false, 0); ek([[-1.05, -.05], [0, -.95], [1.05, -.05]], "kizil", 3, false, .1); ek([[.4, -.62], [.4, -1], [.64, -1], [.64, -.42]], "ak", 2.2, false, .18);
      ek([[-.15, 1], [-.15, .35], [.22, .35], [.22, 1]], "mavi", 2.4, false, .2); ek([[.14, .68], [.15, .72]], "sari", 2.6, false, .3);
      for (const a of [-.52, .52]) { ek([[a - .17, .15], [a + .17, .15], [a + .17, .48], [a - .17, .48], [a - .17, .15]], "sari", 2.3, false, .24, .7 + .3 * Math.sin(t * .8 + a * 3)); ek([[a, .15], [a, .48]], "sari", 1.5, false, .3); }
      for (let i = 0; i < 3; i++) { const u = (i / 3 + t * .1) % 1; ek(cember(.52 + .3 * u + .08 * Math.sin(t + i), -1.1 - u * .9, .07 + .14 * u, .06 + .11 * u), "mavi", 1.8, true, .35, yum(0, .15, u) * (1 - u)); }
      ek([[-X, 1.02], [-.4, 1], [X, 1.03]], "mavi", 2, true, .1); hilal(ek, -X * .68, -1.35, .27, -.5, .35); yildizlar(ek, 16, t, .9, .4);
    },
    kelebek(ek, t) {
      const k = .62 + .38 * Math.abs(Math.cos(t * 1.7)), b = .1 * Math.sin(t * 1.1);
      for (const y of [-1, 1]) { const c = (n, r, w, d) => ek(don(n.map(p => [y * p[0] * k, p[1]]), .2, 0, b), r, w, true, d);
        c([[.06, -.2], [.4, -.85], [.95, -1.1], [1.25, -.8], [1.1, -.25], [.6, .05], [.06, .05]], "kizil", 2.8, 0); c([[.06, .08], [.6, .15], [.95, .5], [.8, .95], [.45, 1], [.18, .6], [.06, .25]], "sari", 2.7, .1);
        c([[.25, -.25], [.55, -.7], [.95, -.82], [.9, -.4], [.25, -.1]], "ak", 1.6, .2); c(cember(.6, .6, .15), "mavi", 1.9, .25); c([[.03, -.45], [.12, -.8], [.3, -.95]], "ak", 1.7, .25); }
      ek(don([[0, -.45], [-.07, -.1], [0, .65], [.07, -.1], [0, -.45]], .2, 0, b), "ak", 2.6, true, .05);
      for (let i = 0; i < 6; i++) { const u = i / 6; ek([[-.5 - u * X * .8, 1.1 - .35 * Math.sin(u * 7)], [-.55 - u * X * .8, 1.1 - .35 * Math.sin(u * 7 + .4)]], "mavi", 1.9, false, .35, .9 - .7 * u); }
    },
    agac(ek, t) {
      for (const y of [-1, 1]) ek([[y * .3, 1.25], [y * .13, .8], [y * .12, .2]], "ak", 2.7, true, 0); ek([[-.1, .35], [-.45, -.15]], "ak", 2, false, .1); ek([[.1, .25], [.4, -.25]], "ak", 2, false, .1); ek([[0, .2], [0, -.5]], "ak", 2, false, .12);
      ek([[-.2, .3], [-.75, .35], [-1.1, 0], [-1, -.45], [-.75, -.7], [-.6, -1.1], [-.1, -1.3], [.4, -1.2], [.75, -.85], [1.1, -.55], [1.12, 0], [.75, .32], [.2, .3]].map((p, i) => [p[0] + .025 * Math.sin(t + i), p[1]]), "kizil", 2.8, true, .1);
      for (let i = 0; i < 10; i++) { const a = (nk(i, 2) * 2 - 1) * .8, b = -.9 + nk(i, 5) * .95; ek([[a - .08, b], [a, b - .07], [a + .08, b]], "sari", 1.8, true, .25, .8); }
      for (let i = 0; i < 9; i++) { const u = (nk(i, 1) + t * .07) % 1, a = (nk(i, 3) * 2 - 1) * X * .9 + .2 * Math.sin(t + i), b = .1 + u * (A - .3), o = t * .8 + i; ek(don([[-.11, 0], [0, -.06], [.12, 0], [0, .06], [-.11, 0]], o, a, b), i % 2 ? "sari" : "kizil", 2, true, .35, yum(0, .1, u) * yum(1, .85, u)); }
      ek([[-X * .8, 1.27], [-.3, 1.25]], "mavi", 1.9, false, .1); ek([[.3, 1.25], [X * .8, 1.28]], "mavi", 1.9, false, .1);
    },
    fener(ek, t) {
      ek([[-.38, 1.1], [-.22, -.6], [.22, -.6], [.38, 1.1]], "ak", 2.8, false, 0); for (const [a, b] of [[-.15, .27], [.3, .31], [.72, .35]]) ek([[-b, a + .1], [b, a - .08]], "kizil", 3, false, .1 + b * .2);
      ek([[-.32, -.6], [.32, -.6]], "ak", 2.6, false, .15); ek([[-.18, -.6], [-.18, -.95], [.18, -.95], [.18, -.6]], "sari", 2.3, false, .18); ek([[-.26, -.95], [0, -1.25], [.26, -.95], [-.26, -.95]], "kizil", 2.6, false, .2);
      const s = .35 * Math.sin(t * .6); for (const y of [-1, 1]) for (const k of [-.24, 0, .24]) { const o = y * s + k; ek([[y * .3, -.78 + o * .2], [y * X * 1.02, -.78 + o * X * .85]], "sari", k ? 2.1 : 1.5, false, .3, k ? .95 : .5); }
      ek([[-.9, 1.3], [-.6, 1.08], [0, 1.02], [.55, 1.1], [.9, 1.3]], "ak", 2.2, true, .1); for (const [b, k] of [[1.28, 0], [1.5, 2]]) ek(Array.from({ length: 25 }, (_, i) => [(i / 12 - 1) * X, b + .05 * Math.sin(i * .9 + t * 1.2 + k)]), "mavi", 2, true, .25);
    },
    plak(ek, t) {
      ek(cember(0, 0, 1.15, 1.15, 0, 2 * PI, 34), "ak", 3, true, 0); for (const [s, o] of [[.97, 0], [.8, 2], [.63, 4]]) ek(cember(0, 0, s, s, o + t * .8, o + t * .8 + 4.6, 28), "mavi", 1.5, true, .1, .7);
      ek(cember(0, 0, .38), "kizil", 2.7, true, .15); ek(cember(0, 0, .05), "ak", 2.4, true, .2); for (let i = 0; i < 2; i++) { const o = t * .8 + i * PI; ek([[Math.cos(o) * .16, Math.sin(o) * .16], [Math.cos(o) * .3, Math.sin(o) * .3]], "sari", 2, false, .25); }
      ek(cember(1.32, -1.1, .13), "sari", 2.4, true, .25); ek([[1.3, -.98], [1.2, -.1], [.72, .42]], "sari", 2.7, false, .3); ek([[.78, .32], [.62, .5]], "sari", 4.5, false, .35);
      for (let i = 0; i < 4; i++) { const u = (i / 4 + t * .11) % 1, a = -X * .75 + .25 * Math.sin(t + i * 2) + (i % 2) * X * 1.45, b = 1.1 - 2.9 * u, f = yum(0, .15, u) * yum(1, .8, u); ek(cember(a, b, .09, .07), i % 2 ? "kizil" : "sari", 2.4, true, .3, f); ek([[a + .09, b], [a + .09, b - .38], [a + .26, b - .27]], i % 2 ? "kizil" : "sari", 2.1, false, .3, f); }
    },
    mum(ek, t) {
      ek([[-.28, 1.2], [-.28, -.1], [-.15, -.02], [-.05, -.12], [.1, 0], [.28, -.1], [.28, 1.2]], "ak", 2.8, false, 0); ek([[.28, .02], [.2, .3], [.12, .3], [.1, .05]], "ak", 1.8, true, .1); ek([[0, -.1], [.02, -.32]], "ak", 2.2, false, .12);
      ek([[-.7, 1.2], [-.55, 1.38], [.55, 1.38], [.7, 1.2], [-.7, 1.2]], "mavi", 2.5, false, .1); ek(cember(.84, 1.24, .14, .11), "mavi", 2.2, true, .15);
      const s = .06 * Math.sin(t * 3) + .04 * Math.sin(t * 5.3); ek([[0, -.28], [-.2, -.5], [-.12 + s, -.85], [s * 2, -1.2], [.14 + s, -.85], [.22, -.5], [0, -.28]], "sari", 2.9, true, .15); ek([[0, -.35], [-.08, -.52], [s, -.78], [.09, -.52], [0, -.35]], "kizil", 2, true, .2);
      for (let i = 0; i < 12; i++) { const o = -PI + i * PI / 11 * 1 + .0, q = 1.05 + .07 * Math.sin(t * 2 + i); ek([[Math.cos(o) * .55, -.65 + Math.sin(o) * .75], [Math.cos(o) * q, -.65 + Math.sin(o) * q]], "sari", 1.7, false, .3 + i * .01, .35 + .25 * Math.sin(t * 2.2 + i * 1.3)); }
    },
    salincak(ek, t) {
      // Dalda salınan boş salıncak.
      const o = .32 * Math.sin(t * 1.25), c = (n, r, w, d) => ek(don(n, o, 0, -1.15), r, w, false, d);
      ek([[-X * 1.02, -1.35], [-X * .4, -1.22], [.4, -1.2], [X * .75, -1.38]], "ak", 3, true, 0); ek([[X * .3, -1.22], [X * .55, -1.6]], "ak", 2.2, false, .08); for (let i = 0; i < 7; i++) { const a = -X * .85 + i * X * .26; ek([[a, -1.3], [a + .1, -1.5 + .03 * Math.sin(t + i)], [a + .24, -1.52], [a + .12, -1.34], [a, -1.3]], "mavi", 2, true, .15 + i * .02); }
      c([[-.35, 0], [-.38, 1.9]], "sari", 2.1, .15); c([[.35, 0], [.38, 1.9]], "sari", 2.1, .18); c([[-.52, 1.9], [.52, 1.9], [.52, 2.02], [-.52, 2.02], [-.52, 1.9]], "kizil", 2.7, .25);
      for (let i = 0; i < 6; i++) { const a = -X * .7 + i * X * .28; ek([[a - .06, 1.45], [a, 1.3], [a + .07, 1.45]], "mavi", 1.7, false, .3, .7); }
    },
    telefon(ek, t) {
      const z = Math.sin(t * .9) > .2 ? .025 * Math.sin(t * 40) : 0, c = (n, r, w, e, d) => ek(don(n, z, 0, .1), r, w, e, d);
      c([[-.95, .95], [-.72, .1], [-.4, -.15], [.4, -.15], [.72, .1], [.95, .95], [-.95, .95]], "kizil", 2.9, false, 0); c(cember(0, .42, .34), "ak", 2.5, true, .12); c(cember(0, .42, .11), "ak", 2, true, .16);
      for (let i = 0; i < 8; i++) { const o = i / 8 * 2 * PI; c(cember(Math.cos(o) * .225, .42 + Math.sin(o) * .225, .035, .035, 0, 2 * PI, 6), "sari", 1.7, true, .2); }
      c([[-1.05, -.15], [-1.05, -.5], [-.6, -.78], [0, -.85], [.6, -.78], [1.05, -.5], [1.05, -.15], [.62, -.15], [.55, -.42], [0, -.5], [-.55, -.42], [-.62, -.15], [-1.05, -.15]], "ak", 2.8, false, .1);
      for (const y of [-1, 1]) for (let i = 0; i < 3; i++) { const q = 1.3 + i * .17; ek(cember(0, -.35, q, q, y > 0 ? -.75 : PI + .15, y > 0 ? -.15 : PI + .75, 6), "sari", 2.1, true, .3, z ? 1 : .2); }
      ek(Array.from({ length: 40 }, (_, i) => [-.95 - i * .024 + .07 * Math.cos(i * 1.3), .9 + .004 * i * i * .2 + .07 * Math.sin(i * 1.3)]), "mavi", 1.7, true, .3);
    },
    tac(ek, t) {
      const b = .05 * Math.sin(t * .8); ek([[-.95, .65], [-1.1, -.45], [-.52, .05], [0, -.85], [.52, .05], [1.1, -.45], [.95, .65], [-.95, .65]].map(p => [p[0], p[1] + b]), "sari", 3, false, 0); ek([[-.92, .42], [.92, .42]].map(p => [p[0], p[1] + b]), "sari", 2, false, .15);
      for (const [a, c] of [[-1.1, -.58], [0, -.99], [1.1, -.58]]) ek(cember(a, c + b, .11), "kizil", 2.5, true, .2); for (const a of [-.5, 0, .5]) ek([[a - .1, .2 + b], [a, .07 + b], [a + .1, .2 + b], [a, .33 + b], [a - .1, .2 + b]], a ? "mavi" : "kizil", 2.2, false, .25);
      for (let i = 0; i < 7; i++) { const o = PI + .25 + i * .44, k = .5 + .5 * Math.sin(t * 2 + i * 2); ek([[Math.cos(o) * 1.4, -.2 + Math.sin(o) * 1.3], [Math.cos(o) * (1.5 + .15 * k), -.2 + Math.sin(o) * (1.4 + .15 * k)]], "ak", 2, false, .35, .3 + .7 * k); }
    },
    balik(ek, t) {
      for (const [a, b, s, renk, h, d] of [[-.1, -.1, 1, "kizil", .35, 0], [.95, -1.05, .42, "sari", .5, .15], [-.9, 1, .38, "mavi", .42, .2]]) {
        const k = .18 * Math.sin(t * 3 + d * 20), x0 = a + .22 * Math.sin(t * h), c = (n, r, w, e, z) => ek(n.map(p => [x0 + p[0] * s, b + .07 * Math.sin(t + a) + p[1] * s]), r, w, e, d + z);
        c([[-1, 0], [-.6, -.42], [0, -.52], [.5, -.25], [.75, 0], [.5, .25], [0, .5], [-.6, .4], [-1, 0]], renk, 2.8, true, 0); c([[.72, 0], [1.15, -.38 + k], [1.02, k], [1.15, .38 + k], [.72, 0]], renk, 2.6, false, .08);
        c(cember(-.62, -.1, .07), "ak", 2.3, true, .12); if (s > .5) { c([[-.35, -.35], [-.24, 0], [-.35, .33]], "ak", 1.8, true, .15); for (let i = 0; i < 5; i++) c([[-.05 + (i % 3) * .22, -.2 + (i > 2 ? .3 : 0)], [.05 + (i % 3) * .22, -.1 + (i > 2 ? .3 : 0)], [-.05 + (i % 3) * .22, 0 + (i > 2 ? .3 : 0)]], "sari", 1.7, true, .2); }
      }
      for (let i = 0; i < 7; i++) { const u = (nk(i, 1) + t * .1) % 1; ek(cember(-1.3 + (i % 3) * .2 + .08 * Math.sin(t * 2 + i) + (i > 4 ? 1.9 : 0), .1 - u * 2, .04 + .06 * nk(i, 2)), "ak", 1.8, true, .3, yum(0, .1, u) * (1 - u)); }
      for (const a of [-X * .8, X * .78]) for (const k of [0, .2]) ek(Array.from({ length: 8 }, (_, i) => [a + k + .1 * Math.sin(i * .9 + t * 1.3 + k * 9), 1.5 - i * .17]), "mavi", 2.1, true, .3, .8);
    },
    merdiven(ek, t) {
      // Bulutlara çıkan basamaklar.
      const n = []; for (let i = 0; i < 8; i++) n.push([-1.25 + i * .28, 1.25 - i * .25], [-1.25 + (i + 1) * .28, 1.25 - i * .25]); ek(n, "ak", 2.9, false, 0); ek(n.map(p => [p[0] + .38, p[1] + .22]), "ak", 1.9, false, .12, .7);
      for (let i = 0; i < 8; i++) ek([[-1.25 + (i + 1) * .28, 1.25 - i * .25], [-.87 + (i + 1) * .28, 1.47 - i * .25]], "mavi", 1.6, false, .15 + i * .02, .8);
      bulut(ek, .95 + .03 * Math.sin(t * .5), -.82, .6, .25); bulut(ek, -X * .6, -1.1, .32, .35, "mavi"); for (let i = 0; i < 7; i++) { const o = -PI + .35 + i * .4; ek([[.95 + Math.cos(o) * .75, -1.1 + Math.sin(o) * .5], [.95 + Math.cos(o) * (.95 + .05 * Math.sin(t * 2 + i)), -1.1 + Math.sin(o) * .7]], "sari", 2.1, false, .35); } yildizlar(ek, 14, t, .9, .4);
    },
    dag(ek, t) {
      ek(cember(.55, -.55, .42, .42, 0, 2 * PI), "sari", 2.7, true, .2); ek([[-X, .95], [-1.15, .1], [-.95, .25], [-.25, -1.15], [.1, -.55], [.3, -.72], [.85, .25], [1.05, .05], [X, .95]], "mavi", 3, false, 0);
      ek([[-.62, -.42], [-.42, -.25], [-.28, -.5], [-.12, -.22], [.08, -.5]], "ak", 2.2, false, .15); ek([[-.25, -1.15], [-.12, -.6], [-.2, -.1], [.05, .4]], "mavi", 1.5, true, .2, .6);
      // Zirvede bayrak dalgalanır.
      ek([[-.25, -1.15], [-.25, -1.62]], "ak", 2, false, .25); ek([[-.25, -1.6], [-.05, -1.63 + .04 * Math.sin(t * 4)], [.2, -1.52 + .05 * Math.sin(t * 4 + 1)], [-.02, -1.44 + .04 * Math.sin(t * 4 + 2)], [-.25, -1.4]], "kizil", 2.4, true, .3);
      for (let i = 0; i < 7; i++) { const a = -X * .85 + i * X * .28, s = .14 + .1 * nk(i, 2); ek([[a - s, 1.2], [a, 1.2 - s * 2.6], [a + s, 1.2], [a - s, 1.2]], "ak", 1.9, false, .3 + i * .01, .8); } bulut(ek, -X * .62 + .1 * Math.sin(t * .2), -.85, .3, .35);
    },
    anahtar(ek, t) {
      const c = (n, r, w, e, d) => ek(don(n, .5 + .07 * Math.sin(t * .8)), r, w, e, d); c(cember(-.85, 0, .46), "sari", 3, true, 0); c(cember(-.85, 0, .26), "sari", 2, true, .1);
      c([[-.4, -.09], [1.25, -.09], [1.25, .48], [1.03, .48], [1.03, .1], [.84, .1], [.84, .36], [.62, .36], [.62, .1], [-.4, .1]], "sari", 2.9, false, .1); c([[-.85, -.46], [-.95, -.8], [-.72, -.98], [-.6, -.7], [-.85, -.46]], "kizil", 2.2, true, .25);
      for (let i = 0; i < 8; i++) { const o = i / 8 * 2 * PI + .2, k = .5 + .5 * Math.sin(t * 2.2 + i * 1.9); ek([[Math.cos(o) * 1.5, Math.sin(o) * 1.25], [Math.cos(o) * (1.58 + .1 * k), Math.sin(o) * (1.33 + .1 * k)]], "ak", 2, false, .3, .25 + .7 * k); }
    },
    sise(ek, t) {
      const c = (n, r, w, e, d) => ek(don(n, -.95 + .1 * Math.sin(t * .9), 0, .05 + .07 * Math.sin(t * 1.1)), r, w, e, d);
      c([[-.2, -1.1], [-.2, -.6], [-.48, -.3], [-.5, .9], [-.4, 1.02], [.4, 1.02], [.5, .9], [.48, -.3], [.2, -.6], [.2, -1.1], [-.2, -1.1]], "mavi", 2.8, false, 0); c([[-.14, -1.1], [-.12, -1.32], [.12, -1.32], [.14, -1.1]], "kizil", 2.5, false, .12);
      c([[-.25, -.15], [.25, -.15], [.25, .75], [-.25, .75], [-.25, -.15]], "sari", 2.2, false, .18); for (let i = 0; i < 4; i++) c([[-.15, .05 + i * .17], [.15 - (i % 2) * .08, .05 + i * .17]], "ak", 1.6, false, .25);
      for (const [b, k, s] of [[.72, 0, .1], [1.02, 2, .09], [1.32, 4, .08]]) ek(Array.from({ length: 29 }, (_, i) => [(i / 14 - 1) * X, b + s * Math.sin(i * .8 + t * 1.1 + k)]), k === 2 ? "ak" : "mavi", 2.1, true, .2); hilal(ek, X * .6, -1.25, .3, -.5, .3); yildizlar(ek, 14, t, .9, .35);
    },
    kadeh(ek, t) {
      const v = .5 + .5 * Math.sin(t * .9), o = .16 + .07 * v;
      for (const y of [-1, 1]) { const c = (n, r, w, e, d) => ek(don(n.map(p => [p[0] * y, p[1]]), y * o * -1, y * (.62 - .03 * v), .1), r, w, e, d);
        c([[-.4, -1], [-.42, -.55], [-.26, -.15], [0, -.02], [.26, -.15], [.42, -.55], [.4, -1]], "ak", 2.7, true, 0); c([[-.4, -1], [.4, -1]], "ak", 2, false, .1); c([[0, -.02], [0, .8]], "ak", 2.5, false, .12); c([[-.34, .84], [0, .78], [.34, .84]], "ak", 2.6, true, .16);
        c([[-.41, -.6 + .03 * Math.sin(t * 2)], [0, -.64], [.41, -.6 - .03 * Math.sin(t * 2)]], "kizil", 2.4, true, .2); for (let i = 0; i < 3; i++) { const u = (i / 3 + t * .25) % 1; c(cember(-.15 + i * .14, -.15 - u * .42, .03, .03, 0, 2 * PI, 6), "sari", 1.7, true, .25); } }
      for (let i = 0; i < 7; i++) { const a = -PI + .45 + i * .375; ek([[Math.cos(a) * .22, -1.2 + Math.sin(a) * .22], [Math.cos(a) * (.4 + .12 * v), -1.2 + Math.sin(a) * (.4 + .12 * v)]], "sari", 2.2, false, .3, .3 + .7 * v); }
    },
    sehir(ek, t) {
      const B = [[-1, .75], [-.72, 1.25], [-.44, .6], [-.16, 1.75], [.12, 1.05], [.4, 1.45], [.68, .8]], e = X * .29, n = [[-X * 1.02, 1.1]]; for (const [a, h] of B) n.push([a * X, 1.1 - h], [a * X + e * .92, 1.1 - h]), n.push([a * X + e * .92, 1.1 - h * .4]); n.push([X * 1.02, 1.1]); ek(n, "mavi", 2.8, false, 0);
      let no = 0; for (const [a, h] of B) for (let y = 0; y < Math.floor(h / .3); y++) for (const k of [.28, .62]) { no++; if (nk(no, 3) < .3) continue; const p = a * X + e * k, q = 1.1 - h + .16 + y * .28; ek([[p, q], [p + .07, q], [p + .07, q + .1], [p, q + .1], [p, q]], "sari", 1.7, false, .2 + .2 * nk(no, 1), nk(no, Math.floor(t * .35 + nk(no, 8) * 5)) > .3 ? 1 : .2); }
      const a = -.16 * X + e * .46; ek([[a, -.65], [a, -1.05]], "ak", 2, false, .2); ek([[a - .03, -1.08], [a + .03, -1.05]], "kizil", 4, false, .3, .5 + .5 * Math.sin(t * 3)); hilal(ek, X * .62, -1.25, .34, -.5, .2); yildizlar(ek, 20, t, .9, .35);
    },
    lamba(ek, t) {
      // Sokak lambasının altında boş bank.
      ek([[-.65, 1.3], [-.65, -.95], [-.5, -1.2], [-.2, -1.25], [-.05, -1.1]], "ak", 2.8, true, 0); ek([[-.3, -.85], [-.05, -1.1], [.2, -.85], [-.3, -.85]], "ak", 2.6, false, .1); ek([[-.85, 1.3], [-.45, 1.3]], "ak", 3, false, .1); ek(cember(-.05, -.8, .1, .1, 0, PI, 8), "sari", 2.6, true, .15);
      for (let i = 0; i < 5; i++) { const k = i / 4; ek([[-.28 + k * .46, -.68], [-.9 + k * 2, 1.1]], "sari", 1.5, false, .2 + i * .02, .3 + .12 * Math.sin(t * 1.3 + i)); }
      ek([[-.1, .7], [1.2, .7]], "kizil", 2.8, false, .2); ek([[-.1, .8], [1.2, .8]], "kizil", 2, false, .22); for (const b of [.2, .4]) ek([[-.05, b], [1.15, b]], "kizil", 2.5, false, .24); for (const a of [.05, 1.05]) ek([[a, .15], [a, 1.28]], "ak", 2.3, false, .26); ek([[-X, 1.3], [X, 1.3]], "mavi", 1.9, false, .1, .8);
      for (let i = 0; i < 2; i++) { const o = t * (1.3 + i * .5) + i * 3; ek([[-.05 + .35 * Math.cos(o), -.55 + .2 * Math.sin(o * 1.3)], [-.02 + .35 * Math.cos(o), -.59 + .2 * Math.sin(o * 1.3)]], "ak", 2.6, false, .35); } yildizlar(ek, 16, t, .9, .35);
    },
    kedi(ek, t) {
      // Çatıda aya bakan kedi, arkadan.
      hilal(ek, .75, -.95, .48, -.5, .1); const k = .25 * Math.sin(t * 1.1);
      ek([[-.75, .75], [-.78, .2], [-.55, -.2], [-.42, -.35]], "ak", 2.8, true, 0); ek([[.25, .75], [.28, .2], [.05, -.2], [-.08, -.35]], "ak", 2.8, true, .04);
      ek([[-.42, -.35], [-.58, -.58], [-.55, -.78], [-.52, -1.08], [-.36, -.88], [-.14, -.88], [.02, -1.08], [.05, -.78], [.08, -.58], [-.08, -.35]], "ak", 2.8, false, .1);
      ek([[.2, .7], [.55, .72], [.85, .5], [.9 + k * .5, .15], [.75 + k, -.05]], "ak", 2.8, true, .2); ek([[-.25, .1], [-.25, .6]], "mavi", 1.6, false, .25, .6); for (const y of [-1, 1]) for (const b of [-.02, .06]) ek([[-.25 + y * .28, -.6 + b], [-.25 + y * .55, -.64 + b * 2.2]], "mavi", 1.5, false, .28);
      ek([[-X, 1.15], [-.3, .76], [.35, .76], [X, 1.15]], "kizil", 2.8, false, .12); for (let i = 0; i < 7; i++) { const a = -X * .78 + i * X * .26, b = .95 + Math.abs(a) * .12; ek([[a - .14, b], [a, b + .12], [a + .14, b]], "kizil", 1.8, true, .25, .8); } yildizlar(ek, 20, t, 1, .3);
    },
    bisiklet(ek, t) {
      const o = -t * 1.6; for (const a of [-.82, .82]) { ek(cember(a, .55, .55, .55, 0, 2 * PI, 26), "ak", 2.8, true, a > 0 ? .06 : 0); for (let i = 0; i < 4; i++) { const k = -o + i * PI / 4; ek([[a - Math.cos(k) * .5, .55 - Math.sin(k) * .5], [a + Math.cos(k) * .5, .55 + Math.sin(k) * .5]], "mavi", 1.3, false, .15, .7); } }
      ek([[-.82, .55], [-.35, -.25], [.52, -.25], [-.05, .55], [-.82, .55]], "kizil", 2.9, false, .12); ek([[-.05, .55], [-.42, -.42]], "kizil", 2.6, false, .18); ek([[.82, .55], [.48, -.5], [.78, -.62], [.9, -.48]], "kizil", 2.7, false, .2); ek([[-.62, -.46], [-.2, -.44]], "ak", 3.6, false, .25);
      ek(cember(-.05, .55, .12), "sari", 2.2, true, .25); ek([[-.05 + Math.cos(-o) * .25, .55 + Math.sin(-o) * .25], [-.05 - Math.cos(-o) * .25, .55 - Math.sin(-o) * .25]], "sari", 2.4, false, .28);
      // Önünde çiçekli sepet.
      ek([[.72, -.45], [1.2, -.45], [1.12, -.08], [.8, -.08], [.72, -.45]], "sari", 2.2, false, .28); for (const [a, b] of [[.82, -.62], [1, -.74], [1.15, -.6]]) ek(cember(a, b, .1, .09, 0, 5.6, 10), "kizil", 2, true, .33); ek([[-X, 1.12], [X, 1.12]], "mavi", 2, false, .1); for (let i = 0; i < 4; i++) { const u = ((i / 4 - t * .12) % 1 + 1) % 1, a = (u * 2 - 1) * X; ek([[a - .06, 1.12], [a, .98], [a + .07, 1.12]], "mavi", 1.7, false, .3, yum(0, .1, u) * yum(1, .9, u)); } bulut(ek, -X * .5, -1.15, .34, .3);
    },
    elmas(ek, t) {
      ek([[-1.1, -.35], [-.65, -.85], [.65, -.85], [1.1, -.35], [0, 1.1], [-1.1, -.35]], "mavi", 3, false, 0); ek([[-1.1, -.35], [1.1, -.35]], "mavi", 2.3, false, .1); ek([[-.65, -.85], [-.4, -.35], [0, -.85], [.4, -.35], [.65, -.85]], "ak", 2, false, .15); ek([[-.4, -.35], [0, 1.1], [.4, -.35]], "ak", 2, false, .2);
      for (let i = 0; i < 6; i++) { const [a, b] = [[-1.35, -.95], [1.3, -1.05], [1.35, .35], [-1.25, .5], [.1, -1.35], [-.7, 1.1]][i], s = .2 * Math.max(.15, Math.sin(t * 1.5 + i * 1.7)); ek([[a - s, b], [a + s, b]], "sari", 2.1, false, .3); ek([[a, b - s * 1.3], [a, b + s * 1.3]], "sari", 2.1, false, .3); }
    },
    telkuslari(ek, t) {
      // Telde yan yana iki kuş.
      const tel = a => .5 + .16 * Math.cos(a / X * 1.5) + .012 * Math.sin(t * 2); for (const k of [0, .42]) ek(Array.from({ length: 17 }, (_, i) => { const a = (i / 8 - 1) * X * 1.02; return [a, tel(a) + k]; }), "mavi", k ? 1.7 : 2.3, true, k * .3, k ? .6 : 1);
      for (const y of [-1, 1]) { const b = .02 * Math.sin(t * 2.2 + y), yak = .05 * Math.max(0, Math.sin(t * .5)), c = (n, r, w, e, d) => ek(n.map(p => [y * (.48 - yak + p[0]), p[1] + b]), r, w, e, d), r = y > 0 ? "kizil" : "ak";
        c([[-.28, -.38], [-.34, -.1], [-.22, .35], [.05, .56], [.3, .4], [.42, .05], [.3, -.3], [.12, -.52]], r, 2.8, true, .08); c([[.12, -.52], [0, -.78], [-.2, -.78], [-.32, -.6], [-.28, -.38]], r, 2.8, true, .14); c([[-.32, -.64], [-.45, -.55], [-.3, -.5]], "sari", 2.4, false, .2); c([[-.14, -.62], [-.11, -.59]], "ak", 3.2, false, .22);
        c([[.05, -.15], [.32, .05], [.42, .38], [.15, .3], [.02, .05]], r, 2, true, .22); c([[.25, .42], [.42, .9], [.56, .85], [.38, .3]], r, 2.3, false, .24); c([[-.04, .55], [-.05, .66]], "sari", 2, false, .26); c([[.1, .54], [.1, .66]], "sari", 2, false, .26); }
      for (let i = 0; i < 3; i++) { const u = (i / 3 + t * .14) % 1, a = -.05 + .22 * Math.sin(t + i * 2), b = -1 - u * .8, f = yum(0, .2, u) * (1 - u); ek(cember(a, b, .07, .055), "sari", 2.2, true, .3, f); ek([[a + .07, b], [a + .07, b - .28], [a + .18, b - .2]], "sari", 1.9, false, .3, f); }
    },
    zarf(ek, t) {
      const c = (n, r, w, e, d) => ek(don(n, -.1 + .04 * Math.sin(t * .8), 0, .06 * Math.sin(t)), r, w, e, d); c([[-1.15, -.5], [1.15, -.5], [1.15, .95], [-1.15, .95], [-1.15, -.5]], "ak", 2.9, false, 0); c([[-1.15, .95], [-.2, .2]], "ak", 2, false, .12); c([[1.15, .95], [.2, .2]], "ak", 2, false, .14); c([[-1.15, -.5], [0, .4], [1.15, -.5]], "ak", 2.6, false, .1);
      c(cember(0, .36, .2), "kizil", 2.8, true, .22); c([[-.07, .36], [0, .28], [.08, .36], [0, .45], [-.07, .36]], "kizil", 2, false, .26); c([[-.8, -.5], [-.8, -1.15], [.8, -1.15], [.8, -.5]], "sari", 2.3, false, .2); for (let i = 0; i < 3; i++) c([[-.6, -.98 + i * .17], [.6 - i * .22, -.98 + i * .17]], "mavi", 1.7, true, .28 + i * .03);
    },
    gul(ek, t) {
      const s = .05 * Math.sin(t * .7), c = (n, r, w, e, d) => ek(don(n, s, 0, 1.4).map(p => p), r, w, e, d), y0 = -2.0;
      c(Array.from({ length: 30 }, (_, i) => { const o = i * .52, q = .05 + i * .0125; return [Math.cos(o) * q, y0 + Math.sin(o) * q * .85]; }), "kizil", 2.5, true, 0);
      c([[-.38, y0 - .1], [-.62, y0 - .25], [-.72, y0 + .15], [-.5, y0 + .55], [0, y0 + .78], [.5, y0 + .55], [.72, y0 + .15], [.62, y0 - .25], [.38, y0 - .1]], "kizil", 2.9, true, .12); c([[-.68, y0 + .05], [-.3, y0 + .32], [0, y0 + .75]], "kizil", 2.2, true, .2); c([[.68, y0 + .05], [.3, y0 + .32], [.02, y0 + .5]], "kizil", 2.2, true, .22); c([[-.5, y0 - .25], [-.3, y0 - .55], [.1, y0 - .6], [.45, y0 - .42], [.55, y0 - .22]], "kizil", 2.5, true, .1);
      c([[0, y0 + .8], [.05, -.6], [0, .1]], "mavi", 2.9, true, .25); c([[-.35, y0 + .68], [-.15, y0 + .82], [0, y0 + .8], [.15, y0 + .84], [.35, y0 + .68]], "mavi", 2.1, true, .28); for (const [b, y] of [[-.55, 1], [-.25, -1]]) { c([[.03, b], [y * .3, b - .3], [y * .75, b - .32], [y * .55, b - .02], [.03, b]], "mavi", 2.4, true, .32); c([[.03, b], [y * .6, b - .22]], "mavi", 1.4, false, .36); }
      for (let i = 0; i < 3; i++) { const u = (i / 3 + t * .08) % 1; ek(don([[-.13, 0], [0, -.09], [.14, 0], [0, .08], [-.13, 0]], t + i * 2, (i - 1) * .8 + .2 * Math.sin(t + i), -.2 + u * 2), "kizil", 2, true, .4, yum(0, .15, u) * (1 - u)); }
    },
    kumsaati(ek, t) {
      const u = (t / 14) % 1, d2 = (1 - u) * .62, a = u * .55; ek([[-.75, -1.15], [.75, -1.15]], "kizil", 4, false, 0); ek([[-.75, 1.15], [.75, 1.15]], "kizil", 4, false, .04); for (const y of [-1, 1]) { ek([[y * .58, -1.1], [y * .56, -.6], [y * .3, -.2], [y * .05, 0], [y * .3, .2], [y * .56, .6], [y * .58, 1.1]], "ak", 2.8, true, .08); ek([[y * .7, -1.1], [y * .7, 1.1]], "kizil", 1.9, false, .15); }
      const q = .12 + d2 * .75; ek([[-q * .75, -.12 - d2], [0, -.07 - d2], [q * .75, -.12 - d2]], "sari", 2.3, true, .2); for (let i = 0; i < 16; i++) { const k = nk(i, 1), b = -.1 - k * d2, g = (nk(i, 2) * 2 - 1) * (.03 + k * d2 * .6); ek([[g, b], [g + .03, b + .02]], "sari", 2.2, false, .25); }
      for (let i = 0; i < 5; i++) { const b = (i / 5 + t * 1.1) % 1; ek([[0, b * (1.05 - a)], [0, b * (1.05 - a) + .07]], "sari", 2, false, .3); } ek([[-.5, 1.08], [-.25, 1.05 - a * .5], [0, 1.05 - a], [.25, 1.05 - a * .5], [.5, 1.08]], "sari", 2.5, true, .25); for (let i = 0; i < 9; i++) { const g = (nk(i, 5) * 2 - 1) * .3, b = 1.04 - nk(i, 6) * a * .6; ek([[g, b], [g + .03, b + .02]], "sari", 2.2, false, .3); } yildizlar(ek, 12, t, .9, .35);
    },
    kopru(ek, t) {
      // Uzun asma köprü, iki ucu karanlıkta.
      const yb = .45, a = X * .5; for (const y of [-1, 1]) { ek([[y * a - .09, 1.15], [y * a - .07, -1.05], [y * a + .07, -1.05], [y * a + .09, 1.15]], "kizil", 2.7, false, .05); for (const b of [-.7, -.2]) ek([[y * a - .08, b], [y * a + .08, b]], "kizil", 2, false, .12); ek([[y * a, -1.02], [y * (a + X * .28), -.15], [y * X * 1.02, .3]], "kizil", 2.3, true, .18); }
      ek([[-X * 1.02, yb], [X * 1.02, yb]], "ak", 2.9, false, 0); ek([[-X * 1.02, yb + .12], [X * 1.02, yb + .12]], "ak", 1.8, false, .05); const h = q => -1.02 + 1.25 * (1 - (q / a) ** 2); ek(Array.from({ length: 15 }, (_, i) => { const q = (i / 7 - 1) * a; return [q, h(q)]; }), "kizil", 2.5, true, .15); for (let i = 1; i < 10; i++) { const q = (i / 5 - 1) * a; ek([[q, h(q)], [q, yb]], "ak", 1.4, false, .2 + i * .01, .7); }
      const u = (t * .06) % 1, c = (u * 2 - 1) * X; ek([[c - .05, yb - .07], [c + .05, yb - .07]], "sari", 4, false, .3); ek([[c + .1, yb - .07], [c + .45, yb - .03]], "sari", 1.6, false, .3, .6); for (const [b, k] of [[1.15, 0], [1.38, 2]]) ek(Array.from({ length: 25 }, (_, i) => [(i / 12 - 1) * X, b + .05 * Math.sin(i * .9 + t + k)]), "mavi", 2, true, .25); hilal(ek, 0, -1.3, .28, -.5, .3); yildizlar(ek, 16, t, .9, .35);
    },
    pusula(ek, t) {
      const o = .5 * Math.sin(t * .7) + .25 * Math.sin(t * 1.9) + .5, c = (n, r, w, e, d) => ek(don(n, o), r, w, e, d); ek(cember(0, 0, 1.15, 1.15, 0, 2 * PI, 34), "sari", 3, true, 0); ek(cember(0, 0, .97, .97, 1, 1 + 2 * PI, 32), "sari", 1.7, true, .08, .7); ek(cember(0, -1.33, .16), "sari", 2.5, true, .12);
      for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, b = i % 4 ? .86 : .76; ek([[Math.cos(a) * .94, Math.sin(a) * .94], [Math.cos(a) * b, Math.sin(a) * b]], "ak", i % 4 ? 1.5 : 2.5, false, .12 + i * .01); }
      c([[-.15, 0], [0, -.68], [.15, 0], [-.15, 0]], "kizil", 2.9, false, .25); c([[-.15, 0], [0, .68], [.15, 0]], "ak", 2.6, false, .3); c([[0, -.6], [0, -.05]], "kizil", 1.6, false, .32); ek(cember(0, 0, .06), "sari", 2.5, true, .33);
    },
    karahindiba(ek, t) {
      const s = .05 * Math.sin(t * .8), a = -.35 + s, b = -.35; ek([[-.1, 1.5], [-.18, .7], [a, b + .1]], "mavi", 2.7, true, 0); ek(cember(a, b, .1), "sari", 2.5, true, .1);
      for (let i = 0; i < 26; i++) { const o = i / 26 * 2 * PI + .1 * Math.sin(t + i), q = .5 + .32 * nk(i, 3); if (o > 5.2 || o < .25) continue; const p = [a + Math.cos(o) * q, b + Math.sin(o) * q]; ek([[a + Math.cos(o) * .13, b + Math.sin(o) * .13], p], "ak", 1.3, false, .12 + i * .008, .8); for (const k of [-.5, 0, .5]) ek([p, [p[0] + Math.cos(o + k) * .13, p[1] + Math.sin(o + k) * .13]], "ak", 1.6, false, .2 + i * .008); }
      // Tohumlar rüzgârla sayfaya dağılır.
      for (let i = 0; i < 9; i++) { const u = (nk(i, 1) + t * .06) % 1, p = a + .5 + u * (X + .6), q = b - .3 - u * (1.3 * nk(i, 2)) + .15 * Math.sin(t + i * 2), f = yum(0, .1, u) * yum(1, .8, u), o = .6 + .3 * Math.sin(t + i); ek([[p, q], [p - Math.sin(o) * .25, q + Math.cos(o) * .25]], "ak", 1.5, false, .35, f); for (const k of [-.7, -.25, .25, .7]) ek([[p, q], [p + Math.sin(o + k) * .15, q - Math.cos(o + k) * .15]], "sari", 1.6, false, .35, f); }
      for (const [y, h] of [[-1, .6], [1, .45]]) ek([[-.1, 1.5], [y * .35 - .1, 1.15], [y * .75 - .1, 1.5 - h], [y * .5 - .1, 1.35], [-.1, 1.5]], "mavi", 2.1, true, .2);
    },
    ampul(ek, t) {
      const k = .6 + .4 * Math.sin(t * 1.6); ek([[-.3, .6], [-.34, .3], [-.72, -.1], [-.78, -.6], [-.4, -1.05], [0, -1.15], [.4, -1.05], [.78, -.6], [.72, -.1], [.34, .3], [.3, .6]], "sari", 3, true, 0); for (let i = 0; i < 3; i++) ek([[-.3, .64 + i * .14], [.3, .7 + i * .14]], "ak", 2.5, false, .15 + i * .03); ek([[-.16, 1.06], [0, 1.18], [.16, 1.06]], "ak", 2.5, true, .25);
      ek([[-.16, .58], [-.26, -.25], [-.13, -.45], [0, -.2], [.13, -.45], [.26, -.25], [.16, .58]], "kizil", 2.1, false, .2); for (let i = 0; i < 9; i++) { const o = PI - .35 + i * (PI + .7) / 8; ek([[Math.cos(o) * 1.05, -.45 + Math.sin(o) * 1], [Math.cos(o) * (1.25 + .17 * k), -.45 + Math.sin(o) * (1.2 + .17 * k)]], "sari", 2.3, false, .3 + i * .01, .35 + .65 * k); }
    },
    kahve(ek, t) {
      ek([[-.75, -.2], [-.68, .6], [-.4, .95], [.35, .95], [.63, .6], [.7, -.2]], "ak", 2.9, true, 0); ek(cember(-.025, -.2, .725, .15), "ak", 2.5, true, .08); ek(cember(-.025, -.16, .58, .09), "kizil", 2, true, .15); ek([[.69, 0], [1.05, -.02], [1.1, .35], [.85, .55], [.62, .55]], "ak", 2.7, true, .15); ek([[-1.15, 1.02], [-.6, 1.18], [.55, 1.18], [1.1, 1.02]], "mavi", 2.7, true, .2); ek([[-1.15, 1.02], [1.1, 1.02]], "mavi", 2, false, .22);
      for (let i = 0; i < 3; i++) ek(Array.from({ length: 10 }, (_, j) => { const u = j / 9; return [-.38 + i * .36 + .11 * Math.sin(u * 6 - t * 1.6 + i * 1.5), -.42 - u * (.85 + .2 * (i % 2))]; }), "sari", 2.1, true, .25 + i * .04, .85); ek([[-.35, .35], [-.2, .5], [0, .35], [.2, .5], [.35, .35]], "kizil", 2, true, .3);
    },
    pencere(ek, t) {
      // Yağmurlu cam, pervazda saksı.
      ek([[-1, 1], [-1, -1.15], [1, -1.15], [1, 1], [-1, 1]], "ak", 3, false, 0); ek([[0, -1.15], [0, 1]], "ak", 2.3, false, .1); ek([[-1, -.1], [1, -.1]], "ak", 2.3, false, .12); ek([[-1.22, 1.03], [1.22, 1.03], [1.22, 1.18], [-1.22, 1.18], [-1.22, 1.03]], "ak", 2.5, false, .15);
      for (const y of [-1, 1]) { const s = .04 * Math.sin(t * .8 + y); ek([[y * .95, -1.28], [y * (.7 + s), -.6], [y * 1.02, -.02], [y * (1.1 + s), .8]], "kizil", 2.4, true, .2); ek([[y * 1.3, -1.28], [y * 1.25, -.4], [y * (1.32 + s), .8]], "kizil", 2, true, .22, .8); } ek([[-1.45, -1.28], [1.45, -1.28]], "sari", 3, false, .18);
      for (let i = 0; i < 12; i++) { const u = (nk(i, 1) + t * (.08 + .1 * nk(i, 2))) % 1, a = -.85 + ((i * .618) % 1) * 1.7, b = -1.05 + u * 1.9; ek([[a, b - .13], [a, b]], "mavi", 2, false, .3, yum(0, .1, u) * yum(1, .9, u)); } hilal(ek, .5, -.65, .22, -.5, .28);
      ek([[.3, .68], [.37, 1], [.67, 1], [.74, .68], [.3, .68]], "kizil", 2.4, false, .28); ek([[.52, .68], [.5, .35], [.56, .1]], "mavi", 2, true, .32); ek(cember(.57, .05, .11), "sari", 2.3, true, .36); ek([[.51, .48], [.35, .36], [.28, .44], [.51, .52]], "mavi", 1.8, true, .35);
    },
  };
  // Kadraj: aynı resmin başka başka duruşu. [x, y, boy, ayna, eğim]
  const KADRAJ = [[[0, 0, 1, 1, 0]], [[-.74, -.42, .56, 1, -.06], [.74, .34, .56, -1, .06]], [[0, .02, 1.16, 1, .17]], [[-.98, .42, .44, 1, 0], [0, -.68, .44, -1, 0], [.98, .42, .44, 1, 0]], [[0, 0, .72, 1, 0]], [[0, 0, 1, -1, -.13]], [[-.38, -.12, .84, 1, 0], [1.05, .68, .4, -1, .1]]];
  const BOYA = [["kizil", "sari", "mavi"], ["mavi", "kizil", "sari"], ["sari", "mavi", "kizil"]];
  // Bir resmin o anki çizgileri, Rude'un merkezine göre.
  function cizgiler(e, t) {
    const l = [], al = (n, renk, w, kivrik, d, isik = 1, once = 0) => l.push({ n: kivrik ? egri(n) : n, renk, w, d, isik, once });
    if (CIZIM[e.sekil]) {
      const c = okunan[e.sekil] ||= cizimOku(CIZIM[e.sekil]);
      c.forEach((q, i) => {
        const [h, a, b, k, v, faz = 0] = q.har;
        let isik = 1, f = m => m;
        if (h === "s" || h === "h" || h === "d") { const s = Math.sin(t * v + faz), o = h === "d" ? t * k : k * (h === "h" ? Math.max(0, s) : s), c1 = Math.cos(o), s1 = Math.sin(o), px = a / 10, py = b / 10; f = m => [px + (m[0] - px) * c1 - (m[1] - py) * s1, py + (m[0] - px) * s1 + (m[1] - py) * c1]; }
        else if (h === "b") { const o = a * Math.sin(t * b); f = m => [m[0], m[1] + o]; }
        else if (h === "y") f = m => [m[0] + a * Math.sin(t * b + m[1] * 2.5), m[1]];
        else if (h === "n") { const o = 1 + k * Math.sin(t * v); f = m => [a / 10 + (m[0] - a / 10) * o, b / 10 + (m[1] - b / 10) * o]; }
        else if (h === "p") isik = .6 + .4 * Math.sin(t * a + i * 1.9);
        else if (h === "u") { const u = (t * k + i * .37) % 1; isik = yum(0, .15, u) * yum(1, .7, u); f = m => [m[0] + a / 10 * u, m[1] + b / 10 * u]; }
        al(q.n.map(f), q.renk, q.w, q.egri, i / c.length * .8, isik);
      });
    } else RESIM[e.sekil](al, t);
    // Çok çizgili resimler tek parça kalır, gezegenin arkası ortada silinir.
    const kdr = KADRAJ[e.sekil === "gezegen" ? (e.kadraj ? 5 : 0) : l.length > 46 && KADRAJ[e.kadraj].length > 1 ? 4 : e.kadraj], boya = BOYA[e.boya];
    const cok = kdr.flatMap(([a, b, s, y, o], i) => l.map(q => ({ ...q, d: Math.min(.8, q.d * .7 + i * .2), w: q.w * (.45 + .55 * s), renk: e.boya && q.renk !== "ak" ? boya[BOYA[0].indexOf(q.renk)] : q.renk, n: q.n.map(m => [a + (m[0] * y * Math.cos(o) - m[1] * Math.sin(o)) * s, b + (m[0] * y * Math.sin(o) + m[1] * Math.cos(o)) * s]) })));
    if (e.kadraj === 4 && e.sekil !== "gezegen") for (const [s, renk, w] of [[1.3, "mavi", 2.3], [1.38, "ak", 1.5]]) cok.push({ n: egri(cember(0, 0, s, s, .4, .4 + 2 * PI, 34)), renk, w, d: .5, isik: 1, once: 0 });
    return cok;
  }
  // Kapalı şekillerin içi: arkası silinir, üstüne tebeşirin yanıyla sürülmüş bir renk ve tarama gelir.
  const kapali = n => n.length > 3 && Math.hypot(n[0][0] - n.at(-1)[0], n[0][1] - n.at(-1)[1]) < .09;
  function doldur(l, git, k, tara) {
    for (const q of l) {
      if (!kapali(q.n) || q.once) continue;
      const f = k(q) * q.isik;
      if (f <= .02) continue;
      const n = q.n.map(git), a = n.map(m => m[0]), b = n.map(m => m[1]), x0 = Math.min(...a), x1 = Math.max(...a), y0 = Math.min(...b), y1 = Math.max(...b);
      if (x1 - x0 < 7 || y1 - y0 < 7) continue;
      const yolu = new Path2D(); n.forEach((m, i) => i ? yolu.lineTo(m[0], m[1]) : yolu.moveTo(m[0], m[1])); yolu.closePath();
      doku(yolu, q.renk, tara && x1 - x0 >= 16 ? .9 : 0, .95 * f);
    }
  }
  const IRI = 1.17;
  // p: çizilme, s: silinme (0-1). on: öndekiler.
  function resmet(e, p, s, t, on) {
    tohum = SEKILLER.indexOf(e.sekil) * 1000;
    const l = cizgiler(e, t), iri = e === RUDE ? 1 : IRI, git = m => [cx + m[0] * r * iri, cy + (m[1] * iri - (iri - 1) * .5) * r], kac = q => kis((p * 1.25 - q.d * .95) / .3);
    if (!on && e.sekil !== "gezegen") doldur(l, git, q => yum(.5, 1, kac(q)) * (1 - s), true);
    for (const q of l) {
      if (!!q.once !== on) { tohum++; continue; }
      const k = kac(q);
      kalem(q.n.map(git), TEBESIR[q.renk], q.w * olcu * 1.12, k * (2 - k), q.isik * (1 - s));
    }
  }
  // Rude'un çizgileri resmin çizgilerine akar, resim bitince yeniden Rude'a toplanır.
  const esitle = n => {
    const L = [0]; for (let i = 1; i < n.length; i++) L.push(L[i - 1] + Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]));
    return Array.from({ length: 25 }, (_, k) => { const s = L.at(-1) * k / 24; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const f = L[i] > L[i - 1] ? (s - L[i - 1]) / (L[i] - L[i - 1]) : 0, a = n[i - 1], b = n[i] || a; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; });
  };
  function akit(a, b, k, t, s) {
    const A1 = cizgiler(a, t), B1 = cizgiler(b, t), adet = Math.max(A1.length, B1.length);
    for (let i = 0; i < adet; i++) {
      tohum = 90000 + i;
      const iri = 1 + (IRI - 1) * (b === RUDE ? 1 - k : k), p = A1[Math.floor(i * A1.length / adet)], q = B1[Math.floor(i * B1.length / adet)], f = yum(.25 * i / adet, .75 + .25 * i / adet, k), n1 = esitle(p.n), n2 = esitle(q.n), o = Math.sin(f * PI) * .5;
      kalem(n1.map((m, j) => { const x1 = m[0] + (n2[j][0] - m[0]) * f, y1 = m[1] + (n2[j][1] - m[1]) * f; return [cx + (x1 * Math.cos(o) - y1 * Math.sin(o)) * r * iri, cy + ((x1 * Math.sin(o) + y1 * Math.cos(o)) * iri - (iri - 1) * .5) * r]; }), TEBESIR[f < .5 ? p.renk : q.renk], (p.w + (q.w - p.w) * f) * olcu, 1, (p.isik + (q.isik - p.isik) * f) * (1 - s));
    }
  }

  // --- Şarkının dünyası: gökyüzü ve zemin bütün sayfayı kaplar. Her şarkıda başka bir ikilidir. ---
  // c(noktalar, renk, kalınlık, kıvrımlı, gecikme, ışık): sayfanın piksel yerinde.
  const yildizN = (a, b, s, o = 0) => Array.from({ length: 11 }, (_, i) => { const q = i % 2 ? s * .42 : s, k = o - PI / 2 + i * PI / 5; return [a + Math.cos(k) * q, b + Math.sin(k) * q]; });
  const bulutN = (a, b, s) => [[-1, .3], [-1.15, -.05], [-.75, -.3], [-.55, -.7], [0, -.85], [.4, -.55], [.8, -.55], [1.1, -.1], [.95, .3], [-1, .3]].map(m => [a + m[0] * s, b + m[1] * s]);
  const dag = (n, ofs) => Array.from({ length: n }, (_, i) => i + ofs);
  const sar = (v, n) => ((v % n) + n) % n;
  const GOK = {
    yildiz(c, t, n) { for (let i = 0; i < n * 2; i++) { const a = nk(i, 41) * W, b = nk(i, 42) * H * .78, s = 4.5 + 8 * nk(i, 43) ** 2; c(yildizN(a, b, s * 1.3, nk(i, 4)), i % 3 ? "sari" : "ak", 1.6, false, nk(i, 44) * .7, .55 + .45 * Math.sin(t * (1 + nk(i, 5)) + i * 2)); } for (let k = 0; k < 2; k++) { const l = dag(5, k * 9).map((i, j) => [W * (k ? .62 : .04) + j * W * .08, H * (k ? .1 : .5) + (nk(i, 46) - .5) * H * .1]); c(l, "mavi", 1.2, false, .5, .6); } },
    ay(c, t, n) { const s = Math.min(46, W * .1), a = W * .86, b = H * .1; c([...cember(a, b, s, s, .6, 2 * PI - .2, 20), ...cember(a + s * .42, b - s * .1, s * .72, s * .74, 2 * PI - .75, 1.1, 14)], "sari", 2.6, true, .1); for (let i = 0; i < 3; i++) c(cember(a, b, s * (1.4 + i * .3), s * (1.4 + i * .3), 1.7 + i * .2, 3.6 + i * .1, 9), "sari", 1.5, true, .3 + i * .1, .5 + .2 * Math.sin(t + i)); GOK.yildiz(c, t, n * .6 | 0); },
    bulut(c, t, n) { for (let i = 0; i < n * .8; i++) { const s = 20 + 22 * nk(i, 51), a = sar(nk(i, 52) * W + t * (3 + 5 * nk(i, 53)), W + 120) - 60, b = H * (.05 + .72 * ((i * .618) % 1)); c(bulutN(a, b, s), i % 2 ? "ak" : "mavi", 2.1, true, i * .05); c([[a - s * .5, b - s * .05], [a - s * .2, b - s * .3], [a + s * .15, b - s * .2]], "ak", 1.3, true, .4); } },
    yagmur(c, t, n) { for (let i = 0; i < 4; i++) { const s = W * .15 + 12, a = W * (.1 + i * .28) + 6 * Math.sin(t * .4 + i); c(bulutN(a, H * .035, Math.min(s, 90)), "ak", 2.2, true, i * .06); } for (let i = 0; i < n * 4; i++) { const u = sar(nk(i, 55) + t * (.22 + .12 * nk(i, 56)), 1), a = nk(i, 57) * W - u * 30, b = H * (.07 + .8 * u); c([[a, b], [a - 5, b + 15]], "mavi", 1.8, false, .2 + .4 * nk(i, 3), yum(0, .1, u) * yum(1, .85, u)); } },
    kar(c, t, n) { for (let i = 0; i < n * 2.4; i++) { const u = sar(nk(i, 61) + t * (.025 + .03 * nk(i, 62)), 1), s = 4 + 7 * nk(i, 63), a = nk(i, 64) * W + 14 * Math.sin(t * .7 + i * 2), b = u * H * .9; for (let k = 0; k < 3; k++) { const o = k * PI / 3 + t * .3 * (i % 2 ? 1 : -1); c([[a - Math.cos(o) * s, b - Math.sin(o) * s], [a + Math.cos(o) * s, b + Math.sin(o) * s]], i % 3 ? "ak" : "mavi", 1.5, false, .5 * nk(i, 6), yum(0, .06, u) * yum(1, .9, u)); } } },
    gunes(c, t, n) { const s = Math.min(54, W * .12), a = W * .1, b = H * .07; c(cember(a, b, s, s, 0, 2 * PI, 24), "sari", 2.8, true, .05); for (let i = 0; i < 14; i++) { const o = i * PI / 7 + t * .12, q = s * (1.25 + (i % 2) * .1), v = s * (1.7 + (i % 2) * .35); c([[a + Math.cos(o) * q, b + Math.sin(o) * q], [a + Math.cos(o) * v, b + Math.sin(o) * v]], i % 2 ? "kizil" : "sari", 2.3, false, .15 + i * .02); } GOK.bulut(c, t, n * .6 | 0); },
    baloncuk(c, t, n) { for (let i = 0; i < n * 2; i++) { const u = sar(nk(i, 71) - t * (.03 + .05 * nk(i, 72)), 1), s = 4 + 13 * nk(i, 73) ** 2, a = nk(i, 74) * W + 9 * Math.sin(t + i * 2), b = u * H * .92, f = yum(0, .08, u) * yum(1, .9, u); c(cember(a, b, s, s, 0, 2 * PI, 12), i % 2 ? "mavi" : "ak", 1.8, true, .5 * nk(i, 7), f); c(cember(a, b, s * .6, s * .6, 3.4, 4.5, 4), "ak", 1.3, true, .5, f); } },
    nota(c, t, n) { for (let k = 0; k < 5; k++) c(dag(17, 0).map(i => [W * i / 16, H * .045 + k * 9 + 12 * Math.sin(i * .5 + t * .6)]), "ak", 1.3, true, .05 * k, .6); for (let i = 0; i < n * 1.5; i++) { const yer = i < n * .5, u = sar(nk(i, 81) + t * .035, 1), a = yer ? W * (i + .5) / (n * .5) : nk(i, 82) * W + 12 * Math.sin(t + i), b = yer ? H * .045 + 20 + 14 * Math.sin(a / W * 8 + t * .6) : H * (.9 - .8 * u), s = 6 + 3 * nk(i, 83), f = yer ? 1 : yum(0, .12, u) * yum(1, .85, u), renk = ["sari", "kizil", "mavi"][i % 3]; c(cember(a, b, s, s * .75, 0, 2 * PI, 9), renk, 2.4, true, .3, f); c([[a + s, b], [a + s, b - s * 4], [a + s * 2.6, b - s * 2.8]], renk, 2, false, .4, f); } },
    yaprak(c, t, n) { for (let i = 0; i < n * 1.8; i++) { const u = sar(nk(i, 91) + t * (.03 + .03 * nk(i, 92)), 1), o = t * (.5 + nk(i, 93)) + i * 2, s = 8 + 9 * nk(i, 94), a = nk(i, 95) * W + 30 * Math.sin(t * .6 + i), b = u * H * .9, f = yum(0, .08, u) * yum(1, .9, u), q = (v, w) => [a + v * s * Math.cos(o) - w * s * Math.sin(o), b + v * s * Math.sin(o) + w * s * Math.cos(o)], renk = ["kizil", "sari", "kizil", "mavi"][i % 4]; c([q(-1, 0), q(-.2, -.55), q(1, 0), q(-.2, .55), q(-1, 0)], renk, 2, true, .4 * nk(i, 9), f); c([q(-1.5, 0), q(.7, 0)], renk, 1.3, false, .5, f); } },
    kus(c, t, n) { GOK.bulut(c, t, n * .5 | 0); for (let i = 0; i < n * 1.3; i++) { const s = 7 + 9 * nk(i, 101), a = sar(nk(i, 102) * W + t * (9 + 7 * nk(i, 103)), W + 60) - 30, b = H * (.06 + .7 * nk(i, 104)) + 8 * Math.sin(t + i), k = s * (.35 + .5 * Math.sin(t * 4 + i * 2)); c([[a - s * 1.5, b - k], [a - s * .6, b - k * 1.1], [a, b], [a + s * .6, b - k * 1.1], [a + s * 1.5, b - k]], i % 3 ? "ak" : "sari", 2.1, true, .2 + .4 * nk(i, 2)); } },
    konfeti(c, t, n) { const q = Math.ceil(W / 46); c(dag(q + 1, 0).map(i => [i * W / q, H * .025 + 12 * Math.sin(i / q * PI)]), "ak", 1.7, true, 0); for (let i = 0; i < q; i++) { const a = (i + .5) * W / q, b = H * .025 + 12 * Math.sin((i + .5) / q * PI), y = 4 * Math.sin(t * 1.5 + i); c([[a - 13, b], [a + y, b + 27], [a + 13, b], [a - 13, b]], ["kizil", "sari", "mavi"][i % 3], 2.3, false, .1 + i * .03); } for (let i = 0; i < n * 3; i++) { const u = sar(nk(i, 111) + t * (.05 + .05 * nk(i, 112)), 1), a = nk(i, 113) * W + 10 * Math.sin(t * 1.4 + i), b = H * (.08 + .8 * u), o = t * 2 + i; c([[a - Math.cos(o) * 5, b - Math.sin(o) * 5], [a + Math.cos(o) * 5, b + Math.sin(o) * 5]], ["kizil", "sari", "mavi"][i % 3], 2.5, false, .5 * nk(i, 3), yum(0, .05, u) * yum(1, .9, u)); } },
    lamba(c, t, n) { const q = Math.ceil(W / 190); for (let k = 0; k < 2; k++) for (let j = 0; j < q; j++) { const a = W * (j + k * .5 - .25) / q, en = W / q, f = v => [a + en * v, H * (.01 + .03 * k) + (26 + 14 * k) * Math.sin(v * PI)]; c(dag(9, 0).map(i => f(i / 8)), "ak", 1.5, true, .1 * k); for (let i = 1; i < 6; i++) { const [m, b] = f(i / 6); c(cember(m, b + 9, 5, 7, 0, 2 * PI, 9), ["sari", "kizil", "mavi"][(i + j + k) % 3], 2.1, true, .2 + i * .04, .5 + .5 * Math.sin(t * 1.8 + i * 2 + j + k * 3)); } } GOK.yildiz(c, t, n * .4 | 0); },
    girdap(c, t, n) { for (let i = 0; i < n * .8; i++) { const a = W * ((i * .618 + .1) % 1), b = H * (.05 + .74 * ((i * .381) % 1)), s = 15 + 22 * nk(i, 121), y = i % 2 ? 1 : -1; c(dag(22, 0).map(k => { const o = y * (k * .55 + t * .5), q = s * (1 - k / 24); return [a + Math.cos(o) * q * 1.25, b + Math.sin(o) * q * .8]; }), ["mavi", "ak", "sari"][i % 3], 1.9, true, .05 * i); } },
    kuyruklu(c, t, n) { for (let i = 0; i < n * .5; i++) { const u = sar(nk(i, 131) + t * .07, 1), a = W * (1.15 - 1.3 * u), b = H * (.03 + .55 * nk(i, 132) + .2 * u), f = yum(0, .15, u) * yum(1, .8, u); c(yildizN(a, b, 9, t), "sari", 2.1, false, .1, f); for (let k = -1; k < 2; k++) c([[a + 13, b - 3 + k * 5], [a + 55 - Math.abs(k) * 15, b - 15 + k * 7]], k ? "mavi" : "ak", 1.7, false, .3, f); } GOK.yildiz(c, t, n * .7 | 0); },
  };
  const ZEMIN = {
    tepe(c, t, G) { c(dag(11, 0).map(i => [W * i / 10, G + 22 - 24 * Math.sin(i * .9 + 1)]), "mavi", 2.5, true, 0); c(dag(11, 0).map(i => [W * i / 10, G + 62 - 20 * Math.sin(i * .7 + 3)]), "ak", 2.5, true, .1); for (let i = 0; i < W / 32; i++) { const a = nk(i, 1) * W, b = G + 45 + nk(i, 2) * (H - G - 50), y = 2 * Math.sin(t * 1.5 + i); c([[a - 4, b], [a - 3 + y, b - 9]], "sari", 1.5, false, .3 + .3 * nk(i, 3)); c([[a, b], [a + 2 + y, b - 11]], "sari", 1.5, false, .3 + .3 * nk(i, 3)); } },
    deniz(c, t, G) { for (let k = 0; k < 6; k++) c(dag(Math.ceil(W / 20) + 1, 0).map(i => [i * 20, G + 6 + k * (H - G) / 6 + (7 - k * .4) * Math.sin(i * .75 + t * (1.2 - k * .1) + k * 2)]), k % 3 === 1 ? "ak" : "mavi", 2.4 - k * .1, true, .07 * k); },
    sehir(c, t, G) { const q = Math.ceil(W / 46), n = []; for (let i = 0; i < q; i++) { const h = 20 + 75 * nk(i, 11), a = i * W / q, e = W / q * .9; n.push([a, H - 8 - h], [a + e, H - 8 - h], [a + e, H - 8]); for (let j = 0; j < h / 20 - 1; j++) for (const m of [.25, .62]) if (nk(i * 9 + j, m * 10) > .35) c([[a + e * m, H + 4 - h + j * 19], [a + e * m + 6, H + 4 - h + j * 19], [a + e * m + 6, H + 12 - h + j * 19], [a + e * m, H + 12 - h + j * 19], [a + e * m, H + 4 - h + j * 19]], "sari", 1.5, false, .35, nk(i + j * 7, Math.floor(t * .4 + nk(i, j) * 9)) > .25 ? 1 : .25); } c(n, "mavi", 2.5, false, 0); },
    orman(c, t, G) { for (let i = 0; i < W / 34; i++) { const a = i * 34 + 12 * nk(i, 21), s = 24 + 30 * nk(i, 22), y = 2 * Math.sin(t + i), b = H - 10 - 16 * nk(i, 23); for (let k = 0; k < 3; k++) { const v = b - s * .25 - k * s * .5, e = s * (.55 - k * .13); c([[a - e, v], [a + y * k * .5, v - s * .75], [a + e, v], [a - e, v]], i % 3 ? "mavi" : "ak", 2.1, false, .02 * i); } c([[a, b], [a, b - s * .25]], "kizil", 2.4, false, .3); } c([[0, H - 6], [W * .5, H - 12], [W, H - 6]], "ak", 2, true, 0); },
    cayir(c, t, G) { for (let i = 0; i < W / 11; i++) { const a = i * 11 + 5 * nk(i, 3), h = 12 + 20 * nk(i, 31); c([[a, H], [a + 3 * Math.sin(t * 1.3 + i * .5), H - h * .6], [a + 6 * Math.sin(t * 1.3 + i * .5), H - h]], "mavi", 1.9, true, .3 * nk(i, 32)); } for (let i = 0; i < W / 48; i++) { const a = (i + .5) * 48 + 14 * (nk(i, 33) - .5), h = 48 + 42 * nk(i, 34), y = 5 * Math.sin(t * 1.1 + i), b = H - h, renk = ["kizil", "sari", "ak"][i % 3]; c([[a, H], [a + y * .4, H - h * .5], [a + y, b]], "mavi", 2.1, true, .2); for (let k = 0; k < 5; k++) { const o = k * 2 * PI / 5 + .3 * Math.sin(t * .6 + i); c(cember(a + y + Math.cos(o) * 8, b + Math.sin(o) * 8, 5.5, 5.5, 0, 2 * PI, 8), renk, 2, true, .4 + k * .04); } c(cember(a + y, b, 3, 3, 0, 2 * PI, 6), "sari", 2.2, true, .6); } },
    yol(c, t, G) { c(dag(9, 0).map(i => [W * i / 8, G + 5 - 9 * Math.sin(i * 1.1)]), "mavi", 2.2, true, 0); const e = Math.min(W * .42, 360); for (const y of [-1, 1]) { c([[cx + y * 9, G], [cx + y * e, H]], "ak", 2.8, false, .1); for (let i = 0; i < 3; i++) { const v = sar(i / 3 + t * .25, 1) ** 2, a = cx + y * (26 + (e + 50) * v), b = G + (H - G) * v; c([[a, b], [a, b - 10 - 48 * v]], "sari", 1.4 + 1.5 * v, false, .3, yum(0, .1, v)); } } for (let i = 0; i < 5; i++) { const v = sar(i / 5 + t * .25, 1) ** 2; c([[cx, G + (H - G) * v], [cx, G + (H - G) * v + 5 + 26 * v]], "sari", 1.5 + 4 * v, false, .2, yum(0, .05, v)); } },
    oda(c, t, G) { c([[0, G + 8], [W, G + 8]], "ak", 2.5, false, 0); c([[0, G], [W, G]], "ak", 1.5, false, .1); for (let i = -7; i < 8; i++) c([[cx + i * W * .09, G + 8], [cx + i * W * .19, H]], "kizil", 1.6, false, .1 + Math.abs(i) * .03, .8); for (const k of [.3, .62]) c([[0, G + (H - G) * k], [W, G + (H - G) * k]], "kizil", 1.3, false, .3, .6); c(cember(cx, H - 26, Math.min(W * .36, 300), 20, 0, 2 * PI, 26), "sari", 2.3, true, .3); c(cember(cx, H - 26, Math.min(W * .3, 250), 14, 0, 2 * PI, 26), "mavi", 1.6, true, .4); },
    col(c, t, G) { c(dag(7, 0).map(i => [W * i / 6, G + 28 - 26 * Math.sin(i * 1.3)]), "sari", 2.6, true, 0); c(dag(7, 0).map(i => [W * i / 6, G + 74 - 20 * Math.sin(i * 1.6 + 2)]), "kizil", 2.4, true, .1); for (const [a, s] of [[.09, 1], [.9, .8]]) { const q = (v, w) => [a * W + v * 24 * s, G + 52 + w * 24 * s]; c([q(-.3, 1), q(-.3, -1), q(0, -1.35), q(.3, -1), q(.3, 1)], "mavi", 2.4, true, .3); c([q(-.3, 0), q(-.9, -.1), q(-.9, -.7)], "mavi", 2.2, true, .4); c([q(.3, .2), q(.9, .1), q(.9, -.5)], "mavi", 2.2, true, .4); } for (let i = 0; i < 9; i++) { const u = sar(nk(i, 3) + t * .05, 1); c([[u * W, G + 40 + 60 * nk(i, 4)], [u * W + 22, G + 38 + 60 * nk(i, 4)]], "ak", 1.3, false, .4, yum(0, .1, u) * yum(1, .9, u)); } },
    sahne(c, t, G) { c([[0, G + 24], [W, G + 24]], "sari", 3, false, 0); for (let i = 0; i < W / 22; i++) c([[i * 22, G + 24], [i * 22 + 4, H]], "kizil", 1.5, false, .01 * i, .7); const e = Math.min(40, W * .08); for (const y of [0, 1]) for (let k = 0; k < 3; k++) { const a = y ? W - 3 - k * e * .45 : 3 + k * e * .45; c(dag(7, 0).map(i => [a + 4 * Math.sin(i * 1.1 + t * .7 + k), i * (G + 24) / 6]), "kizil", 2.4, true, .05 * k); } for (let i = 0; i < W / 55; i++) { const a = (i + .5) * 55; c(cember(a, G + 20, 8, 8, PI, 2 * PI, 7), "sari", 2.2, true, .3); for (const o of [-2, -1.57, -1.14]) c([[a + Math.cos(o) * 13, G + 20 + Math.sin(o) * 13], [a + Math.cos(o) * 24, G + 20 + Math.sin(o) * 24]], "sari", 1.5, false, .4, .5 + .4 * Math.sin(t * 2 + i)); } },
    uzay(c, t, G) { c(dag(17, 0).map(i => [W * i / 16, H - (H - G) * .95 * Math.sin(PI * (.12 + .76 * i / 16))]), "ak", 2.9, true, 0); for (let i = 0; i < W / 46; i++) { const a = nk(i, 41) * W, u = a / W, b = H - (H - G) * .95 * Math.sin(PI * (.12 + .76 * u)) * (.25 + .5 * nk(i, 42)), s = 6 + 15 * nk(i, 43); c(cember(a, b, s, s * .42, 0, 2 * PI, 12), i % 2 ? "mavi" : "ak", 1.9, true, .2 + .03 * i); c(cember(a, b + s * .12, s * .7, s * .25, .2, PI - .2, 7), "ak", 1.3, true, .4); } },
    dag(c, t, G) { const q = Math.ceil(W / 95); for (let i = 0; i <= q; i++) { const a = i * 95 - 20, h = 62 + 48 * nk(i, 51), b = H - 12; c([[a - h * .95, b], [a - h * .3, b - h * .7], [a, b - h], [a + h * .35, b - h * .62], [a + h * .95, b]], i % 2 ? "mavi" : "ak", 2.5, false, .04 * i); c([[a - h * .3, b - h * .7], [a - h * .12, b - h * .58], [a, b - h * .72], [a + h * .14, b - h * .56], [a + h * .33, b - h * .64]], "ak", 1.8, false, .35); } c([[0, H - 10], [W / 2, H - 15], [W, H - 10]], "sari", 2, true, .1); },
    sualti(c, t, G) { for (let i = 0; i < W / 26; i++) { const a = i * 26 + 10 * nk(i, 61), h = 40 + 80 * nk(i, 62); c(dag(7, 0).map(k => [a + (3 + k * 1.4) * Math.sin(k * .9 + t * 1.2 + i), H - k * h / 6]), i % 4 ? "mavi" : "kizil", 2.3, true, .3 * nk(i, 63)); } for (let i = 0; i < W / 70; i++) { const a = (i + .3) * 70, s = 10 + 9 * nk(i, 64); c([...cember(a, H - 5, s, s * .8, PI, 2 * PI, 9)], "ak", 2.1, true, .3); c(cember(a + 24, H - 7, 5, 4, 0, 2 * PI, 7), "sari", 2, true, .4); } },
    cit(c, t, G) { for (let i = 0; i < W / 30 + 1; i++) { const a = i * 30, b = G + 30 + 3 * nk(i, 71); c([[a, H], [a, b], [a + 7, b - 11], [a + 14, b], [a + 14, H]], "ak", 2.2, false, .015 * i); } for (const k of [52, 86]) c([[0, G + k], [W, G + k + 2]], "ak", 2, false, .1); for (let i = 0; i < W / 40; i++) { const a = i * 40 + 20, y = 4 * Math.sin(t * 1.2 + i), b = G + 4 - 18 * nk(i, 72); c([[a, G + 30], [a + y, b]], "sari", 1.9, false, .3); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) c([[a + y * (1 - k * .15), b + k * 7], [a + y + s * 7, b - 6 + k * 7]], "sari", 1.8, false, .4); } },
    kiyi(c, t, G) { c(dag(9, 0).map(i => [W * i / 8, G + 50 - 7 * Math.sin(i)]), "sari", 2.6, true, 0); for (let k = 0; k < 2; k++) c(dag(Math.ceil(W / 22) + 1, 0).map(i => [i * 22, G + 12 + k * 17 + 5 * Math.sin(i * .8 + t * 1.3 + k * 2)]), "mavi", 2.2, true, .1); for (let i = 0; i < W / 30; i++) { const a = nk(i, 81) * W, b = G + 62 + nk(i, 82) * (H - G - 66); c([[a, b], [a + 5, b + 1]], "sari", 1.7, false, .4); } c(yildizN(W * .2, H - 30, 14, .3), "kizil", 2.3, false, .4); for (const o of [0, 1]) c(dag(10, 0).map(k => { const u = k * .7, q = 11 * (1 - k / 11); return [W * .78 + Math.cos(u) * q, H - 32 + Math.sin(u) * q]; }), "ak", 2.1, true, .45); },
    ray(c, t, G) { const e = Math.min(W * .34, 300); c([[0, G], [W, G]], "mavi", 2, false, 0); for (const y of [-1, 1]) c([[cx + y * 6, G], [cx + y * e, H]], "ak", 2.8, false, .1); for (let i = 0; i < 9; i++) { const v = sar(i / 9 + t * .09, 1) ** 2, b = G + (H - G) * v, a = (6 + e * v) * 1.25; c([[cx - a, b], [cx + a, b]], "kizil", 1.6 + 3 * v, false, .2, yum(0, .04, v)); } for (let i = 0; i < W / 60; i++) { const a = i * 60 + 15; c([[a, G], [a, G - 32]], "ak", 1.9, false, .2); c([[a - 9, G - 27], [a + 9, G - 27]], "ak", 1.7, false, .3); } c(dag(Math.ceil(W / 30) + 1, 0).map(i => [i * 30 + 15, G - 27 + (i % 2 ? 5 : 0)]), "ak", 1.2, true, .35, .7); },
    cati(c, t, G) { const q = Math.ceil(W / 88); for (let i = 0; i < q; i++) { const a = i * W / q, e = W / q, b = G + 26 + 28 * nk(i, 91); c([[a, b + 20], [a + e / 2, b - 16], [a + e, b + 20]], "kizil", 2.7, false, .03 * i); c([[a + 5, b + 20], [a + 5, H]], "ak", 2, false, .1); c([[a + e - 5, b + 20], [a + e - 5, H]], "ak", 2, false, .1); const m = a + e * .5; c([[m - 9, b + 24], [m + 9, b + 24], [m + 9, b + 44], [m - 9, b + 44], [m - 9, b + 24]], "sari", 2, false, .3, .6 + .4 * Math.sin(t * .6 + i * 2)); if (i % 2) { c([[a + e * .72, b], [a + e * .72, b - 20], [a + e * .84, b - 20], [a + e * .84, b + 9]], "ak", 2, false, .2); for (let k = 0; k < 3; k++) { const u = sar(k / 3 + t * .12, 1); c(cember(a + e * .78 + 7 * Math.sin(t + k), b - 26 - 44 * u, 4 + 7 * u, 3 + 6 * u, 0, 2 * PI, 9), "mavi", 1.7, true, .4, yum(0, .15, u) * (1 - u)); } } } },
  };
  // Dünya ile şarkının öteki resimleri ayrı bir tuvalde, saniyede beş kez yenilenir. Telefonu yormaz.
  // --- Klip: iki tebeşir oyuncu sözü oynar. Görünüşleri şarkıdan gelir, her şarkıda başkadır. ---
  // Birim oyuncunun boyudur: ayak 0, yukarısı eksi, x baktığı yöne. Açılar derece: 0 aşağı, + baktığı yön.
  const S1 = (t, f, z = 0) => Math.sin(t * f + z), ADIM = t => ({ bA: [28 * S1(t, 6), 28 * S1(t, 6) - 22 * Math.max(0, S1(t, 6, 1.2))], bB: [-28 * S1(t, 6), -28 * S1(t, 6) - 22 * Math.max(0, S1(t, 6, 4.3))] });
  const DURUS = { kA: [14, 22], kB: [-14, -4], bA: [5, 3], bB: [-7, -5], lean: 0, bas: 0, y: 0, x: 0, rot: 0, goz: "acik", agiz: "gul", ters: 0 };
  const OYNA = {
    dur: t => ({ kA: [14 + 4 * S1(t, 1.6), 22], bas: 3 * S1(t, 1.2) }),
    yuru: t => ({ ...ADIM(t), kA: [-26 * S1(t, 6), -26 * S1(t, 6) + 22], kB: [26 * S1(t, 6), 26 * S1(t, 6) + 22], lean: 4, y: -.015 * Math.abs(S1(t, 6)) }),
    kos: t => ({ bA: [52 * S1(t, 10), 52 * S1(t, 10) - 50 * Math.max(0, S1(t, 10, 1.2))], bB: [-52 * S1(t, 10), -52 * S1(t, 10) - 50 * Math.max(0, S1(t, 10, 4.3))], kA: [-48 * S1(t, 10), -48 * S1(t, 10) + 80], kB: [48 * S1(t, 10), 48 * S1(t, 10) + 80], lean: 17, y: -.05 * Math.abs(S1(t, 10)), agiz: "o" }),
    dans: t => ({ kA: [120 + 40 * S1(t, 5), 165 + 30 * S1(t, 5)], kB: [-120 + 40 * S1(t, 5), -165 + 30 * S1(t, 5)], lean: 12 * S1(t, 2.5), bas: -9 * S1(t, 2.5), bA: [14 + 12 * S1(t, 5), 4], bB: [-16 + 10 * S1(t, 5), -6], y: -.03 * Math.abs(S1(t, 5)), goz: "mutlu" }),
    ikidans: (t, u, b) => ({ kA: [82, 96 + 8 * S1(t, 2.5)], kB: [b ? 62 : -40, b ? 100 : 60], lean: 7 * S1(t, 2.5), bA: [10 * S1(t, 2.5), 4], bB: [-10 * S1(t, 2.5), -4], x: .06 * S1(t, 1.25) * (b ? -1 : 1), goz: "mutlu" }),
    zipla: t => { const u = t * 1.5 % 1, y = 4 * u * (1 - u); return { y: -.3 * y, kA: [90 + 75 * y, 110 + 60 * y], kB: [-90 - 75 * y, -110 - 60 * y], bA: [20 * y + 6, -50 * y], bB: [-24 * y - 6, -80 * y], goz: "mutlu", agiz: "ac" }; },
    dus: t => ({ y: -.42 + .05 * S1(t, 2), rot: 155 + 20 * S1(t, 1.3), kA: [140 + 20 * S1(t, 7), 150], kB: [-130 + 20 * S1(t, 6), -160], bA: [30 + 16 * S1(t, 6), 10], bB: [-30 + 14 * S1(t, 7), -50], goz: "saskin", agiz: "o" }),
    uc: t => ({ y: -.34 + .05 * S1(t, 2), rot: 68 + 5 * S1(t, 1.6), kA: [172, 178], kB: [150 + 10 * S1(t, 3), 170], bA: [-4 + 6 * S1(t, 5), -10], bB: [-12 - 6 * S1(t, 5), -20], bas: -34, goz: "mutlu" }),
    otur: t => ({ y: .2, kA: [30, 62 + 4 * S1(t, 1.5)], kB: [-24, -8], bA: [98, 20], bB: [86, 8], lean: -6, bas: 4 * S1(t, 1) }),
    salin: t => ({ y: -.02, rot: 17 * S1(t, 1.9), kA: [150, 178], kB: [-150, -178], bA: [84, 30 + 24 * S1(t, 1.9, 1)], bB: [76, 20 + 24 * S1(t, 1.9, 1)], goz: "mutlu" }),
    uyu: t => ({ y: .2, rot: -86, kA: [150, 200], kB: [20, 30], bA: [18, -6], bB: [4, -8], bas: 4 * S1(t, 1), goz: "kapali", agiz: "duz" }),
    agla: t => ({ kA: [64, 158 + 4 * S1(t, 7)], kB: [52, 150 + 4 * S1(t, 7, 1)], lean: 12, bas: 18 + 3 * S1(t, 7), y: .008 * S1(t, 7), goz: "kapali", agiz: "uz" }),
    dusun: t => ({ kA: [52, 156], kB: [44, 84], bas: -7 + 3 * S1(t, .9), goz: "yukari", agiz: "duz" }),
    isaret: t => ({ kA: [96 + 5 * S1(t, 5), 94 + 7 * S1(t, 5)], kB: [-36, 30], lean: 5, agiz: "ac" }),
    sarki: t => ({ kA: [56, 148], kB: [-70 - 40 * S1(t, 2.2), -110 - 40 * S1(t, 2.2)], lean: 5 * S1(t, 2.2), bas: -10 + 5 * S1(t, 2.2), goz: "kapali", agiz: S1(t, 5) > -.2 ? "ac" : "gul" }),
    bagir: t => ({ kA: [92, 156], kB: [84, 148], lean: 11 + 2 * S1(t, 16), bas: -8, goz: "kapali", agiz: "ac" }),
    saril: t => ({ kA: [76, 100 + 3 * S1(t, 1.6)], kB: [62, 88], lean: 9, bas: 13 + 2 * S1(t, 1.3), goz: "kapali" }),
    op: (t, u) => ({ kA: [44, 70], kB: [-20, -50], lean: 7 + 7 * yum(0, .5, u), bas: 9, bB: [-8, -46 * yum(.3, .6, u)], goz: "kapali", agiz: "op" }),
    eltut: t => ({ kA: [52 + 14 * S1(t, 2.6), 62 + 18 * S1(t, 2.6)], kB: [-18, -6], ...ADIM(t * .45), bas: -3 }),
    tut: t => ({ kA: [66, 118 + 3 * S1(t, 2)], kB: [54, 108], bas: 12, goz: "mutlu" }),
    ver: (t, u, b) => ({ kA: [b ? 74 : 84, 88], kB: [b ? 64 : 70, 82], lean: b ? 2 : 7, goz: b ? "saskin" : "mutlu" }),
    kapi: (t, u) => ({ kA: [80 - 22 * yum(.2, .7, u), 88 - 30 * yum(.2, .7, u)], lean: -6 * yum(.2, .7, u), goz: "saskin" }),
    git: (t, u) => ({ ...OYNA.yuru(t), ters: 1, x: -.75 * u, bas: 10, agiz: "uz" }),
    gel: (t, u) => ({ ...OYNA.yuru(t), x: -.85 * (1 - yum(0, .8, u)), kA: [110 + 20 * S1(t, 7), 160 + 20 * S1(t, 7)], goz: "mutlu" }),
    bekle: t => ({ kA: [66, 112], kB: [-36, 34], bB: [-7, -5], bA: [14, 6 + 10 * Math.max(0, S1(t, 7))], bas: 14, agiz: "duz" }),
    sur: t => ({ y: -.03 + .008 * S1(t, 17), kA: [78 + 7 * S1(t, 2), 88], kB: [66 - 7 * S1(t, 2), 82], bA: [92, 60], bB: [88, 50], lean: -7, goz: "mutlu" }),
    yuz: t => ({ y: .18 + .03 * S1(t, 2.4), rot: 58, kA: [(t * 190) % 360, (t * 190) % 360 + 12], kB: [(t * 190 + 180) % 360, (t * 190 + 180) % 360 + 12], bA: [14 * S1(t, 8), 12 * S1(t, 8)], bB: [-14 * S1(t, 8), -12 * S1(t, 8)], bas: -46, agiz: "o" }),
    bat: (t, u) => ({ y: -.05 + .28 * u, kA: [165 + 14 * S1(t, 3), 176], kB: [-150 + 14 * S1(t, 2.6), -170], bA: [10 + 10 * S1(t, 3), -8], bB: [-10 - 10 * S1(t, 3), -24], bas: -14, goz: "kapali", agiz: "o" }),
    tirman: (t, u) => ({ y: -.08 - .22 * u, kA: [140 + 24 * S1(t, 4), 172], kB: [140 - 24 * S1(t, 4), 172], bA: [44 + 24 * S1(t, 4), -16], bB: [44 - 24 * S1(t, 4), -16], bas: -18, goz: "yukari" }),
    dovus: t => { const v = Math.max(0, S1(t, 7)), z = Math.max(0, -S1(t, 7)); return { kA: [60 + 34 * v, 150 - 58 * v], kB: [50 + 38 * z, 146 - 52 * z], bA: [26, 6], bB: [-28, -36], lean: 9 * v, y: -.015 * v, goz: "kizgin", agiz: "duz" }; },
    kir: t => ({ kA: [-34, -8], kB: [-50, -30], lean: -11, bas: 12 + 4 * S1(t, 2), goz: "yas", agiz: "uz" }),
    yan: t => ({ kA: [100 + 30 * S1(t, 9), 150], kB: [-100 + 30 * S1(t, 9), -150], bA: [26 * S1(t, 11), -20], bB: [-26 * S1(t, 11), -20], y: -.05 * Math.abs(S1(t, 11)), goz: "saskin", agiz: "ac" }),
    titre: t => ({ kA: [30, 128], kB: [20, 118], x: .009 * S1(t, 26), lean: 7, bas: 11, bA: [6, 2], bB: [4, 0], goz: "kapali", agiz: "dalga" }),
    parla: t => ({ kA: [128 + 6 * S1(t, 1.6), 136], kB: [-128 - 6 * S1(t, 1.6), -136], bA: [12, 10], bB: [-14, -12], bas: -12, y: -.05 + .02 * S1(t, 1.6), goz: "kapali" }),
    kork: t => ({ kA: [72, 166], kB: [58, 158], x: -.1 + .007 * S1(t, 24), lean: -13, bA: [16, -18], bB: [-4, -32], y: .035, goz: "saskin", agiz: "dalga" }),
    sasir: t => ({ kA: [44, 126 + 5 * S1(t, 2.4)], kB: [-44, -126 - 5 * S1(t, 2.4)], bas: 10 * S1(t, 1.3), goz: "yukari", agiz: "duz" }),
    hayir: t => ({ kA: [74 + 12 * S1(t, 8), 158 + 24 * S1(t, 8)], kB: [-18, 10], bas: 12 * S1(t, 9), goz: "kizgin", agiz: "uz" }),
    evet: t => ({ kA: [70, 160 - 6 * S1(t, 5)], kB: [-36, 30], bas: 9 * S1(t, 6), goz: "mutlu" }),
    gul: t => ({ kA: [36, 90], kB: [28, 82], lean: -8 + 4 * S1(t, 12), bas: -12 + 3 * S1(t, 12), y: -.01 * Math.abs(S1(t, 12)), goz: "mutlu", agiz: "ac" }),
    sakla: (t, u) => ({ y: .14 - .05 * S1(t, 1.3), kA: [60, 140], kB: [50, 140], bA: [64, -40], bB: [50, -50], lean: 10, bas: -6, goz: "saskin", agiz: "duz" }),
    bak: t => ({ kA: [102, 190 + 3 * S1(t, 2)], kB: [-34, 32], lean: 8, bas: 5 * S1(t, 1.1), agiz: "duz" }),
    duy: t => ({ kA: [70, 166], kB: [-60, -164], bas: 9 * S1(t, 3), lean: 3 * S1(t, 3), goz: "kapali" }),
    dua: t => ({ y: .17, kA: [46, 138], kB: [40, 134], bA: [2, -88], bB: [-6, -92], bas: 14 + 2 * S1(t, 1), goz: "kapali", agiz: "duz" }),
    ic: t => ({ kA: [72, 142 + 14 * Math.max(0, S1(t, 1.6))], kB: [-30, 26], bas: -14 * Math.max(0, S1(t, 1.6)), lean: 4 * S1(t, 1.1) - 3, goz: "mutlu" }),
    konus: t => ({ kA: [44 + 16 * S1(t, 4), 102 + 26 * S1(t, 4)], kB: [-26, 18 + 12 * S1(t, 3)], bas: 4 * S1(t, 4), agiz: S1(t, 9) > 0 ? "ac" : "duz" }),
    don: t => ({ kA: [88, 94], kB: [-88, -94], ters: S1(t, 5) < 0 ? 1 : 0, dar: Math.max(.16, Math.abs(S1(t, 5))), bA: [7, 2], bB: [-9, -30], goz: "mutlu" }),
    kalabalik: t => ({ kA: [150 + 16 * S1(t, 4), 170], kB: [-150 + 16 * S1(t, 4), -170], y: -.02 * Math.abs(S1(t, 4)), goz: "mutlu", agiz: "ac" }),
    kucuk: t => ({ boy: .56, ...OYNA.zipla(t * .8) }),
    yalniz: t => ({ y: .2, kA: [54, 84], kB: [44, 78], bA: [124, 14], bB: [116, 6], lean: 13, bas: 20 + 2 * S1(t, .8), goz: "yas", agiz: "uz" }),
    oyna: t => ({ kA: [44 + 9 * S1(t, 6), 112], kB: [-44 - 9 * S1(t, 6, 3), -112], bas: -12, goz: "yukari" }),
    tasi: t => ({ ...OYNA.yuru(t * .9), kB: [-16, -8], lean: 9, kA: [60, 120] }),
    semsiye: t => ({ kA: [56, 152], kB: [-14, 6], ...ADIM(t * .5), bas: 2 * S1(t, 1) }),
    yat: t => ({ y: .2, rot: 88, kA: [-16, -24], kB: [24, 30], bA: [8, 4], bB: [-6, -4], goz: "carpi", agiz: "duz" }),
    yara: t => ({ kA: [56, 170], kB: [-10, 0], lean: 7, bas: 14 + 3 * S1(t, 1.4), bB: [-10, -36], goz: "yas", agiz: "uz" }),
    delir: t => ({ kA: [96, 190 + 9 * S1(t, 13)], kB: [-96, -190 + 9 * S1(t, 13)], bas: 11 * S1(t, 5), lean: 6 * S1(t, 4), goz: "sarmal", agiz: "dalga" }),
    guc: t => ({ kA: [148 + 5 * S1(t, 9), 178], kB: [-148 - 5 * S1(t, 9), -178], bA: [20, 4], bB: [-22, -6], y: .02, goz: "kizgin", agiz: "duz" }),
    uzan: t => ({ kA: [146 + 6 * S1(t, 3), 158], kB: [126 + 6 * S1(t, 3, 1), 150], lean: 10, bas: -16, bB: [-12, -40], y: -.03 - .02 * S1(t, 3), goz: "yukari", agiz: "o" }),
    dokun: (t, u) => ({ kA: [60 + 30 * yum(0, .5, u), 90], kB: [-18, -6], lean: 8 * yum(0, .5, u), agiz: "gul" }),
    ruya: t => ({ y: .2, kA: [24, 50], kB: [-28, -10], bA: [96, 16], bB: [84, 6], lean: -12, bas: 20 + 3 * S1(t, .9), goz: "kapali" }),
    yurek: t => ({ kA: [44, 132], kB: [32, 120], bas: 9 + 3 * S1(t, 1.1), lean: 2 * S1(t, 1.1), goz: "kapali" }),
    cicek: (t, u, b) => b ? { kA: [50, 150], kB: [40, 144], bas: 8 + 4 * S1(t, 2), goz: "mutlu" } : { y: .17, kA: [104, 112], kB: [-28, -4], bA: [86, -4], bB: [-4, -88], bas: -14, goz: "mutlu" },
    balon: t => ({ kA: [160 + 6 * S1(t, 1.7), 174], kB: [-20 + 9 * S1(t, 1.7), -12], y: -.1 - .05 * S1(t, 1.3), bA: [8 * S1(t, 2), -8], bB: [-10 * S1(t, 2), -26], bas: -14, goz: "yukari" }),
    foto: t => ({ kA: [58, 126], kB: [48, 116], bas: 20, goz: S1(t, 1) > .4 ? "kapali" : "acik" }),
    yaz: t => ({ kA: [58 + 4 * S1(t, 9), 100 + 9 * S1(t, 9)], kB: [44, 92], bas: 19, agiz: "duz" }),
    it: (t, u, b) => b ? { lean: -14, kA: [110, 150], kB: [-60, -90], bas: -8, x: -.12 * u, goz: "saskin", agiz: "o", bA: [20, 6], bB: [-26, -30] } : { lean: 19, kA: [82, 90], kB: [74, 84], bA: [22, 2], bB: [-40, -44], x: .1 * u + .01 * S1(t, 12), goz: "kizgin" },
    cek: (t, u, b) => ({ lean: -19 + 4 * S1(t, 4, b * 3), kA: [66, 84], kB: [58, 78], bA: [34, 14], bB: [6, -14], x: .03 * S1(t, 4) * (b ? -1 : 1), goz: "kizgin", agiz: "duz" }),
    yemek: t => ({ kA: [60, 136 + 16 * S1(t, 3)], kB: [44, 92], bas: 6, goz: "mutlu", agiz: S1(t, 6) > 0 ? "ac" : "gul" }),
    dolas: t => ({ ...OYNA.yuru(t), bas: 24 * S1(t, 1.6), kA: [98, 184], agiz: "duz" }),
    ayna: t => ({ kA: [60 + 7 * S1(t, 2), 172], kB: [-36, 30], lean: 5, bas: 4 * S1(t, 2) }),
  };
  // Tekrar eden hareketler şarkının vuruşuna oturur: [kendi hızı, bir turun vuruş sayısı].
  const TEMPO = { yuru: [6, 2], kos: [10, 2], dans: [5, 2], ikidans: [2.5, 4], zipla: [9.42, 2], kucuk: [7.54, 2], salin: [1.9, 4], sarki: [2.2, 4], eltut: [2.7, 4], git: [6, 2], gel: [6, 2], tasi: [5.4, 2], dolas: [6, 2], semsiye: [3, 4], duy: [3, 2], don: [5, 4], kalabalik: [4, 2], oyna: [6, 2], guc: [9, 2], evet: [5, 2], gul: [12, 1], bagir: [16, 1], tirman: [4, 2], yuz: [8, 2], dovus: [7, 2], cek: [4, 2], konus: [4, 2], yan: [11, 2] };
  const UZAK = { yuz: .5, bat: .5, bekle: .96, yemek: .86, ayna: 1, yaz: 1.05, kork: 1.06, kapi: .98, foto: .66, uzan: .8, tut: .74, konus: .8, dusun: .74, ruya: .66, semsiye: .32, sur: .27, evet: 1.05, hayir: 1.05, uyu: 1.5, yat: 1.5, kos: 1.15, gel: .7, dans: .9, saril: .2, op: .34, eltut: .5, ikidans: .36, dokun: .6, ver: .66, cicek: .68, it: .5, cek: .95, kir: .9, git: .8 };
  const SACLAR = 8, SAPKALAR = 7, KIYAFET = 5, RENK3 = ["kizil", "sari", "mavi", "ak"];
  function gorunusKur(metin) {
    let n = [...metin].reduce((a, h) => (a * 31 + h.codePointAt(0)) % 999983, 17);
    const al = k => { n = (n * 7621 + 1) % 999983; return n % k; };
    const a = { sac: [0, 3, 5, 6][al(4)], sapka: al(SAPKALAR), ust: [0, 2, 3, 4][al(4)], r1: RENK3[al(3)], sacR: RENK3[al(4)], alt: al(2) };
    const b = { sac: [1, 2, 4, 7][al(4)], sapka: al(SAPKALAR), ust: [1, 1, 3, 4, 0][al(5)], sacR: RENK3[al(4)], alt: 0 };
    b.r1 = RENK3.filter(r => r !== a.r1)[al(2)];
    if (b.sapka === a.sapka) b.sapka = (b.sapka + 3) % SAPKALAR;
    a.r2 = RENK3.find(r => r !== a.r1 && r !== b.r1); b.r2 = a.r1;
    return [a, b];
  }
  const karisim = (a, b, k) => { const c = {}; for (const i of Object.keys({ ...a, ...b })) c[i] = Array.isArray(a[i]) ? a[i].map((v, j) => v + (b[i][j] - v) * k) : typeof (a[i] ?? b[i]) === "number" ? (a[i] ?? (i === "boy" || i === "dar" ? 1 : 0)) + ((b[i] ?? (i === "boy" || i === "dar" ? 1 : 0)) - (a[i] ?? (i === "boy" || i === "dar" ? 1 : 0))) * k : k < .5 ? a[i] : b[i]; return c; };
  const uc2 = (p, o, l) => { const a = o * PI / 180; return [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l]; };
  // c(noktalar, renk, kalınlık, kıvrık, ışık) çizer, c.dolu(noktalar, renk, tarama) içini boyar. Elin ve başın yerini döndürür.
  function kisi(c0, v, g) {
    if (g.araba) return araba(c0, v, g);
    const o = v.rot * PI / 180, kal = [0, -.36], git = p => { const a = p[0] * (v.dar || 1), b = p[1] - kal[1]; return [v.x + (a * Math.cos(o) - b * Math.sin(o)), kal[1] + v.y + a * Math.sin(o) + b * Math.cos(o)]; };
    const c = (n, r, w, e, i = 1) => c0(n.map(git), r, w, e, i), dolu = (n, r, t) => c0.dolu(n.map(git), r, t);
    const le = v.lean * PI / 180, gv = p => [kal[0] + p[0] * Math.cos(-le) - p[1] * Math.sin(-le), kal[1] + p[0] * Math.sin(-le) + p[1] * Math.cos(-le)];
    const omuz = gv([0, -.27]), hb = (v.lean + v.bas) * PI / 180, bs = p => { const a = gv([0, -.42]); return [a[0] + p[0] * Math.cos(hb) - p[1] * Math.sin(hb), a[1] + p[0] * Math.sin(hb) + p[1] * Math.cos(hb)]; };
    const kol = (k, y) => { const s = gv([y * .07, -.255]), e = uc2(s, k[0], .145), h = uc2(e, k[1], .14); return [s, e, h]; }, A = kol(v.kA, 1), B = kol(v.kB, -1);
    const bacak = (k, y) => { const s = gv([y * .045, .01]), d = uc2(s, k[0], .18), f = uc2(d, k[1], .175), a = (k[1] + 90) * PI / 180; return [s, d, f, [f[0] + Math.sin(a) * .07, f[1] + Math.cos(a) * .07]]; }, L = bacak(v.bA, 1), K = bacak(v.bB, -1);
    const sac = g.sacR, q = .15, uzuv = g.maymun || "ak";
    if (g.maymun) { const n = [], s = .05 * S1(zaman, 2.4); for (let i = 0; i <= 16; i++) { const o = .9 + i * .3, r1 = .2 - i * .0095; n.push([-.3 + Math.cos(o) * r1 * 1.1 + s * i / 16, -.02 - Math.sin(o) * r1 - i * .006]); } c([[-.05, .02], [-.16, .07], ...n.slice(1).reverse().slice(0, 1), ...n.reverse()].map(gv), g.maymun, 4, true); }
    g.arka?.(c, dolu, bs, gv, v);
    c(B, uzuv, g.maymun ? 4.4 : 2.6, true); c(cember(...B[2], .02, .022, 0, 2 * PI, 6), "ak", 2, true);
    c(K.slice(0, 3), g.maymun || (g.alt ? g.r2 : "ak"), g.maymun ? 4.6 : 3, false); c(K.slice(2), g.maymun || g.r2, 3.8, false); c(L.slice(0, 3), g.maymun || (g.alt ? g.r2 : "ak"), g.maymun ? 4.6 : 3, false); c(L.slice(2), g.maymun || g.r2, 3.8, false);
    // Arkada kalan saç baştan önce çizilir.
    if (g.sac === 1) { const n = [[-.13, -.1], [-.2, .06], [-.19, .26], [-.1, .3], [.02, .27], [.1, .3], [.15, .22], [.17, .04], [.13, -.1]].map(bs); dolu(n, sac, 1); c(egri(n), sac, 2.2, false); }
    if (g.sac === 4) { const k = .03 * S1(zaman, 5), n = [[-.12, -.08], [-.24, -.1], [-.3 + k, .06], [-.26 + k, .24], [-.2 + k, .1], [-.12, 0]].map(bs); dolu(n, sac, 1); c(n, sac, 2.2, true); }
    if (g.sac === 7) for (const y of [-1, 1]) { const n = []; for (let i = 0; i <= 12; i++) n.push([y * (.13 + .03 * Math.sin(i * 1.4) + i * .003), .02 + i * .022]); c(n.map(bs), sac, 2.6, true); c([[y * .15, .28], [y * .19, .34]].map(bs), g.r1, 2.6, false); }
    const et = g.ust === 1 ? [[-.085, -.28], [.085, -.28], [.075, -.13], [.2, .13], [.1, .155], [0, .135], [-.1, .155], [-.2, .13], [-.075, -.13], [-.085, -.28]] : g.ust === 2 ? [[-.1, -.28], [.1, -.28], [.115, .05], [-.115, .05], [-.1, -.28]] : [[-.095, -.28], [.095, -.28], [.1, .02], [-.1, .02], [-.095, -.28]], gn = (g.baba ? egri([[-.09, -.29], [.09, -.29], [.16, -.2], [.21, -.08], [.2, .03], [.11, .09], [-.1, .09], [-.18, .03], [-.18, -.1], [-.14, -.22], [-.09, -.29]]) : et).map(gv);
    dolu(gn, g.r1, 2); c(gn, g.r1, 2.8, g.ust === 1);
    if (g.maymun) { const n = cember(.02, -.12, .06, .095, 0, 2 * PI, 14).map(gv); dolu(n, "ak", 0); c(n, "ak", 2, true); }
    if (g.baba) { c([[-.18, .03], [.01, .055], [.2, .03]].map(gv), "sari", 3.2, true); for (const y of [-1, 1]) c([[0, -.28], [y * .055, -.215], [y * .09, -.285]].map(gv), "ak", 2.2, false); for (const b of [-.17, -.1, -.03]) c([[.03, b], [.034, b + .006]].map(gv), "ak", 3.4, false); }
    if (g.zincir) { c([[-.06, -.28], [-.02, -.17], [.03, -.17], [.07, -.28]].map(gv), "sari", 2.8, true); c(cember(.005, -.145, .022, .022, 0, 2 * PI, 7).map(gv), "sari", 2.4, true); }
    if (g.papyon) { const n = [[0, -.265], [-.05, -.29], [-.05, -.235], [0, -.265], [.05, -.29], [.05, -.235], [0, -.265]].map(gv); dolu(n, g.papyon, 2); c(n, g.papyon, 2.6, false); }
    if (g.ust === 2) { c([[0, -.27], [0, .05]].map(gv), "ak", 1.7, false); c([[-.05, -.28], [0, -.17], [.05, -.28]].map(gv), "ak", 1.9, false); }
    if (g.ust === 3) for (const b of [-.19, -.1, -.01]) c([[-.095, b], [.095, b]].map(gv), g.r2, 2.4, false);
    if (g.ust === 4) c(yildizN(0, -.13, .05).map(gv), g.r2, 1.8, false);
    if (g.ust === 1) c([[-.08, -.12], [.08, -.12]].map(gv), g.r2, 2.4, false);
    // Baş
    if (g.maymun) for (const y of [-1, 1]) { const n = cember(y * .165, .0, .06, .065, 0, 2 * PI, 12).map(bs); dolu(n, g.maymun, 2); c(n, g.maymun, 2.6, true); c(cember(y * .165, .0, .028, .032, 0, 2 * PI, 8).map(bs), "ak", 1.8, true); }
    const ys = (g.baba ? egri([[-.12, -.1], [-.02, -.155], [.09, -.12], [.14, -.02], [.18, .07], [.15, .145], [.05, .175], [-.07, .165], [-.155, .11], [-.15, 0], [-.12, -.1]]) : cember(0, 0, q, q * 1.02, 0, 2 * PI, 20)).map(bs); dolu(ys, g.maymun || "ak", g.maymun ? 2 : 0); c(ys, uzuv, 2.7, true);
    if (g.maymun) { const n = [[.03, -.085], [.075, -.1], [.125, -.07], [.13, -.01], [.14, .05], [.1, .115], [.03, .13], [-.045, .11], [-.08, .05], [-.07, -.01], [-.065, -.07], [-.015, -.1], [.03, -.085]].map(bs); dolu(egri(n), "ak", 0); c(n, "ak", 2, true); for (const y of [-.012, .012]) c([[.03 + y, .024], [.031 + y, .029]].map(bs), "ak", 2.2, false); c([[-.03, -.145], [-.01, -.2], [.015, -.155], [.045, -.195], [.05, -.145]].map(bs), g.maymun, 2.6, true); }
    const gz = .03, kirp = (zaman * .31 + g.sac) % 1 > .96 && v.goz === "acik" ? "kapali" : v.goz;
    for (const y of [-1, 1]) {
      const a = gz + y * .05;
      if (kirp === "kapali" || kirp === "mutlu") { const s = kirp === "mutlu" ? -1 : 1; c([[a - .022, -.01], [a, -.01 + s * .018], [a + .022, -.01]].map(bs), "ak", 2, true); }
      else if (kirp === "carpi") { c([[a - .02, -.03], [a + .02, .01]].map(bs), "ak", 1.9, false); c([[a + .02, -.03], [a - .02, .01]].map(bs), "ak", 1.9, false); }
      else if (kirp === "sarmal") c(Array.from({ length: 12 }, (_, i) => [a + Math.cos(i * .9 + zaman * 4) * i * .0026, -.01 + Math.sin(i * .9 + zaman * 4) * i * .0026]).map(bs), "ak", 1.5, true);
      else { const b = kirp === "yukari" ? -.03 : -.01, s = kirp === "saskin" ? .026 : .011; c(cember(a, b, s, s * 1.25, 0, 2 * PI, 7).map(bs), "ak", kirp === "saskin" ? 1.7 : 2.6, true); if (kirp === "kizgin") c([[a - y * .024, -.04], [a + y * .026, -.058]].map(bs), "ak", 1.8, false); if (kirp === "yas") { c([[a - y * .024, -.055], [a + y * .026, -.04]].map(bs), "ak", 1.6, false); } }
    }
    const a = gz, m = { gul: [[a - .035, .05], [a, .072], [a + .038, .048]], uz: [[a - .032, .075], [a, .055], [a + .034, .075]], duz: [[a - .025, .062], [a + .028, .06]], dalga: [[a - .04, .062], [a - .018, .052], [a, .064], [a + .02, .052], [a + .04, .062]] }[v.agiz];
    const bk = g.baba ? p => bs([a + .01 + (p[0] - a) * 1.9, .105 + (p[1] - .066) * 1.5]) : bs; if (m) c(m.map(bk), "kizil", 2, true); else { const [e, b] = v.agiz === "ac" ? [.03, .03] : v.agiz === "o" ? [.017, .022] : [.012, .012], n = cember(a + (v.agiz === "op" ? .05 : 0), .066, e, b, 0, 2 * PI, 9).map(bk); if (v.agiz === "ac") dolu(n, "kizil", 0); c(n, "kizil", 1.9, true); }
    for (const y of [-1, 1]) c([[a + y * .078 - .012, .035], [a + y * .078 + .012, .031]].map(bs), "kizil", 1.4, false, .7);
    if (g.gozluk) { for (const y of [-1, 1]) { const a = gz + y * .055, n = [[a - .046, -.045], [a + .046, -.045], [a + .038, .012], [a - .034, .012], [a - .046, -.045]].map(bs); dolu(n, g.gozluk, 2); c(n, g.gozluk, 2.5, false); } c([[gz - .02, -.035], [gz + .02, -.035]].map(bs), g.gozluk, 2.4, false); }
    if (g.baba) {
      // Yuvarlak gözlük, pala bıyık, tepesi açık saç.
      for (const y of [-1, 1]) c(cember(gz + y * .055, -.012, .05, .05, 0, 2 * PI, 16).map(bs), "ak", 2.4, true); c([[gz - .005, -.015], [gz + .005, -.015]].map(bs), "ak", 2.4, false); c([[gz - .105, -.02], [-.13, -.035]].map(bs), "ak", 2, false);
      for (const y of [-1, 1]) { const n = egri([[gz + .012, .05], [gz + .012 + y * .04, .04], [gz + .012 + y * .085, .062], [gz + .012 + y * .1, .04], [gz + .012 + y * .08, .085], [gz + .012 + y * .035, .078], [gz + .012, .05]]).map(bs); dolu(n, g.sacR, 2); c(n, g.sacR, 2.2, false); }
      for (const [e, f] of [[-.14, -.06], [-.155, -.015], [-.15, .035]]) { const n = cember(e, f, .032, .032, 0, 2 * PI, 8).map(bs); dolu(n, g.sacR, 2); c(n, g.sacR, 2, true); }
      for (let i = 0; i < 3; i++) c([[-.03 + i * .03, -.15], [-.05 + i * .035 + .008 * S1(zaman, 4, i), -.215]].map(bs), g.sacR, 2, true);
    }
    // Saç
    const tepe = (n, e = true) => { const k = n.map(bs); dolu(k, sac, 1); c(k, sac, 2.3, e); };
    if (g.sac === 0) tepe([[-.15, -.02], [-.17, -.13], [-.11, -.12], [-.1, -.21], [-.03, -.15], [.02, -.23], [.06, -.15], [.13, -.19], [.13, -.1], [.15, -.05], [.06, -.085], [-.06, -.075], [-.15, -.02]], false);
    if (g.sac === 1 || g.sac === 4 || g.sac === 7) tepe([[-.15, .02], [-.16, -.1], [-.06, -.17], [.07, -.165], [.15, -.08], [.155, .02], [.1, -.06], [0, -.095], [-.09, -.055], [-.15, .02]]);
    if (g.sac === 2) { tepe([[-.15, .02], [-.15, -.1], [-.05, -.165], [.08, -.16], [.15, -.04], [.05, -.1], [-.08, -.07], [-.15, .02]]); tepe(cember(-.02, -.22, .07, .065, 0, 2 * PI, 12)); }
    if (g.sac === 3) for (let i = 0; i < 9; i++) { const o2 = PI * (.93 + i * .143), k = cember(Math.cos(o2) * .15, Math.sin(o2) * .15 - .01, .052, .05, 0, 2 * PI, 8).map(bs); dolu(k, sac, 0); c(k, sac, 2, true); }
    if (g.sac === 5) tepe([[-.15, .03], [-.17, -.08], [-.08, -.18], [.08, -.18], [.17, -.08], [.15, -.02], [.04, -.05], [-.05, -.11], [-.1, -.03], [-.15, .03]]);
    if (g.sac === 6) tepe([[-.13, -.08], [-.1, -.17], [-.07, -.14], [-.05, -.26], [0, -.17], [.03, -.27], [.06, -.16], [.11, -.2], [.1, -.11], [-.13, -.08]], false);
    const sr = g.r2;
    if (g.sapka === 1) { const n = [[-.16, -.06], [-.16, -.16], [-.05, -.245], [.08, -.235], [.165, -.14], [.16, -.06], [-.16, -.06]].map(bs); dolu(n, sr, 1); c(n, sr, 2.4, true); c([[-.165, -.065], [.165, -.065]].map(bs), sr, 3, false); const p = cember(0, -.27, .035, .035, 0, 2 * PI, 8).map(bs); dolu(p, sr, 0); c(p, "ak", 2, true); }
    if (g.sapka === 2) { const n = [[-.26, -.09], [-.12, -.12], [-.1, -.25], [0, -.215], [.1, -.25], [.13, -.12], [.27, -.1], [.1, -.075], [-.1, -.07], [-.26, -.09]].map(bs); dolu(n, sr, 1); c(n, sr, 2.4, true); }
    if (g.sapka === 3) { c(cember(0, 0, .175, .18, PI, 2 * PI, 12).map(bs), sr, 3, true); for (const y of [-1, 1]) { const n = cember(y * .165, .01, .035, .055, 0, 2 * PI, 9).map(bs); dolu(n, sr, 1); c(n, sr, 2.2, true); } }
    if (g.sapka === 4) for (let i = 0; i < 5; i++) { const k = [-.13 + i * .065, -.115 - .05 * Math.sin((i + .5) / 5 * PI)]; for (let j = 0; j < 4; j++) c(cember(k[0] + Math.cos(j * PI / 2) * .018, k[1] + Math.sin(j * PI / 2) * .018, .014, .014, 0, 2 * PI, 5).map(bs), [sr, "ak", "sari"][i % 3], 1.5, true); }
    if (g.sapka === 5) { const n = [[-.155, -.07], [-.13, -.19], [0, -.225], [.13, -.18], [.155, -.08], [.27, -.065], [.155, -.06], [-.155, -.07]].map(bs); dolu(n, sr, 1); c(n, sr, 2.3, true); }
    if (g.sapka === 6) { const n = [[-.1, .135], [-.02, .165], [.1, .14], [.12, .185], [0, .215], [-.12, .18], [-.1, .135]].map(bs); dolu(n, sr, 1); c(n, sr, 2.3, true); const k = .03 * S1(zaman, 4); c([[-.09, .18], [-.2, .2 + k], [-.27, .25 - k]].map(bs), sr, 3, true); }
    g.giysi?.(c, dolu, bs, gv, v);
    c(A, "ak", 2.7, true); const el = cember(...A[2], .022, .024, 0, 2 * PI, 7); dolu(el, "ak", 0); c(el, "ak", 2, true);
    return { eA: git(A[2]), eB: git(B[2]), bas: git(bs([0, 0])), agiz: git(bs([.06, .06])), goz: [git(bs([-.03, .01])), git(bs([.09, .01]))], omuz: git(omuz) };
  }
  // Oyuncunun elindekiler ve çevresinde olanlar. c aynı birimde çizer, nesne(x, y, boy) şarkının kendi resmidir, k: oyuncunun yerleri, b: ikinci oyuncu mu.
  const daireN = (a, b, q, q2 = q, n = 14) => cember(a, b, q, q2, 0, 2 * PI, n), kut = (a, b, e, h) => [[a, b], [a + e, b], [a + e, b + h], [a, b + h], [a, b]];
  const isinlar = (c, a, b, i, d, n, t, r = "sari") => { for (let j = 0; j < n; j++) { const o = j / n * 2 * PI + t * .3, u = .85 + .15 * S1(t, 6, j * 2); c([[a + Math.cos(o) * i, b + Math.sin(o) * i], [a + Math.cos(o) * d * u, b + Math.sin(o) * d * u]], j % 2 ? "ak" : r, 2.2, false); } };
  const balonN = (c, a, b, e, h, r = "ak") => { const n = bulutN(0, 0, 1).map(m => [a + m[0] * e, b + (m[1] + .28) * h]); c.dolu(egri(n), r, 0); c(n, r, 2.3, true); };
  const nota = (c, a, b, s, r) => { c(daireN(a, b, s, s * .75, 8), r, 2.4, true); c([[a + s, b], [a + s, b - s * 4], [a + s * 2.6, b - s * 2.8]], r, 2, false); };
  const AKSESUAR = {
    yuru(c, k, t) { for (let i = 0; i < 2; i++) { const u = sar(t * 1.3 + i * .5, 1); c(daireN(-.12 - .2 * u, -.02 - .05 * u, .02 + .02 * u, .015 + .02 * u, 7), "ak", 1.5, true, 1 - u); } },
    kos(c, k, t) { for (let i = 0; i < 4; i++) { const u = sar(t * 2.2 + i * .27, 1); c([[-.25 - .4 * u, -.15 - i * .2], [-.45 - .5 * u, -.15 - i * .2]], i % 2 ? "ak" : "mavi", 2.2, false, 1 - u); } for (let i = 0; i < 3; i++) { const u = sar(t * 2 + i / 3, 1); c(daireN(-.15 - .3 * u, -.03 - .07 * u, .02 + .04 * u, .02 + .03 * u, 8), "ak", 1.7, true, 1 - u); } },
    dans(c, k, t) { for (let i = 0; i < 4; i++) { const u = sar(t * .6 + i / 4, 1), a = (i % 2 ? 1 : -1) * (.32 + .08 * S1(t, 2, i)); nota(c, a, -.3 - .7 * u, .025, RENK3[i % 3]); } },
    ikidans(c, k, t, u, b) { if (b) return; for (let i = 0; i < 6; i++) { const o = t * 1.2 + i * PI / 3; c(yildizN(.18 + Math.cos(o) * .55, -.06 + Math.sin(o) * .06, .03, t), i % 2 ? "sari" : "ak", 1.6, false); } },
    zipla(c, k, t) { const u = t * 1.5 % 1, y = 4 * u * (1 - u); c(daireN(0, 0, .17 - .07 * y, .02, 12), "ak", 1.6, true, .8); for (const a of [-1, 1]) c([[a * .2, -.06], [a * (.27 + .05 * y), -.14]], "sari", 2.1, false, 1 - y); },
    dus(c, k, t) { for (let i = 0; i < 7; i++) { const u = sar(t * 1.9 + i * .37, 1), a = -.36 + i * .12; c([[a, .1 - 1.2 * u], [a, -.1 - 1.2 * u]], i % 2 ? "ak" : "mavi", 2, false, 1 - Math.abs(u - .5) * 1.6); } },
    uc(c, k, t) { for (let i = 0; i < 5; i++) { const u = sar(t * 1.5 + i * .23, 1); c([[.3 - 1.1 * u, -.95 + i * .2], [.08 - 1.1 * u, -.93 + i * .2]], i % 2 ? "ak" : "mavi", 2, false, 1 - Math.abs(u - .5) * 1.7); } const n = [[k.omuz[0], k.omuz[1]], [k.omuz[0] - .22, k.omuz[1] - .1 + .03 * S1(t, 9)], [k.omuz[0] - .42, k.omuz[1] + .02 + .04 * S1(t, 9, 2)], [k.omuz[0] - .34, k.omuz[1] + .13], [k.omuz[0] - .04, k.omuz[1] + .08]]; c.dolu(n, "kizil", 1); c(n, "kizil", 2.4, true); },
    otur(c) { const n = [[-.24, -.16], [.26, -.16], [.24, 0], [-.22, 0], [-.24, -.16]]; c(n, "sari", 2.5, false); c([[-.24, -.09], [.25, -.09]], "sari", 1.6, false); },
    salin(c, k, t) { const o = .3 * S1(t, 1.9); for (const a of [-1, 1]) c([[a * .1 + o * .9, -1.45], [k[a > 0 ? "eA" : "eB"][0], k[a > 0 ? "eA" : "eB"][1]], [a * .15, -.34]], "sari", 2, false); c([[-.18, -.34], [.2, -.34]], "kizil", 3.4, false); },
    uyu(c, k, t) { for (let i = 0; i < 3; i++) { const u = sar(t * .4 + i / 3, 1), a = k.bas[0] + .1 + .22 * u, b = k.bas[1] - .15 - .4 * u, s = .035 + .045 * u; c([[a - s, b - s], [a + s, b - s], [a - s, b + s], [a + s, b + s]], "ak", 2.1, false, yum(0, .2, u) * yum(1, .8, u)); } const n = [[k.bas[0] - .2, k.bas[1] + .1], [k.bas[0] - .17, k.bas[1] + .17], [k.bas[0] + .16, k.bas[1] + .17], [k.bas[0] + .18, k.bas[1] + .1], [k.bas[0], k.bas[1] + .14], [k.bas[0] - .2, k.bas[1] + .1]]; c.dolu(n, "mavi", 1); c(n, "mavi", 2.3, true); },
    agla(c, k, t) { for (let i = 0; i < 6; i++) { const u = sar(t * 1.1 + i / 6, 1), y = i % 2 ? 1 : -1, a = k.bas[0] + .03 + y * (.08 + .2 * u), b = k.bas[1] + .04 - .12 * u + .75 * u * u; c([[a, b - .03], [a - .018, b + .012], [a, b + .03], [a + .018, b + .012], [a, b - .03]], "mavi", 2, true, yum(1, .8, u)); } c(daireN(.04, 0, .24 + .03 * S1(t, 1), .025, 14), "mavi", 2, true); },
    dusun(c, k, t, u, b, nesne) { const a = k.bas[0] + .34, q = k.bas[1] - .32 + .012 * S1(t, 1.5); for (let i = 0; i < 2; i++) c(daireN(k.bas[0] + .15 + i * .07, k.bas[1] - .12 - i * .055, .018 + i * .012), "ak", 2, true); balonN(c, a, q, .24, .24); nesne(a, q, .095); },
    isaret(c, k, t) { const [a, b] = k.eA; for (let i = -1; i < 2; i++) c([[a + .05, b + i * .035], [a + .11 + .02 * S1(t, 6), b + i * .075]], "sari", 2.2, false); },
    sarki(c, k, t) { const [a, b] = k.eA; c([[a, b + .04], [a, b - .03]], "sari", 3.6, false); const n = daireN(a, b - .055, .03); c.dolu(n, "ak", 0); c(n, "ak", 2.2, true); for (let i = 0; i < 4; i++) { const u = sar(t * .55 + i / 4, 1); nota(c, k.agiz[0] + .12 + .42 * u, k.agiz[1] - .04 - .35 * u + .05 * S1(t, 3, i), .026, RENK3[i % 3]); } },
    bagir(c, k, t) { for (let i = -2; i < 3; i++) { const o = i * .28, q = .16 + .05 * Math.abs(S1(t, 9, i)); c([[k.agiz[0] + Math.cos(o) * .12, k.agiz[1] + Math.sin(o) * .12], [k.agiz[0] + Math.cos(o) * (.14 + q), k.agiz[1] + Math.sin(o) * (.14 + q)]], i % 2 ? "sari" : "kizil", 2.7, false); } },
    saril(c, k, t, u, b) { if (b) return; for (let i = 0; i < 5; i++) { const u2 = sar(t * .4 + i / 5, 1); c(yildizN(.1 + .4 * (i / 2 - 1), -.75 - .5 * u2, .025 + .012 * (i % 2), t), i % 2 ? "sari" : "kizil", 1.7, false, 1 - u2); } },
    op(c, k, t, u, b) { if (!b && u > .3) isinlar(c, k.bas[0] + .17, k.bas[1] - .04, .2, .3, 9, t, "kizil"); },
    eltut(c, k, t, u, b) { if (!b) for (let i = -1; i < 2; i++) c([[k.eA[0] + i * .03, k.eA[1] - .05], [k.eA[0] + i * .06, k.eA[1] - .11]], "sari", 2, false); },
    tut(c, k, t, u, b, nesne) { nesne(k.eA[0] + .03, k.eA[1] - .07, .105); },
    ver(c, k, t, u, b, nesne) { if (b) return; const v = yum(.25, .7, u), a = .3 + .1 * v, q = -.5 - .05 * S1(v * PI, 1); c(kut(a - .07, q - .05, .14, .11), "kizil", 2.5, false); c.dolu(kut(a - .07, q - .05, .14, .11), "kizil", 1); c([[a, q - .05], [a, q + .06]], "sari", 2.4, false); c([[a, q - .05], [a - .05, q - .1], [a - .02, q - .11], [a, q - .05], [a + .05, q - .1], [a + .02, q - .11], [a, q - .05]], "sari", 2, true); },
    kapi(c, k, t, u) { const v = yum(.15, .7, u), a = .24; c(kut(a, -.98, .42, .98), "ak", 2.7, false); const e = .42 * (1 - .68 * v), n = [[a + .42, -.98], [a + .42 - e, -.98 + .07 * v], [a + .42 - e, .05 * v], [a + .42, 0], [a + .42, -.98]]; if (v > .1) for (let i = 0; i < 4; i++) c([[a + .03 + i * .07 * v, -.9 + i * .06], [a - .1 - .16 * v + i * .03, -.02]], "sari", 1.9, false, v * .7); c.dolu(n, "kizil", 1); c(n, "kizil", 2.6, false); c(daireN(a + .45 - e, -.46, .018), "sari", 2.4, true); },
    gel(c, k, t) { AKSESUAR.yuru(c, k, t); },
    git(c, k, t) { AKSESUAR.yuru(c, k, t); const n = kut(k.eB[0] - .07, k.eB[1] + .03, .15, .12); c.dolu(n, "sari", 1); c(n, "sari", 2.3, false); c([[k.eB[0] - .02, k.eB[1] + .03], [k.eB[0], k.eB[1] - .01], [k.eB[0] + .03, k.eB[1] + .03]], "sari", 2, true); },
    bekle(c, k, t) { const a = .48, b = -.86; c([[a, 0], [a, b + .15]], "ak", 2.8, false); const n = daireN(a, b, .16, .16, 20); c.dolu(n, "sari", 0); c(n, "sari", 2.7, true); for (let i = 0; i < 12; i++) { const o = i * PI / 6; c([[a + Math.cos(o) * .13, b + Math.sin(o) * .13], [a + Math.cos(o) * .145, b + Math.sin(o) * .145]], "ak", 1.5, false); } c([[a, b], [a + .1 * Math.sin(t * 1.6), b - .1 * Math.cos(t * 1.6)]], "ak", 2.3, false); c([[a, b], [a + .065 * Math.sin(t * .3), b - .065 * Math.cos(t * .3)]], "kizil", 2.7, false); },
    sur(c, k, t) { const y = .008 * S1(t, 17), n = [[-.46, -.12], [-.47, -.34], [-.3, -.4], [.2, -.4], [.34, -.38], [.56, -.31], [.6, -.12], [-.46, -.12]].map(m => [m[0], m[1] + y]); c.dolu(n, "kizil", 2); c(n, "kizil", 2.9, false); c([[.2, -.4 + y], [.13, -.62 + y]], "ak", 2.4, false); c(daireN(.22, -.47 + y, .055, .065), "ak", 2.2, true); for (const a of [-.27, .37]) { const w = daireN(a, -.09, .1, .1, 16); c.dolu(w, "ak", 0); c(w, "ak", 2.8, true); for (let i = 0; i < 3; i++) { const o = t * 9 + i * PI / 3; c([[a - Math.cos(o) * .075, -.09 - Math.sin(o) * .075], [a + Math.cos(o) * .075, -.09 + Math.sin(o) * .075]], "sari", 1.7, false); } } for (let i = 0; i < 4; i++) { const u = sar(t * 1.7 + i / 4, 1); c([[-.55 - .5 * u, -.1 - i * .09], [-.72 - .5 * u, -.1 - i * .09]], "mavi", 2.1, false, 1 - u); } c([[.6, -.24 + y], [.84, -.3], [.84, -.12], [.6, -.2 + y]], "sari", 1.8, false, .7); },
    yuz(c, k, t) { for (let j = 0; j < 3; j++) { const n = []; for (let i = 0; i < 17; i++) n.push([-.7 + i * .0875, -.2 + j * .085 + .022 * S1(t, 3, i * .9 + j)]); c(n, j % 2 ? "ak" : "mavi", 2.5, true); } for (let i = 0; i < 5; i++) { const u = sar(t * 1.6 + i / 5, 1); c([[.15 + .25 * u, -.3 - .35 * u + .5 * u * u], [.17 + .25 * u, -.27 - .35 * u + .5 * u * u]], "mavi", 2.3, false, 1 - u); } },
    bat(c, k, t) { for (let j = 0; j < 2; j++) { const n = []; for (let i = 0; i < 17; i++) n.push([-.75 + i * .094, -1.02 + j * .05 + .02 * S1(t, 2.4, i * .9 + j)]); c(n, j ? "ak" : "mavi", 2.5, true); } for (let i = 0; i < 8; i++) { const u = sar(t * .5 + i / 8, 1); c(daireN(k.agiz[0] + .09 * S1(t, 3, i) + (i % 3 - 1) * .14, k.agiz[1] - .05 - (k.agiz[1] + 1) * u, .012 + .022 * nk(i, 3), undefined, 8), "mavi", 1.9, true, 1 - u * .6); } },
    tirman(c, k, t) { for (const a of [.1, .34]) c([[a, .02], [a, -1.5]], "sari", 2.8, false); for (let i = 0; i < 11; i++) c([[.1, -.07 - i * .135], [.34, -.07 - i * .135]], "sari", 2.2, false); },
    dovus(c, k, t) { const v = S1(t, 7); if (Math.abs(v) > .5) { const a = k.eA[0] + .13, b = k.eA[1], n = []; for (let i = 0; i < 17; i++) { const o = i * PI / 8, q = i % 2 ? .05 : .115; n.push([a + Math.cos(o) * q, b + Math.sin(o) * q]); } c.dolu(n, "sari", 1); c(n, "kizil", 2.3, false); } },
    kir(c, k, t, u, b) { if (b) return; const v = yum(0, .35, u); let n = [[.43, .02]]; for (let i = 1; i < 11; i++) n.push([.43 + (i % 2 ? .05 : -.04), .02 - i * .135]); n = n.slice(0, 2 + Math.floor(9 * v)); c(n, "kizil", 3.2, false); c(n.map(m => [m[0] + .05 * v, m[1]]), "kizil", 2, false); for (let i = 0; i < 7; i++) { const a = (nk(i, 1) - .5) * .5 * v, q = -.9 * nk(i, 2) + .35 * v; c([[.45 + a, q], [.48 + a, q - .04], [.5 + a, q + .02], [.45 + a, q]], i % 2 ? "ak" : "sari", 1.9, false, v); } },
    yan(c, k, t) { for (let i = 0; i < 6; i++) { const a = -.34 + i * .135, h = .24 + .1 * S1(t, 9, i * 2), n = [[a - .065, 0], [a - .07, -h * .45], [a - .01, -h * .6], [a + .01 + .03 * S1(t, 8, i), -h], [a + .05, -h * .45], [a + .065, 0]]; c.dolu(n, i % 2 ? "sari" : "kizil", 1); c(n, i % 2 ? "sari" : "kizil", 2.5, true); } for (let i = 0; i < 5; i++) { const u = sar(t * .8 + i / 5, 1); c([[(i - 2) * .14 + .04 * S1(t, 4, i), -.3 - .8 * u], [(i - 2) * .14 + .04 * S1(t, 4, i), -.33 - .8 * u]], "sari", 2.6, false, 1 - u); } },
    titre(c, k, t) { for (const y of [-1, 1]) for (let i = 0; i < 3; i++) c([[y * (.2 + i * .05), -.75 + i * .03], [y * (.23 + i * .05), -.66], [y * (.2 + i * .05), -.57], [y * (.23 + i * .05), -.48]], "mavi", 2, true, .5 + .5 * S1(t, 20, i)); for (let i = 0; i < 3; i++) { const a = -.3 + i * .32, b = -1.08 + .05 * S1(t, 2, i); for (let j = 0; j < 3; j++) { const o = j * PI / 3 + t; c([[a - Math.cos(o) * .05, b - Math.sin(o) * .05], [a + Math.cos(o) * .05, b + Math.sin(o) * .05]], "ak", 1.8, false); } } },
    parla(c, k, t) { isinlar(c, 0, -.5, .58, .78, 18, t); },
    kork(c, k, t) { for (let i = 0; i < 3; i++) c([[k.bas[0] - .1 + i * .1, k.bas[1] - .22], [k.bas[0] - .13 + i * .13, k.bas[1] - .31]], "mavi", 2.4, false, .6 + .4 * S1(t, 12, i)); const n = [[.34, 0], [.33, -.5], [.4, -.78], [.52, -.86], [.64, -.78], [.72, -.5], [.72, 0], [.655, -.07], [.59, 0], [.53, -.07], [.46, 0], [.4, -.07], [.34, 0]].map(m => [m[0] + .025 * S1(t, 2.2), m[1] - .04 + .03 * S1(t, 1.8)]); c.dolu(n, "ak", 0); c(n, "ak", 2.5, true); for (const a of [.46, .59]) c(daireN(a + .025 * S1(t, 2.2), -.62 + .03 * S1(t, 1.8), .025, .038, 9), "mavi", 2.5, true); },
    sasir(c, k, t) { for (let i = 0; i < 3; i++) { const a = k.bas[0] + (i - 1) * .24, b = k.bas[1] - .32 - (i === 1 ? .08 : 0) + .02 * S1(t, 3, i), s = i === 1 ? .17 : .11; c([[-.3, -.4], [0, -.65], [.32, -.38], [.05, 0], [0, .25]].map(m => [a + m[0] * s, b + m[1] * s]), i === 1 ? "sari" : "mavi", 2.7, true); c([[a, b + .46 * s], [a + .004, b + .54 * s]], i === 1 ? "sari" : "mavi", 3, false); } },
    hayir(c, k, t, u) { carpi(c, k.bas[0] + .36, k.bas[1] - .02, .12, kis(u * 4)); },
    evet(c, k, t, u) { const a = k.bas[0] + .32, b = k.bas[1] - .06, n = daireN(a, b, .15, .15, 18); c.dolu(n, "mavi", 0); c(n, "mavi", 2.5, true); c([[a - .08, b], [a - .02, b + .065], [a + .1, b - .08]], "sari", 3.6, false, kis(u * 4)); },
    gul(c, k, t) { for (let i = 0; i < 4; i++) { const u = sar(t * .9 + i / 4, 1), y = i % 2 ? 1 : -1, a = k.bas[0] + y * (.2 + .2 * u), b = k.bas[1] - .05 - .25 * u; c([[a - .03, b - .04], [a - .03, b + .04]], "sari", 2.3, false, 1 - u); c([[a + .03, b - .04], [a + .03, b + .04]], "sari", 2.3, false, 1 - u); c([[a - .03, b], [a + .03, b]], "sari", 2.3, false, 1 - u); } },
    sakla(c, k, t) { const n = [[-.3, 0], [-.36, -.18], [-.26, -.34], [-.1, -.4], [.06, -.36], [.2, -.43], [.36, -.33], [.42, -.15], [.36, 0], [-.3, 0]]; c.dolu(egri(n), "mavi", 2); c(n, "mavi", 2.7, true); for (let i = 0; i < 5; i++) c([[-.22 + i * .12, -.12 - .1 * (i % 2)], [-.18 + i * .12, -.17 - .1 * (i % 2)], [-.14 + i * .12, -.12 - .1 * (i % 2)]], "ak", 1.7, true); },
    bak(c, k, t) { for (let i = 0; i < 3; i++) { const u = sar(t * .7 + i / 3, 1); c([[k.goz[1][0] + .1 + .3 * u, k.goz[1][1] - .02 - .1 * u], [k.goz[1][0] + .16 + .3 * u, k.goz[1][1] - .022 - .11 * u]], "sari", 2.3, false, yum(0, .2, u) * yum(1, .7, u)); } },
    duy(c, k, t) { for (const y of [-1, 1]) for (let i = 0; i < 3; i++) { const u = sar(t * .8 + i / 3, 1), q = .19 + .2 * u; c(cember(k.bas[0], k.bas[1], q, q, y > 0 ? -.6 : PI - .6, y > 0 ? .6 : PI + .6, 7), "mavi", 2.3, true, yum(0, .2, u) * (1 - u)); } },
    dua(c, k, t) { for (let i = 0; i < 5; i++) c([[-.3 + i * .09, -1.5], [-.42 + i * .22, .02]], "sari", 1.9, false, .35 + .2 * S1(t, 1.3, i)); c(daireN(k.bas[0], k.bas[1] - .24 + .01 * S1(t, 2), .1, .028, 14), "sari", 2.5, true); },
    ic(c, k, t) { const [a, b] = k.eA, n = [[a - .055, b - .13], [a + .055, b - .13], [a + .03, b - .03], [a - .03, b - .03], [a - .055, b - .13]]; c.dolu(n, "kizil", 1); c(n, "ak", 2.3, false); c([[a, b - .03], [a, b + .04]], "ak", 2, false); for (let i = 0; i < 3; i++) { const u = sar(t * .8 + i / 3, 1); c(daireN(a + .03 * S1(t, 4, i), b - .15 - .25 * u, .012 + .01 * i, undefined, 7), "sari", 1.8, true, 1 - u); } },
    konus(c, k, t) { const a = k.bas[0] + .36, b = k.bas[1] - .22, n = [[a - .17, b - .11], [a + .19, b - .12], [a + .2, b + .09], [a - .03, b + .1], [a - .15, b + .2], [a - .11, b + .1], [a - .18, b + .09], [a - .17, b - .11]]; c.dolu(n, "ak", 0); c(n, "ak", 2.4, false); for (let i = 0; i < 3; i++) { const e = .28 * kis(sar(t * .9, 1.6) * 3 - i) * [1, .85, .6][i]; if (e > .02) { const m = []; for (let j = 0; j < 9; j++) m.push([a - .13 + e * j / 8, b - .06 + i * .055 + (j % 2 ? .012 : -.012)]); c(m, RENK3[i], 2, true); } } },
    don(c, k, t) { for (let i = 0; i < 2; i++) { const o = t * 5 + i * PI, n = []; for (let j = 0; j < 12; j++) n.push([Math.cos(o + j * .2) * .36, -.3 - i * .3 + Math.sin(o + j * .2) * .07]); c(n, i ? "mavi" : "sari", 2.4, true); } c(daireN(0, .005, .22, .025, 14), "ak", 1.6, true); },
    kucuk(c, k, t) { const a = -.34, h = .5; c([[a, 0], [a + .02 * S1(t, 1.4), -h]], "mavi", 2.6, true); for (let i = 0; i < 7; i++) { const o = i * 2 * PI / 7; const n = daireN(a + Math.cos(o) * .1, -h - .1 + Math.sin(o) * .1, .055, undefined, 9); c.dolu(n, "sari", 0); c(n, "sari", 2.3, true); } const n = daireN(a, -h - .1, .065); c.dolu(n, "kizil", 1); c(n, "kizil", 2.3, true); c([[a, -.16], [a + .12, -.25], [a + .17, -.16], [a + .05, -.1], [a, -.1]], "mavi", 2.2, true); },
    yalniz(c, k, t) { for (const a of [-1, 1]) c([[a * .08, -1.6], [a * .42, .02]], "sari", 2.2, false, .7); c(daireN(0, .01, .42, .05, 20), "sari", 2.2, true, .9); },
    oyna(c, k, t) { for (let i = 0; i < 4; i++) { const u = sar(t * .7 + i / 4, 1), a = -.2 + .42 * u, n = daireN(a, -.55 - 1.9 * u * (1 - u), .042); c.dolu(n, RENK3[i % 4], 1); c(n, RENK3[i % 4], 2.3, true); } },
    tasi(c, k, t) { AKSESUAR.yuru(c, k, t); const n = kut(k.eB[0] - .15, k.eB[1] + .03, .27, .2); c.dolu(n, "sari", 2); c(n, "sari", 2.6, false); c([[k.eB[0] - .06, k.eB[1] + .03], [k.eB[0] - .04, k.eB[1] - .02], [k.eB[0] + .03, k.eB[1] - .02], [k.eB[0] + .05, k.eB[1] + .03]], "sari", 2.3, true); c([[k.eB[0] - .15, k.eB[1] + .12], [k.eB[0] + .12, k.eB[1] + .12]], "kizil", 2, false); },
    semsiye(c, k, t) { const a = k.eA[0] - .05, b = k.eA[1] - .5, n = [[a - .4, b + .16], [a - .32, b - .05], [a, b - .2], [a + .32, b - .05], [a + .4, b + .16], [a + .27, b + .1], [a + .14, b + .16], [a, b + .1], [a - .14, b + .16], [a - .27, b + .1], [a - .4, b + .16]]; c([[a, b - .2], [a + .04, k.eA[1] + .05]], "ak", 2.5, false); c.dolu(egri(n), "kizil", 2); c(n, "kizil", 2.7, true); for (let i = 0; i < 9; i++) { const u = sar(t * 1.3 + nk(i, 4), 1), q = a + (i / 8 - .5) * 1.15, h = Math.abs(q - a) < .4 ? b - .15 : 0; c([[q, -1.6 + (h + 1.6) * u], [q - .012, -1.52 + (h + 1.6) * u]], "mavi", 2.1, false); } },
    yat(c, k, t) { for (let i = 0; i < 4; i++) { const o = t * 2.4 + i * PI / 2; c(yildizN(k.bas[0] + Math.cos(o) * .19, k.bas[1] - .17 + Math.sin(o) * .045, .028, t), "sari", 1.8, false); } const a = -.02, b = -.18; c([[a, b + .1], [a + .01, b - .12]], "mavi", 2.4, true); for (let i = 0; i < 5; i++) { const o = i * 2 * PI / 5; c(daireN(a + .01 + Math.cos(o) * .038, b - .15 + Math.sin(o) * .038, .026, undefined, 7), "kizil", 1.9, true); } },
    yara(c, k) { const [a, b] = k.bas; for (const y of [-1, 1]) c([[a - .07, b - .1 - y * .035], [a + .05, b - .1 + y * .035]], "sari", 4.6, false); for (let i = 0; i < 3; i++) c([[k.bas[0] - .2 - i * .02, k.bas[1] - .1 + i * .07], [k.bas[0] - .28 - i * .02, k.bas[1] - .14 + i * .07]], "kizil", 2.3, false); },
    delir(c, k, t) { const n = []; for (let i = 0; i < 40; i++) { const o = i * .55 + t * 5, q = .02 + i * .0052; n.push([k.bas[0] + Math.cos(o) * q, k.bas[1] - .36 + Math.sin(o) * q * .6]); } c(n, "kizil", 2.5, true); for (let i = 0; i < 4; i++) { const y = i % 2 ? 1 : -1, a = k.bas[0] + y * .28, b = k.bas[1] - .05 - (i > 1 ? .16 : 0); c([[a, b], [a + y * .05, b - .03], [a + y * .03, b - .06], [a + y * .1, b - .1]], "sari", 2.3, false, .6 + .4 * S1(t, 12, i)); } },
    guc(c, k, t) { const b = Math.min(k.eA[1], k.eB[1]) - .03; c([[-.44, b], [.44, b]], "ak", 3.2, false); for (const y of [-1, 1]) for (const [q, h] of [[.36, .13], [.43, .09]]) { const n = kut(y * q - .028, b - h, .056, h * 2); c.dolu(n, "kizil", 1); c(n, "kizil", 2.4, false); } for (const y of [-1, 1]) c([[y * .25, -.55], [y * .33, -.6]], "mavi", 2.2, false, .5 + .5 * S1(t, 9)); },
    uzan(c, k, t, u, b, nesne) { nesne(k.eA[0] + .16, k.eA[1] - .2 - .02 * S1(t, 2), .12); isinlar(c, k.eA[0] + .16, k.eA[1] - .2, .2, .26, 10, t); },
    dokun(c, k, t, u, b) { if (!b && u > .3) { const [a, q] = k.eA; isinlar(c, a + .02, q, .05, .15, 8, t * 3); } },
    ruya(c, k, t, u, b, nesne) { const a = k.bas[0] + .3, q = k.bas[1] - .42 + .015 * S1(t, 1); for (let i = 0; i < 3; i++) c(daireN(k.bas[0] + .1 + i * .055, k.bas[1] - .14 - i * .06, .015 + i * .01), "sari", 2, true); balonN(c, a, q, .32, .32, "sari"); nesne(a, q, .125); },
    yurek(c, k, t) { for (let i = 0; i < 3; i++) { const u = sar(t * .33 + i / 3, 1); c(cember(k.eA[0], k.eA[1], .08 + .3 * u, .08 + .3 * u, t * .4, t * .4 + 5.6, 20), ["sari", "kizil", "ak"][i], 2.3, true, yum(0, .25, u) * (1 - u)); } },
    cicek(c, k, t, u, b) { if (b) { for (let i = 0; i < 4; i++) { const u2 = sar(t * .5 + i / 4, 1); c(yildizN(k.bas[0] + (i - 1.5) * .15, k.bas[1] - .2 - .25 * u2, .025, t), "sari", 1.7, false, 1 - u2); } return; } const [a, q] = k.eA; for (let i = -1; i < 2; i++) { const e = a + .04 + i * .06, h = q - .17 - (i ? 0 : .04); c([[a, q + .05], [e, h]], "mavi", 2.1, true); for (let j = 0; j < 5; j++) { const o = j * 2 * PI / 5 + t * .4; c(daireN(e + Math.cos(o) * .03, h + Math.sin(o) * .03, .021, undefined, 6), ["kizil", "sari", "kizil"][i + 1], 1.9, true); } } },
    balon(c, k, t) { const [a, b] = k.eA; for (let i = 0; i < 3; i++) { const e = a + (i - 1) * .15 + .02 * S1(t, 1.5, i), h = b - .36 - (i === 1 ? .1 : 0), n = daireN(e, h, .088, .108, 14); c([[a, b], [e, h + .11]], "ak", 1.6, false); c.dolu(n, RENK3[i], 2); c(n, RENK3[i], 2.5, true); c([[e - .04, h - .04], [e - .015, h - .07]], "ak", 1.8, false); } },
    foto(c, k, t, u, b, nesne) { const [a, q] = k.eA; const n = kut(a - .1, q - .22, .26, .28); c.dolu(n, "ak", 0); c(n, "ak", 2.5, false); c(kut(a - .075, q - .195, .21, .18), "ak", 1.6, false); nesne(a + .03, q - .105, .066); },
    yaz(c, k, t) { const a = .24; c(kut(a - .1, -.4, .5, .03), "sari", 2.6, false); c([[a - .04, -.37], [a - .06, 0]], "sari", 2.6, false); c([[a + .34, -.37], [a + .36, 0]], "sari", 2.6, false); const n = [[a, -.42], [a + .2, -.42], [a + .28, -.64], [a + .08, -.64], [a, -.42]]; c.dolu(n, "ak", 0); c(n, "ak", 2.2, false); for (let i = 0; i < 3; i++) { const e = .16 * kis(sar(t * .7, 1.5) * 3 - i); if (e > .01) c([[a + .09 - i * .02, -.6 + i * .055], [a + .09 + e - i * .02, -.6 + i * .055]], "mavi", 2, false); } const [x1, y1] = k.eA; c([[x1, y1], [x1 - .05, y1 - .13], [x1 - .1, y1 - .19]], "kizil", 2.2, true); },
    it(c, k, t, u, b) { if (!b) for (let i = 0; i < 3; i++) c([[-.25, -.35 - i * .13], [-.38 - .04 * S1(t, 9, i), -.35 - i * .13]], "ak", 2.2, false); },
    cek(c, k, t, u, b) { if (!b) { const n = []; for (let i = 0; i < 9; i++) n.push([k.eA[0] + i * (.95 - 2 * k.eA[0]) / 8, k.eA[1] + .012 * S1(t, 9, i)]); c(n, "sari", 3.2, true); c([[.475, k.eA[1]], [.475 + .03 * S1(t, 4), k.eA[1] + .12]], "kizil", 3.4, false); } },
    yemek(c, k, t) { const a = .4; c(kut(a - .2, -.34, .4, .025), "ak", 2.4, false); c([[a, -.31], [a, 0]], "ak", 2.6, false); const n = [[a - .13, -.34], [a - .13, -.45], [a + .13, -.45], [a + .13, -.34], [a - .13, -.34]]; c.dolu(n, "kizil", 2); c(n, "kizil", 2.5, false); c([[a - .13, -.45], [a - .07, -.41], [a, -.45], [a + .07, -.41], [a + .13, -.45]], "ak", 2.3, true); c([[a, -.45], [a, -.52]], "ak", 2.3, false); c([[a, -.53], [a - .018, -.56], [a + .006 * S1(t, 8), -.6], [a + .018, -.56], [a, -.53]], "sari", 2.1, true); },
    dolas(c, k, t) { AKSESUAR.bak(c, k, t); AKSESUAR.yuru(c, k, t); },
    ayna(c, k, t) { const a = .5, n = daireN(a, -.66, .19, .33, 22); c.dolu(n, "mavi", 0); c(n, "sari", 2.9, true); c([[a, -.33], [a, 0]], "sari", 2.8, false); c([[a - .13, 0], [a + .13, 0]], "sari", 2.8, false); for (let i = 0; i < 3; i++) c([[a - .09 + i * .06, -.82 + i * .04], [a - .03 + i * .06, -.9 + i * .04]], "ak", 1.8, false); c(daireN(a, -.68, .075), "ak", 1.9, true, .7); c([[a - .09, -.46], [a - .05, -.57], [a + .05, -.57], [a + .09, -.46]], "ak", 1.9, true, .7); },
  };
  const carpi = (c, a, b, s, k) => { c([[a - s, b - s], [a + (2 * kis(k * 2) - 1) * s, b + (2 * kis(k * 2) - 1) * s]], "kizil", 4, false); if (k > .5) c([[a + s, b - s], [a + s - 2 * s * kis(k * 2 - 1), b - s + 2 * s * kis(k * 2 - 1)]], "kizil", 4, false); };
  // Kadrajlar. h: oyuncunun boyu, f: ayağı zeminin ne kadar altında, x: yeri, o: şarkının resimleri [x, y, boy]. Birim sahnenin yüksekliği, x sahnenin yarı eni.
  const KARE = [
    { h: .46, x: 0, o: [[-.58, -.66, .17], [.6, -.72, .14], [.02, -.82, .1]] },
    { h: .66, x: 0, o: [[-.66, -.8, .13], [.68, -.76, .12]] },
    { h: 1.25, f: .46, x: 0, o: [[-.72, -.82, .12], [.76, -.8, .1]] },
    { h: .34, x: -.58, o: [[.3, -.5, .34], [-.62, -.82, .09]] },
    { h: .64, x: -.45, o: [[.52, -.58, .22], [-.7, -.86, .08], [.62, -.13, .08]] },
    { h: .64, x: .45, o: [[-.52, -.58, .22], [.72, -.86, .08], [-.62, -.13, .08]] },
    { h: .6, x: 0, egik: -6, o: [[.62, -.78, .15], [-.66, -.74, .13]] },
    { h: .6, x: 0, iris: 1, o: [[-.84, -.9, .1], [.84, -.9, .1]] },
    { h: .6, x: 0, bol: 1, o: [[-.78, -.84, .11], [.8, -.84, .11]] },
  ];
  // Şarkının temposu, ses yükselişlerinin kendini tekrar ettiği aralıktan bulunur: { ara: vuruş süresi, faz } ve saniye saniye güç sırası.
  const sesler = new WeakMap();
  function ritimBul(a) {
    if (sesler.has(a)) return sesler.get(a);
    const K = a.kare, n = a.bant[0].length, y = new Float32Array(n); let ort = 0;
    for (let f = 1; f < n; f++) { for (const b of a.bant) y[f] += Math.max(0, b[f] - b[f - 1]); ort += y[f] / n; }
    for (let f = 0; f < n; f++) y[f] -= ort;
    let ara = .55, en = 0;
    for (let s = .42; s < .86; s += .004) { let p = 0; for (const c of [1, 2, 4]) { const L = s * K * c, i = Math.floor(L), q = L - i; let v = 0; for (let f = 0; f < n - i - 1; f++) v += y[f] * (y[f + i] * (1 - q) + y[f + i + 1] * q); p += v / (n - i); } p *= Math.exp(-(((s - .56) / .35) ** 2)); if (p > en) { en = p; ara = s; } }
    // Vuruşun yeri şarkı boyunca kayabilir, 8 saniyede bir yeniden bulunur ve aradakiler yumuşakça bağlanır.
    const faz = []; for (let s = 0; s < n / K; s += 8) { let c = 0, d = 0; for (let f = Math.floor(Math.max(0, s - 6) * K); f < Math.min(n, (s + 14) * K); f++) { const o = f / K / ara * 2 * PI, v = Math.max(0, y[f]); c += v * Math.cos(o); d += v * Math.sin(o); } let o = Math.atan2(d, c) / (2 * PI); if (faz.length) o += Math.round(faz.at(-1) - o); faz.push(o); }
    const g = a.duygu.map((_, i) => { let t = 0, k = 0; for (let j = Math.max(0, i - 1); j < Math.min(a.duygu.length, i + 5); j++) { t += a.bant[0][Math.floor(j * K)] + a.bant[1][Math.floor(j * K)] + a.bant[2][Math.floor(j * K)] + 2 * a.duygu[j][1]; k++; } return t / k; }), sira = [...g].sort((p, q) => p - q), guc = g.map(v => sira.findLastIndex(q => q <= v) / Math.max(1, g.length - 1));
    const s = { ara, vurus(t) { const i = Math.max(0, Math.min(faz.length - 1, t / 8)), j = Math.floor(i); return t / ara - (faz[j] + ((faz[j + 1] ?? faz[j]) - faz[j]) * (i - j)); }, guc: t => guc[Math.max(0, Math.min(guc.length - 1, Math.floor(t)))] ?? .5 };
    sesler.set(a, s); return s;
  }
  let ritim = null, sahneG = 0;
  // Hareketin kendi saati: tempo biliniyorsa turu vuruşa denk gelir.
  // Duygunun çizimdeki hali. yavas: hareketin hızı, gen: genişliği, bas/lean: omuzların düşüklüğü, renk: dünyanın tebeşirleri.
  const DUYGU = {
    nese: {},
    ask: { gen: .9, agiz: { duz: "gul", o: "gul" }, renk: { mavi: "kizil", ak: "sari" } },
    sakin: { yavas: 2, gen: .7, agiz: { ac: "gul" }, renk: { kizil: "mavi" } },
    buruk: { gen: .95, goz: { mutlu: "kapali" }, renk: { ak: "mavi" } },
    ozlem: { yavas: 2, gen: .72, bas: 6, goz: { mutlu: "kapali" }, agiz: { gul: "duz", ac: "o" }, renk: { kizil: "mavi", sari: "ak" } },
    huzun: { yavas: 2, gen: .62, bas: 13, lean: 5, goz: { mutlu: "kapali", acik: "yas" }, agiz: { gul: "uz", ac: "o", duz: "uz", op: "uz" }, renk: { kizil: "mavi", sari: "mavi" } },
    karanlik: { yavas: 2, gen: .7, bas: 10, lean: 7, goz: { mutlu: "kapali", yukari: "saskin" }, agiz: { gul: "duz", ac: "dalga", op: "duz" }, renk: { kizil: "ak", sari: "ak" } },
    firtina: { gen: 1.12, goz: { mutlu: "kizgin", acik: "kizgin" }, agiz: { gul: "duz" }, renk: { sari: "kizil" } },
  };
  let duygu = DUYGU.nese;
  const hislen = (v, h) => { const D = duygu; if (D === DUYGU.nese) return v; const c = { ...v }, g = /^(uyu|yat|dus|uc|yuz|bat|otur|yalniz|agla|tirman|dua|sakla)$/.test(h) ? 1 : D.gen || 1;
    for (const k of ["kA", "kB", "bA", "bB"]) c[k] = v[k].map((a, i) => DURUS[k][i] + (a - DURUS[k][i]) * g); if (v.y < 0) c.y = v.y * g;
    if (g !== 1) { c.bas = v.bas + (D.bas || 0); c.lean = v.lean + (D.lean || 0); } c.goz = D.goz?.[v.goz] || v.goz; c.agiz = D.agiz?.[v.agiz] || v.agiz; return c; };
  const saat = (h, t) => saat1(h, ritim && TEMPO[h] && duygu.yavas ? t : duygu.yavas ? t * .62 : t) / (ritim && TEMPO[h] ? duygu.yavas || 1 : 1);
  const saat1 = (h, t) => { const r = TEMPO[h]; return ritim && r ? ritim.vurus(t - ONCE) * 2 * PI / r[0] / r[1] : t; };
  let cekim = [], oyuncu = null, video = 0, gokZ = 0, zemZ = 0, sonra2 = 1;
  const yerG = () => Math.max(H * .3, yaziUst - 8) + (Math.max(H * .3, H * .8) - Math.max(H * .3, yaziUst - 8)) * sahneG;
  let yaziUst = 300;
  // c0 kurar: oyuncunun yerinden piksele. y: baktığı yön.
  function kalemlik(px, py, s, y, don2 = 0) {
    const co = Math.cos(don2), si = Math.sin(don2), git = m => { const a = m[0] * s * y, b = m[1] * s; return [px + a * co - b * si, py + a * si + b * co]; }, w = Math.min(1.5, .62 + s / 420);
    const c = (n, renk, en, kivrik, isik = 1) => kayit ? kayit.n.push(...n.map(git)) : kalem((kivrik ? egri(n) : n).map(git), TEBESIR[renk] || renk, en * w, 1, isik * solgun, .55);
    c.dolu = (n, renk, tara) => kayit ? kayit.n.push(...n.map(git)) : boya2(n.map(git), renk, tara); c.yon = y;
    return c;
  }
  // --- Özel dünyalar: iki şarkının kendi klibi. ---
  const UFUK = /^(deniz|yol|oda|sahne|uzay|ray|kiyi|col|tepe|pist|kasaba|yol66|yikik|catlak|lav|sahil|bulvar|catilar|cangil|selale|tapinak|mercan|batik|cukur|surlar|meydan|taht|asfalt|benzin|kampyeri|peron|vagon|kopru|garajyol)$/;
  // Konuşan yarış arabası: gözleri ön camda, ağzı tamponda. Oyuncunun pozunu arabaca oynar.
  function araba(c0, v, g) {
    const b = g.araba === 2, yat = Math.abs(v.rot);
    let rot = yat > 80 && yat < 95 ? (v.goz === "carpi" ? 180 : 0) : yat > 50 && yat < 80 ? -13 : v.rot;
    rot += v.lean * .5; const egim = rot * PI / 180, y0 = Math.min(0, v.y) - (Math.abs(rot) < 40 ? .36 * Math.abs(Math.sin(egim)) : 0) + .005 * S1(zaman, 19);
    const co = Math.cos(egim), si = Math.sin(egim), git = m => { const a = m[0] * (v.dar || 1), q = m[1] + .3; return [v.x + a * co - q * si, -.3 + y0 + a * si + q * co]; };
    const c = (n, r, w, e, i = 1) => c0(n.map(git), r, w, e, i), dolu = (n, r, t) => c0.dolu(n.map(git), r, t), ren = b ? "mavi" : "kizil", ek = b ? "ak" : "sari";
    const gov = b ? [[-.56, -.1], [-.6, -.26], [-.52, -.4], [-.36, -.48], [-.24, -.68], [0, -.74], [.2, -.7], [.32, -.46], [.5, -.42], [.6, -.3], [.6, -.1], [-.56, -.1]] : [[-.62, -.1], [-.66, -.3], [-.52, -.38], [-.34, -.42], [-.2, -.64], [0, -.69], [.18, -.65], [.34, -.4], [.56, -.35], [.68, -.24], [.68, -.1], [-.62, -.1]];
    if (!b) { const k = [[-.56, -.36], [-.66, -.53], [-.4, -.53], [-.44, -.39]]; dolu(k, ek, 1); c(k, ek, 2.6, false); }
    dolu(egri(gov), ren, 2); c(gov, ren, 3, true);
    const cam = b ? [[-.16, -.66], [.16, -.66], [.27, -.44], [-.2, -.44], [-.16, -.66]] : [[-.13, -.62], [.14, -.61], [.28, -.4], [-.18, -.4], [-.13, -.62]], cy0 = b ? -.55 : -.505;
    dolu(cam, "ak", 0); c(cam, "ak", 2.5, false);
    // Gözler
    const bk = v.bas / 40, kirp = (zaman * .29 + (b ? .5 : 0)) % 1 > .96 ? "kapali" : v.goz;
    for (const y of [-.07, .1]) {
      if (/^(kapali|mutlu)$/.test(kirp)) { const s = kirp === "mutlu" ? -1 : 1; c([[y - .06, cy0 + .01], [y, cy0 + .01 + s * .04], [y + .06, cy0 + .01]], "ak", 2.8, true); }
      else if (kirp === "carpi") { c([[y - .05, cy0 - .05], [y + .05, cy0 + .05]], "ak", 2.6, false); c([[y + .05, cy0 - .05], [y - .05, cy0 + .05]], "ak", 2.6, false); }
      else { c(cember(y, cy0, .07, .085, 0, 2 * PI, 12), "ak", 2, true); const q = cember(y + .025, cy0 + (kirp === "yukari" ? -.035 : .03 * bk), kirp === "saskin" ? .018 : .034, kirp === "saskin" ? .022 : .042, 0, 2 * PI, 8); dolu(q, b ? "sari" : "mavi", 2); c(q, b ? "sari" : "mavi", 2.6, true); if (/^(kizgin|yas)$/.test(kirp)) { const s = (kirp === "kizgin" ? 1 : -1) * (y < 0 ? 1 : -1) * .025; c([[y - .07, cy0 - .09 - s], [y + .07, cy0 - .09 + s]], ren, 4, false); } }
    }
    // Ağız ve farlar
    const a = .54, d = -.19, m = { gul: [[a - .11, d - .03], [a, d + .045], [a + .11, d - .05], [a, d], [a - .11, d - .03]], uz: [[a - .12, d + .03], [a, d - .03], [a + .12, d + .03]], duz: [[a - .1, d], [a + .1, d]], dalga: [[a - .12, d], [a - .05, d - .03], [a + .02, d + .02], [a + .1, d - .02]] }[v.agiz];
    if (m) { if (v.agiz === "gul") dolu(m, "ak", 0); c(m, "ak", 2.8, v.agiz !== "gul"); } else { const n = cember(a, d, v.agiz === "ac" ? .1 : .045, v.agiz === "ac" ? .06 : .045, 0, 2 * PI, 12); dolu(n, "kizil", 0); c(n, "ak", 2.5, true); }
    const far = cember(b ? .53 : .6, -.3, .035, .03, 0, 2 * PI, 9); dolu(far, "sari", 2); c(far, "sari", 2.2, true);
    // Kapı numarası ve şerit
    const no = cember(-.07, -.25, .1, .1, 0, 2 * PI, 14); dolu(no, ek, 0); c(no, ek, 2.3, true); c((b ? [[-.045, -.03], [0, -.06], [.04, -.02], [-.045, .06], [.05, .06]] : [[-.045, -.055], [.045, -.055], [-.01, .06]]).map(q => [-.07 + q[0] * (c0.yon || 1), -.25 + q[1]]), "ak", 2.6, false);
    c([[.06, -.3], [.3, -.31], [.5, -.3]], ek, 2.8, true); c([[-.56, -.27], [-.38, -.31], [-.19, -.3]], ek, 2.8, true);
    for (const w of [-.4, .27]) { const n = cember(w, -.1, .125, .125, 0, 2 * PI, 18); dolu(n, "ak", 0); c(n, "ak", 3.6, true); c(cember(w, -.1, .065, .065, 0, 2 * PI, 11), ek, 2, true); for (let i = 0; i < 3; i++) { const o = zaman * 9 + i * PI / 3; c([[w - Math.cos(o) * .06, -.1 - Math.sin(o) * .06], [w + Math.cos(o) * .06, -.1 + Math.sin(o) * .06]], ek, 1.7, false); } }
    return { eA: git([.66, -.5]), eB: git([-.6, -.5]), bas: git([.06, -.55]), agiz: git([.68, -.24]), goz: [git([-.07, cy0]), git([.1, cy0])], omuz: git([0, -.4]) };
  }
  // Arabaya uymayan eşyanın arabacası: bekleyince trafik ışığı, susayınca benzin pompası. false: insanınki kullanılır.
  function arabaEsya(h, c, k, t) {
    if (/^(otur|tirman|tasi|sakla|yat|guc|kucuk|bat|yuz)$/.test(h)) { if (h === "guc") isinlar(c, 0, -.35, .75, .95, 16, t); return true; }
    if (/^(yuru|kos|sur|gel|git|dolas|uc|zipla|dus|eltut|semsiye|don)$/.test(h)) {
      const n = /^(kos|sur)$/.test(h) ? 7 : 4;
      for (let i = 0; i < n; i++) { const u = sar(t * 1.5 + i / n, 1); c(daireN(-.66 - .75 * u, -.07 - .2 * u * (i % 2 ? 1 : .5), .03 + .08 * u, .025 + .06 * u, 9), i % 3 ? "ak" : "sari", 2, true, 1 - u); }
      if (n > 4) for (let i = 0; i < 4; i++) { const u = sar(t * 2.1 + i / 4, 1); c([[-.7 - .6 * u, -.25 - i * .13], [-1 - .6 * u, -.25 - i * .13]], i % 2 ? "mavi" : "sari", 2.4, false, 1 - u); }
      return true;
    }
    if (h === "uyu") { for (let i = 0; i < 3; i++) { const u = sar(t * .4 + i / 3, 1), a = .1 + .25 * u, b = -.8 - .4 * u, s = .04 + .05 * u; c([[a - s, b - s], [a + s, b - s], [a - s, b + s], [a + s, b + s]], "ak", 2.3, false, yum(0, .2, u) * yum(1, .8, u)); } return true; }
    if (h === "bekle") { const a = .92; c([[a, 0], [a, -.62]], "ak", 2.8, false); const q = kut(a - .09, -1.08, .18, .46); c.dolu(q, "ak", 0); c(q, "ak", 2.6, false); for (let i = 0; i < 3; i++) { const n = daireN(a, -1 + i * .15, .05), yan2 = Math.floor(t * .7) % 3 === i; if (yan2) c.dolu(n, ["kizil", "sari", "mavi"][i], 2); c(n, ["kizil", "sari", "mavi"][i], 2.3, true); } return true; }
    if (h === "ic" || h === "yemek") { const q = kut(.84, -.72, .26, .72); c.dolu(q, "kizil", 1); c(q, "kizil", 2.7, false); c(kut(.88, -.66, .18, .16), "ak", 2, false); c([[.88, -.56 + .03 * S1(t, 5)], [1.05, -.6]], "sari", 2, false); c([[.84, -.4], [.74, -.3], [.78, -.12], [.66, -.14 + .01 * S1(t, 9)]], "ak", 2.5, true); return true; }
    return false;
  }
  const meteorlar = (c, t, n, hizi = .13) => { for (let i = 0; i < n; i++) { const u = sar(t * hizi + nk(i, 71), 1), tur = Math.floor(t * hizi + nk(i, 71)), G = yerG(), a = W * (.15 + 1.1 * nk(i + tur * 7, 72)) - u * W * .45, b = -30 + u * (G + 20), s = 5 + 9 * nk(i, 73), k = yum(0, .08, u) * yum(1, .93, u); for (let j = -1; j < 2; j++) c([[a + j * s * .6, b], [a + W * .07 + j * s * .3, b - G * .16 * (j ? .7 : 1)]], j ? "kizil" : "sari", 2.3, false, 0, k); c(cember(a, b, s, s * .9, 0, 2 * PI, 9), "ak", 2.6, true, 0, k); if (u > .88) for (let j = 0; j < 7; j++) { const o = PI + j * PI / 6, q = (u - .88) * 420; c([[a + Math.cos(o) * q * .4, G + Math.sin(o) * q * .4], [a + Math.cos(o) * q, G + Math.sin(o) * q]], j % 2 ? "sari" : "kizil", 2.4, false, 0, (1 - u) / .12); } } };
  const korlar = (c, t, n) => { for (let i = 0; i < n; i++) { const u = sar(nk(i, 75) + t * (.05 + .05 * nk(i, 76)), 1), a = nk(i, 77) * W + 16 * Math.sin(t * .8 + i), b = H * (1 - u); c([[a, b], [a + 3, b - 4]], ["sari", "kizil", "ak"][i % 3], 2.4, false, .4 * nk(i, 6), Math.sin(PI * u)); } };
  Object.assign(GOK, {
    kanyon(c, t, n) { const G = yerG(); for (let i = 0; i < 4; i++) { const e = W * .3 + 60, a = sar(i * e * 1.05 - t * 7, e * 4.2) - e * .8, h = G * (.24 + .16 * nk(i, 81)), q = e * (.24 + .12 * nk(i, 82)); c([[a - q * .3, G], [a, G - h * .55], [a + q * .12, G - h], [a + q, G - h * (.94 + .06 * nk(i, 83))], [a + q * 1.15, G - h * .5], [a + q * 1.5, G]], i % 2 ? "sari" : "kizil", 2.5, false, .05 * i, .75); for (const k of [.3, .62]) c([[a + q * .1, G - h * k], [a + q * .6, G - h * (k + .03)], [a + q * 1.05, G - h * k]], "kizil", 1.5, false, .3, .6); } GOK.gunes(c, t, n); },
    isiklar(c, t, n) { GOK.yildiz(c, t, n * .7 | 0); for (const y of [0, 1]) { const a = y ? W * .9 : W * .1, b = H * .06; c([[a, b], [a, b + H * .3]], "ak", 2.2, false, .1); for (let i = 0; i < 6; i++) { const u = a + (i % 3 - 1) * 15, v = b + (i > 2 ? 15 : 0); c(cember(u, v, 6, 6, 0, 2 * PI, 8), "sari", 2.3, true, .2, .7 + .3 * Math.sin(t * 5 + i)); } for (let i = -2; i < 3; i++) c([[a + i * 8, b + 26], [cx + i * W * .11, H * .5]], "sari", 1.3, false, .4, .28); } const q = Math.ceil(W / 26); for (let i = 0; i < q; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { const a = i * 26, b = 3 + j * 13 + 4 * Math.sin(i * .5 + t * 1.6); c([[a, b], [a + 24, b + 1], [a + 24, b + 6], [a, b + 6], [a + 1, b + 11], [a + 24, b + 11]], "ak", 2.3, false, .01 * i); } },
    kiyamet(c, t, n) { const s = Math.min(W * .24, H * .15), a = W * .74, b = H * .17; c(cember(a, b, s, s, 0, 2 * PI, 32), "kizil", 3.2, true, 0); for (let i = 0; i < 7; i++) { const y = -s * .75 + i * s * .25, e = Math.sqrt(s * s - y * y) * .92; c([[a - e, b + y], [a + e, b + y + 3]], i % 2 ? "sari" : "kizil", 2, false, .1 + .04 * i, .6 + .2 * Math.sin(t * 1.5 + i)); } c([[a - s * .1, b - s], [a + s * .08, b - s * .5], [a - s * .2, b - s * .1], [a + s * .12, b + s * .3], [a - s * .05, b + s]], "ak", 3, false, .3); c([[a - s * .2, b - s * .1], [a - s * .6, b + s * .15], [a - s * .95, b + s * .1]], "ak", 2.3, false, .5); meteorlar(c, t, 4); korlar(c, t, n * 1.4); },
    tutulma(c, t, n) { const s = Math.min(W * .2, H * .12), a = W * .25, b = H * .17; c(cember(a, b, s, s, 0, 2 * PI, 30), "sari", 3.4, true, 0); c(cember(a + 3, b + 2, s * .9, s * .9, 0, 2 * PI, 26), "ak", 1.6, true, .1, .6); for (let i = 0; i < 26; i++) { const o = i * PI / 13 + t * .05, q = s * (1.35 + .28 * Math.sin(t * 1.4 + i * 2.1) + (i % 3 ? 0 : .4)); c([[a + Math.cos(o) * s * 1.1, b + Math.sin(o) * s * 1.1], [a + Math.cos(o + .05) * q, b + Math.sin(o + .05) * q]], i % 2 ? "kizil" : "sari", 2.3, false, .2, .85); } GOK.yildiz(c, t, n * .5 | 0); meteorlar(c, t + 3, 2, .1); korlar(c, t, n); },
    kul(c, t, n) { for (let i = 0; i < 6; i++) { const s = W * .13 + 14; c(bulutN(W * (.02 + i * .2) + 8 * Math.sin(t * .3 + i), H * (.05 + .05 * (i % 2)), Math.min(s, 100)), i % 2 ? "kizil" : "ak", 2.6, true, .04 * i); } for (let i = 0; i < 2; i++) { const p = sar(t * .31 + i * .47, 1); if (p < .16) { const k = Math.floor(t * .31 + i * .47), a = W * (.12 + .76 * nk(k, 85 + i)), m = [[a, H * .12]]; for (let j = 1; j < 7; j++) m.push([a + (nk(k * 3 + j, 86) - .5) * 60, H * .12 + j * (yerG() - H * .12) / 6]); c(m, "sari", 3.4, false, 0, 1 - p / .16); } } meteorlar(c, t + 1, 3); korlar(c, t, n * 1.2); },
  });
  // Yatay yol: çizgileri geriye akar.
  const serit = (c, t, G, hizi) => { const b = G + (H - G) * .62; c([[0, G + 4], [W, G + 4]], "ak", 3, false, 0); c([[0, H - 7], [W, H - 7]], "ak", 3, false, .1); for (let i = 0; i < W / 70 + 2; i++) { const a = sar(i * 70 - t * hizi, W + 140) - 70; c([[a, b], [a + 36, b], [a + 36, b + 5], [a, b + 5]], "sari", 2.6, false, .2); } };
  Object.assign(ZEMIN, {
    pist(c, t, G) { serit(c, t, G, 170); for (let i = 0; i < W / 30 + 2; i++) { const a = sar(i * 30 - t * 170, W + 60) - 30; c([[a, G + 11], [a + 26, G + 11], [a + 26, G + 19], [a, G + 19]], i % 2 ? "kizil" : "ak", 3, false, .1); } for (let i = 0; i < 3; i++) { const a = sar(i * W * .55 - t * 60, W * 1.65) - W * .3, s = 16; c([[a, G], [a, G - 74]], "ak", 2.3, false, .3); for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) { const y = 3 * Math.sin(t * 5 + k); if ((j + k) % 2) c([[a + k * s * .7, G - 74 + j * 9 + y], [a + k * s * .7 + 10, G - 74 + j * 9 + y], [a + k * s * .7 + 10, G - 67 + j * 9 + y], [a + k * s * .7, G - 67 + j * 9 + y]], "ak", 2.4, false, .4); } c([[a, G - 77], [a + 45, G - 77], [a + 45, G - 47], [a, G - 47]], "ak", 1.6, false, .4); } },
    kasaba(c, t, G) { serit(c, t, G, 90); const e = Math.max(W * .62, 250); for (let i = 0; i < Math.ceil(W / e) + 2; i++) { const a = sar(i * e - t * 22, e * (Math.ceil(W / e) + 2)) - e; if (i % 2) { for (let k = 0; k < 3; k++) { const q = a + k * 42, h = 46 + 8 * (k % 2); c([[q, G], [q + 15, G - h], [q + 21, G - h], [q + 36, G]], "kizil", 2.5, false, .1); c([[q + 7, G - h * .45], [q + 29, G - h * .45]], "ak", 2.6, false, .2); c([[q + 11, G - h * .7], [q + 25, G - h * .7]], "ak", 2.6, false, .2); c([[q + 13, G], [q + 13, G - 15], [q + 23, G - 15], [q + 23, G]], "sari", 2, false, .3); } } else { c([[a, G - 62], [a + 110, G - 62], [a + 104, G - 50], [a + 6, G - 50], [a, G - 62]], "sari", 2.7, false, .1); for (const k of [12, 96]) c([[a + k, G - 50], [a + k, G]], "ak", 2.3, false, .2); for (const k of [38, 62]) { c([[a + k, G], [a + k, G - 27], [a + k + 13, G - 27], [a + k + 13, G], [a + k, G]], "kizil", 2.4, false, .3); c([[a + k + 3, G - 22], [a + k + 10, G - 22]], "ak", 2, false, .4); } c([[a + 130, G], [a + 130, G - 92]], "ak", 2.3, false, .2); c(cember(a + 130, G - 106, 25, 15, 0, 2 * PI, 16), "mavi", 2.8, true, .3, .65 + .35 * Math.sin(t * 4)); c(yildizN(a + 130, G - 106, 9, 0), "sari", 2.2, false, .4); } } },
    yol66(c, t, G) { serit(c, t, G, 130); const q = Math.ceil(W / 120) + 2; for (let i = 0; i < q; i++) { const a = sar(i * 120 - t * 55, q * 120) - 120, n = a + 120; c([[a, G], [a, G - 84]], "ak", 2.1, false, .1, .75); c([[a - 13, G - 74], [a + 13, G - 74]], "ak", 2.1, false, .2, .75); c([[a, G - 74], [(a + n) / 2, G - 60], [n, G - 74]], "mavi", 1.4, true, .3, .6); if (i % 2) { const k = a + 58, v = [[k - 5, G], [k - 5, G - 34], [k, G - 41], [k + 5, G - 34], [k + 5, G]]; c(v, "mavi", 2.5, true, .2); c([[k - 5, G - 15], [k - 16, G - 17], [k - 16, G - 28]], "mavi", 2.3, true, .3); c([[k + 5, G - 19], [k + 16, G - 21], [k + 16, G - 33]], "mavi", 2.3, true, .3); } } },
    yikik(c, t, G) { const q = Math.ceil(W / 64) + 1; for (let i = 0; i < q; i++) { const a = i * 64 - 20, h = 60 + G * .3 * nk(i, 91), e = 42, y = (nk(i, 92) - .5) * 26, kir = [[a, G], [a + y, G - h], [a + y + e * .25, G - h * .84], [a + y + e * .45, G - h * .97], [a + y + e * .7, G - h * .72], [a + y + e, G - h * .8], [a + e, G]]; c(kir, i % 3 ? "ak" : "mavi", 2.4, false, .04 * i, .8); for (let j = 1; j < h / 22; j++) c([[a + y * j * 22 / h + 9, G - j * 20], [a + y * j * 22 / h + 17, G - j * 20]], nk(i, j) > .6 ? "sari" : "kizil", 2.4, false, .3, .7); if (i % 2) for (let j = 0; j < 3; j++) { const s = 15 - j * 3, b = a + 10 + j * 12; c([[b - s * .5, G + 2], [b - s * .4, G - s], [b + 3 * Math.sin(t * 8 + i + j), G - s * (2 + .4 * Math.sin(t * 7 + j))], [b + s * .4, G - s], [b + s * .5, G + 2]], j % 2 ? "sari" : "kizil", 2.4, true, .3); } } ZEMIN.catlak(c, t, G); },
    catlak(c, t, G) { c(dag(15, 0).map(i => [W * i / 14, G + 3 + (i % 2 ? 7 : -3)]), "ak", 3, false, 0); for (let i = 0; i < 6; i++) { let a = W * (i + .5) / 6, b = G + 5; const m = [[a, b]]; for (let j = 1; j < 6; j++) { a += (nk(i * 7 + j, 93) - .5) * W * .16; b = G + 5 + j * (H - G) / 5; m.push([a, b]); if (j % 2) c([[a, b], [a + (nk(i + j, 94) - .5) * W * .2, b + (H - G) * .1]], "kizil", 2.2, false, .3, .6 + .4 * Math.sin(t * 2 + i + j)); } c(m, i % 2 ? "sari" : "kizil", 3, false, .05 * i, .65 + .35 * Math.sin(t * 1.7 + i)); } },
    lav(c, t, G) { c(dag(13, 0).map(i => [W * i / 12, G + 3 + 4 * Math.sin(i * 2)]), "ak", 3, true, 0); for (let k = 0; k < 6; k++) c(dag(Math.ceil(W / 22) + 1, 0).map(i => [i * 22, G + 22 + k * (H - G - 20) / 6 + 6 * Math.sin(i * .6 + t * (.8 + k * .08) + k * 2)]), k % 2 ? "sari" : "kizil", 3, true, .06 * k); for (let i = 0; i < 6; i++) { const a = sar(nk(i, 95) * W + t * 9, W + 60) - 30, b = G + (H - G) * (.25 + .65 * nk(i, 96)) + 3 * Math.sin(t * 1.3 + i), s = 12 + 12 * nk(i, 97); c([[a - s, b], [a - s * .6, b - s * .6], [a + s * .2, b - s * .75], [a + s, b - s * .1], [a + s * .5, b + s * .2], [a - s, b]], "ak", 2.5, false, .3); } for (let i = 0; i < 7; i++) { const u = sar(t * .6 + nk(i, 98), 1), a = nk(i, 99) * W; c(cember(a, G + (H - G) * .5 - 50 * Math.sin(PI * u), 4, 4, 0, 2 * PI, 6), "sari", 2.3, true, 0, Math.sin(PI * u)); } },
  });
  // Elle yazılmış küçük yazı. Ortası (a, b).
  function etiket(metin, a, b, boy, renk, w = 2.4, alfa = 1) {
    const h = [...metin].map(k => [k, k === "Ö" ? "O" : k === "$" ? "S" : k]), en = h.map(k => k[1] === " " ? .4 : (HARF[k[1]]?.en ?? .25) + .16); let px = a - en.reduce((p, q) => p + q, -.16) * boy / 2;
    h.forEach(([k, k1], i) => {
      const c = n => kalem(n.map(m => [px + m[0] * boy, b + (m[1] - .5) * boy]), TEBESIR[renk], w, 1, alfa * solgun, .5), e = HARF[k1]?.en || .4;
      for (const m of HARF[k1]?.yol || []) c(m.egri ? egri(m.n) : m.n);
      if (k === "Ö") for (const q of [.3, .7]) c([[e * q, -.2], [e * q + .03, -.14]]);
      if (k === "$") c([[e / 2, -.16], [e / 2, 1.16]]);
      if (k === ".") c([[.05, .95], [.09, 1]]);
      px += en[i] * boy;
    });
  }
  // Oyun ekranı: aranma yıldızları, sıfırdan başlayıp artan para ve yol haritası. Kameradan etkilenmez.
  function oyunEkrani(c, t) {
    tohum = 230000;
    const ilk = cekim[0].t, p = kis((t - ilk) / Math.max(1, cekim.findLast(q => q.metin).t - ilk)), guc = ritim ? ritim.guc(t - ONCE) : .4, yan2 = Math.max(0, Math.min(5, Math.round(p * 2.5 + guc * 2.6))), b = Math.min(15, W * .034), ust = Math.max(26, H * .038);
    boya2([[W - 30 - b * 11.5, ust - b * 1.3], [W - 8, ust - b * 1.3], [W - 8, ust + b * 3.6], [W - 30 - b * 11.5, ust + b * 3.6]], "ak", 0);
    for (let i = 0; i < 5; i++) { const n = yildizN(W - 24 - i * b * 2.3, ust, b * .85, 0), dolu = i < yan2; if (dolu) boya2(n, "sari", 2); kalem(n, TEBESIR[dolu ? "sari" : "ak"], dolu ? 2.6 : 1.6, 1, (dolu ? .75 + .25 * S1(t, 4, i) : .45) * solgun, .5); }
    const para = Math.floor(1e6 * p ** 2 / 50) * 50; etiket("$" + String(para).replace(/\B(?=(\d{3})+$)/g, "."), W - 24 - b * 4.6, ust + b * 2.6, b * 1.5, "mavi", 2.3);
    if (W < H * .8 || W > 900) {
      const R1 = W > 900 ? 74 : Math.min(W * .13, H * .068), a = R1 + 20, q = H - R1 - 22, kay = sar(t * 15, 40), cember2 = cember(a, q, R1, R1, 0, 2 * PI, 30), k = W > 900 ? 1 : 1 - sahneG; if (k < .05) return;
      const es = solgun; solgun *= k; boya2(cember2, "ak", 0); kalem(cember2, TEBESIR.ak, 3, 1, solgun); x.save(); x.beginPath(); x.arc(a, q, R1 - 2, 0, 2 * PI); x.clip();
      for (let i = -3; i < 4; i++) { kalem([[a - R1, q + i * 40 + kay - 20], [a + R1, q + i * 40 + kay - 32]], TEBESIR.ak, 2, 1, .5 * solgun); kalem([[a + i * 36 - 8, q - R1], [a + i * 36 + 8, q + R1]], TEBESIR.ak, 2, 1, .5 * solgun); }
      kalem([[a + 2, q + R1], [a, q - 2], [a - 13, q - 32 + kay * .4], [a + 24, q - R1]], TEBESIR.kizil, 3.6, 1, solgun); x.restore();
      const ok2 = [[a, q - 9], [a + 7, q + 8], [a, q + 3], [a - 7, q + 8], [a, q - 9]]; boya2(ok2, "sari", 2); kalem(ok2, TEBESIR.sari, 2.5, 1, solgun); solgun = es;
    }
    // Kovalamaca: kaçan araba önde, sirenli polis arkada. Yolun boş kısmında geçer.
    if (c.zemin !== "catilar" && !c.bitti) {
      const s = Math.min(36, W * .085), yer = H - 15, u = sar(t * .13, 1), on = -s * 4 + u * (W + s * 9), es = solgun; x.save(); x.beginPath(); const bas = W > 900 ? 200 : Math.min(W * .13, H * .068) * 2 + 32; x.rect(bas, 0, W, H); x.clip(); solgun *= W > 900 ? 1 : .35 + .65 * (1 - sahneG);
      for (const pol of [0, 1]) {
        const a = on - pol * s * (3 + .35 * S1(t, 2)), b = yer + 1.5 * S1(t, 8, pol), ck = (n, r, w, e) => kalem(n.map(m => [a + m[0] * s, b + m[1] * s]), TEBESIR[r], w, 1, solgun, .6), gv = [[-1.1, -.2], [-1.1, -.55], [-.6, -.62], [-.3, -.98], [.35, -.98], [.65, -.6], [1.1, -.5], [1.12, -.2], [-1.1, -.2]];
        boya2(gv.map(m => [a + m[0] * s, b + m[1] * s]), pol ? "ak" : "sari", pol ? 0 : 2); ck(gv, pol ? "ak" : "sari", 2.7); ck([[-.25, -.9], [-.42, -.62], [.5, -.62], [.28, -.9]], "mavi", 2); ck([[.02, -.9], [.04, -.62]], "mavi", 2);
        for (const w of [-.62, .64]) { const n = cember(w, -.2, .21, .21, 0, 2 * PI, 12); boya2(n.map(m => [a + m[0] * s, b + m[1] * s]), "ak", 0); ck(n, "ak", 2.6); }
        if (pol) { const k = Math.sin(t * 9) > 0; for (const y of [0, 1]) { const r = y ? "mavi" : "kizil", n = [[-.15 + y * .17, -1], [-.15 + y * .17, -1.16], [y * .17, -1.16], [y * .17, -1]]; boya2(n.map(m => [a + m[0] * s, b + m[1] * s]), r, k === !!y ? 2 : 1); ck(n, r, 2.6); if (k === !!y) for (const o of [-2.2, -1.57, -.95]) ck([[y * .17 - .07 + Math.cos(o) * .28, -1.08 + Math.sin(o) * .28], [y * .17 - .07 + Math.cos(o) * .55, -1.08 + Math.sin(o) * .55]], r, 2.2); } ck([[-1, -.38], [1.05, -.36]], "mavi", 3); }
        else for (let i = 0; i < 3; i++) { const v = sar(t * 2 + i / 3, 1); ck([[-1.2 - v * .5, -.3 - i * .2], [-1.5 - v * .5, -.3 - i * .2]], "ak", 2); }
      }
      solgun = es; x.restore();
    }
    if (c.bitti) { const u = yum(0, .6, t - cekim.find(q => q.bitti).t), y = H * .16, boy = Math.min(W * .088, 62), e = boy * 4.6; boya2([[cx - e, y - boy], [cx + e, y - boy], [cx + e, y + boy * .9], [cx - e, y + boy * .9]], "ak", 0); for (const k of [-1, .9]) kalem([[cx - e * u, y + boy * k], [cx + e * u, y + boy * k]], TEBESIR.kizil, 3, 1, u * solgun); etiket("GÖREV TAMAM", cx, y + (1 - u) * -20, boy, "sari", 4, u); }
  }
  const palmiye = (c, a, G, h, t, i, d = .1) => { const y = 5 * Math.sin(t * .9 + i), e = h * .34; c([[a, G], [a + h * .05, G - h * .5], [a + h * .02 + y, G - h]], "sari", 3, true, d); for (const o of [-2.9, -2.35, -1.57, -.8, -.25]) c([[a + h * .02 + y, G - h], [a + h * .02 + y + Math.cos(o) * e * .6, G - h + Math.sin(o) * e * .55 - 5], [a + h * .02 + y * 1.5 + Math.cos(o) * e, G - h + Math.sin(o) * e * .35 + e * .25]], "mavi", 2.8, true, d + .15); };
  const kule = (c, a, G, e, h, i, t, renk) => { c([[a, G], [a, G - h], [a + e, G - h], [a + e, G]], renk, 2.5, false, .04 * (i % 8)); for (let k = 0; k < h / 19 - 1; k++) for (const m of [.2, .58]) if (nk(i * 11 + k, m * 10) > .3) c([[a + e * m, G - h + 12 + k * 19], [a + e * (m + .2), G - h + 12 + k * 19]], nk(i + k, 6) > .5 ? "sari" : renk, 2.6, false, .3, .65 + .35 * Math.sin(t * 2 + i + k)); };
  const yaprakN = (a, b, s, o) => { const n = []; for (let i = 0; i <= 8; i++) { const u = i / 8; n.push([u, -.3 * Math.sin(PI * u)]); } for (let i = 8; i >= 0; i--) { const u = i / 8; n.push([u, .3 * Math.sin(PI * u)]); } return n.map(m => [a + (m[0] * Math.cos(o) - m[1] * Math.sin(o)) * s, b + (m[0] * Math.sin(o) + m[1] * Math.cos(o)) * s]); };
  const dalYaprak = (c, a, b, s, o, renk, d = 0) => { c(yaprakN(a, b, s, o), renk, 2.4, true, d); c([[a, b], [a + Math.cos(o) * s * .85, b + Math.sin(o) * s * .85]], renk, 1.6, false, d + .1); };
  Object.assign(GOK, {
    gunbatimi(c, t, n) { const G = yerG(), s = Math.min(W * .3, G * .3), b = G - s * .55; c(cember(cx, b, s, s, 0, 2 * PI, 36), "sari", 3.2, true, 0); for (let i = 0; i < 7; i++) { const y = -s * .55 + i * s * .2, e = Math.sqrt(s * s - y * y) * .96; c([[cx - e, b + y], [cx + e, b + y]], i % 2 ? "kizil" : "sari", 1.6 + i * .25, false, .1 + .04 * i, .75); } for (let i = 0; i < 4; i++) { const a = sar(i * W * .3 + t * 6, W + 160) - 80, v = H * (.07 + .07 * (i % 3)); c([[a - 60, v], [a - 20, v - 5], [a + 50, v]], i % 2 ? "kizil" : "mavi", 2.2, true, .2); } for (let i = 0; i < 4; i++) { const a = sar(i * W * .27 + t * 14, W + 40) - 20, v = H * (.2 + .05 * (i % 2)), y = 5 * Math.sin(t * 5 + i); c([[a - 9, v - y], [a, v], [a + 9, v - y]], "ak", 1.9, true, .2); } },
    neon(c, t, n) { GOK.yildiz(c, t, n * .5 | 0); const G = yerG(); for (let i = 0; i < 3; i++) { const a = W * (.14 + .36 * i), b = G * (.3 + .1 * (i % 2)), y = .6 + .4 * Math.sin(t * 3 + i * 2); c([[a - 34, b - 15], [a + 34, b - 15], [a + 34, b + 15], [a - 34, b + 15], [a - 34, b - 15]], ["kizil", "mavi", "sari"][i], 2.7, false, .1, y); if (i === 0) c(yildizN(a, b, 10, 0), "sari", 2.3, false, .3, y); else if (i === 1) { c([[a - 9, b - 9], [a + 9, b - 9], [a, b + 1], [a - 9, b - 9]], "kizil", 2.3, false, .3, y); c([[a, b + 1], [a, b + 10], [a - 6, b + 10], [a + 6, b + 10]], "kizil", 2.3, false, .3, y); } else c([[a - 20, b], [a + 16, b], [a + 7, b - 7], [a + 16, b], [a + 7, b + 7]], "ak", 2.5, false, .3, y); } },
    helikopter(c, t, n) { GOK.yildiz(c, t, n * .7 | 0); const a = W * (.34 + .2 * Math.sin(t * .28)), b = H * .12 + 7 * Math.sin(t * 1.1), s = Math.min(30, W * .065), y = Math.cos(t * .28) < 0 ? -1 : 1, q = m => [a + m[0] * s * y, b + m[1] * s], G = yerG(); c([[.9, 0], [.6, -.6], [-.3, -.7], [-.9, -.3], [-2.3, -.45], [-2.3, -.15], [-.8, .35], [.5, .45], [.9, 0]].map(q), "ak", 2.6, true, .1); c([[.15, -.6], [.25, 0], [.85, 0]].map(q), "mavi", 2, false, .2); c([[0, -.7], [0, -1]].map(q), "ak", 2.2, false, .2); const d = Math.cos(t * 26) * 1.7; c([[-d, -1], [d, -1]].map(q), "ak", 2.6, false, .2); c([[-.6, .75], [.8, .75]].map(q), "ak", 2.2, false, .2); const h = W * .5 + W * .25 * Math.sin(t * .6); for (const k of [-1, 1]) c([[a + k * 4, b + s * .6], [h + k * W * .12, G]], "sari", 2, false, .3, .55); c(cember(h, G, W * .12, 7, 0, 2 * PI, 16), "sari", 2, true, .4, .7); },
    sarmasik(c, t, n) { const q = Math.ceil(W / 62) + 1; for (let i = 0; i < q; i++) { const a = i * 62 + 18 * nk(i, 61), h = H * (.1 + .24 * nk(i, 62)) * (Math.abs(a - cx) < W * .3 ? .55 : 1), m = []; for (let j = 0; j < 8; j++) m.push([a + (3 + j) * Math.sin(t * .8 + i + j * .5), j * h / 7]); c(m, i % 2 ? "mavi" : "sari", 2.3, true, .03 * i); for (let j = 1; j < 7; j += 2) dalYaprak(c, m[j][0], m[j][1], 15, j % 4 === 1 ? .5 : 2.6, i % 2 ? "mavi" : "sari", .3); } for (let i = 0; i < n * .6; i++) { const u = sar(nk(i, 63) + t * .035, 1), a = nk(i, 64) * W + 22 * Math.sin(t + i); dalYaprak(c, a, u * H, 11, t + i * 2, i % 3 ? "sari" : "kizil", .2); } },
    safak(c, t, n) { const s = Math.min(W * .2, H * .12), b = H * .15, a = W * .78; c(cember(a, b, s, s, 0, 2 * PI, 28), "sari", 3, true, 0); for (let i = 0; i < 18; i++) { const o = i * PI / 9 + t * .08, d = s * (1.5 + .25 * (i % 2) + .08 * Math.sin(t * 3 + i)); c([[a + Math.cos(o) * s * 1.15, b + Math.sin(o) * s * 1.15], [a + Math.cos(o) * d, b + Math.sin(o) * d]], i % 2 ? "kizil" : "sari", 2.6, false, .2); } for (const y of [0, 1]) for (let i = 0; i < 5; i++) dalYaprak(c, y ? W + 8 : -8, H * (.02 + .07 * i), Math.min(95, W * .24), (y ? PI - .3 : .3) + .12 * i * (y ? -1 : 1) + .05 * Math.sin(t + i), i % 2 ? "mavi" : "sari", .05 * i); GOK.kus(c, t, n * .5 | 0); },
    atesbocegi(c, t, n) { GOK.ay(c, t, n * .6 | 0); for (let i = 0; i < n * 2; i++) { const a = W * nk(i, 65) + 24 * Math.sin(t * .5 + i * 2), b = H * nk(i, 66) * .9 + 16 * Math.sin(t * .7 + i), y = Math.max(0, Math.sin(t * 1.3 + i * 1.7)); c(cember(a, b, 2.5, 2.5, 0, 2 * PI, 5), "sari", 2.6, true, .2, y); if (y > .5) for (let k = 0; k < 4; k++) { const o = k * PI / 2 + .4; c([[a + Math.cos(o) * 6, b + Math.sin(o) * 6], [a + Math.cos(o) * 10, b + Math.sin(o) * 10]], "sari", 1.5, false, .2, y); } } for (const y of [0, 1]) for (let i = 0; i < 3; i++) dalYaprak(c, y ? W + 8 : -8, H * (.2 + .1 * i), 62, y ? PI - .2 : .2, "mavi", .1 * i); },
  });
  Object.assign(ZEMIN, {
    sahil(c, t, G) { for (let i = 0; i < W / 130 + 2; i++) { const a = sar(i * 130 - t * 26, W + 260) - 130; palmiye(c, a, G, Math.min(G * .5, 150 + 50 * (i % 2)), t, i); } serit(c, t, G, 110); for (let i = 0; i < W / 24; i++) c([[i * 24, G + 10], [i * 24 + 14, G + 10]], i % 2 ? "kizil" : "ak", 3.2, false, .1); },
    bulvar(c, t, G) { const e = 58, q = Math.ceil(W / e) + 2; for (let i = 0; i < q; i++) { const a = sar(i * e - t * 15, q * e) - e; kule(c, a, G, e * .86, G * (.2 + .3 * nk(i, 67)), i, t, ["mavi", "ak", "kizil"][i % 3]); } serit(c, t, G, 120); for (let i = 0; i < 3; i++) { const a = sar(i * W * .5 - t * 60, W * 1.5) - W * .2; c([[a, G], [a, G - 88], [a + 7, G - 97], [a + 24, G - 97]], "ak", 2.4, true, .2); c([[a + 18, G - 94], [a + 32, G - 94]], "sari", 3.4, false, .3); } },
    catilar(c, t, G) { c([[0, G + 4], [W, G + 4]], "ak", 3.2, false, 0); for (let i = 0; i < W / 30 + 1; i++) for (let k = 0; k < 2; k++) c([[i * 30 - 15 * k, G + 15 + k * 13], [i * 30 + 21 - 15 * k, G + 15 + k * 13]], "kizil", 2.2, false, .1, .75); const e = 50, q = Math.ceil(W / e); for (let i = 0; i < q; i++) kule(c, i * e + 3, H, e * .8, (H - G) * (.35 + .4 * nk(i, 68)), i, t, i % 2 ? "mavi" : "ak"); const a = W * .9, s = Math.min(1.5, G / 210), kn = m => [a + m[0] * s, G + m[1] * s]; for (const k of [-1, 1]) c([[k * 27, 0], [k * 20, -62]].map(kn), "ak", 2.4, false, .2); c([[-25, -20], [21, -58]].map(kn), "ak", 1.8, false, .2); c([[25, -20], [-21, -58]].map(kn), "ak", 1.8, false, .2); c([[-27, -62], [-27, -116], [0, -140], [27, -116], [27, -62], [-27, -62]].map(kn), "kizil", 2.8, false, .2); c([[-27, -116], [27, -116]].map(kn), "kizil", 2.2, false, .3); for (const k of [-9, 9]) c([[k, -62], [k, -116]].map(kn), "kizil", 1.6, false, .3); },
    cangil(c, t, G) { c(dag(13, 0).map(i => [W * i / 12, G + 3 + 5 * Math.sin(i * 1.4)]), "sari", 3, true, 0); for (const [a, h] of [[.05, .62], [.95, .56]]) { const q = a * W, e = Math.min(20, W * .05); c([[q - e, G + 4], [q - e * .5, G - G * h * .5], [q - e * .6, G - G * h]], "kizil", 2.8, true, .1); c([[q + e, G + 4], [q + e * .5, G - G * h * .5], [q + e * .7, G - G * h]], "kizil", 2.8, true, .1); for (let k = 0; k < 7; k++) dalYaprak(c, q, G - G * h, Math.min(86, W * .2), -PI + k * PI / 6 + .05 * Math.sin(t + k), k % 2 ? "mavi" : "sari", .2 + .03 * k); } for (let i = 0; i < W / 30; i++) { const a = i * 30 + 10 * nk(i, 69); for (let k = -1; k < 2; k++) dalYaprak(c, a, H, 46 + 34 * nk(i, 70 + k), -PI / 2 + k * .5 + .06 * Math.sin(t * 1.2 + i), ["mavi", "sari", "mavi", "kizil"][(i + k + 4) % 4], .3 * nk(i, 3)); } },
    selale(c, t, G) { c(dag(13, 0).map(i => [W * i / 12, G + 3 + 4 * Math.sin(i * 1.9)]), "ak", 3, true, 0); const e = W * .17, a = W * .8; c([[a - e, G], [a - e * .9, G * .3], [a - e * .4, G * .25]], "ak", 2.8, true, .1); c([[a + e, G], [a + e * .9, G * .32], [a + e * .4, G * .25]], "ak", 2.8, true, .1); for (let i = 0; i < 7; i++) { const q = a - e * .7 + i * e * .23; for (let k = 0; k < 5; k++) { const u = sar(k / 5 + t * .55 + i * .13, 1); c([[q, G * (.27 + .7 * u)], [q + 2, G * (.27 + .7 * u) + 22]], i % 3 ? "mavi" : "ak", 2.4, false, .2, Math.sin(PI * u)); } } for (let i = 0; i < 5; i++) { const s = 10 + 4 * Math.sin(t * 3 + i); c(cember(a - e * .8 + i * e * .4, G - 2, s * 1.3, s, PI, 2 * PI, 8), "ak", 2.3, true, .3); } for (let k = 0; k < 4; k++) c(dag(Math.ceil(W / 22) + 1, 0).map(i => [i * 22, G + 24 + k * (H - G - 24) / 4 + 5 * Math.sin(i * .7 + t * 1.3 + k * 2)]), k % 2 ? "ak" : "mavi", 2.4, true, .07 * k); },
    tapinak(c, t, G) { const a = W * .2, e = Math.min(W * .17, 130); for (let k = 0; k < 5; k++) { const w = e * (1 - k * .18), b = G - k * e * .3; c([[a - w, b], [a - w, b - e * .3], [a + w, b - e * .3], [a + w, b]], k % 2 ? "sari" : "ak", 2.6, false, .06 * k); } c([[a - e * .16, G], [a - e * .16, G - e * .2], [a + e * .16, G - e * .2], [a + e * .16, G]], "kizil", 2.5, false, .3); c([[0, G + 3], [W, G + 3]], "ak", 3, false, 0); for (let k = 0; k < 4; k++) { const b = G + 3 + k * (H - G) / 4; for (let i = 0; i < W / 74 + 1; i++) { const q = i * 74 - (k % 2) * 37; c([[q + 4, b + 8], [q + 68, b + 8], [q + 68, b + (H - G) / 4 - 4], [q + 4, b + (H - G) / 4 - 4], [q + 4, b + 8]], nk(i, k + 50) > .72 ? "sari" : "ak", 2, false, .05 * k, .65); } } for (let i = 0; i < 3; i++) { const q = W * (.52 + .2 * i); c([[q - 3, G], [q - 2, G - 54]], "sari", 2.8, false, .2); for (let j = 0; j < 2; j++) c([[q - 9 + j * 5, G - 54], [q - 8 + j * 3, G - 68], [q - 2 + 3 * Math.sin(t * 9 + i + j), G - 84 + j * 10], [q + 5 - j * 3, G - 68], [q + 6 - j * 4, G - 54]], j ? "sari" : "kizil", 2.5, true, .3); } },
  });
  const muz = (c, a, b, s, o = 0) => { const n = [[-.5, -.25], [-.25, .15], [.15, .2], [.5, -.3], [.3, .35], [-.1, .5], [-.45, .25], [-.5, -.25]].map(m => [a + (m[0] * Math.cos(o) - m[1] * Math.sin(o)) * s, b + (m[0] * Math.sin(o) + m[1] * Math.cos(o)) * s]); c.dolu(egri(n), "sari", 2); c(n, "sari", 2.4, true); };
  // Temanın kendi eşyaları. false: genel eşya çizilir.
  function temaEsya(h, c, k, t) {
    if (cekim.tema === "araba") return arabaEsya(h, c, k, t);
    if (DUNYA_ESYA[cekim.tema]) return DUNYA_ESYA[cekim.tema](h, c, k, t) || false;
    if (cekim.tema === "maymun") {
      if (h === "yemek" || h === "ic" || h === "tut") { muz(c, k.eA[0] + .05, k.eA[1] - .04, .2, .3 * S1(t, 3)); return true; }
      if (h === "oyna") { for (let i = 0; i < 4; i++) { const u = sar(t * .7 + i / 4, 1); muz(c, -.2 + .42 * u, -.55 - 1.9 * u * (1 - u), .15, t * 5 + i); } return true; }
      if (h === "tasi") { const a = k.eB[0] - .02, b = k.eB[1] + .14, n = kut(a - .22, b - .12, .44, .25); c.dolu(n, "mavi", 1); c(n, "mavi", 2.7, false); for (const y of [-.12, .12]) { const q = daireN(a + y, b, .075 + .01 * S1(t, 9)); c.dolu(q, "sari", 0); c(q, "sari", 2.3, true); c(daireN(a + y, b, .03), "ak", 2, true); } c([[a - .12, b - .12], [a, b - .2], [a + .12, b - .12]], "ak", 2.4, true); return true; }
    }
    if (cekim.tema === "suc" && h === "tasi") { const a = k.eB[0], b = k.eB[1] + .13, n = [[a - .17, b - .07], [a - .12, b - .12], [a + .12, b - .12], [a + .17, b - .07], [a + .17, b + .1], [a - .17, b + .1], [a - .17, b - .07]]; c.dolu(n, "mavi", 2); c(n, "mavi", 2.7, false); c([[a + .05, b - .05], [a - .04, b - .04], [a + .04, b + .02], [a - .05, b + .04]], "sari", 2.6, true); c([[a, b - .08], [a, b + .07]], "sari", 2.2, false); for (let i = 0; i < 5; i++) { const u = sar(t * .7 + i / 5, 1), q = a - .15 - .6 * u, v = b - .1 - .35 * u + .5 * u * u + .03 * S1(t, 6, i); const m = kut(q, v, .11, .065); c(m, "sari", 2, false, 1 - u); c(daireN(q + .055, v + .032, .015, .015, 6), "ak", 1.5, true, 1 - u); } return true; }
    return false;
  }
  let solgun = 1, klipAn = 0, arkaG = 0, yorgun = 0, sayac = 0, rahat = 0, taban = 0, ciktim = false;
  function boya2(n, renk, tara) {
    const yolu = new Path2D(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    n.forEach((m, i) => { i ? yolu.lineTo(m[0], m[1]) : yolu.moveTo(m[0], m[1]); x0 = Math.min(x0, m[0]); x1 = Math.max(x1, m[0]); y0 = Math.min(y0, m[1]); y1 = Math.max(y1, m[1]); }); yolu.closePath();
    doku(yolu, renk, tara && x1 - x0 >= 12 ? +tara || 1 : 0, .97 * solgun);
  }
  // Resim nerede durur: yerde, masada, tavandan sarkar, elde taşınır. Yazmayanlar gökte süzülür.
  const TIP = {};
  for (const [tip, l] of Object.entries({
    yer: "zar yatak kapi durak kaktus bavul kopru can copkutusu kilit donmedolap topac kale kilic plajsemsiye karavan tabela bisiklet besik karakoyun ayakkabi araba trafik kamyon maymun hazine davul aycicek bayrak traktor atlikarinca koltuk ev arp palmiye sandalye postakutu bank kaykay paten cizme palet tup yangintupu soba fiskiye trambolin boyakutusu cadir lastik benzinpompasi havapompasi denizfeneri teleskop kapsul totemdirek samanbalya sutgugumu yeldegirmeni siginak ruzgarhorozu canakanten tuplutv siren dinozor sarkac amfi damalibayrak benzinbidonu motorblok yagmurbotu atbasi balkavanozu mercandal yengec yosundemeti hediye",
    masa: "civciv pasta kiraz kaset mum daktilo kadeh kumsaati parfum kokteyl kartkule buket vantilator kahve kupa terazi newton kure dikis makara kutu elmas pil cuzdan kronometre cilek mikser kurabiye cerceve gecelamba ayicik cikolata termos istiridye elaynasi evrakcanta kultablasi murekkep hindistancevizi denizkabugu buz kandil ruj sakiz rulet migfer kestane uzaykaski kampsapkasi muzsalkimi durbun sepet limonata tokmak deneysisesi panckasesi samdan portakal yildizkavanozu telsiz konserve radyo topuklu kirikvazo megafon direksiyon kulaklik",
    asili: "kafes dusyakalayan kravat ceket papyon disko lamba makas kazak yagmurluk vitray tesbih kukla otelanahtari tulum dikizaynasi eldivencift polaroid kirikayna hasirsapka",
  })) for (const k of l.split(" ")) TIP[k] = tip;
  // Yürürken elde taşınabilenler: altta sallananlar ve yukarı tutulanlar.
  const ELDE = /^(bavul|evrakcanta|benzinbidonu|sepet|ayicik|sutgugumu|boyakutusu|havapompasi|ceket|fener|termos|palet|sandalet|yagmurbotu)$/, ELDEUST = /^(gul|buket|papatya|megafon|kandil|cingirak|maytap|borazan|altinmikrofon|damalibayrak|mizrak|semsiye|kelebekagi|bayrak|havaifisek|megafon|hediye|kupa|aycicek)$/, TASIR = /^(yuru|dolas|gel|git|tasi|kos)$/;
  const kutular = {};
  function resimKutu(ad) {
    if (kutular[ad]) return kutular[ad];
    const e = [X, U, A]; X = 1.35; U = 1.3; A = 1.35; const n = cizgiler({ sekil: ad, kadraj: 0, boya: 0 }, 0).filter(q => q.isik > .3).flatMap(q => q.n); [X, U, A] = e;
    return kutular[ad] = { alt: Math.max(...n.map(m => m[1])), ust: Math.min(...n.map(m => m[1])), en: Math.max(...n.map(m => Math.abs(m[0]))) };
  }
  function masaCiz(px, e, h, G) { for (const m of [[[px - e, G - h], [px + e, G - h]], [[px - e * .7, G - h], [px - e * .8, G]], [[px + e * .7, G - h], [px + e * .8, G]], [[px - e * .74, G - h * .45], [px + e * .74, G - h * .45]]]) kalem(m, TEBESIR.sari, 2.4, 1, .9 * solgun, .6); }
  function resimKoy(i, px, py, s, k, boya, t, dik) {
    if (kayit) { if (s > 3) for (let j = 0; j < 8; j++) kayit.n.push([px + Math.cos(j) * s, py + Math.sin(j) * s]); return; }
    const ad = cizim[i]?.[0]; if (!ad || s < 3) return;
    const sb = Math.round(Math.log(s) * 4), s0 = Math.exp(sb / 4), ak = i + "|" + boya + "|" + sb, yc = 1.75 * s0, px0 = Math.ceil(2 * yc * oran);
    let D = damga.get(ak); const kk = Math.min(1, k), yeniD = !D || D.ad !== ad || D.o !== oran;
    if (yeniD || (kk !== D.k ? zaman - D.z > .1 || kk === 1 : zaman - D.z > .22 && damgaHak > 0)) {
      if (!yeniD && kk === D.k) damgaHak--;
      if (!D) { if (damga.size > 36) { const e = damga.keys().next().value; D = damga.get(e); damga.delete(e); } else D = tuvalYap(); }
      if (D.c.width !== px0) D.c.width = D.c.height = px0;
      bosalt(); const ex = x, es = solgun; x = D.x; solgun = 1; basla(D.c, oran, yc, yc);
      resimCiz(ad, i, 0, 0, s0, kk, boya, t); bosalt(); x = ex; solgun = es; D.ad = ad; D.k = kk; D.o = oran; D.z = zaman;
    }
    damga.delete(ak); damga.set(ak, D);
    { const o = (dik ? .008 : .07) * S1(t, 1.1, i * 2), e = yc * s / s0, a = x.globalAlpha; x.save(); x.globalCompositeOperation = "source-over"; x.globalAlpha = Math.min(1, solgun); x.translate(px, py); x.rotate(o); x.drawImage(D.c, -e, -e, 2 * e, 2 * e); x.restore(); x.globalAlpha = a; }
  }
  const damga = new Map(); let damgaHak = 0, oran = 1;
  function resimCiz(ad, i, px, py, s, k, boya, t) {
    const eX = X, eU = U, eA = A; X = 1.35; U = 1.3; A = 1.35;
    const l = cizgiler({ sekil: ad, kadraj: 0, boya }, t); X = eX; U = eU; A = eA;
    git = m => [px + m[0] * s, py + m[1] * s], kac = q => kis((k * 1.25 - q.d * .95) / .3) * solgun;
    tohum = 130000 + i * 300;
    doldur(l, git, q => yum(.4, 1, kac(q)), s > 26);
    const w = Math.min(1.15, .5 + s / 160);
    for (const q of l) kalem(q.n.map(git), TEBESIR[q.renk], Math.max(1.2, q.w * w * olcu), Math.min(1, kac(q) * 1.5), q.isik * solgun, .6);
  }
  // Oyuncunun o andaki hali: son vuruşun hareketi, öncekinden yumuşak geçerek.
  function halBul(c, kim, t) {
    const b = kim === "b", bosta = hislen({ ...DURUS, ...OYNA.dur(t + (b ? 2 : 0)), bas: 5 }, "dur");
    let i = c.vur.length - 1; while (i > 0 && c.vur[i].t > t) i--;
    const al = j => { const v = c.vur[j]; if (!v || !v.kim.includes(kim) && !v.o) return [bosta, null, 0]; if (!v.kim.includes(kim)) { const v2 = { ...v, h: v.o, kim, o: null, eksi: v.oe }; c.vur[j].karsi ||= v2; } const asil = v; { const v = asil.kim.includes(kim) ? asil : asil.karsi; const son = c.vur[j + 1]?.t ?? c.son, u = kis((t - v.t) / Math.max(1, Math.min(3, son - v.t))), d = { ...DURUS, ...(OYNA[v.h] || OYNA.dur)(saat(v.h, t) + (b && !/^(ikidans|eltut|saril|cek|semsiye)$/.test(v.h) ? .35 : 0), u, b ? 1 : 0) }; if (v.eksi) { d.bas += 13 * S1(t, 9); d.agiz = "uz"; } return [hislen(d, v.h), v, u]; } };
    const [d, v, u] = al(i), gec = t - c.vur[i].t, k = i ? kis(gec / .42) : 1, e = k < 1 ? 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2 : 1, s = k < 1 ? karisim(al(i - 1)[0], d, e) : { ...d };
    // Yeni harekete geçerken hafifçe çöker, sonra esneyip yerine oturur. Baş şarkının vuruşuyla belli belirsiz sallanır.
    if (i && gec < .5) s.y += .05 * Math.sin(PI * gec / .5) * (1 - gec);
    if (ritim && !/^(uyu|yat|dus|uc|yuz|bat)$/.test(v?.h)) s.bas += 2.6 * (duygu.gen || 1) * Math.cos(ritim.vurus(t - ONCE) * PI / (duygu.yavas || 1));
    return { d: s, v, u, k };
  }
  // Nakaratta havada uçuşan şey duyguya göre değişir.
  function havaDok(c, sw, HS, G, t) {
    if (kayit) return;
    const ad = cekim.duygu, ciz = (n, r, w, k) => kalem(n, TEBESIR[r], w, 1, k * solgun);
    if (ad === "nese") for (let i = 0; i < 9; i++) { const u = sar(t * .22 + nk(i, c.no), 1), a = cx + (nk(i, 31) * 2 - 1) * sw + 14 * S1(t, 1.6, i); kalem(yildizN(a, G - HS * (1.02 - u), 4 + 5 * nk(i, 32), t + i), TEBESIR[RENK3[i % 3]], 1.7, 1, .8 * Math.sin(PI * u) * solgun); }
    else if (ad === "ask") for (let i = 0; i < 8; i++) { const u = sar(t * .1 + nk(i, c.no), 1), a = cx + (nk(i, 31) * 2 - 1) * sw + 20 * S1(t, 1, i), b = G - HS * 1.05 * u, s = 4 + 4 * nk(i, 32); ciz(cember(a, b, s, s, 0, 2 * PI, 9), i % 2 ? "kizil" : "sari", 1.7, .75 * Math.sin(PI * u)); }
    else if (ad === "huzun") for (let i = 0; i < 16; i++) { const u = sar(t * .5 + nk(i, c.no), 1), a = cx + (nk(i, 31) * 2 - 1) * sw * 1.15, b = G - HS * 1.1 * (1 - u); ciz([[a, b], [a - 2, b + 13]], "mavi", 2, .6 * Math.sin(PI * u)); if (u > .9) ciz(cember(a, G, 9 * (u - .9) * 10, 3, PI, 2 * PI, 6), "mavi", 1.5, .6); }
    else if (ad === "karanlik") for (let i = 0; i < 5; i++) { const u = sar(t * .13 + nk(i, c.no), 1), a = cx + (nk(i, 31) * 2 - 1) * sw, b = G - HS * (1.05 - .2 * nk(i, 33)), n = []; for (let j = 0; j < 9; j++) n.push([a + 7 * Math.sin(j * 1.9 + i), b + j * 7 + 4 * S1(t, 1.1, j + i)]); ciz(n, "ak", 1.8, .5 * Math.sin(PI * u)); }
    else if (ad === "firtina") { const k = Math.floor(t * .8), u = sar(t * .8, 1); if (u < .35) { const a = cx + (nk(k, 31) * 2 - 1) * sw, n = [[a, G - HS * 1.15]]; for (let j = 1; j < 6; j++) n.push([a + (nk(k + j, 34) - .5) * 46, G - HS * 1.15 + j * HS * .2]); ciz(n, "sari", 3, 1 - u / .35); } for (let i = 0; i < 12; i++) { const v = sar(t * .9 + nk(i, c.no), 1), a = cx + (nk(i, 31) * 2.4 - 1.2) * sw - v * 40, b = G - HS * 1.1 * (1 - v); ciz([[a, b], [a - 7, b + 15]], "ak", 1.9, .55 * Math.sin(PI * v)); } }
    else for (let i = 0; i < 10; i++) { const u = sar(t * (ad === "buruk" ? .16 : .06) + nk(i, c.no), 1), y = ad === "buruk" ? 1 - u : u, a = cx + (nk(i, 31) * 2 - 1) * sw + 26 * S1(t, .7, i) + (ad === "buruk" ? 50 * u : 0), b = G - HS * 1.05 * y; ciz([[a - 3, b], [a + 3, b - 2]], ad === "buruk" ? (i % 2 ? "kizil" : "sari") : "ak", 2.2, .7 * Math.sin(PI * u)); }
  }
  let kayit = null;
  // Oyuncuların çekim boyunca kapladığı yer, kendi boyları cinsinden: sol, sağ, tepe ve başın indiği en alçak nokta.
  function kapla(c) {
    if (c.kap) return c.kap;
    const k = {}; for (const kim of ["a", "b"]) {
      const u = k[kim] = { l: 0, r: 0, tepe: .9, bas: 9 };
      for (let i = 0; i < 9; i++) { const q = halBul(c, kim, c.t + (c.son - c.t) * i / 8), d = { ...q.d, x: q.d.ters > .5 ? -q.d.x : q.d.x }, m = d.ters > .5 ? -1 : 1, s = d.boy || 1, y = kisiYer(d); for (const [n, r] of [[y.bas, .24], [y.eA, .03], [y.eB, .03]]) { const a = n[0] * m * s; u.l = Math.min(u.l, a - r * s); u.r = Math.max(u.r, a + r * s); u.tepe = Math.max(u.tepe, (r - n[1]) * s); } u.bas = Math.min(u.bas, -y.bas[1] * s); }
    }
    // Binek ve araç, binenden geniştir.
    if (DUNYA_ESYA[cekim.tema] && c.vur.some(v => v.h === "sur" || v.o === "sur")) { k.a.l = Math.min(k.a.l, -1.04); k.a.r = Math.max(k.a.r, .96); k.b.l = Math.min(k.b.l, -.72); if (!c.iki) k.b.l = -1.04; k.a.tepe = k.b.tepe = Math.max(k.a.tepe, 1.3); }
    return c.kap = k;
  }
  // Resimler yüzlerin, ellerin ve eşyaların üstüne binmesin diye çekimin en boş yerine konur.
  function resimYeri(c, q, G, HS, sw, yay) {
    if (c.yerNo === W + "x" + H) return c.resimYer;
    const es = solgun, zs = tohum; kayit = { n: [], bas: [] };
    for (const u of [.12, .4, .65, .92]) cekimCiz(c, c.t + (c.son - c.t) * u, G, HS, sw);
    const K = kayit; kayit = null; solgun = es; tohum = zs;
    const h = HS * .07, dolu = new Set(K.n.map(m => Math.round((m[0] - cx) / h) + "," + Math.round((m[1] - G) / h))), al = [], yerler = [];
    for (const a of [-.86, -.62, -.34, 0, .34, .62, .86]) for (const b of [-.92, -.78, -.6, -.42]) yerler.push([a, b]);
    c.yerNo = W + "x" + H;
    return c.resimYer = q.o.map((o, j) => {
      if (j >= c.nesne.length || j === c.elde) return null;
      const tip = c.yerli ? TIP[cizim[c.nesne[j]]?.[0]] : "";
      if (tip === "yer" || tip === "masa") {
        const B = resimKutu(cizim[c.nesne[j]][0]), h2 = tip === "masa" ? HS * .17 : 0; let iyi = null;
        for (const k of [1, .82, .66]) for (const a of o[0] < 0 ? [-.84, -.66, .84, .66, -.48, .48] : [.84, .66, -.84, -.66, .48, -.48]) {
          const r = Math.max(o[2], tip === "yer" ? .15 : .1) * k, e = r * HS * (1 + .4 * yay), en = B.en * e, px = cx + Math.max(en - sw, Math.min(sw - en, a * sw)), py = G - h2 - (B.alt + B.ust) / 2 * e, yuk = (B.alt - B.ust) / 2 * e; let p = (1 - k) * 16 + Math.abs(a - Math.sign(a) * .84) * 4 + (Math.sign(a) === Math.sign(o[0] || 1) ? 0 : 2);
          let n = 0, d = 0; for (let u = px - en; u <= px + en; u += h) for (let v = py - yuk; v <= G - 6; v += h) { n++; if (dolu.has(Math.round((u - cx) / h) + "," + Math.round((v - G) / h))) d++; } p += 60 * d / Math.max(1, n);
          for (const m of K.bas) if (Math.abs(px - m[0]) < en + m[2] && Math.abs(py - m[1]) < yuk + m[2]) p += 30;
          for (const m of al) if (Math.abs(px - m[0]) < en + m[2] && Math.abs(py - m[1]) < yuk + h2 + m[2]) p += 30;
          if (!iyi || p < iyi[0]) iyi = [p, (px - cx) / sw, r, px, py, Math.max(en, yuk)];
        }
        if (iyi[0] < 17) { al.push(iyi.slice(3)); return [iyi[1], 0, iyi[2], tip]; }
      }
      let iyi = null;
      for (const k of [1, .8, .62]) { const e = o[2] * HS * (1 + .4 * yay) * k * 1.12; for (const y of [[o[0], o[1]], ...yerler]) {
        const ic = Math.max(0, sw - e), px = cx + Math.max(-ic, Math.min(ic, y[0] * sw)), py = G + Math.max(y[1] * HS, e - HS * 1.03); let p = Math.hypot(px - cx - o[0] * sw, py - G - o[1] * HS) / HS * 5 + (1 - k) * 14;
        const n = Math.ceil(e / h), a0 = (px - cx) / h, b0 = (py - G) / h; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (Math.hypot(a, b) * h < e && dolu.has(Math.round(a0 + a) + "," + Math.round(b0 + b))) p += 22 / (n * n);
        for (const m of K.bas) if (Math.hypot(px - m[0], py - m[1]) < e + m[2]) p += 9;
        for (const m of al) if (Math.hypot(px - m[0], py - m[1]) < e + m[2]) p += 30;
        if (!iyi || p < iyi[0] - .01) iyi = [p, (px - cx) / sw, (py - G) / HS, o[2] * k, px, py, e];
      } }
      // Yer yoksa arkadaki küçük resim hiç konmaz; sözü geçen resim her zaman görünür.
      if (iyi[0] > 30 && !(j === 0 && c.oz)) return null;
      al.push(iyi.slice(4)); return [...iyi.slice(1, 4), tip === "asili" ? tip : ""];
    });
  }
  // İkiye bölünen karenin ayracı: şarkının kendi resimleri ipe dizilir.
  let resimSay = 4;
  const kimlik = () => [...(cizim[0]?.[0] || "a")].reduce((a, h) => (a * 31 + h.codePointAt(0)) % 9973, 7);
  function ayrac(G, HS, t) {
    const k = kimlik(), tur = k % 7, r = RENK3[(k >> 3) % 4], n = [], n2 = [], e = HS * .018;
    for (let i = 0; i <= 28; i++) { const u = i / 28, y = G - HS * 1.02 * u, d = [0, e * Math.sin(u * 15 + t), i % 2 ? e : -e, 0, e * Math.sin(u * 30), e * .6 * Math.sin(u * 7 + t * .7), i % 4 < 2 ? e * .7 : -e * .7][tur]; n.push([cx + d, y]); n2.push([cx - (tur === 3 ? e * .5 : d), y]); }
    if (tur === 3) n.forEach(m => m[0] += e * .5);
    kalem(tur === 2 || tur === 6 ? n : egri(n), TEBESIR[r], 2.6, 1, solgun); if (tur === 3 || tur === 4) kalem(egri(n2), TEBESIR[RENK3[(k >> 5) % 4]], 2.2, 1, .8 * solgun);
    [.16, .42, .68, .94].forEach((u, i) => resimKoy(i % resimSay, cx + 3 * S1(t, 1.1, i), G - HS * u, HS * .052, 1, i % 3, t + i));
  }
  // Çerçeveli kare: her şarkının çerçevesi başka biçimde, köşesinde kendi resimleri.
  const yay2 = (a, b, n, r = () => 1) => Array.from({ length: n + 1 }, (_, i) => { const o = a + (b - a) * i / n; return [Math.cos(o) * r(o, i), Math.sin(o) * r(o, i)]; });
  const CERCEVE = [
    () => [[[-.95, .85], [-.95, -.2], ...yay2(PI, 2 * PI, 16).map(m => [m[0] * .95, m[1] * .8 - .2]), [.95, .85]]],
    () => [[[-.9, .8], [-1, .7], [-1, -.8], [-.88, -.94], [.88, -.94], [1, -.8], [1, .7], [.9, .8]], [[-.35, -1.25], [0, -.94], [.4, -1.3]]],
    t => [yay2(.84 * PI, 2.16 * PI, 40), ...Array.from({ length: 9 }, (_, i) => { const o = PI * (.9 + i * .15); return yay2(0, 2 * PI, 6).map(m => [Math.cos(o) * 1.07 + m[0] * .03, Math.sin(o) * 1.07 + m[1] * .03]); })],
    () => [[[-.62, .85], [-1.02, 0], [0, -1.08], [1.02, 0], [.62, .85]]],
    () => [yay2(.8 * PI, 2.2 * PI, 46, (o, i) => 1 + (i % 2 ? .09 : -.03))],
    () => [[[-.95, .85], [-.95, -.35], [-.7, -.35], [-.7, -.7], [-.35, -.7], [-.35, -1], [.35, -1], [.35, -.7], [.7, -.7], [.7, -.35], [.95, -.35], [.95, .85]]],
    () => [[[-1, .8], [-1, -.1], ...yay2(-PI / 2, PI / 2, 6).map(m => [-1 + m[0] * .14, -.24 + m[1] * .14]).reverse(), [-1, -.95], [1, -.95], ...yay2(-PI / 2, -1.5 * PI, 6).map(m => [1 + m[0] * .14, -.24 + m[1] * .14]), [1, -.1], [1, .8]]],
    () => [[[-.75, .85], [-1.05, .1], [-.6, -.92], [.6, -.92], [1.05, .1], [.75, .85]]],
    () => [yay2(.84 * PI, 2.16 * PI, 60, o => .97 + .07 * Math.abs(Math.sin(o * 4.5)))],
    t => [[[-1, .85], [-1, -1], [1, -1], [1, .85]], ...[-1, 1].map(y => Array.from({ length: 13 }, (_, i) => [y * (.98 - .2 * Math.abs(Math.sin(i * .26)) - .03 * Math.sin(i + t)), -1 + i * .15])), Array.from({ length: 17 }, (_, i) => [-1 + i / 8, -1 + .13 * Math.abs(Math.sin(i * PI / 4))])],
    () => [[[-1, .85], [-1, -1], [1, -1], [1, .85]], [[-.86, .85], [-.86, -1]], [[.86, .85], [.86, -1]], ...[-.93, .93].flatMap(a => [-.8, -.45, -.1, .25, .6].map(b => [[a - .03, b], [a + .03, b], [a + .03, b + .12], [a - .03, b + .12], [a - .03, b]]))],
    () => [yay2(.8 * PI, 2.2 * PI, 36).map(m => [m[0] * .84, m[1] * 1.02]), yay2(.8 * PI, 2.2 * PI, 36).map(m => [m[0] * .92, m[1] * 1.1])],
    () => [[[-1.02, .6], [-.9, -.8], [-.5, -.95], [0, -.88], [.5, -1.02], [1, -.8], [.94, -.1], [1.04, .6]]],
  ];
  function cerceve(G, HS, sw, t, yas) {
    const k = kimlik(), L = CERCEVE[(k >> 2) % CERCEVE.length](t), R1 = Math.min(HS * .5, sw * .92), m = G - HS * .46, renk = RENK3[(k >> 4) % 4], r2 = RENK3[((k >> 4) + 1 + k % 3) % 4];
    L.forEach((n, i) => { for (const s of i ? [1] : [1, 1.05]) kalem(n.map(a => [cx + a[0] * R1 * s, m + a[1] * R1 * s]), TEBESIR[i || s > 1 ? r2 : renk], s > 1 || i ? 1.8 : 2.8, kis(yas * 2), solgun); });
    [[-1, .8], [1, .8]].forEach((y, i) => resimKoy((k + i) % resimSay, cx + y[0] * R1, m + y[1] * R1, HS * .06, kis(yas * 1.6 - .3 * i), i, t));
  }
  // Nakaratta arkası dolar, her dönüşte biraz daha. Kimi şarkının küçük resmini taşır; hüzünlü şarkıda yalnızca geçip giderler.
  const katlar = {};
  function seyrek(ad, no, f) {
    if (kayit) return f();
    const K = katlar[ad] ||= tuvalYap(), w = tuval.width, b = Math.min(tuval.height, Math.ceil((yerG() + 60) * oran));
    if (K.no !== no || K.c.width !== w || K.c.height !== b || Math.abs(zaman - K.kare) > .12) {
      if (K.c.width !== w || K.c.height !== b) { K.c.width = w; K.c.height = b; }
      bosalt(); const ex = x; x = K.x; basla(K.c, oran); f(); bosalt(); x = ex; K.no = no; K.kare = zaman;
    }
    const a = x.globalAlpha; x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.drawImage(K.c, 0, 0, w / oran, b / oran); x.globalAlpha = a;
  }
  function dinleyenler(c, t, G, HS, sw, uzak) {
    if (kayit || cekim.tema === "derin") { if (!kayit) for (let i = 0; i < 5 + 3 * c.nakNo; i++) { const u = sar(t * .07 + nk(i, 41), 1), y = nk(i, 42), a = cx + (u * 2.6 - 1.3) * sw, b = G - HS * (.1 + .9 * y) + 6 * S1(t, 2, i), e = HS * (.018 + .014 * nk(i, 43)); kalem(egri([[a + e * 1.4, b], [a, b - e * .7], [a - e, b], [a - e * 1.8, b - e * .6], [a - e * 1.8, b + e * .6], [a - e, b], [a, b + e * .7], [a + e * 1.4, b]]), TEBESIR[RENK3[i % 4]], 2, 1, .7 * solgun); } return; }
    const ad = cekim.duygu, cosku = /^(nese|ask)$/.test(ad), n = Math.min(4 + 2 * c.nakNo + (sw > HS * .8 ? 4 : 0), 14), k = saat("dans", t);
    for (let i = 0; i < n; i++) {
      const a = cosku ? cx + ((i + .5) / n * 2 - 1) * sw * 1.02 : cx + (sar(nk(i, 44) + t * (.02 + .02 * nk(i, 45)) * (i % 2 ? 1 : -1), 1) * 2.3 - 1.15) * sw, s = HS * (.2 + .05 * nk(i, 46)), yer = G - HS * (.03 + .03 * (i % 2));
      if (uzak.some(m => Math.abs(a - m[0]) < m[1] + s * .2)) continue;
      const y = cosku ? -.07 * Math.abs(S1(k, 2.5, i * .7)) : 0, q = kalemlik(a, yer, s, i % 2 ? 1 : -1), r = RENK3[i % 3], adim = cosku ? .1 : .1 + .05 * S1(t, 4, i), es = solgun; solgun *= cosku ? .75 : .45;
      q(daireN(0, -.86 + y, .12), "ak", 2, true); if (cekim.tema === "maymun") for (const m of [-1, 1]) q(daireN(m * .16, -.87 + y, .05, .05, 7), "sari", 2, true);
      q([[0, -.73 + y], [0, -.35 + y]], r, 3.2, false); q([[-adim, 0], [0, -.35 + y], [adim, 0]], "ak", 2.3, false);
      const el = cosku ? [.2, -1 + y + .06 * S1(k, 5, i)] : [.14, -.42]; q([[-.19, (cosku ? -.95 : -.42) + y], [0, -.64 + y], el], r, 2.3, false);
      if (i % 3 === 1) resimKoy(c.nesne[i % c.nesne.length], a + el[0] * s * (i % 2 ? 1 : -1), yer + (el[1] + (cosku ? -.3 : .2)) * s, s * .17, 1, i % 3, t);
      solgun = es;
    }
  }
  function cekimCiz(c, t, G, HS, sw) {
    resimSay = c.yari ? cizim.length : cekimPlani.temel(cizim.length);
    if (cekim.tema === "garaj") return garajCiz(c, t, G, HS, sw);
    if (cekim.tema === "balo") return baloCiz(c, t, G, HS, sw);
    // Başın üstünde ya da elde büyük eşya varsa yakın çekim onu keser, orta çekime geçilir.
    const genis = c.vur.some(v => /^(uc|dusun|ruya|foto|salin|semsiye|bekle|balon|tirman|guc|uzan|sur|kapi|ayna|kork|uyu|yat|yuz|bat|dua|yalniz|kalabalik|kucuk|otur|cicek|yaz|yemek|saat|uyan|yuk|seytan|melek|kayik|film|duvar|kral|surun|solucan|ev|kamp|buyu|yagmurda|telefon|isik|ruzgar|giyin)$/.test(v.h) || v.o), kap = cekim.tema === "araba" ? null : kapla(c), q = KARE[c.kare === 2 && (genis || cekim.tema === "araba" || kap && Math.min(...(c.iki ? "ab" : c.tek || "a").split("").map(k => kap[k].bas)) < .62) ? 1 : c.kare], yay = yum(1.05, 1.6, W / H), sure = Math.max(1, c.son - c.t), p = kis((t - c.t) / sure), yas = t - c.t;
    tohum = 120000 + c.no * 400;
    x.save();
    const oto = cekim.tema === "araba", yikim = cekim.tema === "kiyamet";
    // Kıyamette yer arada bir sarsılır.
    if (yikim) { const u = sar(t, 6.5), g = u < 1.1 ? (1.1 - u) * 5 : 0; x.translate(g * S1(t, 41), g * S1(t, 47, 1)); }
    // Kamera: yaklaşır, uzaklaşır ya da kayar.
    const z = [1 + .09 * p, 1.09 - .09 * p, 1.05, 1.05, 1 + .04 * p, 1.03 + .03 * Math.sin(t * .9), 1 + .13 * yum(.35, .75, p)][c.kam], kx = [0, 0, .05, -.05, 0, .025 * Math.sin(p * 5), 0][c.kam] * sw * (1 - 2 * p), my = G - HS * .45;
    x.translate(cx + kx, my); x.scale(z, z); if (c.kam === 5) x.rotate(.014 * Math.sin(t * .8)); if (q.egik) x.rotate(q.egik * PI / 180 * (c.no % 2 ? 1 : -1)); x.translate(-cx, -my);

    const enUz = c.iki ? Math.max(oto ? 1.52 : 0, ...c.vur.map(v => UZAK[v.h] ?? .82)) : 0, YANDA = /^(saat|kamp|ev|uyan|ayna|telefon|giyin|durdur|isik|yemek|yaz|bekle|ara)$/, GENIS2 = /^(kayik|film|kamp|melek|uyan|ev)$/, yanda = !c.iki && c.vur.some(v => YANDA.test(v.h)), tam = Math.min(q.h * HS * (1 + .16 * yay), c.vur.some(v => GENIS2.test(v.h) || GENIS2.test(v.o)) ? sw * (c.iki ? 1.12 : 1.3) : 1e9), boy0 = Math.min(tam, Math.max(tam * .55, c.iki && c.kare !== 2 ? sw * 1.96 / (enUz + (oto ? 1.3 : .55)) : tam)), A0 = halBul(c, "a", t), B0 = halBul(c, "b", t);
    c.yerli ??= q.h <= 1 && !/^(uzay|deniz|sualti|vagon|kopru|cukur)$/.test(c.zemin) && !c.vur.some(v => /^(sur|yuz|bat|uc|melek|kayik)$/.test(v.h));
    if (c.elde === undefined) c.elde = oto || KILIK[cekim.tema] && cekim.tema !== "karavan" && cekim.tema !== "tren" || !c.vur.every(v => TASIR.test(v.h)) ? -1 : c.nesne.findIndex(n => ELDE.test(cizim[n][0]) || ELDEUST.test(cizim[n][0]));
    const ayniYon = h => (oto ? /^(sur|yuru|kos|zipla|dolas|eltut|tasi|uc|sarki|git)$/ : /^(sur|semsiye|kayik|film|isaret|bak|yuru|kos|uc|kork|git|tasi|yuz)$/).test(h) && B0.v, bSag = !kap ? 0 : c.vur.some(v => /^(yuz|bat)$/.test(v.h)) ? Math.max(-kap.b.l, kap.b.r) : -kap.b.l;
    const resimler = kayit ? [] : resimYeri(c, q, G, HS, sw, yay);
    const hiz = c.vur.some(v => /^(yuru|kos|sur|uc|tasi|dolas|eltut)$/.test(v.h) && v.t <= t) ? t - c.t : 0;
    // Şarkının resimleri. Sözü geçen, söylendiği anda belirir.
    c.nesne.forEach((n, j) => {
      const o = resimler[j]; if (!o) return;
      const ana = j === 0 && c.oz, bas = ana ? c.oz.t : c.t + .12 * j, k = kis((t - bas) / .55); if (k <= 0) return;
      const vurgu = ana ? 1.15 + .2 * Math.exp(-(t - bas) * 5) * Math.sin((t - bas) * 14) : 1, gel = 1 - yum(0, 1, k), yon = (c.no + j) % 3;
      if (o[3] && o[3] !== "asili") {
        // Yerde ya da masada: şekil tabanına oturur, yanından süzülmez.
        const e = o[2] * HS * (1 + .4 * yay) * (ana ? 1 + (vurgu - 1.15) : 1), h2 = o[3] === "masa" ? HS * .17 : 0, B = resimKutu(cizim[n][0]), px = cx + o[0] * sw - hiz * 7;
        if (h2) { const s0 = solgun; solgun *= Math.min(1, k * 2); masaCiz(px, Math.max(B.en * e * 1.15, 16), h2, G); solgun = s0; } else kalem(cember(px, G + 2, B.en * e * .9, 3, 0, 2 * PI, 14), TEBESIR.ak, 1.5, 1, .35 * k * solgun);
        resimKoy(n, px, G - h2 - B.alt * e - gel * 26, e, k, (c.no + j) % 3, t, true); return;
      }
      if (o[3]) { const e = o[2] * HS * (1 + .4 * yay), px = cx + o[0] * sw - hiz * 7 * (j ? .5 : 1); kalem([[px, -H * .1], [px, G + o[1] * HS + resimKutu(cizim[n][0]).ust * e]], TEBESIR.ak, 1.6, k, .55 * solgun); }
      resimKoy(n, cx + o[0] * sw + (yon === 1 ? gel * 60 * Math.sign(o[0] || 1) : 0) - hiz * 7 * (j ? .5 : 1), G + o[1] * HS - (yon === 2 ? gel * 60 : 0), o[2] * HS * (1 + .4 * yay) * vurgu * (yon ? 1 : .6 + .4 * yum(0, 1, k)), k, (c.no + j) % 3, t);
    });
    // Zemin çizgileri hareketle geriye akar.
    if (hiz && !kayit) for (let i = 0; i < 7; i++) { const a = cx - sw + sar(i * sw * .3 - hiz * 190, sw * 2); kalem([[a, G + 3], [a + 24, G + 3]], TEBESIR.ak, 2, 1, .7 * solgun); }
    // Nakaratta gökten tebeşir yıldızları süzülür.
    if (c.nakarat && c.metin) havaDok(c, sw, HS, G, t);
    let i = c.vur.length - 1; while (i > 0 && c.vur[i].t > t) i--;
    // Baş ve eller karenin dışına taşmayana kadar küçülür.
    const kimler = (c.iki ? "ab" : c.tek || "a").split(""), sig = () => { if (!kap) return boy0; let b = Math.min(boy0, HS * 1.03 / Math.max(...kimler.map(k => kap[k].tepe - (q.f || 0) / q.h))); if (q.bol && c.iki) return b; const e = b0 => c.iki ? Math.min(enUz * b0, sw * 1.15) + (q.h > 1 ? .5 : -kap.a.l + bSag) * b0 : (q.h > 1 ? .5 : 2 * Math.max(-kap[kimler[0]].l, kap[kimler[0]].r)) * b0; for (let n = 0; n < 24 && e(b) > sw * 1.86; n++) b *= .95; return b; }, boy = sig(), ayak0 = G - 2 + (q.f || 0) * boy / q.h;
    const uz = h => oto ? Math.max(1.52, UZAK[h] ?? 0) :  UZAK[h] ?? 1.2 - .55 * c.yakin, once = i ? uz(c.vur[i - 1].h) : .95, ara = (once + (uz(c.vur[i].h) - once) * yum(0, .5, t - c.vur[i].t)) * boy, dis = Math.min(ara, sw * (oto ? 1.4 : 1.15));
    const mer0 = cx + (c.iki && Math.abs(q.x) > .4 ? Math.sign(q.x) * Math.min(Math.abs(q.x) * sw, Math.max(0, sw - dis * .5 - boy * .3)) : q.x * sw);
    const yarim = kap && !c.iki ? Math.max(-kap[c.tek || "a"].l, kap[c.tek || "a"].r) * boy : 0, sol = !kap ? 0 : c.iki ? -dis / 2 + kap.a.l * boy : -yarim, sag = !kap ? 0 : c.iki ? dis / 2 + bSag * boy : yarim;
    const mer = kap && q.h < 1 && sag - sol < sw * 1.94 ? Math.max(cx - sw * .95 - sol, Math.min(cx + sw * .95 - sag, mer0)) : mer0;
    // Tek kişilik çekimde öteki ufukta görünür. Hikâye ilerledikçe yaklaşır, ayrılıkta arkasını dönüp gider.
    if (!c.iki && /^[016]$/.test(c.kare) && !c.vur.some(v => /^(sur|kork|ayna|yaz|yemek|kalabalik|kapi|uyu|yat|yalniz|bat|yuz|tirman|bekle|uc|uyan|saat|film|ev|kayik|kamp|duvar|surun|solucan)$/.test(v.h))) {
      const a = c.tek === "b", yan2 = c.no % 2 ? -1 : 1, s = boy * (.26 + .3 * c.yakin), kacis = cekim.sonu === "ayrilik" && c.perde === 2, px = cx + yan2 * sw * (.86 - .12 * c.yakin + (kacis ? .1 * p : 0));
      const d = { ...DURUS, ...(kacis ? OYNA.yuru(saat("yuru", t)) : c.perde === 0 ? OYNA.dur(t) : c.perde === 1 ? { ...OYNA.bak(t) } : { ...OYNA.dur(t), kA: [150, 175 + 22 * S1(saat("dans", t), 5)], goz: "mutlu" }) }, es = solgun;
      solgun *= .55 + .3 * c.yakin; kisi(kalemlik(px, ayak0 - HS * .035 * (1 - c.yakin), s, (c.perde === 0 || kacis ? 1 : -1) * yan2), d, oyuncu[a ? 0 : 1]); solgun = es;
    }
    // Kalabalık arkada, ufacık.
    if (c.vur.some(v => v.h === "kalabalik")) for (let n = 0; n < 7; n++) { const a = cx - sw * .9 + n * sw * .3; if ((c.iki ? [mer - dis / 2, mer + dis / 2] : [mer]).some(m => Math.abs(a - m) < boy * .2)) continue; const s = boy * (.42 + .1 * nk(n, 8)); const ck = kalemlik(a, G - 4 - (n % 2) * 10, Math.min(s, HS * .3), n % 2 ? 1 : -1); const y = -.05 * Math.abs(S1(t, 5, n)); ck(daireN(0, -.85 + y, .13), "ak", 2, true); if (cekim.tema === "maymun") for (const k of [-1, 1]) ck(daireN(k * .17, -.86 + y, .05, .05, 8), "sari", 2, true); ck([[0, -.72 + y], [0, -.35 + y]], RENK3[n % 3], 3.4, false); ck([[-.22, -.95 + y + .05 * S1(t, 5, n)], [0, -.62 + y], [.22, -.95 + y]], RENK3[n % 3], 2.4, false); ck([[-.1, 0], [0, -.35 + y], [.1, 0]], "ak", 2.4, false); }
    if (c.nakarat && c.metin && !c.vur.some(v => v.h === "kalabalik") && !oto) seyrek("dinleyen" + c.no % 2, c.no, () => dinleyenler(c, t, G, HS, sw, [...(c.iki ? [[mer - dis / 2, boy * .3], [mer + dis / 2, boy * .3]] : [[mer, boy * .34]]), ...resimler.filter(o => o?.[3] && o[3] !== "asili").map(o => [cx + o[0] * sw, o[2] * HS * 1.2])]));
    const yuzler = [], koy = (kim, H0, px, yon) => {
      const s = boy * (H0.d.boy || 1), ters = H0.d.ters > .5 ? -1 : 1, yuzen = c.iki && /^(yuz|bat)$/.test(H0.v?.h) ? Math.max(0, 1.25 - dis / boy) * boy : 0, ayak = ayak0 + (kim === "a" ? -.62 : .1) * yuzen, c1 = kalemlik(px, ayak, s, yon * ters), d = { ...H0.d, x: H0.d.ters > .5 ? -H0.d.x : H0.d.x };
      { const y = kisiYer(d).bas, m = [px + y[0] * s * yon * ters, ayak + y[1] * s, s * .19]; yuzler.push(m); if (kayit) kayit.bas.push(m); }
      const arkada = H0.v && /^(salin|otur|tirman|kapi|dua|yalniz|parla|bekle|balon|semsiye|kucuk|guc|melek|film|duvar|saat|ev)$/.test(H0.v.h), ek = k => {
        // Eldeki: şarkının kendi eşyası, kutu yerine.
        if (c.elde >= 0 && kim === (c.tek || "a") && H0.v && TASIR.test(H0.v.h)) { const n = c.nesne[c.elde], ad = cizim[n][0], B = resimKutu(ad), e = s * .105, [a, b] = ELDE.test(ad) ? k.eB : k.eA; AKSESUAR.yuru(c1, k, t); resimKoy(n, px + a * s * yon * ters, ayak + b * s - (ELDE.test(ad) ? B.ust : B.alt * .8) * e, e, 1, c.no % 3, t, true); return; }
        if (!H0.v || H0.k < .5 || !AKSESUAR[H0.v.h] && !oto) return;
        // İkisi aynı şeyi yapıyorsa eşya ortaktır: tek balon, tek fotoğraf, tek araba.
        if (kim === "b" && c.iki && H0.v.kim === "ab" && /^(dusun|ruya|foto|tut|uzan|bekle|semsiye|yemek|ayna|yaz|kork|sur|kapi|konus|evet|hayir|kayik|film|harita|kamp|saat|ev|telefon|oku|ara|uyan|nefes)$/.test(H0.v.h) && !(H0.v.h === "uyan")) return;
        if (cekim.tema && temaEsya(H0.v.h, c1, k, saat(H0.v.h, t))) return;
        (AKSESUAR[H0.v.h] || (() => {}))(c1, k, /^(uyu|dusun|ruya|bekle|balon|agla|yagmur|semsiye|kork|parla|saat|telefon|ev|kamp|film|melek|nefes|para|at|uyan|solucan|hayalet)$/.test(H0.v.h) ? t : saat(H0.v.h, t), H0.u, kim === "b" && c.iki ? 1 : 0, (a, b, e) => { let g = px + a * s * yon * ters, h = ayak + b * s; if (!kayit) for (const m of yuzler) { const u = Math.hypot(g - m[0], h - m[1]) || 1, en = m[2] + e * s * 1.1; if (u < en) { g = m[0] + (g - m[0]) / u * en; h = m[1] + (h - m[1]) / u * en; } } resimKoy(c.nesne[0], g, h, e * s, 1, c.no % 3, t); }, c.iki && H0.v.kim === "ab"); if (H0.v.eksi) carpi(c1, k.bas[0] + .3, k.bas[1] - .22, .075, kis((t - H0.v.t) * 2.5)); };
      if (arkada) { const e = solgun, kk = kisiYer(d); ek(kk); solgun = e; kisi(c1, d, oyuncu[kim === "a" ? 0 : 1]); }
      else ek(kisi(c1, d, oyuncu[kim === "a" ? 0 : 1]));
    };
    if (q.bol && c.iki) {
      const e = Math.min(sw * .5, boy * .8); koy("a", A0, cx - e, 1); koy("b", B0, cx + e, -1);
      if (!kayit) ayrac(G, HS, t);
    } else if (c.iki) {
      // Sarılırken önde duran öndekini örter.
      koy("b", B0, mer + dis / 2, ayniYon(c.vur[i].h) ? 1 : -1); koy("a", A0, mer - dis / 2, 1);
    } else { const yon = q.x > .2 ? -1 : q.x < -.2 ? 1 : c.no % 2 ? 1 : -1; koy(c.tek === "b" ? "b" : "a", c.tek === "b" ? B0 : A0, yanda ? yon * Math.max(Math.min(yon * mer, yon * cx + sw - boy * .8), yon * cx - sw * .95 + boy * .3) : mer, yon); }
    if (q.iris && !kayit) cerceve(G, HS, sw, t, yas);
    x.restore();
  }
  // Elin ve başın yeri, çizmeden.
  function kisiYer(d) { const bos = () => {}; bos.dolu = bos; return kisi(bos, d, oyuncu[0]); }
  const GEC = .42;
  function klip(t, gor) {
    let i = cekim.findLastIndex(c => c.t <= t); if (i < 0) i = 0;
    const c = cekim[i], e = cekim[i - 1], G = yerG(), HS = Math.min(G - Math.max(34, H * .06), 620, W * 1.18), sw = Math.min(W * .5 - 6, HS * (1.35 + .6 * yum(1.05, 1.6, W / H))), u = e ? kis((t - c.t) / GEC) : 1, k = yum(0, 1, u), es = solgun;
    x.save(); x.beginPath(); x.rect(0, 0, W, G + 9); x.clip();
    const katman = (q, zam, f) => { x.save(); f(); solgun = es * gor * (katman.a ?? 1); cekimCiz(q, zam, G, HS, sw); x.restore(); };
    const yap = (q, zam, a, f = () => {}) => { if (a <= .02) return; katman.a = a; katman(q, zam, f); }, buyut = s => () => { x.translate(cx, G - HS * .5); x.scale(s, s); x.translate(-cx, -(G - HS * .5)); };
    if (u >= 1) yap(c, t, 1);
    else if (c.gecis === 0 || c.gecis === 3) { const y = c.gecis ? -1 : 1; yap(e, t, 1 - k * .5, () => x.translate(-y * k * W, 0)); yap(c, t, 1, () => x.translate(y * (1 - k) * W, 0)); }
    else if (c.gecis === 1) { yap(e, t, 1 - k, buyut(1 + k * 1.1)); yap(c, t, k, buyut(.55 + .45 * k)); }
    else if (c.gecis === 2) { yap(e, t, 1 - k * .5, () => x.translate(0, k * G)); yap(c, t, 1, () => x.translate(0, -(1 - k) * G)); }
    else if (c.gecis === 4) {
      // Silgi: eskisi soldan sağa silinir, arkasından yenisi çıkar.
      const a = -60 + (W + 120) * k; yap(e, t, 1, () => { x.beginPath(); x.moveTo(a + 40, 0); x.lineTo(W, 0); x.lineTo(W, H); x.lineTo(a - 40, H); x.clip(); }); yap(c, t, 1, () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(a + 40, 0); x.lineTo(a - 40, H); x.lineTo(0, H); x.clip(); });
      for (let j = 0; j < 5; j++) kalem([[a + 34 - j * 9, j * 5], [a - 44 - j * 9, G]], TEBESIR.ak, 3, 1, .22 * gor);
    } else { const R1 = Math.hypot(W / 2, G) * 1.05, m = G - HS * .45; yap(e, t, 1 - k * .7, () => {}); yap(c, t, 1, () => { x.beginPath(); x.arc(cx, m, R1 * k, 0, 2 * PI); x.clip(); x.globalCompositeOperation = "destination-out"; x.globalAlpha = 1; x.fillRect(0, 0, W, H); x.globalCompositeOperation = "source-over"; }); }
    solgun = es; x.restore();
    if (cekim.tema === "suc") { const e2 = solgun; solgun = gor; oyunEkrani(c, t); solgun = e2; }
  }
  // Sözün anlamını tam karşılayan hareketler.
  Object.assign(OYNA, {
    telefon: t => ({ kA: [66, 176], kB: [-30, 24 + 10 * S1(t, 3)], bas: -5 + 4 * S1(t, 2), agiz: S1(t, 7) > 0 ? "ac" : "duz" }),
    uyan: t => ({ y: .16, kA: [158 + 8 * S1(t, 2), 186], kB: [-158 + 8 * S1(t, 2), -186], bA: [90, 84], bB: [86, 84], bas: -12, goz: S1(t, 1.4) > 0 ? "kapali" : "acik", agiz: "ac" }),
    saat: t => ({ kA: [112 + 5 * S1(t, 6), 130], kB: [-40, 46], bA: [14, 6 + 10 * Math.max(0, S1(t, 7))], lean: 4, goz: "saskin", agiz: "o" }),
    anlas: t => ({ kA: [66 + 7 * S1(t, 5), 92 + 9 * S1(t, 5)], kB: [-20, 4], lean: 4, goz: "mutlu" }),
    yuk: t => ({ y: .03 + .01 * S1(t, 11), kA: [152, 184], kB: [-152, -184], bA: [34, -8], bB: [-34, -4], lean: 2 * S1(t, 5), goz: "kizgin", agiz: "duz" }),
    ruzgar: t => ({ ...ADIM(t * .6), kA: [74, 168], kB: [-50 - 8 * S1(t, 8), -70 - 14 * S1(t, 9)], lean: 20 + 2 * S1(t, 5), bas: 10, goz: "kapali", agiz: "duz" }),
    seytan: t => ({ kA: [76, 118 + 5 * S1(t, 3)], kB: [-46, 42], lean: -3, bas: 6 * S1(t, 2), goz: "mutlu", agiz: "ac" }),
    melek: t => ({ y: -.2 + .04 * S1(t, 1.6), kA: [70 + 8 * S1(t, 1.6), 100], kB: [-70 - 8 * S1(t, 1.6), -100], bA: [6, -10], bB: [-4, -24], goz: "mutlu" }),
    hayalet: t => ({ y: -.14 + .05 * S1(t, 1.7), x: .05 * S1(t, .9), kA: [88, 78], kB: [-60, -76], bas: 6 * S1(t, 1.2), goz: "saskin", agiz: "o" }),
    maske: t => ({ kA: [64, 152 + 6 * S1(t, 1.6)], kB: [-44, 40], lean: -4, bas: 4 * S1(t, 1.6), goz: "acik", agiz: "duz" }),
    surun: t => ({ y: .1, rot: 74, kA: [150 + 22 * S1(t, 3), 166], kB: [126 - 22 * S1(t, 3), 156], bA: [30 + 24 * S1(t, 3), -20], bB: [30 - 24 * S1(t, 3), -30], bas: -48, goz: "yas", agiz: "duz" }),
    giyin: t => ({ kA: [78, 104 + 4 * S1(t, 2)], kB: [-30, 60], bas: 8 * S1(t, 1.4), goz: "acik", agiz: "duz" }),
    yuzuk: (t, u, b) => b ? { kA: [50, 156], kB: [44, 150], lean: -4, y: -.02 * Math.abs(S1(t, 6)), goz: "saskin", agiz: "ac" } : { y: .17, kA: [88, 100], kB: [-28, -4], bA: [86, -4], bB: [-4, -88], bas: -14, goz: "mutlu" },
    kayik: t => ({ y: .17, kA: [70 + 22 * S1(t, 2), 92 + 14 * S1(t, 2)], kB: [62 + 22 * S1(t, 2), 88 + 14 * S1(t, 2)], bA: [96, 50], bB: [88, 40], lean: -8 * S1(t, 2), agiz: "duz" }),
    film: t => ({ ...OYNA.otur(t), kB: [30, 130 + 14 * Math.max(0, S1(t, 1.5))], bas: -8, goz: "acik", agiz: S1(t, .8) > 0 ? "o" : "gul" }),
    duvar: t => ({ x: -.05, lean: -9, kA: [-22, -6], kB: [-44, -30], bA: [20, 4], bB: [10, -6], bas: 6 * S1(t, 3), goz: "saskin", agiz: "dalga" }),
    ip: (t, u, b) => b ? { lean: -6, kA: [88 + 6 * S1(t, 3), 100 + 8 * S1(t, 3)], kB: [-40, 44], goz: "mutlu" } : { lean: 8 + 4 * S1(t, 3), kA: [12, 6], kB: [-8, -4], bas: 5 * S1(t, 3), bB: [-16, -34], goz: "saskin", agiz: "dalga" },
    bebek: t => ({ kA: [46, 104 + 4 * S1(t, 1.6)], kB: [36, 100 + 4 * S1(t, 1.6)], lean: 4 * S1(t, 1.6), bas: 18, goz: "kapali", agiz: "duz" }),
    kral: t => ({ kA: [70, 150 + 3 * S1(t, 1.5)], kB: [-44, 40], lean: -4, bas: -6, goz: "acik", agiz: "gul" }),
    doktor: t => ({ kA: [64 + 5 * S1(t, 2), 98], kB: [-16, -6], lean: 5, bas: 6, goz: "acik", agiz: "gul" }),
    solucan: t => ({ y: .2, rot: 88, kA: [-14, -20], kB: [20, 26], bA: [6, 4], bB: [-6, -4], goz: "saskin", agiz: "dalga", bas: 4 * S1(t, 3) }),
    harita: t => ({ kA: [56, 104 + 3 * S1(t, 2)], kB: [46, 98], bas: 18 + 5 * S1(t, 1.1), agiz: "duz" }),
    at: t => { const s = sar(t * .6, 1), v = s < .3 ? s / .3 : Math.max(0, 1 - (s - .3) / .5); return { kA: [-60 + 170 * v, -100 + 210 * v], kB: [30 - 50 * v, 40], lean: -8 + 22 * v, bA: [22, 6], bB: [-24, -36], goz: "kizgin", agiz: "duz" }; },
    gozgoze: t => ({ lean: 6, kA: [26, 40 + 4 * S1(t, 1.3)], kB: [-12, -2], bas: 3 * S1(t, .9), goz: "acik" }),
    sirt: t => ({ ters: 1, kA: [34, 122], kB: [26, 112], lean: -3, bas: 12 + 2 * S1(t, 1), goz: "yas", agiz: "uz" }),
    kamp: t => ({ y: .22, kA: [76 + 4 * S1(t, 2), 92], kB: [64, 88], bA: [118, 18], bB: [108, 10], lean: 6, bas: 6, goz: "acik", agiz: "gul" }),
    para: t => ({ kA: [58, 112 - 12 * Math.max(0, S1(t, 5))], kB: [44, 96], lean: 4, bas: 4, goz: "acik", agiz: "duz" }),
    fisilda: (t, u, b) => b ? { lean: 7, kA: [64, 168], kB: [-14, 0], bas: 8, goz: "saskin", agiz: "o" } : { lean: 10, kA: [66, 142], kB: [-18, 0], bas: 4, goz: "kapali", agiz: S1(t, 8) > 0 ? "ac" : "duz" },
    oku: t => ({ kA: [58, 112], kB: [46, 104], bas: 16 + 5 * S1(t, 1.6), agiz: "duz" }),
    ara: t => ({ ...ADIM(t * .6), kA: [74 + 12 * S1(t, 1.6), 98 + 12 * S1(t, 1.6)], kB: [-30, 20], lean: 14, bas: 8 + 8 * S1(t, 1.6), agiz: "duz" }),
    durdur: t => ({ kA: [88, 96], kB: [-26, 8], lean: -4 + S1(t, 5), bas: 4 * S1(t, 4), goz: "acik", agiz: "ac" }),
    buyu: t => ({ kA: [100 + 26 * S1(t, 2.4), 124 + 34 * S1(t, 2.4)], kB: [-54, -80], lean: 4 * S1(t, 2.4), goz: "mutlu", agiz: "ac" }),
    isik: t => ({ kA: [88 + 4 * S1(t, 1.6), 112], kB: [-24, 0], ...ADIM(t * .4), goz: "acik" }),
    nefes: t => ({ kA: [28 + 20 * S1(t, 1.3), 120], kB: [-24 - 18 * S1(t, 1.3), -50], lean: -5 * S1(t, 1.3), bas: -10 - 8 * S1(t, 1.3), goz: "kapali", agiz: S1(t, 1.3) > 0 ? "o" : "duz" }),
    ev: t => ({ kA: [112 + 8 * S1(t, 5), 140], kB: [84, 120 + 8 * S1(t, 5)], lean: 8, bas: -4, goz: "saskin", agiz: "ac" }),
    yagmurda: t => ({ kA: [104, 128], kB: [-104, -128], bas: -24, lean: -4, goz: "kapali", agiz: "duz" }),
    gitar: t => ({ kA: [34, 104 + 16 * S1(t, 8)], kB: [-62, -128], lean: 4 * S1(t, 2), bas: 8 * S1(t, 4), goz: "kapali", agiz: S1(t, 4) > 0 ? "ac" : "gul" }),
    ucak: t => OYNA.uc(t),
    radyo: t => ({ kA: [74, 96 + 6 * S1(t, 4)], kB: [30, 80], lean: 7, bas: 8 }),
    direksiyon: t => ({ kA: [70 + 26 * Math.max(0, S1(t, 8)), 110 - 20 * Math.max(0, S1(t, 8))], kB: [64 + 26 * Math.max(0, -S1(t, 8)), 106 - 20 * Math.max(0, -S1(t, 8))], lean: 5, bas: 9 * S1(t, 8), goz: "kapali", agiz: "ac" }),
  });
  Object.assign(TEMPO, { anlas: [5, 2], yuk: [5, 2], ruzgar: [3.6, 2], surun: [3, 4], kayik: [2, 4], buyu: [2.4, 4], isik: [2.4, 4], ara: [3.6, 2], gitar: [8, 2], direksiyon: [8, 2] });
  Object.assign(UZAK, { anlas: .56, uc: 1, yuzuk: .68, kayik: .55, film: .46, ip: .82, gozgoze: .46, sirt: .34, kamp: 1.04, fisilda: .36, telefon: 1.1, uyan: 1.4, ev: 1.3, harita: .62, saat: 1.15, bebek: .8, ayna: 1.2, surun: 1.3, solucan: 1.5, nefes: .8, duvar: .8 });
  const dalgaN = (a, b, e, y, t, q = 9) => Array.from({ length: q }, (_, i) => [a + e * i / (q - 1), b + y * S1(t, 3, i * 1.3)]);
  const doluN = (c, n, renk, tara, w = 2.5) => { c.dolu(n, renk, tara); c(n, renk, w, false); };
  Object.assign(AKSESUAR, {
    telefon(c, k, t) { const [a, b] = k.eA; doluN(c, kut(a - .035, b - .11, .065, .16), "mavi", 2); for (let i = 1; i < 4; i++) c(cember(a + .05, b - .08, .05 + .05 * i, .05 + .05 * i, -1, .8, 8), "sari", 2.2, true, S1(t, 6, -i) > 0 ? 1 : .25); },
    uyan(c, k, t) { doluN(c, kut(-.34, -.62, .07, .62), "sari", 1); doluN(c, [[-.27, -.24], [.06, -.3], [.3, -.34], [.66, -.25], [.72, -.06], [-.27, -.06], [-.27, -.24]], "kizil", 2); c([[.72, -.3], [.72, 0]], "sari", 3.4, false); c([[-.27, -.04], [.72, -.04]], "sari", 3, false); const a = .5, b = -1.02; c(daireN(a, b, .1), "sari", 2.6, true); isinlar(c, a, b, .14, .22, 10, t); },
    saat(c, k, t) { const a = .5, b = -.98, q = .2 + .006 * S1(t, 12), n = daireN(a, b, q, q, 22); c.dolu(n, "ak", 0); c(n, "ak", 3, true); for (let i = 0; i < 12; i++) { const o = i * PI / 6; c([[a + Math.sin(o) * q * .82, b - Math.cos(o) * q * .82], [a + Math.sin(o) * q * .93, b - Math.cos(o) * q * .93]], "ak", 2, false); } for (const [v, l, r] of [[3.2, .78, "kizil"], [.27, .5, "sari"]]) c([[a, b], [a + Math.sin(t * v) * q * l, b - Math.cos(t * v) * q * l]], r, 3, false); },
    anlas(c, k, t, u, b) { if (!b) for (let i = -2; i < 3; i++) c([[k.eA[0] + .03 + i * .035, k.eA[1] - .08], [k.eA[0] + .03 + i * .06, k.eA[1] - .14]], "sari", 2.2, false); },
    yuk(c, k, t) { const b = Math.min(k.eA[1], k.eB[1]) - .16, n = [[-.42, b + .13], [-.48, b - .05], [-.3, b - .22], [-.02, b - .27], [.28, b - .22], [.47, b - .03], [.4, b + .14], [0, b + .17], [-.42, b + .13]]; doluN(c, n, "ak", 2, 3); c([[-.2, b - .1], [-.05, b], [-.1, b + .08]], "ak", 2, false); for (const y of [-1, 1]) c([[k.bas[0] + y * .17, k.bas[1] - .04], [k.bas[0] + y * .23, k.bas[1] + .02 + .03 * S1(t, 5)]], "mavi", 2.4, false); },
    ruzgar(c, k, t) { for (let i = 0; i < 7; i++) { const u = sar(t * .9 + i * .29, 1), a = .95 - 1.9 * u, b = -.12 - i * .15; c([[a, b], [a - .16, b - .02], [a - .3, b + .01], [a - .36, b - .05], [a - .31, b - .08]], i % 3 ? "ak" : "mavi", 2.2, true, .9); } for (let i = 0; i < 3; i++) { const u = sar(t * .7 + i / 3, 1); c(daireN(.9 - 1.8 * u, -.35 - i * .25 + .08 * S1(t, 5, i), .035, .018, 7), "sari", 2, true); } },
    seytan(c, k, t) { const [a, b] = k.bas; for (const y of [-1, 1]) doluN(c, [[a + y * .05, b - .13], [a + y * .15, b - .27], [a + y * .13, b - .1]], "kizil", 2); const q = k.eA; c([[q[0], 0], [q[0], q[1] - .3]], "kizil", 3, false); c([[q[0] - .09, q[1] - .4], [q[0] - .09, q[1] - .28], [q[0] + .09, q[1] - .28], [q[0] + .09, q[1] - .4]], "kizil", 3, false); c([[q[0], q[1] - .28], [q[0], q[1] - .44]], "kizil", 3, false); const w = .05 * S1(t, 3); c([[-.06, -.42], [-.24, -.3], [-.3, -.44 + w], [-.42, -.5 + w]], "kizil", 3, true); doluN(c, [[-.4, -.56 + w], [-.5, -.52 + w], [-.42, -.45 + w], [-.4, -.56 + w]], "kizil", 2); },
    melek(c, k, t) { const [a, b] = k.bas, f = .06 * S1(t, 4); for (const y of [-1, 1]) { const n = [[y * .05, b + .24], [y * .28, b - .02 - f], [y * .55, b - .06 - f], [y * .6, b + .12], [y * .48, b + .24], [y * .36, b + .34], [y * .2, b + .42], [y * .05, b + .34]]; c.dolu(egri(n), "ak", 1); c(n, "ak", 2.6, true); c([[y * .16, b + .22], [y * .46, b + .1 - f]], "ak", 1.8, true); } c(daireN(a, b - .21, .13, .035, 16), "sari", 3.2, true); },
    hayalet(c, k, t) { const [a, b] = k.bas, n = [[a - .24, b + .62]]; for (let i = 0; i < 13; i++) { const o = PI + i * PI / 12; n.push([a + Math.cos(o) * .22, b + Math.sin(o) * .22]); } n.push([a + .26, b + .6]); for (let i = 0; i < 6; i++) n.push([a + .18 - i * .08, b + (i % 2 ? .66 : .56) + .02 * S1(t, 4, i)]); n.push(n[0]); c.dolu(n, "ak", 1); c(n, "ak", 2.8, true); for (const y of [-1, 1]) c(daireN(a + .04 + y * .07, b - .01, .03, .05, 9), "ak", 3.4, true); c(daireN(a + .04, b + .12, .03, .04, 8), "ak", 2.4, true); },
    maske(c, k, t) { const a = k.eA[0] + .07, b = k.eA[1] - .12, n = [[a - .1, b - .1], [a, b - .13], [a + .1, b - .1], [a + .09, b + .04], [a, b + .13], [a - .09, b + .04], [a - .1, b - .1]]; c.dolu(egri(n), "sari", 2); c(n, "sari", 2.8, true); for (const y of [-1, 1]) c([[a + y * .045 - .025, b - .03], [a + y * .045, b - .05], [a + y * .045 + .025, b - .03]], "ak", 2.6, true); c([[a - .05, b + .03], [a, b + .07], [a + .05, b + .03]], "ak", 2.6, true); },
    surun(c, k, t) { for (let i = 0; i < 4; i++) { const u = sar(t * .6 + i / 4, 1); c([[-.3 - .5 * u, -.02], [-.42 - .5 * u, -.02]], "ak", 2, false, .8); } },
    giyin(c, k, t) { const [a, b] = k.eA, q = a + .14; c([[a, b - .02], [q, b - .07], [q + .15, b + .03], [q - .15, b + .03], [q, b - .07]], "ak", 2.4, false); const n = [[q - .08, b + .01], [q + .08, b + .01], [q + .2, b + .1], [q + .15, b + .18], [q + .1, b + .15], [q + .1, b + .4], [q - .1, b + .4], [q - .1, b + .15], [q - .15, b + .18], [q - .2, b + .1], [q - .08, b + .01]]; doluN(c, n, "mavi", 2); c([[q, b + .03], [q, b + .38]], "ak", 1.8, false); },
    yuzuk(c, k, t, u, b) { if (b) return; const a = k.eA[0] + .06, q = k.eA[1] - .02; doluN(c, kut(a - .07, q - .03, .14, .07), "kizil", 2); c([[a - .07, q - .03], [a - .1, q - .15], [a + .04, q - .17]], "kizil", 2.4, false); c(daireN(a, q - .08, .04, .045, 12), "sari", 3, true); isinlar(c, a, q - .15, .05, .12, 8, t); },
    kayik(c, k, t, u, b, nesne, ikili) { const e = ikili ? 1.08 : .6, s = .012 * S1(t, 2), n = [[-.52, -.26 + s], [e, -.26 - s], [e - .18, 0], [-.32, 0], [-.52, -.26 + s]]; doluN(c, n, "sari", 2, 3); c([[-.46, -.18 + s], [e - .05, -.18 - s]], "sari", 2, false); const o = .25 * S1(t, 2); c([[k.eA[0], k.eA[1]], [k.eA[0] + .3 + o, .1]], "ak", 3.2, false); c(daireN(k.eA[0] + .32 + o, .12, .05, .09, 10), "ak", 2.4, true); for (let j = 0; j < 2; j++) c(dalgaN(-.8, .03 + j * .07, e + 1.1, .02, t + j, 15), "mavi", 2.6, true); },
    film(c, k, t, u, b, nesne, ikili) { const m = ikili ? .25 : .1, n = kut(m - .62, -1.66, 1.24, .68); c.dolu(n, "ak", 0); c(n, "ak", 3, false); const f = S1(t, 17) > 0 ? 1 : .7; c(kut(m - .57, -1.61, 1.14, .58), "mavi", 1.8, false, f); nesne(m - .2, -1.3, .2); const h = m + .3 + .03 * S1(t, 3); c(daireN(h, -1.42, .06), "sari", 2.2, true, f); c([[h, -1.36], [h, -1.18], [h - .05, -1.06]], "sari", 2.4, false, f); c([[h, -1.18], [h + .05, -1.06]], "sari", 2.4, false, f); for (const y of [-1, 1]) c([[m + y * .57, -.98], [m + y * .16, -.3]], "ak", 1.5, false, .3 * f); AKSESUAR.otur(c, k, t); },
    duvar(c, k, t) { const n = kut(-.56, -1.3, .34, 1.3); c.dolu(n, "kizil", 1); c(n, "kizil", 2.8, false); for (let i = 1; i < 9; i++) { const y = -1.3 + i * .145; c([[-.56, y], [-.22, y]], "kizil", 1.8, false); c([[i % 2 ? -.44 : -.34, y - .145], [i % 2 ? -.44 : -.34, y]], "kizil", 1.8, false); } },
    ip(c, k, t, u, b, nesne, ikili) { if (!b) { const g = .02 * S1(t, 3); for (let i = 0; i < 4; i++) c(daireN(.02, -.34 - i * .09, .17, .035, 14), "kizil", 2.8, true); if (ikili) c([[.18, -.6], [.35, -.55 + g], [.5, -.58 - g], [.82 - .28, -.62]], "kizil", 2.8, true); else c([[.18, -.6], [.5, -.8 + g], [.9, -1]], "kizil", 2.8, true); } },
    bebek(c, k, t) { const a = k.eA[0] + .02, b = k.eA[1] - .07, n = [[a - .2, b + .03], [a - .1, b - .07], [a + .07, b - .1], [a + .17, b - .03], [a + .12, b + .09], [a - .08, b + .11], [a - .2, b + .03]]; c.dolu(egri(n), "ak", 2); c(n, "ak", 2.7, true); const q = daireN(a + .08, b - .03, .07); c.dolu(q, "sari", 0); c(q, "sari", 2.4, true); c([[a + .05, b - .03], [a + .07, b - .025]], "sari", 2, false); c([[a + .1, b - .03], [a + .12, b - .025]], "sari", 2, false); },
    kral(c, k, t) { const [a, b] = k.bas, n = [[a - .13, b - .11], [a - .16, b - .28], [a - .07, b - .2], [a, b - .32], [a + .07, b - .2], [a + .16, b - .28], [a + .13, b - .11], [a - .13, b - .11]]; doluN(c, n, "sari", 2, 3); const q = k.eA; c([[q[0], 0], [q[0], q[1] - .26]], "sari", 3.2, false); c(daireN(q[0], q[1] - .31, .05), "kizil", 2.6, true); isinlar(c, a, b - .22, .22, .28, 9, t); const w = .03 * S1(t, 2); c([[-.1, -.68], [-.3, -.35], [-.46 + w, 0]], "kizil", 3, true); c([[-.46 + w, 0], [-.12, -.02]], "kizil", 2.6, false); },
    doktor(c, k, t) { const [a, b] = k.bas, q = k.eA; c([[a - .08, b + .14], [a + .02, b + .3], [q[0] * .6, q[1] + .1], [q[0] + .03, q[1]]], "ak", 2.8, true); c(daireN(q[0] + .05, q[1], .035), "ak", 3, true); const e = k.eB[0] - .02, f = k.eB[1] + .13, n = kut(e - .14, f - .08, .28, .2); doluN(c, n, "kizil", 1); c([[e - .05, f + .02], [e + .05, f + .02]], "ak", 4, false); c([[e, f - .03], [e, f + .07]], "ak", 4, false); },
    solucan(c, k, t) { for (let i = 0; i < 6; i++) { const a = -.62 + i * .24 + .03 * S1(t, 1.5, i), b = -.16 - .11 * (i % 3) , n = []; for (let j = 0; j < 8; j++) n.push([a + j * .028, b + .03 * S1(t, 6, j * 1.2 + i)]); c(n, i % 2 ? "kizil" : "sari", 4.2, true); c([[n[7][0], n[7][1] - .012], [n[7][0], n[7][1] - .006]], "ak", 3, false); } },
    harita(c, k, t) { const a = k.eA[0], b = k.eA[1], n = [[a - .17, b - .22], [a - .05, b - .18], [a + .07, b - .22], [a + .19, b - .18], [a + .19, b + .08], [a + .07, b + .04], [a - .05, b + .08], [a - .17, b + .04], [a - .17, b - .22]]; c.dolu(n, "ak", 0); c(n, "ak", 2.6, false); for (const q of [-.05, .07]) c([[a + q, b - .2], [a + q, b + .06]], "ak", 1.5, false); c([[a - .13, b], [a - .04, b - .1], [a + .05, b - .04], [a + .13, b - .13]], "kizil", 2.4, true); c([[a + .1, b - .16], [a + .16, b - .1]], "kizil", 2.4, false); c([[a + .16, b - .16], [a + .1, b - .1]], "kizil", 2.4, false); },
    at(c, k, t, u, b, nesne) { const s = sar(t * .6, 1); if (s < .2) return nesne(k.eA[0], k.eA[1] - .08, .09); const v = (s - .2) / .8; nesne(.2 + .85 * v, -.9 - 1.1 * v * (1 - v) + .8 * v * v, .09); c([[.2 + .7 * v, -.95 - 1 * v * (1 - v) + .8 * v * v], [.1 + .6 * v, -.95 - .8 * v * (1 - v) + .7 * v * v]], "ak", 2, false, .7); },
    gozgoze(c, k, t, u, b, nesne, ikili) { if (b || !ikili) return; const y = k.bas[1]; for (let i = 0; i < 3; i++) { const q = sar(t * .5 + i / 3, 1); c(yildizN(k.bas[0] + .1 + .2 * q, y - .01 + .02 * S1(t, 3, i), .022, t), "sari", 2, false, 1 - Math.abs(q - .5)); } },
    kamp(c, k, t) { const a = .52; for (const y of [-1, 1]) c([[a - y * .17, -.02], [a + y * .15, -.09]], "sari", 5, false); for (let i = 0; i < 4; i++) { const h = .24 + .08 * S1(t, 8, i * 2) + (i % 2 ? .08 : 0), q = a - .11 + i * .075, n = [[q - .06, -.08], [q - .05, -.08 - h * .5], [q + .01 * S1(t, 6, i), -.08 - h], [q + .05, -.08 - h * .45], [q + .05, -.08]]; c.dolu(egri(n), i % 2 ? "sari" : "kizil", 2); c(n, i % 2 ? "sari" : "kizil", 2.6, true); } for (let i = 0; i < 4; i++) { const u = sar(t * .6 + i / 4, 1); c([[a + .07 * S1(t, 2, i * 2), -.4 - .6 * u], [a + .07 * S1(t, 2, i * 2), -.42 - .6 * u]], "sari", 3, false, 1 - u); } },
    para(c, k, t) { const [a, b] = k.eA; for (let i = 0; i < 4; i++) c(daireN(a + .03, b - .03 - i * .025, .065, .025, 10), "sari", 2.4, true); for (let i = 0; i < 3; i++) { const u = sar(t * .8 + i / 3, 1), y = b - .14 - 1.5 * u * (1 - u), w = .05 * Math.abs(S1(t, 8, i)) + .008; c(daireN(a + .03 + (i - 1) * .1, y, w, .05, 10), "sari", 2.6, true); } },
    fisilda(c, k, t, u, b) { if (!b) for (let i = 0; i < 3; i++) c([[k.agiz[0] + .07 + i * .045, k.agiz[1] - .03], [k.agiz[0] + .07 + i * .045, k.agiz[1] + .02]], "sari", 2, false, S1(t, 6, -i) > 0 ? 1 : .2); },
    oku(c, k, t) { const a = k.eA[0], b = k.eA[1], n = kut(a - .15, b - .24, .32, .34); c.dolu(n, "ak", 0); c(n, "ak", 2.6, false); c([[a - .1, b - .18], [a + .11, b - .18]], "ak", 4, false); for (let i = 0; i < 5; i++) c([[a - .1, b - .11 + i * .037], [a + (i % 2 ? .05 : .11), b - .11 + i * .037]], "ak", 1.6, false); },
    ara(c, k, t) { const [a, b] = k.eA, q = a + .13, y = b - .12, n = daireN(q, y, .12, .12, 18); c.dolu(n, "mavi", 1); c(n, "ak", 3.2, true); c([[a, b], [q - .08, y + .09]], "sari", 5, false); c([[q - .06, y - .05], [q - .01, y - .08]], "ak", 2, true); },
    durdur(c, k, t) { const a = k.eA[0] + .12, b = k.eA[1] - .05, n = []; for (let i = 0; i < 9; i++) { const o = PI / 8 + i * PI / 4; n.push([a + Math.cos(o) * .15, b + Math.sin(o) * .15]); } doluN(c, n, "kizil", 2, 3); c([[a - .07, b], [a + .07, b]], "ak", 5, false); },
    buyu(c, k, t) { const [a, b] = k.eA; c([[a, b], [a + .14, b - .16]], "ak", 3.4, false); const q = yildizN(a + .17, b - .2, .07, t); c.dolu(q, "sari", 2); c(q, "sari", 2.6, false); for (let i = 0; i < 9; i++) { const u = sar(t * .5 + i / 9, 1), o = i * 2.4; c(yildizN(a + .17 + Math.cos(o) * .5 * u, b - .2 + Math.sin(o) * .4 * u, .03 * (1.2 - u), t * 2), RENK3[i % 4], 2, false, 1 - u); } },
    isik(c, k, t) { const [a, b] = k.eA; c([[a, b], [a, b + .05]], "ak", 2.6, false); const n = [[a - .06, b + .05], [a + .06, b + .05], [a + .08, b + .22], [a - .08, b + .22], [a - .06, b + .05]]; doluN(c, n, "sari", 2, 2.8); isinlar(c, a, b + .14, .14, .3, 14, t); },
    nefes(c, k, t) { for (let i = 0; i < 3; i++) { const u = sar(t * .42 + i / 3, 1), a = k.agiz[0] + .1 + .42 * u, b = k.agiz[1] - .02 - .1 * u, s = .03 + .05 * u; c([[a - s, b], [a - s * .5, b - s], [a + s * .5, b - s * .9], [a + s, b], [a + s * .3, b + s * .6], [a - s * .6, b + s * .6], [a - s, b]], "ak", 2.2, true, 1 - u); } },
    ev(c, k, t, u) { const a = .7, o = -.16 - .05 * S1(t, 1.3), d = .02 + .16 * u, P = m => [a + m[0] * Math.cos(o) - m[1] * Math.sin(o), d + m[0] * Math.sin(o) + m[1] * Math.cos(o)], g = [[-.3, 0], [-.3, -.48], [.3, -.48], [.3, 0], [-.3, 0]].map(P); c.dolu(g, "ak", 0); c(g, "ak", 2.8, false); doluN(c, [[-.38, -.46], [0, -.78], [.38, -.46], [-.38, -.46]].map(P), "kizil", 2, 2.8); c([[.04, -.34], [.2, -.34], [.2, -.2], [.04, -.2], [.04, -.34]].map(P), "sari", 2.4, false); c([[-.18, 0], [-.18, -.3], [-.04, -.3], [-.04, 0]].map(P), "sari", 2.4, false); for (let j = 0; j < 3; j++) { const n = dalgaN(a - .5, -.06 + j * .07, 1, .022, t + j, 11); if (!j) c.dolu([...n, [a + .5, .25], [a - .5, .25]], "mavi", 1); c(n, "mavi", 2.7, true); } },
    yagmurda(c, k, t) { for (let i = 0; i < 12; i++) { const u = sar(t * 1.3 + i * .37, 1), a = -.55 + i * .1; c([[a, -1.5 + 1.5 * u], [a - .02, -1.4 + 1.5 * u]], "mavi", 2.4, false); } },
    gitar(c, k, t) { const n = [[-.16, -.3], [-.22, -.4], [-.12, -.49], [0, -.47], [.08, -.53], [.18, -.47], [.17, -.35], [.06, -.3], [-.03, -.24], [-.16, -.3]].map(m => [m[0] + .04, m[1]]); c.dolu(egri(n), "sari", 2); c(n, "sari", 2.8, true); c(daireN(.05, -.39, .045), "ak", 2.2, true); c([[-.08, -.46], [-.52, -.74]], "sari", 5, false); c([[.1, -.36], [-.5, -.73]], "ak", 1.4, false); for (let i = 0; i < 3; i++) { const u = sar(t * .5 + i / 3, 1); nota(c, .3 + .25 * u, -.5 - .6 * u, .03, RENK3[i], 1 - u); } },
    ucak(c, k, t) { AKSESUAR.uc(c, k, t); },
  });

  // Iris: garajda duran station wagon. Oyuncu direksiyonda radyoyu dinler, hali şarkıyla değişir. Öteki hayalinde gelir gider.
  let sarsinti = 0;
  function wagon(c, t, on) {
    const sal = .006 * S1(t, 5) + sarsinti * .016 * S1(t, 23);
    if (!on) { // içi: koltuklar
      for (const a of [-.24, -.98]) { const n = [[a - .1, -.6], [a + .02, -.62], [a + .06, -.3], [a - .1, -.3], [a - .1, -.6]]; c.dolu(n, "sari", 1); c(n, "sari", 2.2, false); }
      return;
    }
    const y = v => v + sal;
    const gov = [[-1.52, y(-.36)], [.5, y(-.36)], [1.12, y(-.3)], [1.2, y(-.24)], [1.2, y(0)], [1.06, y(.04)], [-1.5, y(.04)], [-1.56, y(-.05)], [-1.52, y(-.36)]];
    c.dolu(gov, "kizil", 2); c(gov, "kizil", 3, false);
    c([[-1.52, y(-.36)], [-1.36, y(-.86)], [.02, y(-.88)], [.5, y(-.36)]], "kizil", 5, false); c([[-1.42, y(-.38)], [-1.3, y(-.81)], [-.01, y(-.83)], [.4, y(-.38)]], "ak", 2, false);
    for (const a of [-.42, -.94]) c([[a, y(-.36)], [a, y(-.85)]], "kizil", 4, false);
    c([[-1.2, y(-.92)], [-.1, y(-.93)]], "ak", 2.4, false); for (const a of [-1.1, -.2]) c([[a, y(-.92)], [a, y(-.87)]], "ak", 2.4, false);
    c([[-1.5, y(-.17)], [1.19, y(-.14)]], "ak", 2, false, .8); for (const a of [-.42, -.94, .3]) c([[a, y(-.36)], [a - (a > 0 ? .02 : 0), y(.02)]], "ak", 1.6, false, .6);
    for (const a of [-.34, -.86]) c([[a, y(-.28)], [a + .1, y(-.28)]], "ak", 4, false);
    { const n = kut(.27, y(-.46), .11, .1); c.dolu(n, "ak", 0); c(n, "ak", 2.4, false); }
    c(kut(1.13, y(-.24), .07, .09), "sari", 2.6, false); c([[1.1, y(-.04)], [1.27, y(-.04)], [1.27, y(.02)], [1.08, y(.02)]], "ak", 3, false);
    for (const a of [-1.06, .76]) { const n = daireN(a, .05, .19, .19, 22); c.dolu(n, "ak", 0); c(n, "ak", 4, true); c(daireN(a, .05, .1, .1, 16), "ak", 2.4, true); c(daireN(a, .05, .03), "ak", 2.4, true); }
  }
  const radyoNota = (c, a, b, t, n = 4) => { for (let i = 0; i < n; i++) { const u = sar(t * .4 + i / n, 1); nota(c, a + .2 * S1(t, 1.3, i * 2) + .1 * i * u, b - .55 * u, .035, RENK3[i % 4], Math.sin(u * PI)); } };
  const ARABADA = /^(agla|sarki|bagir|gul|duy|yurek|sasir|hayir|evet|nefes|konus|uyu|delir|telefon|yara|maske|hayalet|melek|dusun|ruya|foto|isaret|parla|op)$/;
  const AYAKTA = /^(dans|gitar|yagmurda|yuru|don|zipla|kapi|otur|dua|yalniz|kos|ikidans|git)$/;
  function garajCiz(c, t, G, HS, sw) {
    tohum = 120000 + c.no * 400;
    let i = c.vur.length - 1; while (i > 0 && c.vur[i].t > t) i--;
    const v = c.vur[i], p = kis((t - c.t) / Math.max(1, c.son - c.t)), ham = h => /^(film|radyo)$/.test(h), tur = c.zemin === "garajyol" || c.vur.some(v => AYAKTA.test(v.h)) ? "ayak" : ham(v.h) ? "pano" : c.iki ? ["on", "yan", "on", "genis"][c.no % 4] : ["yan", "genis", "on", "yan"][c.no % 4];
    const otur = (kim, H0, ust) => { const d = { ...H0.d, x: 0, y: .2, rot: 0, ters: 0, dar: undefined, boy: 1, bA: [92, 40], bB: [88, 36], lean: Math.max(-9, Math.min(10, H0.d.lean * .6)) }; d.kA = [Math.max(-20, Math.min(ust, d.kA[0])), Math.max(-20, Math.min(176, d.kA[1]))]; d.kB = [Math.max(-30, Math.min(70, d.kB[0])), Math.max(-30, Math.min(150, d.kB[1]))]; return d; };
    sarsinti = /^(direksiyon|bagir|gul)$/.test(v.h) ? yum(0, .4, t - v.t) : 0;
    const A0 = halBul(c, "a", t), B0 = halBul(c, "b", t), bVar = c.iki || c.tek === "b", es = solgun;
    const kisiKoy = (kim, H0, c1, px, ayak, s, yon) => {
      // Yanındaki gerçek değil, hatırası: daha soluk durur.
      if (kim === "b") solgun = es * (.5 + .14 * S1(t, 1.1)) * yum(0, .9, t - c.t);
      const k = kisi(c1, otur(kim, H0, 128), oyuncu[kim === "a" ? 0 : 1]);
      if (H0.v && H0.k > .5 && ARABADA.test(H0.v.h)) { const c2 = (...q) => c1(...q); c2.dolu = c1.dolu; AKSESUAR[H0.v.h]?.(c2, k, t, H0.u, kim === "b" ? 1 : 0, (a, b, e) => resimKoy(c.nesne[0], px + a * s * yon, ayak + b * s, e * s, 1, c.no % 3, t), c.iki); }
      solgun = es; return k;
    };
    x.save(); x.beginPath(); x.rect(-20, -20, W + 40, G + 26 + HS * .06); x.clip();
    const z = [1 + .07 * p, 1.07 - .07 * p, 1.03][c.no % 3]; x.translate(cx, G - HS * .4); x.scale(z, z); x.translate(-cx, -(G - HS * .4));
    if (tur === "ayak") {
      // Arabadan inmiş: garajda ya da kapının önünde, yağmurda.
      const disari = c.zemin === "garajyol", yn = c.no % 2 ? 1 : -1, s = Math.min(HS * .84, sw * (bVar ? 1.3 : 1.55)), e = Math.min(HS * .46, sw * .8), cw = kalemlik(cx - yn * sw * .46, G - HS * .05 - .24 * e, e, yn);
      solgun = es * .6; wagon(cw, t, false); wagon(cw, t, true); { const n = [[.04, -.38], [.36, -.52], [.4, -.16], [.06, .02], [.04, -.38]]; cw.dolu(n, "kizil", 1); cw(n, "kizil", 2.6, false); } if (!disari) for (const a of [0, 1, 2]) cw([[1.24, -.2 + a * .05], [2.2, -.32 + a * .16]], "sari", 2, false, .3); solgun = es;
      if (!disari) c.nesne.forEach((n, j) => { const k = kis((t - c.t - .15 * j) / .6); if (k > 0) resimKoy(n, cx + [.74, .36, -.3][j] * sw * yn, G - HS * [.92, 1, .96][j], HS * (j ? .09 : .12), k, j, t); });
      const koy = (kim, H0, px, yon) => {
        const h = H0.v?.h, uz = h === "git" ? yum(0, 1, kis((t - c.t) / Math.max(2, c.son - c.t))) * sw * .5 : 0; if (kim === "b") solgun = es * (.5 + .14 * S1(t, 1.1)) * (uz ? 1 - .8 * uz / (sw * .5) : 1);
        const c1 = kalemlik(px + uz, G - 2, s, h === "git" ? 1 : yon), k = kisi(c1, h === "git" ? { ...H0.d, x: 0 } : H0.d, oyuncu[kim === "a" ? 0 : 1]);
        if (H0.v && H0.k > .5 && !/^(kapi|otur|git)$/.test(h)) AKSESUAR[h]?.(c1, k, t, H0.u, kim === "b" && c.iki ? 1 : 0, (a, b, e2) => resimKoy(c.nesne[0], px + a * s * yon, G + b * s, e2 * s, 1, c.no % 3, t), c.iki);
        if (h === "otur") { c1([[-.24, -.16], [.26, -.16], [.26, 0], [-.24, 0], [-.24, -.16]], "sari", 2.6, false); c1([[.01, -.16], [.01, 0]], "sari", 1.8, false); }
        solgun = es;
      }, dis = (/^(ikidans|dokun)$/.test(v.h) ? .36 : .6) * s * .5, mer = cx + yn * sw * (bVar ? .12 : .2);
      if (bVar) koy("b", B0, mer + dis, -1); koy("a", A0, bVar ? mer - dis : mer, bVar ? 1 : yn);
      if (disari) for (let i = 0; i < 26; i++) { const u = sar(t * (1 + .4 * nk(i, 21)) + nk(i, 22), 1), a = cx + (nk(i, 23) * 2.2 - 1.1) * sw, b = G - HS * 1.1 * (1 - u); kalem([[a, b], [a - 5, b + 17]], TEBESIR.mavi, 2, 1, .7 * Math.sin(PI * u) * solgun); if (u > .86) kalem(cember(a - 5, G + 2, 60 * (u - .84), 8 * (u - .84) * 3, 0, 2 * PI, 9), TEBESIR.mavi, 1.6, 1, (1 - u) * 5 * solgun); }
    } else if (tur === "genis" || tur === "yan") {
      const yakin = tur === "yan", s = yakin ? Math.min(HS * 1.15, sw * 1.35) : Math.min(HS * .62, sw * 2 / 3.05), ayak = yakin ? G + s * .12 : G - s * .2, px = cx + (yakin ? bVar ? .24 : -.02 : .16) * s, c1 = kalemlik(px, ayak, s, 1);
      // Duvardaki resimler, geniş çekimde.
      c.nesne.forEach((n, j) => { const k = kis((t - c.t - .15 * j) / .6); if (k > 0) resimKoy(n, cx + [.74, .36, -.3][j] * sw, G - HS * (yakin ? .88 : .8), HS * (j ? .1 : .14), k, j, t); });
      wagon(c1, t, false);
      if (bVar) kisiKoy("b", B0, kalemlik(px - .7 * s, ayak, s, 1), px - .7 * s, ayak, s, 1);
      const k = kisiKoy("a", A0, kalemlik(px - .1 * s, ayak, s, 1), px - .1 * s, ayak, s, 1);
      c1(daireN(.22, -.42, .035, .11, 14), "ak", 3, true);
      wagon(c1, t, true); radyoNota(c1, .45, -.62, t, yakin ? 5 : 4);
    } else if (tur === "on") {
      // Ön camdan: direksiyon solda, yan koltuk sağda.
      const s = Math.min(HS * 1.02, sw * 1.24), ayak = G + s * .1, c1 = kalemlik(cx, ayak, s, 1);
      for (const a of [-.38, .38]) { const n = kut(a - .17, -.66, .34, .5); c1.dolu(n, "sari", 1); c1(n, "sari", 2.2, false); }
      if (bVar) kisiKoy("b", B0, kalemlik(cx + .4 * s, ayak, s, -1), cx + .4 * s, ayak, s, -1);
      kisiKoy("a", A0, kalemlik(cx - .4 * s, ayak, s, 1), cx - .4 * s, ayak, s, 1);
      c1([[-.84, -.28], [-.66, -.96], [.66, -.96], [.84, -.28]], "kizil", 5, false); c1([[-.78, -.3], [-.62, -.91], [.62, -.91], [.78, -.3]], "ak", 2, false);
      const n = [[-.86, -.28], [.86, -.28], [1, -.1], [1, .2], [-1, .2], [-1, -.1], [-.86, -.28]]; c1.dolu(n, "kizil", 2); c1(n, "kizil", 3, false); c1([[-.5, -.26], [-.58, .15]], "ak", 1.8, false); c1([[.5, -.26], [.58, .15]], "ak", 1.8, false);
      c1(cember(-.36, -.3, .15, .13, PI, 2 * PI, 14), "ak", 3.4, true);
      // Aynadan sarkan süs şarkının kendi resmidir.
      const o = .1 * S1(t, 1.7); { const m = kut(-.11, -.9, .22, .07); c1.dolu(m, "mavi", 1); c1(m, "ak", 2.4, false); } c1([[0, -.83], [o * .5, -.74]], "ak", 1.8, false); resimKoy(c.nesne[0], cx + o * .6 * s, ayak - .66 * s, .09 * s, 1, c.no % 3, t);
      radyoNota(c1, 0, -.34, t, 4);
      for (const y of [-1, 1]) { const u = .5 + .5 * S1(t, 2.2, y); c1([[y * .3, -.27], [y * (.3 + .25 * u), -.46]], "ak", 1.6, false, .35); }
    } else {
      // Pano: eski radyo, ibre şarkıyla gezer, el düğmeyi çevirir.
      const s = Math.min(HS * .9, sw * 1.15), c1 = kalemlik(cx, G - HS * .06, s, 1), n = kut(-.66, -.72, 1.32, .58); c1.dolu(n, "sari", 1); c1(n, "sari", 3.2, false);
      c1(kut(-.34, -.62, .68, .2), "ak", 2.6, false); for (let j = 0; j < 15; j++) c1([[-.3 + j * .043, -.6], [-.3 + j * .043, j % 5 ? -.56 : -.52]], "ak", 1.8, false); const a = .28 * S1(t, .9); c1([[a, -.62], [a, -.42]], "kizil", 4, false);
      for (const y of [-1, 1]) { const o = t * (y > 0 ? 1.4 : .5); c1(daireN(y * .5, -.43, .11, .11, 20), "ak", 3, true); c1([[y * .5, -.43], [y * .5 + Math.cos(o) * .09, -.43 + Math.sin(o) * .09]], "kizil", 3, false); }
      for (let j = 0; j < 9; j++) { const h = .05 + .1 * Math.abs(S1(t, 5, j * 1.7)); c1([[-.24 + j * .06, -.2], [-.24 + j * .06, -.2 - h]], RENK3[j % 4], 5, false); }
      c1([[.95, .1], [.78, -.22], [.62, -.38]], "mavi", 9, true); c1([[.66, -.34], [.58, -.4], [.56, -.48]], "ak", 4, true); radyoNota(c1, 0, -.78, t, 6);
      c.nesne.forEach((m, j) => resimKoy(m, cx + [-.62, .6, 0][j] * sw, G - HS * .92, HS * .1, kis((t - c.t) * 1.6), j, t));
    }
    x.restore(); solgun = es;
  }
  { const pencere = (c, t, tip) => { const a = W * .08, b = H * .07, e = Math.min(W * .2, 120), h = e * .85; c(kut(a, b, e, h), "ak", 3, false); c([[a + e / 2, b], [a + e / 2, b + h]], "ak", 2.2, false); c([[a, b + h / 2], [a + e, b + h / 2]], "ak", 2.2, false);
      if (tip === "yagmur") for (let i = 0; i < 12; i++) { const u = sar(t * .8 + nk(i, 7), 1), q = a + e * nk(i, 8); c([[q, b + u * h * .85], [q - 3, b + u * h * .85 + 11]], "mavi", 2, false); }
      else if (tip === "gece") { c(cember(a + e * .7, b + h * .28, e * .1, e * .1, 0, 2 * PI, 14), "sari", 2.4, true); for (let i = 0; i < 6; i++) { const q = [a + e * nk(i, 9), b + h * nk(i, 11)]; c([[q[0] - 2, q[1]], [q[0] + 2, q[1]]], "ak", 2, false, .5 + .5 * Math.sin(t * 2 + i)); } }
      else { c(cember(a + e * .3, b + h * .3, e * .12, e * .12, 0, 2 * PI, 14), "sari", 2.6, true); for (let i = 0; i < 4; i++) c([[a + e * (.2 + .25 * i), b + h], [a + e * (.4 + .5 * i), b + h * 2.6]], "sari", 1.8, false, .25); } },
    kiris = c => { c([[0, H * .035], [W, H * .035]], "sari", 3, false); for (let i = 0; i < 5; i++) { const a = W * (i + .5) / 5; c([[a, H * .035], [a + 26, 0]], "sari", 2.4, false); } },
    lamba = (c, t) => { const a = W * (.54 + .012 * Math.sin(t * 1.2)), b = H * .13; c([[W * .54, H * .035], [a, b]], "ak", 2, false); c([[a - 22, b + 14], [a - 9, b], [a + 9, b], [a + 22, b + 14], [a - 22, b + 14]], "sari", 2.8, false); for (const y of [-1, 1]) c([[a + y * 18, b + 20], [a + y * 60, b + 90]], "sari", 1.6, false, .22); };
    for (const tip of ["gunduz", "gece", "yagmur"]) GOK["garaj" + tip] = (c, t) => { kiris(c); pencere(c, t, tip); lamba(c, t); };
    const raf = (c, a, b, e, q) => { c([[a, b], [a + e, b]], "sari", 4, false); for (const y of [.12, .88]) c([[a + e * y, b], [a + e * y, b + 20], [a + e * y - 12, b + 3]], "sari", 2.4, false); let z = a + 6, i = 0; while (z < a + e - 24) { const g = 14 + 22 * nk(i, q), h = 14 + 26 * nk(i, q + 1); c(nk(i, q + 2) > .5 ? kut(z, b - h, g, h) : [[z, b], [z, b - h * .7], [z + g * .35, b - h], [z + g * .65, b - h], [z + g, b - h * .7], [z + g, b], [z, b]], RENK3[i % 4], 2.2, false); z += g + 9; i++; } };
    ZEMIN.garaj = (c, t, G) => { c([[0, G], [W, G]], "ak", 2.6, false); raf(c, W * .66, G * .5, W * .3, 31); raf(c, W * .68, G * .72, W * .28, 41); raf(c, 0, G * .62, W * .22, 51); c([[0, G * .84], [W * .17, G * .84], [W * .17, G]], "sari", 3.4, false); for (let i = 0; i < 4; i++) c([[W * (i + .5) / 4, G + 8], [W * (i + .5) / 4 + (i - 1.5) * 46, G + 42]], "ak", 1.6, false, .4); };
    // Garajın önü: açık kapıdan ışık vurur, sokak lambasının altı ıslak.
    GOK.garajdis = (c, t) => { const G = yerG(); c(cember(W * .2, H * .09, 17, 17, .6, 5.4, 16), "sari", 2.6, true); const a = W * .88, b = G * .3; c([[a, G], [a, b], [a - 34, b - 8]], "ak", 3, false); c([[a - 46, b - 8], [a - 22, b - 8], [a - 28, b - 20], [a - 40, b - 20], [a - 46, b - 8]], "sari", 2.6, false); for (const y of [-1, 1]) c([[a - 34 + y * 12, b - 2], [a - 34 + y * 56, G]], "sari", 1.8, false, .28); for (let i = 0; i < 16; i++) { const u = sar(t * .9 + nk(i, 24), 1), q = W * nk(i, 25); c([[q, G * u], [q - 5, G * u + 15]], "mavi", 1.9, false, .5); } };
    ZEMIN.garajyol = (c, t, G) => { c([[0, G], [W, G]], "ak", 2.8, false); const e = Math.min(W * .5, 260), a = W * .04, h = Math.min(G * .5, e * .8); c([[a, G], [a, G - h], [a + e / 2, G - h * 1.35], [a + e, G - h], [a + e, G]], "ak", 3, false); c([[a + e * .1, G], [a + e * .1, G - h * .8], [a + e * .9, G - h * .8], [a + e * .9, G]], "sari", 2.8, false); for (let i = 1; i < 3; i++) c([[a + e * .1, G - h * (.8 - i * .05)], [a + e * .9, G - h * (.8 - i * .05)]], "sari", 1.7, false); for (const y of [.1, .9]) c([[a + e * y, G], [a + e * (y + (y > .5 ? .5 : -.3)), Math.min(H, G + 90)]], "sari", 2, false, .4); for (let i = 0; i < 4; i++) c(cember(W * (.2 + .22 * i), G + 26 + 24 * (i % 2) + (H - G) * .3, 34 + 3 * Math.sin(t * 2 + i), 6, 0, 2 * PI, 16), "mavi", 1.9, true, .7); };
    ZEMIN.garajkapi = (c, t, G) => { c([[0, G], [W, G]], "ak", 2.6, false); const a = W * .6, e = W * .36, b = G * .42; c([[a, G], [a, b], [a + e, b], [a + e, G]], "ak", 3.4, false); for (let i = 1; i < 4; i++) c([[a, b + i * 9], [a + e, b + i * 9]], "ak", 1.8, false); c([[a + 4, G * .82], [a + e * .4, G * .74], [a + e, G * .8]], "mavi", 2.4, true); c([[a + e * .2, G], [a + e * .44, G * .78]], "sari", 2, false); c([[a + e * .8, G], [a + e * .54, G * .78]], "sari", 2, false); raf(c, W * .03, G * .52, W * .32, 61); raf(c, W * .03, G * .74, W * .26, 71); };
  }
  // Okul balosu: şarkı baştan sona aynı gecede geçer. Sahnede şarkıcı ve orkestra, pistte yavaş dans eden çift.
  const SOLIST = { sac: 5, sapka: 0, ust: 2, r1: "mavi", r2: "ak", sacR: "ak", papyon: "kizil", alt: 1 }, CALGICI = [{ sac: 3, sapka: 0, ust: 2, r1: "mavi", r2: "ak", sacR: "kizil", papyon: "sari", alt: 1 }, { sac: 0, sapka: 0, ust: 2, r1: "mavi", r2: "ak", sacR: "sari", papyon: "kizil", alt: 1 }, { sac: 5, sapka: 2, ust: 2, r1: "mavi", r2: "kizil", sacR: "ak", papyon: "sari", alt: 1 }];
  const ESLER = [[{ sac: 0, sapka: 0, ust: 2, r1: "sari", r2: "ak", sacR: "kizil", alt: 1 }, { sac: 2, sapka: 0, ust: 1, r1: "mavi", r2: "sari", sacR: "ak" }], [{ sac: 5, sapka: 0, ust: 2, r1: "mavi", r2: "ak", sacR: "ak", alt: 1 }, { sac: 7, sapka: 0, ust: 1, r1: "sari", r2: "kizil", sacR: "kizil" }]];
  const CIFT = { ikidans: .2, saril: .13, op: .15, gozgoze: .25, eltut: .28, don: .3, sirt: .17, gul: .26, yurek: .26, uzan: .4, dokun: .3 };
  // Sedef kabuk fon: dilimleri yelpaze gibi açılır, ucundaki ampuller sırayla yanar.
  const kabukFon = (c, r, t) => {
    const n = []; for (let i = 0; i <= 72; i++) { const o = PI * (1 + i / 72), q = r * (1 + .07 * Math.abs(Math.sin(o * 4.5))); n.push([Math.cos(o) * q, Math.sin(o) * q]); } c(n, "kizil", 3.2, false, .8);
    for (let i = 1; i < 9; i++) { const o = PI * (1 + i / 9); c([[Math.cos(o) * r * .1, Math.sin(o) * r * .1], [Math.cos(o) * r * .97, Math.sin(o) * r * .97]], "kizil", 2, false, .5); }
    for (let i = 0; i < 9; i++) { const o = PI * (1 + (i + .5) / 9), y = .45 + .55 * Math.max(0, S1(t, 3, -i * .8)); c(daireN(Math.cos(o) * r * 1.13, Math.sin(o) * r * 1.13, .024), "sari", 2.6, true, y); }
  };
  const mikrofon = (c, a, b, yer) => { c([[a, yer], [a, b]], "ak", 3, false); c([[a - .09, yer], [a + .09, yer]], "ak", 3.2, false); const n = [[a - .035, b - .015], [a - .04, b - .075], [a, b - .1], [a + .04, b - .075], [a + .035, b - .015], [a - .035, b - .015]]; c.dolu(n, "sari", 1); c(n, "sari", 2.4, false); for (const y of [.035, .06]) c([[a - .035, b - y], [a + .035, b - y]], "ak", 1.5, false); };
  const SAKSOFON = (c, t) => { const o = .05 * S1(t, 2.5), g = ([a, b]) => [.1 + a * Math.cos(o) - b * Math.sin(o), -.5 + a * Math.sin(o) + b * Math.cos(o)]; c([[-.03, -.2], [.04, -.21], [.07, -.14], [.07, .12], [.13, .2], [.21, .16], [.23, .04]].map(g), "sari", 6, true); c([[.15, .05], [.23, .02], [.32, .01]].map(g), "sari", 3, false); for (let i = 0; i < 4; i++) c(daireN(...g([.07, -.08 + i * .055]), .012), "ak", 1.8, true); };
  const davul = (c, t) => { const k = Math.exp(-sar(t * 1.25, 1) * 5); c.dolu(daireN(0, -.2, .2, .2, 22), "kizil", 2); c(daireN(0, -.2, .2 + .01 * k, .2 + .01 * k, 22), "ak", 3, true); c(yildizN(0, -.2, .09), "sari", 2, false); for (const y of [-1, 1]) { const e = .02 * k * y; c([[y * .34, 0], [y * .32, -.52]], "ak", 2, false); c([[y * .32 - .14, -.53 + e], [y * .32 + .14, -.53 - e]], "sari", 3.4, false); const n = kut(y * .25 - .09, -.42, .18, .12); c.dolu(n, "mavi", 1); c(n, "mavi", 2.4, false); } };
  // Orkestra: gitarcı, davulcu, saksofoncu; önde solist. yer: sahnenin üst çizgisi.
  const orkestra = (px, yer, s, t, sing, solist = true) => {
    const ara = Math.min(.95, W * .36 / s), cal = (i, a, e, ciz, d) => { const c1 = kalemlik(px + a * s, yer, s * e, 1); const k = kisi(c1, { ...DURUS, ...d }, CALGICI[i]); ciz?.(c1, k); };
    cal(1, .4 * ara, .74, null, { y: -.22, kA: [60 + 24 * S1(t, 7.8), 96 + 30 * S1(t, 7.8)], kB: [-60 + 24 * S1(t, 7.8, 2), -96 + 30 * S1(t, 7.8, 2)], bas: 5 * S1(t, 3.9), goz: "mutlu" }); davul(kalemlik(px + .4 * ara * s, yer, s * .84, 1), t);
    cal(0, -ara, .92, (c1, k) => AKSESUAR.gitar(c1, k, t, 1, 0, () => {}), { ...OYNA.gitar(t), agiz: "gul" });
    cal(2, ara, .92, c1 => SAKSOFON(c1, t), { kA: [30, 96], kB: [44, 118], lean: 6 * S1(t, 2.5), bas: 8, goz: "kapali", agiz: "o", bA: [6 + 4 * S1(t, 2.5), 2] });
    if (solist) { const c1 = kalemlik(px - .22 * ara * s, yer + s * .06, s, 1); solistCiz(c1, t, sing); }
  };
  const solistCiz = (c1, t, sing) => { const d = { ...DURUS, ...OYNA.sarki(t), kA: [50 + 3 * S1(t, 2.5), 128], kB: sing ? [-62 - 26 * S1(t, 1.25), -100 - 30 * S1(t, 1.25)] : [-20, -8], lean: 4 + 4 * S1(t, 1.25), bas: -4 + 5 * S1(t, 1.25), agiz: sing ? S1(t, 5) > -.25 ? "ac" : "o" : "gul", goz: "kapali", bB: [-12, -12 - 10 * Math.abs(S1(t, 1.25))] }; kisi(c1, d, SOLIST); mikrofon(c1, .25, -.62, 0); if (sing) radyoNota(c1, .42, -.72, t, 5); };
  function baloCiz(c, t, G, HS, sw) {
    tohum = 120000 + c.no * 400;
    const h0 = c.vur[0].h, v = c.vur[Math.max(0, c.vur.findLastIndex(v => v.t <= t))], p = kis((t - c.t) / Math.max(1, c.son - c.t)), es = solgun;
    const bos = c.zemin === "balobos", dagil = c.zemin === "baloson", tur = bos || dagil ? "son" : h0 === "foto" ? "foto" : h0 === "sarki" ? "solist" : h0 === "gitar" ? "orkestra" : h0 === "kalabalik" || c.no % 3 === 1 && !c.vur.some(v => /^(op|yalniz)$/.test(v.h)) ? "genis" : "cift", sing = !!c.metin;
    x.save(); x.beginPath(); x.rect(-20, -20, W + 40, G + 20 + 9); x.clip();
    const z = [1 + .1 * p, 1.1 - .1 * p, 1.04][c.no % 3]; x.translate(cx, G - HS * .42); x.scale(z, z); x.translate(-cx - (c.no % 3 === 2 ? (p - .5) * sw * .1 : 0), -(G - HS * .42));
    // Şarkının resimleri tavandan iple sarkan kâğıt süslerdir; sözü geçen öne iner.
    const sus = (kacinci, a, b, e) => { const n = c.nesne[kacinci]; if (n == null) return; { const en = resimKutu(cizim[n][0]).en * HS * e * 1.1 * (kacinci === 0 && c.oz ? 1.25 : 1) / sw; if (en > .42) e *= .42 / en; a = Math.sign(a) * Math.min(Math.abs(a), Math.max(0, .98 - Math.min(en, .42))); } const k = kis((t - c.t - .12 * kacinci) / .6), o = .02 * S1(t, .9, kacinci * 2) * sw, y = G - HS * b - (1 - yum(0, 1, k)) * 50; kalem([[cx + a * sw, -30], [cx + a * sw + o, y - HS * e * .5]], TEBESIR.ak, 1.8, 1, .5 * k * solgun); resimKoy(n, cx + a * sw + o, y, HS * e * (kacinci === 0 && c.oz ? 1.25 : 1), k, kacinci, t); };
    const spot = (px, e, k = .5) => { for (const y of [-1, 1]) kalem([[px + y * e * .15, -20], [px + y * e, G - 4]], TEBESIR.sari, 2.2, 1, k * solgun); kalem(cember(px, G - 3, e, e * .1, 0, 2 * PI, 26), TEBESIR.sari, 2.2, 1, k * solgun); };
    const kursu = (ust, a, e) => { const c0 = kalemlik(a, ust, 1, 1), n = [[-e, 0], [e, 0], [e, G - ust], [-e, G - ust], [-e, 0]]; kalem([[a - e, ust], [a + e, ust]], TEBESIR.sari, 3.4, 1, solgun); for (let i = 0; i <= 10; i++) kalem(cember(a - e + e * .2 * i, ust + 1, e * .1, 9, 0, PI, 8), TEBESIR.kizil, 2, 1, i < 10 ? .7 * solgun : 0); };
    const cift = (px, ayak, s, oyn, A, B, ara, bG = 1, aks = true) => {
      const ciz = (g, H0, a, yon, kim, al) => { const s0 = solgun; solgun = s0 * al; const c1 = kalemlik(px + a * s, ayak, s, yon), k = kisi(c1, H0.d, g); if (aks && H0.v && H0.k > .5 && /^(op|saril|ikidans|gozgoze|yurek|uzan|yalniz|eltut|agla|dokun|cicek|konus)$/.test(H0.v.h)) AKSESUAR[H0.v.h]?.(c1, k, t, H0.u, kim, (q, b, e) => resimKoy(c.nesne[0], px + (a + q * yon) * s, ayak + b * s, e * s, 1, 0, t), c.iki); solgun = s0; };
      if (B) ciz(oyn[1], B, ara, -1, 1, bG); if (A) ciz(oyn[0], A, -ara, 1, 0, 1);
    };
    // Arkada dönen öteki çiftler.
    const otekiler = (yer, s, k) => { solgun = es * k; const yerler = (sw > HS * .9 ? [-.82, .8, -.5, .52] : [-.74, .76]).concat(c.nakarat ? [-.98, 1] : []); yerler.forEach((a, i) => { const d = b => ({ d: { ...DURUS, ...OYNA.ikidans(t + i * 1.3, 1, b) } }); cift(cx + a * sw + 8 * S1(t, .8, i), yer - (i > 1 ? HS * .05 : 0), s, ESLER[i % 2], d(0), d(1), .2, 1, false); }); solgun = es; };
    if (tur === "son") {
      // Gecenin sonu: orkestra toplanır, şarkıcı sahneden iner, çiftler gider. Salonda iki kişi ve ay ışığı kalır.
      const yer = G - HS * .3, q = bos ? 1 : p;
      seyrek("balo" + c.no % 2, c.no, () => { solgun = es * (bos ? .28 : .8 - .45 * q); kabukFon(kalemlik(cx, yer - 4, HS, 1), Math.min(.58, sw * .8 / HS), bos ? 0 : t); kursu(yer, cx, sw * .98);
      if (!bos) orkestra(cx, yer - 2, Math.min(HS * .38, sw * .8), t * (1 - .5 * q), false, false); else { const c0 = kalemlik(cx + .3 * sw, yer, HS * .36, 1); davul(c0, 0); mikrofon(kalemlik(cx - .18 * sw, yer, HS * .36, 1), .1, -.62, 0); } });
      solgun = es;
      if (bos) {
        // Pencereden ay vurur; yerde balon, konfeti, ters çevrilmiş sandalyeler.
        const a = cx + sw * .72, b = G - HS * .86, e = HS * .1; kalem([[a - e, b + e * 2.4], [a - e, b], [a, b - e * .8], [a + e, b], [a + e, b + e * 2.4], [a - e, b + e * 2.4]], TEBESIR.mavi, 2.6, 1, solgun); kalem([[a, b - e * .8], [a, b + e * 2.4]], TEBESIR.mavi, 1.8, 1, solgun); kalem(cember(a + e * .35, b + e * .5, e * .32, e * .32, .7, 5.5, 14), TEBESIR.sari, 2.4, 1, solgun); for (const y of [-1, 1]) kalem([[a + y * e, b + e * 2.4], [a - sw * .62 + y * e * 2.6, G - 4]], TEBESIR.mavi, 2, 1, .4 * solgun);
        for (let i = 0; i < 4; i++) { const px = cx + [-.86, -.6, .5, .88][i] * sw, r = HS * (.034 + .01 * (i % 2)), y = G - r - 3 - 2 * Math.abs(S1(t, .7, i)), n = daireN(px + 5 * S1(t, .5, i), y, r, r * 1.12, 14); kalemlik(0, 0, 1, 1).dolu(n, RENK3[i % 3], 1); kalem(n, TEBESIR[RENK3[i % 3]], 2.3, 1, solgun); }
        for (let i = 0; i < 18; i++) { const px = cx + (nk(i, 81) * 2 - 1) * sw, y = G - 1 + 5 * nk(i, 82); kalem([[px, y], [px + 5, y - 2]], TEBESIR[RENK3[i % 4]], 2.2, 1, .7 * solgun); }
        sus(0, -.74, .88, .14); sus(1, -.3, 1, .08);
      } else {
        for (const y of [-1, 1]) for (let i = 0; i < 2; i++) { const g = ESLER[i][y > 0 ? 0 : 1], s0 = solgun; solgun = es * .6 * (1 - .8 * q); kisi(kalemlik(cx + y * sw * (.55 + .2 * i + .6 * q), G - HS * .08, HS * .4, y), { ...DURUS, ...OYNA.yuru(t + i), goz: "mutlu" }, g); solgun = s0; }
        // Şarkıcı basamaktan iner, el sallayıp yana yürür.
        const u = yum(.08, .6, p), s = HS * (.4 + .1 * u), d = { ...DURUS, ...OYNA.yuru(t), kA: p > .6 ? [150, 170 + 20 * S1(t, 6)] : [20, 30], goz: "mutlu", agiz: "gul" }; kisi(kalemlik(cx - sw * (.1 + .66 * u), yer + (G - HS * .05 - yer) * u, s, -1), d, SOLIST);
        sus(0, .74, .9, .13); sus(1, .2, 1, .08);
      }
      const A0 = halBul(c, "a", t), B0 = halBul(c, "b", t), s = Math.min(HS * (bos ? .84 : .74), sw * 1.3), px = cx + (bos ? 0 : sw * .12) + .05 * S1(t, 1.1) * s; spot(px, s * .56, bos ? .7 * (c.bitti ? 1 - .7 * p : 1) : .5); cift(px, G - 2, s, oyuncu, A0, B0, CIFT[v.h] ?? .27);
    } else if (tur === "solist") {
      const s = Math.min(HS * .84, sw * 1.5), yer = G - HS * .07, yn = c.no % 2 ? 1 : -1;
      seyrek("balo" + c.no % 2, c.no, () => { solgun = es * .75; kabukFon(kalemlik(cx, yer - HS * .12, HS, 1), Math.min(.72, sw * .84 / HS), t); solgun = es * .5; orkestra(cx, yer - HS * .05, s * .6, t, sing, false); solgun = es; });
      spot(cx, sw * .46, .45); kursu(yer, cx, sw * .98); solistCiz(kalemlik(cx - .1 * s * yn, yer, s, yn), t, sing); sus(0, .66 * yn, .8, .17); sus(1, -.68 * yn, .86, .13);
      if (!c.metin) sus(2, .3 * yn, .98, .1);
    } else if (tur === "orkestra") {
      const s = Math.min(HS * .56, sw * .95), yer = G - HS * .2;
      seyrek("balo" + c.no % 2, c.no, () => { kabukFon(kalemlik(cx, yer - HS * .04, HS, 1), Math.min(.74, sw * .84 / HS), t); kursu(yer, cx, sw * .98); orkestra(cx, yer - 2, s, t, sing); }); sus(0, .76, .92, .13); sus(1, -.76, .92, .13);
      // Önde dansı bırakıp sahneyi izleyenler.
      for (let i = 0; i < 7; i++) { const a = cx + (i - 3) * sw * .31, r = HS * .052, b = G - HS * .05 + 3 * S1(t, 2.5, i), c1 = kalemlik(a, b, 1, 1); c1.dolu(daireN(0, 0, r, r, 14), "ak", 0); c1(daireN(0, 0, r, r, 14), RENK3[i % 4], 2.6, true); if (i % 3 === 1) { c1([[r * .8, r], [r * 1.7, -r * 1.3 + 4 * S1(t, 2.5, i)]], "ak", 2.6, false); c1([[-r * .8, r], [-r * 1.7, -r * 1.3 - 4 * S1(t, 2.5, i)]], "ak", 2.6, false); } }
    } else if (tur === "foto") {
      // Elde tutulan fotoğraf: ayrılık sözlerinde biri solup gider, kavuşunca geri gelir.
      const e = Math.min(HS * .72, sw * 1.25), b = G - HS * .5, o = -.06 + .025 * S1(t, 1.1), c1 = kalemlik(cx, b, e, 1), don = m => [m[0] * Math.cos(o) - m[1] * Math.sin(o), m[0] * Math.sin(o) + m[1] * Math.cos(o)], c2 = (n, ...q) => c1(n.map(don), ...q); c2.dolu = (n, ...q) => c1.dolu(n.map(don), ...q);
      seyrek("balo" + c.no % 2, c.no, () => { solgun = es * .35; orkestra(cx, G - HS * .1, HS * .4, t, sing); solgun = es; });
      const cer = kut(-.5, -.5, 1, 1); c2.dolu(cer, "ak", 0); c2(cer, "ak", 3.4, false); const ic = kut(-.43, -.43, .86, .72); c2.dolu(ic, "mavi", 0); c2(ic, "ak", 2, false);
      const kal = c.iki ? yum(.1, .6, p) : 1 - .9 * yum(.15, .8, p), ki = (a, yon, g, d, al) => { const s0 = solgun; solgun = s0 * al; const c3 = (n, ...q) => c2(n.map(m => [a + m[0] * .78 * yon, .3 + m[1] * .7]), ...q); c3.dolu = (n, ...q) => c2.dolu(n.map(m => [a + m[0] * .78 * yon, .3 + m[1] * .7]), ...q); kisi(c3, { ...DURUS, ...d }, g); solgun = s0; };
      ki(.18, -1, oyuncu[1], { ...OYNA.eltut(0), bas: 8, goz: "mutlu", agiz: "gul", y: 0 }, kal); ki(-.18, 1, oyuncu[0], { ...OYNA.eltut(0), bas: 6, goz: c.iki ? "mutlu" : "acik", agiz: c.iki ? "gul" : "uz", y: 0 }, 1);
      if (kal < .95 && kal > .1) for (let i = 0; i < 12; i++) { const u = sar(t * .5 + nk(i, 5), 1); c2(yildizN(.13 + .28 * (nk(i, 6) - .5) + .1 * u, .2 - .5 * nk(i, 7) - .2 * u, .014, t), i % 2 ? "sari" : "ak", 1.5, false, 1 - u); }
      // Başparmak ve parmaklar.
      for (const y of [-1, 1]) { c1([[y * .78, .8], [y * .62, .5], [y * .5, .34], [y * .41, .3]], y < 0 ? "ak" : "ak", 5, true); c1([[y * .6, .46], [y * .53, .47], [y * .5, .45]], "ak", 4, true); }
    } else {
      const genis = tur === "genis", yer = G - HS * (genis ? .36 : .28), sB = genis ? .36 : .42;
      seyrek("balo" + c.no % 2, c.no, () => { solgun = es * (genis ? .9 : .42); kabukFon(kalemlik(cx, yer - 4, HS, 1), Math.min(genis ? .5 : .6, sw * .8 / HS), t); kursu(yer, cx, sw * .98); orkestra(cx, yer - 2, Math.min(HS * sB, sw * .8), t, sing); solgun = es;
      otekiler(G - HS * (genis ? .1 : .14), HS * (genis ? .4 : .42), genis ? .6 : .32); });
      sus(0, .74, .9, .13); sus(1, -.76, .88, .12); if (genis) sus(2, -.42, .98, .09);
      const tek = !c.vur.some(v => v.o || v.kim.includes("b")), A0 = halBul(c, "a", t), B0 = tek ? null : halBul(c, "b", t), s = genis ? Math.min(HS * .6, sw * 1.2) : Math.min(HS * .86, sw * 1.34), esi = v.o;
      spot(cx, s * .62, genis ? .6 : .5);
      // Çift yavaşça birlikte döner: öndeki ile arkadaki yer değiştirir gibi eni daralıp açılır.
      const sal = .05 * S1(t, 1.25) * s;
      if (B0 && esi === "git") { const u = yum(0, 1, kis((t - c.t) / Math.max(2, c.son - c.t))); B0.d = { ...DURUS, ...OYNA.yuru(t), bas: 12, goz: "yas", agiz: "uz" }; const s0 = solgun; solgun = s0 * (1 - .75 * u); kisi(kalemlik(cx + (.3 + .75 * u) * s, G - 2, s, 1), B0.d, oyuncu[1]); solgun = s0; cift(cx, G - 2, s, oyuncu, A0, null, .3); }
      else cift(cx + (tek ? 0 : sal), G - 2, s, oyuncu, A0, B0, tek ? 0 : CIFT[v.h] ?? .27, esi === "hayalet" ? .55 - .4 * Math.abs(S1(t, .9)) : 1);
      if (v.h === "ikidans" || v.h === "don") for (let i = 0; i < 3; i++) { const u = sar(t * .25 + i / 3, 1); kalem(cember(cx, G - 4, s * (.3 + .3 * u), s * .05, t, t + 2.2, 12), TEBESIR.ak, 2, 1, .5 * (1 - u) * solgun); }
    }
    // Aynalı küreden saçılan ışık benekleri salonda döner.
    for (let i = 0; i < (bos ? 5 : 16); i++) { const a = sar(nk(i, 61) + t * .018 * (1 + nk(i, 63)), 1), b = nk(i, 62); kalem(cember(cx + (a * 2 - 1) * sw * 1.15, G - HS * (.08 + .95 * b), 3.4, 2.4, 0, 2 * PI, 6), TEBESIR[RENK3[i % 4]], 2, 1, .5 * Math.sin(PI * a) * (.5 + .5 * S1(t, 1.5, i)) * solgun); }
    x.restore(); solgun = es;
  }
  { // Deniz altı süslü salon: tavanda kâğıt balıklar, denizatları, kabuklar; yanlarda yosun şeritleri.
    const balik = (c, a, b, e, t, r) => { const k = e * .12 * Math.sin(t * 2 + a); c(egri([[a - e, b], [a - e * .3, b - e * .5], [a + e * .5, b - e * .3], [a + e * .8, b], [a + e * .5, b + e * .3], [a - e * .3, b + e * .5], [a - e, b]]), r, 2.4, false); c([[a + e * .8, b], [a + e * 1.3, b - e * .4 + k], [a + e * 1.3, b + e * .4 + k], [a + e * .8, b]], r, 2.4, false); c(cember(a - e * .5, b - e * .1, 2, 2, 0, 2 * PI, 6), "ak", 2, true); c([[a - e * .1, b - e * .35], [a, b], [a - e * .1, b + e * .35]], "ak", 1.7, true); };
    const kabuk = (c, a, b, e, r) => { c(cember(a, b, e, e, PI, 2 * PI, 14), r, 2.4, true); c([[a - e, b], [a, b + e * .5], [a + e, b]], r, 2.4, false); for (const y of [-.5, 0, .5]) c([[a, b + e * .5], [a + y * e, b - e * .85]], r, 1.6, false); };
    const atCiz = (c, a, b, e, r) => { c([[a - e * .75, b - e * .75], [a - e * .2, b - e * 1.05], [a + e * .25, b - e * .7], [a + e * .05, b - e * .2], [a + e * .35, b + e * .2], [a + e * .1, b + e * .75], [a - e * .3, b + e * .95], [a - e * .35, b + e * .6], [a - e * .1, b + e * .6]], r, 3, true); c([[a + e * .3, b - e * .1], [a + e * .7, b + e * .1], [a + e * .35, b + e * .3]], r, 1.8, false); c(cember(a - e * .15, b - e * .75, 1.8, 1.8, 0, 2 * PI, 5), "ak", 2, true); };
    const serit = (c, t) => { for (let j = 0; j < 4; j++) { const n = []; for (let i = 0; i <= 14; i++) { const u = i / 14; n.push([W * (j + u) / 4, H * .02 + Math.sin(u * PI) * H * .05 + 3 * Math.sin(t * 1.1 + j * 2 + u * 6)]); } c(n, RENK3[j % 3], 2.8, true); c(n.map(m => [m[0], m[1] + 7]), RENK3[(j + 1) % 3], 2, true, .6); } };
    const sarkan = (c, t, tur) => { const m = Math.max(4, Math.round(W / 105)); for (let i = 0; i < m; i++) { const a = W * (i + .5) / m + 7 * Math.sin(t * .8 + i * 1.7), b = H * (.1 + .07 * nk(i, 91 + tur)), e = 11 + 6 * nk(i, 92); c([[W * (i + .5) / m, H * .03], [a, b - e]], "ak", 1.5, false, .5); [balik, atCiz, kabuk][(i + tur) % 3](c, a, b, e, ...((i + tur) % 3 ? [RENK3[i % 3]] : [t, RENK3[i % 3]])); } };
    const kure = (c, t) => { const b = H * .09, r = 20; c([[cx, 0], [cx, b - r]], "ak", 2, false); c(cember(cx, b, r, r, 0, 2 * PI, 20), "ak", 2.8, true); for (let i = -1; i < 2; i++) { c(cember(cx, b, r * Math.abs(Math.sin(t * .6 + i)), r, 0, 2 * PI, 14), "mavi", 1.4, true); c([[cx - r * (i ? .85 : 1), b + i * r * .5], [cx + r * (i ? .85 : 1), b + i * r * .5]], "ak", 1.4, false); } };
    GOK.balosus = (c, t) => { serit(c, t); sarkan(c, t, 0); kure(c, t); };
    GOK.balospot = (c, t) => { serit(c, t); const G = yerG(); [-1, 1].forEach((y, i) => { const a = W * (.5 + .42 * y), q = cx + Math.sin(t * .5 + i * 2) * W * .35; for (const e of [-26, 26]) c([[a, 8], [q + e, G]], i ? "sari" : "mavi", 2, false, .3); }); sarkan(c, t, 1); kure(c, t); };
    GOK.balobaloncuk = (c, t) => { serit(c, t); sarkan(c, t, 2); kure(c, t); const G = yerG(); for (let i = 0; i < 12; i++) { const u = sar(t * .05 + nk(i, 95), 1), a = W * nk(i, 96) + 8 * Math.sin(t + i), r = 3 + 6 * nk(i, 97); c(cember(a, G * (1 - u), r, r, 0, 2 * PI, 10), "mavi", 1.7, true, .6 * Math.sin(PI * u)); } };
    GOK.balosonuk = (c, t) => { serit(c, 0); kure(c, t * .3); for (let i = 0; i < 9; i++) { const a = W * nk(i, 98), b = H * (.12 + .2 * nk(i, 99)), u = .4 + .4 * Math.sin(t * 1.2 + i * 2); c([[a - 3, b], [a + 3, b]], "ak", 1.8, false, u); c([[a, b - 3], [a, b + 3]], "ak", 1.8, false, u); } };
    const yosun = (c, t, G) => { for (const y of [0, 1]) for (let i = 0; i < 3; i++) { const a = y ? W - 8 - i * 13 : 8 + i * 13, h = G * (.34 - .08 * i), n = []; for (let j = 0; j <= 10; j++) n.push([a + 6 * Math.sin(j * .9 + t * 1.2 + i), G - h * j / 10]); c(n, ["mavi", "sari", "mavi"][i], 2.6, true, .7); } };
    ZEMIN.balopist = (c, t, G) => { c([[0, G], [W, G]], "sari", 3, false); yosun(c, t, G); const D = Math.min(H - G, 420); for (let i = -4; i <= 4; i++) c([[cx + i * W * .13, G + 4], [cx + i * W * .3, G + D]], "sari", 1.6, false, .28); for (let i = 1; i < 5; i++) c([[0, G + D * i * i / 20], [W, G + D * i * i / 20]], "sari", 1.5, false, .24); };
    ZEMIN.baloson = ZEMIN.balobos = (c, t, G) => ZEMIN.balopist(c, t, G);
    ZEMIN.balomasa = (c, t, G) => { c([[0, G], [W, G]], "sari", 3, false); yosun(c, t, G); const m = Math.max(3, Math.round(W / 190)), b = H * .93; for (let i = 0; i < m; i++) { const a = W * (i + .5) / m; c([[a - 52, b], [a + 52, b], [a + 40, H], [a - 40, H], [a - 52, b]], "ak", 2.2, false, .6); c([[a - 24, b], [a - 20, b - 18], [a + 20, b - 18], [a + 24, b]], "kizil", 2.4, false); c(cember(a, b - 18, 20, 5, 0, 2 * PI, 12), "kizil", 2, true); for (const y of [-38, 36]) c(kut(a + y - 5, b - 13, 10, 13), "mavi", 2, false); } };
  }
  // --- Dört büyük dünya: deniz altı (Weird Fishes), şövalye krallığı (Outro), karavan yolu (The Trip), gece treni (Exit Music). ---
  const DUNYA_ESYA = {}, KILIK = {};
  {
    const d2 = (c, n, r, tara, w = 2.6, e = false) => { const k = e ? egri(n) : n; c.dolu(k, r, tara); c(n, r, w, e); };
    const say = (n, f) => { for (let i = 0; i < n; i++) f(i); };
    const dalga = (c, y, r, w, g, t, f = 1, isik = 1) => c(dag(Math.ceil(W / 20) + 1, 0).map(i => [i * 20, y + g * Math.sin(i * .6 * f + t)]), r, w, true, .1, isik);

    // === DENİZ ALTI ===
    const balik = (c, a, b, e, t, r, y = 1, r2 = "ak") => { const k = e * .22 * Math.sin(t * 7 + a), g = n => n.map(m => [a + m[0] * e * y, b + m[1] * e]); c(g([[1, 0], [.5, -.42], [-.2, -.38], [-.7, 0], [-.2, .38], [.5, .42], [1, 0]]), r, 2.4, true); c([...g([[-.7, 0]]), [a - 1.25 * e * y, b - .4 * e + k], [a - 1.05 * e * y, b], [a - 1.25 * e * y, b + .4 * e + k], ...g([[-.7, 0]])], r, 2.4, false); c(g([[.2, -.36], [.05, 0], [.2, .36]]), r2, 1.7, true); c(cember(a + .6 * e * y, b - .1 * e, 2, 2, 0, 2 * PI, 6), r2, 2, true); };
    const kopuk = (c, t, n, alt) => say(n, i => { const u = sar(t * (.05 + .04 * nk(i, 201)) + nk(i, 202), 1), r = 2.5 + 5 * nk(i, 203); c(cember(W * nk(i, 204) + 9 * Math.sin(t + i), alt * (1 - u), r, r, 0, 2 * PI, 9), "mavi", 1.7, true, 0, .8 * Math.sin(PI * u)); });
    const yosun = (c, a, alt, h, t, r, i = 0) => { const n = []; say(9, j => n.push([a + (4 + j) * Math.sin(j * .8 + t * 1.1 + i), alt - h * j / 8])); c(n, r, 2.8, true); say(5, j => { const m = n[j * 1 + 2], y = j % 2 ? 1 : -1; c([m, [m[0] + 11 * y, m[1] - 8]], r, 2.2, false); }); };
    GOK.derinisik = (c, t, n) => { dalga(c, 14, "ak", 2.2, 4, t); dalga(c, 24, "mavi", 2.2, 5, t * .8 + 2); say(5, i => { const a = W * (.1 + .2 * i), s = 18 * Math.sin(t * .3 + i * 2); c([[a, 32], [a - 60 + s, H * .5]], "sari", 1.7, false, 0, .28); c([[a + 24, 32], [a + 10 + s, H * .5]], "sari", 1.7, false, 0, .28); }); kopuk(c, t, n, yerG()); };
    GOK.derinsuru = (c, t, n) => { dalga(c, 14, "mavi", 2.2, 4, t); const y = H * .15; say(14, i => { const q = sar(t * 26 + i * 33 + 40 * nk(i, 211), W + 90) - 45; balik(c, q, y + 46 * (nk(i, 212) - .5) * 2 + 10 * Math.sin(t + i), 9 + 4 * nk(i, 213), t, ["sari", "kizil", "ak"][i % 3]); }); kopuk(c, t, n * .6, yerG()); };
    GOK.derinkaranlik = (c, t, n) => { say(3, i => { const y = i % 2 ? -1 : 1, s = sar(t * (9 + 3 * i) + i * 170, W + 160) - 80, a = y > 0 ? s : W - s, b = H * (.1 + .1 * i), e = 22 + 5 * i, g = m => m.map(q => [a + q[0] * e * y, b + q[1] * e]); c(g([[1, .1], [.6, -.7], [-.5, -.6], [-1, 0], [-.5, .6], [.5, .75], [1, .1]]), "mavi", 2.5, true); c(g([[.95, .1], [.75, .25], [.62, .05], [.48, .28], [.35, .08], [.2, .25]]), "ak", 2, false); c(g([[-1, 0], [-1.5, -.45], [-1.35, 0], [-1.5, .45], [-1, 0]]), "mavi", 2.3, false); c(g([[.1, -.7], [.5, -1.35], [1.25, -1.1], [1.3, -.75]]), "ak", 1.9, true); c(cember(a + 1.3 * e * y, b - .62 * e, 5, 5, 0, 2 * PI, 9), "sari", 3, true); c(cember(a + 1.3 * e * y, b - .62 * e, 11 + 2 * Math.sin(t * 3 + i), 11, 0, 2 * PI, 12), "sari", 1.4, true, 0, .5); c(cember(a + .5 * e * y, b - .25 * e, 3, 3, 0, 2 * PI, 7), "ak", 2, true); }); kopuk(c, t, n * .5, yerG()); };
    ZEMIN.mercan = (c, t, G) => { dalga(c, G + 3, "sari", 3, 3, 1, .8); say(3, i => { yosun(c, 10 + i * 17, G, G * (.42 - .1 * i), t, i % 2 ? "sari" : "mavi", i); yosun(c, W - 10 - i * 17, G, G * (.36 - .08 * i), t, i % 2 ? "mavi" : "sari", i + 4); }); const B = H - 6;
      const dal = (a, b, h, o, k, r) => { const q = [a + Math.sin(o) * h, b - Math.cos(o) * h]; c([[a, b], q], r, 1.8 + k, true); if (k) { dal(q[0], q[1], h * .7, o - .5, k - 1, r); dal(q[0], q[1], h * .7, o + .45, k - 1, r); } };
      const m = Math.max(3, Math.round(W / 130)); say(m, i => { const a = W * (i + .5) / m; if (i % 3 === 0) dal(a, B, H * .045, .06 * Math.sin(t + i), 3, "kizil"); else if (i % 3 === 1) { const e = 34; c(cember(a, B, e, e * .95, PI, 2 * PI, 18), "sari", 2.8, true); say(4, j => c(cember(a, B, e * (.2 + .2 * j), e * .95, PI, 2 * PI, 12), "sari", 1.5, true, 0, .7)); } else say(3, j => { const h = H * (.05 + .025 * j), q = a - 20 + j * 20; c([[q - 7, B], [q - 7, B - h], [q + 7, B - h], [q + 7, B]], "mavi", 2.5, false); c(cember(q, B - h, 7, 3, 0, 2 * PI, 10), "mavi", 2.2, true); }); });
      say(3, i => balik(c, sar(t * (14 + 5 * i) + 150 * i, W + 60) - 30, H * (.865 + .03 * i), 10, t, ["ak", "sari", "kizil"][i])); { const a = W * .5 + W * .3 * Math.sin(t * .1), b = H - 12; c(cember(a, b - 6, 13, 9, 0, 2 * PI, 12), "kizil", 2.6, true); for (const y of [-1, 1]) { c([[a + y * 12, b - 10], [a + y * 22, b - 18], [a + y * 18, b - 27]], "kizil", 2.5, false); c(cember(a + y * 19, b - 29, 5, 5, 0, 2 * PI, 8), "kizil", 2.4, true); say(3, j => c([[a + y * (8 + j * 3), b], [a + y * (14 + j * 5), b + 8 + 2 * Math.sin(t * 8 + j)]], "kizil", 1.9, false)); } } };
    ZEMIN.batik = (c, t, G) => { dalga(c, G + 3, "sari", 3, 3, 2, .7); const a = W * .8, e = Math.min(W * .34, 190), g = n => n.map(m => [a + m[0] * e, G + m[1] * e]); c(g([[-.75, 0], [-.6, -.38], [.5, -.62], [.62, -.3], [.55, 0]]), "kizil", 3, false); c(g([[-.66, -.2], [.58, -.44]]), "kizil", 2, false); say(4, i => c(g(cember(-.38 + i * .25, -.24 - i * .06, .06, .06, 0, 2 * PI, 10)), i % 2 ? "sari" : "ak", 2.2, true)); c(g([[-.1, -.5], [-.28, -1.5]]), "ak", 3.2, false); c(g([[-.55, -1.1], [.12, -1.25]]), "ak", 2.4, false); c(g([[-.5, -1.08], [-.42, -.74], [-.28, -.84], [-.1, -.68], [.06, -.8], [.08, -1.2]]), "ak", 2, false, 0, .7); c(g([[-.28, -1.5], [-.02, -1.62 + .03 * Math.sin(t * 2)], [-.03, -1.42], [-.26, -1.36]]), "kizil", 2.2, false); yosun(c, 12, G, G * .3, t, "mavi"); yosun(c, 30, G, G * .2, t, "sari", 2);
      const B = H - 8, q = W * .22; c([[q - 34, B], [q - 34, B - 28], [q + 34, B - 28], [q + 34, B], [q - 34, B]], "sari", 2.8, false); c([[q - 34, B - 30], [q - 28, B - 52], [q + 28, B - 52], [q + 34, B - 30]], "sari", 2.8, false); c(kut(q - 5, B - 32, 10, 12), "ak", 2.2, false); say(7, i => c(cember(q - 26 + i * 9, B - 32 - 4 * (i % 2), 4.5, 4, 0, 2 * PI, 8), i % 3 ? "sari" : "kizil", 2, true)); const z = W * .68; c([[z, B - 54], [z, B]], "ak", 3.2, false); c([[z - 26, B - 16], [z - 18, B - 2], [z, B], [z + 18, B - 2], [z + 26, B - 16]], "ak", 3.2, true); c([[z - 14, B - 42], [z + 14, B - 42]], "ak", 2.8, false); c(cember(z, B - 60, 6, 6, 0, 2 * PI, 10), "ak", 2.6, true); balik(c, sar(t * 18, W + 60) - 30, H * .88, 11, t, "mavi"); };
    // Dipte dev ahtapot: gövdesi ufkun arkasında, kolları sözlerin iki yanından uzanır.
    ZEMIN.cukur = (c, t, G) => { dalga(c, G + 3, "mavi", 3, 4, 3, .7); const a = W * .5, e = Math.min(W * .16, 78), B = H * .985, s = 3 * Math.sin(t * 1.3); c([[a - e, B], [a - e * 1.05, B - e * .8 + s], [a - e * .6, B - e * 1.5 + s], [a + e * .6, B - e * 1.5 + s], [a + e * 1.05, B - e * .8 + s], [a + e, B]], "kizil", 3.2, true); for (const y of [-1, 1]) { c(cember(a + y * e * .38, B - e * .75 + s, e * .2, e * .24, 0, 2 * PI, 14), "ak", 2.6, true); c(cember(a + y * e * .38 + 3 * Math.sin(t * .7), B - e * .72 + s, 3.5, 4.5, 0, 2 * PI, 8), "sari", 3, true); }
      for (const y of [-1, 1]) say(3, i => { const n = [], uz = [H - G * .55, (H - G) * .8, (H - G) * .5][i]; say(15, j => { const u = j / 14; n.push([a + y * (e * .9 + (W * .5 - e * .9 - 12 - 8 * i) * Math.min(1, u * (1.7 - .15 * i))) + (9 + 12 * u) * Math.sin(u * 7 + t * 1.2 + i * 2) * (u > .2 ? 1 : 0) * .7, B - 4 - uz * u * u]); }); c(n, i % 2 ? "sari" : "kizil", 3.8 - i * .5, true); say(5, j => c(cember(n[3 + j * 2][0] - y * 7, n[3 + j * 2][1], 2.6, 2.6, 0, 2 * PI, 6), "ak", 1.5, true)); }); };
    const kask = (c, dolu, bs) => { const n = cember(.015, -.01, .215, .22, 0, 2 * PI, 24).map(bs); c(n, "sari", 3, true); c(cember(.015, -.01, .245, .25, .8 * PI, 2.2 * PI, 20).map(bs), "ak", 1.6, true, .7); say(5, i => { const o = PI * (1.05 + i * .225); c(cember(.015 + Math.cos(o) * .23, -.01 + Math.sin(o) * .235, .012, .012, 0, 2 * PI, 5).map(bs), "ak", 2, true); }); const y = [[-.13, .17], [.15, .17], [.17, .23], [-.15, .23], [-.13, .17]].map(bs); dolu(y, "sari", 1); c(y, "sari", 2.5, false); c([[.1, -.14], [.16, -.06]].map(bs), "ak", 2, false, .8); say(4, i => { const u = sar(zaman * .55 + i / 4, 1), r = .014 + .022 * u; c(cember(-.14 + .05 * Math.sin(zaman * 2 + i * 2), -.28 - .55 * u, r, r, 0, 2 * PI, 8).map(bs), "mavi", 1.8, true, Math.sin(PI * u)); }); };
    const tup = (c, dolu, bs, gv) => { const n = [[-.2, -.25], [-.16, -.29], [-.1, -.25], [-.1, .0], [-.2, .0], [-.2, -.25]].map(gv); dolu(n, "ak", 1); c(n, "ak", 2.5, false); c([[-.15, -.29], [-.2, -.38], [-.12, -.42]].map(gv), "ak", 2, true); };
    KILIK.derin = [{ sapka: 0, sac: 6, ust: 2, r1: "mavi", r2: "sari", sacR: "kizil", alt: 1, arka: tup, giysi: kask }, { sapka: 0, sac: 2, ust: 3, r1: "kizil", r2: "sari", sacR: "ak", alt: 1, arka: tup, giysi: kask }];
    DUNYA_ESYA.derin = (h, c, k, t) => {
      if (h !== "sur") return false; const y = .012 * S1(t, 2);
      const g = egri([[-.62, -.24], [-.5, -.42], [-.1, -.47], [.5, -.45], [.84, -.28], [.72, -.08], [.2, -.01], [-.45, -.05], [-.62, -.24]].map(m => [m[0], m[1] + y])); c.dolu(g, "sari", 2); c(g, "sari", 3, false);
      c(cember(.13, -.5 + y, .5, .47, PI * .97, PI * 2.03, 24), "ak", 2.6, true); say(3, i => { const n = daireN(-.25 + i * .32, -.23 + y, .075, .075, 14); c.dolu(n, "mavi", 0); c(n, "ak", 2.5, true); });
      c([[-.62, -.24 + y], [-.74, -.24 + y]], "ak", 3, false); const u = .13 * Math.cos(t * 14); c([[-.74, -.24 - u + y], [-.74, -.24 + u + y]], "kizil", 5, false); c([[-.2, -.9 + y], [-.2, -1.06 + y], [-.08, -1.06 + y]], "kizil", 3.2, false);
      c([[.84, -.28 + y], [1.35, -.5], [1.35, -.04], [.84, -.2 + y]], "sari", 1.8, false, .45); say(6, i => { const v = sar(t * .9 + i / 6, 1); c(daireN(-.82 - .6 * v, -.24 - .25 * v + .05 * S1(t, 5, i), .02 + .03 * v, undefined, 8), "mavi", 2, true, 1 - v); }); return true;
    };

    // === KRALLIK ===
    const bayrak = (c, a, b, h, r, t, y = 1) => { c([[a, b], [a, b - h]], "ak", 2.6, false); const n = []; say(5, i => n.push([a + y * i * h * .13, b - h + 2 + 3 * Math.sin(t * 4 + i)])); c([...n, [a + y * h * .34, b - h * .86], ...n.slice().reverse().map(m => [m[0], m[1] + h * .3])], r, 2.4, false); };
    const burc = (c, a, alt, e, h, r, t) => { c([[a - e, alt], [a - e, alt - h], [a - e * 1.2, alt - h], [a - e * 1.2, alt - h - 16], ...[0, 1, 2].flatMap(i => { const q = a - e * 1.2 + i * e * .96; return [[q + e * .48, alt - h - 16], [q + e * .48, alt - h - 8], [q + e * .96, alt - h - 8], [q + e * .96, alt - h - 16]].slice(0, i < 2 ? 4 : 1); }), [a + e * 1.2, alt - h - 16], [a + e * 1.2, alt - h], [a + e, alt - h], [a + e, alt]], r, 2.7, false); c([[a - e * .22, alt - h * .55], [a - e * .22, alt - h * .7], [a, alt - h * .78], [a + e * .22, alt - h * .7], [a + e * .22, alt - h * .55], [a - e * .22, alt - h * .55]], "sari", 2.3, false); say(5, i => { const b = alt - h * (.1 + .17 * i), q = a - e * .7 + e * nk(i, 221 + Math.round(a)); c([[q, b], [q + e * .34, b]], "ak", 1.5, false, 0, .6); }); bayrak(c, a, alt - h - 12, 38, "kizil", t); };
    GOK.kalebayrak = (c, t) => { GOK.yildiz(c, t, 8); say(2, j => { const n = []; say(13, i => n.push([W * i / 12, 10 + j * 15 + 16 * Math.sin(i / 12 * PI) + 2 * Math.sin(t + i)])); c(n, "ak", 1.8, true); n.slice(0, 12).forEach((m, i) => c([[m[0] + 4, m[1]], [m[0] + W / 24, m[1] + 19 + 3 * Math.sin(t * 2 + i)], [m[0] + W / 12 - 4, m[1]]], ["kizil", "sari", "mavi"][(i + j) % 3], 2.3, false)); }); };
    GOK.kalefirtina = (c, t) => { say(6, i => { const n = [], y = H * (.03 + .055 * i); say(18, j => n.push([W * (j / 15) - 30 + 12 * Math.sin(t * .6 + i), y + 9 * Math.sin(j * .8 + t * 1.8 + i * 2)])); c(n, i % 2 ? "sari" : "ak", 2, true, 0, .55); }); say(26, i => { const u = sar(t * (.35 + .3 * nk(i, 231)) + nk(i, 232), 1), b = yerG() * nk(i, 233); c([[W * u, b], [W * u + 16, b - 4]], i % 3 ? "sari" : "kizil", 2, false, 0, .8 * Math.sin(PI * u)); }); say(3, i => { const a = W * (.18 + .32 * i), n = []; say(20, j => n.push([a + (4 + j * 1.5) * Math.cos(j * 1.1 + t * 3), H * .28 - j * H * .011])); c(n, "ak", 1.8, true, 0, .4); }); };
    // Ejderha gökte dolaşır, arada ateş püskürtür.
    GOK.kaleejder = (c, t) => { GOK.yildiz(c, t, 9); const e = Math.min(W * .13, 62), a = W * .5 + W * .22 * Math.sin(t * .28), b = H * .15 + 9 * Math.sin(t * .9), y = Math.cos(t * .28) > 0 ? 1 : -1, k = .8 * Math.sin(t * 2.4), g = n => n.map(m => [a + m[0] * e * y, b + m[1] * e]);
      c(g([[1.35, -.42], [1.1, -.62], [.85, -.3], [.6, .05], [0, .3], [-.6, .12], [-1.1, .25], [-1.6, -.05], [-1.95, -.3]]), "kizil", 3.2, true); c(g([[1.35, -.42], [1.5, -.28], [1.15, -.2], [.9, .12], [.1, .55], [-.6, .35], [-1.1, .38], [-1.95, -.3]]), "kizil", 2.6, true); c(g([[-1.95, -.3], [-2.15, -.5], [-2.2, -.2], [-1.95, -.3]]), "kizil", 2.4, false); for (const s of [0, .32]) c(g([[.3 - s, .12], [-.1 - s, -.75 - k], [-.55 - s, -1.05 - k * 1.2], [-.5 - s, -.6 - k * .7], [-.85 - s, -.55 - k * .6], [-.65 - s, -.25 - k * .3], [-.45 - s, .1]]), s ? "ak" : "sari", 2.4, false, s ? .5 : 0); c(g([[1.1, -.62], [.95, -.85]]), "ak", 2.3, false); c(g(cember(1.17, -.46, .05, .05, 0, 2 * PI, 6)), "ak", 2, true); for (const q of [-.15, .35]) c(g([[q, .45], [q + .05, .75], [q + .2, .78]]), "kizil", 2.3, false);
      const u = sar(t, 4.5); if (u < 1.5) say(6, i => { const v = Math.min(1, u * 2) * (i + 1) / 6, r = .1 + .2 * v; c(g(cember(1.55 + v * 1.1, -.3 + .1 * v + .06 * Math.sin(t * 12 + i), r, r, 0, 2 * PI, 7)), i % 2 ? "sari" : "kizil", 2.3, true, 0, 1 - v * .6); }); };
    ZEMIN.surlar = (c, t, G) => { const e = Math.min(W * .075, 40); burc(c, e * 1.3, G, e, G * .5, "ak", t); burc(c, W - e * 1.3, G, e, G * .58, "ak", t + 1); c([[0, G + 3], [W, G + 3]], "ak", 3.2, false); const B = H - 4, h = H * .085, m = Math.ceil(W / 52); const n = [[0, B - h]]; say(m, i => n.push([i * 52, B - h - 16], [i * 52 + 28, B - h - 16], [i * 52 + 28, B - h], [i * 52 + 52, B - h])); c(n, "ak", 2.8, false); say(4, j => say(m + 1, i => { const q = i * 52 - (j % 2) * 26; c([[q + 3, B - h + 6 + j * h / 4], [q + 46, B - h + 6 + j * h / 4]], nk(i + j * 9, 241) > .75 ? "sari" : "ak", 1.6, false, 0, .55); })); const a = W * .5; c([[a - 32, B], [a - 32, B - h * .6], [a, B - h * .98], [a + 32, B - h * .6], [a + 32, B]], "kizil", 3, true); say(4, i => c([[a - 21 + i * 14, B], [a - 21 + i * 14, B - h * .7]], "kizil", 2, false)); for (const y of [-1, 1]) { const q = a + y * 62, v = 8 + 3 * Math.sin(t * 9 + y); c([[q, B - h * .3], [q, B - h * .6]], "sari", 3, false); c([[q - 6, B - h * .6], [q, B - h * .6 - v * 2], [q + 6, B - h * .6], [q - 6, B - h * .6]], "kizil", 2.4, true); } };
    ZEMIN.meydan = (c, t, G) => { c(dag(13, 0).map(i => [W * i / 12, G + 3 + 3 * Math.sin(i * 1.9)]), "sari", 3, true); say(2, i => { const a = W * (i ? .88 : .1), e = 34; c([[a - e, G], [a - e * .8, G - 40], [a, G - 78], [a + e * .8, G - 40], [a + e, G]], i ? "mavi" : "kizil", 2.8, false); c([[a - 9, G], [a, G - 36], [a + 9, G]], "ak", 2.2, false); c([[a - e * .8, G - 40], [a + e * .8, G - 40]], "ak", 2, false); bayrak(c, a, G - 76, 28, "sari", t + i); }); const B = H - 4, m = Math.ceil(W / 38); say(m, i => { const q = i * 38 + 12 * nk(i, 251), h = H * (.07 + .05 * nk(i, 252)), s = 3 * Math.sin(t * 1.3 + i); c([[q, B], [q + s, B - h]], "ak", 2.2, false); c([[q + s - 4, B - h], [q + s, B - h - 13], [q + s + 4, B - h], [q + s - 4, B - h]], "ak", 2, false); if (i % 3 === 1) { c(cember(q + 15, B - 15, 13, 15, 0, 2 * PI, 14), ["kizil", "mavi"][i % 2], 2.6, true); c([[q + 15, B - 29], [q + 15, B - 1]], "sari", 2, false); c([[q + 3, B - 15], [q + 27, B - 15]], "sari", 2, false); } if (i % 4 === 2) bayrak(c, q + 8, B, h * 1.25, i % 8 === 2 ? "kizil" : "mavi", t + i); }); };
    ZEMIN.taht = (c, t, G) => { c([[0, G + 3], [W, G + 3]], "sari", 3, false); for (const y of [0, 1]) { const a = y ? W - 24 : 24; c([[a - 15, G], [a - 15, G * .1]], "ak", 2.7, false); c([[a + 15, G], [a + 15, G * .1]], "ak", 2.7, false); c([[a - 21, G * .1], [a + 21, G * .1]], "ak", 3, false); c([[a - 21, G], [a + 21, G]], "ak", 3, false); const q = y ? W - 66 : 66; c([[q - 17, G * .2], [q + 17, G * .2], [q + 17, G * .5], [q + 2 * Math.sin(t), G * .58], [q - 17, G * .5], [q - 17, G * .2]], y ? "mavi" : "kizil", 2.6, false); c([[q - 8, G * .36], [q - 9, G * .29], [q - 3, G * .33], [q, G * .28], [q + 3, G * .33], [q + 9, G * .29], [q + 8, G * .36], [q - 8, G * .36]], "sari", 2.2, false); } const D = H - G; for (const y of [-1, 1]) c([[cx + y * 34, G + 4], [cx + y * W * .34, H]], "kizil", 2.8, false); say(7, i => { const u = (i + 1) / 8; c([[cx - 34 - (W * .34 - 34) * u * u, G + D * u * u], [cx + 34 + (W * .34 - 34) * u * u, G + D * u * u]], "kizil", 1.5, false, 0, .35); }); say(4, i => { const a = W * (.07 + (i % 2) * .86), b = G + D * (i < 2 ? .35 : .78), v = 9 + 3 * Math.sin(t * 9 + i); c([[a, b + 30], [a, b]], "sari", 2.8, false); c([[a - 9, b + 30], [a + 9, b + 30]], "sari", 2.8, false); c([[a - 5, b], [a, b - v * 2], [a + 5, b], [a - 5, b]], "kizil", 2.4, true); }); };
    KILIK.kale = [{ sapka: 0, sac: -1, ust: 2, r1: "ak", r2: "mavi", sacR: "ak", alt: 1, arka: (c, dolu, bs, gv) => { const k = .05 * S1(zaman, 3), n = [[-.06, -.28], [.05, -.28], [-.1, .1], [-.3 - k, .28], [-.34 - k, .12], [-.2, -.1], [-.06, -.28]].map(gv); dolu(n, "kizil", 2); c(n, "kizil", 2.8, true); }, giysi: (c, dolu, bs, gv) => { const n = [[-.16, .14], [-.19, -.02], [-.15, -.15], [0, -.21], [.15, -.15], [.19, -.03], [.17, -.045], [.02, -.085], [-.09, -.05], [-.1, .15], [-.16, .14]].map(bs); dolu(n, "ak", 2); c(n, "ak", 2.7, false); const k = .03 * S1(zaman, 5), p = egri([[.02, -.2], [-.05, -.36], [-.2 - k, -.38], [-.33 - k, -.24], [-.2, -.28], [-.08, -.2]]).map(bs); dolu(p, "kizil", 2); c(p, "kizil", 2.5, false); c([[0, -.24], [0, -.06]].map(gv), "sari", 2.6, false); c([[-.06, -.17], [.06, -.17]].map(gv), "sari", 2.6, false); } },
      { sapka: 0, sac: 1, ust: 1, r1: "mavi", r2: "sari", sacR: "sari", alt: 0, arka: null, giysi: (c, dolu, bs) => { const n = [[-.12, -.14], [-.14, -.27], [-.06, -.2], [0, -.3], [.06, -.2], [.14, -.27], [.12, -.14], [-.12, -.14]].map(bs); dolu(n, "sari", 2); c(n, "sari", 2.5, false); c(cember(0, -.17, .018, .018, 0, 2 * PI, 6).map(bs), "kizil", 2.4, true); } }];
    DUNYA_ESYA.kale = (h, c, k, t) => {
      if (h === "dovus") { const [a, b] = k.eA, o = -.9 + .7 * S1(t, 7), q = [a + Math.cos(o) * .5, b + Math.sin(o) * .5], s = [-Math.sin(o) * .07, Math.cos(o) * .07]; c([[a, b], q], "ak", 4.2, false); c([[a + Math.cos(o) * .07 - s[0], b + Math.sin(o) * .07 - s[1]], [a + Math.cos(o) * .07 + s[0], b + Math.sin(o) * .07 + s[1]]], "sari", 3.6, false); const [e, f] = k.eB, n = [[e - .13, f - .16], [e, f - .2], [e + .13, f - .16], [e + .12, f + .04], [e, f + .17], [e - .12, f + .04], [e - .13, f - .16]]; c.dolu(n, "mavi", 2); c(n, "mavi", 3, false); c([[e, f - .19], [e, f + .15]], "sari", 2.6, false); c([[e - .12, f - .05], [e + .12, f - .05]], "sari", 2.6, false); if (S1(t, 7) > .6) isinlar(c, q[0], q[1], .04, .14, 7, t); return true; }
      if (h !== "sur") return false;
      // At: ikisi de sırtında.
      const y = .035 * S1(t, 10), m = n => n.map(q => [q[0], q[1] + y - .08]), bac = (a, f) => { const o = S1(t, 10, f); c(m([[a, -.2], [a + .1 * o, -.08 - .04 * Math.max(0, S1(t, 10, f + 1.4))], [a + .17 * o - .03, .08 - .07 * Math.max(0, S1(t, 10, f + 1.4))]]), "ak", 4, false); }; bac(-.28, 0); bac(-.18, 2.4); bac(.42, 1); bac(.52, 3.4);
      const g = egri(m([[-.38, -.34], [-.2, -.42], [.15, -.36], [.45, -.44], [.6, -.72], [.66, -.84], [.78, -.8], [.97, -.66], [.94, -.58], [.78, -.62], [.7, -.42], [.6, -.2], [.3, -.14], [-.2, -.15], [-.38, -.34]])); c.dolu(g, "ak", 1); c(g, "ak", 3, false); c(m([[.66, -.83], [.66, -.94], [.72, -.84]]), "ak", 2.4, false); c(daireN(.78, -.71 + y - .08, .013, .013, 6), "ak", 2.6, true); say(5, i => c(m([[.64 - i * .045, -.82 + i * .09], [.5 - i * .045, -.84 + i * .09 + .03 * S1(t, 9, i)]]), "kizil", 2.6, true)); c(m([[-.38, -.33], [-.55, -.36], [-.66, -.14 + .05 * S1(t, 6)]]), "kizil", 4, true); const s = m([[-.16, -.42], [.32, -.42], [.36, -.18], [-.18, -.18], [-.16, -.42]]); c.dolu(s, "kizil", 2); c(s, "sari", 2.5, false); c(m([[.9, -.62], [.3, -.52]]), "sari", 2, true);
      say(5, i => { const u = sar(t * 1.6 + i / 5, 1); c(daireN(-.5 - .7 * u, -.02 - .15 * u, .02 + .06 * u, undefined, 8), "sari", 2, true, 1 - u); }); return true;
    };

    // === KARAVAN YOLU ===
    const minikaravan = (c, a, b, s, y, t) => { const g = n => n.map(m => [a + m[0] * s * y, b + m[1] * s]); c(g([[-1, -.15], [-1, -.85], [-.85, -1], [.55, -1], [.9, -.55], [1, -.5], [1, -.15], [-1, -.15]]), "sari", 2.6, false); c(g([[-1, -.45], [.95, -.45]]), "kizil", 2.4, false); say(3, i => c(g(kut(-.8 + i * .42, -.85, .3, .28)), "mavi", 2, false)); for (const q of [-.6, .6]) c(g(cember(q, -.1, .17, .17, 0, 2 * PI, 10)), "ak", 2.4, true); };
    GOK.yolbatimi = (c, t) => { const G = yerG(), a = W * .5, r = Math.min(W * .24, 110); c(cember(a, G * .5, r, r, PI, 2 * PI, 30), "sari", 2.8, true); say(6, i => c([[a - r * (1 - .02 * i), G * .5 + 8 + i * 9], [a + r * (1 - .08 * i), G * .5 + 8 + i * 9]], i % 2 ? "kizil" : "sari", 2.5, false, 0, 1 - i * .13)); say(9, i => { const o = PI * (1 + (i + .5) / 9); c([[a + Math.cos(o) * r * 1.15, G * .5 + Math.sin(o) * r * 1.15], [a + Math.cos(o) * r * (1.35 + .06 * Math.sin(t * 2 + i)), G * .5 + Math.sin(o) * r * 1.35]], "sari", 2.2, false); }); say(4, i => { const q = sar(t * 6 + i * 130, W + 120) - 60, b = H * (.05 + .035 * (i % 3)); c([[q - 34, b], [q - 10, b - 7], [q + 12, b - 4], [q + 36, b]], "kizil", 2.1, true, 0, .7); }); say(4, i => { const q = W * (.15 + .07 * i) + 10 * Math.sin(t * .5), b = H * (.08 + .015 * (i % 2)), k = 3 * Math.sin(t * 5 + i); c([[q - 8, b - 4 - k], [q, b], [q + 8, b - 4 - k]], "ak", 2, true); }); };
    GOK.yolgece = (c, t) => { GOK.yildiz(c, t, 16); const s = sar(t * 34, 240); for (let j = 0; j < 2; j++) { const n = []; for (let q = -240; q < W + 250; q += 30) { const u = sar(q + s, 240) / 240; n.push([q, H * (.045 + .025 * j) + 20 * Math.sin(PI * u)]); } c(n, "ak", 1.5, true, 0, .7); } for (let q = -s; q < W + 30; q += 240) { c([[q, H * .03], [q, yerG()]], "kizil", 3, false); for (const b of [.045, .07]) c([[q - 22, H * b], [q + 22, H * b]], "kizil", 2.4, false); } const u = sar(t * .25, 1); if (u < .4) c([[W * (.9 - u), H * (.04 + .25 * u)], [W * (1 - u), H * (.02 + .25 * u)]], "sari", 2.6, false, 0, 1 - u * 2.4); };
    GOK.yolbulut = (c, t) => { say(5, i => { const q = sar(-t * (10 + 4 * (i % 3)) + i * 110, W + 150) - 75, b = H * (.05 + .055 * (i % 3)), e = 24 + 8 * (i % 3); c([[q - e, b], [q - e * .9, b - e * .4], [q - e * .4, b - e * .45], [q - e * .1, b - e * .8], [q + e * .45, b - e * .5], [q + e * .9, b - e * .4], [q + e, b], [q - e, b]], "ak", 2.3, true, 0, .8); }); { const q = W - sar(t * 20, W + 300) + 120, b = H * .09; c([[q - 26, b], [q - 30, b - 13], [q - 20, b - 5], [q + 16, b - 5], [q + 26, b + 2], [q + 14, b + 6], [q - 26, b]], "mavi", 2.5, false); c([[q - 5, b], [q + 6, b + 15], [q + 10, b + 1]], "mavi", 2.2, false); c([[q - 32, b], [q - 120, b + 2 * Math.sin(t * 2)]], "ak", 1.7, false, 0, .5); } };
    ZEMIN.asfalt = (c, t, G) => { c([[0, G + 3], [W, G + 3]], "ak", 3, false); const s = sar(t * 42, 200); for (let q = -s; q < W + 120; q += 200) { const i = Math.round((q + s + Math.floor(t * 42 / 200) * 200) / 200); if (i % 2) { c([[q, G], [q, G * .76]], "ak", 2.4, false); c([[q - 24, G * .76], [q, G * .64], [q + 24, G * .76], [q, G * .88], [q - 24, G * .76]], "sari", 2.6, false); c([[q - 6, G * .8], [q - 6, G * .74], [q + 7, G * .74], [q + 2, G * .71]], "kizil", 2.4, false); } else { c([[q, G], [q, G * .7]], "mavi", 4, true); c([[q - 20, G * .83], [q - 20, G * .9], [q, G * .9]], "mavi", 3.4, true); c([[q + 18, G * .76], [q + 18, G * .84], [q, G * .84]], "mavi", 3.4, true); } } const B = H - 8, T = H * .87; c([[0, T], [W, T]], "ak", 2.6, false); const d = sar(t * 90, 76); for (let q = -d; q < W; q += 76) c([[q, (T + B) / 2], [q + 40, (T + B) / 2]], "sari", 4, false); c([[0, B], [W, B]], "ak", 2.6, false); for (let q = -sar(t * 42, 110); q < W + 30; q += 110) { c([[q, T], [q, T - 20]], "ak", 2.6, false); c([[q - 4, T - 15], [q + 4, T - 15]], "kizil", 3, false); } minikaravan(c, W * .5 + W * .22 * Math.sin(t * .25), B - 2, Math.min(40, H * .045), 1, t); };
    ZEMIN.benzin = (c, t, G) => { c([[0, G + 3], [W, G + 3]], "ak", 3, false); const a = W * .8, e = Math.min(W * .2, 120); c([[a - e, G * .4], [a + e, G * .4], [a + e, G * .47], [a - e, G * .47], [a - e, G * .4]], "kizil", 3, false); for (const y of [-.7, .7]) c([[a + e * y, G * .47], [a + e * y, G]], "ak", 2.8, false); for (const y of [-.28, .28]) { const q = a + e * y; c(kut(q - 14, G * .68, 28, G * .32), "sari", 2.7, false); c(kut(q - 9, G * .72, 18, G * .07), "mavi", 2.1, false); c([[q + 14, G * .74], [q + 23, G * .8], [q + 20, G * .93], [q + 14, G * .9]], "ak", 2.2, true); } const b = W * .1; c([[b, G], [b, G * .5]], "ak", 3, false); c(cember(b, G * .42, 24, 24, 0, 2 * PI, 18), "sari", 2.8, true, 0, .7 + .3 * Math.sin(t * 6)); c([[b - 9, G * .46], [b, G * .36], [b + 9, G * .46], [b - 9, G * .46]], "kizil", 2.5, true); const B = H - 6; c([[0, B], [W, B]], "ak", 2.6, false); minikaravan(c, W * .26, B, Math.min(46, H * .055), 1, t); say(3, i => { const q = W * (.56 + .13 * i); c(cember(q, B - 11, 15, 7, 0, 2 * PI, 12), "ak", 2.3, true); c(cember(q, B - 22, 15, 7, 0, 2 * PI, 12), i % 2 ? "kizil" : "mavi", 2.3, true); }); };
    ZEMIN.kampyeri = (c, t, G) => { c(dag(13, 0).map(i => [W * i / 12, G + 3 + 3 * Math.sin(i * 1.5)]), "sari", 3, true); say(6, i => { const a = W * (i < 3 ? .04 + .08 * i : .8 + .08 * (i - 3)), h = G * (.34 + .16 * nk(i, 261)); say(3, j => c([[a - 19 + j * 4, G - h * j * .28], [a, G - h * (.45 + j * .28)], [a + 19 - j * 4, G - h * j * .28]], "mavi", 2.5, false)); }); const n = []; say(17, i => n.push([W * i / 16, G * .3 + 26 * Math.sin(PI * sar(i / 8, 1))])); c(n, "ak", 1.7, true); n.forEach((m, i) => { if (i % 2) c(cember(m[0], m[1] + 8, 5, 6, 0, 2 * PI, 9), RENK3[(i >> 1) % 3], 2.5, true, 0, .6 + .4 * Math.sin(t * 2.5 + i)); }); const B = H - 6; c([[0, B], [W, B]], "sari", 2.5, false); minikaravan(c, W * .2, B, Math.min(48, H * .058), 1, t); const a = W * .78; c([[a - 40, B], [a, B - 48], [a + 40, B]], "kizil", 2.8, false); c([[a - 11, B], [a, B - 28], [a + 11, B]], "sari", 2.3, false); const q = W * .52; say(3, i => { const h = 16 + 7 * Math.sin(t * 8 + i * 2); c([[q - 10 + i * 8, B - 4], [q - 8 + i * 7, B - h], [q - 2 + i * 6, B - 4]], i % 2 ? "sari" : "kizil", 2.5, true); }); c([[q - 16, B - 1], [q + 16, B - 6]], "ak", 3, false); };
    const gunesGoz = (c, dolu, bs) => { for (const y of [-1, 1]) { const n = cember(.03 + y * .055, -.018, .045, .038, 0, 2 * PI, 12).map(bs); dolu(n, "mavi", 2); c(n, "ak", 2.2, true); } c([[.02, -.03], [.04, -.03]].map(bs), "ak", 2.2, false); };
    KILIK.karavan = [{ sapka: 5, sac: 0, ust: 3, r1: "kizil", r2: "ak", sacR: "sari", alt: 0, giysi: gunesGoz }, { sapka: 2, sac: 7, ust: 1, r1: "sari", r2: "mavi", sacR: "kizil", alt: 0 }];
    DUNYA_ESYA.karavan = (h, c, k, t) => {
      if (h !== "sur") return false; const y = .008 * S1(t, 17), m = n => n.map(q => [q[0], q[1] + y]);
      const alt = m([[-1, -.12], [-1, -.44], [.68, -.44], [.8, -.36], [.84, -.12], [-1, -.12]]); c.dolu(alt, "sari", 2); c(alt, "sari", 3, false); c(m([[-1, -.3], [.82, -.3]]), "kizil", 3.6, false); c(m([[-1, -.24], [.82, -.24]]), "ak", 2.2, false);
      c(m([[-1, -.44], [-1, -1.04], [-.92, -1.12], [.42, -1.12], [.54, -1.04], [.68, -.44]]), "sari", 3.2, false); for (const a of [-.58, -.2]) c(m([[a, -1.1], [a, -.44]]), "sari", 2.5, false); c(m(kut(-.94, -.98, .3, .46)), "mavi", 2.3, false); c(m([[-.94, -.98], [-.86, -.75], [-.94, -.56]]), "kizil", 2, true); c(m([[-.64, -.98], [-.72, -.75], [-.64, -.56]]), "kizil", 2, true);
      for (const [a, e, r] of [[-.8, .5, "kizil"], [-.34, .34, "mavi"]]) { const n = m(kut(a, -1.28 + (e < .4 ? .03 : 0), e * .8, .15)); c.dolu(n, r, 1); c(n, r, 2.5, false); c(m([[a + e * .25, -1.28], [a + e * .25, -1.13]]), "ak", 2, false); }
      c(daireN(.8, -.3 + y, .035, .04), "ak", 2.4, true); c([[.86, -.32], [1.3, -.42], [1.3, -.14], [.86, -.26]], "sari", 1.7, false, .4); for (const a of [-.64, .5]) { const w = daireN(a, -.1, .12, .12, 16); c.dolu(w, "ak", 0); c(w, "ak", 2.8, true); const o = t * 11; c([[a - Math.cos(o) * .09, -.1 - Math.sin(o) * .09], [a + Math.cos(o) * .09, -.1 + Math.sin(o) * .09]], "ak", 2, false); }
      say(4, i => { const u = sar(t * 1.3 + i / 4, 1); c(daireN(-1.06 - .4 * u, -.12 - .14 * u, .02 + .05 * u, undefined, 8), "ak", 1.9, true, 1 - u); }); return true;
    };

    // === GECE TRENİ ===
    const lamba = (c, a, alt, h, t) => { c([[a, alt], [a, alt - h]], "ak", 2.7, false); c([[a, alt - h], [a + 9, alt - h - 9], [a + 20, alt - h]], "ak", 2.4, true); c([[a + 12, alt - h], [a + 28, alt - h], [a + 24, alt - h + 11], [a + 16, alt - h + 11], [a + 12, alt - h]], "sari", 2.5, false); for (const y of [-1, 1]) c([[a + 20 + y * 7, alt - h + 14], [a + 20 + y * 30, alt - h * .35]], "sari", 1.5, false, 0, .25 + .05 * Math.sin(t * 7)); };
    GOK.trengece = (c, t) => { GOK.yildiz(c, t, 12); const a = W * .82, b = H * .08; c(cember(a, b, 25, 25, 0, 2 * PI, 22), "ak", 2.8, true); say(3, i => c(cember(a - 8 + 9 * i, b - 6 + 8 * (i % 2), 4 - i * .8, 3.5 - i * .8, 0, 2 * PI, 8), "ak", 1.7, true, 0, .7)); const s = t * 30; say(3, i => { const q = W - sar(s * (1 + .2 * i) + i * 190, W + 180) + 60, y = H * (.05 + .05 * i); c([[q - 50, y], [q - 20, y - 6], [q + 20, y - 2], [q + 52, y]], "mavi", 2.1, true, 0, .7); }); };
    GOK.trenkar = (c, t) => { say(46, i => { const u = sar(t * (.28 + .2 * nk(i, 271)) + nk(i, 272), 1), v = nk(i, 273), a = W * (1.15 - u * 1.3), b = yerG() * (v + u * .25); if (i % 4) c([[a, b], [a + 13, b - 4]], "ak", 1.9, false, 0, .8); else say(3, j => { const o = j * PI / 3 + t; c([[a - Math.cos(o) * 6, b - Math.sin(o) * 6], [a + Math.cos(o) * 6, b + Math.sin(o) * 6]], "ak", 1.9, false); }); }); };
    GOK.trentunel = (c, t) => { const G = yerG(); say(4, i => c(cember(cx, G, W * (.34 + .07 * i), G * (.66 + .09 * i), PI, 2 * PI, 34), i % 2 ? "ak" : "mavi", 2.4, true, 0, .9 - .18 * i)); say(6, i => { const u = sar(t * .7 + i / 6, 1), a = W * (1.1 - 1.2 * u); c([[a, G * .13], [a + 44, G * .13]], "sari", 4.5, false, 0, Math.sin(PI * u)); c([[a, G * .17], [a + 90, G * .17]], "sari", 1.5, false, 0, .4 * Math.sin(PI * u)); }); };
    const vagonlar = (c, x0, alt, s, n, t, isik) => { say(n, i => { const a = x0 - i * s * 2.3, b = alt + 1.5 * Math.sin(t * 14 + i); if (!i) { c([[a, b], [a, b - s * .5], [a + s * .9, b - s * .5], [a + s * .9, b - s * 1.05], [a + s * 1.6, b - s * 1.05], [a + s * 1.6, b], [a, b]].map(m => [2 * a + s * 1.6 - m[0], m[1]]), "kizil", 2.8, false); c([[a + s * 1.05, b - s * .5], [a + s * 1.0, b - s * .95], [a + s * 1.3, b - s * .95], [a + s * 1.25, b - s * .5]], "ak", 2.5, false); c(kut(a + s * .18, b - s * .9, s * .4, s * .3), "sari", 2.2, false); c([[a + s * 1.6, b], [a + s * 1.9, b], [a + s * 1.6, b - s * .3]], "ak", 2.3, false); say(5, j => { const u = sar(t * .7 + j / 5, 1), r = s * (.1 + .28 * u); c(cember(a + s * 1.15 - s * 2.6 * u, b - s * 1.1 - s * .8 * u, r, r * .8, 0, 2 * PI, 9), "ak", 2, true, 0, 1 - u); }); } else { c([[a - s * .35, b], [a - s * .35, b - s * .95], [a + s * 1.7, b - s * .95], [a + s * 1.7, b], [a - s * .35, b]], i % 2 ? "mavi" : "ak", 2.6, false); say(4, j => c(kut(a - s * .2 + j * s * .47, b - s * .75, s * .33, s * .35), "sari", 2, false, 0, isik)); } for (const q of [.05, .55, 1.1, 1.45]) c(cember(a + s * q, b + s * .1, s * .15, s * .15, 0, 2 * PI, 9), "ak", 2.1, true); }); };
    ZEMIN.peron = (c, t, G) => { c([[0, G + 3], [W, G + 3]], "ak", 3.2, false); lamba(c, W * .05, G, G * .58, t); lamba(c, W * .87, G, G * .5, t + 2); const a = W * .5, b = G * .17; c([[a - 30, 0], [a - 30, b - 27]], "ak", 2, false); c(cember(a - 30, b, 27, 27, 0, 2 * PI, 22), "ak", 2.8, true); c([[a - 30, b], [a - 30 + 18 * Math.sin(t * .5), b - 18 * Math.cos(t * .5)]], "kizil", 2.5, false); c([[a - 30, b], [a - 30 + 11 * Math.sin(t * .05), b - 11 * Math.cos(t * .05)]], "ak", 2.8, false); c([[a + 14, b - 15], [a + 90, b - 15], [a + 90, b + 15], [a + 14, b + 15], [a + 14, b - 15]], "mavi", 2.5, false); c([[a + 24, b - 4], [a + 64, b - 4], [a + 58, b - 9]], "sari", 2.2, false); c([[a + 24, b + 6], [a + 80, b + 6]], "ak", 1.8, false); c([[0, G + 12], [W, G + 12]], "sari", 2, false, 0, .6); const B = H - 14; for (let q = -10; q < W + 20; q += 26) c([[q, B + 3], [q - 7, B + 12]], "kizil", 3, false); c([[0, B], [W, B]], "ak", 2.7, false); c([[0, B + 10], [W, B + 10]], "ak", 2.7, false); const s = Math.min(46, H * .055), u = Math.min(1, sar(t, 16) / 5), x0 = -s * 2 + (W * .62 + s * 2) * (1 - (1 - u) ** 2); vagonlar(c, x0, B - 6, s, 4, sar(t, 16) < 5 ? t : 0, 1); };
    // Vagonun içi: camların dışından gece akar.
    ZEMIN.vagon = (c, t, G) => { c([[0, G + 3], [W, G + 3]], "ak", 3.2, false); c([[0, G * .09], [W, G * .09]], "ak", 2.8, false); const m = Math.max(2, Math.round(W / 190)), e = W / m; say(m, i => { const a = i * e + e * .1, b = G * .2, g = e * .8, h = G * .4; c([[a + 9, b], [a + g - 9, b], [a + g, b + 9], [a + g, b + h - 9], [a + g - 9, b + h], [a + 9, b + h], [a, b + h - 9], [a, b + 9], [a + 9, b]], "ak", 2.9, false); const ic = (q, w) => [Math.max(a + 5, Math.min(a + g - 5, q)), Math.max(a + 5, Math.min(a + g - 5, q + w))]; say(5, j => { const q = a + g - sar(t * (60 + 22 * j) + j * 57 + i * 33, g + 40), [x0, x1] = ic(q, 26 + 9 * j); if (x1 - x0 > 3) c([[x0, b + h * (.16 + .15 * j)], [x1, b + h * (.16 + .15 * j)]], j % 2 ? "sari" : "mavi", 2, false, 0, .75); }); const q = a + g - sar(t * 130 + i * 90, g * 2.2); if (q > a + 9 && q < a + g - 9) { c([[q, b + 6], [q, b + h - 6]], "kizil", 3, false); } const n = []; say(9, j => n.push([a + 5 + (g - 10) * j / 8, b + h * .86 - h * .12 * Math.abs(Math.sin(j * .7 + t * .9))])); c(n, "mavi", 2.2, true); c([[a, G * .15], [a + g, G * .15]], "sari", 2.4, false); say(2, j => { const z = a + g * (.18 + .42 * j); c(kut(z, G * .15 - 19, 34, 18), j % 2 ? "kizil" : "mavi", 2.2, false); c([[z + 11, G * .15 - 19], [z + 13, G * .15 - 24], [z + 21, G * .15 - 24], [z + 23, G * .15 - 19]], "ak", 1.9, false); }); }); say(Math.ceil(W / 60), i => { const a = i * 60 + 24, s = 5 * Math.sin(t * 2.2 + i * .2); c([[a, G * .09], [a + s, G * .15]], "ak", 1.7, false, 0, .7); c(cember(a + s, G * .17, 6, 7, 0, 2 * PI, 9), "ak", 2, true, 0, .7); });
      const B = H - 14, s = Math.min(42, H * .05); c([[0, B], [W, B]], "ak", 2.6, false); for (let q = -sar(t * 80, 26); q < W + 20; q += 26) c([[q, B + 3], [q - 7, B + 12]], "kizil", 2.8, false); vagonlar(c, W * .72 + 6 * Math.sin(t * .7), B - 6, s, 4, t, 1); };
    ZEMIN.kopru = (c, t, G) => { c([[0, G + 3], [W, G + 3]], "ak", 3.2, false); say(Math.ceil(W / 46) + 1, i => c([[i * 46, G + 3], [i * 46 + 23, G + 20], [i * 46 + 46, G + 3]], "kizil", 2.1, false, 0, .8)); c([[0, G + 20], [W, G + 20]], "kizil", 2.6, false); for (const y of [.04, .96]) { c([[W * y, G + 20], [W * y, H]], "ak", 3, false); c([[W * y + (y < .5 ? 16 : -16), G + 20], [W * y + (y < .5 ? 16 : -16), H]], "ak", 2.2, false); } const B = H * .9, s = Math.min(44, H * .052); c([[0, B], [W, B]], "ak", 2.7, false); const m = Math.ceil(W / 92); say(m, i => c(cember(i * 92 + 46, H + 12, 38, H - B - 2 + 8, PI, 2 * PI, 16), "ak", 2.4, true)); vagonlar(c, sar(t * 46, W + s * 11) - s * 2, B - 6, s, 4, t, 1); };
    const atki = r => ({ arka: null, giysi: (c, dolu, bs, gv) => { const k = .05 * S1(zaman, 3.4), n = [[-.1, -.3], [.1, -.3], [.11, -.235], [-.11, -.235], [-.1, -.3]].map(gv); dolu(n, r, 2); c(n, r, 2.6, false); const u = [[-.07, -.25], [-.2, -.22 + k], [-.33, -.15 - k], [-.31, -.09 - k], [-.19, -.16 + k], [-.07, -.2]].map(gv); dolu(u, r, 2); c(u, r, 2.5, false); c([[0, -.22], [0, .04]].map(gv), "ak", 1.8, false); for (const b of [-.17, -.08]) c([[.04, b], [.045, b + .006]].map(gv), "ak", 3, false); } });
    KILIK.tren = [{ sapka: 2, sac: 5, ust: 2, r1: "mavi", r2: "ak", sacR: "ak", alt: 1, ...atki("kizil") }, { sapka: 1, sac: 1, ust: 1, r1: "ak", r2: "kizil", sacR: "kizil", alt: 0, ...atki("sari") }];
    DUNYA_ESYA.tren = (h, c, k, t) => {
      if (h !== "sur") return false; const y = .006 * S1(t, 13);
      // Karşılıklı değil yan yana: pencere kenarı koltuğu, dizlerinin önünde bavul.
      for (const a of [-.3, .5]) { const n = [[a - .07, -.02], [a - .07, -.56], [a + .02, -.6], [a + .07, -.54], [a + .05, -.02], [a - .07, -.02]].map(m => [m[0], m[1] + y]); if (a < 0) { c.dolu(n, "kizil", 2); c(n, "kizil", 2.8, false); } }
      const o = kut(-.3, -.27 + y, .68, .17); c.dolu(o, "kizil", 2); c(o, "kizil", 2.9, false); for (const a of [-.24, .32]) c([[a, -.1], [a, 0]], "ak", 3, false); const b = kut(.52, -.26, .34, .26); c.dolu(b, "sari", 1); c(b, "sari", 2.8, false); c([[.62, -.26], [.63, -.33], [.75, -.33], [.76, -.26]], "sari", 2.5, false); for (const a of [.59, .79]) c([[a, -.26], [a, 0]], "ak", 2, false); return true;
    };
  }
  function dunyaCiz(o) {
    if (arka.width !== tuval.width || arka.height !== tuval.height) { arka.width = tuval.width; arka.height = tuval.height; arkaTaze = -1; }
    const no = Math.floor(zaman * 5);
    if (no === arkaTaze && gokZ >= 1 && zemZ >= 1 && sahneG === arkaG) return;
    arkaG = sahneG;
    arkaTaze = no;
    bosalt(); x = arkaX;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, arka.width, arka.height);
    x.setTransform(o, 0, 0, o, 0, 0); x.lineCap = x.lineJoin = "round";
    tohum = 50000;
    let p = gokZ;
    const c = (n, renk, w, kivrik, d = 0, isik = 1) => { const k = kis((p * 1.3 - d) / .3); kalem(kivrik ? egri(n) : n, TEBESIR[!cekim.tema && duygu.renk?.[renk] || renk], w, k * (2 - k), isik, .8); };
    const [gok, zemin] = yer, adet = Math.round(Math.min(26, 7 + W * H / 90000)), G = yerG();
    GOK[gok](c, zaman, adet);
    // Oyuncuların arkası sakin kalır.
    x.globalCompositeOperation = "destination-out"; x.globalAlpha = 1;
    { const a = Math.min(W * .46, G * .8), q = x.createRadialGradient(0, 0, .35, 0, 0, 1); q.addColorStop(0, cekim.tema ? "rgba(0,0,0,.25)" : "rgba(0,0,0,.7)"); q.addColorStop(1, "rgba(0,0,0,0)"); x.save(); x.translate(cx, G * .62); x.scale(a, G * .5); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); x.restore(); }
    x.globalCompositeOperation = "source-over";
    tohum = 60000; p = zemZ;
    // Ufku olan yerler oyuncuların ayağından başlar. Ötekiler sayfanın dibinde durur, araya düz bir yer çizgisi çekilir.
    const ufuk = UFUK.test(zemin);
    if (!ufuk) c(Array.from({ length: 13 }, (_, i) => [W * i / 12, G + 3 + 3 * Math.sin(i * 1.7)]), "ak", 2.6, true, 0);
    ZEMIN[zemin](c, zaman, ufuk ? G - (zemin === "oda" ? 6 : zemin === "sahne" ? 22 : 0) : H - Math.max(96, H * .16));
    bosalt(); x = asil;
  }

  // --- Sözler: harf harf yazılır. ---
  const duz = k => k.toUpperCase().replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").normalize("NFD").replace(/[\u3040-\u30ff][\u3099\u309a]/g, h => h.normalize("NFC"));
  const harfler = k => { const c = []; for (const h of duz(k)) if (ISARET[h]) c.at(-1)?.is.push(...ISARET[h]); else if (/\p{M}/u.test(h)) continue; else c.push({ h, is: [], en: HARF[h]?.en ?? (/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(h) ? 1 : .6) }); return c; };
  const ARA = .17, BOSLUK = .5, ONCE = .5;
  function satirKur(no) {
    const s = satirlar[no], sure = Math.min(6, (satirlar[no + 1]?.t ?? s.t + 5) - s.t);
    if (!s.metin) return null;
    // Boşluksuz dillerde satır her yerden bölünebilir.
    const kel = s.metin.trim().split(/\s+/).flatMap(k => /[\u3040-\u9fff]/.test(k) ? k.match(/.{1,2}/gu).map((h, i, l) => ({ h, bit: i < l.length - 1 })) : [{ h: k, bit: false }]), bosluk = kel.map(k => k.bit ? ARA : BOSLUK), kl = kel.map(k => harfler(k.h)), en = k => k.reduce((t, h) => t + h.en + ARA, -ARA);
    // Yazı sesin önünden gider: süresi sözün uzunluğundan gelir, sonraki satıra kadarki boşluğa yayılmaz.
    const yazim = Math.min(sure * .55, .15 + kl.flat().reduce((a, h) => a + (h.en === 1 ? .11 : .045), 0));
    const nak = !!cekim.find(c => c.t === s.t && c.metin)?.nakarat;
    return { nak, bas: s.t, son: null, yazim, no, kel: kl, bosluk, en: kl.map(en), yer: null };
  }
  // Alana sığan en iri boyu veren bölünme.
  function dizle(y, gen, yuk, enb) {
    let iyi = null;
    for (let n = 1; n <= 4; n++) {
      const top = y.en.reduce((a, b, i) => a + b + y.bosluk[i], 0), sira = [[]];
      let dolu = 0;
      y.en.forEach((e, i) => { if (sira.length < n && sira.at(-1).length && dolu + e / 2 > top / n * sira.length) sira.push([]); sira.at(-1).push(i); dolu += e + y.bosluk[i]; });
      const enler = sira.map(l => l.reduce((a, i) => a + y.en[i] + y.bosluk[i], -y.bosluk[l.at(-1)])), boy = Math.min(enb, gen / Math.max(...enler), yuk / (sira.length * 1.42));
      if (!iyi || boy > iyi.boy * 1.06) iyi = { sira, enler, boy };
    }
    return iyi;
  }
  function soyle(y, gecen, gizle, ust, alt) {
    const isik = (1 - (y.son == null ? 0 : kis(y.son))) * gizle;
    if (isik <= .01) return;
    const adet = y.kel.reduce((a, k) => a + k.length, 0), y0 = Math.max(0, ust - 50), b = Math.ceil((Math.min(H, alt + 50) - y0) * oran), ad = [W, H, ust, alt, oran].join();
    if (y.ad !== ad || y.kalin !== Math.floor(kalin * 12) && !y.kat) { y.ad = ad; y.kat = null; }
    y.kat ||= [0, 1].map(() => ({ ...(bosYazi.pop() || tuvalYap()), n: -1 }));
    let bit = 0; while (bit < adet && gecen - bit / adet * y.yazim >= .2) bit++;
    const ex = x, ek = kaynama, yaz = (K, f, a, s) => { bosalt(); x = K.x; if (K.n < 0) { if (K.c.width !== tuval.width || K.c.height !== b) { K.c.width = tuval.width; K.c.height = b; } basla(K.c, oran, 0, -y0); K.n = 0; } kaynama = f; soyle1(y, 99, 1, ust, alt, a, s); bosalt(); K.n = s; x = ex; kaynama = ek; };
    if (y.kat[0].n < bit) yaz(y.kat[0], 0, Math.max(0, y.kat[0].n), bit);
    else if (bit === adet && y.kat[1].n < bit && !sakin) yaz(y.kat[1], 2, Math.max(0, y.kat[1].n), Math.min(bit, Math.max(0, y.kat[1].n) + 6));
    const K = y.kat[bit === adet && y.kat[1].n === adet ? Math.floor(zaman * 4.5) % 2 : 0];
    bosalt(); x.globalCompositeOperation = "source-over"; x.globalAlpha = isik; x.drawImage(K.c, 0, y0, W, b / oran); x.globalAlpha = 1;
    if (bit < adet) { kaynama = 0; soyle1(y, gecen, isik, ust, alt, bit, adet); bosalt(); kaynama = ek; }
  }
  const bosYazi = [];
  function soyle1(y, gecen, alfa, ust, alt, ilkH, sonH) {
    const d = y.yer?.w === W && y.yer.ust === ust && y.yer.alt === alt ? y.yer : y.yer = { ...dizle(y, Math.min(W * (y.nak ? .95 : .9), y.nak ? 900 : 760), alt - ust, Math.min(W * (y.nak ? .168 : .135), y.nak ? 90 : 72)), w: W, ust, alt }, b = d.boy, sy = b * 1.42;
    const adet = y.kel.reduce((a, k) => a + k.length, 0), ilk = (alt + ust - d.sira.length * sy) / 2 + b * .2;
    let no = 0;
    d.sira.forEach((l, j) => {
      let px = cx - d.enler[j] * b / 2;
      for (const i of l) {
        for (const h of y.kel[i]) {
          if (no < ilkH || no >= sonH) { px += (h.en + ARA) * b; no++; continue; }
          const q = nk(y.no * 31 + no, 5), q2 = nk(y.no * 17 + no, 8), o = (q - .5) * .2, s = b * (.9 + .2 * q2), ox = px + h.en * b / 2, oy = ilk + j * sy + b * (.5 + (q2 - .5) * .17), renk = TEBESIR[["sari", "mavi", "kizil"][(y.no + i) % 3]];
          const p = kis((gecen - no / adet * y.yazim) / .2), yaz = (n, f) => kalem(n.map(m => { const a = (m[0] - h.en / 2) * s, c = (m[1] - .5) * s; return [ox + a * Math.cos(o) - c * Math.sin(o), oy + a * Math.sin(o) + c * Math.cos(o)]; }), renk, Math.max(2.6, b * .112), f, alfa, .75), golge = (n, f) => kalem(n.map(m => { const a = (m[0] - h.en / 2) * s, c = (m[1] - .5) * s; return [ox + b * .075 + a * Math.cos(o) - c * Math.sin(o), oy + b * .08 + a * Math.sin(o) + c * Math.cos(o)]; }), "#55606e", Math.max(2, b * .1), f, alfa * .9, .75);
          tohum = 20000 + y.no * 97 + no * 9;
          const H1 = HARF[h.h];
          if (H1) { H1.yol.forEach((m, k) => golge(m.egri ? egri(m.n) : m.n, kis(p * (H1.yol.length + h.is.length) - k))); H1.yol.forEach((m, k) => yaz(m.egri ? egri(m.n) : m.n, kis(p * (H1.yol.length + h.is.length) - k))); h.is.forEach((m, k) => yaz(egri(m.map(n => [n[0] + h.en / 2, n[1]])), kis(p * (H1.yol.length + h.is.length) - H1.yol.length - k))); }
          else if (p > 0) { x.save(); x.translate(ox, oy); x.rotate(o * .6); x.globalAlpha = alfa * p; x.fillStyle = renk; x.font = `600 ${s * 1.08}px "Klee One","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.strokeStyle = "#55606e"; x.lineWidth = s * .075; x.fillStyle = "#55606e"; x.globalAlpha = alfa * p * .9; x.fillText(h.h, b * .07, b * .075); x.strokeText(h.h, b * .07, b * .075); x.fillStyle = x.strokeStyle = renk; x.globalAlpha = alfa * p; x.strokeText(h.h, 0, 0); x.fillText(h.h, 0, 0); x.restore(); }
          px += (h.en + ARA) * b; no++;
        }
        px += (y.bosluk[i] - ARA) * b;
      }
    });
  }

  function adim(dt) {
    zaman += dt;
    // Şarkı çalmıyorsa, duruyorsa, başındaysa ya da sonundaysa Rude.
    const o = sirada === undefined ? yerOku() : null, t = o && !o.dur ? o.t + ONCE : null;
    const hedef = t == null || t < plan.bas || t > Math.max(plan.soz + 3, Math.min(plan.soz + 10, o.son - 5), o.son - 13) ? RUDE : KISI;
    suan = t;
    cikis = kis(cikis + dt / .9);
    akis = kis(akis + dt / 1.5);
    g = kis(g + dt / 3.2);
    // Dünya ilk resimle birlikte çizilir, Rude gelince silinir.
    dunya = kis(dunya + (yeni === RUDE ? -dt / 1.1 : dt / .6));
    dunyaZ = dunya ? 1 : 0;
    video = kis(video + (yeni === KISI && akis > .82 ? dt / .4 : yeni === RUDE ? -dt / .35 : 0));
    // Çekimin yeri değişince gökyüzü ya da zemin yeni baştan çizilir.
    const ck = t == null ? null : cekim.findLast(c => c.t <= t) || cekim[0];
    if (o?.ses && o.ses.bant) ritim = ritimBul(o.ses); else if (o) ritim = null;
    // Sözsüz çekim başlarken müziğe bakılır: coşkuluysa canlı hali oynanır.
    if (ck?.hal && !ck.secildi) { ck.secildi = true; Object.assign(ck, ck.hal[ck.hal.length > 1 && (ritim ? ritim.guc(t) : .4) > .55 ? 1 : 0]); }
    // Söz yokken sahne aşağı doğru büyür, söz gelmeden az önce yerini ona bırakır.
    const on = t == null ? null : cekim.findLast(c => c.t <= t + .45) || cekim[0], konusuyor = yaziYeri.classList.contains("acik"), bos = on && ck && !on.metin && !ck.metin && !konusuyor && hedef === KISI ? 1 : 0;
    sahneG = bos > sahneG ? Math.min(bos, sahneG + dt / .9) : Math.max(bos, sahneG - dt / .45);
    if (ck) { if (yer[0] !== ck.gok) { yer = [ck.gok, yer[1]]; gokZ = 0; } if (yer[1] !== ck.zemin) { yer = [yer[0], ck.zemin]; zemZ = 0; } }
    if (!dunya) gokZ = zemZ = 0;
    gokZ = kis(gokZ + dt / 1.1); zemZ = kis(zemZ + dt / .9);
    if (hedef !== yeni && akis >= 1 && (cikis >= 1 || hedef === RUDE)) {
      eski = yeni; eskiG = g; yeni = hedef;
      if (eski === RUDE || yeni === RUDE) { akis = 0; g = 1; } else { cikis = 0; g = 0; }
    }
    const no = t == null || hedef === RUDE ? -1 : satirlar.findLastIndex(s => s.t <= t);
    if (no !== satir) { if (yazi && yazi.son == null) yazi.son = 0; if (giden?.kat) bosYazi.push(...giden.kat); giden = yazi; satir = no; yazi = no >= 0 ? satirKur(no) : null; }
    if (yazi) { if (t - yazi.bas > 9) yazi.son ??= 0; yazi.gecen = t - yazi.bas; }
    for (const y of [yazi, giden]) if (y?.son != null) y.son += dt / .2;
    if (giden?.son > 1) { if (giden.kat) bosYazi.push(...giden.kat); giden = null; }
  }
  function ciz(h) {
    const k = kutu.getBoundingClientRect(), yz = yaziYeri.getBoundingClientRect();
    W = innerWidth; H = innerHeight;
    const o = oran = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.5e6 / (W * H))) * [1, 1, 1, .82, .68][yorgun], w = Math.round(W * o), b = Math.round(H * o);
    damgaHak = 2;
    if (tuval.width !== w || tuval.height !== b) { tuval.width = w; tuval.height = b; }
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = "source-over";
    x.clearRect(0, 0, w, b);
    if (!k.width) return;
    r = k.width * .45; cx = k.left + k.width / 2; cy = k.top + k.height / 2;
    X = Math.max(cx, W - cx) / r; U = cy / r; A = (H - cy) / r;
    olcu = Math.min(1.35, .75 + r / 420); kalin = 1 + .22 * h.M;
    kaynama = sakin ? 0 : Math.floor(zaman * 4.5) % 4;
    const cikan = acik ? 0 : 1 - yol, p = cikan ? 1 : Math.min(g, 1);
    x.setTransform(o, 0, 0, o, 0, 0);
    x.lineCap = x.lineJoin = "round";
    if (dunya && ortam) { dunyaCiz(o); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = .85 * dunya * (1 - cikan); { const k = 1.03 + .012 * Math.sin(zaman * .35), a = W * .012 * Math.sin(zaman * .23); x.drawImage(arka, (a - W * (k - 1) / 2) * o, -H * (k - 1) * .6 * o, w * k, b * k); } x.setTransform(o, 0, 0, o, 0, 0); }
    yaziUst = yz.top + 4;
    if (akis < 1) akit(eski, yeni, akis, zaman, cikan + (1 - cikan) * (yeni === KISI ? video : video * .9));
    else if (yeni === KISI) { /* klip aşağıda */ }
    else { if (cikis < 1) resmet(eski, eskiG, cikis, zaman, false); resmet(yeni, p * (1 - cikan), cikan, zaman, false); }
    // Gezegenin arkasında kalan halka görünmez, yazının arkası boşalır.
    // Söz, ortadaki resimle sayfanın dibindeki çizgiler arasındaki boşlukta durur.
    const ust = yz.top + 8, alt = Math.max(ust + 70, H * .8);
    if (video > 0 && cekim.length && W < H * .8 && sahneG < .98) { const ck = cekim.findLast(c => c.t <= klipAn) || cekim[0], es = solgun; if (UFUK.test(ck.zemin) && cekim.tema !== "suc" && !KILIK[cekim.tema]) { solgun = video * (1 - cikan) * (1 - sahneG) * .8; tohum = 190000; cizim.slice(0, 3).forEach((_, j) => resimKoy((ck.no + j + 1) % (ck.yari ? cizim.length : cekimPlani.temel(cizim.length)), W * (.18 + .32 * j), H * .895 + 5 * Math.sin(zaman * 1.3 + j * 2), Math.min(W * .085, H * .05), kis((klipAn - ck.t - j * .15) / .6), (ck.no + j) % 3, zaman)); solgun = es; } }
    if (video > 0 && cekim.length) { if (suan != null) klipAn = suan; klip(klipAn, video * (1 - cikan)); }
    x.globalAlpha = 1;
    x.globalCompositeOperation = "destination-out";
    
    if (yazi?.yer && yazi.son == null || giden?.yer) {
      const s = (yazi?.yer && yazi.son == null ? yazi : giden).yer, a = Math.max(...s.enler) * s.boy / 2 + 70, c = s.sira.length * s.boy * .71 + 40;
      x.save(); x.translate(cx, (ust + alt) / 2); x.scale(a, c);
      const k2 = x.createRadialGradient(0, 0, .6, 0, 0, 1.25); k2.addColorStop(0, "rgba(0,0,0,.94)"); k2.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = k2; x.fillRect(-1.3, -1.3, 2.6, 2.6); x.restore();
    }
    x.globalCompositeOperation = "source-over";
    if (akis >= 1 && yeni === RUDE) { if (cikis < 1) resmet(eski, eskiG, cikis, zaman, true); resmet(yeni, p * (1 - cikan), cikan, zaman, true); }
    // Rude konuşurken ya da not yazılırken şarkının sözü çekilir.
    const gizle = document.body.classList.contains("fisilti") ? 0 : (1 - Math.min(1, h.E * 1.5)) * (1 - cikan);
    if (giden) soyle(giden, 99, gizle, ust, alt);
    if (yazi) soyle(yazi, yazi.gecen, gizle, ust, alt);
    bosalt();
    // Tebeşir tanesi bütün çizgilere aynı anda işlenir.
    x.globalAlpha = .8;
    x.globalCompositeOperation = "destination-out";
    const kay = [[0, 0], [91, 37], [33, 150], [170, 88]][kaynama];
    x.setTransform(o * .6, 0, 0, o * .6, -kay[0] * o * .6, -kay[1] * o * .6);
    x.fillStyle = desen;
    x.fillRect(0, 0, W / .6 + 256, H / .6 + 256);
    x.globalAlpha = 1;
    x.globalCompositeOperation = "source-over";
  }
  function kare(s) {
    if (!acik && !yol && sirada === undefined) { calisiyor = false; tuval.hidden = true; document.body.classList.remove("sahne", "tebesir"); return; }
    requestAnimationFrame(kare);
    const hizi = [31, 46, 62, 62, 62][yorgun]; if (s - once < hizi) return;
    const aralik = s - once, dt = Math.min(.12, aralik / 1000);
    once = s;
    // Sıradaki şarkıya Rude iken geçilir, resim yarıda kesilmez.
    if (sirada !== undefined && (!yol || sirada && yeni === RUDE && akis >= 1 && !giden)) {
      satirlar = sirada; gokZ = zemZ = video = 0;
      sirada = undefined;
      plan = sozPlani(satirlar || [], siradaCizim); cizim = siradaCizim; ortam = siradaOrtam; yonet = siradaYonet; dunya = dunyaZ = 0;
      cekim = ortam ? cekimPlani(satirlar || [], cizim, ortam, plan.bas, yonet) : []; oyuncu = ortam && gorunusKur(cizim.slice(0, cekimPlani.temel(cizim.length)).map(k => k[0]).join("") + ortam[0] + ortam[1]); duygu = DUYGU[ortam?.[2]] || DUYGU.nese; if (cekim.tema === "araba") { oyuncu[0].araba = 1; oyuncu[1].araba = 2; }
      if (cekim.tema === "suc") { Object.assign(oyuncu[0], { sac: 5, sapka: 5, ust: 2, r1: "kizil", r2: "mavi", sacR: "ak", zincir: 1 }); Object.assign(oyuncu[1], { sac: 1, sapka: 0, ust: 3, r1: "mavi", r2: "kizil", sacR: "sari", gozluk: "kizil" }); }
      if (cekim.tema === "balo") { Object.assign(oyuncu[0], { sac: 0, sapka: 0, ust: 2, r1: "ak", r2: "mavi", sacR: "kizil", papyon: "kizil", alt: 1 }); Object.assign(oyuncu[1], { sac: 1, sapka: 4, ust: 1, r1: "kizil", r2: "ak", sacR: "sari", alt: 0 }); }
      KILIK[cekim.tema]?.forEach((k, i) => Object.assign(oyuncu[i], k));
      if (cekim.tema === "garaj") Object.assign(oyuncu[0], { baba: 1, sac: -1, sapka: 0, ust: 0, r1: "ak", r2: "mavi", sacR: "kizil", alt: 1 });
      if (cekim.tema === "maymun") { Object.assign(oyuncu[0], { maymun: "kizil", sac: -1, sapka: 3, ust: 0, r1: "kizil", r2: "mavi" }); Object.assign(oyuncu[1], { maymun: "sari", sac: -1, sapka: 4, ust: 0, r1: "sari", r2: "kizil" }); }
      if (!yol) g = 0;
      eski = yeni = RUDE; cikis = akis = 1; satir = -1; yazi = giden = null;
    }
    const h = hal(), ac = acik && satirlar && sirada !== null && !h.kalp;
    yol = kis(yol + (ac ? dt / .5 : -dt / 1.4));
    if (!yol && !ac) { x.clearRect(0, 0, tuval.width, tuval.height); g = 0; return; }
    tuval.hidden = false;
    document.body.classList.toggle("sahne", yol > .2);
    document.body.classList.toggle("tebesir", yeni === RUDE);
    adim(dt);
    ciz(h);
    // Zorlanma kodun süresinden değil, karelerin gerçekten ne sıklıkta yetiştiğinden anlaşılır.
    // Cihaz yetişiyorsa saniyede 30 kare; yetişemezse önce kare sayısı, sonra çözünürlük iner. Bir dakika rahat giderse bir basamak geri çıkar.
    if (aralik < 400) sayac = Math.max(0, sayac + (aralik > hizi + 20 ? 1 : -.5));
    rahat = sayac ? 0 : rahat + aralik;
    if (yorgun < 4 && sayac > 14) { if (ciktim) taban = yorgun + 1; yorgun++; sayac = rahat = 0; }
    else if (rahat > 6e4 && yorgun > taban) { yorgun--; rahat = 0; ciktim = true; }
  }
  const uyan = () => { if (!calisiyor) { calisiyor = true; requestAnimationFrame(kare); } };
  tuval.hidden = true;
  return {
    // l: [{ t: saniye, metin }] ya da null. cizim: [[resim, kelimeler]]. dunyasi: [gökyüzü, zemin]. oku(): { t, son, dur } ya da null. Eskisi silinmeden yenisi çizilmez.
    sozler(l, cizim, dunyasi, oku, yonetim) { sirada = l; siradaCizim = cizim || []; siradaOrtam = dunyasi; siradaYonet = yonetim || null; yerOku = oku || (() => null); uyan(); },
    ac(evet) { if (acik !== evet) { acik = evet; uyan(); } },
  };
}
