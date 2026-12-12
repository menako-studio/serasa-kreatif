# Audit Menyeluruh: UI/UX, Animasi, SEO & Performa — serasakreatif.id

**Tanggal:** 12 Desember 2026  
**Cakupan:** seluruh repo `menako-studio/serasa-kreatif` (commit `f03eea1`, branch `main`)  
**Lensa yang dipakai:** `frontend-design` (arah visual, tipografi, motion, copy), `superpowers` (verifikasi berbasis bukti), plus checklist UI/UX, aksesibilitas (WCAG 2.2 AA) dan SEO teknis.

---

## 1. Ringkasan eksekutif

Fondasi SEO teknisnya sudah rapi: canonical per halaman, satu entitas `LocalBusiness` di JSON-LD, sitemap, robots, dan HTML statis untuk crawler. Lighthouse SEO dapat 100 di semua halaman yang diuji. Masalah terbesar ada di luar skor itu:

1. **Build produksi gagal sejak 8 November 2026.** Tiga merge Dependabot terakhir di `main` gagal di langkah _Build project_. Kemungkinan besar tidak ada deploy baru sejak itu.
2. **Data pribadi dikirim ke GA4.** Nama pengunjung dari widget WhatsApp masuk sebagai parameter event. Ini melanggar ketentuan Google Analytics.
3. **Halaman bertarget keyword Indonesia isinya berbahasa Inggris.** Halaman `/services/printing` dan 6 studi kasus hanya berbahasa Indonesia di H1/title-nya.
4. **Deskripsi layanan tidak ada di HTML.** Isi accordion baru dirender setelah diklik, jadi crawler tidak melihatnya.
5. **Animasi tidak menghormati `prefers-reduced-motion` sama sekali**, dan ada 16 elemen yang menghapus focus ring tanpa pengganti.
6. **Sentry Session Replay menambah ±150 kB gzip** ke bundle bersama semua halaman. Ini penyebab utama TBT mobile 230–360 ms.

---

## 2. Metodologi & batasan

| Langkah       | Detail                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| Review kode   | Semua file di `app/`, `components/`, `lib/`, konfigurasi build, CI, dan aset `public/`                             |
| Riwayat CI    | `gh api` → run CI `main` 8 Nov, 27 Nov, 12 Des: gagal di _Build project_                                           |
| Build lokal   | Di git worktree terpisah, dengan Tailwind 3.4 sementara dan tanpa route `/studio` (lihat P0-1). Repo tidak diubah. |
| Lighthouse 12 | 8 halaman × mobile/desktop, server produksi lokal                                                                  |
| Playwright    | Screenshot 1440px & iPhone 13, cek hover, urutan Tab, overflow mobile, ukuran font input, tap target               |
| Crawl HTML    | Title, meta description, H1/outline, alt, JSON-LD, rasio kata EN vs ID                                             |
| Kontras       | Rasio WCAG dihitung untuk semua pasangan warna brand                                                               |

**Batasan:** Pengujian dilakukan di server lokal tanpa GA4, tanpa DSN Sentry, dan tanpa CDN. Angka lapangan (CrUX / Search Console → Core Web Vitals) bisa berbeda dan perlu dicek. Thumbnail YouTube tidak termuat karena jaringan sandbox, bukan karena bug situs.

### Skor Lighthouse (lokal)

| Halaman                        | Perf (mobile/desktop) | A11y    | LCP mobile  | TBT mobile |
| ------------------------------ | --------------------- | ------- | ----------- | ---------- |
| `/`                            | 78 / 99               | 90      | **4,2 dtk** | 360 ms     |
| `/services`                    | 90 / 100              | 91      | 3,1 dtk     | 230 ms     |
| `/services/printing`           | 78 / 99               | 90      | **4,5 dtk** | 300 ms     |
| `/portfolio`                   | 98 / 100              | 93      | 2,0 dtk     | 130 ms     |
| `/about`                       | 86 / 100              | 94 / 90 | 3,5 dtk     | 270 ms     |
| `/contact`                     | 86 / 100              | 91      | 3,4 dtk     | 270 ms     |
| `/agensi-kreatif-bintaro`      | 91 / 100              | 92      | 3,3 dtk     | 150 ms     |
| `/blog/apa-itu-agensi-kreatif` | 94 / 100              | 94 / 90 | 2,4 dtk     | 200 ms     |

SEO = 100 dan Best Practices = 96–100 di semua halaman. CLS = 0 di semua halaman.

---

## 3. P0 — Kritis (kerjakan hari ini)

### P0-1. Build gagal: Tailwind v4 dan Sanity v6 tidak kompatibel dengan kode/stack

**Bukti**

- CI `main` gagal di run 42448056639 (8 Nov), 45991347045 (27 Nov), dan 48948838965 (12 Des). Run hijau terakhir: merge PR #12 pada 23 Okt.
- **Penyebab 1:** Dependabot menaikkan `tailwindcss` ke `^4.3.3`. Konfigurasi masih v3: `postcss.config.mjs:4` (`tailwindcss: {}`) dan `app/globals.css:1` (`@tailwind base`). Error di CI: _"It looks like you're trying to use `tailwindcss` directly as a PostCSS plugin"_.
- **Penyebab 2:** `sanity@^6.24` dan `next-sanity@^13.5` butuh React `^19.2` dan Next `^16`. Next 15.5 memakai React canary bawaannya yang belum punya `useEffectEvent`/`Activity`, jadi build tetap gagal meski Tailwind sudah diperbaiki (sudah saya reproduksi).
- `.npmrc:1` berisi `legacy-peer-deps=true`, sehingga konflik peer dependency tidak pernah memblokir `npm ci`. PR Dependabot terlihat "aman" padahal merusak build.

