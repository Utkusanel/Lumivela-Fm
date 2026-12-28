// Uygulama sürümlerinin beyni. radyo.py'nin yaptığı işi sayfanın içinde yapar:
// ayarları, mesajları ve şarkı listesini veri/ altından okur.
window.cekirdek = (() => {
  const VARSAYILAN = { radyo_adi: "Lumivela FM", dinleyici: "", kac_sarkida_bir_anons: 1, kalp_en_az_saat: 3, kalp_kac_mesajda_bir: 200 };
  const son = [];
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

  const indir = async url => {
    const c = await fetch(url);
    if (!c.ok) throw new Error(url + " açılamadı");
    return c.blob();
  };

  const vakit = s => s < 6 || s >= 23 ? "gece" : s < 12 ? "sabah" : s < 18 ? "gündüz" : "akşam";

  function sec(adaylar) {
    if (!adaylar.length) return null;
    const taze = adaylar.filter(a => !son.includes(a.metin + a.url));
    const liste = taze.length ? taze : adaylar;
    const secilen = liste[Math.floor(Math.random() * liste.length)];
    son.push(secilen.metin + secilen.url);
    if (son.length > 6) son.shift();
    return secilen;
  }

  return {
    bosMesaj: "Radyonun muzik klasörüne birkaç şarkı ekle, sonra uygulamayı yeniden aç.",

    async yayin() {
      const ayar = await ayarlar();
      const { sarkilar } = JSON.parse(await oku("liste.json"));
      return {
        radyo_adi: ayar.radyo_adi,
        aralik: Math.max(1, Math.floor(sayi(ayar.kac_sarkida_bir_anons, 1))),
        sarkilar: sarkilar.map(({ ad, url, notlar = [], zambak = false, evren = false, mod = "" }) => {
          const i = ad.indexOf(" - "), isim = String(ayar.dinleyici || "").trim();
          notlar = notlar.filter(n => isim || !n.includes("{isim}")).map(n => n.replaceAll("{isim}", isim));
          return i < 0 ? { ad, sanatci: "", url, notlar, zambak, evren, mod } : { ad: ad.slice(i + 3), sanatci: ad.slice(0, i), url, notlar, zambak, evren, mod };
        }),
      };
    },

    // Yalnızca ilk girişte, sırayla söylenenler.
    async karsilama() {
      return bolumle(await oku("anonslar.txt"), String((await ayarlar()).dinleyici || "").trim())["ilk giriş"] || [];
    },

    async anons(acilis, nadirZorla, saat = 0) {
      const ayar = await ayarlar(), simdi = new Date();
      const b = bolumle(await oku("anonslar.txt"), String(ayar.dinleyici || "").trim());
      const { kayitlar } = JSON.parse(await oku("liste.json"));
      const yaz = (l = []) => l.map(metin => ({ metin, url: null, nadir: false }));
      // Kalp, radyo aralıksız açıkken en az bu kadar saat çaldıktan sonra ve çok düşük ihtimalle gelir.
      const enAz = Number(ayar.kalp_en_az_saat) >= 0 ? Number(ayar.kalp_en_az_saat) : 3;
      const olur = !acilis && saat >= enAz && Math.random() * sayi(ayar.kalp_kac_mesajda_bir, 200) < 1;
      if (nadirZorla || olur) {
        const kalp = sec(yaz(b["nadir"]));
        if (kalp) return { ...kalp, nadir: true };
      }
      const iki = n => String(n).padStart(2, "0");
      const bugun = yaz(b[`${iki(simdi.getDate())}-${iki(simdi.getMonth() + 1)}`]);
      if (acilis) return sec(bugun.length ? bugun : yaz(b["açılış"]));
      return sec([...bugun, ...yaz(b[vakit(simdi.getHours())]), ...yaz(b["her zaman"]),
        ...kayitlar.map(url => ({ metin: "Sana bir ses kaydı var.", url, nadir: false }))]);
    },

    // Sıradaki şarkıyı önceden getirir. Olmazsa sırası gelince yeniden denenir.
    hazirla(url) {
      const is = indir(url);
      hazir = { url, is };
      is.catch(() => { if (hazir?.is === is) hazir = null; });
    },

    // Şarkıyı belleğe alır. Böylece ileri sarma telefonda da bilgisayarda da aynı çalışır.
    async dosya(url) {
      const is = hazir?.url === url ? hazir.is : indir(url);
      hazir = null;
      const yeni = URL.createObjectURL(await is);
      if (onceki) setTimeout(URL.revokeObjectURL, 5000, onceki);
      return onceki = yeni;
    },
  };
})();
