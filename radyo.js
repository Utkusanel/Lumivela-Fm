const $ = id => document.getElementById(id);
// Şarkı değişirken biten kısılır, yenisi açılır. O yüzden iki çalar vardır, çalan şarkı hep "muzik"tedir.
let muzik = new Audio(), yedek = new Audio(), giden = null;
const anons = new Audio();
muzik.acik = yedek.acik = 1;
const KISIK = 0.15;
const rude = rudeKur(document.querySelector("#rude canvas"));
// Sitede ?kalp ile açılırsa nadir kalp her mesajda gelir. Yalnızca deneme için.
const KALP_DENEME = location.search === "?kalp";
let yayin, kuyruk = [], calan = null, sayac = 0, hata = 0;
let basladi = false, duraklatildi = false, konusuyor = false, mesgul = false;
// Uygulama sürümlerinde sayfanın içindeki çekirdek, tarayıcı sürümünde radyo.py cevap verir.
const cekirdek = window.cekirdek;
let kisma = 1, zamanlayici = 0, kapat = null, kesilmez = false, sirada = false, gorunce = false, susuyor = false, sarkiNo = 0;

function goster(buyuk, kucuk = "") {
  const ekran = $("ekran");
  ekran.classList.add("degisiyor");
  clearTimeout(zamanlayici);
  zamanlayici = setTimeout(() => {
    $("buyuk").textContent = buyuk;
    $("buyuk").classList.toggle("uzun", buyuk.length > 45);
    $("kucuk").textContent = kucuk;
    ekran.classList.remove("degisiyor");
  }, 250);
}

function sarkiyiGoster() {
  if (calan) goster(calan.ad, calan.sanatci);
  else goster("Çalacak şarkı yok.", cekirdek ? cekirdek.bosMesaj : "muzik klasörüne birkaç şarkı at, sonra sayfayı yenile.");
}

// Sesli mesaj sırasında müziği yumuşakça kısar, sonra geri açar.
function sesiUygula() {
  for (const m of [muzik, yedek]) m.volume = kisma * uykuSes * sesAyari * Math.sin(m.acik * Math.PI / 2);
  anons.volume = sesAyari;
}
// Sesi verilen sürede yumuşakça açar ya da kısar. Süreyi saatten ölçer, ekran kapalıyken de şaşmaz.
const DURMA = 900, ACILMA = 700, GECIS = 5;
let solmaSayaci = 0;
function solma(m, hedef, ms, bitti) {
  m.solma = { bas: m.acik, hedef, t: performance.now(), ms, bitti };
  solmaSayaci ||= setInterval(solmaAdimi, 40);
}
function solmaAdimi() {
  let suren = false;
  for (const m of [muzik, yedek]) {
    const s = m.solma;
    if (!s) continue;
    const x = Math.min(1, (performance.now() - s.t) / s.ms);
    m.acik = s.bas + (s.hedef - s.bas) * x;
    if (x < 1) suren = true;
    else { m.solma = null; s.bitti?.(); }
  }
  sesiUygula();
  if (!suren && !muzik.solma && !yedek.solma) { clearInterval(solmaSayaci); solmaSayaci = 0; }
}
function acikYap(m, acik) { m.solma = null; m.acik = acik; sesiUygula(); }
function gideniBirak() {
  if (!giden) return;
  const m = giden;
  giden = null;
  m.solma = null;
  m.pause();
  m.removeAttribute("src");
  m.load();
}
// Duraklatınca ses yavaşça kısılır, sonra şarkı durur. iPhone ses düzeyini değiştirtmediği için orada hemen durur.
function yavasDur() {
  gideniBirak();
  if (sesKilitli || muzik.loop || muzik.paused || muzik.volume < .02) return muzik.pause();
  solma(muzik, 0, DURMA, () => { if (duraklatildi) muzik.pause(); });
}
function yavasAc() {
  if (muzik.paused) acikYap(muzik, 0);
  muzik.play().catch(() => {});
  solma(muzik, 1, ACILMA);
}
// Sayaç yalnızca ses değişirken çalışır, telefonu boşuna uyandırmaz.
let kismaSayaci = 0;
const kismayaBasla = () => { kismaSayaci ||= setInterval(kismaAdimi, 40); };
function kismaAdimi() {
  const hedef = konusuyor ? KISIK : 1;
  if (kisma === hedef) { clearInterval(kismaSayaci); kismaSayaci = 0; return; }
  kisma = Math.abs(hedef - kisma) < 0.05 ? hedef : kisma + Math.sign(hedef - kisma) * 0.05;
  sesiUygula();
}

