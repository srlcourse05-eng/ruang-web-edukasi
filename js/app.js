// ===== BLOK: SCRIPT_CORE =====
const KUNCI_TOKEN = 'srl_token';
const URL_XLSX = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
const KOLOM = ['ID Katalog', 'Jenis Web', 'Judul Web', 'Mata Pelajaran', 'Kategori Kelas', 'Link Website', 'Gambar Cover', 'Tanggal Dibuat', 'Tanggal Diubah', 'Kode Katalog'];
const WARNA = ['#2563eb', '#f97316', '#16a34a', '#a855f7', '#e11d48', '#0891b2', '#ca8a04'];

const $ = id => document.getElementById(id);
const semua = s => Array.from(document.querySelectorAll(s));
const teks = v => String(v === null || v === undefined ? '' : v).toLowerCase();
const esc = v => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let token = '';
let data = null;
let kelasDipilih = '';
let idEdit = '';
let coverBaru = '';
let rasioCoverBaru = 0;
let hapusCover = false;
let logoBaru = '';
let barisImpor = [];
let hasilCek = [];
let idImporBaru = [];
let urutanCover = 0;
let fileCover = null;
let tahap = 1;
let aksiTanya = null;
let jedaCari = null;
let jedaToast = null;

function tampilkanToast(pesan, jenis) {
  const t = $('toast');
  t.textContent = pesan;
  t.className = jenis === 'error' ? 'error' : '';
  clearTimeout(jedaToast);
  jedaToast = setTimeout(() => t.classList.add('disembunyikan'), 4500);
}

function panggil(nama, ...args) {
  return kirimApi(nama, args).then(res => {
    if (res && res.ok) return res.data;
    if (res && res.sesiHabis) keluarKeLogin(res.pesan);
    else tampilkanToast((res && res.pesan) || 'Terjadi kesalahan.', 'error');
    throw new Error(res && res.pesan);
  }, err => {
    tampilkanToast(err.message || 'Gagal menghubungi server.', 'error');
    throw err;
  });
}

async function denganLoading(btn, teksProses, kerja) {
  const asli = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = teksProses;
  try { return await kerja(); } catch (e) { return null; }
  finally { btn.disabled = false; btn.innerHTML = asli; }
}

function togglePassword(idInput, btn) {
  const inp = $(idInput);
  const tersembunyi = inp.type === 'password';
  inp.type = tersembunyi ? 'text' : 'password';
  btn.querySelector('use').setAttribute('href', tersembunyi ? '#icon-eye-off' : '#icon-eye');
}

function tutupModal() {
  semua('.tirai').forEach(el => el.classList.add('disembunyikan'));
}

function bukaModal(id) {
  tutupModal();
  $(id).classList.remove('disembunyikan');
}

// input: undefined = konfirmasi biasa, string = minta teks
function tanya(judul, isi, input, aksi) {
  $('tanya-judul').textContent = judul;
  $('tanya-teks').textContent = isi;
  const kotak = $('tanya-input');
  const pakaiInput = typeof input === 'string';
  kotak.classList.toggle('disembunyikan', !pakaiInput);
  kotak.required = pakaiInput;
  kotak.value = pakaiInput ? input : '';
  $('btn-ya').textContent = pakaiInput ? 'Simpan' : 'Ya, hapus';
  aksiTanya = aksi;
  bukaModal('modal-tanya');
}

function terapkanInfo(info) {
  const gambar = /^data:image\//.test(info.logo) ? '<img src="' + esc(info.logo) + '" alt="Logo bimbel">' : '<svg class="ikon"><use href="#icon-buku"></use></svg>';
  semua('.tempat-logo').forEach(el => { el.innerHTML = gambar; });
  $('pratinjau-logo').innerHTML = gambar;
  semua('.tempat-nama').forEach(el => { el.textContent = info.nama; });
}

// Token di halaman login selalu diambil dari pengaturan Admin.
function muatInfoPublik() {
  return panggil('publikInfo').then(info => {
    terapkanInfo(info);
    $('token-tampil').textContent = info.token;
    $('kotak-token').classList.toggle('disembunyikan', !info.token);
  }).catch(() => {});
}

function salinToken() {
  salinTeks($('token-tampil').textContent, 'Token disalin. Tempel di kolom Token masuk.');
}

function salinTeks(nilai, pesanBerhasil) {
  const berhasil = () => tampilkanToast(pesanBerhasil);
  const caraLama = () => {
    const kotak = document.createElement('textarea');
    kotak.value = nilai;
    document.body.appendChild(kotak);
    kotak.select();
    const ok = document.execCommand('copy');
    kotak.remove();
    if (ok) berhasil(); else tampilkanToast('Gagal menyalin. Salin teksnya secara manual.', 'error');
  };
  if (navigator.clipboard) navigator.clipboard.writeText(nilai).then(berhasil, caraLama);
  else caraLama();
}

function keluarKeLogin(pesan) {
  token = '';
  try { sessionStorage.removeItem(KUNCI_TOKEN); } catch (e) { /* abaikan */ }
  data = null; kelasDipilih = ''; idEdit = ''; coverBaru = ''; logoBaru = '';
  barisImpor = []; hasilCek = []; aksiTanya = null;
  semua('#halaman-utama tbody, [data-kosongkan]').forEach(el => { el.innerHTML = ''; });
  semua('#halaman-utama input, .tirai input').forEach(el => { if (el.type !== 'checkbox') el.value = ''; });
  tutupModal();
  $('halaman-utama').classList.add('disembunyikan');
  $('halaman-login').classList.remove('disembunyikan');
  $('form-pengguna').reset();
  muatInfoPublik();
  if (pesan) tampilkanToast(pesan, 'error');
}

async function muat(awal) {
  data = awal || await panggil('muatAwal', token);
  const admin = data.role === 'Admin';
  $('halaman-login').classList.add('disembunyikan');
  $('halaman-utama').classList.remove('disembunyikan');
  $('halaman-utama').classList.toggle('mode-admin', admin);
  semua('.sidebar').forEach(el => el.classList.toggle('disembunyikan', !admin));
  $('nama-akun').textContent = data.nama;
  terapkanInfo(data.info);
  if (admin) {
    $('input-token-baru').value = data.tokenPengguna;
    $('wa-saluran').value = data.linkSaluran;
    $('wa-aplikasi').value = data.linkAplikasi;
    bukaMenu('katalog');
  } else {
    semua('.menu').forEach(el => el.classList.toggle('disembunyikan', el.id !== 'menu-jelajah'));
    $('sapaan').textContent = 'Halo, ' + data.nama + '! 🎒';
  }
  gambarSemua();
}