**Dampak:** Kalau Vercel memakai build yang sama, semua perubahan sejak 8 Nov tidak pernah tayang.

**Perbaikan**

- **Opsi A (disarankan sekarang, ±1 jam):** kembalikan ke versi yang terakhir lolos CI (commit `788c5bf`): `tailwindcss ^3.4.x`, `sanity ^3.99.0`, `next-sanity ^9.12.3`, `@sanity/vision ^3.99.0`. Lalu regenerasi lockfile dan jalankan `npm run validate`.
- **Opsi B (direncanakan, 2–4 hari):** migrasi ke Next 16 + React 19.2 + Tailwind v4 + next-sanity 13. Yang ikut berubah:
  - `next lint` dihapus di Next 16, jadi pakai ESLint CLI.
  - `@testing-library/react` naik ke v16.
  - `images.qualities` default `[75]`, jadi `quality={90}` perlu didaftarkan.
  - Tailwind v4 butuh `@tailwindcss/postcss` dan `@import "tailwindcss"`.
- **Pencegahan:**
  - Tambah `.github/dependabot.yml` dengan `ignore` untuk _major update_ `next`, `react`, `react-dom`, `tailwindcss`, `sanity`, `next-sanity`.
  - Aktifkan _branch protection_ yang mewajibkan job CI lulus sebelum merge.
  - Hapus `legacy-peer-deps` setelah konflik peer diselesaikan.

### P0-2. PII dikirim ke GA4, dan konversi WhatsApp tercatat terlalu tinggi

**Bukti:** `components/StickyWhatsApp.jsx:66-70` mengirim `name: formData.name` dan `company` ke `trackForm(... 'success')`. Data itu diteruskan ke `gtag` dan `dataLayer` lewat `lib/analytics.js`, termasuk `generate_lead`.

**Dampak:** Ketentuan Google Analytics melarang PII. Risikonya data dihapus atau properti GA dinonaktifkan. Selain itu, `generate_lead` dipicu saat tab WhatsApp _dibuka_, bukan saat pesan terkirim, jadi angka lead dari WA lebih tinggi dari kenyataan.

**Perbaikan:**

- Jangan kirim `name`. Kirim `company` hanya bila memang perlu.
- Ganti nama event menjadi `whatsapp_chat_start` dan jadikan konversi sekunder, bukan `generate_lead`.

---

## 4. SEO

### S1. Konten berbahasa Inggris di halaman yang ditargetkan untuk pencarian Indonesia — **P1**

Hasil crawl HTML (hitungan kata penanda EN vs ID di HTML server):