// Ses ayarı cihazda kalır. iPhone sitenin ses düzeyini değiştirmesine izin vermez. Orada çalan MP3'ün içindeki ses değeri değiştirilir.
let sesAyari = 1, sesKilitli = false, hamUrl = "", kisikUrl = "";
// Her MP3 karesinin "global gain" alanını düşürür: bir adım 1,5 desibel, ses yeniden sıkıştırılmaz. MP3 değilse null.
// solan ise şarkının başı açılarak, sonu kısılarak gelir.
function mp3Kis(ham, adim, solan = false) {
  const b = new Uint8Array(ham).slice(), HIZ = [[11025, 12000, 8000], null, [22050, 24000, 16000], [44100, 48000, 32000]];
  const ORAN = { 3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
  const oku = (bit, n) => { let x = 0; for (let i = bit; i < bit + n; i++) x = x << 1 | b[i >> 3] >> 7 - (i & 7) & 1; return x; };
  const yaz = (bit, n, x) => { for (let i = 0; i < n; i++) { const y = bit + i, m = 1 << 7 - (y & 7); b[y >> 3] = x >> n - 1 - i & 1 ? b[y >> 3] | m : b[y >> 3] & ~m; } };
  let i = b[0] === 73 && b[1] === 68 && b[2] === 51 ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0, sn = 0;
  const kareler = [];
  while (i + 40 < b.length) {
    const surum = b[i + 1] >> 3 & 3, hiz = HIZ[surum]?.[b[i + 2] >> 2 & 3], oran = ORAN[surum === 3 ? 3 : 2][b[i + 2] >> 4];
    if (b[i] !== 255 || (b[i + 1] & 0xe6) !== 0xe2 || !hiz || !oran) { i++; continue; }
    const yeni = surum === 3, tek = b[i + 3] >> 6 === 3, kanal = tek ? 1 : 2;
    const bit = (i + (b[i + 1] & 1 ? 4 : 6)) * 8 + (yeni ? (tek ? 18 : 20) : tek ? 9 : 10);
    kareler.push([bit, (yeni ? 2 : 1) * kanal, yeni ? 59 : 63, sn]);
    sn += (yeni ? 1152 : 576) / hiz;
    i += Math.floor((yeni ? 144000 : 72000) * oran / hiz) + (b[i + 2] >> 1 & 1);
  }
  if (kareler.length <= 20) return null;
  for (const [bas, adet, ara, t] of kareler) {
    const g = solan ? Math.sin(Math.min(1, (t + .05) / 1.2, (sn - t) / GECIS) * Math.PI / 2) : 1;
    const dus = adim + Math.min(60, Math.round(-20 * Math.log10(Math.max(g, 1e-3)) / 1.505));
    if (dus) for (let n = 0, bit = bas; n < adet; n++, bit += ara) yaz(bit + 21, 8, Math.max(0, oku(bit + 21, 8) - dus));
  }
  return b;
}
async function kisikYap(url) {
  muzik.muted = sesKilitli && !sesAyari;
  if (!sesKilitli || !sesAyari) return url;
  const b = mp3Kis(await (await fetch(url)).arrayBuffer(), Math.round(-20 * Math.log10(sesAyari) / 1.505), true);
  if (!b) return url;
  if (kisikUrl) setTimeout(URL.revokeObjectURL, 5000, kisikUrl);
  return kisikUrl = URL.createObjectURL(new Blob([b], { type: "audio/mpeg" }));
}
// Ayar bırakılınca aynı şarkı yeni sesiyle kaldığı yerden sürer.
async function kilitliSesiAyarla() {
  if (!sesKilitli || !hamUrl || muzik.loop) return;
  const no = sarkiNo, url = await kisikYap(hamUrl).catch(() => hamUrl);
  if (no !== sarkiNo || url === muzik.src) return;
  const yer = muzik.currentTime;
  muzik.src = url;
  muzik.addEventListener("loadedmetadata", () => { muzik.currentTime = yer; }, { once: true });
  if (!duraklatildi) muzik.play().catch(() => {});
}
function sesAyarla() {
  const deger = $("ses").value;
  sesAyari = (deger / 100) ** 2;   // Kulak sesi böyle eşit adımlarla duyar.
  $("ses").style.setProperty("--dolu", deger + "%");
  $("ses").setAttribute("aria-valuetext", `Yüzde ${deger}`);
  sesiUygula();
}
$("ses").oninput = () => {
  sesAyarla();
  try { localStorage.setItem("lumivela-ses", $("ses").value); } catch { /* yok */ }
};

$("ses").onchange = () => { kilitliSesiAyarla(); };

// Uyku modu: süre dolmadan bir dakika önce Rude iyi geceler der, müzik yavaşça kısılır, sonra radyo durur.
const UYKU_DK = 30, KISILMA = 60000;
let uyku = 0, uykuSayaci = 0, uykuSes = 1, geceSoz = "";   // geceSoz: "" yok, "bekliyor", "dendi"
function uykuKur(dk) {
  uyku = dk ? Date.now() + dk * 60000 : 0;
  clearInterval(uykuSayaci);
  if (dk) uykuSayaci = setInterval(uykuBak, 1000);
  uykuSes = 1;
  geceSoz = "";
  sesiUygula();
}
function uykuBak() {
  if (!uyku) return;
  const kalan = uyku - Date.now();
  if (kalan <= 0) {
    if (basladi && !duraklatildi) { $("oynat").click(); gideniBirak(); muzik.solma = null; muzik.pause(); }
    uykuKur(0);
    return;
  }
  if (kalan > KISILMA) return;
  uykuSes = (kalan / KISILMA) ** 2;
  sesiUygula();
  if (geceSoz || duraklatildi) return;
  geceSoz = "bekliyor";
  if (!mesgul) konus();
  else if (!kesilmez && kapat) kapat();
}
{
  const a = new Audio();
  a.volume = .5;
  // iPhone değeri kabul etmiş görünür, hemen ardından geri alır. O yüzden biraz sonra bakılır.
  setTimeout(() => { sesKilitli = a.volume !== .5; if (sesKilitli) kilitliSesiAyarla(); }, 250);
  try { $("ses").value = localStorage.getItem("lumivela-ses") ?? 100; } catch { /* yok */ }
  sesAyarla();
}

// Son çalınanlar cihazda tutulur. Radyo her açılışta yeni şarkılarla başlar, yakında çalanlar sona kalır.
const SON_CALAN = "lumivela-son-calan";
let sonCalan = [];
try { sonCalan = JSON.parse(localStorage.getItem(SON_CALAN)) || []; } catch { /* yok */ }
function caldiYaz(url) {
  sonCalan = [url, ...sonCalan.filter(x => x !== url)].slice(0, 200);
  try { localStorage.setItem(SON_CALAN, JSON.stringify(sonCalan)); } catch { /* yok */ }
}
function karistir(liste) {
  let k = [...liste];
  for (let i = k.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [k[i], k[j]] = [k[j], k[i]];
  }
  const yakin = new Set(sonCalan.filter(u => k.some(s => s.url === u)).slice(0, Math.floor(k.length / 2)));
  k = [...k.filter(s => !yakin.has(s.url)), ...k.filter(s => yakin.has(s.url))];
  // Aynı sanatçı arka arkaya gelmesin.
  const kim = s => (s?.sanatci || "").trim().toLocaleLowerCase("tr");
  for (let i = 0; i < k.length; i++) {
    const once = kim(i ? k[i - 1] : calan);
    if (!once || kim(k[i]) !== once) continue;
    const j = k.findIndex((s, n) => n > i && kim(s) !== once);
    if (j > 0) k.splice(i, 0, ...k.splice(j, 1));
  }
  return k;
}

// Şarkıya yazılan not, o şarkı başlayınca söylenir. Birden çok not varsa her çalışta sıradaki gelir.
let sarkiNotu = null, notBekliyor = false, notSoyluyor = false;
const anlar = [];
const notSira = new Map();
function notuHazirla() {
  const n = calan.notlar || [], i = notSira.get(calan.url) || 0;
  sarkiNotu = n.length ? n[i % n.length] : null;
  notSira.set(calan.url, i + 1);
  if (orulu(calan)) { rude.zambakOr(orulu(calan)); sozKapa(); } else orguAc();
}

// Sitede şarkı eklenince, silinince ya da notu değişince çağrılır. Çalan şarkı kesilmez.
window.listeYenilendi = async () => {
  if (!yayin) return;
  const yeni = (await cekirdek.yayin()).sarkilar, eski = new Set(yayin.sarkilar.map(s => s.url)), bul = new Map(yeni.map(s => [s.url, s]));
  yayin.sarkilar = yeni;
  kuyruk = kuyruk.filter(s => bul.has(s.url)).map(s => bul.get(s.url));
  for (const s of yeni) if (!eski.has(s.url)) kuyruk.splice(Math.min(1, kuyruk.length) + Math.floor(Math.random() * kuyruk.length), 0, s);
  if (calan && bul.has(calan.url)) {
    calan = bul.get(calan.url);
    if (!muzik.loop) { orguAc(); rude.evren(calan.evren); if (calan.mod) rude.sarki(calan.url, null, calan.mod); }
  }
  window.menuYenile?.();
  durumYaz();
  esBak();
};

const anonsIste = async acilis => {
  if (geceSoz === "bekliyor" && !window.site?.bekleyen()) {
    geceSoz = "dendi";
    try { return await cekirdek.iyiGeceler(); } catch { return null; }
  }
  // Tam anı gelen not, şarkının kendi notundan önce söylenir.
  if (!acilis && anlar.length && !window.site?.bekleyen()) {
    const { metin, bitti } = anlar.shift();
    bitti();
    return { metin, url: null, nadir: false, an: true };
  }
  if (!acilis && sarkiNotu && !window.site?.bekleyen()) {
    const metin = sarkiNotu;
    sarkiNotu = null;
    return { metin, url: null, nadir: false };
  }
  try {
    if (cekirdek) return await cekirdek.anons(acilis, KALP_DENEME, dinlenen / 3600, calan);
    const c = await fetch("/api/anons" + (KALP_DENEME ? "?nadir=true" : acilis ? "?acilis=true" : "?saat=" + dinlenen / 3600));
    return c.ok ? await c.json() : null;
  } catch { return null; }
};

// Radyonun bu açılışta çaldığı süre, saniye. Duraklatma, uyku ve ileri sarma sayılmaz.
// Şarkının bir anına bırakılmış not tam o anda söylenir. Rude başka bir şey söylüyorsa ona yer açar, başka bir not söylüyorsa sırasını bekler.
window.aniSoyle = (metin, bitti) => {
  anlar.push({ metin, bitti });
  if (!mesgul) konus();
  else if (!kesilmez && !notSoyluyor && kapat) kapat();
};

let dinlenen = 0, sonYer = 0, sonAn = 0;
function sureSay() {
  const yer = muzik.currentTime, an = performance.now() / 1000, d = yer - sonYer;
  if (d > 0 && d <= an - sonAn + 1) dinlenen += d;
  sonYer = yer;
  sonAn = an;
}

const bekle = ms => new Promise(r => { kapat = r; setTimeout(r, ms); });

// Rude'un yazısı kilometre sayacı gibi yana döner: her harf alfabede sırayla ilerler, yavaşlar, kendi harfinde durur. Son harfin oturma süresini ve sözcüklerin anlarını verir.
const SAKIN = matchMedia("(prefers-reduced-motion:reduce)").matches;
const ALFABELER = ["abcçdefgğhıijklmnoöprsştuüvyz", "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ", "0123456789"];
function yaz(metin, nadir) {
  const y = $("yazi"), harfler = [];
  $("okuyucu").textContent = metin;
  y.classList.toggle("kirik", nadir);
  y.replaceChildren(...metin.split(" ").flatMap(k => {
    const kelime = document.createElement("span");
    kelime.className = "kelime";
    for (const h of k) {
      const s = document.createElement("span");
      s.className = "harf";
      s.textContent = h;
      harfler.push(s);
      kelime.append(s);
    }
    return [kelime, " "];
  }));
  // Rude'un altındaki alana sığan en büyük punto.
  // 60 harften uzun mesajda yazı kademeli küçülür.
  let punto = Math.min(32, 19 + innerWidth / 100) * Math.max(.66, Math.min(1, 1 - (metin.length - 60) / 220));
  const sigmaz = () => harfler.length && harfler.at(-1).offsetTop + harfler.at(-1).offsetHeight > y.clientHeight + 1 || y.scrollWidth > y.clientWidth + 1;
  do y.style.fontSize = punto + "px"; while (sigmaz() && --punto > 12);
  if (SAKIN) return { sure: 0, sozler: [] };
  const ara = Math.min(36, 3000 / harfler.length);
  // Uzun sözde harfler daha az döner. Alfabede olmayan işaretler yalnızca belirir.
  const adet = harfler.length > 70 ? 5 : 7, enler = harfler.map(s => s.getBoundingClientRect().width);
  harfler.forEach((s, i) => {
    const h = s.textContent, a = ALFABELER.find(a => a.includes(h));
    s.style.setProperty("--bekle", Math.round(i * ara) + "ms");
    if (!a) { s.classList.add("beliren"); return; }
    const yer = a.indexOf(h), serit = document.createElement("span"), pencere = document.createElement("span"), asil = document.createElement("b");
    asil.textContent = h;
    pencere.className = "pencere";
    serit.className = "serit";
    for (let n = adet; n >= 0; n--) {
      const g = document.createElement("i");
      g.textContent = a[(yer - n + a.length) % a.length];
      g.style.transform = `translateX(calc(var(--en)*${adet - n}))`;
      serit.append(g);
    }
    serit.style.cssText = `--adet:${adet};--en:${Math.max(enler[i] + 3, punto * .82).toFixed(1)}px`;
    // Harf durunca sayaç kalkar, düz yazı kalır.
    serit.onanimationend = () => { s.textContent = h; };
    pencere.append(serit);
    s.replaceChildren(asil, pencere);
  });
  // Her sözcüğün harfleri akarken Rude da kıpırdar, sözcük aralarında durulur.
  let n = 0;
  const sozler = metin.split(" ").map(k => { const bas = n * ara; n += [...k].length; return [bas + 120, n * ara + 260]; });
  return { sure: harfler.length * ara + 950, sozler };
}

// Çalan şarkının bas/orta/tiz değerleri. Gizliyken hesaplanmaz, ekran açılınca yapılır.
let analiz = null, analizBekliyor = false, analizNo = 0;
const analizler = new Map();
// Bir şarkı bu cihazda yalnızca bir kez incelenir, sonucu saklanır.
const ANALIZ_DEPO = "lumivela-analiz-1", analizAdi = ad => "analiz/" + encodeURIComponent(ad);
async function sakliAnaliz(ad) {
  try {
    const a = await (await (await caches.open(ANALIZ_DEPO)).match(analizAdi(ad)))?.json(), ac = l => Float32Array.from(l, x => x / 255);
    return a && { ...a, bant: a.bant.map(ac), vurus: ac(a.vurus) };
  } catch { return null; }
}
async function analizSakla(ad, a) {
  const kapa = l => Array.from(l, x => Math.round(x * 255));
  try { await (await caches.open(ANALIZ_DEPO)).put(analizAdi(ad), new Response(JSON.stringify({ ...a, bant: a.bant.map(kapa), vurus: kapa(a.vurus) }))); } catch { /* Saklanamazsa sonraki sefer yeniden incelenir. */ }
}
async function analizEt() {
  if (document.hidden) { analizBekliyor = true; return; }
  analizBekliyor = false;
  if (analizNo === sarkiNo) return;   // Yalnızca ses ayarı değişti, şarkı aynı.
  analizNo = sarkiNo;
  const no = sarkiNo, src = hamUrl || muzik.src, iptal = () => no !== sarkiNo;
  try {
    const ad = calan.url, eski = analizler.get(ad) || await sakliAnaliz(ad), sonuc = eski || await sesAnalizi(src, muzik.duration, iptal);
    if (iptal()) return;
    analiz = sonuc;
    if (sonuc) analizler.set(ad, sonuc);
    if (sonuc && !eski) analizSakla(ad, sonuc);
    const d = sonuc?.duygu;
    rude.sarki(ad, d?.length ? [0, 1].map(n => d.reduce((t, x) => t + x[n], 0) / d.length) : null, calan.mod);
  } catch (e) {
    console.warn("Şarkı analiz edilemedi, Rude genel bir ritimle oynar.", e);
    if (!iptal()) rude.sarki(calan.url, null, calan.mod);
  }
}
// Şarkıda Rude'un döneceği hal.
const orulu = s => s.zambak ? "zambak" : s.takanaka ? "takanaka" : "";
// Sözü olan şarkı baştan sona tebeşirle çizilir, Rude o şarkıda kapanır. Başta, sonda ve duraklatınca tebeşirden bir Rude belirir.
const sahne = sahneKur($("sahne"), $("rude"), $("yazi"), rude.hal);
let sozlu = null;
// Görünüm menüden seçilir: "lyrics" sözleri çizer, "rude" her şarkıda Rude'u gösterir. Seçim bu cihazda hatırlanır.
let gorunum = "lyrics";
try { if (localStorage.getItem("lumivela-gorunum") === "rude") gorunum = "rude"; } catch { /* yok */ }
window.gorunumSec = g => {
  gorunum = g;
  try { localStorage.setItem("lumivela-gorunum", g); } catch { /* yok */ }
  if (calan && basladi) orguAc();
};
function sozKapa() {
  if (sozlu) sahne.sozler(null);
  sahne.ac(false);
  sozlu = null;
}
function orguAc() {
  rude.zambak(!!orulu(calan), orulu(calan) || undefined);
  // Zambak, panda ve ikimizin şarkısı kendi sahnesindedir, sözler onlara karışmaz.
  const soz = gorunum === "rude" || orulu(calan) || calan.evren ? "" : calan.soz;
  if (!soz) return sozKapa();
  if (sozlu !== calan.url + soz) {
    const url = calan.url;
    sozlu = url + soz;
    sahne.sozler(sozOku(soz), cizimBul(calan, yayin.sarkilar), ortamBul(calan, yayin.sarkilar), () => muzik.loop || degisiyor || calan?.url !== url ? null : { t: muzik.currentTime, son: sesSonu(), dur: muzik.paused, ses: analizNo === sarkiNo ? analiz : null }, calan.yonet);
  }
  sahne.ac(true);
}
// Sahne açıkken düğmeler gizlidir. Dokununca, fare oynayınca ya da klavyeyle gelince 4 saniye görünür, müzik duruyorken, menüde ve not yazarken kalır.
let uyanik = 0;
const uyandir = () => { uyanik = performance.now() + 4000; document.body.classList.add("uyanik"); };
["pointerdown", "pointermove", "keydown", "focusin", "input"].forEach(o => addEventListener(o, uyandir, { passive: true }));
setInterval(() => { document.body.classList.toggle("uyanik", muzik.paused || performance.now() < uyanik || !$("menu").hidden || !$("fisilti").hidden); }, 300);
// İkimizin şarkısında küreler çalan yere göre ayrılır ve kavuşur. Şarkı değişirken Rude tektir.
rude.evren(false, () => muzik.loop || degisiyor || !(muzik.duration > 0) ? null : [muzik.currentTime, sesSonu()]);
let vurusKare = 0;
rude.dinle(() => {
  if (muzik.paused || !muzik.currentTime) return null;
  const t = muzik.currentTime;
  if (!analiz) return [.3 + .2 * Math.sin(t * 2.1), .3 + .15 * Math.sin(t * 1.3), .2];
  const f = Math.min(analiz.bant[0].length - 1, Math.floor(t * analiz.kare));
  // Son bakıştan bu yana gelen en güçlü vuruş. İleri sarınca aradakiler sayılmaz.
  let vurus = 0;
  if (f - vurusKare > 0 && f - vurusKare < 8) for (let i = vurusKare + 1; i <= f; i++) vurus = Math.max(vurus, analiz.vurus[i]);
  vurusKare = f;
  return [...analiz.bant.map(b => b[f]), vurus];
});

// Şarkının o anki duygusu. Duraklatınca Rude kaldığı duyguda bekler.
rude.duygu(() => analiz && analiz.duygu[Math.min(analiz.duygu.length - 1, Math.floor(muzik.currentTime))]);

// Sitede yeni bir yazı gelince çağrılır.
window.yeniMesaj = () => { if (window.site?.bekleyen()) konus(); };

// Mesajı Rude yazar. Ses dosyası varsa çalar, yoksa okuma süresi kadar bekler.
async function konus(acilis = false) {
  if (mesgul) return;
  // Duraklatınca Rude uyur ve susar, uyanınca kaldığı yerden konuşur. Yalnızca sana gelen canlı yazı onu uyandırır.
  if (duraklatildi && !window.site?.bekleyen()) { susuyor = true; return; }
  // İyi geceler dedikten sonra susar.
  if (geceSoz === "dendi" && !window.site?.bekleyen()) return;
  // Kimse bakmıyorken konuşma. Nadir kalp boşa gitmesin, ekran açılınca gelsin.
  if (document.hidden) { gorunce = true; return; }
  // Rude'a not yazılırken araya girmez, yazma bitince konuşur.
  if (window.notYaziliyor?.()) { notBekliyor = true; return; }
  mesgul = true;
  try {
    const a = await anonsIste(acilis);
    if (!a) return;
    kesilmez = a.nadir || !!a.ozel;
    notSoyluyor = !!a.an;
    // Son harf oturduktan sonra rahat okuma payı.
    const { sure: yazma, sozler } = yaz(a.metin, a.nadir);
    let okuma = yazma + 3500 + a.metin.split(" ").length * 420;
    $("yazi").classList.add("acik");
    if (a.nadir) rude.kalp();
    else rude.konus(sozler);
    let caldi = false;
    if (a.url) {
      konusuyor = true;
      kismayaBasla();
      anons.src = a.url;
      caldi = await new Promise(bitti => {
        kapat = () => bitti(true);
        anons.onended = () => bitti(true);
        anons.onerror = () => bitti(false);
        if (!duraklatildi) anons.play().catch(e => { if (e.name !== "AbortError") bitti(false); });
      });
      anons.pause();
      konusuyor = false;
      kismayaBasla();
    }
    if (!caldi) await bekle(okuma);
  } finally {
    kapat = null;
    $("yazi").classList.remove("acik");
    rude.sus();
    mesgul = konusuyor = kesilmez = notSoyluyor = false;
    if (sirada || sarkiNotu || anlar.length || geceSoz === "bekliyor" || window.site?.bekleyen()) { sirada = false; konus(); }
  }
}

// Telefon tarayıcıları sesi yalnızca dokunma anında açar. Şarkı hazırlanana kadar sessizlik çalıp izni alır.
const SESSIZ = (() => {
  const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), yaz = (y, s) => [...s].forEach((h, i) => { b[y + i] = h.charCodeAt(0); });
  yaz(0, "RIFF"); v.setUint32(4, 36 + n, true); yaz(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); yaz(36, "data"); v.setUint32(40, n, true);
  b.fill(128, 44);
  return "data:audio/wav;base64," + btoa(String.fromCharCode(...b));
})();
function sesIzniAl() {
  muzik.loop = true;
  muzik.src = SESSIZ;
  muzik.play().catch(() => {});
  if (sesKilitli) return;
  yedek.src = SESSIZ;
  yedek.play().then(() => yedek.pause()).catch(() => {});
}