function bukaMenu(nama) {
  semua('.menu').forEach(el => el.classList.toggle('disembunyikan', el.id !== 'menu-' + nama));
  semua('.nav-item[data-menu]').forEach(el => el.classList.toggle('aktif', el.dataset.menu === nama));
}

function gambarSemua() {
  if (data.role === 'Admin') { gambarTabel(); gambarMaster(); }
  else { gambarSaringan(); gambarKartu(); }
}

async function masuk(jenis, nama, kunci, tombol) {
  await denganLoading(tombol, 'Memeriksa...', async () => {
    const hasil = await panggil('login', jenis, nama, kunci);
    token = hasil.token;
    try { sessionStorage.setItem(KUNCI_TOKEN, token); } catch (e) { /* abaikan */ }
    $('input-password').value = '';
    $('form-pengguna').reset();
    tutupModal();
    await muat(hasil.awal);
  });
}

// ===== BLOK: TAMPILAN_DATA =====
const namaMapel = id => (data.mapel.find(m => m.id === id) || { nama: '-' }).nama;
const daftarNamaKelas = ids => data.kelas.filter(k => ids.indexOf(k.id) > -1).map(k => k.nama);

// Cover Google Drive ditampilkan lewat server gambar Google (lebih cepat) dalam ukuran kecil sesuai kebutuhan.
function coverCepat(url, lebar) {
  const m = String(url).match(/^https:\/\/drive\.google\.com\/thumbnail\?id=([\w-]+)/);
  return m ? 'https://lh3.googleusercontent.com/d/' + m[1] + '=w' + lebar : url;
}

function rasioCover(url) {
  const m = String(url).match(/#r=([\d.]+)$/);
  return m ? Number(m[1]) : 0.75;
}

function coverDari(item) {
  if (/^(https?:\/\/|data:image\/)/i.test(item.cover)) return item.cover;
  const i = Math.max(data.mapel.findIndex(m => m.id === item.idMapel), 0);
  return coverBawaan(WARNA[i % WARNA.length]);
}

function coverBawaan(warna) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><rect width="300" height="400" fill="' + warna + '"/><circle cx="262" cy="46" r="70" fill="#fff" opacity=".18"/><circle cx="36" cy="368" r="90" fill="#fff" opacity=".14"/><rect x="44" y="44" width="212" height="312" rx="12" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/><path d="M150 168c-18-14-45-18-74-13v82c29-5 56-1 74 13 18-14 45-18 74-13v-82c-29-5-56-1-74 13z" fill="#fff"/><path d="M150 168v82M94 180c14-1 28 1 40 6M94 200c14-1 28 1 40 6M206 180c-14-1-28 1-40 6M206 200c-14-1-28 1-40 6" stroke="' + warna + '" stroke-width="6" stroke-linecap="round" fill="none"/></svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const linkAman = v => /^https?:\/\//i.test(v) ? v : '#';

// Katalog yang kodenya belum ada atau belum memuat huruf jenis + huruf mapel saat ini.
function perluKode(k) {
  if (!k.kode) return true;
  const j = (data.kodeJenis || []).find(e => teks(e.jenis) === teks(k.jenis));
  const m = data.mapel.find(x => x.id === k.idMapel);
  if (!j || !m || !m.kode) return false;
  return !new RegExp('^' + j.kode + m.kode + '\\d+$').test(k.kode);
}

function gambarRekap() {
  $('btn-kode-otomatis').classList.toggle('disembunyikan', !data.katalog.some(perluKode));
  const hitung = id => data.katalog.filter(k => k.idMapel === id).length;
  const lain = data.katalog.filter(k => !data.mapel.some(m => m.id === k.idMapel)).length;
  const item = (nama, n, warna) => '<div class="rekap-item' + (n ? '' : ' rekap-nol') + '"><span style="color:' + warna + '">●</span>' + esc(nama) + '<b>' + n + '</b></div>';
  $('rekap-katalog').innerHTML = '<div class="rekap-item rekap-total">Total katalog<b>' + data.katalog.length + '</b></div>' +
    data.mapel.map((m, i) => item(m.nama, hitung(m.id), WARNA[i % WARNA.length])).join('') +
    (lain ? item('Lainnya', lain, '#566889') : '');
}

// Mengisi ulang pilihan jenis (dari data katalog) tanpa menghilangkan pilihan yang sedang aktif.
function isiPilihanJenis(el) {
  const pilih = el.value;
  const jenis = Array.from(new Set(data.katalog.map(k => k.jenis).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }));
  el.innerHTML = '<option value="">Semua jenis web</option>' + jenis.map(j => '<option value="' + esc(j) + '">' + esc(j) + '</option>').join('');
  el.value = jenis.indexOf(pilih) > -1 ? pilih : '';
}

// Dikelompokkan per jenis web (urutan jenis diatur Admin), di dalamnya nomor kode kecil lebih dulu, lalu judul A-Z.
function bandingKatalog(x, y) {
  const posisi = k => { const i = (data.kodeJenis || []).findIndex(e => teks(e.jenis) === teks(k.jenis)); return i < 0 ? 999 : i; };
  const g = posisi(x) - posisi(y);
  if (g) return g;
  const a = x.nomor || 0, b = y.nomor || 0;
  if (a && b && a !== b) return a - b;
  if (a && !b) return -1;
  if (!a && b) return 1;
  return x.judul.localeCompare(y.judul, 'id', { numeric: true, sensitivity: 'base' });
}

