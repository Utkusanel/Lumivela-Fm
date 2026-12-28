// Çalınan şarkıları cihazda saklar. İnternet yokken site ve daha önce çalınanlar açılır.
const DEPO = "lumivela-fm";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", o => o.waitUntil(clients.claim()));
self.addEventListener("fetch", o => {
  const yol = new URL(o.request.url);
  if (o.request.method !== "GET" || yol.origin !== location.origin) return;
  const sabit = yol.pathname.endsWith(".bin") && !yol.pathname.endsWith("/liste.bin");
  o.respondWith((async () => {
    const depo = await caches.open(DEPO), eski = async () => await depo.match(o.request) || depo.match(o.request, { ignoreSearch: true });
    // Şarkı dosyalarının adı içeriğine bağlı, değişmez. Ötekilerde önce yenisi denenir.
    if (sabit) { const e = await eski(); if (e) return e; }
    try {
      // Tarayıcı 10 dakikalık eski kopyayı göstermesin, sunucuya değişti mi diye sorsun.
      const c = await fetch(o.request, sabit ? {} : { cache: "no-cache" });
      if (c.status === 200) {
        const kopya = c.clone();
        await depo.delete(o.request, { ignoreSearch: true });
        await depo.put(o.request, kopya).catch(() => {});
      }
      return c;
    } catch (hata) {
      const e = await eski();
      if (e) return e;
      throw hata;
    }
  })());
});
// Sayfa güncel dosya adlarını gönderir, listede kalmayan eski şarkılar silinir.
self.addEventListener("message", o => o.waitUntil((async () => {
  const depo = await caches.open(DEPO), kalan = new Set([...o.data, "liste.bin"]);
  for (const k of await depo.keys()) {
    const ad = new URL(k.url).pathname.split("/").pop();
    if (ad.endsWith(".bin") && !kalan.has(ad)) await depo.delete(k);
  }
})()));