// Birlikte dinleme: dinleyen kişi önde gider, master onun şarkısına ve saniyesine uyar. Kişinin yayınına hiç dokunulmaz.
// es: kişinin çaldığı { url, bas: şarkının başladığı an, sure, sonra: sıradaki şarkısı }. Kişi çalmıyorsa null, radyo kendi sırasıyla sürer.
let es = null, esSarma = 0, esBakis = 0;
const esYeri = () => Math.max(0, (Date.now() - es.bas) / 1000);
window.esle = e => { es = e; esSarma = 0; esBak(); };
window.esli = () => !!es && basladi && !duraklatildi && !degisiyor && calan?.url === es.url && Math.abs(esYeri() - muzik.currentTime) < 2;
const oneAl = s => { if (kuyruk[0]?.url !== s.url) kuyruk = [s, ...kuyruk.filter(x => x.url !== s.url)]; };
function siraKur() {
  const yer = es ? esYeri() : 0;
  if (es && yer < es.sure + 20) {
    const url = yer > es.sure - 8 || calan?.url === es.url ? es.sonra : es.url, s = url !== calan?.url && yayin.sarkilar.find(s => s.url === url);
    if (s) return oneAl(s);
  }
  window.notluOne?.();
}
function esBak() {
  esBakis = Date.now();
  if (!es || !basladi || duraklatildi || karsiliyor) return;
  const yer = esYeri();
  if (calan?.url !== es.url) {
    // Şarkı bitmek üzereyse ya da burada sıradakine önce geçildiyse geri dönülmez.
    if (yer > es.sure - 8 || calan?.url === es.sonra && yer > es.sure - 25) return;
    const s = yayin.sarkilar.find(s => s.url === es.url);
    if (s) { oneAl(s); sonraki(); }
    return;
  }
  if (degisiyor || muzik.loop || !(muzik.duration > 0)) return;
  siraKur();
  if (hazirUrl && kuyruk.length && hazirUrl !== kuyruk[0].url) siradakiniHazirla();
  if (Math.abs(yer - muzik.currentTime) < .6 || yer > muzik.duration - 1 || Date.now() - esSarma < 4000) return;
  esSarma = Date.now();
  muzik.currentTime = yer;
}
// Kişinin çaldığı şarkı ve yeri master'a gider.
function yerYaz() {
  if (!basladi || !calan || !duraklatildi && (muzik.loop || degisiyor || !(muzik.duration > 0))) return;
  window.site?.yer({ ad: calan.ad, sanatci: calan.sanatci, url: calan.url, cal: !duraklatildi, yer: muzik.currentTime, sure: muzik.duration || 0, sonra: kuyruk[0]?.url || "" });
}

