// Sağ üstteki saydam menü: şarkılar ve notlaşma, uyku modu, çıkış.
// Notlar şarkıya yazılır. Karşı tarafın notunu Rude da o şarkı başlayınca söyler.
(() => {
  const S = window.site?.sohbet, kutu = $("menu"), GORULDU = "lumivela-gorulen-notlar", DUYULDU = "lumivela-duyulan-notlar", OGRENDI = "lumivela-not-ogrendi";
  let acikSarki = null, taslak = {}, kime = "", bakis = 0;
  let gorulen = {}, duyulan = new Set();
  try { duyulan = new Set(JSON.parse(localStorage.getItem(DUYULDU))); } catch { /* yok */ }
  try { gorulen = JSON.parse(localStorage.getItem(GORULDU)) || {}; } catch { /* yok */ }

  const oge = (ad, ozellik, ...ic) => { const e = Object.assign(document.createElement(ad), ozellik); e.append(...ic.filter(x => x || x === 0)); return e; };
  const notlar = s => S?.notlar(s.url) || [];
  const yeniler = s => notlar(s).filter(n => !n.benim && !n.okundu && n.zaman > (gorulen[s.url] || 0) && !duyulan.has(n.no));
  // Okunan notlar karşı tarafa da bildirilir. Sohbet sonraki oturumda bunlara göre silinir, şarkının anına bırakılanlar kalır.
  const bildirilen = new Set();
  function bildir(l) {
    const okunan = l.filter(n => !n.benim && !bildirilen.has(n.no));
    if (!okunan.length) return;
    okunan.forEach(n => bildirilen.add(n.no));
    S.okundu(okunan).catch(() => okunan.forEach(n => bildirilen.delete(n.no)));
  }
  function gorulduYap(s) {
    if (document.hidden) return;
    bildir(notlar(s));
    const son = notlar(s).at(-1)?.zaman || 0;
    if (son <= (gorulen[s.url] || 0)) return;
    gorulen[s.url] = son;
    try { localStorage.setItem(GORULDU, JSON.stringify(gorulen)); } catch { /* yok */ }
  }
  // Okunmamış not biriktikçe radyonun adı daha çok parlar. Her not biraz daha az ekler ki göz yormasın.
  function isaret() {
    const n = yayin ? yayin.sarkilar.reduce((t, s) => t + yeniler(s).length, 0) : 0;
    $("durum").classList.toggle("yeni", !!n);
    $("radyo").classList.toggle("parlak", !!n);
    $("radyo").style.setProperty("--parla", (1 - .8 ** n).toFixed(3));
  }

  // Çalan şarkı en üstte, altında yeni notu olanlar durur. Ötekiler ada göre sıralanır.
  function sirala() {
    const yer = s => s.url === calan?.url && basladi ? 0 : yeniler(s).length ? 1 : 2;
    return yayin.sarkilar.map(s => [yer(s), s]).sort((a, b) => a[0] - b[0] || a[1].ad.localeCompare(b[1].ad, "tr", { sensitivity: "base" })).map(x => x[1]);
  }
  function liste() {
    const l = oge("ul", { id: "menu-sarkilar" }, ...sirala().map(s => {
      const n = notlar(s).length, y = yeniler(s).length;
      const d = oge("button", { type: "button", onclick: () => ac(s) },
        oge("span", { className: "ad" }, oge("b", {}, s.ad), oge("small", {}, s === calan && basladi ? "Çalıyor" + (s.sanatci ? ", " + s.sanatci : "") : s.sanatci)),
        S ? oge("small", { className: y ? "yeni" : "" }, y ? `${y} yeni not` : n ? `${n} not` : "Not yaz") : "");
      d.dataset.url = s.url;
      return oge("li", {}, d);
    }));
    const secim = oge("div", { id: "gorunum", role: "group", ariaLabel: "Görünüm" }, ...[["rude", "Rude"], ["lyrics", "Lyrics"]].map(([k, ad]) =>
      oge("button", { type: "button", ariaPressed: String(gorunum === k), onclick(o) { window.gorunumSec(k); for (const d of secim.children) d.ariaPressed = String(d === o.currentTarget); } }, ad)));
    const alt = oge("div", { className: "alt" });
    if (cekirdek) alt.append(oge("button", { type: "button", id: "uyku", disabled: !basladi || duraklatildi, onclick: () => { kapa(); uykuKur(uyku ? 0 : UYKU_DK); } },
      oge("span", {}, uyku ? "Uykuyu iptal et" : `${UYKU_DK} dakika sonra uyu`), oge("small", {}, uyku ? `${Math.ceil((uyku - Date.now()) / 60000)} dk kaldı` : "")));
    if (window.site) alt.append(oge("button", { type: "button", id: "cikis", onclick: window.site.cik }, "Çıkış"));
    kutu.replaceChildren(...(S?.ikimiz() ? [oge("p", { id: "menu-ikimiz" }, S.ikimiz())] : []), secim, l, alt);
  }

  // Silmek için iki kez basılır.
  const silDugmesi = (s, n) => oge("button", { type: "button", className: "sil", ariaLabel: "Notu sil: " + n.metin, async onclick(o) {
    const d = o.currentTarget;
    if (!d.dataset.emin) { d.dataset.emin = 1; d.textContent = "Emin misin?"; setTimeout(() => { delete d.dataset.emin; d.textContent = "Sil"; }, 4000); return; }
    d.disabled = true;
    try { await S.sil(n); await yenile(); } catch (h) { d.disabled = false; durum(h.message); }
  } }, "Sil");
  const durum = m => { const e = $("menu-durum"); if (e) e.textContent = m; };
  const ne = z => new Date(z).toLocaleString("tr", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  function konusma(s) {
    const k = S.kisiler();
    return oge("ol", { id: "menu-notlar" }, ...(notlar(s).length ? notlar(s).map(n => oge("li", { className: n.benim ? "benim" : "" }, oge("p", {}, n.metin),
      oge("div", {}, oge("small", {}, (S.master && (k.length > 1 || !n.benim) ? (n.benim ? n.kisi.ad + " için, " : n.kisi.ad + ", ") : "") + ne(n.zaman) + (n.an != null ? `, ${sure(n.an)} anında` : "")), n.benim ? silDugmesi(s, n) : "")))
      : [oge("li", { className: "bos" }, S.master ? "Bu şarkıda henüz not yok." : "Bu şarkıda henüz not yok. İlkini sen yaz.")]));
  }
  function ac(s) {
    acikSarki = s;
    const k = S?.kisiler() || [];
    if (!S) return;
    const sonYazan = notlar(s).findLast(n => !n.benim)?.kisi.id;
    kime = sonYazan || (k.some(p => p.id === kime) ? kime : k[0]?.id);
    const metin = oge("textarea", { id: "menu-metin", rows: 2, maxLength: 300, required: true, ariaLabel: "Notun", placeholder: "Notunu yaz", value: taslak[s.url] || "", oninput() { taslak[s.url] = metin.value; } });
    const sec = oge("select", { ariaLabel: "Kime", onchange() { kime = sec.value; } }, ...k.map(p => new Option(p.ad + " için", p.id)));
    if (kime) sec.value = kime;
    const yolla = oge("button", { className: "ana" }, "Yolla");
    const form = oge("form", { async onsubmit(o) {
      o.preventDefault();
      const m = metin.value.replace(/\s+/g, " ").trim();
      if (!m || yolla.disabled) return;
      yolla.disabled = true;
      durum("Yollanıyor");
      try { await S.yolla(s.url, m, kime); delete taslak[s.url]; metin.value = ""; durum(""); await yenile(); metin.focus(); }
      catch (h) { durum(h.message); }
      yolla.disabled = false;
    } }, S.master && k.length > 1 ? sec : "", metin, yolla);
    kutu.replaceChildren(oge("div", { className: "ust" }, oge("button", { type: "button", id: "menu-geri", ariaLabel: "Şarkılara dön", innerHTML: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>', onclick: () => { acikSarki = null; liste(); kutu.querySelector(`[data-url="${CSS.escape(s.url)}"]`)?.focus(); } }),
      oge("span", { className: "ad" }, oge("b", {}, s.ad), oge("small", {}, s.sanatci))), konusma(s), form, oge("p", { id: "menu-durum", role: "status" }));
    dibeIn();
    gorulduYap(s);
    isaret();
    bakisKur();
    $("menu-geri").focus({ preventScroll: true });
  }
  const dibeIn = () => { const l = $("menu-notlar"); l.scrollTop = l.scrollHeight; };

  function menu(acik) {
    kutu.hidden = !acik;
    $("durum").setAttribute("aria-expanded", acik);
    acikSarki = null;
    if (acik) { liste(); kutu.querySelector("button:enabled")?.focus({ preventScroll: true }); yenile(); }
    bakisKur();
  }
  const kapa = () => { menu(false); $("durum").focus(); };
  $("durum").onclick = () => menu(kutu.hidden);
  kutu.onkeydown = o => {
    const yon = { ArrowDown: 1, ArrowUp: -1 }[o.key];
    if (!yon || acikSarki) return;
    o.preventDefault();
    const l = [...kutu.querySelectorAll("button:enabled")];
    l[(l.indexOf(document.activeElement) + yon + l.length) % l.length].focus();
  };
  addEventListener("keydown", o => { if (o.key === "Escape" && !kutu.hidden) kapa(); });
  addEventListener("pointerdown", o => { if (!kutu.hidden && !o.target.closest("#mod")) menu(false); });

  // Rude'a fısıldanan not: "Not bırak"a basıldığı andaki şarkıya ve saniyeye düşer. Karşı taraf o ana gelince Rude söyler.
  const birak = $("not-birak"), fisilti = $("fisilti"), fMetin = $("fisilti-metin");
  let fYer = null, fMesaj = 0;
  window.notYaziliyor = () => !fisilti.hidden;
  window.notKutusu = () => { birak.hidden = !fisilti.hidden || !(basladi && calan && !muzik.loop && S?.kisiler().length); };
  // Yazı büyüdükçe harfler Rude'un yazısı gibi küçülür.
  function sigdir() {
    let punto = Math.min(32, 19 + innerWidth / 100);
    do fMetin.style.fontSize = punto + "px"; while (fMetin.scrollHeight > fMetin.clientHeight + 1 && --punto > 16);
  }
  birak.onclick = () => {
    fYer = { url: calan.url, an: Math.round(muzik.currentTime * 10) / 10 };
    const k = S.kisiler();
    if (!k.some(p => p.id === kime)) kime = k[0].id;
    const an = $("fisilti-an");
    an.replaceChildren(sure(fYer.an) + " anına");
    if (S.master && k.length > 1) {
      const sec = oge("select", { ariaLabel: "Kime", onchange() { kime = sec.value; } }, ...k.map(p => new Option(p.ad + " için", p.id)));
      sec.value = kime;
      an.prepend(sec);
    }
    fMetin.value = $("fisilti-durum").textContent = "";
    // İlk notunu bırakana kadar Rude ne olacağını söyler.
    let ogrendi = false;
    try { ogrendi = !!localStorage.getItem(OGRENDI); } catch { /* yok */ }
    fMetin.placeholder = ogrendi ? "" : "Yaz, tam bu anda söyleyeyim.";
    fisilti.hidden = false;
    document.body.classList.add("fisilti");
    // Rude o sırada konuşuyorsa susar, yer yazana kalır.
    if (mesgul && !kesilmez && kapat) kapat();
    window.notKutusu();
    sigdir();
    fMetin.focus();
  };
  function fKapat() {
    fisilti.hidden = true;
    document.body.classList.remove("fisilti");
    window.notKutusu();
    if (notBekliyor) { notBekliyor = false; konus(); }
  }
  fMetin.oninput = () => { sigdir(); $("fisilti-durum").textContent = ""; };
  fMetin.onkeydown = o => {
    if (o.key === "Enter" && !o.isComposing) { o.preventDefault(); fisilti.requestSubmit(); }
    if (o.key === "Escape") { o.stopPropagation(); fKapat(); birak.focus(); }
  };
  $("fisilti-vazgec").onclick = fKapat;
  // Harfler tek tek Rude'un içine çekilir.
  async function icineCek(metin) {
    if (SAKIN) return;
    const k = fMetin.getBoundingClientRect(), r = $("rude").getBoundingClientRect(), hx = r.left + r.width / 2, hy = r.top + r.height / 2;
    const kopya = oge("div", { id: "ucan", ariaHidden: "true" }), harfler = [];
    kopya.style.cssText = `left:${k.left}px;top:${k.top}px;width:${k.width}px;font-size:${fMetin.style.fontSize}`;
    for (const s of metin.split(" ")) {
      const kelime = oge("span", {}, ...(metin.length > 90 ? [s] : [...s]).map(h => { const e = oge("span", {}, h); harfler.push(e); return e; }));
      kopya.append(kelime, " ");
    }
    document.body.append(kopya);
    fMetin.style.visibility = "hidden";
    const yerler = harfler.map(e => e.getBoundingClientRect()), ara = Math.min(28, 700 / harfler.length);
    rude.konus([[300, 900 + harfler.length * ara]]);
    await Promise.all(harfler.map((e, i) => e.animate([
      { transform: "none", opacity: 1 },
      { opacity: 1, offset: .7 },
      { transform: `translate(${hx - yerler[i].left - yerler[i].width / 2}px,${hy - yerler[i].top - yerler[i].height / 2}px) scale(.15)`, opacity: 0 },
    ], { duration: 850, delay: i * ara, easing: "cubic-bezier(.55,0,.75,.35)", fill: "forwards" }).finished)).catch(() => {});
    kopya.remove();
    fMetin.style.visibility = "";
    rude.sus();
  }
  fisilti.onsubmit = async o => {
    o.preventDefault();
    const metin = fMetin.value.replace(/\s+/g, " ").trim(), yolla = $("fisilti-yolla"), yer = fYer;
    if (!metin || yolla.disabled) return;
    yolla.disabled = fMetin.readOnly = true;
    try {
      await S.yolla(yer.url, metin, kime, yer.an);
      try { localStorage.setItem(OGRENDI, 1); } catch { /* yok */ }
      fMetin.blur();
      await icineCek(metin);
      fKapat();
      birak.textContent = sure(yer.an) + " anına bırakıldı";
      clearTimeout(fMesaj);
      fMesaj = setTimeout(() => { birak.textContent = "Not bırak"; }, 4000);
      yenile().then(ciz).catch(() => {});
    } catch (h) { $("fisilti-durum").textContent = h.message; }
    yolla.disabled = fMetin.readOnly = false;
  };
  window.notAnlari = () => calan ? notlar(calan).filter(n => n.an != null) : [];
  // Çalan şarkı bir notun anına gelince Rude onu söyler. İleri ya da geri sarınca atlanan anlar sayılmaz.
  // Ekran kapalıyken ya da Yönet açıkken geçen not kaçmaz, dönünce söylenir.
  let sonBakis = { url: "", t: 0, z: 0 };
  const kacan = new Map(), siradaki = new Set();
  function anSoyle(n, on = "") {
    if (siradaki.has(n.no)) return;
    siradaki.add(n.no);
    window.aniSoyle(on + (S.master ? `${n.kisi.ad}: ${n.metin}` : n.metin), () => {
      siradaki.delete(n.no);
      // Rude'dan duyulan not okunmuş sayılır.
      duyulan.add(n.no);
      try { localStorage.setItem(DUYULDU, JSON.stringify([...duyulan].slice(-2000))); } catch { /* yok */ }
      bildir([n]);
      isaret();
    });
  }
  // Okunmamış notu olan şarkı sıranın başına geçer. Her not şarkısını bir kez öne alır.
  const cekilen = new Set();
  window.notluOne = () => {
    if (!S || !yayin || !kuyruk.length) return;
    const s = yayin.sarkilar.find(s => s.url !== calan?.url && yeniler(s).some(n => !cekilen.has(n.no)));
    if (!s || kuyruk[0].url === s.url) return;
    kuyruk = [s, ...kuyruk.filter(x => x.url !== s.url)];
    return true;
  };
  window.notluBasladi = () => { if (S) yeniler(calan).forEach(n => cekilen.add(n.no)); };
  // son: şarkı sıradakine geçiyor, kalan anlar da söylenir.
  window.aniBak = (son = false) => {
    window.notKutusu();
    const t = son ? muzik.duration : muzik.currentTime, z = Date.now(), { url, t: once } = sonBakis, gecen = (z - sonBakis.z) / 1000 + 2;
    sonBakis = { url: calan.url, t, z };
    const kapali = document.hidden || document.body.classList.contains("master");
    if (!kapali && kacan.size) {
      for (const [no, [n, ad]] of kacan) if (!duyulan.has(no)) anSoyle(n, `Az önce "${ad}" çalarken bir not geçti. `);
      kacan.clear();
    }
    // Ekran kapalıyken bakışlar seyrekleşir, o yüzden aralık geçen gerçek süreyle ölçülür.
    const bas = url === calan.url ? once : t < Math.max(3, Math.min(gecen, 90)) ? -1 : t;
    if (t <= bas || t - bas > gecen && !son) return;
    const gelen = window.notAnlari().filter(n => !n.benim && n.an > bas && n.an <= t).sort((a, b) => a.an - b.an);
    if (!kapali) gelen.forEach(n => anSoyle(n));
    else for (const n of gelen) if (yeniler(calan).some(y => y.no === n.no)) kacan.set(n.no, [n, calan.ad]);
  };

  // Çalan şarkıya o sırada gelen notu Rude beklemeden söyler.
  let ilk = true;
  const bilinen = new Set();
  function geleneBak() {
    const yeni = yayin.sarkilar.flatMap(s => notlar(s).filter(n => !n.benim && !bilinen.has(n.no)).map(n => (bilinen.add(n.no), [s, n])));
    const n = !ilk && yeni.findLast(([s, n]) => s.url === calan?.url && n.an == null)?.[1];
    ilk = false;
    if (n && basladi && !duraklatildi && !acikSarki && !document.body.classList.contains("master")) { sarkiNotu = S.master ? `${n.kisi.ad}: ${n.metin}` : n.metin; if (!mesgul) konus(); }
  }
  async function yenile() {
    if (!S || !yayin) return;
    await S.oku();
    window.menuYenile();
  }
  window.menuYenile = () => {
    if (!yayin) return;
    if (S) geleneBak();
    if (acikSarki) {
      acikSarki = yayin.sarkilar.find(s => s.url === acikSarki.url) || acikSarki;
      const eski = $("menu-notlar"), yeni = konusma(acikSarki);
      // "Emin misin?" beklerken ve değişen bir şey yokken liste yerinde kalır.
      if (eski && eski.textContent.replaceAll("Emin misin?", "Sil") !== yeni.textContent) { eski.replaceWith(yeni); dibeIn(); }
      gorulduYap(acikSarki);
    } else if (!kutu.hidden) {
      const odak = document.activeElement?.dataset?.url || document.activeElement?.id, yer = $("menu-sarkilar")?.scrollTop;
      liste();
      $("menu-sarkilar").scrollTop = yer || 0;
      (kutu.querySelector(`[data-url="${CSS.escape(odak || "")}"]`) || kutu.contains($(odak)) && $(odak))?.focus?.({ preventScroll: true });
    }
    isaret();
    window.notKutusu();
    if (window.notluOne()) siradakiniHazirla();
  };
  // Notlaşırken sık, yoksa seyrek bakılır. Ekran kapalıyken hiç bakılmaz.
  function bakisKur() {
    clearInterval(bakis);
    if (S && !document.hidden) bakis = setInterval(() => yenile().catch(() => {}), acikSarki ? 5000 : 30000);
  }
  document.addEventListener("visibilitychange", () => { bakisKur(); if (!document.hidden) yenile().catch(() => {}); });
  bakisKur();
})();