| Halaman                            | EN        | ID  | Catatan                                                                                                                                                                                                             |
| ---------------------------------- | --------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/services/printing`               | 88        | 6   | Hanya H1 "CETAK OFFSET B2B JAKARTA" yang berbahasa Indonesia. Judul seksi, kartu, form, dan CTA semuanya bahasa Inggris.                                                                                            |
| `/portfolio/*` (6 halaman)         | 23        | 1   | H1 bahasa Inggris (mis. "B2B DIGITAL TRANSFORMATION"). JSON-LD `CreativeWork` mengklaim `inLanguage: id-ID` padahal deskripsinya bahasa Inggris.                                                                    |
| `/`                                | 42        | 27  | Seksi _Trusted by…_ (`components/ClientLogos.jsx:101`) dan _Video Showcase_ (`components/VideoShowcase.jsx`) di-hardcode dalam bahasa Inggris. Deskripsi kartu portofolio juga bahasa Inggris (`lib/case-data.js`). |
| `/privacy-policy`, `/terms-of-use` | 304 / 231 | 1   | Title berbahasa Indonesia, tapi isi dan H1 bahasa Inggris.                                                                                                                                                          |

**Perbaikan:**

- Terjemahkan semuanya ke bahasa Indonesia sebagai versi utama. Simpan versi Inggris di dictionary untuk toggle.
- `copy-id.js` sudah punya `clientLogos.sectionHeadline` ("Dipercaya oleh Brand Terkemuka"), tetapi komponennya tidak memakainya.
- Untuk studi kasus, buat `case-data` dua bahasa (`descriptionId` / `descriptionEn`).

### S2. Deskripsi layanan tidak ada di HTML — **P1**

`components/ServiceAccordionItem.jsx:48` memakai `{isOpen && (...)}`. Deskripsi dan daftar sub-layanan baru masuk DOM setelah diklik. Akibatnya HTML `/services` hanya berisi H1 dan dua H2, dan crawler tidak pernah membaca apa yang dijual.

**Perbaikan:** Biarkan konten selalu ada di DOM. Ciutkan dengan CSS (`grid-template-rows: 0fr → 1fr`) dan atribut `hidden="until-found"`, atau pakai `<details>/<summary>`. Cara ini sekaligus memperbaiki animasi buka/tutup (lihat M4).

### S3. Daftar layanan berbeda di setiap tempat — **P1**

| Tempat                                    | Layanan yang disebut                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------ |
| Beranda (`copy-id.js` `services.items`)   | Desain Produk & Pengalaman; Kampanye & Konten (hanya 2)                        |
| `/services` (`servicesPage.items`)        | Brand Design; Campaign & Content Design; CRM & Relationship Design             |
| H1/title `/services`, JSON-LD, `llms.txt` | Social Media Management; Iklan Digital; Produksi Video; Branding; Cetak Offset |

Keyword utama situs, "social media management", ada di H1 dan title. Namun layanan itu tidak muncul sebagai item di halaman `/services`. Cetak offset juga tidak ditautkan dari daftar layanan.

**Perbaikan:**

- Buat satu sumber data, `lib/services.js`, yang dipakai oleh beranda, `/services`, JSON-LD, `llms.txt`, dan Command Palette.
- Jangka menengah: buat halaman per layanan (`/services/social-media-management`, `/services/iklan-digital`, dst.) agar tiap keyword punya halaman sendiri.

### S4. Konten tipis — **P1**

| Halaman      | Kondisi saat ini                                                                                                                                                                  | Yang perlu ditambah                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Artikel blog | ±376 kata di `<main>`. Tidak ada gambar, daftar isi, penulis, atau artikel terkait. Untuk kueri informasional seperti "apa itu agensi kreatif", pesaing umumnya 1.200–2.000 kata. | Perpanjang isi. Tambahkan penulis (`Person`) dengan bio (E-E-A-T), gambar artikel, daftar isi, dan artikel terkait. |
| Studi kasus  | _Challenge_ dan _Approach_ masing-masing hanya satu kalimat.                                                                                                                      | Metrik sebelum/sesudah, timeline, deliverable, visual proses, dan kutipan klien.                                    |
| `/contact`   | ±116 kata.                                                                                                                                                                        | (tidak ada rekomendasi khusus)                                                                                      |

### S5. Meta description terlalu panjang — **P2**

Di SERP, deskripsi terpotong di sekitar 155–160 karakter. Panjang saat ini:

| Halaman                   | Panjang |
| ------------------------- | ------- |
| Beranda                   | 196     |
| `/agensi-kreatif-bintaro` | 195     |
| `/services`               | 185     |
| `/services/printing`      | 185     |
| `/portfolio`              | 184     |
| `/contact`                | 183     |

Pendekkan semuanya ke ≤155 karakter. Tambahkan assertion panjang di `tests/unit/seo.test.js` agar tidak kambuh.

### S6. Structured data — **P2**

- `CreativeWork.image` di `app/portfolio/[slug]/page.jsx:53` memakai path relatif (`/assets/...`). Gunakan URL absolut.
- `BlogPosting.author` berupa `Organization`, dan `image` memakai OG generik. Pakai `Person` dengan halaman profil, plus gambar khusus artikel.
- Tambahkan `VideoObject` untuk 3 video YouTube (`thumbnailUrl`, `uploadDate`, `embedUrl`, `duration`) dan reels. Ini membuka peluang tampil di hasil video.
- `BreadcrumbList` sudah ada di schema, tapi breadcrumb belum terlihat di halaman. Tampilkan juga untuk UX.

### S7. Gambar Open Graph — **P2**

- OG studi kasus memakai `.webp` tanpa width/height. Sebagian scraper (LinkedIn, WhatsApp versi lama) tidak merender WebP.
- Buat OG JPG 1200×630 per halaman. Bisa dinamis lewat `opengraph-image.jsx` dengan `ImageResponse`.

### S8. Teks di dalam gambar — **P2**

Banner hero dan hero studi kasus (mis. "Turning Content Into Revenue", angka 739K+, 100M+) menyimpan pesan penting di dalam gambar. Teks itu tidak terindeks, tidak bisa diterjemahkan, dan terpotong di mobile. Pindahkan pesan kunci ke HTML.

### S9. Lain-lain — **P3**

- `sitemap.js`: `lastModified` hanya ada di 3 artikel. Isi untuk semua URL dengan tanggal nyata (mis. dari git).
- Title "Jasa Social Media Management Jakarta **2026**" perlu diperbarui tiap tahun. Jadwalkan atau hilangkan tahunnya.
- `lib/language.js:19` `getAlternateUrls()` adalah kode mati dengan pemetaan hreflang yang salah (`en-US` → canonical). Hapus agar tidak terpakai lagi.
- Verifikasi Search Console dipasang tiga kali (meta tag, file HTML, `.txt`). Cukup satu.
- `public/assets/logo.svg` ternyata berisi teks placeholder, bukan SVG.
- Versi Inggris hanya ada di sisi klien, jadi tidak terindeks. Ini keputusan yang disengaja dan masuk akal untuk pasar Indonesia. Kalau pasar Inggris kelak penting, gunakan route `/en/...` dengan hreflang. Saat ini pengunjung yang memilih EN sempat melihat teks Indonesia sesaat setelah load.

---

## 5. UI/UX

### U1. Widget mengambang saling bertumpuk — **P1**

Di desktop, pojok kanan bawah diisi empat elemen sekaligus:

- tombol WhatsApp;
- tombol "×" untuk menutup widget;
- tooltip WA yang memantul;
- pil **SEARCH ⌘K** dari Command Palette (`components/CommandPalette.jsx:147`, `right-24`).

Tombol "×" menimpa pil Search (terlihat di semua screenshot desktop). Tombol Search juga sudah ada di navbar, jadi pil ini duplikat.

**Perbaikan:** Hapus pil Search mengambang (cukup tombol di navbar + ⌘K). Sisakan satu elemen mengambang, yaitu WhatsApp.

### U2. Hero carousel — **P1**

- **Tidak ada CTA di hero.** `copy-id.js` punya `hero.ctaPrimary` ("Mulai Proyek") dan `ctaSecondary`, tetapi `Hero.jsx` tidak merendernya. Satu-satunya aksi adalah tile "Semua Proyek".
- H1 dan proposisi nilai hanya tampil 6 detik. Setelah itu diganti banner bergambar (`setInterval`, `Hero.jsx:82`) dengan `object-contain`, sehingga muncul _letterbox_.
- Carousel berputar otomatis tanpa tombol jeda, dan tidak berhenti saat di-hover/fokus. Ini melanggar WCAG 2.2.2 (Pause, Stop, Hide).
- Tombol slide "01–04" tidak punya nama aksesibel dan focus ring-nya dihapus (`Hero.jsx:166`).
- Tile mozaik adalah `div onClick` (`Hero.jsx:213`). Tile ini tidak bisa diakses keyboard, labelnya hanya muncul saat hover (tidak terlihat di layar sentuh), dan mengarah ke _slide_, bukan ke studi kasus.
- Dua tile punya key React yang sama (`key={item.slideIndex}`, `Hero.jsx:211`, dua-duanya `2`). "JAPO (ALT)" menuju tujuan yang sama dengan JAPO.
- Ada typo `HIGHERLOCAL` (`Hero.jsx:63`).
- Transisi `AnimatePresence mode="wait"` makan 0,8 dtk keluar + 0,8 dtk masuk, jadi ada ±1,6 dtk layar navy kosong. Tinggi section juga melompat karena slide 0 ada di alur dokumen sementara banner `absolute`.

**Rekomendasi:**

- Jadikan hero statis: H1, subjudul, CTA utama ("Konsultasi gratis"), dan CTA sekunder ("Lihat karya").
- Jadikan tile mozaik tautan `<Link>` langsung ke `/portfolio/<slug>`, dengan label yang selalu terlihat.
- Kalau carousel tetap dipertahankan: tanpa autoplay, atau tambahkan tombol jeda dan hormati _reduced motion_.

### U3. Navigasi — **P2**

| Masalah                                                                                                                                                                                            | Lokasi              | Perbaikan                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------- |
| Header 80px (mobile) dan 128px (desktop) karena logo 128px, sehingga menyita fold                                                                                                                  | `NavBar.jsx`        | Logo maks. 56–64px, header ≤80px                                                  |
| Batas scroll navbar dihitung sekali saat mount, tapi NavBar hidup di layout persisten. Setelah navigasi klien, nilainya basi. Listener scroll tidak `passive` dan `setState` jalan di setiap event | `NavBar.jsx:39-53`  | `IntersectionObserver` pada sentinel di bawah hero, dihitung ulang per `pathname` |
| Link aktif dicek dengan `===`, jadi `/portfolio/japo` tidak menandai "Portofolio". `aria-current` belum ada                                                                                        | `NavBar.jsx:110`    | `pathname.startsWith(href)` + `aria-current="page"`                               |
| Menu mobile tanpa `aria-expanded`/`aria-controls`, tanpa Escape, focus trap, maupun scroll lock                                                                                                    | `NavBar.jsx:195`    | Pola disclosure/dialog lengkap                                                    |
| Hover CTA mobile `red-600` di luar palet brand                                                                                                                                                     | `NavBar.jsx`        | Pakai token brand                                                                 |
| Tidak ada _skip link_                                                                                                                                                                              | `LayoutContent.jsx` | "Lewati ke konten" → `#main`                                                      |

### U4. Formulir — **P1**

**ContactForm**

- Belum ada atribut `autocomplete` (`name`, `email`, `tel`, `organization`).
- Tidak ada pesan error per field dan tidak ada `aria-invalid`.
- Pesan sukses/gagal tidak berada di region `aria-live`, jadi pembaca layar tidak mengumumkannya.
- Kalimat "kebijakan privasi" tidak ditautkan.
- Opsi anggaran masih bahasa Inggris di mode Indonesia ("10 - 25 Million", `ContactForm.jsx:227`).
- `focus:ring-accent-cyan` adalah token yang tidak ada.

**PrintingContactForm:** seluruhnya berbahasa Inggris (lihat S1).

**Widget WhatsApp**

- `<label>` tidak terhubung ke input (`StickyWhatsApp.jsx:157`, tanpa `htmlFor`/`id`).
- Font input 12px, jadi iOS melakukan zoom otomatis saat fokus.
- Panel bukan dialog: fokus tidak dipindahkan dan Escape tidak berfungsi.
- Tombol "Never show chat widget again" tidak disimpan. Widget muncul lagi setelah reload.

**Filter portofolio:** 3 input dengan font <16px, sehingga iOS juga melakukan zoom.

### U5. Hierarki CTA & tombol — **P1**

- `app/globals.css:13-30` mendefinisikan `.text-brand-pink`, `.bg-brand-pink`, dan lainnya dengan `!important`. Akibatnya:
  - `PrimaryButton` (`hover:text-white`) **tidak punya umpan balik hover**. Sudah diverifikasi: warna tetap `rgb(240,2,163)` saat hover.
  - CTA "MULAI PROYEK" di seksi teal beranda seharusnya navy (`text-primary`), tapi tampil pink.
- CTA studi kasus "START PROJECT" berwarna kuning di atas putih (±1,5:1, gagal kontras).
- CTA `/services` memakai `<a href>` biasa sehingga halaman reload penuh (`ServicesPageClient.jsx:85`). Gunakan `<Link>`.
- Pink dipakai sekaligus sebagai warna CTA _dan_ label dekoratif kategori, sehingga CTA tidak menonjol.

### U6. Bug salinan & i18n — **P2**

- `Footer.jsx:145` (`dict?.footer?.linkCareers ? 'KARIER' : 'CAREER'`) dan `Footer.jsx:183` (`copyright`) selalu menghasilkan teks Indonesia, termasuk di mode EN.
- "📍 Google Maps Location" dan "SOCIAL" tidak diterjemahkan.
- Semua `aria-label` berbahasa Inggris di situs berbahasa Indonesia ("Search", "Switch language", "Toggle mobile menu", "Open global search").
- Placeholder Command Palette menyebut _Estimator_ (`CommandPalette.jsx:199`), padahal fitur estimator tidak ada lagi di kode. `PROJECT_STATE.md` juga masih mengklaim fitur ini.

### U7. Kredibilitas — **P1**

- Halaman studi kasus menampilkan "Significant", "Improved", dan "B2B" sebagai _angka metrik_. Untuk agensi, metrik kabur seperti ini mengurangi kepercayaan. Tampilkan angka nyata atau hapus kartunya.
- Pratinjau layanan memakai foto stok Unsplash (`copy-id.js:71` dst.). Untuk agensi kreatif, tampilkan karya sendiri.
- Ada dua tautan Google Maps berbeda: `HomePageClient.jsx:93` (`f3Avw7…`) dan footer/schema (`R9YvwZ…`). Data NAP sebaiknya identik di semua tempat.

### U8. Mobile — **P2**

- `/portfolio/[slug]` meluap horizontal 16px di iPhone 13. Kata panjang di H1 raksasa (mis. "TRANSFORMATION") lebih lebar dari viewport. Perbaikan: ukuran fluid dengan `clamp()`, `overflow-wrap: anywhere`, `hyphens: auto`.
- Teks <12px (label 9–10px) ada di beranda (9 elemen) dan Printing (5 elemen).
- Ada 17–24 tap target <24px per halaman. Contoh: tautan footer setinggi 16px. Lighthouse `target-size` gagal di semua halaman.

### U9. Pengalaman membaca blog — **P2**

- `app/blog/*/page.jsx` memakai `prose prose-lg`, tapi plugin `@tailwindcss/typography` tidak terpasang (`tailwind.config.js:62`, `plugins: []`). Kelasnya tidak berpengaruh, ritme vertikal hilang, dan H2 menempel ke paragraf sebelumnya.
- Kolom teks hero (x=320px) tidak sejajar dengan kolom artikel (x=384px).
- Judul artikel panjang ditulis ALL CAPS, sehingga sulit dibaca.

---

## 6. Aksesibilitas (Lighthouse 90–94)

### A1. Kontras warna (gagal di 14 dari 16 run) — **P1**

| Pasangan                | Rasio        | Status                 | Dipakai di                                               |
| ----------------------- | ------------ | ---------------------- | -------------------------------------------------------- |
| Pink `#f002a3` di putih | 4,01:1       | gagal untuk teks kecil | label kategori 12px, teks tombol, nav aktif              |
| Putih di teal `#00d6b6` | 1,86:1       | gagal                  | seksi "Mencari Partner Kreatif?", chip hasil studi kasus |
| Kuning di putih / pink  | ±1,5 / 2,5:1 | gagal                  | CTA studi kasus                                          |
| `white/40` di navy      | 3,66:1       | gagal untuk teks kecil | nomor slide hero                                         |
| `gray-400` di putih     | 2,54:1       | gagal                  | teks bantu di `/services`                                |
| `white/30` di navy      | 2,58:1       | gagal                  | placeholder widget WA                                    |