// Sıradaki şarkı baştan hazır dursun, ekran kapalıyken geçişte beklenmesin.
let hazirUrl = "", degisiyor = false;
function siradakiniHazirla() {
  const { url } = kuyruk[0];
  hazirUrl = "";
  cekirdek?.hazirla(url).then(() => { hazirUrl = url; }, () => {});
}

function sarkiCal() {
  if (!yayin.sarkilar.length) return;
  if (!kuyruk.length) kuyruk = karistir(yayin.sarkilar);
  siraKur();
  calan = kuyruk.shift();
  window.notluBasladi?.();
  caldiYaz(calan.url);
  degisiyor = true;
  notuHazirla();
  sarkiyiGoster();
  if (window.site && "mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({
    title: calan.ad, artist: calan.sanatci || yayin.radyo_adi,
    artwork: [...document.querySelectorAll('link[rel="apple-touch-icon"]')].map(l => ({ src: l.href, sizes: "512x512", type: "image/png" })) });
  const no = ++sarkiNo;
  if (!cekirdek) return baslat(calan.url);
  cekirdek.dosya(calan.url).then(
    url => { if (no === sarkiNo) baslat(url); },
    () => { if (no === sarkiNo) acilamadi(); });
}

async function baslat(url) {
  const no = sarkiNo;
  hamUrl = url;
  if (sesKilitli) url = await kisikYap(url).catch(() => hamUrl);
  if (no !== sarkiNo) return;
  analiz = null;
  if (calan.mod) rude.sarki(calan.url, null, calan.mod);   // Duygusu belliyse rengi analizi beklemez.
  const suren = !sesKilitli && !duraklatildi && !muzik.loop && !muzik.paused && !muzik.ended && muzik.currentTime > 0;
  gideniBirak();
  if (suren) {
    [muzik, yedek] = [yedek, muzik];
    giden = yedek;
    const kalan = giden.duration - giden.currentTime;
    solma(giden, 0, Math.min(GECIS, kalan > .5 ? kalan : .5) * 1000, gideniBirak);
  }
  muzik.loop = degisiyor = false;
  acikYap(muzik, 0);
  muzik.src = url;
  solma(muzik, 1, suren ? 2500 : ACILMA);
  if (!kuyruk.length) kuyruk = karistir(yayin.sarkilar);
  siraKur();
  siradakiniHazirla();
  if (!duraklatildi) muzik.play().catch(() => {});
}

