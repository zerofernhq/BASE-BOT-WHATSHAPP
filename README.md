<p align="center">
  <a href="https://zerofern.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/img/zerofern-dark.svg">
      <img src="assets/img/zerofern-light.svg" width="274" alt="Zerofern CyberSecurity Community">
    </picture>
  </a>
</p>

<h1 align="center">Zerofern WhatsApp Bot</h1>

<p align="center">
  Bot WhatsApp multi-device untuk moderasi grup dan pengelolaan anggota.<br>
  Dikembangkan oleh <a href="https://github.com/zerofernhq">Zerofern</a> dengan Node.js dan Baileys.
</p>

<p align="center">
  <a href="#mulai-cepat">Mulai cepat</a> ·
  <a href="#konfigurasi">Konfigurasi</a> ·
  <a href="#perintah">Perintah</a> ·
  <a href="#pengembangan">Pengembangan</a> ·
  <a href="SECURITY.md">Keamanan</a>
</p>

## Mulai cepat

Siapkan **Node.js 20 atau lebih baru**, npm, Git, dan akun WhatsApp untuk bot. Buka terminal di folder proyek yang berisi [package.json](package.json).

```bash
npm ci
npm start
```

1. Masukkan nomor **akun bot** di terminal dalam format internasional Indonesia, misalnya `6281234567890`.
2. Di WhatsApp, buka **Perangkat tertaut → Tautkan perangkat**. Pilih opsi penautan dengan nomor telepon, lalu masukkan kode dari terminal.
3. Setelah bot terhubung, kirim `.ping` dari **akun lain**. Bot mengabaikan pesan yang dikirim oleh akunnya sendiri.

Untuk memakai **QR**, jalankan `AUTH_METHOD=qr npm start` di Linux atau macOS, lalu pindai kode di terminal. Di PowerShell, jalankan `$env:AUTH_METHOD = 'qr'` sebelum `npm start`.

Sesi tersimpan di `session/`. Tekan `Ctrl+C` untuk berhenti. Jalankan kembali dengan `npm start` selama sesi masih tertaut.

## Konfigurasi

Bot bisa dijalankan tanpa nomor pengelola. Untuk mengaktifkan perintah khusus pengelola, atur `OWNER_NUMBER` ke nomor **akun lain** yang akan mengirim perintah. Gunakan angka saja, termasuk kode negara.

```bash
# Contoh di Linux atau macOS
export OWNER_NUMBER=6289876543210
npm start
```

> [!IMPORTANT]
> Perintah `.owner` menampilkan nomor pengelola dan tautan WhatsApp kepada siapa pun yang dapat memakai bot. Gunakan nomor yang boleh dibagikan. Jika kosong, bot menampilkan nama dan situs Zerofern.

| Variabel lingkungan | Nilai bawaan | Kegunaan |
| --- | --- | --- |
| `AUTH_METHOD` | `pairing` | Pilih `qr` untuk menautkan perangkat dengan kamera. |
| `OWNER_NUMBER` | Kosong | Memberikan akses pengelola kepada satu nomor. |
| `BOT_NUMBER` | Kosong | Membantu mengenali akun bot pada grup yang memakai ID lokal (LID). |
| `GROUP_LINK` | Kosong | Menyertakan undangan grup saat mode khusus grup aktif. |

Nama bot, nama pengelola, logo, dan awalan perintah bisa diubah di [config.js](config.js). Awalan yang tersedia adalah `.`, `!`, `#`, `$`, dan `,`. Perubahan konfigurasi berlaku setelah bot dimulai ulang.

## Perintah

### Semua pengguna

| Perintah | Hasil |
| --- | --- |
| `.ping` | Waktu proses, waktu aktif, dan informasi sistem tempat bot berjalan. |
| `.calc 12 * (3 + 2)` | Menghitung ekspresi dan membalas `Hasil: 60`. |
| `.owner` | Nama dan kontak pengelola yang dikonfigurasi. |
| `.id` | ID grup tempat perintah dikirim. |

