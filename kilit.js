// Site sürümü: şarkılar ve mesajlar sunucuda şifreli durur, burada tarayıcının içinde çözülür.
// Dinleyen şifreyi ilk girişte yazar, tarayıcı sonra hatırlar. Büyük küçük harf, boşluk ve Türkçe harf farkı önemsizdir.
window.site = (() => {
  const asil = window.fetch.bind(window), SAKLA = "lumivela-fm-sifre", TANISTI = "lumivela-tanisti";
  const { master: MASTER, panel: PANEL, canli: CANLI } = document.currentScript.dataset;
  let anahtar, liste, ac, kisi = null, profilOku = null;
  const hazir = new Promise(r => { ac = r; });
  const temizle = s => s.toLocaleLowerCase("tr").replaceAll("ı", "i").normalize("NFD").replace(/[^a-z0-9]/g, "");
  // Bilerek yavaş: şifreyi deneyerek bulmayı zorlaştırır.
  const turet = async metin => {
    const ham = await crypto.subtle.importKey("raw", new TextEncoder().encode(temizle(metin)), "PBKDF2", false, ["deriveBits"]);
    return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode("lumivela-fm"), iterations: 1000000 }, ham, 512);
  };
  const coz = async (veri, k = anahtar) => crypto.subtle.decrypt({ name: "AES-GCM", iv: veri.slice(0, 12) }, k, veri.slice(12));

  const al = ham => crypto.subtle.importKey("raw", ham, "AES-GCM", false, ["encrypt", "decrypt"]);
  const json = b => JSON.parse(new TextDecoder().decode(b));
  // Şifrenin yarısı anahtar, yarısı profil dosyasının adı olur. Adından şifre çıkmaz.
  const profil = async metin => {
    const b = await turet(metin);
    return { ham: b.slice(0, 32), id: [...new Uint8Array(b.slice(32, 48))].map(x => x.toString(16).padStart(2, "0")).join("") };
  };
  profil.temizle = temizle;

  // Saklı şifreyi unutur, şifre ekranına döner. Başka hesapla girmek için.
  function cik() {
    try { localStorage.removeItem(SAKLA); } catch { /* yok */ }
    location.replace(location.pathname);
  }

  async function listeyiAc() {
    const c = await asil("veri/liste.bin", { cache: "no-cache" });
    if (!c.ok) throw new Error("Site dosyaları eksik");
    const veri = await c.arrayBuffer();
    try { liste = json(await coz(veri)); } catch { return false; }
    await profilOku?.().catch(() => {});   // Okunamazsa eldeki özel mesajlar kalır.
    // Firebase yavaşsa radyo onu beklemez, eklenenler sonraki tazelemede gelir.
    await Promise.race([ekleriOku(), new Promise(r => setTimeout(r, 3000))]);
    navigator.serviceWorker?.controller?.postMessage(Object.values(liste).map(x => x[0]));
    document.getElementById("kilit").hidden = true;
    ac();
    return true;
  }
  const icerikAnahtari = s => al(Uint8Array.from(atob(s), h => h.charCodeAt(0)));

  async function dene(metin) {
    const { ham, id } = await profil(metin), k = await al(ham), yol = `veri/profil/${id}.dat`;
    const c = await asil(yol, { cache: "no-cache" });
    if (!c.ok && c.status !== 404) throw new Error("Profil okunamadı");
    if (c.ok) {
      const p = json(await coz(await c.arrayBuffer(), k));
      anahtar = await icerikAnahtari(p.icerik);
      if (p.master) {
        kasa = p;
        await kisileriKur();
        if (!await listeyiAc()) throw new Error("İçerik açılmadı");
        masterHazirla({ kasaYolu: yol, kasaAnahtari: k });
        return true;   // Master şifresi cihazda saklanmaz.
      }
      kisi = await kisiYap({ ...p, id });
      kisiler = [kisi];
      // Yalnızca ona özel mesajlar ve notlar kendi dosyasındadır, başka kişinin şifresi açmaz.
      kisi.ozel = p.ozel || {};
      profilOku = async () => {
        const c = await asil(yol, { cache: "no-cache" });
        if (c.ok) kisi.ozel = json(await coz(await c.arrayBuffer(), k)).ozel || {};
      };
      // Şifreyi bu cihazda ilk kez yazan karşılanır. Karşılama yarıda kalırsa sonraki açılışta baştan başlar.
      try { if (!localStorage.getItem(SAKLA) && !localStorage.getItem(TANISTI)) localStorage.setItem(TANISTI, "0"); } catch { /* yok */ }
      if (!await listeyiAc()) throw new Error("İçerik açılmadı");
      if (CANLI) { izle(kisi); nabizBasla(); }
    } else {
      anahtar = k;   // Profilsiz hazırlanmış site: tek şifre içeriği doğrudan açar.
      if (!await listeyiAc()) return false;
    }
    try { localStorage.setItem(SAKLA, temizle(metin)); } catch { /* Gizli pencerede saklanmaz. */ }
    return true;
  }

  // Canlı bağlantı: Firebase'de her kişinin, adresi yalnızca anahtarından bulunabilen bir kanalı vardır.
  // Master'ın ve kişinin yazıları aynı kanalda, şifreli durur. Kişinin yazdıkları kimden: "kisi" taşır.
  const b64 = b => { let s = ""; b = new Uint8Array(b); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  const bayt = s => Uint8Array.from(atob(s), h => h.charCodeAt(0));
  const gizle = (nesne, k) => gizleHam(new TextEncoder().encode(JSON.stringify(nesne)), k);
  const gizleHam = async (veri, k) => {
    const iv = crypto.getRandomValues(new Uint8Array(12)), s = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, veri));
    const t = new Uint8Array(12 + s.length);
    t.set(iv); t.set(s, 12);
    return t;
  };
  async function kisiYap({ id, ad, mesaj }) {
    const kanal = async s => `${CANLI}/k/${[...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${s} ${mesaj}`)))].map(x => x.toString(16).padStart(2, "0")).join("")}`;
    return { id, ad, k: await icerikAnahtari(mesaj), kanal: await kanal("lumivela-kanal"), ek: await kanal("lumivela-ek"), burada: await kanal("lumivela-burada"), sesKanali: no => kanal("lumivela-ses " + no), ekler: [], yazilar: new Map(), okundu: {} };
  }
  const canliIste = (p, ...x) => kanalIste(p.kanal, ...x);
  async function kanalIste(kanal, yol, method = "GET", govde) {
    if (!CANLI) throw new Error("Canlı bağlantı henüz kurulmadı.");
    let c;
    try { c = await asil(kanal + yol + ".json", { method, cache: "no-store", body: govde && JSON.stringify(govde) }); }
    catch { throw new Error("Ulaşılamadı. İnternetini kontrol edip yeniden dene."); }
    if (!c.ok) throw new Error(`Canlı bağlantı kabul etmedi (${c.status}).`);
    return c.json();
  }

  // Bana gelen, henüz görmediğim yazılar. İki haftadan eskiler atlanır.
  let kasa = null, kisiler = [], bekleyen = [], caliyor = false, nabiz = 0;
  const EN_COK = 60;
  async function yaziGeldi(p, yol, veri) {
    const no = yol.slice(1), gelen = no ? { [no]: veri } : veri || {};
    if (!no) for (const n of [...p.yazilar.keys()]) if (!gelen[n]) gelen[n] = null;
    for (const [n, s] of Object.entries(gelen)) {
      if (n === "calan") {
        try { p.calan = s ? json(await coz(bayt(s).buffer, p.k)) : null; } catch { p.calan = null; }
        esBak(p).catch(() => {});
        continue;
      }
      if (!s) { p.yazilar.delete(n); bekleyen = bekleyen.filter(m => m.no !== n); continue; }
      if (p.yazilar.has(n)) continue;
      try { p.yazilar.set(n, { ...json(await coz(bayt(s).buffer, p.k)), no: n }); } catch { continue; /* Bozuk kayıt atlanır. */ }
      const m = p.yazilar.get(n), bana = !!kasa === (m.kimden === "kisi");
      if (bana && !p.okundu[n] && m.zaman > Date.now() - 14 * 864e5) bekleyen.push({ ...m, p });
    }
    bekleyen.sort((a, b) => a.zaman - b.zaman);
    p.yuklendi = true;
    window.yeniMesaj?.();
  }
  // Ekran kapalıyken bağlantı kapanır, açılınca yeniden kurulur: telefonun anteni boşuna uyanık kalmaz.
  document.addEventListener("visibilitychange", () => {
    for (const p of CANLI ? kisiler : []) {
      if (document.hidden) { p.tur = (p.tur || 0) + 1; p.akis?.close(); } else izle(p);
    }
  });
  async function izle(p) {
    const tur = p.tur = (p.tur || 0) + 1, bitti = () => p.kapandi || p.tur !== tur;
    p.akis?.close();
    if (document.hidden) return;   // Açılınca yeniden çağrılır.
    try { p.okundu = await canliIste(p, "/okundu") || {}; } catch { return bitti() || setTimeout(() => bitti() || izle(p), 15000); }
    let sira = Promise.resolve();
    if (bitti()) return;
    // Tarayıcı aynı adrese en çok altı açık bağlantı tutar. Kişi çoksa akış yerine sık sık sorulur.
    if (kisiler.length > 4) {
      const sor = async () => {
        if (bitti()) return;
        try { await yaziGeldi(p, "/", await canliIste(p, "/yazi")); } catch { /* Sonraki soruşta. */ }
        setTimeout(sor, 4000);
      };
      return sor();
    }
    const e = p.akis = new EventSource(p.kanal + "/yazi.json");
    e.addEventListener("put", o => { const { path, data } = JSON.parse(o.data); sira = sira.then(() => yaziGeldi(p, path, data)); });
    e.addEventListener("patch", o => { const { data } = JSON.parse(o.data); sira = sira.then(async () => { for (const n in data) await yaziGeldi(p, "/" + n, data[n]); }); });
    const yeniden = () => { e.close(); if (!bitti()) setTimeout(() => bitti() || izle(p), 20000); };
    e.addEventListener("cancel", yeniden);
    e.onerror = () => { if (e.readyState === EventSource.CLOSED) yeniden(); };
  }
  async function kisileriKur() {
    for (const p of kisiler) { p.kapandi = true; p.akis?.close(); }
    bekleyen = [];
    kisiler = await Promise.all(kasa.profiller.map(kisiYap));
    if (CANLI) kisiler.forEach(izle);
    if (nabizVar) { nabizAt(); ikimizBak(); }
    else if (CANLI) nabizBasla();
    if (liste) await ekleriOku();
  }
  async function yaziYolla(p, metin) {
    const eski = [...p.yazilar.values()].sort((a, b) => b.zaman - a.zaman).slice(EN_COK - 1);
    const m = { metin, zaman: Date.now(), ...(kasa ? {} : { kimden: "kisi" }) };
    const no = crypto.randomUUID();
    await canliIste(p, "/yazi", "PATCH", { [no]: b64(await gizle(m, p.k)), ...Object.fromEntries(eski.map(x => [x.no, null])) });
    p.yazilar.set(no, { ...m, no });
  }
  // Kişinin eklediği şarkılar ve notlar. Kendi "ek" kanalında şifreli kayıtlardır: tur "sarki", "not" ya da "sil".
  // Ses dosyası içerik anahtarıyla şifrelenir, kurallar uzun yazı kabul etmediği için ayrı bir kanala parça parça yazılır.
  const SES_ADRESI = /^\/veri\/muzik\/([0-9a-f]{32})\.(mp3|m4a|ogg|opus|wav|flac)$/, SES_DEPO = "lumivela-ek";
  const SES_TURU = { mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav", flac: "audio/flac" };
  const sesNo = url => SES_ADRESI.exec(url)?.[1];
  const ekYaz = async (p, kayitlar) => {
    const govde = {};
    for (const [no, e] of Object.entries(kayitlar)) govde[no] = e && b64(await gizle(e, p.k));
    await kanalIste(p.ek, "/yazi", "PATCH", govde);
  };
  async function ekleriOku() {
    if (CANLI) await Promise.all(kisiler.map(async p => {
      let gelen;
      try { gelen = await kanalIste(p.ek, "/yazi") || {}; } catch { return; /* Eldekiler kalır. */ }
      const l = [];
      for (const [no, s] of Object.entries(gelen)) try {
        const e = json(await coz(bayt(s).buffer, p.k));
        if (sesNo(e.url) || e.tur === "not" && typeof e.url === "string") l.push({ ...e, no });
      } catch { /* Bozuk kayıt atlanır. */ }
      p.ekler = l.sort((a, b) => a.zaman - b.zaman);
    }));
    if (kisi) supur(kisi).catch(() => {});
  }
  const silindi = s => kisiler.some(p => p.id === s.ekleyen && p.ekler.some(e => e.tur === "sil" && e.url === s.url));
  const bekleyenler = sarkilar => kisiler.flatMap(p => p.ekler.filter(e => e.tur === "sarki" && !sarkilar.some(s => s.url === e.url))
    .map(e => ({ ad: String(e.ad).slice(0, 250), url: e.url, mod: ["mutluluk", "huzur", "huzun", "sinir"].includes(e.mod) ? e.mod : "", parca: e.parca, ekleyen: p.id }))).filter(s => !silindi(s));
  const eklenenNotlar = url => kisiler.flatMap(p => p.ekler.filter(e => e.tur === "not" && e.url === url).map(e => ({ no: e.no, metin: String(e.metin).slice(0, 300), zaman: +e.zaman || 0, an: Number.isFinite(e.an) ? e.an : null, okundu: !!p.okunan?.has(e.no), benim: !!kasa === (e.kimden === "master"), p }))).sort((a, b) => a.zaman - b.zaman);
  // Şarkılar üzerinden notlaşma. Not kişinin kanalında durur, master'ınki kimden: "master" taşır.
  const notYolla = (p, url, metin, an) => ekYaz(p, { [crypto.randomUUID()]: { tur: "not", url, metin, zaman: Date.now(), ...(an == null ? {} : { an }), ...(kasa ? { kimden: "master" } : {}) } });
  // Sohbet oturumluktur. Biri radyoyu açtığında öteki orada değilse, önceki oturumda okunmuş notlar silinir. Okunmamış not okunana kadar, şarkının bir anına bırakılan not ise hep durur.
  async function sohbetTemizle() {
    const once = Date.now();
    await ekleriOku();
    await Promise.all(kisiler.map(async p => {
      try {
        const okundu = await kanalIste(p.ek, "/okundu") || {};
        p.okunan = new Set(Object.keys(okundu));
        await durumOku(p);
        if (durumMetni(p).acik) return;
        // İçeriği bilinmeyen kayda dokunulmaz, kalıcı bir not olabilir.
        const okunan = Object.entries(okundu).filter(([no, z]) => z < once && p.ekler.some(e => e.no === no && !Number.isFinite(e.an))).map(([no]) => no);
        if (!okunan.length) return;
        const bos = Object.fromEntries(okunan.map(no => [no, null]));
        await ekYaz(p, bos);
        await kanalIste(p.ek, "/okundu", "PATCH", bos);
      } catch { /* Bağlantı yoksa sonraki oturumda silinir. */ }
    }));
    await window.site?.sohbet?.oku();
    window.menuYenile?.();
  }
  const tumNotlar = () => kisiler.flatMap(p => p.ekler.filter(e => e.tur === "not" && e.kimden !== "master").map(e => ({ metin: String(e.metin).slice(0, 300), url: e.url, zaman: e.zaman, p }))).sort((a, b) => b.zaman - a.zaman);
  // Ona özel mesajlar herkesinkilere eklenir. Sırayla söylenen ilk giriş ise yazılmışsa yerine geçer.
  function ozelAnons(metin) {
    const ozel = kisi?.ozel?.anons || {};
    let atla = false;
    if (ozel["ilk giriş"]?.length) metin = metin.split(/\r?\n/).filter(s => {
      const b = /^\s*\[(.*)\]\s*$/.exec(s);
      if (b) atla = b[1].trim().toLocaleLowerCase("tr") === "ilk giriş";
      return !atla;
    }).join("\n");
    return metin + Object.entries(ozel).map(([b, l]) => `\n[${b}]\n${l.join("\n")}\n`).join("");
  }
  function birlestir({ sarkilar, ...x }) {
    return { ...x, sarkilar: [...sarkilar.filter(s => !silindi(s)), ...bekleyenler(sarkilar)].map(s => ({ ...s, notlar: [...s.notlar || [], ...kisi?.ozel?.notlar?.[s.url] || [], ...eklenenNotlar(s.url).filter(n => !n.benim && n.an == null).map(n => kasa ? `${n.p.ad}: ${n.metin}` : n.metin)] })) };
  }
  const sesDeposu = async () => { try { return await caches.open(SES_DEPO); } catch { return null; } };
  const sesSil = async (p, url) => {
    await kanalIste(await p.sesKanali(sesNo(url)), "", "DELETE");
    await (await sesDeposu())?.delete("ek/" + sesNo(url));
  };
  // Master'ın depoya taşıdığı şarkının Firebase'deki kopyası artık gereksizdir.
  async function supur(p) {
    for (const e of p.ekler) {
      if (e.tur === "sarki" && liste[e.url]) { await sesSil(p, e.url); await ekYaz(p, { [e.no]: null }); }
      if (e.tur === "sil" && !liste[e.url] && e.zaman < Date.now() - 864e5) await ekYaz(p, { [e.no]: null });
    }
  }
  async function sesOku({ url, parca, ekleyen }) {
    const depo = await sesDeposu(), ad = "ek/" + sesNo(url), eski = await depo?.match(ad);
    if (eski) return eski.arrayBuffer();
    const gelen = await kanalIste(await kisiler.find(p => p.id === ekleyen).sesKanali(sesNo(url)), "/yazi") || {}, sira = Object.keys(gelen).sort();
    if (sira.length !== parca) throw new Error("Şarkı dosyası eksik.");
    const veri = bayt(sira.map(n => gelen[n]).join("")).buffer;
    await depo?.put(ad, new Response(veri)).catch(() => {});
    return veri;
  }
  // Kaydı ve notlarını kaldırır. Master depodan kendi siler, kişi ise depodaki kopya için "sil" kaydı bırakır.
  async function ekSarkiSil(url) {
    for (const p of kisiler) {
      const l = p.ekler.filter(e => e.url === url);
      if (l.length || p === kisi) await ekYaz(p, { ...Object.fromEntries(l.map(e => [e.no, null])), ...(p === kisi ? { [crypto.randomUUID()]: { tur: "sil", url, zaman: Date.now() } } : {}) });
      if (l.some(e => e.tur === "sarki")) await sesSil(p, url).catch(() => {});
    }
    await ekleriOku();
  }
  const ek = {
    oku: ekleriOku, bekleyenler, silindi, notlar: eklenenNotlar, tumNotlar, notYolla, sesOku, sarkiSil: ekSarkiSil,
    async hepsiniSil(p) {
      for (const e of p.ekler) if (e.tur === "sarki") await sesSil(p, e.url).catch(() => {});
      await kanalIste(p.ek, "", "DELETE").catch(() => {});
      await kanalIste(p.burada, "", "DELETE").catch(() => {});
    },
  };

  // Kişinin bu cihazdaki ilk girişi mi? Master ve daha önce girmiş olanlar karşılanmaz.
  const ilkGiris = () => { try { return !!kisi && localStorage.getItem(TANISTI) === "0"; } catch { return false; } };
  const karsilandi = () => { try { localStorage.setItem(TANISTI, "1"); } catch { /* yok */ } };

  // Yönetim sayfası açıkken Rude'un altı görünmez, yazılar bekler.
  const mesgulEkran = () => document.body.classList.contains("master");
  function goruldu(m) {
    m.p.okundu[m.no] = Date.now();
    canliIste(m.p, "/okundu/" + m.no, "PUT", { ".sv": "timestamp" }).catch(() => {});
  }
  function siradakiMesaj() {
    const m = mesgulEkran() ? null : bekleyen.shift();
    if (!m) return null;
    if (m.p) goruldu(m);
    return { metin: kasa && m.p ? `${m.p.ad}: ${m.metin}` : m.metin, url: null, nadir: false, ozel: true };
  }

  // Burada olduğunu karşı tarafa bildirir. Kişi kendi kanalına, master her kişinin "burada" kanalına yazar.
  // Ekranı kapalı olan yalnızca müzik çalıyorsa burada sayılır.
  let nabizVar = false, gitti = false;
  function nabizAt(acik = !document.hidden || caliyor) {
    clearTimeout(nabiz);
    if (gitti) acik = false;   // Sayfa kapanırken gelen son olaylar "burada" yazmasın.
    const govde = JSON.stringify({ son: { ".sv": "timestamp" }, acik, caliyor: acik && caliyor });
    const t = Date.now();
    for (const p of kisiler) asil((kasa ? p.burada : p.kanal) + "/durum.json", { method: "PUT", keepalive: true, body: govde }).then(c => c.json()).then(d => saatKur(d.son, t)).catch(() => {});
    if (kasa && document.hidden && caliyor) calanOku();
    if (acik) nabiz = setTimeout(nabizAt, document.hidden ? 180000 : 60000);
  }
  // Çalan şarkının adı yazılar gibi şifreli gider, adı ayrılmış "calan" kaydında durur.
  // Birlikte dinleme için şarkının başladığı an da gider. Cihaz saatleri tutmayabilir, anlar sunucu saatiyle yazılır.
  let saatFarki = 0, saatPayi = Infinity, saatGeldi;
  const saat = Promise.race([new Promise(r => { saatGeldi = r; }), new Promise(r => setTimeout(r, 8000))]);
  function saatKur(sunucu, t) {
    const pay = Date.now() - t;
    if (!Number.isFinite(sunucu) || pay > saatPayi + 200) return;
    saatPayi = Math.min(pay, saatPayi);
    saatFarki = sunucu - t - pay / 2;
    saatGeldi();
  }
  let calanSon = null, calanSayaci = 0, izlenen = null, izlenenCalan = null;
  async function calaniYaz(s) {
    await saat;
    if (s !== calanSon) return;
    const { bas, ...x } = s;
    try { await canliIste(kisi, "/yazi/calan", "PUT", b64(await gizle({ ...x, bas: Math.round(bas + saatFarki), yazildi: Math.round(Date.now() + saatFarki) }, kisi.k))); }
    catch { if (s === calanSon) calanSayaci = setTimeout(calaniYaz, 5000, s); }
  }
  // Master çalan kişiyi izler. Kişinin hâlâ burada olduğuna bakılır, durumu henüz gelmediyse yeni şarkı kaydı yeter.
  const izlenir = p => !!p?.calan?.url && p.calan.cal && (durumMetni(p).acik && p.durum.caliyor || !(p.durum?.son >= p.calan.yazildi) && Date.now() + saatFarki - p.calan.yazildi < 20000);
  async function esBak(p) {
    if (!kasa) return;
    await saat;
    if (p && !izlenir(p)) await durumOku(p);
    if (!kisiler.includes(izlenen) || !izlenir(izlenen)) izlenen = kisiler.find(izlenir) || null;
    const c = izlenen?.calan || null;
    if (c === izlenenCalan) return;
    izlenenCalan = c;
    if (c && !liste?.[decodeURIComponent(c.url)] && !bekleyenler([]).some(s => s.url === c.url)) await tazele();
    window.esle?.(c && { url: c.url, sonra: c.sonra, sure: c.sure, bas: c.bas - saatFarki });
  }
  // Ekran kapalıyken akış da kapalıdır, çalan şarkı arada bir sorulur.
  const calanOku = () => Promise.all(kisiler.map(async p => { await durumOku(p); await yaziGeldi(p, "/calan", await canliIste(p, "/yazi/calan")); })).catch(() => {});
  let bakilan = "";
  function nabizBasla() {
    nabizVar = true;
    nabizAt();
    ikimizBak();
    hazir.then(sohbetTemizle);
    setInterval(ikimizBak, 15000);
    addEventListener("pagehide", () => { gitti = true; nabizAt(); });
    addEventListener("pageshow", o => { if (o.persisted) { gitti = false; nabizAt(); ikimizBak(); } });
    // Uygulama arka planda kapanmadan bekleyebilir. On dakikadan uzun ayrılık yeni oturum sayılır.
    let ayrildi = 0;
    document.addEventListener("visibilitychange", () => {
      nabizAt();
      ikimizBak();
      if (document.hidden) ayrildi = caliyor ? 0 : Date.now();
      else if (ayrildi && Date.now() - ayrildi > 600000) sohbetTemizle();
    });
    addEventListener("online", () => { nabizAt(); ikimizBak(); });
    addEventListener("offline", () => ikimizYaz(false, "Bağlantı yok"));
  }
  // Radyonun adı ikimiz de buradaysak mavi, birimiz bile yoksa kırmızıdır.
  let ikimizMetni = "";
  function ikimizYaz(ikisi, metin) {
    if (metin === ikimizMetni) return;
    ikimizMetni = metin;
    document.documentElement.dataset.ikimiz = ikisi ? "var" : "yok";
    window.menuYenile?.();
  }
  async function ikimizBak() {
    if (document.hidden) return;
    try { await Promise.all(kisiler.map(durumOku)); } catch { return ikimizYaz(false, "Bağlantı yok"); }
    await esBak().catch(() => {});
    const burada = kisiler.filter(p => durumMetni(p).acik), adlar = l => l.map(p => p.ad).join(", ");
    ikimizYaz(!!burada.length, kasa ? window.esli?.() && izlenen ? `${izlenen.ad} ile aynı şarkıyı dinliyorsun` : burada.length ? adlar(burada) + " şu an burada" : "Şu an yalnızca sen buradasın"
      : burada.length ? "Şu an ikiniz de buradasınız" : "Şu an yalnızca sen buradasın");
  }
  async function durumOku(p) {
    const d = await kanalIste(kasa ? p.kanal : p.burada, "/durum"), e = p.durum;
    // Saati yanlış cihazlarda da doğru olsun: yeni nabız geldiyse geldiği an esas alınır.
    p.durum = { ...d, gelis: !d ? 0 : e?.son && e.son !== d.son ? Date.now() : e?.son ? e.gelis : d.son };
  }
  const an = z => new Date(z).toLocaleString("tr", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  function durumMetni(p) {
    const d = p.durum, acik = d?.acik && Date.now() - d.gelis < (d.caliyor ? 240000 : 130000);
    return { acik: !!acik, metin: !d ? "" : !d.son ? "Henüz girmedi" : acik && d.caliyor ? "Şu an dinliyor" + (p.calan ? `: ${p.calan.ad}${p.calan.sanatci ? ", " + p.calan.sanatci : ""}` : "") : acik ? "Radyo açık, çalmıyor" : "Son görülme: " + an(d.son) };
  }

  const yukle = src => new Promise((tamam, olmadi) => document.head.append(Object.assign(document.createElement("script"), { src, onload: tamam, onerror: olmadi })));

  // Kişi ekleyip silinen, geçmişin durduğu sayfa. Yalnızca master'da, açılınca yüklenir.
  function masterHazirla(kasaBilgisi) {
    const d = document.getElementById("yonet");
    d.hidden = false;
    d.onclick = async () => {
      d.disabled = true;
      try {
        if (!window.panel) await yukle(PANEL);
        if (!window.masterAc) await yukle(MASTER);
        masterAc({ ...kasaBilgisi, kasa, kisiler: () => kisiler, degisti: async yeni => { const ayni = JSON.stringify(yeni.profiller) === JSON.stringify(kasa.profiller); kasa = yeni; if (!ayni) await kisileriKur(); }, canliIste, yaziYolla, durumOku, durumMetni, an, b64, bayt, gizle, gizleHam, turet: profil, coz, cik, ek, don: () => window.yeniMesaj?.() });
      } catch { goster("Yönetim sayfası açılmadı."); }
      d.disabled = false;
    };
    const goster = m => { document.getElementById("okuyucu").textContent = m; };
  }

  // Yanlış şifrede Rude kısa süre kızarır.
  function kizdir() {
    const k = document.getElementById("rude").getBoundingClientRect();
    rude.durt(k.x + k.width / 2, k.y + k.height / 2, .7, 1800);
  }

  async function basla() {
    const kutu = document.getElementById("kilit"), giris = document.getElementById("anahtar"), uyari = document.getElementById("kilit-uyari"), dugme = kutu.querySelector("button");
    let sakli = null;
    try { sakli = localStorage.getItem(SAKLA); } catch { /* yok */ }
    const goster = metin => { uyari.textContent = metin; kutu.hidden = false; giris.focus(); };
    kutu.onsubmit = async o => {
      o.preventDefault();
      if (dugme.disabled) return;
      if (!temizle(giris.value)) return goster("Önce şifreyi yaz.");
      dugme.disabled = true;
      dugme.textContent = "Açılıyor";
      try { if (!await dene(giris.value)) { goster("Şifre yanlış. Yeniden dene."); kizdir(); } }
      catch { goster("Radyoya ulaşılamadı. İnternetini kontrol edip yeniden dene."); }
      dugme.disabled = false;
      dugme.textContent = "Aç";
    };
    try {
      for (const a of [location.hash.slice(1), sakli]) if (a && await dene(a)) return;
      goster("");
    } catch { goster("Radyoya ulaşılamadı. İnternetini kontrol edip yeniden dene."); }
  }

  // Açık kalan sayfa yeni şarkıları ve notları kendiliğinden alır.
  async function tazele() {
    const hal = () => JSON.stringify([liste, kisi?.ozel, kisiler.map(p => p.ekler)]), eski = hal();
    try { if (!await listeyiAc() || hal() === eski) return false; } catch { return false; }
    window.listeYenilendi?.().catch(() => {});
    return true;
  }
  // Ekran kapalıyken bakmaz, açılınca bakar.
  let sonTaze = 0;
  const tazeBak = () => { if (!document.hidden && Date.now() - sonTaze > 110000) { sonTaze = Date.now(); tazele(); } };
  hazir.then(() => { sonTaze = Date.now(); setInterval(tazeBak, 120000); document.addEventListener("visibilitychange", tazeBak); });

  window.fetch = async (adres, ...x) => {
    if (typeof adres !== "string" || !adres.startsWith("/veri/")) return asil(adres, ...x);
    await hazir;
    const ham = adres.endsWith("?ham");   // Yönet sayfası yalnızca depodaki şarkıları ister.
    if (ham) adres = adres.slice(0, -4);
    const kayit = liste[decodeURIComponent(adres)];
    const eklenen = !kayit && bekleyenler([]).find(s => s.url === adres);
    if (eklenen) try { return new Response(await coz(await sesOku(eklenen)), { headers: { "content-type": SES_TURU[adres.split(".").pop()] } }); } catch { return new Response(null, { status: 404 }); }
    if (!kayit) return new Response(null, { status: 404 });
    let c = await asil("veri/" + kayit[0]);
    // Sayfa açıkken liste değiştiyse eski dosya kalkmış olabilir, yenisine bakılır.
    if (c.status === 404 && await tazele() && liste[decodeURIComponent(adres)]) c = await asil("veri/" + liste[decodeURIComponent(adres)][0]);
    if (!c.ok) return c;
    const acik = await coz(await c.arrayBuffer());
    // Rude herkese kendi adıyla seslenir.
    if (kisi && adres.endsWith("/ayarlar.json")) return new Response(JSON.stringify({ ...json(acik), dinleyici: kisi.ad }));
    if (kisi && adres.endsWith("/anonslar.txt")) return new Response(ozelAnons(new TextDecoder().decode(acik)));
    if (!ham && adres.endsWith("/liste.json")) return new Response(JSON.stringify(birlestir(json(acik))));
    return new Response(acik, { headers: { "content-type": kayit[1] } });
  };
  // Ses kayıtları doğrudan adresle çalınır, onları da önce çöz.
  const anons = cekirdek.anons;
  let kayitUrl = null;
  cekirdek.anons = async (...x) => {
    const a = siradakiMesaj() || await anons(...x);
    if (!a?.url) return a;
    if (kayitUrl) URL.revokeObjectURL(kayitUrl);
    kayitUrl = URL.createObjectURL(await (await fetch(a.url)).blob());
    return { ...a, url: kayitUrl };
  };
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  basla();
  return {
    bekleyen: () => mesgulEkran() ? 0 : bekleyen.length,
    ilkGiris, karsilandi, cik,
    sohbet: CANLI ? {
      get master() { return !!kasa; },
      ikimiz: () => ikimizMetni,
      kisiler: () => kisiler.map(p => ({ id: p.id, ad: p.ad })),
      notlar: url => eklenenNotlar(url).map(({ p, ...n }) => ({ ...n, kisi: { id: p.id, ad: p.ad } })),
      yolla: async (url, metin, id, an) => {
        const p = kisi || kisiler.find(x => x.id === id);
        if (!p) throw new Error("Önce Yönet'ten bir kişi ekle.");
        await notYolla(p, url, metin, an);
      },
      okundu: l => Promise.all(kisiler.map(async p => {
        const benimki = l.filter(n => n.kisi.id === p.id);
        if (benimki.length) await kanalIste(p.ek, "/okundu", "PATCH", Object.fromEntries(benimki.map(n => [n.no, Date.now()])));
      })),
      sil: n => ekYaz(kisiler.find(p => p.id === n.kisi.id), { [n.no]: null }),
      async oku() {
        const hal = () => JSON.stringify(kisiler.map(p => p.ekler)), eski = hal();
        await ekleriOku();
        if (hal() !== eski) await window.listeYenilendi?.();
      },
    } : null,
    yer({ yer, ...s }) {
      if (!kisi || !CANLI) return;
      const yeni = { ...s, bas: Date.now() - yer * 1000 }, e = calanSon;
      if (e && e.url === s.url && e.cal === s.cal && e.sonra === s.sonra && (!s.cal || Math.abs(e.bas - yeni.bas) < 300)) return;
      calanSon = yeni;
      clearTimeout(calanSayaci);
      calanSayaci = setTimeout(calaniYaz, 200, yeni);
    },
    durum(c, sarki) {
      // Ekran kapalıyken şarkı değişince kişinin çaldığına yeniden bakılır.
      if (kasa && CANLI && c && document.hidden && sarki.url !== bakilan) { bakilan = sarki.url; setTimeout(calanOku, 7000); }
      if (c === caliyor) return;
      caliyor = c;
      if (CANLI && nabizVar) nabizAt();
    },
  };
})();
