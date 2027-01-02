// Şarkının ayrı bir kopyasını çözüp saniyede 30 kare bas/orta/tiz değeri çıkarır.
// Saniyede bir de şarkının duygusunu tahmin eder: ton (majör/minör) ve enerji.
// Çalan sese hiç dokunmaz: telefonda ekran kapanınca müzik bu yüzden kesilmez.
// Hesap ayrı bir iş parçacığında yapılır, ekran hiç beklemez. Olmazsa sayfada küçük lokmalarla yürür.
const sesAnalizi = (() => {
  const HIZ = 16000, KARE = 30, EN_UZUN = 12 * 60;
  // dur(): araya girip bekletir, iptal olduysa true döner. Ayrı iş parçacığında gerekmez.
  const hesapKur = (HIZ, KARE) => {
  const N = 1024;
  // N noktalık dönüşüm kurar. al(sol, sag, orta) o andaki sesi işler, sonuç re ve im'de kalır.
  function donusum(N) {
  const bit = Math.log2(N);
  const pencere = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
  const kos = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N));
  const sin = Float32Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));
  const ters = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 0; b < bit; b++) r |= (i >> b & 1) << bit - 1 - b; return r; });
  const re = new Float32Array(N), im = new Float32Array(N);
  return { re, im, al(sol, sag, orta) {
    const bas = orta - N / 2;
    for (let i = 0; i < N; i++) {
      re[ters[i]] = ((sol[bas + i] || 0) + (sag[bas + i] || 0)) * .5 * pencere[i];
      im[i] = 0;
    }
    for (let boy = 2; boy <= N; boy *= 2) {
      const yari = boy / 2, adim = N / boy;
      for (let i = 0; i < N; i += boy) for (let j = 0; j < yari; j++) {
        const a = i + j, b = a + yari, c = kos[j * adim], s = -sin[j * adim];
        const x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
  } };
  }
  const { re, im, al } = donusum(N), NOTA_N = 4096, nota = donusum(NOTA_N);
  const guc = (a, b) => {
    let t = 0;
    for (let k = Math.round(a / HIZ * N); k < b / HIZ * N; k++) t += re[k] * re[k] + im[k] * im[k];
    return t;
  };

  // Bir saniyenin ortalama ses düzeyi, desibel.
  function sesDuzeyi(sol, sag, orta) {
    let t = 1e-9;
    for (let i = orta; i < orta + HIZ; i += 4) t += (((sol[i] || 0) + (sag[i] || 0)) * .5) ** 2;
    return 10 * Math.log10(t / (HIZ / 4));
  }
  // Krumhansl'ın majör ve minör ton profilleri, ortalaması 0 ve boyu 1 olacak şekilde.
  const birim = p => { const o = p.reduce((a, b) => a + b) / 12, q = p.map(x => x - o), b = Math.hypot(...q) || 1; return q.map(x => x / b); };
  const MAJOR = birim([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]);
  const MINOR = birim([6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]);
  const sinirla = x => Math.min(1, Math.max(-1, x));
  // O andaki seslerin 12 notaya dağılımı.
  function notalar(sol, sag, orta) {
    nota.al(sol, sag, orta);
    const c = new Float32Array(12);
    for (let k = Math.ceil(110 / HIZ * NOTA_N); k < 1800 / HIZ * NOTA_N; k++) {
      c[(Math.round(12 * Math.log2(k * HIZ / NOTA_N / 440)) + 1209) % 12] += Math.hypot(nota.re[k], nota.im[k]) / Math.sqrt(k);
    }
    return c;
  }
  // Saniye saniye [neşe, enerji], ikisi de -1 ile 1 arası. Çevresindeki 8'er saniyeye bakar, renk zıplamaz.
  function duygular(anlar) {
    const sirali = anlar.map(a => a.ses).sort((a, b) => a - b), orta = sirali[Math.floor(sirali.length / 2)];
    return anlar.map((_, i) => {
      const cevre = anlar.slice(Math.max(0, i - 8), i + 9), ort = ad => cevre.reduce((t, a) => t + a[ad], 0) / cevre.length;
      const c = birim(Array.from({ length: 12 }, (_, n) => cevre.reduce((t, a) => t + a.nota[n], 0)));
      const uyum = p => Math.max(...c.map((_, kok) => p.reduce((t, x, n) => t + x * c[(n + kok) % 12], 0)));
      const mod = sinirla((uyum(MAJOR) - uyum(MINOR)) * 5), vurus = sinirla(ort("vurus") * 2 - 1);
      const enerji = sinirla(.55 * sinirla((ort("ses") + 19) / 7) + .45 * vurus + .5 * sinirla((ort("ses") - orta) / 8));
      return [sinirla(.85 * mod + .25 * vurus), enerji];
    });
  }

  // Tek tek vuruşlar: sesin aniden yükseldiği kareler. Yeri vuruşta, değeri gücü (0-1), öteki kareler 0.
  function vuruslar(bant) {
    const adet = bant[0].length, artis = new Float32Array(adet), cikan = new Float32Array(adet);
    for (let f = 2; f < adet; f++) bant.forEach((b, n) => { artis[f] += Math.max(0, b[f] - b[f - 2]) * [1, .8, .6][n]; });
    let son = -99, toplam = 0;
    const ARA = Math.round(KARE * .55), EN = KARE;   // Çevresindeki birer saniyeye göre belirgin olan vuruştur, sakin şarkıda da bulunur.
    for (let f = 0; f < Math.min(EN, adet); f++) toplam += artis[f];
    for (let f = 0; f < adet; f++) {
      if (f + EN < adet) toplam += artis[f + EN];
      if (f > EN) toplam -= artis[f - EN - 1];
      const orta = toplam / (2 * EN + 1), x = artis[f];
      if (x < .12 || x < orta * 1.7 || f - son < ARA) continue;
      // Yakınında daha güçlüsü varsa o sayılır, küçük tıkırtılar geçilir.
      if (artis.subarray(f + 1, f + ARA).some(y => y > x * 1.15)) continue;
      cikan[f] = Math.min(1, .3 + x * .6);
      son = f;
    }
    return cikan;
  }

  return async function (sol, sag, adet, dur) {
    const bant = [0, 1, 2].map(() => new Float32Array(adet)), anlar = [];
    let mola = performance.now();
    for (let f = 0; f < adet; f++) {
      const orta = Math.round(f / KARE * HIZ);
      al(sol, sag, orta);
      [[30, 180], [180, 2000], [2000, 7600]].forEach(([a, b], n) => { const g = guc(a, b); bant[n][f] = Math.sqrt(g); });
      if (f % KARE === 0) anlar.push({ nota: notalar(sol, sag, orta), ses: sesDuzeyi(sol, sag, orta), vurus: 0 });
      if (dur && performance.now() - mola > 4) {
        if (await dur()) return null;
        mola = performance.now();
      }
    }
    for (const b of bant) {
      const tepe = Math.max(Float32Array.from(b).sort()[Math.floor(adet * .96)] || 0, .4);
      for (let f = 0; f < adet; f++) b[f] = Math.min(1, b[f] / tepe) ** 1.3;
    }
    // Vuruş: o saniyedeki ani ses yükselişlerinin toplamı. Hareketli şarkıda çok, ağır şarkıda az.
    for (let f = 1; f < adet; f++) for (const b of bant) anlar[Math.floor(f / KARE)].vurus += Math.max(0, b[f] - b[f - 1] - .04) / 4;
    return { bant, vurus: vuruslar(bant), kare: KARE, duygu: duygular(anlar) };
  };
  };
  function isciyle(sol, sag, adet, iptal) {
    return new Promise((tamam, kaldi) => {
      const yol = URL.createObjectURL(new Blob([`const hesap = (${hesapKur})(${HIZ}, ${KARE}); onmessage = async e => postMessage(await hesap(...e.data));`], { type: "text/javascript" }));
      const isci = new Worker(yol), bak = setInterval(() => { if (iptal()) bitir(tamam, null); }, 500);
      const bitir = (f, x) => { clearInterval(bak); isci.terminate(); URL.revokeObjectURL(yol); f(x); };
      isci.onmessage = e => bitir(tamam, e.data);
      isci.onerror = e => { e.preventDefault?.(); bitir(kaldi, e); };
      isci.postMessage([sol, sag, adet]);
    });
  }

  // iptal(): şarkı değiştiyse true döner. Sonuç yoksa null.
  return async function (url, sure, iptal) {
    if (!(sure < EN_UZUN) || !window.OfflineAudioContext) return null;
    const veri = await (await fetch(url)).arrayBuffer();
    if (iptal()) return null;
    const ses = await new OfflineAudioContext(1, 1, HIZ).decodeAudioData(veri);
    const sol = ses.getChannelData(0), sag = ses.getChannelData(ses.numberOfChannels > 1 ? 1 : 0), adet = Math.floor(ses.duration * KARE);
    try { return await isciyle(sol, sag, adet, iptal); }
    catch { return hesapKur(HIZ, KARE)(sol, sag, adet, async () => { await new Promise(r => setTimeout(r, 8)); return iptal(); }); }
  };
})();