function gambarTabel() {
  gambarRekap();
  isiPilihanJenis($('saring-jenis-admin'));
  const q = teks($('cari-admin').value).trim();
  const jenis = $('saring-jenis-admin').value;
  let daftar = data.katalog.filter(k => teks(k.judul).includes(q) && (!jenis || k.jenis === jenis));
  if ($('urut-admin').value === 'tampil') {
    const posisi = id => { const i = data.mapel.findIndex(m => m.id === id); return i < 0 ? 999 : i; };
    daftar = daftar.slice().sort((x, y) => posisi(x.idMapel) - posisi(y.idMapel) || bandingKatalog(x, y));
  }
  $('tabel-katalog').innerHTML = daftar.map(k =>
    '<tr><td data-label="Cover"><img class="thumb" referrerpolicy="no-referrer" loading="lazy" decoding="async" style="aspect-ratio:' + rasioCover(k.cover) + '" src="' + esc(coverCepat(coverDari(k), 160)) + '" data-asal="' + esc(coverDari(k)) + '" alt=""></td>' +
    '<td data-label="Judul"><b>' + esc(k.judul) + '</b></td><td data-label="Jenis">' + esc(k.jenis) + '</td>' +
    '<td data-label="Mapel">' + esc(namaMapel(k.idMapel)) + '</td><td data-label="Kelas">' + esc(daftarNamaKelas(k.kelas).join(', ')) + '</td>' +
    '<td data-label="Kode"><b>' + esc(k.kode || '-') + '</b></td>' +
    '<td data-label="Link"><a target="_blank" rel="noopener noreferrer" href="' + esc(linkAman(k.link)) + '">Buka</a></td>' +
    '<td><div class="aksi"><button type="button" class="tombol tombol-hijau tombol-kecil" data-bagi="' + esc(k.id) + '">Bagikan</button><button type="button" class="tombol tombol-garis tombol-kecil" data-ubah="' + esc(k.id) + '">Edit</button>' +
    '<button type="button" class="tombol tombol-bahaya tombol-kecil" data-hapus="' + esc(k.id) + '">Hapus</button></div></td></tr>'
  ).join('') || '<tr><td colspan="8" class="tabel-kosong">' + ((q || jenis) ? 'Tidak ada judul yang cocok.' : 'Belum ada katalog. Klik Tambah Katalog atau Import Excel.') + '</td></tr>';
}

function gambarKodeJenis() {
  const jumlah = j => data.katalog.filter(k => teks(k.jenis) === teks(j)).length;
  $('daftar-kode').innerHTML = (data.kodeJenis || []).map((e, i) =>
    '<li><span>' + esc(e.jenis) + ' &rarr; <b>' + esc(e.kode) + '</b> <span class="petunjuk">(' + jumlah(e.jenis) + ' katalog)</span></span><div class="aksi"><button type="button" class="tombol tombol-garis tombol-kecil" data-geser="naik" data-jenis="' + esc(e.jenis) + '" aria-label="Naikkan ' + esc(e.jenis) + '"' + (i === 0 ? ' disabled' : '') + '>&uarr;</button><button type="button" class="tombol tombol-garis tombol-kecil" data-geser="turun" data-jenis="' + esc(e.jenis) + '" aria-label="Turunkan ' + esc(e.jenis) + '"' + (i === data.kodeJenis.length - 1 ? ' disabled' : '') + '>&darr;</button><button type="button" class="tombol tombol-garis tombol-kecil" data-kodejenis="' + esc(e.jenis) + '">Edit</button></div></li>'
  ).join('') || '<li><span class="petunjuk">Muncul otomatis setelah katalog pertama disimpan.</span></li>';
}

function gambarMaster() {
  gambarKodeJenis();
  ['kelas', 'mapel'].forEach(jenis => {
    $('daftar-' + jenis).innerHTML = data[jenis].map(x =>
      '<li><span>' + esc(x.nama) + (jenis === 'mapel' && x.kode ? ' <b>(' + esc(x.kode) + ')</b>' : '') + '</span><div class="aksi">' +
      (jenis === 'mapel' ? '<button type="button" class="tombol tombol-garis tombol-kecil" data-aksi="kode" data-jenis="mapel" data-id="' + esc(x.id) + '">Kode</button>' : '') +
      '<button type="button" class="tombol tombol-garis tombol-kecil" data-aksi="ubah" data-jenis="' + jenis + '" data-id="' + esc(x.id) + '">Edit</button>' +
      '<button type="button" class="tombol tombol-bahaya tombol-kecil" data-aksi="hapus" data-jenis="' + jenis + '" data-id="' + esc(x.id) + '">Hapus</button></div></li>'
    ).join('') || '<li><span class="petunjuk">Belum ada data.</span></li>';
  });
}

function gambarSaringan() {
  const pilih = $('saring-mapel').value;
  $('saring-mapel').innerHTML = '<option value="">Semua mata pelajaran</option>' + data.mapel.map(m => '<option value="' + esc(m.id) + '">' + esc(m.nama) + '</option>').join('');
  $('saring-mapel').value = data.mapel.some(m => m.id === pilih) ? pilih : '';
  isiPilihanJenis($('saring-jenis'));
  if (!data.kelas.some(k => k.id === kelasDipilih)) kelasDipilih = '';
  $('chip-kelas').innerHTML = [{ id: '', nama: 'Semua kelas' }].concat(data.kelas).map(k =>
    '<button type="button" class="chip' + (k.id === kelasDipilih ? ' aktif' : '') + '" aria-pressed="' + (k.id === kelasDipilih) + '" data-kelas="' + esc(k.id) + '">' + esc(k.nama) + '</button>').join('');
}

