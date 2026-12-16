# Panduan Instalasi — Ruang Web Edukatif S.R.L COURSE
Backend di Google Apps Script, frontend di GitHub Pages. Ikuti urut. Tanda ✅ = cara memastikan langkah berhasil.

## Isi paket
- `Kode.gs` — backend. **Ditempel** ke Apps Script, TIDAK di-push ke GitHub.
- `ruang-web-edukatif.zip` — frontend. Setelah diekstrak muncul folder **`ruang-web-edukatif`** yang langsung berisi `index.html`, `css/`, `js/`.

---
## BAGIAN 1 — Backend (Google Apps Script)

### 1.1 Buat proyek baru
1. Buka https://script.google.com → **Proyek baru**.
2. Beri nama, misal `Ruang Web Edukatif API`.
3. Hapus semua isi `Code.gs`, tempel seluruh isi `Kode.gs`, tekan **Ctrl+S**.

### 1.2 Hubungkan ke spreadsheet LAMA (katalog tidak hilang)
1. Buka spreadsheet lama. Salin ID dari URL: `https://docs.google.com/spreadsheets/d/` **INI_ID_NYA** `/edit`
2. (Opsional) Buka folder Drive **"Cover Katalog - Ruang Web Edukatif"**, salin ID dari URL folder (`.../folders/ID`). Ini agar tombol Bagikan + Cover tetap jalan untuk cover lama.
3. Di editor, cari fungsi `hubungkanSpreadsheetLama`. Ganti tulisan `TEMPEL_ID_SPREADSHEET_LAMA_DI_SINI` dengan ID spreadsheet (tetap di dalam tanda kutip). Isi juga `ID_FOLDER_COVER_LAMA` bila ada. Simpan.
4. Pilih fungsi **hubungkanSpreadsheetLama** di menu fungsi → **▶ Jalankan**.
5. Klik **Tinjau izin** → pilih akun → **Lanjutan** → **Buka ... (tidak aman)** → **Izinkan**. (Peringatan ini normal untuk skrip buatan sendiri.)
6. ✅ Buka **Log eksekusi**: tertulis `Terhubung ke spreadsheet lama`. Di spreadsheet muncul sheet baru **AppConfig**.

> Password Admin, token pengguna, dan semua katalog **tetap sama** seperti sebelumnya.
> Jalankan fungsi ini **sekali saja**.
> Jika ingin mulai dari data kosong, jalankan `setupAppEnvironment` sebagai gantinya. Password admin awal akan tertulis di Log eksekusi.

### 1.3 Deploy sebagai Web App
1. **Terapkan (Deploy)** → **Deployment baru** → ikon roda gigi → **Aplikasi web**.
2. **Jalankan sebagai: Saya** · **Yang memiliki akses: Siapa saja**.
3. **Terapkan** → salin **URL aplikasi web** (berakhiran `/exec`). Simpan di Notepad.
4. ✅ Tes: tempel URL itu di browser, tambahkan `?action=ping` di ujungnya. Harus muncul JSON berisi `"ok":true`.

---
## BAGIAN 2 — Frontend (GitHub Pages)

### 2.1 Isi URL backend
1. Ekstrak `ruang-web-edukatif.zip` (klik kanan → Extract All).
2. Buka `ruang-web-edukatif\js\config.js` dengan Notepad.
3. Ganti `GANTI_DENGAN_URL_EXEC_ANDA` dengan URL `/exec` dari langkah 1.3. Simpan.

### 2.2 Pasang Git (sekali saja)
- Windows: https://git-scm.com/download/win (klik Next terus), lalu buka **PowerShell**.
- ✅ Cek: `git --version` menampilkan nomor versi.
- Atur identitas (sekali seumur komputer):
```
git config --global user.name "Nama Anda"
git config --global user.email "email@akungithub.com"
```

