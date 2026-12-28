// Şarkının duygusunu sesinden tahmin eder: mutluluk, huzur, hüzün ya da sinir.
// Ses hiçbir yere gitmez, model (CLAP, laion/clap-htsat-unfused) bu dosyanın içinde açılan ayrı bir işçide çalışır.
// Son katman, insanların etiketlediği yaklaşık 1400 parçayla eğitildi. On şarkının yaklaşık yedisini bilir, kararsız kaldığında emin: false döner.
const HIZ = 48000, PARCA = 10 * HIZ, ADET = 5;

// Şarkının başından sonuna yayılmış beş onar saniyelik parçayı dinler. Sonuç: { mod, ikinci, emin, puan }.
let isci;
export async function duyguTahmini(dosya) {
  const ses = await new OfflineAudioContext(1, 1, HIZ).decodeAudioData(await dosya.arrayBuffer());
  const boy = ses.length, kanal = Array.from({ length: ses.numberOfChannels }, (_, i) => ses.getChannelData(i));
  if (boy < HIZ) throw new Error("Ses çok kısa");
  const adet = boy > PARCA ? ADET : 1, parcalar = [];
  for (let i = 0; i < adet; i++) {
    const bas = adet > 1 ? Math.floor((boy - PARCA) * (.12 + .76 * i / (adet - 1))) : 0, x = new Float32Array(PARCA);
    // Kısa ses baştan yinelenir, artan yer boş kalır.
    const dolu = boy >= PARCA ? PARCA : Math.floor(PARCA / boy) * boy;
    for (let n = 0; n < dolu; n++) { let t = 0; for (const k of kanal) t += k[bas + n % boy]; x[n] = t / kanal.length; }
    parcalar.push(x);
  }
  isci ||= new Worker(new URL(import.meta.url), { type: "module" });
  const w = isci;
  return new Promise((tamam, olmadi) => {
    const zaman = setTimeout(() => birak(new Error("Çok uzun sürdü")), 180000);
    const birak = h => { clearTimeout(zaman); w.terminate(); if (isci === w) isci = null; olmadi(h); };
    w.onmessage = ({ data }) => { if (data.hata) return birak(new Error(data.hata)); clearTimeout(zaman); tamam(data); };
    w.onerror = o => birak(new Error(o.message || "Model açılamadı"));
    w.postMessage(parcalar, parcalar.map(p => p.buffer));
  });
}

// --- İşçi ---
const N = 1024, ADIM = 480, KARE = 1001, BANT = 64;
function melSuzgeci() {
  const mel = h => h < 1000 ? h * 3 / 200 : 15 + 27 * Math.log(h / 1000) / Math.log(6.4), hz = m => m < 15 ? m * 200 / 3 : 1000 * Math.exp((m - 15) * Math.log(6.4) / 27);
  const a = mel(50), b = mel(14000), n = Array.from({ length: BANT + 2 }, (_, i) => hz(a + (b - a) * i / (BANT + 1)));
  return Array.from({ length: BANT }, (_, i) => {
    const [s, o, t] = n.slice(i, i + 3), l = [];
    for (let k = 0; k <= N / 2; k++) { const f = k * HIZ / N, v = Math.min((f - s) / (o - s), (t - f) / (t - o)); if (v > 0) l.push([k, v * 2 / (t - s)]); }
    return l;
  });
}
function donusum(re, im) {
  for (let i = 1, j = 0; i < N; i++) {
    let b = N >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let boy = 2; boy <= N; boy *= 2) for (let k = 0; k < boy / 2; k++) {
    const c = Math.cos(2 * Math.PI * k / boy), s = -Math.sin(2 * Math.PI * k / boy);
    for (let i = k; i < N; i += boy) {
      const j = i + boy / 2, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c;
      re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y;
    }
  }
}
function ozellik(x, suzgec) {
  const cikis = new Float32Array(KARE * BANT), re = new Float64Array(N), im = new Float64Array(N), son = x.length - 1;
  for (let f = 0; f < KARE; f++) {
    for (let i = 0; i < N; i++) {
      let n = f * ADIM - N / 2 + i;
      if (n < 0) n = -n; else if (n > son) n = 2 * son - n;
      re[i] = x[n] * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0;
    }
    donusum(re, im);
    for (let b = 0; b < BANT; b++) {
      let t = 0;
      for (const [k, w] of suzgec[b]) t += (re[k] * re[k] + im[k] * im[k]) * w;
      cikis[f * BANT + b] = 10 * Math.log10(Math.max(t, 1e-10));
    }
  }
  return cikis;
}
if (typeof document === "undefined") {
  const kok = new URL("model/", import.meta.url).href;
  const hazir = (async () => {
    const ort = await import(kok + "ort.wasm.min.mjs");
    ort.env.wasm.wasmPaths = kok;
    ort.env.wasm.numThreads = 1;
    const [oturum, bas] = await Promise.all([ort.InferenceSession.create(kok + "clap.onnx", { executionProviders: ["wasm"] }), fetch(kok + "duygu.json").then(c => c.json())]);
    return { ort, oturum, bas, suzgec: melSuzgeci() };
  })();
  hazir.catch(() => {});
  self.onmessage = async ({ data }) => {
    try {
      const { ort, oturum, bas, suzgec } = await hazir, top = new Float64Array(512);
      const birim = v => { const u = Math.hypot(...v); return v.map(x => x / u); };
      for (const x of data) {
        const { audio_embeds } = await oturum.run({ input_features: new ort.Tensor("float32", ozellik(x, suzgec), [1, 1, KARE, BANT]) });
        birim(audio_embeds.data).forEach((v, i) => { top[i] += v; });
      }
      const e = birim(top), s = bas.agirlik.map((w, i) => w.reduce((t, v, n) => t + v * e[n], bas.sabit[i])), enb = Math.max(...s), us = s.map(v => Math.exp(v - enb)), u = us.reduce((a, b) => a + b);
      const puan = us.map(v => v / u), [i, j] = puan.map((_, n) => n).sort((a, b) => puan[b] - puan[a]);
      self.postMessage({ mod: bas.duygular[i], ikinci: bas.duygular[j], emin: puan[i] >= .5, puan });
    } catch (h) { self.postMessage({ hata: String(h.message || h) }); }
  };
}