function gambarKartu() {
  const q = teks($('cari-pengguna').value).trim();
  const mapel = $('saring-mapel').value;
  const jenis = $('saring-jenis').value;
  const daftar = data.katalog.filter(k => teks(k.judul).includes(q) && (!mapel || k.idMapel === mapel) && (!jenis || k.jenis === jenis) && (!kelasDipilih || k.kelas.indexOf(kelasDipilih) > -1));
  let nomorKartu = 0;
  const kosong = '<div class="kartu kosong"><svg viewBox="0 0 200 150" aria-hidden="true"><ellipse cx="100" cy="138" rx="80" ry="9" fill="#cfe6ff"/><rect x="40" y="66" width="90" height="66" rx="8" fill="#ffc93c"/><path d="M52 82h50M52 96h62M52 110h40" stroke="#92400e" stroke-width="6" stroke-linecap="round"/><circle cx="125" cy="55" r="36" fill="#dbeafe" stroke="#2563eb" stroke-width="9"/><path d="M151 82l28 30" stroke="#f97316" stroke-width="12" stroke-linecap="round"/></svg><h3>' +
    (data.katalog.length ? 'Website edukatif belum tersedia untuk pencarian ini' : 'Belum ada katalog website. Tunggu ya!') + '</h3></div>';
  const kartu = k =>
    '<a class="kartu-web" target="_blank" rel="noopener noreferrer" href="' + esc(linkAman(k.link)) + '">' +
    '<span class="sampul" style="aspect-ratio:' + rasioCover(k.cover) + '"><img referrerpolicy="no-referrer" alt="" width="300" height="' + Math.round(300 / rasioCover(k.cover)) + '"' +
    (nomorKartu++ < 8 ? ' fetchpriority="' + (nomorKartu < 5 ? 'high' : 'auto') + '"' : ' loading="lazy"') + ' decoding="async" src="' + esc(coverCepat(coverDari(k), 400)) + '" data-asal="' + esc(coverDari(k)) + '"></span><div class="isi">' + (k.kode ? '<div class="kode-kat">' + esc(k.kode) + '</div>' : '') + '<h3>' + esc(k.judul) + '</h3>' +
    '<span class="badge badge-jenis">' + esc(k.jenis) + '</span><div>' +
    daftarNamaKelas(k.kelas).map(n => '<span class="badge">' + esc(n) + '</span>').join('') + '</div></div></a>';
  // Dikelompokkan sesuai urutan mata pelajaran di data master; di dalamnya mengikuti Nomor Urutan, lalu judul A-Z.
  const urut = daftar.slice().sort(bandingKatalog);
  const kelompok = data.mapel.map((m, i) => ({ nama: m.nama, warna: WARNA[i % WARNA.length], isi: urut.filter(k => k.idMapel === m.id) }));
  const lain = urut.filter(k => !data.mapel.some(m => m.id === k.idMapel));
  if (lain.length) kelompok.push({ nama: 'Lainnya', warna: '#566889', isi: lain });
  $('grid-web').innerHTML = kelompok.filter(g => g.isi.length).map(g =>
    '<section class="kelompok"><h2 class="judul-kelompok" style="background:' + g.warna + '">' + esc(g.nama) +
    '<span class="jumlah">' + g.isi.length + ' website</span></h2><div class="grid-web">' + g.isi.map(kartu).join('') + '</div></section>'
  ).join('') || kosong;
}

// Gambar: bila jalur cepat gagal, pakai alamat asli; setelah termuat, bentuk bingkai disesuaikan dengan gambar.
document.addEventListener('error', e => {
  const g = e.target;
  if (g.tagName === 'IMG' && g.dataset.asal && g.src !== g.dataset.asal) g.src = g.dataset.asal;
}, true);
document.addEventListener('load', e => {
  const g = e.target;
  if (g.tagName !== 'IMG') return;
  const bingkai = g.closest('.sampul');
  if (bingkai) {
    if (g.naturalWidth && g.naturalHeight) bingkai.style.aspectRatio = g.naturalWidth + '/' + g.naturalHeight;
    bingkai.classList.add('siap');
  }
}, true);

// ===== BLOK: SCRIPT_KATALOG =====
function perbaruiPratinjauKode() {
  const jenis = teks($('k-jenis').value).trim();
  const e = (data.kodeJenis || []).find(x => teks(x.jenis) === jenis);
  const m = data.mapel.find(x => x.id === $('k-mapel').value);
  const lama = data.katalog.find(x => x.id === idEdit);
  const no = Number($('k-urutan').value);
  const awalan = (e ? e.kode : '(huruf jenis)') + (m ? m.kode : '(huruf mapel)');
  let kode;
  if (e && m && no) kode = awalan + String(no).padStart(3, '0');
  else if (e && m && lama && lama.kode.indexOf(awalan) === 0) kode = lama.kode;
  else kode = awalan + (no ? String(no).padStart(3, '0') : '(nomor otomatis)');
  $('k-kode-prev').textContent = kode;
}

function bukaFormKatalog(id) {
  const k = data.katalog.find(x => x.id === id) || { id: '', jenis: '', judul: '', idMapel: '', link: '', cover: '', kelas: [], nomor: 0, kode: '' };
  idEdit = k.id; coverBaru = ''; hapusCover = false;
  $('judul-form').textContent = idEdit ? 'Edit Katalog' : 'Tambah Katalog';
  $('k-jenis').value = k.jenis;
  $('k-judul').value = k.judul;
  $('k-link').value = k.link;
  $('k-cover').value = '';
  $('saran-jenis').innerHTML = Array.from(new Set(data.katalog.map(x => x.jenis))).map(j => '<option value="' + esc(j) + '">').join('');
  $('k-mapel').innerHTML = '<option value="">Pilih mata pelajaran</option>' + data.mapel.map(m => '<option value="' + esc(m.id) + '">' + esc(m.nama) + '</option>').join('');
  $('k-mapel').value = k.idMapel;
  $('k-urutan').value = k.nomor || '';
  perbaruiPratinjauKode();
  $('k-kelas').innerHTML = data.kelas.map(x => '<label><input type="checkbox" value="' + esc(x.id) + '"' + (k.kelas.indexOf(x.id) > -1 ? ' checked' : '') + '>' + esc(x.nama) + '</label>').join('');
  $('k-pratinjau').src = coverCepat(coverDari(k), 400);
  bukaModal('modal-katalog');
}

// Memperkecil gambar di browser sebelum diunggah, bentuk aslinya dipertahankan.
function kecilkanGambar(file, lebar, tinggi, tipe) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) return reject(new Error('Pilih gambar PNG, JPG, atau WEBP.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      rasioCoverBaru = img.width / img.height;
      const skala = Math.min(lebar / img.width, tinggi / img.height, 1);
      c.width = Math.max(1, Math.round(img.width * skala));
      c.height = Math.max(1, Math.round(img.height * skala));
      const g = c.getContext('2d');
      if (tipe === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL(tipe, 0.85));
    };
    img.onerror = () => reject(new Error('Gambar tidak bisa dibaca.'));
    img.src = url;
  });
}

async function simpanFormKatalog(e) {
  e.preventDefault();
  const kelas = semua('#k-kelas input:checked').map(c => c.value);
  if (!kelas.length) return tampilkanToast('Pilih minimal satu kelas.', 'error');
  const isi = { id: idEdit, jenis: $('k-jenis').value, judul: $('k-judul').value, idMapel: $('k-mapel').value, link: $('k-link').value.trim(), kelas: kelas, nomor: $('k-urutan').value, coverBaru: coverBaru, coverRasio: rasioCoverBaru, hapusCover: hapusCover };
  await denganLoading($('btn-simpan-katalog'), 'Menyimpan...', async () => {
    const baru = await panggil('simpanKatalog', token, isi);
    data.kodeJenis = baru.kodeJenis;
    delete baru.kodeJenis;
    const i = data.katalog.findIndex(k => k.id === baru.id);
    if (i > -1) data.katalog[i] = baru; else data.katalog.unshift(baru);
    gambarTabel();
    gambarKodeJenis();
    tutupModal();
    tampilkanToast('Katalog tersimpan.');
    if (!isi.id) bukaBagikan([baru]);
  });
}