### 2.3 Buat repository di GitHub
1. Daftar/login di https://github.com.
2. Tombol **+** → **New repository** → nama `ruang-web-edukatif` → pilih **Public** → **JANGAN** centang README/.gitignore/license → **Create repository**. Biarkan halaman terbuka.

### 2.4 Buka folder yang BENAR
⚠️ Folder yang di-`git init` adalah **`ruang-web-edukatif`**, yaitu folder yang langsung berisi `index.html`. Bukan folder di atasnya.
1. Buka folder `ruang-web-edukatif` di File Explorer.
2. Klik address bar, ketik `powershell`, tekan Enter.
3. Cek isinya:
```
dir
```
✅ Harus terlihat `index.html`, folder `css`, dan folder `js`. Jika tidak terlihat, **berhenti**: Anda ada di folder yang salah.

### 2.5 Kirim ke GitHub (satu per satu)
```
git init
git add .
git commit -m "Upload pertama"
git branch -M main
git remote add origin https://github.com/USERNAME/ruang-web-edukatif.git
git push -u origin main
```
Ganti `USERNAME` dengan username GitHub Anda.
- Saat diminta **Password**, tempel **Personal Access Token** (bukan password akun). Layar tidak menampilkan apa pun saat paste. Itu normal, tekan Enter.
- Membuat token: https://github.com/settings/tokens → **Generate new token (classic)** → centang **repo** → Generate → salin `ghp_...` (hanya tampil sekali).
- ✅ Berhasil jika muncul `[new branch] main -> main`.

### 2.6 Aktifkan GitHub Pages
Repo di GitHub → **Settings** → **Pages** → Source **Deploy from a branch** → Branch **main** / **(root)** → **Save**. Tunggu 1–2 menit lalu refresh. Alamatnya: `https://USERNAME.github.io/ruang-web-edukatif/`. Centang **Enforce HTTPS**.

---
## BAGIAN 3 — Tes akhir
1. Buka alamat github.io Anda. ✅ Token tampil di atas halaman login.
2. Masuk sebagai pengguna (nama + token): katalog tampil.
3. Masuk sebagai Admin: tambah satu katalog, lalu cek muncul di sheet **Katalog**.
4. Tekan F12 → tab **Console**: tidak boleh ada error merah.

## Update di kemudian hari
- **Frontend berubah:** di folder yang sama jalankan `git add .` → `git commit -m "Perbarui"` → `git push`. Lalu Ctrl+Shift+R di browser.
- **Backend (Kode.gs) berubah:** tempel kode baru → **Terapkan → Kelola deployment → ✏️ Edit → Versi baru → Terapkan**. URL `/exec` tidak berubah.

## Masalah umum
| Gejala | Penyebab / solusi |
|---|---|
| "GAS_URL belum diisi" | `js/config.js` belum diisi. Isi, lalu `git add .`, `git commit`, `git push` |
| "Tidak dapat terhubung ke server" | URL `/exec` salah, atau akses Web App belum **Siapa saja**. Deploy ulang |
| 404 di github.io | `index.html` tidak ada di root repo, atau Pages belum diaktifkan (2.6) |
| Halaman tanpa warna | Folder `css/` `js/` tidak ikut ter-push. Ulangi 2.4–2.5 dari folder yang benar |
| Cover tidak tampil | Cover lama harus tetap "siapa saja dengan link" di Drive |
| Bagikan tidak mengirim gambar | Butuh HTTPS dan browser HP. Buka dari github.io lewat HP |
| `Password authentication is not supported` | Pakai Personal Access Token (2.5) |
| Ingin keluarkan semua sesi | Jalankan `putusSemuaSesi` dari editor Apps Script |

## Catatan keamanan
- Repo GitHub **publik**. Isinya hanya kode tampilan dan URL `/exec` (memang publik). Password dan data tetap di Google.
- Token sesi dikirim lewat body POST, bukan URL, dan hilang saat tab ditutup.
- Jangan bagikan spreadsheet dengan akses **edit** ke umum.
- Admin: segera ganti password di menu **Ganti Password** bila belum.