### Admin grup

Jadikan bot admin agar bisa menghapus pesan dan mengubah keanggotaan. Pengaturan moderasi disimpan terpisah untuk setiap grup.

| Perintah | Tindakan |
| --- | --- |
| `.antilink on` / `.antilink off` | Hapus pesan anggota yang memuat tautan terdeteksi. Tautan GitHub yang diizinkan dikecualikan. |
| `.antipromosi on` / `.antipromosi off` | Hapus pesan anggota yang cocok dengan [daftar kata kunci](storage/promoKeywords.js). |
| `.kick @anggota` | Keluarkan anggota. |
| `.promote @anggota` / `.demote @anggota` | Berikan atau cabut hak admin. |
| `.tagall` | Sebut semua anggota grup. |
| `.hidetag <teks>` atau `.ht <teks>` | Kirim pesan dengan menyebut semua anggota tanpa menampilkan daftar nama. |

Untuk `.kick`, `.promote`, dan `.demote`, kamu juga bisa membalas pesan anggota yang dituju.

### Pengelola bot

| Perintah | Tindakan |
| --- | --- |
| `.listgc` | Tampilkan grup yang diikuti bot. |
| `.join <tautan-undangan>` / `.leave` | Bergabung lewat undangan atau keluar dari grup saat ini. |
| `.onlygc on` / `.onlygc off` | Batasi penggunaan perintah ke grup. |
| `.onlyprib on` / `.onlyprib off` | Batasi penggunaan perintah ke chat pribadi. |
| `.autoread on` / `.autoread off` | Atur penandaan pesan sebagai sudah dibaca secara otomatis. Fitur ini kembali nonaktif saat bot dimulai ulang. |
| `.broadcast <teks> [notag]` atau `.bc` | Kirim pengumuman ke semua grup yang diikuti bot. Tambahkan `notag` di akhir agar anggota tidak disebut. |

Mode khusus grup dan khusus chat pribadi saling menggantikan. Pengelola tetap bisa mengubah mode dari keduanya. Gunakan siaran hanya untuk grup yang menyetujui pengumuman.

## Pengembangan

Jalankan pemeriksaan berikut sebelum membuka pull request. Pengujian berjalan secara lokal tanpa menautkan akun WhatsApp.

```bash
npm run check
npm test
```

| Berkas | Tanggung jawab |
| --- | --- |
| [index.js](index.js) | Penautan perangkat, koneksi ulang, dan penerimaan pesan. |
| [case.js](case.js) | Pemeriksaan akses, moderasi, dan balasan perintah. |
| [lib/](lib/) | Pemilihan awalan perintah dan evaluasi ekspresi aritmetika. |
| [test/](test/) | Pengujian utilitas dan balasan bot dengan pesan simulasi. |

Untuk kontribusi, sertakan alasan perubahan, contoh perilaku yang diharapkan, dan hasil pengujian. Ikuti [kode etik Zerofern](CODE_OF_CONDUCT.md). Laporkan kerentanan secara privat melalui [kebijakan keamanan](SECURITY.md).

## Privasi dan lisensi

- Simpan `session/`, `database/`, dan log di mesin yang menjalankan bot. Bot membuat berkas pengaturan lokal saat pertama kali dijalankan.
- Log perintah dapat memuat nama pengirim dan potongan pesan. Perintah `.ping` juga menampilkan nama host dan detail sistem.
- Baileys merupakan pustaka pihak ketiga. Proyek ini tidak berafiliasi dengan WhatsApp atau Meta.

Kode proyek tersedia di bawah [Apache License 2.0](LICENSE).

<p align="center">
  <a href="https://zerofern.com">Zerofern</a> ·
  <a href="https://github.com/zerofernhq">GitHub</a> ·
  <a href="https://www.instagram.com/zerofernhq/">Instagram</a> ·
  <a href="mailto:hello@zerofern.com">hello@zerofern.com</a>
</p>