// ===== BLOK: SCRIPT_BAGIKAN =====
function pesanWA(daftar) {
  const app = data.linkAplikasi;
  const baris = ['📚 *Website belajar baru di ' + data.info.nama + '!*'];
  daftar.slice(0, 10).forEach(k => {
    baris.push('', '*' + k.judul + '*', 'Mata pelajaran: ' + namaMapel(k.idMapel), 'Untuk: ' + daftarNamaKelas(k.kelas).join(', '));
    if (!app) baris.push(k.link);
  });
  if (daftar.length > 10) baris.push('', 'dan ' + (daftar.length - 10) + ' website lainnya.');
  if (app) baris.push('', 'Buka di Ruang Web Edukatif:', app);
  return baris.join('\n');
}

function perbaruiLinkChat() {
  $('link-chat').href = 'https://wa.me/?text=' + encodeURIComponent($('bagi-pesan').value);
}

// Cover disiapkan sebagai JPG karena WhatsApp tidak menerima semua format gambar.
function keJpg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0);
      resolve(c.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = reject;
    img.src = src;
  });
}

async function siapkanCover(k) {
  const tombol = $('link-unduh-cover');
  const urutan = ++urutanCover;
  $('bagi-gambar').src = coverDari(k);
  tombol.removeAttribute('href');
  tombol.removeAttribute('download');
  tombol.classList.add('disembunyikan');
  $('btn-bagi-gambar').classList.remove('disembunyikan');
  $('btn-bagi-gambar').disabled = true;
  $('btn-bagi-gambar').textContent = 'Menyiapkan cover...';
  fileCover = null;
  try {
    let src = coverDari(k);
    if (/^https?:/i.test(src)) src = await panggil('ambilCover', token, k.id);
    const jpg = src ? await keJpg(src) : '';
    if (urutan !== urutanCover) return;
    if (jpg) {
      tombol.href = jpg;
      tombol.download = 'cover-' + k.id + '.jpg';
      tombol.textContent = 'Unduh Cover';
      const biner = atob(jpg.split(',')[1]);
      fileCover = new File([Uint8Array.from(biner, c => c.charCodeAt(0))], tombol.download, { type: 'image/jpeg' });
    } else {
      tombol.href = k.cover;
      tombol.textContent = 'Buka Cover lalu Simpan';
    }
    tombol.target = jpg ? '' : '_blank';
    if (fileCover && navigator.share && navigator.canShare && navigator.canShare({ files: [fileCover] })) {
      $('btn-bagi-gambar').disabled = false;
      $('btn-bagi-gambar').textContent = 'Bagikan Cover + Pesan';
      $('link-chat').classList.add('disembunyikan');
      $('bagi-petunjuk').textContent = 'Klik Bagikan Cover + Pesan, lalu pilih WhatsApp. Pesan juga disalin; tempel jika keterangan fotonya kosong.';
    } else {
      bagikanManual();
    }
  } catch (e) {
    if (urutan === urutanCover) bagikanManual();
  }
}

// Cadangan bila perangkat tidak bisa melampirkan gambar secara langsung.
function bagikanManual() {
  $('btn-bagi-gambar').classList.add('disembunyikan');
  $('link-unduh-cover').classList.toggle('disembunyikan', !$('link-unduh-cover').hasAttribute('href'));
  $('link-chat').classList.remove('disembunyikan');
  $('bagi-petunjuk').textContent = 'Perangkat ini tidak bisa melampirkan cover otomatis. Coba lewat Chrome di HP, atau unduh cover lalu lampirkan di WhatsApp dan tempel pesannya.';
}

function bagikanGambar() {
  const pesan = $('bagi-pesan').value;
  salinTeks(pesan, 'Pesan disalin.');
  navigator.share({ files: [fileCover], text: pesan }).catch(e => {
    if (e.name !== 'AbortError') bagikanManual();
  });
}

function bukaBagikan(daftar) {
  $('bagi-cover').classList.toggle('disembunyikan', daftar.length !== 1);
  $('btn-bagi-gambar').classList.add('disembunyikan');
  $('link-chat').classList.remove('disembunyikan');
  const saluran = /^https:\/\//i.test(data.linkSaluran) ? data.linkSaluran : '';
  $('bagi-pesan').value = pesanWA(daftar);
  perbaruiLinkChat();
  $('link-saluran').classList.toggle('disembunyikan', !saluran);
  if (saluran) $('link-saluran').href = saluran;
  $('bagi-petunjuk').textContent = saluran ? 'Untuk Saluran: klik Salin & Buka Saluran, tempel pesannya, lalu kirim.' : 'Isi Link Saluran WA di menu Pengaturan agar tombol buka Saluran muncul.';
  if (daftar.length === 1) siapkanCover(daftar[0]);
  else urutanCover++;
  bukaModal('modal-bagi');
}

// ===== BLOK: SCRIPT_EXCEL =====
function muatXlsx() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = URL_XLSX;
    s.onload = resolve;
    s.onerror = () => { s.remove(); tampilkanToast('Pustaka Excel gagal dimuat. Periksa koneksi internet.', 'error'); reject(new Error('xlsx')); };
    document.head.appendChild(s);
  });
}

function buatBuku(baris) {
  const buku = XLSX.utils.book_new();
  const lembar = XLSX.utils.aoa_to_sheet([KOLOM].concat(baris));
  lembar['!cols'] = [12, 20, 32, 22, 30, 42, 42, 20, 20, 14].map(w => ({ wch: w }));
  XLSX.utils.book_append_sheet(buku, lembar, 'Katalog');
  return buku;
}

async function eksporExcel() {
  await denganLoading($('btn-ekspor'), 'Menyiapkan...', async () => {
    await muatXlsx();
    data = await panggil('muatAwal', token);
    gambarSemua();
    const baris = data.katalog.slice().reverse().map(k => [k.id, k.jenis, k.judul, namaMapel(k.idMapel), daftarNamaKelas(k.kelas).join(', '), k.link, k.cover, k.dibuat, k.diubah, k.kode || '']);
    XLSX.writeFile(buatBuku(baris), 'Data_Katalog_Ruang_Web_Edukatif.xlsx');
  });
}

