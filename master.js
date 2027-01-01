// Yönetim sayfası: master kişi (şifre) ve şarkı ekler, siler, şarkılara not yazar, kimin ne dinlediğini görür.
// Kişilerin eklediği şarkılar bu sayfa açılınca Firebase'den depoya taşınır.
// Kişiler ve şarkılar burada şifrelenip GitHub deposuna kaydedilir. Yazılar ve durum Firebase üzerinden gelir.
window.masterAc = ({ kasa, kasaYolu, kasaAnahtari, kisiler, degisti, canliIste, yaziYolla, durumOku, durumMetni, an, b64, bayt, gizle, gizleHam, turet, coz, cik, don, ek }) => {
  const { rastgele, oge, dugme, silDugmesi, alanlar, kimeSec, DUYGULAR, TUR, secici, calinir } = panel;
  const DEPO = `https://api.github.com/repos/${location.hostname.split(".")[0]}/${location.pathname.split("/")[1]}`;
  const SAKLA = "lumivela-fm-github";
  const json = b => JSON.parse(new TextDecoder().decode(b));
  const al = ham => crypto.subtle.importKey("raw", ham, "AES-GCM", false, ["encrypt", "decrypt"]);
  let jeton = "";

  async function api(yol, secenek = {}) {
    let c;
    try {
      c = await fetch(DEPO + yol, { cache: "no-store", ...secenek, headers: { authorization: "Bearer " + jeton, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", ...secenek.headers } });
    } catch { throw new Error("GitHub'a ulaşılamadı. İnternetini kontrol et."); }
    if (c.ok) return c;
    const h = new Error(c.status === 401 ? "GitHub anahtarı geçersiz ya da süresi dolmuş. Aşağıdan yenisini gir."
      : c.status === 403 ? "Anahtarın bu depoya yazma izni yok. Contents iznini Read and write yap."
      : c.status === 404 ? "Anahtar bu depoyu göremiyor. Oluştururken Lumivela-Fm deposunu seç." : `GitHub kabul etmedi (${c.status}).`);
    h.kod = c.status;
    throw h;
  }
  const yolla = (yol, govde, method = "POST") => api(yol, { method, body: JSON.stringify(govde) }).then(c => c.json());

  // Kişiye özel mesajlar (ozel) onun kendi dosyasına, onun şifresiyle yazılır.
  const kisiAnahtari = new Map();
  async function profilYaz(p, icerik) {
    if (!kisiAnahtari.has(p.id)) kisiAnahtari.set(p.id, await al((await turet(p.sifre)).ham));
    return gizle({ ad: p.ad, icerik, mesaj: p.mesaj, ...(p.ozel ? { ozel: p.ozel } : {}) }, kisiAnahtari.get(p.id));
  }
  const ozelBul = (k, id) => {
    const p = k.profiller.find(x => x.id === id);
    if (!p) throw new Error("Bu kişi silinmiş. Sayfayı yenile.");
    p.ozel ||= {};
    p.ozel.anons ||= {};
    p.ozel.notlar ||= {};
    return p.ozel;
  };
  const ozelNotYaz = (k, url, ozel) => {
    for (const [id, l] of Object.entries(ozel)) {
      if (!l.length && !k.profiller.find(p => p.id === id)?.ozel?.notlar?.[url]) continue;
      const o = ozelBul(k, id);
      if (l.length) o.notlar[url] = l; else delete o.notlar[url];
    }
  };

  // Depodaki en son hali okur, değişikliği tek seferde kaydeder. Araya başka kayıt girerse baştan dener.
  async function kaydet(aciklama, degistir) {
    for (let deneme = 0; ; deneme++) {
      const bas = (await (await api("/git/ref/heads/main")).json()).object.sha;
      const oku = async (yol, k) => {
        try { return json(await coz(await (await api(`/contents/${yol}?ref=${bas}`, { headers: { accept: "application/vnd.github.raw+json" } })).arrayBuffer(), k)); }
        catch (h) { if (h.kod === 404) return null; throw h; }
      };
      const yeni = await oku(kasaYolu, kasaAnahtari);
      if (!yeni) throw new Error("Master kaydı depoda bulunamadı.");
      const ozelHali = new Map(yeni.profiller.map(p => [p.id, JSON.stringify(p.ozel)]));
      const dosyalar = await degistir(yeni, oku);
      for (const p of yeni.profiller) if (ozelHali.has(p.id) && ozelHali.get(p.id) !== JSON.stringify(p.ozel)) dosyalar[`veri/profil/${p.id}.dat`] = await profilYaz(p, yeni.icerik);
      dosyalar[kasaYolu] = await gizle(yeni, kasaAnahtari);
      const agac = [];
      for (const [path, veri] of Object.entries(dosyalar)) {
        agac.push({ path, mode: "100644", type: "blob", sha: veri?.sha || veri && (await yolla("/git/blobs", { content: b64(veri), encoding: "base64" })).sha });
      }
      const taban = (await (await api("/git/commits/" + bas)).json()).tree.sha;
      const tree = (await yolla("/git/trees", { base_tree: taban, tree: agac })).sha;
      const sha = (await yolla("/git/commits", { message: aciklama, tree, parents: [bas] })).sha;
      try { await yolla("/git/refs/heads/main", { sha }, "PATCH"); }
      catch (h) { if ((h.kod === 422 || h.kod === 409) && deneme < 3) continue; throw h; }
      kasa = yeni;
      yayiniIzle(dosyalar[kasaYolu]);
      await degisti(yeni);
      return;
    }
  }

  // Kayıt depoya hemen girer, siteye GitHub'ın yayınıyla geçer. Her kayıtta yeniden şifrelenen master kaydı sitede görününce yayın çıkmıştır.
  let izNo = 0;
  async function yayiniIzle(beklenen) {
    const no = ++izNo, bas = Date.now(), yaz = (m, sinif) => { const e = document.getElementById("m-yayin"); if (e) { e.hidden = !m; e.className = sinif; e.textContent = m; } };
    const ayni = b => b.length === beklenen.length && b.every((x, i) => x === beklenen[i]);
    while (no === izNo) {
      if (Date.now() - bas > 3600000) return yaz("Kaydın depoda ama site bir saattir güncellenmedi. GitHub'da bir aksama olabilir.", "gec");
      yaz(Date.now() - bas > 300000 ? "GitHub yayını geciktiriyor. Kaydın güvende. Beklerken yeni kayıt yaparsan yayın baştan başlar." : "Yayına çıkıyor. Bitmeden yeni kayıt yaparsan yayın baştan başlar.", "bekle");
      await new Promise(r => setTimeout(r, Date.now() - bas > 300000 ? 30000 : 8000));
      if (no !== izNo) return;
      try {
        const c = await fetch(`${kasaYolu}?${Date.now()}`, { cache: "no-store" });
        if (c.ok && ayni(new Uint8Array(await c.arrayBuffer())) && no === izNo) {
          yaz("Yayında. Son kaydın sitede.", "oldu");
          setTimeout(() => { if (no === izNo) yaz("", ""); }, 12000);
          return;
        }
      } catch { /* Bağlantı gelince yeniden bakılır. */ }
    }
  }

  // Şarkının özgün, zamanlı sözlerini açık söz arşivi LRCLIB'den alır. Arşive yalnızca sanatçı ve şarkı adı gider.
  // Süresi tutmayan kayıt başka bir sürüm ya da başka bir şarkıdır, alınmaz. Bulunamazsa "".
  async function sozBul(ad, sure) {
    const sade = s => (s || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const i = ad.indexOf(" - "), sanatci = i < 0 ? "" : ad.slice(0, i), sarki = ad.slice(i < 0 ? 0 : i + 3), kisa = sarki.replace(/\s*[([][^)\]]*[)\]]/g, "").trim() || sarki;
    if (!sanatci && !sure) return "";
    const benzer = k => { const x = sade(k.artistName), y = sade(sanatci); return !y || x.includes(y) || y.includes(x) || x.split(" ").some(w => w.length > 3 && y.includes(w)); };
    const uzak = k => sure ? Math.abs(k.duration - sure) : sade(k.trackName) === sade(kisa) ? 0 : 2;
    for (const a of new Set([kisa, sarki])) {
      const c = await fetch("https://lrclib.net/api/search?" + new URLSearchParams({ track_name: a, ...(sanatci ? { artist_name: sanatci } : {}) }), { signal: AbortSignal.timeout(12000), credentials: "omit" });
      if (!c.ok) throw new Error("Söz arşivi açılmadı");
      const k = (await c.json()).filter(k => k.syncedLyrics && !k.instrumental && benzer(k) && uzak(k) <= 3).sort((a, b) => uzak(a) - uzak(b))[0];
      if (k) return k.syncedLyrics;
    }
    return "";
  }
  // Yeni eklenen ya da adı düzelen şarkının sözü kayıt sırasında kendiliğinden gelir. Arşive ulaşılamazsa sonraki kayıtta yeniden denenir.
  const sozleriBul = l => Promise.all(l.filter(s => s.sozAd !== s.ad).slice(0, 12).map(async s => {
    try {
      const soz = await sozBul(s.ad, s.sure);
      s.sozAd = s.ad;
      if (soz || s.soz === undefined) s.soz = soz;
    } catch { /* Söz gelmese de şarkı kaydedilir. */ }
  }));

  // Şarkı listesini depodaki son halinden okuyup değiştirir. is(): { veri, liste, dosyalar, kasa } üzerinde çalışır.
  let sarkilar = [];
  const sarkiKaydet = is => kaydet("Şarkılar güncellendi", async (yeni, oku) => {
    const K = await al(bayt(yeni.icerik)), liste = await oku("veri/liste.bin", K), eski = "veri/" + liste?.["/veri/liste.json"]?.[0];
    const veri = liste && await oku(eski, K);
    if (!veri) throw new Error("Şarkı listesi depoda bulunamadı.");
    const dosyalar = { [eski]: null }, ad = rastgele() + ".bin";
    is({ veri, liste, dosyalar, kasa: yeni });
    await sozleriBul(veri.sarkilar);
    liste["/veri/liste.json"] = [ad, "application/json"];
    dosyalar["veri/" + ad] = await gizle(veri, K);
    dosyalar["veri/liste.bin"] = await gizle(liste, K);
    sarkilar = veri.sarkilar;
    return dosyalar;
  });

  const kutu = document.createElement("section");
  kutu.id = "master";
  kutu.innerHTML = `
  <div class="ust"><h1>Yönet</h1><div class="dugmeler"><button id="m-dinle">Radyoya dön</button><button id="m-cik">Çıkış</button></div></div>
  <p id="m-yayin" role="status" hidden></p>
  <section id="m-bagla" hidden><h2>GitHub'a bağla</h2>
    <p>Şarkı ve kişi eklemek ya da silmek için bir kez GitHub anahtarı gerekir.</p>
    <ol><li><a href="https://github.com/settings/personal-access-tokens/new?name=Lumivela+FM&target_name=${location.hostname.split(".")[0]}&expires_in=365&contents=write" target="_blank" rel="noreferrer">GitHub'da anahtar sayfasını aç</a>. Ad, süre ve izin dolu gelir.</li>
    <li>Repository access: <b>Only select repositories</b>, sonra <b>${location.pathname.split("/")[1]}</b>.</li>
    <li>Permissions altında <b>Contents: Read and write</b> yazdığına bak.</li>
    <li>En alttan <b>Generate token</b> de, çıkan anahtarı buraya yapıştır.</li></ol>
    <form id="m-anahtar"><label>GitHub anahtarı<input type="password" autocomplete="off" required></label><button class="ana">Bağla</button></form>
    <p class="durum" id="m-bagla-durum" role="status"></p></section>
  <section><h2>Gelen notlar</h2><ul id="m-gelen"></ul><p class="durum" id="m-gelen-durum"></p></section>
  <section id="m-yaz-alan"><h2>Yazı yolla</h2><form id="m-yaz">
    <label for="m-kime">Kime</label><select id="m-kime"></select>
    <label for="m-metin">Yazı</label><textarea id="m-metin" rows="4" maxlength="300" required></textarea>
    <button class="ana">Yolla</button></form><p class="durum" id="m-yolla-durum" role="status"></p></section>
  <section><h2>Kişiler</h2><ul id="m-kisiler"></ul><p class="durum" id="m-kisi-durum" role="status"></p></section>
  <section><h2>Şarkılar</h2><ul id="m-sarkilar"></ul><p class="durum" id="m-sarki-durum" role="status"></p></section>
  <section><h2>Şarkı ekle</h2><form id="m-sarki-ekle">
    <label>Ses dosyası (MP3, en çok 25 MB, birden çok seçebilirsin)<input type="file" id="m-dosya" multiple accept=".mp3,.m4a,.ogg,.opus,.wav,.flac,audio/*"></label>
    <ul id="m-secilen"></ul><button class="ana" id="m-sarki-yolla" hidden>Ekle</button></form><p class="durum" id="m-dosya-durum" role="status"></p></section>
  <section><h2>Rude'un mesajları</h2><form id="m-mesaj">
    <label id="m-mesaj-kime">Kime özel?</label>
    <label>Ne zaman söylesin?<select id="m-bolum"></select></label>
    <label id="m-gun-alan" hidden>Gün<input type="date" id="m-gun"></label>
    <label><span id="m-mesaj-ad"></span><textarea id="m-mesajlar" rows="8" maxlength="8000"></textarea></label>
    <button class="ana">Kaydet</button></form><p class="durum" id="m-mesaj-durum" role="status"></p></section>
  <section><h2>Kişi ekle</h2>
    <form id="m-ekle"><label>Ad<input id="m-ad" maxlength="40" autocomplete="off" required></label>
    <label>Şifre<input id="m-sifre" autocomplete="off" autocapitalize="none" spellcheck="false" required></label><button class="ana">Ekle</button></form>
    <p class="durum" id="m-ekle-durum" role="status"></p></section>`;
  document.body.append(kutu);
  document.body.classList.add("master");
  const $ = i => document.getElementById(i);

  // Tahmini zor ama söylemesi kolay: dört uydurma sözcük.
  const uret = () => [0, 1, 2, 3].map(() => [...crypto.getRandomValues(new Uint8Array(4))].map((n, i) => i % 2 ? "aeiou"[n % 5] : "bdfgklmnprstvyzh"[n % 16]).join("")).join(" ");
  let mesgul = false;
  async function yap(durum, bekleme, tamam, is) {
    if (mesgul) return false;
    if (!jeton) { $("m-bagla").hidden = false; $(durum).textContent = "Önce yukarıdan GitHub'a bağlan."; $("m-bagla").scrollIntoView({ block: "start" }); return false; }
    mesgul = true;
    $(durum).textContent = bekleme;
    try { await is(); $(durum).textContent = tamam; return true; }
    catch (h) { $(durum).textContent = h.message; if (h.kod) $("m-bagla").hidden = false; return false; }
    finally { mesgul = false; ciz(); }
  }

  function ciz() {
    const kime = $("m-kime").value;
    $("m-kime").replaceChildren(new Option("Herkes", ""), ...kisiler().map(p => new Option(p.ad, p.id)));
    if (kisiler().some(p => p.id === kime)) $("m-kime").value = kime;
    $("m-kisiler").replaceChildren(...kisiler().map(kanal => { const p = kasa.profiller.find(x => x.id === kanal.id); return oge(p.ad, "Şifre: " + p.sifre,
      dugme("Kopyala", p.ad + " şifresini kopyala", async d => { try { await navigator.clipboard.writeText(p.sifre); d.textContent = "Kopyalandı"; } catch { d.textContent = "Olmadı"; } }),
      silDugmesi(p.ad + " kişisini sil", () => yap("m-kisi-durum", "Siliniyor", p.ad + " silindi. Şifresi 1-2 dakika içinde kapanır.", () => kaydet("Kişiler güncellendi", yeni => {
        yeni.profiller = yeni.profiller.filter(x => x.id !== p.id);
        return { [`veri/profil/${p.id}.dat`]: null };
      }).then(() => Promise.all([canliIste(kanal, "", "DELETE").catch(() => {}), ek.hepsiniSil(kanal)]))))); }));
    // Mesajların kime özel olduğu. Seçim ve yazılmakta olan metin korunur.
    const mk = $("m-mesaj-kime"), eskiKime = mk.querySelector("select")?.value || "", yeniKime = kimeSec(kisiler());
    if (mk.querySelectorAll("option").length !== yeniKime.options.length) {
      mk.querySelector("select")?.remove();
      mk.append(yeniKime);
      if (kisiler().some(p => p.id === eskiKime)) yeniKime.value = eskiKime;
      yeniKime.onchange = () => { if (mesajlar) bolumleriCiz(); };
    }
    // Kişinin durumu adının altında, ayrı satırda.
    kisiler().forEach((p, i) => {
      const d = document.createElement("p");
      d.id = "m-d-" + p.id;
      d.className = "aktif";
      $("m-kisiler").children[i].firstChild.append(d);
    });
    durumlariCiz();
  }

  async function durumBak() {
    if (document.hidden || !kutu.isConnected) return;
    if (++bakisNo % 6 === 0) ek.oku().then(gelenleriCiz).catch(() => {});
    try {
      await Promise.all(kisiler().map(durumOku));
      if (canliHata) { canliHata = false; $("m-kisi-durum").textContent = ""; }
    } catch (h) { canliHata = true; $("m-kisi-durum").textContent = h.message; }
    durumlariCiz();
  }
  let canliHata = false, bakisNo = 0, gelenHal = "";
  // Kişilerin şarkılara yazdığı notlar, en yenisi üstte.
  function gelenleriCiz() {
    const l = ek.tumNotlar(), hepsi = [...sarkilar, ...ek.bekleyenler(sarkilar)], hal = JSON.stringify([l.map(n => [n.metin, n.zaman]), hepsi.length]);
    // Yanıt yazılırken liste altından kaymaz.
    if (hal === gelenHal || $("m-gelen").querySelector("form:not([hidden])")) return;
    gelenHal = hal;
    $("m-gelen-durum").textContent = l.length ? "" : "Henüz not yok. Kişiler bir şarkıya not yazınca burada görünür.";
    $("m-gelen").replaceChildren(...l.map(n => {
      const form = document.createElement("form"), alan = document.createElement("label"), yanit = Object.assign(document.createElement("textarea"), { rows: 2, maxLength: 300, required: true }), yolla = Object.assign(document.createElement("button"), { textContent: "Yolla", className: "ana" });
      form.hidden = true;
      alan.append(`${n.p.ad} için yanıtın. Bu şarkının notlarında görünür, şarkı başlayınca Rude söyler.`, yanit);
      form.append(alan, yolla);
      form.onsubmit = async o => {
        o.preventDefault();
        const metin = yanit.value.replace(/\s+/g, " ").trim(), durum = $("m-gelen-durum");
        if (!metin || yolla.disabled) return;
        yolla.disabled = true;
        durum.textContent = "Yollanıyor";
        try { await ek.notYolla(n.p, n.url, metin); yanit.value = ""; ac.click(); durum.textContent = "Yanıtın yollandı."; ek.oku().catch(() => {}); }
        catch (h) { durum.textContent = h.message; }
        yolla.disabled = false;
      };
      const ac = dugme("Yanıtla", `${n.p.ad} kişisinin notunu yanıtla: ${n.metin}`, d => { form.hidden = !form.hidden; d.textContent = form.hidden ? "Yanıtla" : "Kapat"; if (!form.hidden) yanit.focus(); });
      const li = oge(n.metin, `${n.p.ad}, ${an(n.zaman)}`, ac);
      li.append(form);
      li.firstChild.append(Object.assign(document.createElement("p"), { textContent: "Şarkı: " + (hepsi.find(s => s.url === n.url)?.ad || "silinmiş") }));
      return li;
    }));
  }
  function durumlariCiz() {
    for (const p of kisiler()) {
      const e = $("m-d-" + p.id), d = durumMetni(p);
      if (!e) continue;
      e.textContent = d.metin;
      e.classList.toggle("acik", d.acik);
    }
  }
  function sarkilariCiz() {
    const bekleyen = ek.bekleyenler(sarkilar), ozelNotlar = url => Object.fromEntries(kasa.profiller.map(p => [p.id, p.ozel?.notlar?.[url] || []]));
    gelenleriCiz();
    $("m-sarkilar").replaceChildren(...[...sarkilar, ...bekleyen].map(s => {
      const i = s.ad.indexOf(" - "), form = document.createElement("form"), a = alanlar(s.ad, s.notlar || [], s.zambak, s.mod, s.evren, kisiler(), ozelNotlar(s.url), s.takanaka), tamam = Object.assign(document.createElement("button"), { textContent: "Kaydet", className: "ana" });
      form.hidden = true;
      form.append(...a.dugumler, tamam);
      form.onsubmit = o => {
        o.preventDefault();
        const y = a.oku();
        if (y.bos) { $("m-sarki-durum").textContent = "Şarkının adı boş kalamaz."; return; }
        sarkiIsi("Kaydediliyor", "Kaydedildi. Yayına çıkınca radyoya geçer.", ({ veri, kasa: k }) => {
          const h = veri.sarkilar.find(x => x.url === s.url);
          if (!h) throw new Error("Bu şarkı silinmiş. Sayfayı yenile.");
          h.ad = y.ad; h.notlar = y.notlar; h.zambak = y.zambak; h.takanaka = y.takanaka; h.mod = y.mod; h.evren = y.evren;
          ozelNotYaz(k, s.url, y.ozel);
        });
      };
      const kisi = kisiler().find(p => p.id === s.ekleyen);
      const li = oge(i < 0 ? s.ad : s.ad.slice(i + 3), i < 0 ? "" : s.ad.slice(0, i),
        ...(bekleyen.includes(s) ? [] : [dugme("Düzenle", s.ad + " adını, duygusunu ve notlarını düzenle", d => { form.hidden = !form.hidden; d.textContent = form.hidden ? "Düzenle" : "Kapat"; if (!form.hidden) form.querySelector("textarea").focus(); })]),
        silDugmesi(s.ad + " şarkısını sil", async () => {
          if (!bekleyen.includes(s) && !await sarkiIsi("Siliniyor", "Şarkı silindi.", x => cikar(x, s.url))) return;
          try { await ek.sarkiSil(s.url); $("m-sarki-durum").textContent = "Şarkı silindi."; }
          catch (h) { $("m-sarki-durum").textContent = h.message; }
          sarkilariCiz();
        }));
      if (kisi) li.firstChild.append(Object.assign(document.createElement("p"), { textContent: `${kisi.ad} ekledi` + (bekleyen.includes(s) ? ", kalıcı kayıt bekliyor" : "") }));
      li.firstChild.append(Object.assign(document.createElement("p"), { textContent: "Duygusu: " + (DUYGULAR.find(x => x[0] === (s.mod || "")) || DUYGULAR[0])[1] }));
      for (const n of s.notlar || []) li.firstChild.append(Object.assign(document.createElement("p"), { textContent: `Rude: ${n}` }));
      for (const p of kasa.profiller) for (const n of p.ozel?.notlar?.[s.url] || []) li.firstChild.append(Object.assign(document.createElement("p"), { textContent: `Rude, yalnızca ${p.ad}: ${n}` }));
      for (const n of ek.notlar(s.url)) {
        const p = Object.assign(document.createElement("p"), { textContent: `${n.benim ? `Sen, ${n.p.ad} için` : n.p.ad}: ${n.metin}` });
        li.firstChild.append(p);
      }
      if (s.zambak) li.firstChild.append(Object.assign(document.createElement("p"), { textContent: "Zambak açar" }));
      if (s.takanaka) li.firstChild.append(Object.assign(document.createElement("p"), { textContent: "Takanaka'nın pandası" }));
      if (s.soz && !s.zambak && !s.takanaka && !s.evren) li.firstChild.append(Object.assign(document.createElement("p"), { textContent: "Sözleri sayfaya çizilir" }));
      if (s.evren) li.firstChild.append(Object.assign(document.createElement("p"), { textContent: "İkimizin şarkısı" }));
      li.append(form);
      return li;
    }));
  }
  const sarkiIsi = async (bekleme, tamam, is) => { const oldu = await yap("m-sarki-durum", bekleme, tamam, () => sarkiKaydet(is)); if (oldu) sarkilariCiz(); return oldu; };
  function cikar({ veri, liste, dosyalar, kasa: k }, url) {
    for (const p of k.profiller) if (p.ozel?.notlar) delete p.ozel.notlar[url];
    veri.sarkilar = veri.sarkilar.filter(x => x.url !== url);
    const dosya = liste[url]?.[0];
    delete liste[url];
    if (dosya && !Object.values(liste).some(x => x[0] === dosya)) dosyalar["veri/" + dosya] = null;
  }

  // Kişilerin eklediklerini depoya taşır, sildiklerini depodan kaldırır. Firebase'deki kopyayı, site güncellenince kişinin kendi sayfası siler.
  async function tasi() {
    const yeni = ek.bekleyenler(sarkilar), silinen = sarkilar.filter(s => ek.silindi(s)).map(s => s.url);
    if (!jeton || mesgul || !yeni.length && !silinen.length) return;
    await yap("m-sarki-durum", "Kişilerin eklediği şarkılar kalıcı kaydediliyor. Sayfayı kapatma.", "Kişilerin eklediği şarkılar kalıcı kaydedildi.", async () => {
      const K = await al(bayt(kasa.icerik));
      for (const s of yeni) {
        const veri = await ek.sesOku(s);
        const sure = await calinir(new Blob([await coz(veri, K)], { type: TUR[s.url.split(".").pop()] }));   // Bozuk dosya depoya girmesin.
        s.sure = +sure > 1 ? sure : 0;
        s.sha = (await yolla("/git/blobs", { content: b64(veri), encoding: "base64" })).sha;
      }
      await sarkiKaydet(x => {
        for (const url of silinen) cikar(x, url);
        for (const { ad, url, ekleyen, mod, sha, sure } of yeni) {
          if (x.veri.sarkilar.some(s => s.url === url)) continue;
          const [no, uz] = url.split("/").pop().split(".");
          x.veri.sarkilar.push({ ad, url, notlar: [], zambak: false, mod, ekleyen, sure });
          x.liste[url] = [no + ".bin", TUR[uz]];
          x.dosyalar[`veri/${no}.bin`] = { sha };
        }
      });
    });
    sarkilariCiz();
  }
  async function sarkilariOku() {
    try {
      await ek.oku();
      // Site 1-2 dakika geriden gelir, bağlıyken doğrudan depoya bakılır.
      if (jeton) {
        const K = await al(bayt(kasa.icerik)), oku = async yol => json(await coz(await (await api("/contents/" + yol + "?ref=main", { headers: { accept: "application/vnd.github.raw+json" } })).arrayBuffer(), K));
        sarkilar = (await oku("veri/" + (await oku("veri/liste.bin"))["/veri/liste.json"][0])).sarkilar;
      } else sarkilar = (await (await fetch("/veri/liste.json?ham")).json()).sarkilar;
      sarkilariCiz();
      await tasi();
    } catch (h) { $("m-sarki-durum").textContent = "Şarkılar okunamadı. " + h.message; if (h.kod) $("m-bagla").hidden = false; }
  }

  // Yeni şarkılar: seçilince denenir, adları düzeltilebilir, sonra şifrelenip tek kayıtta eklenir.
  const secim = secici({ dosya: $("m-dosya"), liste: $("m-secilen"), yolla: $("m-sarki-yolla"), durum: $("m-dosya-durum"), kisiler });
  $("m-sarki-ekle").onsubmit = async o => {
    o.preventDefault();
    if (!secim.secilen().length || mesgul) return;
    const eklenen = secim.secilen().map(s => ({ ...s, ...s.alan.oku() })), durum = $("m-dosya-durum");
    if (eklenen.some(s => s.bos)) { durum.textContent = "Şarkının adı boş kalamaz."; return; }
    const adlar = [...sarkilar, ...ek.bekleyenler(sarkilar), ...eklenen].map(s => s.ad), ayni = adlar.find((a, i) => adlar.indexOf(a) !== i);
    if (ayni) { durum.textContent = `"${ayni}" zaten var. Adını değiştir ya da çıkar.`; return; }
    $("m-sarki-yolla").disabled = true;
    if (await yap("m-dosya-durum", "Yükleniyor", eklenen.length > 1 ? "Şarkılar eklendi. Yayına çıkınca radyoya geçer." : "Şarkı eklendi. Yayına çıkınca radyoya geçer.", async () => {
      const K = await al(bayt(kasa.icerik));
      for (const [i, s] of eklenen.entries()) {
        durum.textContent = `Yükleniyor: ${i + 1} / ${eklenen.length}. Sayfayı kapatma.`;
        s.sha = (await yolla("/git/blobs", { content: b64(await gizleHam(await s.dosya.arrayBuffer(), K)), encoding: "base64" })).sha;
      }
      await sarkiKaydet(({ veri, liste, dosyalar, kasa: k }) => {
        for (const s of eklenen) {
          const no = rastgele(), url = `/veri/muzik/${no}.${s.uz}`;
          veri.sarkilar.push({ ad: s.ad, url, notlar: s.notlar, zambak: s.zambak, takanaka: s.takanaka, evren: s.evren, mod: s.mod, sure: s.sure });
          ozelNotYaz(k, url, s.ozel);
          liste[url] = [no + ".bin", TUR[s.uz]];
          dosyalar[`veri/${no}.bin`] = { sha: s.sha };
        }
      });
    })) { secim.bosalt(); sarkilariCiz(); }
    $("m-sarki-yolla").disabled = false;
  };

  // Mesaj dosyası: [başlık] altında satır satır mesajlar. Özel günlerin başlığı gün-aydır: [14-02].
  const BOLUMLER = [["her zaman", "Her zaman"], ["kalıplar", "Kalıplar, Rude kendi kurar"], ["mutluluk", "Mutluluk şarkısı çalarken"], ["huzur", "Huzur şarkısı çalarken"], ["hüzün", "Hüzün şarkısı çalarken"], ["sinir", "Sinir şarkısı çalarken"], ["ilk giriş", "İlk giriş, bir kez"], ["açılış", "Radyo açılınca"], ["sabah", "Sabah"], ["gündüz", "Gündüz"], ["akşam", "Akşam"], ["gece", "Gece"], ["iyi geceler", "Uyku modunda, kapanmadan önce"], ["nadir", "Nadir kalp"]];
  const GUN = /^\d\d-\d\d$/, gunAdi = g => new Date(2024, g.slice(3) - 1, +g.slice(0, 2)).toLocaleDateString("tr", { day: "numeric", month: "long" });
  let mesajlar = null;
  function mesajOku(metin) {
    const bas = [], b = new Map();
    let ad = null;
    for (const s of metin.replace(/^\uFEFF/, "").split(/\r?\n/).map(x => x.trim())) {
      if (s.startsWith("[") && s.endsWith("]")) { ad = s.slice(1, -1).trim().toLocaleLowerCase("tr"); if (!b.has(ad)) b.set(ad, []); }
      else if (ad === null && s.startsWith("#")) bas.push(s);
      else if (s && !s.startsWith("#")) { ad ??= "her zaman"; if (!b.has(ad)) b.set(ad, []); b.get(ad).push(s); }
    }
    return { bas, b };
  }
  const mesajYaz = ({ bas, b }) => [bas.join("\n"), ...[...b].filter(x => x[1].length).map(([ad, l]) => `[${ad}]\n${l.join("\n")}`)].filter(Boolean).join("\n\n") + "\n";
  const mesajKime = () => kisiler().find(p => p.id === $("m-mesaj-kime").querySelector("select").value);
  // Seçili kişinin ya da herkesin mesajları: başlık → satırlar.
  const seciliMesajlar = () => { const p = mesajKime(); return p ? new Map(Object.entries(kasa.profiller.find(x => x.id === p.id)?.ozel?.anons || {})) : mesajlar.b; };
  function bolumleriCiz(secili = $("m-bolum").value || "her zaman") {
    const gunler = [...seciliMesajlar().keys()].filter(g => GUN.test(g)).sort((a, b) => a.slice(3) + a < b.slice(3) + b ? -1 : 1);
    $("m-bolum").replaceChildren(...BOLUMLER.map(([no, ad]) => new Option(ad, no)), ...gunler.map(g => new Option("Özel gün: " + gunAdi(g), g)), new Option("Yeni özel gün ekle", "yeni"));
    $("m-bolum").value = secili;
    if (!$("m-bolum").value) $("m-bolum").value = "her zaman";
    bolumAc();
  }
  function bolumAc() {
    const b = $("m-bolum").value, p = mesajKime();
    $("m-gun-alan").hidden = b !== "yeni";
    $("m-mesaj-ad").textContent = (!p ? "" : b === "ilk giriş" ? `Yalnızca ${p.ad} görür, herkesinkinin yerine geçer. ` : `Yalnızca ${p.ad} görür, herkesin mesajlarına eklenir. `) + (b === "ilk giriş" ? "Sırayla söylenir. Her satır ayrı bir söz. {isim} yazan yere adı gelir." : "Her satır ayrı bir mesaj, biri rastgele çıkar. {isim}, {şarkı}, {sanatçı}, {gün}, {saat} yazan yere o anki karşılığı gelir. {çay|kahve|su} yazarsan her seferinde birini seçer.");
    $("m-mesajlar").value = (seciliMesajlar().get(b) || []).join("\n");
  }
  $("m-bolum").onchange = bolumAc;
  $("m-mesaj").onsubmit = async o => {
    o.preventDefault();
    if (!mesajlar) return;
    const p = mesajKime();
    let bolum = $("m-bolum").value;
    const satirlar = $("m-mesajlar").value.split("\n").map(s => s.replace(/\s+/g, " ").replace(/^[\s#[]+/, "").trim().slice(0, 300)).filter(Boolean);
    if (bolum === "yeni") {
      const [, ay, gun] = $("m-gun").value.split("-");
      if (!gun) { $("m-mesaj-durum").textContent = "Önce günü seç."; return; }
      if (!satirlar.length) { $("m-mesaj-durum").textContent = "O gün için en az bir mesaj yaz."; return; }
      bolum = `${gun}-${ay}`;
      satirlar.unshift(...(seciliMesajlar().get(bolum) || []));
    }
    if (!p && bolum === "her zaman" && !satirlar.length) { $("m-mesaj-durum").textContent = "Bu bölümde en az bir mesaj kalsın."; return; }
    if (await yap("m-mesaj-durum", "Kaydediliyor", "Kaydedildi. Yayına çıkınca radyoya geçer.", () => kaydet("Mesajlar güncellendi", async (yeni, oku) => {
      if (p) {
        const o = ozelBul(yeni, p.id);
        if (satirlar.length) o.anons[bolum] = satirlar; else delete o.anons[bolum];
        return {};
      }
      const K = await al(bayt(yeni.icerik)), liste = await oku("veri/liste.bin", K), eski = "veri/" + liste["/veri/anonslar.txt"][0], ad = rastgele() + ".bin";
      const m = mesajOku(new TextDecoder().decode(await coz(await (await api(`/contents/${eski}?ref=main`, { headers: { accept: "application/vnd.github.raw+json" } })).arrayBuffer(), K)));
      m.b.set(bolum, satirlar);
      liste["/veri/anonslar.txt"] = [ad, "text/plain"];
      mesajlar = m;
      return { [eski]: null, ["veri/" + ad]: await gizleHam(new TextEncoder().encode(mesajYaz(m)), K), "veri/liste.bin": await gizle(liste, K) };
    }))) bolumleriCiz(bolum);
  };
  const mesajlariOku = async () => {
    try { mesajlar = mesajOku(await (await fetch("/veri/anonslar.txt")).text()); bolumleriCiz(); }
    catch { $("m-mesaj-durum").textContent = "Mesajlar okunamadı. Sayfayı yenile."; }
  };
  mesajlariOku();

  // Yazıyı karşı tarafta Rude söyler.
  $("m-yaz").onsubmit = async o => {
    o.preventDefault();
    const metin = $("m-metin").value.replace(/\s+/g, " ").trim(), l = kisiler().filter(p => !$("m-kime").value || p.id === $("m-kime").value), dugme = $("m-yaz").querySelector("button"), durum = $("m-yolla-durum");
    if (!metin || dugme.disabled) return;
    if (!l.length) { durum.textContent = "Önce bir kişi ekle."; return; }
    dugme.disabled = true;
    durum.textContent = "Yollanıyor";
    try {
      for (const p of l) await yaziYolla(p, metin);
      $("m-metin").value = "";
      durum.textContent = "Yollandı.";
    } catch (h) { durum.textContent = h.message; }
    dugme.disabled = false;
  };

  $("m-ekle").onsubmit = async o => {
    o.preventDefault();
    const ad = $("m-ad").value.trim(), sifre = $("m-sifre").value.trim();
    if (!ad) return;
    if (turet.temizle(sifre).length < 10) { $("m-ekle-durum").textContent = "Şifre en az 10 harf ya da rakam olsun."; return; }
    if (await yap("m-ekle-durum", "Ekleniyor", `${ad} eklendi. Şifresi 1-2 dakika içinde açılır.`, async () => {
      const { ham, id } = await turet(sifre), k = await al(ham), mesaj = b64(crypto.getRandomValues(new Uint8Array(32)));
      await kaydet("Kişiler güncellendi", async yeni => {
        if (yeni.profiller.some(p => p.id === id) || kasaYolu.includes(id)) throw new Error("Bu şifre kullanılıyor. Başka bir şifre yaz.");
        yeni.profiller.push({ id, ad, sifre, mesaj });
        return { [`veri/profil/${id}.dat`]: await gizle({ ad, icerik: yeni.icerik, mesaj }, k) };
      });
    })) { $("m-ad").value = ""; $("m-sifre").value = uret(); }
  };

  // Anahtar yalnızca bu tarayıcıda, master şifresiyle kilitli durur. Depoya hiç yazılmaz.
  $("m-anahtar").onsubmit = async o => {
    o.preventDefault();
    const giris = o.target.querySelector("input"), eski = jeton;
    jeton = giris.value.trim();
    $("m-bagla-durum").textContent = "Deneniyor";
    try {
      await yolla("/git/blobs", { content: "", encoding: "utf-8" });   // Yazma iznini siteyi değiştirmeden sınar.
      try { localStorage.setItem(SAKLA, b64(await gizle({ jeton }, kasaAnahtari))); } catch { /* Gizli pencerede her girişte sorulur. */ }
      giris.value = "";
      $("m-bagla-durum").textContent = "";
      $("m-bagla").hidden = true;
      $("m-ekle-durum").textContent = "Bağlandı. Artık şarkı ve kişi ekleyebilirsin.";
    } catch (h) { jeton = eski; $("m-bagla-durum").textContent = h.message; }
  };
  $("m-cik").onclick = cik;
  $("m-dinle").onclick = () => { document.body.classList.remove("master"); kutu.remove(); don(); };

  $("m-sifre").value = uret();
  ciz();
  durumBak();
  const bakis = setInterval(() => kutu.isConnected ? durumBak() : clearInterval(bakis), 5000);
  (async () => {
    try { jeton = json(await coz(bayt(localStorage.getItem(SAKLA)).buffer, kasaAnahtari)).jeton; } catch { /* Henüz bağlanmamış. */ }
    $("m-bagla").hidden = !!jeton;
    sarkilariOku();
  })();
};
