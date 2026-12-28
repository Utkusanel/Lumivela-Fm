// Sağ üstteki saydam menü: şarkılar ve notlaşma, uyku modu, çıkış.
// Notlar şarkıya yazılır. Karşı tarafın notunu Rude da o şarkı başlayınca söyler.
(() => {
  const S = window.site?.sohbet, kutu = $("menu"), GORULDU = "lumivela-gorulen-notlar";
  let acikSarki = null, taslak = {}, kime = "", bakis = 0;
  let gorulen = {};
  try { gorulen = JSON.parse(localStorage.getItem(GORULDU)) || {}; } catch { /* yok */ }

  const oge = (ad, ozellik, ...ic) => { const e = Object.assign(document.createElement(ad), ozellik); e.append(...ic.filter(x => x || x === 0)); return e; };
  const notlar = s => S?.notlar(s.url) || [];
  const yeniler = s => notlar(s).filter(n => !n.benim && n.zaman > (gorulen[s.url] || 0));
  // Okunan notlar karşı tarafa da bildirilir. Sohbet sonraki oturumda bunlara göre silinir.
  const bildirilen = new Set();
  function gorulduYap(s) {
    if (document.hidden) return;
    const okunan = notlar(s).filter(n => !n.benim && !bildirilen.has(n.no));
    if (okunan.length) {
      okunan.forEach(n => bildirilen.add(n.no));
      S.okundu(okunan).catch(() => okunan.forEach(n => bildirilen.delete(n.no)));
    }
    const son = notlar(s).at(-1)?.zaman || 0;
    if (son <= (gorulen[s.url] || 0)) return;
    gorulen[s.url] = son;
    try { localStorage.setItem(GORULDU, JSON.stringify(gorulen)); } catch { /* yok */ }
  }
  const isaret = () => $("durum").classList.toggle("yeni", !!yayin?.sarkilar.some(s => yeniler(s).length));

  function liste() {
    const l = oge("ul", { id: "menu-sarkilar" }, ...yayin.sarkilar.map(s => {
      const n = notlar(s).length, y = yeniler(s).length;
      const d = oge("button", { type: "button", onclick: () => ac(s) },
        oge("span", { className: "ad" }, oge("b", {}, s.ad), oge("small", {}, s === calan && basladi ? "Çalıyor" + (s.sanatci ? ", " + s.sanatci : "") : s.sanatci)),
        S ? oge("small", { className: y ? "yeni" : "" }, y ? `${y} yeni not` : n ? `${n} not` : "Not yaz") : "");
      d.dataset.url = s.url;
      return oge("li", {}, d);
    }));
    const alt = oge("div", { className: "alt" });
    if (cekirdek) alt.append(oge("button", { type: "button", id: "uyku", disabled: !basladi || duraklatildi, onclick: () => { kapa(); uykuKur(uyku ? 0 : UYKU_DK); } },
      oge("span", {}, uyku ? "Uykuyu iptal et" : `${UYKU_DK} dakika sonra uyu`), oge("small", {}, uyku ? `${Math.ceil((uyku - Date.now()) / 60000)} dk kaldı` : "")));
    if (window.site) alt.append(oge("button", { type: "button", id: "cikis", onclick: window.site.cik }, "Çıkış"));
    kutu.replaceChildren(...(S?.ikimiz() ? [oge("p", { id: "menu-ikimiz" }, S.ikimiz())] : []), l, alt);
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
      oge("div", {}, oge("small", {}, (S.master && (k.length > 1 || !n.benim) ? (n.benim ? n.kisi.ad + " için, " : n.kisi.ad + ", ") : "") + ne(n.zaman)), n.benim ? silDugmesi(s, n) : "")))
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

  // Çalan şarkıya o sırada gelen notu Rude beklemeden söyler.
  let ilk = true;
  const bilinen = new Set();
  function geleneBak() {
    const yeni = yayin.sarkilar.flatMap(s => notlar(s).filter(n => !n.benim && !bilinen.has(n.no)).map(n => (bilinen.add(n.no), [s, n])));
    const n = !ilk && yeni.findLast(([s]) => s.url === calan?.url)?.[1];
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
  };
  // Notlaşırken sık, yoksa seyrek bakılır. Ekran kapalıyken hiç bakılmaz.
  function bakisKur() {
    clearInterval(bakis);
    if (S && !document.hidden) bakis = setInterval(() => yenile().catch(() => {}), acikSarki ? 5000 : 30000);
  }
  document.addEventListener("visibilitychange", () => { bakisKur(); if (!document.hidden) yenile().catch(() => {}); });
  bakisKur();
})();