async function unduhTemplate() {
  await denganLoading($('btn-template'), 'Menyiapkan...', async () => {
    await muatXlsx();
    const buku = buatBuku([]);
    const n = Math.max(data.mapel.length, data.kelas.length);
    const petunjuk = [['Mata Pelajaran yang tersedia', 'Kelas yang tersedia', 'Cara mengisi']];
    const cara = ['Isi data pada sheet Katalog, mulai baris 2.', 'ID Katalog kosong = katalog baru. ID yang sudah ada = diperbarui.', 'Beberapa kelas dipisah koma, contoh: Kelas 1, Kelas 2', 'Link diawali http:// atau https://', 'Gambar Cover boleh kosong atau berisi URL gambar.', 'Kolom tanggal diisi otomatis oleh aplikasi.', 'Kode Katalog (opsional): contoh BD001. Huruf mengikuti jenis web, kosongkan agar otomatis. Nomor kecil tampil paling atas.'];
    for (let i = 0; i < Math.max(n, cara.length); i++) {
      petunjuk.push([data.mapel[i] ? data.mapel[i].nama : '', data.kelas[i] ? data.kelas[i].nama : '', cara[i] || '']);
    }
    const lembar = XLSX.utils.aoa_to_sheet(petunjuk);
    lembar['!cols'] = [{ wch: 30 }, { wch: 22 }, { wch: 68 }];
    XLSX.utils.book_append_sheet(buku, lembar, 'Petunjuk');
    XLSX.writeFile(buku, 'Template_Katalog_Ruang_Web_Edukatif.xlsx');
  });
}

function aturTahap(n, isi, tombol) {
  tahap = n;
  semua('#tahapan li').forEach((li, i) => { li.className = i + 1 === n ? 'aktif' : i + 1 < n ? 'lewat' : ''; });
  $('isi-pilih').classList.toggle('disembunyikan', n !== 1);
  $('isi-impor').innerHTML = isi;
  const b = $('btn-lanjut-impor');
  b.classList.toggle('disembunyikan', !tombol);
  b.textContent = tombol || '';
}

function tabelImpor(kepala, baris) {
  return '<div class="gulir"><table><thead><tr>' + kepala.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + baris.join('') + '</tbody></table></div>';
}

async function bacaFile() {
  const file = $('file-impor').files[0];
  if (!file) return;
  try {
    if (!/\.xlsx$/i.test(file.name) || file.size > 3000000) throw new Error('Pilih file .xlsx berukuran maksimal 3 MB.');
    await muatXlsx();
    const buku = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const mentah = XLSX.utils.sheet_to_json(buku.Sheets[buku.SheetNames[0]], { header: 1, defval: '', blankrows: true, raw: false });
    const kepala = (mentah[0] || []).map(h => teks(h).trim());
    const kolom = n => kepala.indexOf(teks(n));
    const kurang = KOLOM.slice(1, 6).filter(n => kolom(n) < 0);
    if (kurang.length) throw new Error('Kolom tidak ditemukan: ' + kurang.join(', ') + '. Gunakan template.');
    barisImpor = mentah.slice(1).map((r, i) => {
      const v = n => kolom(n) < 0 ? '' : String(r[kolom(n)] === undefined ? '' : r[kolom(n)]).trim();
      return { baris: i + 2, id: v('ID Katalog'), jenis: v('Jenis Web'), judul: v('Judul Web'), mapel: v('Mata Pelajaran'), kelas: v('Kategori Kelas'), link: v('Link Website'), cover: v('Gambar Cover'), kode: kolom('Kode Katalog') < 0 ? undefined : v('Kode Katalog') };
    }).filter(r => [r.id, r.jenis, r.judul, r.mapel, r.kelas, r.link, r.cover].some(Boolean));
    if (!barisImpor.length) throw new Error('File tidak berisi data.');
    if (barisImpor.length > 500) throw new Error('Maksimal 500 baris sekali impor.');
    aturTahap(2, '<p><b>' + barisImpor.length + ' data</b> akan diperiksa.</p>' + tabelImpor(['Baris', 'Judul Web', 'Jenis', 'Mapel', 'Kelas', 'Link'], barisImpor.map(r =>
      '<tr><td>' + r.baris + '</td><td>' + esc(r.judul) + '</td><td>' + esc(r.jenis) + '</td><td>' + esc(r.mapel) + '</td><td>' + esc(r.kelas) + '</td><td class="tautan">' + esc(r.link) + '</td></tr>')), 'Validasi Data');
  } catch (e) {
    $('file-impor').value = '';
    if (e.message !== 'xlsx') tampilkanToast(e.message, 'error');
  }
}

function daftarSalah(daftar) {
  return tabelImpor(['Baris', 'Judul Web', 'Keterangan'], daftar.map(h =>
    '<tr><td>' + h.baris + '</td><td>' + esc(h.judul) + '</td><td>' + (h.salah.length ? '<span class="badge badge-salah">Gagal</span> ' + esc(h.salah.join('; ')) : '<span class="badge badge-jenis">Valid</span> ' + esc(h.aksi + (h.kode ? ' · ' + h.kode : ''))) + '</td></tr>'));
}

const angka = (n, label) => '<div class="angka"><b>' + n + '</b>' + label + '</div>';

async function lanjutImpor() {
  const b = $('btn-lanjut-impor');
  const sah = hasilCek.filter(h => !h.salah.length);
  if (tahap === 2) {
    await denganLoading(b, 'Memvalidasi...', async () => {
      hasilCek = await panggil('periksaImpor', token, barisImpor);
    }).then(() => {
      if (!hasilCek.length) return;
      const valid = hasilCek.filter(h => !h.salah.length).length;
      aturTahap(3, '<div class="ringkas">' + angka(valid, 'baris valid') + angka(hasilCek.length - valid, 'baris bermasalah') + '</div>' + daftarSalah(hasilCek), valid ? 'Lanjut' : '');
    });
  } else if (tahap === 3) {
    const perbarui = sah.filter(h => h.aksi === 'Perbarui').length;
    aturTahap(4, '<div class="ringkas">' + angka(sah.length - perbarui, 'katalog baru') + angka(perbarui, 'diperbarui') + angka(hasilCek.length - sah.length, 'dilewati') + '</div><p>Katalog lain yang tidak ada di file tidak akan diubah atau dihapus.</p>', 'Konfirmasi Import');
  } else if (tahap === 4) {
    $('btn-tutup-impor').disabled = true;
    await denganLoading(b, 'Mengimpor...', async () => {
      const sebelum = data.katalog.map(k => k.id);
      const r = await panggil('imporKatalog', token, barisImpor);
      data.katalog = r.katalog;
      idImporBaru = r.katalog.filter(k => sebelum.indexOf(k.id) < 0).map(k => k.id);
      gambarTabel();
      const gagal = hasilCek.filter(h => h.salah.length);
      aturTahap(5, '<div class="ringkas">' + angka(r.berhasil, 'berhasil diimpor') + angka(r.gagal, 'gagal') + '</div>' + (gagal.length ? daftarSalah(gagal) : '<p>Semua data berhasil masuk. 🎉</p>') +
        (idImporBaru.length ? '<p><button type="button" class="tombol tombol-hijau" id="btn-bagi-impor">Bagikan ' + idImporBaru.length + ' web baru ke WA</button></p>' : ''), '');
    });
    $('btn-tutup-impor').disabled = false;
  }
}

