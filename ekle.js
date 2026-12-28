// Şarkılar sayfası: kişi kendi şarkısını ekler, şarkılara not yazar, kendi eklediklerini siler.
// Eklenenler şifreli olarak Firebase'e gider ve hemen çalar. Master sayfası açılınca siteye kalıcı taşınır.
window.ekleAc = ({ kisi, cik, don, sarkilar, tazele, notlar, sarkiEkle, notEkle, notSil, sarkiSil }) => {
  const { rastgele, oge, dugme, silDugmesi, secici } = panel;
  const kutu = document.createElement("section");
  kutu.id = "master";
  kutu.innerHTML = `
  <div class="ust"><h1>Şarkılar</h1><div class="dugmeler"><button id="m-dinle">Radyoya dön</button><button id="m-cik">Çıkış</button></div></div>
  <section><h2>Şarkı ekle</h2><form id="m-sarki-ekle">
    <label>Ses dosyası (MP3, en çok 25 MB, birden çok seçebilirsin)<input type="file" id="m-dosya" multiple accept=".mp3,.m4a,.ogg,.opus,.wav,.flac,audio/*"></label>
    <ul id="m-secilen"></ul><button class="ana" id="m-sarki-yolla" hidden>Ekle</button></form><p class="durum" id="m-dosya-durum" role="status"></p></section>
  <section><h2>Radyodaki şarkılar</h2><ul id="m-sarkilar"></ul><p class="durum" id="m-sarki-durum" role="status"></p></section>`;
  document.body.append(kutu);
  document.body.classList.add("master");
  const $ = i => document.getElementById(i);
  let liste = [], mesgul = false;

  async function yap(durum, bekleme, tamam, is) {
    if (mesgul) { durum.textContent = "Önceki iş bitsin, sonra yeniden dene."; return false; }
    mesgul = true;
    durum.textContent = bekleme;
    try { await is(); await tazele(); await ciz(); durum.textContent = tamam; return true; }
    catch (h) { durum.textContent = h.message; return false; }
    finally { mesgul = false; }
  }

  async function ciz() {
    liste = await sarkilar();
    const durum = $("m-sarki-durum");
    $("m-sarkilar").replaceChildren(...liste.map(s => {
      const i = s.ad.indexOf(" - "), form = document.createElement("form"), etiket = document.createElement("label"), not = Object.assign(document.createElement("textarea"), { rows: 3, maxLength: 300, required: true });
      form.hidden = true;
      etiket.append("Şarkı başlayınca Rude ne yazsın?", not);
      form.append(etiket, Object.assign(document.createElement("button"), { textContent: "Notu ekle", className: "ana" }));
      form.onsubmit = o => {
        o.preventDefault();
        const metin = not.value.replace(/\s+/g, " ").trim();
        if (metin) yap(durum, "Kaydediliyor", "Not eklendi.", () => notEkle(s.url, [metin]));
      };
      const li = oge(i < 0 ? s.ad : s.ad.slice(i + 3), i < 0 ? "" : s.ad.slice(0, i),
        dugme("Not yaz", s.ad + " şarkısına not yaz", d => { form.hidden = !form.hidden; d.textContent = form.hidden ? "Not yaz" : "Kapat"; if (!form.hidden) not.focus(); }),
        ...(s.ekleyen === kisi.id ? [silDugmesi(s.ad + " şarkısını sil", () => yap(durum, "Siliniyor", "Şarkı silindi.", () => sarkiSil(s.url)))] : []));
      // Yalnızca kendi yazdığı notlar görünür. Ötekiler sürpriz kalır.
      const benim = notlar(s.url);
      if (benim.length) {
        const l = document.createElement("ul");
        l.className = "notlar";
        l.append(...benim.map(n => oge("", n.metin, silDugmesi("Notu sil: " + n.metin, () => yap(durum, "Siliniyor", "Not silindi.", () => notSil(n.no))))));
        li.append(l);
      }
      li.append(form);
      return li;
    }));
  }

  const secim = secici({ dosya: $("m-dosya"), liste: $("m-secilen"), yolla: $("m-sarki-yolla"), durum: $("m-dosya-durum"), zambak: null });
  $("m-sarki-ekle").onsubmit = async o => {
    o.preventDefault();
    const eklenen = secim.secilen().map(s => ({ ...s, ...s.alan.oku(), no: rastgele() })), durum = $("m-dosya-durum");
    if (!eklenen.length || mesgul) return;
    if (eklenen.some(s => s.bos)) { durum.textContent = "Şarkının adı boş kalamaz."; return; }
    const adlar = [...liste, ...eklenen].map(s => s.ad), ayni = adlar.find((a, i) => adlar.indexOf(a) !== i);
    if (ayni) { durum.textContent = `"${ayni}" zaten var. Adını değiştir ya da çıkar.`; return; }
    $("m-sarki-yolla").disabled = true;
    await yap(durum, "Yükleniyor", eklenen.length > 1 ? "Şarkılar eklendi." : "Şarkı eklendi.", async () => {
      for (const [i, s] of eklenen.entries()) {
        await sarkiEkle(s, oran => { durum.textContent = `Yükleniyor: ${eklenen.length > 1 ? `${i + 1} / ${eklenen.length}, ` : ""}%${Math.round(oran * 100)}. Sayfayı kapatma.`; });
        secim.cikar(s.dosya);
      }
    });
    $("m-sarki-yolla").disabled = false;
  };
  $("m-cik").onclick = cik;
  $("m-dinle").onclick = () => { document.body.classList.remove("master"); kutu.remove(); don(); };
  ciz().catch(() => { $("m-sarki-durum").textContent = "Şarkılar okunamadı. İnternetini kontrol et."; });
};