// Şarkının son saniyelerinde sıradaki şarkı alttan girer. Sondaki sessizlik beklenmez.
function sesSonu() {
  if (!analiz) return muzik.duration;
  const b = analiz.bant, son = b[0].length - 1;
  let i = son;
  while (i > 0 && (son - i) / analiz.kare < 12 && b.every(x => x[i] < .02)) i--;
  return Math.min(muzik.duration, i / analiz.kare + 1);
}
function gecisBak() {
  if (sesKilitli || duraklatildi || !(muzik.duration > 40) || !kuyruk.length || muzik.currentTime < sesSonu() - GECIS) return;
  siraKur();
  if (hazirUrl !== kuyruk[0].url) { if (hazirUrl) siradakiniHazirla(); return; }
  window.aniBak?.(true);
  sonraki();
}

function sonraki() {
  sarkiCal();
  sayac++;
  if (sayac >= yayin.aralik || sarkiNotu) {
    sayac = 0;
    // Açık mesaj yeni şarkınınkine yer açar. Nadir kalp ise yarıda kesilmez.
    if (!mesgul) konus();
    else if (!kesilmez && !notSoyluyor) { sirada = true; if (kapat) kapat(); }
  }
}

// Kişinin bu cihazdaki ilk girişi: Rude uyanır, tek başına konuşur, sonra radyo görünür. Dokununca atlanır.
let karsiliyor = false;
async function karsila() {
  const satirlar = await cekirdek.karsilama();
  if (!satirlar.length) return;
  karsiliyor = mesgul = true;
  document.body.classList.add("karsilama");
  let atla;
  const atlandi = new Promise(r => { atla = r; }), dur = ms => Promise.race([bekle(ms), atlandi]);
  addEventListener("pointerdown", atla, { once: true });
  addEventListener("keydown", atla, { once: true });
  let bitti = false;
  atlandi.then(() => { bitti = true; });
  rude.uyu(true);
  await dur(1800);
  rude.uyu(false);
  await dur(900);
  for (const metin of satirlar) {
    if (bitti) break;
    const { sure, sozler } = yaz(metin, false);
    $("yazi").classList.add("acik");
    rude.konus(sozler);
    await dur(sure + 1400 + metin.split(" ").length * 330);
    $("yazi").classList.remove("acik");
    rude.sus();
    await dur(600);
  }
  removeEventListener("pointerdown", atla);
  removeEventListener("keydown", atla);
  karsiliyor = mesgul = false;
  document.body.classList.remove("karsilama");
  window.site.karsilandi();
  durumYaz();
  if (window.site.bekleyen()) konus();
}