// ===== BLOK: SCRIPT_EVENT =====
$('form-pengguna').addEventListener('submit', e => {
  e.preventDefault();
  masuk('pengguna', $('input-nama').value, $('input-token').value, $('btn-masuk'));
});
$('form-admin').addEventListener('submit', e => {
  e.preventDefault();
  masuk('admin', '', $('input-password').value, $('btn-admin'));
});
$('btn-masuk-admin').addEventListener('click', () => { bukaModal('modal-admin'); $('input-password').focus(); });
$('btn-keluar').addEventListener('click', () => {
  const lama = token;
  keluarKeLogin();
  panggil('keluar', lama).catch(() => {});
});
semua('.tutup').forEach(b => b.addEventListener('click', tutupModal));
semua('.nav-item[data-menu]').forEach(b => b.addEventListener('click', () => bukaMenu(b.dataset.menu)));
$('btn-ke-password').addEventListener('click', () => { bukaMenu('atur'); $('pw-lama').focus(); });

$('btn-tambah').addEventListener('click', () => bukaFormKatalog(''));
$('k-jenis').addEventListener('input', perbaruiPratinjauKode);
$('k-urutan').addEventListener('input', perbaruiPratinjauKode);
$('k-mapel').addEventListener('change', perbaruiPratinjauKode);
$('btn-kode-otomatis').addEventListener('click', async () => {
  await denganLoading($('btn-kode-otomatis'), 'Memperbarui...', async () => {
    const r = await panggil('kodeOtomatis', token);
    data.katalog = r.katalog;
    data.kodeJenis = r.kodeJenis;
    data.mapel = r.mapel;
    gambarTabel();
    gambarMaster();
    tampilkanToast(r.jumlah + ' kode katalog diperbarui.');
  });
});
$('daftar-kode').addEventListener('click', async e => {
  const g = e.target.closest('button[data-geser]');
  if (g) {
    g.disabled = true;
    try {
      data.kodeJenis = (await panggil('geserJenis', token, g.dataset.jenis, g.dataset.geser)).kodeJenis;
      gambarKodeJenis();
      gambarTabel();
    } catch (err) { g.disabled = false; }
    return;
  }
  const b = e.target.closest('button[data-kodejenis]');
  if (!b) return;
  const jenis = b.dataset.kodejenis;
  const item = data.kodeJenis.find(x => x.jenis === jenis);
  tanya('Ubah kode huruf', 'Jenis: ' + jenis + '. Kode semua katalog jenis ini ikut berubah, nomornya tetap.', item.kode, async nilai => {
    const r = await panggil('simpanKodeJenis', token, jenis, nilai);
    data.kodeJenis = r.kodeJenis;
    data.katalog = r.katalog;
    gambarKodeJenis();
    gambarTabel();
    tampilkanToast('Kode huruf diperbarui.');
  });
});
$('isi-impor').addEventListener('click', e => {
  if (e.target.closest('#btn-bagi-impor')) bukaBagikan(data.katalog.filter(k => idImporBaru.indexOf(k.id) > -1));
});
$('bagi-pesan').addEventListener('input', perbaruiLinkChat);
$('btn-bagi-gambar').addEventListener('click', bagikanGambar);
$('btn-salin-pesan').addEventListener('click', () => salinTeks($('bagi-pesan').value, 'Pesan disalin.'));
$('link-saluran').addEventListener('click', () => salinTeks($('bagi-pesan').value, 'Pesan disalin. Tempel di Saluran.'));
$('form-wa').addEventListener('submit', async e => {
  e.preventDefault();
  await denganLoading($('btn-simpan-wa'), 'Menyimpan...', async () => {
    Object.assign(data, await panggil('simpanLinkWA', token, $('wa-saluran').value, $('wa-aplikasi').value));
    tampilkanToast('Link WhatsApp disimpan.');
  });
});
$('btn-ekspor').addEventListener('click', eksporExcel);
$('btn-template').addEventListener('click', unduhTemplate);
$('btn-impor').addEventListener('click', () => {
  barisImpor = []; hasilCek = [];
  $('file-impor').value = '';
  aturTahap(1, '', '');
  bukaModal('modal-impor');
});
$('file-impor').addEventListener('change', bacaFile);
$('btn-lanjut-impor').addEventListener('click', lanjutImpor);
$('form-katalog').addEventListener('submit', simpanFormKatalog);
$('k-cover').addEventListener('change', async () => {
  const file = $('k-cover').files[0];
  if (!file) return;
  try {
    coverBaru = await kecilkanGambar(file, 800, 1000, 'image/jpeg');
    hapusCover = false;
    $('k-pratinjau').src = coverBaru;
  } catch (e) { $('k-cover').value = ''; tampilkanToast(e.message, 'error'); }
});
$('btn-hapus-cover').addEventListener('click', () => {
  coverBaru = ''; hapusCover = true;
  $('k-cover').value = '';
  $('k-pratinjau').src = coverDari({ cover: '', idMapel: $('k-mapel').value });
});
$('tabel-katalog').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.bagi) return bukaBagikan(data.katalog.filter(x => x.id === b.dataset.bagi));
  if (b.dataset.ubah) return bukaFormKatalog(b.dataset.ubah);
  const k = data.katalog.find(x => x.id === b.dataset.hapus);
  tanya('Hapus katalog?', '"' + k.judul + '" juga akan hilang dari akun pengguna.', undefined, async () => {
    await panggil('hapusKatalog', token, k.id);
    data.katalog = data.katalog.filter(x => x.id !== k.id);
    gambarTabel();
    tampilkanToast('Katalog dihapus.');
  });
});
$('cari-admin').addEventListener('input', () => { clearTimeout(jedaCari); jedaCari = setTimeout(() => data && gambarTabel(), 250); });
$('cari-pengguna').addEventListener('input', () => { clearTimeout(jedaCari); jedaCari = setTimeout(() => data && gambarKartu(), 250); });
$('saring-mapel').addEventListener('change', gambarKartu);
$('saring-jenis').addEventListener('change', gambarKartu);
$('saring-jenis-admin').addEventListener('change', gambarTabel);
$('urut-admin').addEventListener('change', gambarTabel);
$('chip-kelas').addEventListener('click', e => {
  const b = e.target.closest('.chip');
  if (!b) return;
  kelasDipilih = b.dataset.kelas;
  gambarSaringan();
  gambarKartu();
});
$('btn-reset').addEventListener('click', () => {
  $('cari-pengguna').value = '';
  $('saring-mapel').value = '';
  $('saring-jenis').value = '';
  kelasDipilih = '';
  gambarSaringan();
  gambarKartu();
});