**Perbaikan:**

- Tambah token teks yang aksesibel: `brand-pink-text: #c8008a` (5,5:1 di putih) dan `brand-teal-text: #007a68` (5,3:1 di putih).
- Di atas teal, selalu pakai teks navy (9,6:1).

### A2. Focus ring — **P1**

Ada 16 `focus:outline-none` tanpa satu pun pengganti `focus-visible`. Contohnya tombol slide hero, tombol play video, field widget WA, dan input palette.

**Perbaikan:** Tambahkan aturan global:

```css
:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}
```

Ganti `focus:outline-none` dengan `focus-visible:ring-*`.

### A3. Urutan heading — **P2**

Level heading melompat di beberapa tempat: h1 → h4 (mozaik hero, `/contact`, studi kasus) dan h2 → h4 (Printing). Kalau perlu teks kecil, pakai level yang benar lalu atur ukurannya dengan CSS.

### A4. Nama aksesibel & semantik — **P2**

- Tombol slide dan tombol play perlu label, mis. "Tampilkan slide 2: Bandar Kardus" dan "Putar video: TVC BNI Wondr".
- Lighthouse `label-content-name-mismatch`: `aria-label` "Search" berbeda dari teks yang terlihat.
- Command Palette perlu semantik `combobox` + `listbox` + `aria-activedescendant`.
- Set logo kedua di marquee perlu `aria-hidden="true"`. Saat ini 24 logo dibacakan dua kali.