// Telefon uygulamasının ve widget'ının düğmesi buraya gelir: { cal } başlatır ya da duraklatır.
window.radyoKomut = ({ cal }) => {
  if (!yayin?.sarkilar.length || karsiliyor) return false;
  const caliyor = basladi && !duraklatildi;
  if (cal !== undefined && cal !== caliyor) $("oynat").click();
  return true;
};

function durumYaz() {
  const yayinda = basladi && !duraklatildi && !muzik.loop;
  $("durum").firstElementChild.textContent = !basladi ? "Yayın kapalı" : duraklatildi ? "Duraklatıldı" : yayinda ? "Yayında" : "Bağlanıyor";
  $("durum").disabled = !yayin?.sarkilar.length;
  rude.uyu((!basladi || duraklatildi) && !karsiliyor);
  document.body.classList.toggle("kapali", !basladi);
  window.cihaz?.caliyor(basladi && !duraklatildi && !!calan);
  // Telefon uygulamasının widget'ı bunları gösterir.
  window.notKutusu?.();
  window.cihaz?.bilgi?.(JSON.stringify({ ad: calan?.ad || "", sanatci: calan?.sanatci || "", mod: calan?.mod || "", secili: "", modlar: [] }));
  window.site?.durum(basladi && !duraklatildi && !!calan, calan);
  $("oynat").textContent = !basladi || duraklatildi ? "Başlat" : "Duraklat";
}

