# Portfolio & Git-Based CMS — Muhamad Ikbal Handini

Website portofolio berbasis **Astro + Keystatic Git-based CMS + Tailwind CSS v4** dengan tema **Black & Red** editorial. Semua konten (Profil & Foto, Projects, Work Experience, Security Research, Skills, Education, Credentials, Services, dan Writing/Blog) dikelola melalui UI admin Keystatic dan tersimpan otomatis sebagai file JSON/Markdown di dalam repository.

---

## 1. Menjalankan di Lokal (Local Development)

> **Catatan Windows PowerShell**: Jika PowerShell memblokir `npm.ps1`, gunakan `npm.cmd`.

```bash
npm.cmd install
npm.cmd run dev
```

Setelah server berjalan:
- **Website Portofolio**: `http://localhost:4321`
- **Keystatic CMS Studio**: `http://localhost:4321/keystatic`

---

## 2. Mengelola Konten via Keystatic CMS

Buka `http://localhost:4321/keystatic` untuk menambah atau mengedit konten tanpa menyentuh kode:
- **Identity & Settings**:
  - `Profile & Hero`: nama, headline, tagline, bio, foto profil (`public/images/profile/`), kontak, status ketersediaan, metrik hero, dan link sosial media.
  - `Site Settings`: judul/deskripsi SEO dan toggle tampil/sembunyi tiap section di homepage.
  - `Services & Capabilities`: daftar layanan & deliverables.
- **Portfolio Showcase**:
  - `Projects`: studi kasus proyek lengkap (kategori `saas` / `web` / `mobile` / `security` / `ml`, cover image, metrik dampak, tech stack, dan konten Markdoc).
  - `Work Experience`: riwayat kerja, badge tipe pekerjaan, pencapaian, dan tech stack.
  - `Security & Research`: laporan riset keamanan / VAPT (OWASP WSTG, CVSS, statistik temuan).
- **Background & Skills**:
  - `Skills Matrix`, `Education`, `Certificates & Orgs`.
- **Publishing**:
  - `Writing / Notes`: artikel teknis dengan dukungan draft toggle.

Semua perubahan di Keystatic lokal langsung menulis ke folder `src/content/` dan gambar ke `public/images/`.

---

## 3. Build Produksi & Deploy Online

Build statis (`dist/`):
```bash
npm.cmd run build
```

Hasil build di `dist/` siap di-deploy ke **Vercel**, **Netlify**, atau **Cloudflare Pages**.

### Mengaktifkan Keystatic CMS di Production (Opsional)
Saat ini `keystatic.config.ts` memakai `storage: { kind: 'local' }` agar bisa langsung dipakai tanpa akun eksternal. Jika nanti ingin mengedit konten langsung dari browser di domain produksi via GitHub:
1. Push project ini ke repository GitHub.
2. Ubah `storage` di `keystatic.config.ts` menjadi `kind: 'github'` dan isi `repo: 'username/repo'`.
3. Pasang adapter SSR (`@astrojs/vercel` atau `@astrojs/netlify`), ubah `output: 'server'` di `astro.config.mjs`, dan set environment variables GitHub App Keystatic.

---

## 4. Aplikasi Desktop (`PortfolioStudio.exe`)

Untuk mempermudah update lokal, setup **SSH GitHub**, publish 1-klik, dan integrasi **AI Agent (Gemini 3.6 Flash)**:
- Jalankan **`PortfolioStudio.exe`** langsung di folder root project (bisa dibuat shortcut ke Desktop).
- Fitur di dalamnya:
  - **CMS & Publish**: Start/Stop server lokal Keystatic, lihat perubahan Git, generate pesan commit via AI, verify build, dan 1-klik **Publish to GitHub**.
  - **SSH & GitHub**: Generate SSH key (`ed25519`), copy public key ke GitHub, test koneksi `git@github.com`, dan ubah remote origin ke SSH.
  - **AI Agent (Gemini)**: Simpan Gemini API key secara lokal (`.portfolio-studio.local.json`, tidak ikut ter-commit) dan buat draft Artikel / Produk Store / Studi Kasus langsung ke folder `src/content/`.
- Untuk compile ulang `.exe` dari source (`desktop-app/Program.cs`):
  ```powershell
  powershell -ExecutionPolicy Bypass -File desktop-app\build.ps1
  ```