---

## 7. Animasi & motion

### M1. Tidak ada dukungan `prefers-reduced-motion` — **P1**

Tidak ditemukan satu pun `useReducedMotion`, `MotionConfig`, `motion-safe:`, atau media query reduced motion.

**Perbaikan:**

- Bungkus aplikasi dengan `<MotionConfig reducedMotion="user">`.
- Tambahkan:
  ```css
  @media (prefers-reduced-motion: reduce) {
    html {
      scroll-behavior: auto;
    }
    .logos-track,
    .animate-bounce {
      animation: none;
    }
  }
  ```
- Matikan autoplay carousel dan video bila pengguna meminta _reduced motion_ atau `Save-Data`.

### M2. Gerakan tanpa henti yang mengganggu — **P1**

| Elemen       | Lokasi                  | Masalah                                                                                                                     | Perbaikan                                                                        |
| ------------ | ----------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Tooltip WA   | `StickyWhatsApp.jsx:85` | `animate-bounce` tanpa batas                                                                                                | Muncul sekali (fade/slide 200ms), tanpa loop                                     |
| Marquee logo | `ClientLogos.jsx:67`    | 24 logo dalam 12 dtk (terlalu cepat untuk dibaca). Hanya berhenti saat hover mouse; tidak bisa dijeda lewat keyboard/sentuh | 30–40 dtk, `animation-play-state: paused` saat `:focus-within`, atau grid statis |
| Video reels  | `LazyVideo.jsx`         | Terus diputar saat sudah keluar layar (boros CPU/baterai)                                                                   | Pause bila `!isIntersecting`                                                     |
| Hero         | `Hero.jsx`              | Autoplay 6 dtk                                                                                                              | Lihat U2                                                                         |

