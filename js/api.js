// ============================================
// KOMUNIKASI KE BACKEND (Google Apps Script REST API)
// ============================================
// POST memakai text/plain agar browser tidak mengirim preflight CORS
// (Apps Script tidak menjawab OPTIONS). Token sesi dikirim di body, bukan di URL.
const BATAS_WAKTU_MS = 60000;

async function kirimApi(aksi, args) {
  if (!GAS_URL || GAS_URL.indexOf('https://script.google.com/') !== 0) {
    throw new Error('GAS_URL belum diisi. Buka js/config.js dan tempel URL /exec.');
  }
  const kendali = new AbortController();
  const timer = setTimeout(() => kendali.abort(), BATAS_WAKTU_MS);
  try {
    let res;
    if (aksi === 'publikInfo') {
      res = await fetch(GAS_URL + '?action=publikInfo', { signal: kendali.signal });
    } else {
      res = await fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: aksi, args: args || [] }),
        signal: kendali.signal
      });
    }
    if (!res.ok) throw new Error('Server menjawab dengan kode ' + res.status + '.');
    return await res.json();
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Server terlalu lama menjawab. Coba lagi.');
    if (e instanceof TypeError) throw new Error('Tidak dapat terhubung ke server. Periksa internet dan URL /exec.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