$("oynat").onclick = () => {
  if (!yayin) return;
  if (!basladi) {
    basladi = true;
    if (window.site && yayin.sarkilar.length) sesIzniAl();
    $("konum").disabled = !yayin.sarkilar.length;
    konus(true);
    if (yayin.sarkilar.length) sarkiCal();
    else sarkiyiGoster();
  } else {
    duraklatildi = !duraklatildi;
    if (duraklatildi) { yavasDur(); anons.pause(); }
    else {
      if (calan) yavasAc();
      if (konusuyor && anons.src && !anons.ended) anons.play().catch(() => {});
    }
  }
  durumYaz();
  yerYaz();
};
// İki çalar da aynı işleri yapar, yalnızca o an çalan dinlenir.
function calarKur(m) {
  const bu = is => () => { if (m === muzik) is(); };
  m.onended = () => { if (m === muzik) { if (!degisiyor) sonraki(); } else if (m === giden) gideniBirak(); };
  m.onplaying = bu(caliyorOldu);
  m.onpause = bu(durduruldu);
  m.onerror = bu(acilamadi);
  m.ontimeupdate = bu(() => {
    if (m.loop || degisiyor) return;
    sureSay();
    uykuBak();
    window.aniBak?.();
    if (!document.hidden) ciz();
    gecisBak();
    if (es && Date.now() - esBakis > 5000) esBak();
  });
  m.onseeked = bu(yerYaz);
  m.onloadedmetadata = bu(() => { if (m.loop) return; ciz(); analizEt(); esBak(); });
}
function caliyorOldu() {
  hata = 0;
  if (duraklatildi) duraklatildi = false;
  // İşaretli şarkı çalarken Rude şarkı bitene kadar zambak ya da Takanaka'nın pandasıdır.
  if (!muzik.loop) { orguAc(); rude.evren(calan.evren); }
  if (susuyor) { susuyor = false; konus(); }
  durumYaz();
  yerYaz();
  esBak();
}
// Telefon görüşmesi gibi dışarıdan gelen duraklatmada düğme de duraklatılmış görünsün.
function durduruldu() {
  if (basladi && !duraklatildi && !muzik.ended && muzik.paused && muzik.currentTime > 0) { duraklatildi = true; gideniBirak(); durumYaz(); yerYaz(); }
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) ciz();
  if (!document.hidden && analizBekliyor) analizEt();
  if (!document.hidden && gorunce) { gorunce = false; konus(); }
});
function acilamadi() {
  if (es && calan?.url === es.url) es = null;   // Açılmayan şarkıya yeniden dönülmesin.
  if (++hata < Math.max(3, yayin.sarkilar.length)) sarkiCal();
  else goster("Şarkılar açılamadı.", window.site ? "Bağlantı gelince kendiliğinden devam eder." : "Dosyaları kontrol et ya da radyoyu yeniden başlat.");
}
addEventListener("online", () => { if (window.site && basladi && hata) { hata = 0; sarkiCal(); } });
$("konum").oninput = e => {
  if (muzik.duration) muzik.currentTime = e.target.value / 1000 * muzik.duration;
  ciz();
};