### M3. "Hover di semua elemen" & properti yang salah dianimasikan — **P2**

- Ada 20 `hover:scale`, 66 `transition-all`, dan translate pada item list.
- Accordion menganimasikan **padding** (`ServiceAccordionItem.jsx:27`, `hover:px-6`). Ini memicu reflow setiap hover dan muncul sebagai _forced reflow_ di Lighthouse.
- Menurut prinsip `frontend-design`, hover di setiap kartu adalah pola default yang terasa generik.

**Perbaikan:**

- Animasikan hanya `transform`/`opacity`.
- Ganti `transition-all` dengan properti spesifik (`transition-[transform,opacity]`, `transition-colors`).
- Buat token motion:

  | Token          | Durasi | Easing                                 |
  | -------------- | ------ | -------------------------------------- |
  | `--dur-micro`  | 120ms  | `--ease-out: cubic-bezier(.2,.8,.2,1)` |
  | `--dur-ui`     | 220ms  | sama                                   |
  | `--dur-reveal` | 450ms  | sama                                   |

### M4. Accordion "melompat" — **P2**

Konten muncul tiba-tiba sementara efek fade/slide berjalan di dalamnya. Gunakan transisi `grid-template-rows: 0fr → 1fr`. Kontennya tetap ada di DOM, sehingga SEO (S2) ikut terbantu.

### M5. Hero: gambar banner ganda — **P2**

Banner mobile _dan_ desktop sama-sama `priority`. `display:none` tidak mencegah _eager loading_, jadi keduanya terunduh. Gunakan `getImageProps()` + `<picture>` dengan `<source media>`.

### M6. Biaya framer-motion — **P3**

Framer-motion hanya dipakai di 2 komponen aktif (Hero, VideoShowcase), dengan biaya ±38 kB gzip. `CaseStudyCard` dan `CreativeReels` sudah tidak dipakai. Pilihannya:

- ganti dengan CSS biasa; atau
- pakai `LazyMotion` + `m` + `domAnimation`.

### M7. Satu momen motion khas — **P3 (arah desain)**

Daripada efek kecil yang tersebar, pilih satu momen yang diorkestrasi. Contoh:

- transisi tile karya → halaman studi kasus (_shared element_ via View Transitions API);
- urutan load hero yang memakai bentuk "loop/infinity" dari logo.

Elemen lain biarkan tenang.

---

## 8. Sistem desain (lensa `frontend-design`)

### D1. Token yang drift — **P1**