semua('.form-master').forEach(form => form.addEventListener('submit', async e => {
  e.preventDefault();
  const jenis = form.dataset.jenis;
  const input = form.querySelector('input');
  await denganLoading(form.querySelector('button'), 'Menyimpan...', async () => {
    data[jenis].push(await panggil('simpanMaster', token, jenis, '', input.value));
    input.value = '';
    gambarMaster();
    tampilkanToast('Data ditambahkan.');
  });
}));
$('menu-master').addEventListener('click', e => {
  const b = e.target.closest('button[data-aksi]');
  if (!b) return;
  const jenis = b.dataset.jenis;
  const item = data[jenis].find(x => x.id === b.dataset.id);
  if (b.dataset.aksi === 'kode') {
    tanya('Ubah kode huruf mapel', item.nama + '. Kode semua katalog mapel ini ikut berubah, nomornya tetap. 1 sampai 3 huruf.', item.kode || '', async nilai => {
      const r = await panggil('simpanKodeMapel', token, item.id, nilai);
      data.mapel = r.mapel;
      data.katalog = r.katalog;
      gambarMaster(); gambarTabel();
      tampilkanToast('Kode mapel diperbarui.');
    });
  } else if (b.dataset.aksi === 'ubah') {
    tanya('Edit nama', '', item.nama, async nama => {
      item.nama = (await panggil('simpanMaster', token, jenis, item.id, nama)).nama;
      gambarMaster(); gambarTabel();
      tampilkanToast('Nama diperbarui.');
    });
  } else {
    tanya('Hapus data?', 'Hapus "' + item.nama + '"?', undefined, async () => {
      await panggil('hapusMaster', token, jenis, item.id);
      data[jenis] = data[jenis].filter(x => x.id !== item.id);
      gambarMaster();
      tampilkanToast('Data dihapus.');
    });
  }
});
$('form-tanya').addEventListener('submit', async e => {
  e.preventDefault();
  await denganLoading($('btn-ya'), 'Memproses...', async () => {
    await aksiTanya($('tanya-input').value);
    tutupModal();
  });
});

$('file-logo').addEventListener('change', async () => {
  const file = $('file-logo').files[0];
  if (!file) return;
  try {
    for (const ukuran of [240, 160, 110]) {
      logoBaru = await kecilkanGambar(file, ukuran, ukuran, 'image/png');
      if (logoBaru.length <= 45000) break;
    }
    if (logoBaru.length > 45000) throw new Error('Logo terlalu rumit. Pilih gambar yang lebih sederhana.');
    $('pratinjau-logo').innerHTML = '<img src="' + esc(logoBaru) + '" alt="Pratinjau logo">';
    $('btn-simpan-logo').disabled = false;
  } catch (e) { logoBaru = ''; $('file-logo').value = ''; tampilkanToast(e.message, 'error'); }
});
$('form-logo').addEventListener('submit', async e => {
  e.preventDefault();
  if (!logoBaru) return;
  await denganLoading($('btn-simpan-logo'), 'Menyimpan...', async () => {
    data.info.logo = await panggil('simpanLogo', token, logoBaru);
    terapkanInfo(data.info);
    logoBaru = '';
    $('file-logo').value = '';
    tampilkanToast('Logo diperbarui.');
  });
  $('btn-simpan-logo').disabled = !logoBaru;
});
$('form-token').addEventListener('submit', async e => {
  e.preventDefault();
  await denganLoading($('btn-simpan-token'), 'Menyimpan...', async () => {
    $('input-token-baru').value = await panggil('simpanTokenPengguna', token, $('input-token-baru').value);
    tampilkanToast('Token pengguna diperbarui.');
  });
});
$('form-password').addEventListener('submit', async e => {
  e.preventDefault();
  if ($('pw-baru').value !== $('pw-ulang').value) return tampilkanToast('Konfirmasi password tidak sama.', 'error');
  await denganLoading($('btn-simpan-password'), 'Menyimpan...', async () => {
    await panggil('gantiPasswordSaya', token, $('pw-lama').value, $('pw-baru').value);
    e.target.reset();
    tampilkanToast('Password admin diperbarui.');
  });
});

// Katalog pengguna disegarkan otomatis dari Sheets.
function segarkan() {
  if (document.hidden) return;
  if (!token) return muatInfoPublik();
  if (!data || data.role !== 'Pengguna') return;
  panggil('muatAwal', token).then(d => {
    const tanda = x => JSON.stringify([x.katalog, x.mapel, x.kelas, x.kodeJenis, x.info.nama, x.info.logo.length]);
    if (tanda(d) === tanda(data)) return;
    data = d;
    terapkanInfo(d.info);
    gambarSemua();
  }).catch(() => {});
}
document.addEventListener('visibilitychange', segarkan);
setInterval(segarkan, 90000);

// ===== BLOK: SCRIPT_MULAI =====
$('btn-salin-token').addEventListener('click', salinToken);
// Nama kolom diacak agar browser tidak menyarankan nama yang pernah diketik.
$('input-nama').name = 'nama-' + Date.now();
muatInfoPublik();
try { token = sessionStorage.getItem(KUNCI_TOKEN) || ''; } catch (e) { token = ''; }
if (token) muat().catch(() => {});