const sure = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// Frekans kadranı aynı zamanda şarkının ilerleme çubuğu.
function ciz() {
  const kl = document.body.classList;
  if (kl.contains("sahne") && !kl.contains("uyanik")) return;   // Sahne oynarken kadran görünmez.
  const c = $("cizgiler"), k = window.devicePixelRatio || 1, g = c.clientWidth, y = c.clientHeight;
  if (c.width !== Math.round(g * k)) c.width = Math.round(g * k);
  if (c.height !== Math.round(y * k)) c.height = Math.round(y * k);
  const x = c.getContext("2d");
  x.setTransform(k, 0, 0, k, 0, 0);
  x.clearRect(0, 0, g, y);
  x.fillStyle = "#4a4d52";
  const adet = Math.max(40, Math.round(g / 14));
  for (let i = 0; i <= adet; i++) {
    const boy = i % 10 === 0 ? y * .6 : i % 5 === 0 ? y * .42 : y * .25;
    x.fillRect(i / adet * (g - 2), y - boy, 2, boy);
  }
  const oran = muzik.duration ? muzik.currentTime / muzik.duration : 0;
  // Bırakılan notların anları: gelenler beyaz, kendininkiler gri.
  if (muzik.duration && !muzik.loop) for (const n of window.notAnlari?.() || []) {
    x.fillStyle = n.benim ? "#8b8f95" : "#fff";
    x.beginPath();
    x.arc(3 + Math.min(1, n.an / muzik.duration) * (g - 6), 3.5, 3, 0, 7);
    x.fill();
  }
  x.fillStyle = rude.renk();
  x.fillRect(oran * (g - 3), 0, 3, y);
  $("konum").value = Math.round(oran * 1000);
  if (muzik.duration) $("konum").setAttribute("aria-valuetext", `${sure(muzik.currentTime)} / ${sure(muzik.duration)}`);
}
calarKur(muzik);
calarKur(yedek);
addEventListener("resize", ciz);

(async () => {
  ciz();
  durumYaz();
  try {
    yayin = cekirdek ? await cekirdek.yayin() : await (await fetch("/api/yayin")).json();
    $("radyo").textContent = document.title = yayin.radyo_adi;
    durumYaz();
    // İlk şarkı Başlat'a basılmadan insin, dokununca beklenmesin.
    if (window.site && yayin.sarkilar.length) { kuyruk = karistir(yayin.sarkilar); siradakiniHazirla(); }
    if (window.site?.ilkGiris()) await karsila();
    window.menuYenile?.();
    window.cihaz?.hazir?.();
  } catch {
    goster("Radyoya ulaşılamadı.", window.site ? "İnternetini kontrol et, sonra sayfayı yenile." : "Radyo penceresinin açık olduğundan emin ol, sonra sayfayı yenile.");
  }
})();