- Kelas yang tidak menghasilkan CSS apa pun:

  | Kelas              | Jumlah pemakaian | Masalah                                                                       |
  | ------------------ | ---------------- | ----------------------------------------------------------------------------- |
  | `accent-cyan`      | 10               | token tidak ada                                                               |
  | `font-display`     | 19               | font family tidak ada                                                         |
  | `bg-brand-pink/10` | —                | pink tidak terdaftar di config Tailwind, jadi modifier opasitas tidak bekerja |

- `brand-pink` dan `brand-yellow` didefinisikan sebagai CSS biasa dengan `!important` (lihat U5).
- Token yang tidak pernah dipakai: `brand-orange`, `brand-purple`, `brand-blue`.
- Skala abu-abu campur: `gray-*` (273×) dan `neutral-*` (79×).
- Radius tanpa hierarki: 4px, `lg`, `xl`, `2xl`, `full`.
- Kelas `.btn-*` di `globals.css` tidak dipakai, sementara `PrimaryButton` berdiri sendiri.

**Perbaikan:**

- Satu set token di `theme`: warna beserta varian teks aksesibel, radius (mis. `sm` untuk input, `lg` untuk kartu, `full` untuk pil), shadow, dan motion.
- Hapus `!important`, hapus token mati, dan pilih satu skala netral.

### D2. Tipografi — **P2**

- Semua heading global ditulis Open Sans Black + `uppercase` (`globals.css` h1–h5; 203 pemakaian `uppercase`).
- Akibatnya hierarki datar, situs terasa "berteriak", dan judul panjang (artikel, studi kasus) sulit dibaca.
- Open Sans adalah pilihan default yang netral. Untuk agensi kreatif, tipografi seharusnya ikut membawa kepribadian.

**Rekomendasi:**

- Gunakan satu display face berkarakter untuk headline, dipasangkan dengan text face yang tenang.
- _Sentence case_ untuk heading panjang. Uppercase hanya untuk label pendek, itu pun jarang.
- Ukuran fluid dengan `clamp()`.
- `text-wrap: balance` untuk heading dan `text-wrap: pretty` untuk paragraf.

### D3. Ciri template generik yang sebaiknya dikurangi — **P2**

- Eyebrow ALL-CAPS dengan tracking lebar di hampir setiap seksi, misalnya:
  - "PART OF @SERASAKREATIF.ID"
  - "WHY PARTNER WITH US"
  - "OUR SOLUTIONS"
  - "PORTFOLIO & PRODUCTION"
  - "CREATIVE DIRECTING & VIDEO PRODUCTION"
- Tanda "→" ditempel di teks tautan (10×).
- Font mono untuk penghitung slide.
- _Blob blur_ dekoratif di Video Showcase.
- Kartu seragam dengan efek hover-angkat yang sama.

Situs agensi kreatif adalah portofolio pertamanya. Tentukan satu elemen khas, misalnya karya nyata yang bergerak atau motif loop dari logo, lalu redam sisanya.

### D4. Peran warna — **P2**

Navy, teal, pink, dan kuning ditumpuk sebagai blok seksi tanpa aturan yang jelas. Contohnya studi kasus: navy → putih → teal → pink. Usulan peran:

| Warna  | Peran                                                        |
| ------ | ------------------------------------------------------------ |
| Navy   | Permukaan brand                                              |
| Teal   | Aksen interaktif di atas gelap                               |
| Pink   | Khusus CTA utama (dengan varian teks gelap untuk teks kecil) |
| Kuning | Hanya untuk sorotan data di atas navy                        |

### D5. Alur halaman beranda — **P2**

- Urutan saat ini: hero → logo → portofolio → video → _apa yang kami lakukan_ (hanya 2 baris, terkesan belum selesai) → panduan → CTA.
- Usulan urutan: hero dengan CTA → bukti (logo) → layanan (tautan ke halaman layanan) → karya pilihan → proses/testimoni → panduan → CTA.
- Ada ruang kosong besar di bawah marquee logo.

---

## 9. Performa

### F1. Sentry Replay di bundle bersama — **P1**

`sentry.client.config.js:58` memuat `replayIntegration` secara statis. Bundle tetap ikut terkirim walaupun DSN kosong.

| Chunk           | Ukuran (gzip) | Isi          |
| --------------- | ------------- | ------------ |
| `656-*.js`      | 115 kB        | Sentry core  |
| `afd672a5-*.js` | 38 kB         | rrweb/replay |

Lighthouse mencatat 133–144 KiB JavaScript yang tidak terpakai di **setiap** halaman.

**Perbaikan:**

- Pakai `Sentry.lazyLoadIntegration('replayIntegration')` setelah `load`, atau hapus Replay sama sekali.
- Pertimbangkan inisialisasi Sentry di `requestIdleCallback`.

### F2. LCP mobile 3,1–4,5 dtk — **P1**

| Halaman              | Elemen LCP             | Rincian                                                                                                                        | Perbaikan                                                                           |
| -------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Beranda              | gambar tile Pregnansia | _load time_ 3,0 dtk                                                                                                            | `fetchPriority="high"`, AVIF; hapus `priority` dari gambar yang tidak terlihat (M5) |
| `/services/printing` | paragraf               | _render delay_ 4,0 dtk; blok hero memakai `animate-slide-up` yang mulai dari `opacity:0` (`app/services/printing/page.jsx:65`) | Jangan beri animasi masuk pada elemen LCP                                           |
| `/services`          | paragraf               | _render delay_ 2,6 dtk                                                                                                         | Kurangi JS hidrasi (F3)                                                             |

