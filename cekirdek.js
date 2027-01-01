// Uygulama sürümlerinin beyni. radyo.py'nin yaptığı işi sayfanın içinde yapar:
// ayarları, mesajları ve şarkı listesini veri/ altından okur.
window.cekirdek = (() => {
  const VARSAYILAN = { radyo_adi: "Lumivela FM", dinleyici: "", kac_sarkida_bir_anons: 1, kalp_en_az_saat: 3, kalp_kac_mesajda_bir: 200 };
  let onceki = null, hazir = null;

  const oku = async yol => {
    const c = await fetch("/veri/" + yol);
    if (!c.ok) throw new Error(yol + " okunamadı");
    return (await c.text()).replace(/^\uFEFF/, "");
  };
  const ayarlar = async () => {
    try { return { ...VARSAYILAN, ...JSON.parse(await oku("ayarlar.json")) }; }
    catch (e) { console.warn("ayarlar.json okunamadı, varsayılanlar kullanılıyor.", e); return VARSAYILAN; }
  };
  const sayi = (deger, yedek) => Number(deger) > 0 ? Number(deger) : yedek;

  function bolumle(metin, isim) {
    const bolumler = {};
    let baslik = "her zaman";
    for (let satir of metin.split(/\r?\n/)) {
      satir = satir.trim();
      if (!satir || satir.startsWith("#")) continue;
      if (satir.startsWith("[") && satir.endsWith("]")) baslik = satir.slice(1, -1).trim().toLocaleLowerCase("tr");
      else if (isim || !satir.includes("{isim}")) (bolumler[baslik] ||= []).push(satir.replaceAll("{isim}", isim));
    }
    return bolumler;
  }

  // Kalıplar: {şarkı}, {sanatçı}, {gün}, {saat} yerine o anki değer, {çay|kahve} yerine her seferinde biri gelir.
  // Değeri olmayan kalıp o an söylenmez. Tanınmayan sözcük olduğu gibi yazılır.
  function degerler(sarki, an = new Date()) {
    return { şarkı: sarki?.ad, sanatçı: sarki?.sanatci, gün: an.toLocaleDateString("tr", { weekday: "long" }), saat: an.toLocaleTimeString("tr", { hour: "2-digit", minute: "2-digit" }) };
  }
  const YER = /\{([^{}]+)\}/g, kucuk = s => s.trim().toLocaleLowerCase("tr");
  const kurulur = (metin, d) => [...metin.matchAll(YER)].every(([, s]) => !(kucuk(s) in d) || d[kucuk(s)]);
  const kur = (metin, d) => metin.replace(YER, (_, s) => {
    if (kucuk(s) in d) return d[kucuk(s)];
    const l = s.split("|");
    return l[Math.floor(Math.random() * l.length)].trim();
  });
  const MOD_BASLIK = { mutluluk: "mutluluk", huzur: "huzur", huzun: "hüzün", sinir: "sinir" };

  const indir = async url => {
    const c = await fetch(url);
    if (!c.ok) throw new Error(url + " açılamadı");
    return c.blob();
  };

  const vakit = s => s < 6 || s >= 23 ? "gece" : s < 12 ? "sabah" : s < 18 ? "gündüz" : "akşam";

  // Söylenen mesaj, ötekilerin hepsi söylenmeden yeniden gelmez. Cihazda yalnızca kısa özetleri durur.
  const SOYLENEN = "lumivela-soylenen";
  let soylenen = [];
  try { soylenen = JSON.parse(localStorage.getItem(SOYLENEN)) || []; } catch { /* yok */ }
  const ozet = s => { let h = 5381; for (const x of s) h = Math.imul(h, 33) ^ x.codePointAt(0); return (h >>> 0).toString(36); };

  function sec(adaylar, sarki) {
    const d = degerler(sarki);
    adaylar = adaylar.filter(a => kurulur(a.metin, d));
    if (!adaylar.length) return null;
    const no = a => ozet(a.metin + (a.url || "")), sonNo = soylenen.at(-1);
    let taze = adaylar.filter(a => !soylenen.includes(no(a)));
    if (!taze.length) {
      // Tur bitti, baştan. Az önce söylenen yine de hemen gelmez.
      const hepsi = new Set(adaylar.map(no));
      soylenen = soylenen.filter(n => !hepsi.has(n));
      taze = adaylar.filter(a => no(a) !== sonNo);
      if (!taze.length) taze = adaylar;
    }
    const secilen = taze[Math.floor(Math.random() * taze.length)];
    soylenen = [...soylenen.filter(n => n !== no(secilen)), no(secilen)].slice(-1000);
    try { localStorage.setItem(SOYLENEN, JSON.stringify(soylenen)); } catch { /* yok */ }
    return { ...secilen, metin: kur(secilen.metin, d) };
  }

  // Ekranda şarkının yalın adı görünür: konuk, yeniden basım ve video ekleri düşer. Listedeki ad değişmez.
  const yalin = ad => ad.replace(/\s*[([](?:feat|ft|featuring)\b[^)\]]*[)\]]/gi, "")
    .replace(/\s*[([][^)\]]*\b(?:remaster(?:ed)?|official|lyrics? video)\b[^)\]]*[)\]]/gi, "")
    .replace(/\s+-\s+(?:\d{4}\s+)?remaster(?:ed)?\b.*$/i, "").trim() || ad;

  return {
    bosMesaj: "Radyonun muzik klasörüne birkaç şarkı ekle, sonra uygulamayı yeniden aç.",

    async yayin() {
      const ayar = await ayarlar();
      const { sarkilar } = JSON.parse(await oku("liste.json"));
      return {
        radyo_adi: ayar.radyo_adi,
        aralik: Math.max(1, Math.floor(sayi(ayar.kac_sarkida_bir_anons, 1))),
        sarkilar: sarkilar.map(({ ad, url, notlar = [], zambak = false, takanaka = false, evren = false, mod = "", soz = "", cizim = null, ortam = "", yonet = null }) => {
          const i = ad.indexOf(" - "), isim = String(ayar.dinleyici || "").trim();
          notlar = notlar.filter(n => isim || !n.includes("{isim}")).map(n => n.replaceAll("{isim}", isim));
          return i < 0 ? { ad: yalin(ad), sanatci: "", url, notlar, zambak, takanaka, evren, mod, soz, cizim, ortam, yonet } : { ad: yalin(ad.slice(i + 3)), sanatci: ad.slice(0, i), url, notlar, zambak, takanaka, evren, mod, soz, cizim, ortam, yonet };
        }),
      };
    },

    // Yalnızca ilk girişte, sırayla söylenenler.
    async karsilama() {
      return bolumle(await oku("anonslar.txt"), String((await ayarlar()).dinleyici || "").trim())["ilk giriş"]?.map(m => kur(m, degerler())) || [];
    },

    // Uyku modunda radyo kapanmadan söylenir.
    async iyiGeceler() {
      const l = bolumle(await oku("anonslar.txt"), String((await ayarlar()).dinleyici || "").trim())["iyi geceler"] || [];
      return sec(l.map(metin => ({ metin, url: null, nadir: false })));
    },

    async anons(acilis, nadirZorla, saat = 0, sarki = null) {
      const ayar = await ayarlar(), simdi = new Date();
      const b = bolumle(await oku("anonslar.txt"), String(ayar.dinleyici || "").trim());
      const { kayitlar } = JSON.parse(await oku("liste.json"));
      const yaz = (l = []) => l.map(metin => ({ metin, url: null, nadir: false }));
      // Kalp, radyo aralıksız açıkken en az bu kadar saat çaldıktan sonra ve çok düşük ihtimalle gelir.
      const enAz = Number(ayar.kalp_en_az_saat) >= 0 ? Number(ayar.kalp_en_az_saat) : 3;
      const olur = !acilis && saat >= enAz && Math.random() * sayi(ayar.kalp_kac_mesajda_bir, 200) < 1;
      if (nadirZorla || olur) {
        const kalp = sec(yaz(b["nadir"]), sarki);
        if (kalp) return { ...kalp, nadir: true };
      }
      const iki = n => String(n).padStart(2, "0");
      const bugun = yaz(b[`${iki(simdi.getDate())}-${iki(simdi.getMonth() + 1)}`]);
      if (acilis) return sec(bugun.length ? bugun : yaz(b["açılış"]));
      return sec([...bugun, ...yaz(b[vakit(simdi.getHours())]), ...yaz(b["her zaman"]), ...yaz(b["kalıplar"]), ...yaz(b[MOD_BASLIK[sarki?.mod]]),
        ...kayitlar.map(url => ({ metin: "Sana bir ses kaydı var.", url, nadir: false }))], sarki);
    },

    // Sıradaki şarkıyı önceden getirir. Olmazsa sırası gelince yeniden denenir.
    hazirla(url) {
      const is = indir(url);
      hazir = { url, is };
      is.catch(() => { if (hazir?.is === is) hazir = null; });
      return is;
    },

    // Şarkıyı belleğe alır. Böylece ileri sarma telefonda da bilgisayarda da aynı çalışır.
    async dosya(url) {
      const is = hazir?.url === url ? hazir.is : indir(url);
      hazir = null;
      const yeni = URL.createObjectURL(await is);
      if (onceki) setTimeout(URL.revokeObjectURL, 20000, onceki);
      return onceki = yeni;
    },
  };
})();
