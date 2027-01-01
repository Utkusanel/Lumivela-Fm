// Yönet ve Şarkılar sayfalarının ortak görünümü ve parçaları.
window.panel = (() => {
  if (!document.getElementById("m-stil")) document.head.insertAdjacentHTML("beforeend", `<style id="m-stil">
  body.master>:not(#master){display:none}
  body.master{justify-content:flex-start}
  #master{width:min(40rem,100%);margin:0 auto;display:grid;gap:2.25rem;padding-bottom:3rem}
  #m-yayin{position:sticky;top:.5rem;z-index:2;padding:.7rem .85rem;border-radius:8px;background:#2b2e33;color:var(--parlak)}
  #m-yayin[hidden]{display:none}
  #m-yayin.oldu{background:#1f3b2b}
  #m-yayin.gec{background:#4a2b2b}
  #master h1{font-size:1.5rem;color:var(--parlak)}
  #master h2{font-size:1.125rem;color:var(--parlak);margin-bottom:.75rem}
  #master .ust{display:flex;justify-content:space-between;align-items:center;gap:1rem}
  #master .ust button{flex:none;white-space:nowrap}
  #master form{display:grid;gap:.75rem}
  #master label{display:grid;gap:.35rem}
  #master :is(input,select,textarea){font:inherit;width:100%;min-height:48px;padding:.7rem .85rem;border:0;border-radius:8px;background:var(--yuzey);color:var(--parlak)}
  #master textarea{min-height:7rem;resize:vertical}
  #master .ana{background:var(--parlak);color:#17181a;justify-self:start}
  #master ul{list-style:none;padding:0;display:grid;gap:1rem}
  #master ul li{display:flex;justify-content:space-between;align-items:center;gap:1rem}
  #master ul li>div{min-width:0;overflow-wrap:anywhere}
  #master ul li strong{color:var(--parlak);font-weight:600}
  #master ul li p{font-size:.9375rem;white-space:pre-line}
  #master ul li>form{width:100%;padding:1rem;border-radius:12px;background:#1d1f21}
  #master ul li:has(>form:not([hidden])){flex-wrap:wrap}
  #master [hidden]{display:none}
  #master ul li p:empty{display:none}
  #master input[type=file]{padding:.5rem}
  #master .secim{display:flex;flex-direction:row-reverse;justify-content:flex-end;align-items:center;gap:.7rem;min-height:44px}
  #master .secim input{width:1.35rem;min-height:1.35rem;height:1.35rem;margin:0;flex:none;accent-color:var(--parlak)}
  #master ::file-selector-button{font:inherit;font-weight:600;min-height:36px;padding:0 .85rem;margin-right:.75rem;border:0;border-radius:6px;background:#3a3d42;color:var(--parlak)}
  #master form .dugmeler{display:flex}
  #master .aktif.acik{color:#8fe3a8}
  #master .dugmeler{display:flex;gap:.5rem;flex:none}
  #master ol{padding-left:1.25rem;display:grid;gap:.4rem;margin:.75rem 0 1rem}
  #master a{color:var(--parlak)}
  #master ul li:has(>.notlar){flex-wrap:wrap}
  #master .notlar{width:100%;gap:.5rem;padding-left:.85rem;border-left:2px solid #3a3d42}
  #master .notlar strong:empty{display:none}
  #master .notlar li{flex-direction:row!important;align-items:center!important}
  #master label small{font-size:.875rem;color:var(--yazi)}
  #master .durum{min-height:1.35em;margin-top:.6rem}
  @media(max-width:480px){#master ul li{flex-direction:column;align-items:stretch}#master .dugmeler button{flex:1}}
  </style>`);
  const rastgele = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, "0")).join("");
  const oge = (ust, alt, ...dugmeler) => {
    const li = document.createElement("li"), sol = document.createElement("div"), s = document.createElement("strong"), p = document.createElement("p"), sag = document.createElement("div");
    s.textContent = ust; p.textContent = alt; sag.className = "dugmeler";
    sol.append(s, p); sag.append(...dugmeler); li.append(sol, sag);
    return li;
  };
  const dugme = (yazi, ad, is) => {
    const d = document.createElement("button");
    d.type = "button"; d.textContent = yazi; d.setAttribute("aria-label", ad); d.onclick = () => is(d);
    return d;
  };
  // Silmek için iki kez basılır.
  const silDugmesi = (ad, is) => dugme("Sil", ad, d => {
    if (d.dataset.emin) return is();
    d.dataset.emin = 1; d.textContent = "Emin misin?";
    setTimeout(() => { delete d.dataset.emin; d.textContent = "Sil"; }, 4000);
  });

  // kisiler: [{ id, ad }] verilirse notlar kişiye göre ayrı yazılır, ozel o kişilerin notlarıdır: { id: [not] }.
  // Şarkının sanatçısı, adı ve notları. zambakli null ise zambak seçeneği çıkmaz. Not alanında her satır ayrı bir nottur.
  const DUYGULAR = [["", "Seçilmedi"], ["mutluluk", "Mutluluk"], ["huzur", "Huzur"], ["huzun", "Hüzün"], ["sinir", "Sinir"]];
  const kimeSec = kisiler => {
    const s = document.createElement("select");
    s.append(new Option("Herkes", ""), ...kisiler.map(p => new Option("Yalnızca " + p.ad, p.id)));
    return s;
  };
  function alanlar(ad, notlar, zambakli = false, mod = "", evrenli = false, kisiler = [], ozel = {}, takanakali = false) {
    const i = ad.indexOf(" - "), etiket = (yazi, e) => { const l = document.createElement("label"); l.append(yazi, e); return l; };
    const giris = deger => Object.assign(document.createElement("input"), { value: deger, maxLength: 120, autocomplete: "off" });
    const sanatci = giris(i < 0 ? "" : ad.slice(0, i)), sarki = giris(i < 0 ? ad : ad.slice(i + 3)), not = Object.assign(document.createElement("textarea"), { rows: 3, maxLength: 1500, value: notlar.join("\n") });
    // Kime seçimi değişince kutu o kişinin notlarını gösterir, yazılanlar kaybolmaz.
    const kime = kimeSec(kisiler), taslak = { "": not.value, ...Object.fromEntries(kisiler.map(p => [p.id, (ozel[p.id] || []).join("\n")])) };
    let secili = "";
    const sakla = () => { taslak[secili] = not.value; };
    kime.onchange = () => { sakla(); secili = kime.value; not.value = taslak[secili]; };
    const satirla = m => m.split("\n").map(n => n.replace(/\s+/g, " ").trim().slice(0, 300)).filter(Boolean);
    const zambak = Object.assign(document.createElement("input"), { type: "checkbox", checked: !!zambakli }), kutucuk = etiket("Bu şarkı boyunca Rude zambak olsun", zambak);
    kutucuk.className = "secim";
    const takanaka = Object.assign(document.createElement("input"), { type: "checkbox", checked: !!takanakali }), takanakaKutusu = etiket("Takanaka: bu şarkı boyunca Rude düşen panda olsun", takanaka);
    takanakaKutusu.className = "secim";
    // Rude aynı anda tek bir şeye dönüşür.
    zambak.addEventListener("change", () => { if (zambak.checked) takanaka.checked = false; });
    takanaka.addEventListener("change", () => { if (takanaka.checked) zambak.checked = false; });
    const evren = Object.assign(document.createElement("input"), { type: "checkbox", checked: !!evrenli }), evrenKutusu = etiket("İkimizin şarkısı: Rude Miles ve Gwen'e ayrılsın, sonunda kavuşsun", evren);
    evrenKutusu.className = "secim";
    const duygu = document.createElement("select"), oneri = Object.assign(document.createElement("small"), { hidden: true });
    duygu.append(...DUYGULAR.map(([no, yazi]) => new Option(yazi, no)));
    duygu.value = mod;
    duygu.onchange = () => { oneri.hidden = true; };
    const duyguKutusu = etiket("Duygusu", duygu);
    duyguKutusu.append(oneri);
    return { dugumler: [etiket("Sanatçı", sanatci), etiket("Şarkı", sarki), duyguKutusu, ...(kisiler.length ? [etiket("Not kime özel?", kime)] : []), etiket("Başlayınca Rude ne yazsın? Her satır ayrı bir not, her çalışta biri çıkar. Boş kalabilir.", not), ...(zambakli === null ? [] : [kutucuk, takanakaKutusu, evrenKutusu])],
      // Sesten gelen tahmin. Elle seçilene dokunmaz.
      async oner(is) {
        if (duygu.value) return;
        oneri.hidden = false; oneri.textContent = "Rude dinliyor, duygusunu tahmin edecek";
        const t = await is().catch(h => { console.warn("Duygu tahmin edilemedi.", h); return null; });
        if (oneri.hidden || duygu.value) return;
        if (!t) { oneri.textContent = "Tahmin edilemedi, kendin seçebilirsin."; return; }
        // Emin değilse kutu boş kalır, yanlış duygu fark edilmeden kaydedilmesin.
        const adi = m => [...duygu.options].find(o => o.value === m).text;
        if (t.emin) duygu.value = t.mod;
        oneri.textContent = t.emin ? "Rude'un tahmini. Yanlışsa değiştir." : `Rude kararsız: ${adi(t.mod)} ya da ${adi(t.ikinci)} olabilir. Sen seç.`;
      },
      oku() {
        sakla();
        const s = sanatci.value.trim().replaceAll(" - ", "-"), a = sarki.value.trim();
        return { ad: s ? `${s} - ${a}` : a, bos: !a, notlar: satirla(taslak[""]), ozel: Object.fromEntries(kisiler.map(p => [p.id, satirla(taslak[p.id])])), zambak: zambak.checked, takanaka: takanaka.checked, evren: evren.checked, mod: duygu.value };
      } };
  }
  // Duygu modeli büyüktür, yalnızca ilk şarkı seçilince iner.
  let model;
  const duyguModeli = () => model ||= import(new URL(document.querySelector("script[data-duygu]").dataset.duygu, location.href)).then(m => m.duyguTahmini).catch(h => { model = null; throw h; });
  const TUR = { mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav", flac: "audio/flac" };
  const calinir = d => new Promise(r => {
    const a = new Audio(), u = URL.createObjectURL(d), bit = x => { clearTimeout(z); URL.revokeObjectURL(u); r(x); }, z = setTimeout(bit, 5000, true); // Bazı telefonlar dokunulmadan sesi açmaz: cevap gelmezse dosya kabul edilir.
    a.onloadedmetadata = () => bit(a.duration || true); a.onerror = () => bit(false); a.preload = "metadata"; a.src = u;
  });
  // Dosya seçme alanı. zambak null ise zambak seçeneği çıkmaz. secilen() seçilenleri verir, bosalt() temizler, cikar(dosya) birini çıkarır.
  function secici({ dosya, liste, yolla, durum, zambak, kisiler = () => [] }) {
    let secilen = [], sira = Promise.resolve();
    function secileniCiz() {
      liste.replaceChildren(...secilen.map(s => {
        const li = document.createElement("li"), f = document.createElement("div");
        f.style.cssText = "display:grid;gap:.75rem;width:100%";
        f.append(...s.alan.dugumler, dugme("Vazgeç", s.dosya.name + " dosyasını çıkar", () => { secilen = secilen.filter(x => x !== s); secileniCiz(); }));
        li.append(f);
        return li;
      }));
      yolla.hidden = !secilen.length;
      yolla.textContent = secilen.length > 1 ? `${secilen.length} şarkıyı ekle` : "Ekle";
    }
    dosya.onchange = async o => {
      const dosyalar = [...o.target.files], atlanan = [];
      o.target.value = "";
      durum.textContent = "Dosyalara bakılıyor";
      for (const d of dosyalar) {
        const uz = d.name.split(".").pop().toLowerCase();
        let sure;
        if (!TUR[uz]) atlanan.push(d.name + " (ses dosyası değil)");
        else if (d.size > 25 * 1048576) atlanan.push(d.name + " (25 MB'tan büyük)");
        else if (!(sure = await calinir(d))) atlanan.push(d.name + " (bozuk ya da çalınamıyor)");
        else secilen.push({ dosya: d, uz, sure: +sure > 1 ? sure : 0, alan: alanlar(d.name.normalize("NFC").slice(0, -uz.length - 1).trim(), [], zambak, "", false, kisiler()) });
      }
      // Şarkılar sırayla dinlenir. Beklemeden de eklenebilir, o zaman duygusu seçilmemiş kalır.
      // Model yaklaşık 50 MB, yalnızca master'da iner. Dinleyicinin mobil verisine dokunmaz.
      if (zambak !== null) for (const s of secilen) if (!s.dinlendi) { s.dinlendi = true; sira = sira.then(() => secilen.includes(s) && s.alan.oner(async () => (await duyguModeli())(s.dosya))); }
      durum.textContent = atlanan.length ? "Alınmadı: " + atlanan.join(", ") : "";
      secileniCiz();
    };
    return { secilen: () => secilen, bekle: () => sira, bosalt() { secilen = []; secileniCiz(); }, cikar(d) { secilen = secilen.filter(s => s.dosya !== d); secileniCiz(); } };
  }
  return { rastgele, oge, dugme, silDugmesi, alanlar, kimeSec, DUYGULAR, TUR, secici, calinir };
})();