### F3. Halaman penuh sebagai Client Component — **P2**

`HomePageClient`, `ServicesPageClient`, `Footer`, `ClientLogos`, dan lainnya memakai `'use client'` hanya untuk toggle bahasa. Akibatnya hidrasi besar dan TBT mobile 230–360 ms.

**Perbaikan:**

- Jadikan seksi statis sebagai Server Component dengan pola `<Lang id en>` yang sudah ada.
- Sisakan _island_ klien kecil, misalnya accordion, carousel, dan form.

### F4. JavaScript lama — **P3**

Ada 23 KiB polyfill. Tambahkan `browserslist` modern di `package.json`.

### F5. Video — **P2**

- `public/assets/videos` berukuran 32 MB, dan `pregnansia.mp4` sendiri 10,7 MB.
- Tidak ada `poster`, sehingga muncul kotak hitam besar di studi kasus.

**Perbaikan:**

- Encode ulang H.264 720p ke ±1,5–2,5 MB, plus versi AV1/WebM.
- Tambahkan `poster`.
- Alternatifnya, gunakan video CDN (Mux / Cloudflare Stream, HLS).

### F6. Gambar — **P3**

- Thumbnail YouTube `maxresdefault.jpg` (tidak selalu tersedia) diproses lewat optimizer dengan `quality={90}`. Simpan thumbnail secara lokal.
- Logo berupa PNG 1080px (160 KB) untuk tampilan 128px, dan berganti antara dua file PNG saat scroll. Gunakan satu SVG inline dengan `currentColor`.
- Sumber foto tim berupa PNG 1,2 MB. Konversi ke WebP/AVIF di sumber.

### F7. Header — **P2**

- Belum ada CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, maupun `frame-ancestors`.
- `X-Powered-By: Next.js` masih terkirim. Set `poweredByHeader: false`.
- Tambahkan cache panjang untuk `/assets/*`.

---

## 10. Kesehatan kode (singkat)

- **Kode mati:**
  - 7 komponen: `CTASection`, `CaseCard` (masih dites unit), `CaseStudiesShowcase` + `CaseStudyCard`, `CreativeReels`, `NewsCard`, `ServicesAccordion` (file kosong), `TextLink`.
  - `getAlternateUrls`.
  - `public/admin.html` (memakai Tailwind CDN).
- **API tulis tanpa autentikasi:** `POST/PUT/DELETE` di `/api/blog` dan `/api/portfolio` (`app/api/blog/route.js:54`, dst.). Tidak ada bagian situs yang memakainya. Hapus API ini bersama `admin.html`.
- **Sentry:** tambahkan `app/global-error.jsx`, dan pindahkan `sentry.client.config.js` ke `instrumentation-client.js` (sesuai peringatan build).
- **`PROJECT_STATE.md` sudah usang:** masih menyebut Tailwind 3.4, Sanity 3.99, fitur estimator, dan "build lulus".
- **Ambang Lighthouse CI terlalu longgar** (LCP 8,5 dtk, perf 0,5). Perketat ke LCP ≤2,5 dtk mobile dan a11y ≥0,95. Upload Codecov juga gagal (token tidak ada).

---

## 11. Roadmap yang disarankan

### Sprint 0: hari ini (±2–4 jam)

1. P0-1: pulihkan build (Opsi A) + `dependabot.yml` + _branch protection_.
2. P0-2: hapus PII dari event GA4, ganti event WhatsApp.

### Sprint 1: quick wins (1–2 hari)

- Hapus pil Search mengambang (U1). Hapus `!important` dan perbaiki hover `PrimaryButton` (U5).
- Token warna teks aksesibel (A1). Gaya `:focus-visible` global (A2).
- `MotionConfig reducedMotion="user"` + CSS reduced motion. Hentikan bounce tooltip (M1, M2).
- Konten accordion selalu ada di DOM + animasi grid-rows (S2, M4).
- Bug footer i18n, `aria-label` bahasa Indonesia, typo `HIGHERLOCAL`, key duplikat (U6, U2).
- Pendekkan meta description + tambahkan test (S5). URL gambar absolut di schema (S6).
- Skip link, a11y menu mobile, `autocomplete` di form (U3, U4).
- Lazy-load Sentry Replay (F1). Hapus animasi masuk di LCP Printing (F2).

### Sprint 2: kualitas & konten (1–2 minggu)

- Terjemahkan Printing, studi kasus, legal, ClientLogos, dan VideoShowcase (S1).
- Satu sumber data layanan (S3). Hero baru dengan CTA (U2).
- Overhaul token & tipografi (D1–D4). Server Components (F3).
- Kompres video + poster (F5). Plugin typography untuk blog (U9).
- `VideoObject` schema dan OG per halaman (S6, S7).

### Sprint 3: strategis

- Migrasi Next 16 + React 19.2 + Tailwind v4 (P0-1 Opsi B).
- Halaman per layanan (S3). Studi kasus yang mendalam dan program konten blog (S4).
- Satu momen motion khas (M7).
- Pantau Core Web Vitals lapangan di Search Console/CrUX.
