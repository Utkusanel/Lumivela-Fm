// Sahne: şarkının sözleri bütün sayfaya tebeşirle yazılır, sözde geçen şey de çizgi çizgi resmedilir. Sahne açıkken Rude çekilir, sayfa bütünüyle resme kalır.
// Sözler şarkının kendi dilinde, olduğu gibi yazılır.
const SEKILLER = ["gece", "galaksi", "gezegen", "ay", "yildiz", "goz", "deniz", "yagmur", "kus", "cicek", "ates", "gunes", "saat", "yol"];
// Kelimenin başına bakılır: "yıldızlar" da "yıldız"dır. "=" ile başlayan kelime tam olmalı, "!" ile başlayan sayılmaz:
// "yanımda" ateş, "gülüşün" çiçek, "start" yıldız değildir.
const SEKIL_SOZ = {
  galaksi: "galaksi evren uzay kozmos sonsuz universe galax cosmos cosmic infinit =space gökyüzü cennet heaven =sky =skies !evrenk",
  gezegen: "gezegen dünya satürn planet saturn yörünge =world =worlds =earth =orbit",
  ay: "=ay =aya =ayı =ayın =ayda =aydan =ayla mehtap dolunay moon =gece =geceler =geceye =gecede =gecenin rüya dream =night =nights =tonight =midnight",
  yildiz: "yıldız =star =stars =starry starlight =shine =shines =shining =parla =parlar =parlıyor sihir magic =wish",
  goz: "göz bakış kirpik =eye =eyes =see =look =looking =looks =watch =watching !gözyaş !gözük !gözlük",
  deniz: "deniz dalga okyanus kıyı sahil ocean =sea =seas =wave =waves =shore =swim =drown =drowning =sunset =sunrise !dalgın",
  yagmur: "yağmur bulut fırtına gözyaş ağla rain cloud storm =cry =cries =crying =cried =tears",
  kus: "kuş kanat =uç =uçar =uçuyor =uçuyorum =uçalım =uçsam =uçup =uçmak =özgür =özgürüm =bird =birds =wing =wings =fly =flying =flies =free =freedom melek angel !kuşku !kuşak",
  cicek: "çiçek bahar bahçe aşk sevda flower bloom blossom garden =gül =güller =gülüm =seviyorum =sevdim =severim =rose =roses =spring =love =loves =loved =loving =lover",
  ates: "ateş alev =yan =yanar =yanıyor =yanıyorum =yandım =yansın =kül =küller =fire =fires =burn =burns =burning =flame =flames =heat",
  gunes: "güneş ışık =sun =sunlight =sunshine =light =lights golden",
  saat: "=zaman =zamanı =zamanın =saat =saatler =time =times =hour =hours clock =moment =moments",
  yol: "=yol =yollar =yolun =yolda =yola =yolu =road =roads highway =street =streets =drive =driving =car =miles",
};
function sekilBul(metin) {
  const ayir = s => s.replace(/['’]\p{L}*/gu, "").split(/[^\p{L}]+/u).filter(Boolean);
  // İngilizce "I" ile Türkçe "I" ayrı küçülür, ikisine de bakılır.
  const k = [ayir(metin.toLocaleLowerCase("tr")), ayir(metin.toLowerCase())];
  let en = null;
  for (const ad in SEKIL_SOZ) {
    const l = SEKIL_SOZ[ad].split(" "), degil = l.filter(s => s[0] === "!").map(s => s.slice(1));
    const uyar = x => !degil.some(s => x.startsWith(s)) && l.some(s => s[0] === "=" ? x === s.slice(1) : s[0] !== "!" && x.startsWith(s));
    // Satırda birden çok şey geçiyorsa sonda söylenen kazanır.
    for (const kel of k) { const i = kel.findLastIndex(uyar); if (i >= 0 && (!en || i > en[1])) en = [ad, i]; }
  }
  return en?.[0] || null;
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
// Hangi saniyede hangi şekle döneceği. Şekil sözünden az önce gelir. Söz bir şey söylemiyorsa iki satır daha durur, sonra geceye döner.
const GECIS_SN = 2.6;
function sozPlani(satirlar) {
  const plan = [];
  let simdi = "gece", bos = 0;
  satirlar.forEach((s, i) => {
    const y = s.metin && sekilBul(s.metin), ara = s.t - (satirlar[i - 1]?.t ?? -99);
    bos = y ? 0 : bos + 1;
    const git = y || (bos > 2 || ara > 14 || !s.metin ? "gece" : simdi);
    if (git === simdi) return;
    // Önceki şekil otursun diye beklenir. Sözü geçip gidecekse o şekil atlanır.
    const t = Math.max(s.t - 1.2, plan.length ? plan.at(-1).t + GECIS_SN + 2 : 0);
    if (t < s.t + 2) plan.push({ t, sekil: simdi = git });
  });
  return plan;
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
  const x = tuval.getContext("2d"), PI = Math.PI, sakin = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let satirlar = null, sirada, yerOku = () => null, acik = false, yol = 0, calisiyor = false, once = 0, zaman = 0, olcu = 1, renkler = {};
  let eski = "gece", yeni = "gece", g = 1, cikis = 1, eskiG = 1, satir = -1, yazi = null, giden = null, plan = [];
  let r = 1, cx = 0, cy = 0, W = 1, H = 1, X = 1, U = 1, A = 1, kaynama = 0, tohum = 0, kalin = 1;
  const kis = v => Math.min(1, Math.max(0, v)), yum = (a, b, v) => { v = kis((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const nk = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const gurultu = (a, b) => { const i = Math.floor(a), f = a - i; return (nk(i, b) + (nk(i + 1, b) - nk(i, b)) * f * f * (3 - 2 * f)) * 2 - 1; };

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
    const son = boy * Math.min(1, p), adim = Math.max(3, Math.min(13, boy / 5)), c = [];
    for (let s = 0, i = 1; ; s = Math.min(son, s + adim)) {
      while (i < L.length - 1 && L[i] < s) i++;
      const f = L[i] > L[i - 1] ? (s - L[i - 1]) / (L[i] - L[i - 1]) : 0, a = n[i - 1], b = n[i] || a;
      c.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, s]);
      if (s >= son) break;
    }
    x.strokeStyle = renk;
    for (const [w, o, kay] of [[en * 2.6, .1, 0], [en, .9, 0], [en * .5, .55, en * .42]]) {
      x.globalAlpha = o * alfa;
      x.lineWidth = w * kalin;
      x.beginPath();
      let q = null;
      c.forEach((m, i) => {
        const k = oyna * (.5 + en * .22), a = m[0] + kay + k * (gurultu(m[2] / 26, no + kaynama * 77 + kay) + .6 * gurultu(m[2] / 70, no + 500)), b = m[1] + kay + k * (gurultu(m[2] / 26, no + kaynama * 77 + 31 + kay) + .6 * gurultu(m[2] / 70, no + 900));
        if (!i) x.moveTo(a, b); else if (i === c.length - 1) x.lineTo(a, b); else x.quadraticCurveTo(q[0], q[1], (q[0] + a) / 2, (q[1] + b) / 2);
        q = [a, b];
      });
      x.stroke();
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
  };
  // p: çizilme, s: silinme (0-1). on: öndekiler.
  function resmet(ad, p, s, t, on) {
    tohum = SEKILLER.indexOf(ad) * 1000;
    RESIM[ad]((n, renk, w, kivrik, d, isik = 1, once = 0) => {
      if (!!once !== on) { tohum++; return; }
      const q = kis((p * 1.25 - d * .95) / .3);
      kalem((kivrik ? egri(n) : n).map(m => [cx + m[0] * r, cy + m[1] * r]), TEBESIR[renk], w * olcu, q * (2 - q), isik * (1 - s));
    }, t);
  }

  // --- Sözler: harf harf yazılır. ---
  const duz = k => k.toUpperCase().replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").normalize("NFD");
  const harfler = k => { const c = []; for (const h of duz(k)) if (ISARET[h]) c.at(-1)?.is.push(...ISARET[h]); else if (/\p{M}/u.test(h)) continue; else c.push({ h, is: [], en: HARF[h]?.en ?? (/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(h) ? 1 : .6) }); return c; };
  const ARA = .17, BOSLUK = .5;
  function satirKur(no) {
    const s = satirlar[no], sure = Math.min(6, (satirlar[no + 1]?.t ?? s.t + 5) - s.t);
    if (!s.metin) return null;
    // Boşluksuz dillerde satır her yerden bölünebilir.
    const kel = s.metin.trim().split(/\s+/).flatMap(k => /[\u3040-\u9fff]/.test(k) ? k.match(/.{1,2}/gu).map((h, i, l) => ({ h, bit: i < l.length - 1 })) : [{ h: k, bit: false }]), bosluk = kel.map(k => k.bit ? ARA : BOSLUK), kl = kel.map(k => harfler(k.h)), en = k => k.reduce((t, h) => t + h.en + ARA, -ARA);
    return { bas: s.t, son: null, sure, no, kel: kl, bosluk, en: kl.map(en), yer: null };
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
    const sil = y.son == null ? 0 : kis(y.son), alfa = (1 - sil) * gizle;
    if (alfa <= .01) return;
    const d = y.yer?.w === W && y.yer.ust === ust && y.yer.alt === alt ? y.yer : y.yer = { ...dizle(y, Math.min(W * .9, 760), alt - ust, Math.min(W * .135, 72)), w: W, ust, alt }, b = d.boy, sy = b * 1.42;
    const adet = y.kel.reduce((a, k) => a + k.length, 0), ilk = (alt + ust - d.sira.length * sy) / 2 + b * .2;
    let no = 0;
    d.sira.forEach((l, j) => {
      let px = cx - d.enler[j] * b / 2;
      for (const i of l) {
        for (const h of y.kel[i]) {
          const q = nk(y.no * 31 + no, 5), q2 = nk(y.no * 17 + no, 8), o = (q - .5) * .2, s = b * (.9 + .2 * q2), ox = px + h.en * b / 2, oy = ilk + j * sy + b * (.5 + (q2 - .5) * .17), renk = TEBESIR[["sari", "mavi", "kizil"][(y.no + i) % 3]];
          const p = kis((gecen - no / adet * y.sure * .7) / .32), yaz = (n, f) => kalem(n.map(m => { const a = (m[0] - h.en / 2) * s, c = (m[1] - .5) * s; return [ox + a * Math.cos(o) - c * Math.sin(o), oy + a * Math.sin(o) + c * Math.cos(o)]; }), renk, Math.max(2.1, b * .085), f, alfa, .75);
          tohum = 20000 + y.no * 97 + no * 9;
          const H1 = HARF[h.h];
          if (H1) { H1.yol.forEach((m, k) => yaz(m.egri ? egri(m.n) : m.n, kis(p * (H1.yol.length + h.is.length) - k))); h.is.forEach((m, k) => yaz(egri(m.map(n => [n[0] + h.en / 2, n[1]])), kis(p * (H1.yol.length + h.is.length) - H1.yol.length - k))); }
          else if (p > 0) { x.save(); x.translate(ox, oy); x.rotate(o * .6); x.globalAlpha = alfa * p; x.fillStyle = renk; x.font = `500 ${s * .98}px "Klee One","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(h.h, 0, 0); x.restore(); }
          px += (h.en + ARA) * b; no++;
        }
        px += (y.bosluk[i] - ARA) * b;
      }
    });
  }

  function adim(dt) {
    zaman += dt;
    const o = yerOku(), t = o == null ? null : o + .35;
    cikis = kis(cikis + dt / .9);
    g = kis(g + dt / 3.2);
    if (t != null) {
      const hedef = plan.findLast(p => p.t <= t)?.sekil || "gece";
      if (hedef !== yeni) { eski = yeni; eskiG = g; cikis = 0; yeni = hedef; g = 0; }
      const no = satirlar.findLastIndex(s => s.t <= t);
      if (no !== satir) { if (yazi && yazi.son == null) yazi.son = 0; giden = yazi; satir = no; yazi = no >= 0 ? satirKur(no) : null; }
      if (yazi && t - yazi.bas > 9) yazi.son ??= 0;
      if (yazi) yazi.gecen = t - yazi.bas;
    }
    for (const y of [yazi, giden]) if (y?.son != null) y.son += dt / .45;
    if (giden?.son > 1) giden = null;
  }
  function ciz(h) {
    const k = kutu.getBoundingClientRect(), yz = yaziYeri.getBoundingClientRect();
    W = innerWidth; H = innerHeight;
    const o = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3e6 / (W * H))), w = Math.round(W * o), b = Math.round(H * o);
    if (tuval.width !== w || tuval.height !== b) { tuval.width = w; tuval.height = b; }
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = "source-over";
    x.clearRect(0, 0, w, b);
    if (!k.width) return;
    r = k.width * .45; cx = k.left + k.width / 2; cy = k.top + k.height / 2;
    X = Math.max(cx, W - cx) / r; U = cy / r; A = (H - cy) / r;
    olcu = Math.min(1.35, .75 + r / 420); kalin = 1 + .22 * h.M;
    kaynama = sakin ? 0 : Math.floor(zaman * 4.5) % 4;
    const cikan = acik && sirada === undefined ? 0 : 1 - yol, p = cikan ? 1 : Math.min(g, 1);
    x.setTransform(o, 0, 0, o, 0, 0);
    x.lineCap = x.lineJoin = "round";
    if (cikis < 1) resmet(eski, eskiG, cikis, zaman, false);
    resmet(yeni, p * (1 - cikan), cikan, zaman, false);
    // Gezegenin arkasında kalan halka görünmez, yazının arkası boşalır.
    // Söz, ortadaki resimle sayfanın dibindeki çizgiler arasındaki boşlukta durur.
    const ust = yz.top + 4, alt = Math.max(ust + 70, cy + A * r * .74);
    x.globalAlpha = 1;
    x.globalCompositeOperation = "destination-out";
    if (yeni === "gezegen") { x.beginPath(); x.arc(cx, cy, r * .98, 0, 2 * PI); x.fillStyle = "#000"; x.fill(); }
    if (yazi?.yer && yazi.son == null || giden?.yer) {
      const s = (yazi?.yer && yazi.son == null ? yazi : giden).yer, a = Math.max(...s.enler) * s.boy / 2 + 70, c = s.sira.length * s.boy * .71 + 40;
      x.save(); x.translate(cx, (ust + alt) / 2); x.scale(a, c);
      const k2 = x.createRadialGradient(0, 0, .6, 0, 0, 1.25); k2.addColorStop(0, "rgba(0,0,0,.94)"); k2.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = k2; x.fillRect(-1.3, -1.3, 2.6, 2.6); x.restore();
    }
    x.globalCompositeOperation = "source-over";
    if (cikis < 1) resmet(eski, eskiG, cikis, zaman, true);
    resmet(yeni, p * (1 - cikan), cikan, zaman, true);
    // Rude konuşurken ya da not yazılırken şarkının sözü çekilir.
    const gizle = document.body.classList.contains("fisilti") ? 0 : (1 - Math.min(1, h.E * 1.5)) * (1 - cikan);
    if (giden) soyle(giden, 99, gizle, ust, alt);
    if (yazi) soyle(yazi, yazi.gecen, gizle, ust, alt);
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
    if (!acik && !yol && sirada === undefined) { calisiyor = false; tuval.hidden = true; document.body.classList.remove("sahne"); return; }
    requestAnimationFrame(kare);
    // Elle çizilmiş gibi, saniyede 15 kare. Telefonu da yormaz.
    if (s - once < 62) return;
    const dt = Math.min(.12, (s - once) / 1000);
    once = s;
    if (!yol && sirada !== undefined) {
      satirlar = sirada;
      sirada = undefined;
      plan = satirlar ? sozPlani(satirlar) : [];
      eski = yeni = "gece"; g = 0; cikis = 1; satir = -1; yazi = giden = null;
    }
    const h = hal(), ac = acik && satirlar && sirada === undefined && !h.kalp;
    yol = kis(yol + (ac ? dt / .5 : -dt / 1.4));
    if (!yol && !ac) { x.clearRect(0, 0, tuval.width, tuval.height); g = 0; return; }
    tuval.hidden = false;
    document.body.classList.toggle("sahne", yol > .2);
    adim(dt);
    ciz(h);
  }
  const uyan = () => { if (!calisiyor) { calisiyor = true; requestAnimationFrame(kare); } };
  tuval.hidden = true;
  return {
    // l: [{ t: saniye, metin }] ya da null. oku(): şarkının o anki saniyesi ya da null. Eskisi silinmeden yenisi çizilmez.
    sozler(l, oku) { sirada = l; yerOku = oku || (() => null); uyan(); },
    ac(evet) { if (acik !== evet) { acik = evet; uyan(); } },
  };
}
