/**
 * Copy Bahasa Indonesia untuk Serasa Kreatif
 * Semua teks UI dan konten marketing dalam satu file terpusat
 */

export const nav = {
  portfolio: 'Portofolio',
  services: 'Layanan',
  about: 'Tentang',
  blog: 'Blog',
  contact: 'Kontak',
}

export const hero = {
  // Hero utama - R/GA inspired dengan identitas Serasa
  // SEO: this is the homepage <h1> and the server-rendered default language — keep the primary
  // keyword ("agensi kreatif", "social media", "Jakarta") in it.
  headline: 'AGENSI KREATIF & SOCIAL MEDIA JAKARTA',
  subhead:
    'Serasa Kreatif membantu brand di Jakarta, Bintaro & Jabodetabek tumbuh lewat strategi merek, konten, dan kampanye digital yang relevan dan terukur.',

  // CTAs
  ctaPrimary: 'Mulai Proyek',
  ctaSecondary: 'Lihat Karya',
}

export const services = {
  sectionHeadline: 'APA YANG KAMI LAKUKAN',
  sectionIntro:
    'Kami menggabungkan kreativitas dengan strategi untuk menciptakan solusi yang menggerakkan bisnis Anda. Dari branding hingga social media management dan cetak B2B, setiap layanan dirancang untuk memberikan hasil yang nyata.',
  ctaLearnMore: 'HUBUNGI KAMI',
  ctaViewAll: 'LIHAT SEMUA LAYANAN',

  items: [
    {
      title: 'Social Media Management',
      slug: 'social-media-management',
      shortDescription:
        'Produksi konten harian, pengelolaan komunitas, dan kampanye viral agar brand Anda tetap menarik dan relevan.',
      details: [
        'Kalender Konten & Perencanaan',
        'Employee-Generated Content (278 ribu views organik BK)',
        'Viral Storytelling (82 ribu views Instagram Arkaff)',
        'Community Management & Pertumbuhan Akun',
        'Analitik Bulanan & Audit Performa',
      ],
      preview: '/assets/images/thumbnail/Thumbnail-Arkaff.webp',
    },
    {
      title: 'Iklan Digital & Digital Marketing',
      slug: 'iklan-digital',
      shortDescription:
        'Kampanye iklan berbasis data dengan penargetan strategis untuk mengubah views media sosial menjadi omzet nyata.',
      details: [
        'Penargetan Hyperlocal (closing rate 29% Pregnansia)',
        'Lead Generation (200+ leads per bulan BK)',
        'Optimasi Meta Ads & Google Ads',
        'Copywriting Penjualan yang Konversinya Tinggi',
        'Peningkatan Omzet Langsung (omzet Rp100 juta+ Kotabi)',
      ],
      preview: '/assets/images/thumbnail/Thumbnail-Pregnansia.webp',
    },
    {
      title: 'Produksi Video Komersial',
      slug: 'produksi-video',
      shortDescription:
        'Produksi video end-to-end, corporate storytelling, dan reels media sosial yang menampilkan produk dan nilai brand Anda.',
      details: [
        'Syuting Video Produk & Penulisan Skrip (peluncuran SR12 Lip Balm)',
        'Iklan Televisi (TVC) (spot 15 detik BNI Wondr)',
        'Company Profile (Manna Panna Company Profile)',
        'Motion Graphics & Editing Profesional',
      ],
      preview: '/assets/images/thumbnail/Thumbnail-SR12.webp',
    },
    {
      title: 'Branding & Positioning',
      slug: 'branding',
      shortDescription:
        'Memosisikan brand modest fashion, minuman B2B, dan kemasan dari nol hingga siap dipasarkan dengan identitas yang jelas.',
      details: [
        'Strategi Brand & USP (Arkaff modest fashion dari nol)',
        'Desain Kemasan Produk (layout Custom Box Bandar Kardus)',
        'Pembuatan Logo & Identitas Visual',
        'Pembuatan Landing Page & Peluncuran Domain',
      ],
      preview: '/assets/images/thumbnail/Thumbnail-Bandar-Kardus.webp',
    },
    {
      title: 'Pemasaran & Aktivasi B2B',
      slug: 'pemasaran-b2b',
      shortDescription:
        'Meningkatkan frekuensi pembelian dan jangkauan grosir lewat aktivasi event, user-generated content, dan penjaringan lead online.',
      details: [
        'Optimasi Konten Sosial B2B (transformasi B2B JAPO)',
        'Aktivasi Booth Event & Dukungan Canvassing',
        'Kampanye User-Generated Content (UGC)',
        'Maksimalisasi Frekuensi Pembelian (frekuensi naik 400%)',
      ],
      preview: '/assets/images/thumbnail/Thumbnail-JAPO.webp',
    },
    {
      title: 'Cetak Offset & Kemasan B2B',
      shortDescription:
        'Cetak offset premium untuk kotak kemasan custom, alat tulis perusahaan, dan katalog flyer lewat Serasa Printing.',
      details: [
        'Kotak Kemasan Corrugated Custom',
        'Alat Tulis Identitas Perusahaan (kartu nama, amplop)',
        'Flyer & Katalog Company Profile',
        'Account Manager B2B Khusus & Presisi Warna',
      ],
      preview: '/assets/images/serasa-printing/serasa_b2b_layanan-cetak-offset_1x1_v1.jpg',
      link: '/services/printing',
      brandName: 'Serasa Printing',
    },
  ],
}

export const servicesPage = {
  pageTitle: 'Layanan',
  heroHeadline: 'LAYANAN SERASA KREATIF',
  heroDescription:
    'Kami bermitra dengan klien untuk Branding, Social Media Management, Kampanye Digital, Produksi Video, dan Cetak Offset B2B. Kami memiliki keahlian di berbagai sektor untuk membantu UMKM tumbuh dan bersaing.',

  servicesHeadline: 'LAYANAN',
  servicesIntro:
    'Kami bekerja lintas disiplin untuk menemukan solusi kreatif yang terukur dan relevan dengan kebutuhan bisnis lokal.',

  items: services.items,
}

export const portfolio = {
  sectionHeadline: 'PORTOFOLIO',
  sectionSubhead: 'Transformasi merek yang berhasil untuk klien-klien kami',
  ctaViewDetail: 'Lihat Detail',
  ctaViewAll: 'LIHAT SEMUA KARYA',
}

export const clientLogos = {
  sectionHeadline: 'Dipercaya oleh Brand Terkemuka',
  sectionSubhead:
    'Kami bangga bekerja sama dengan berbagai brand lokal dan internasional yang visioner, membantu mereka tumbuh dan berkembang melalui strategi kreatif yang tepat.',
}

export const news = {
  sectionHeadline: 'BERITA',
  ctaSeeMore: 'LIHAT LAINNYA',

  items: [
    {
      category: 'PROYEK',
      title: 'STONELAND BRAND IDENTITY',
      description: 'Membangun identitas visual premium untuk developer properti terkemuka',
      image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600&q=80',
    },
    {
      category: 'MITRA',
      title: 'KOLABORASI BARU DENGAN LOCAL BRAND',
      description: 'Partnership strategis untuk memperkuat ekosistem kreatif Indonesia',
      image: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=600&q=80',
    },
    {
      category: 'PROYEK',
      title: 'JAKARTA LAUNCHES AI LEAD CREATIVE STRATEGY',
      description: 'Inovasi AI dalam kampanye digital untuk efisiensi maksimal',
      image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&q=80',
    },
    {
      category: 'PRESS',
      title: 'NIKE BRAZIL ART AGENCY THE YEAR',
      description: 'Penghargaan internasional untuk kampanye breakthrough tahun ini',
      image: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=600&q=80',
    },
    {
      category: 'WORK',
      title: '+ ADDITION',
      description: 'Program inkubasi startup kreatif berbasis teknologi',
      image: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600&q=80',
    },
    {
      category: 'PRESS',
      title: 'COMMERCE IS SHIFTING',
      description: 'Tren e-commerce 2025 dan strategi adaptasi untuk brand lokal',
      image: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=600&q=80',
    },
  ],
}

export const contact = {
  sectionHeadline: 'GABUNG DENGAN SERASA KREATIF',
  introText:
    'Kami selalu mencari talenta kreatif yang bersemangat untuk bergabung dengan tim kami. Hubungi kami untuk memulai proyek yang berdampak bagi bisnis Anda.',

  offices: [
    { city: 'AH', country: 'ABU DHABI' },
    { city: 'AU', country: 'AUSTIN' },
    { city: 'BA', country: 'BUENOS AIRES' },
    { city: 'CN', country: 'SHENZHEN' },
    { city: 'DE', country: 'SYDNEY' },
    { city: 'JK', country: 'JAKARTA' },
    { city: 'LN', country: 'LONDON' },
    { city: 'NY', country: 'NEW YORK' },
    { city: 'SG', country: 'SINGAPORE' },
    { city: 'UK', country: 'LONDON' },
    { city: 'US', country: 'PORTLAND' },
  ],

  locationLabel: 'LOKASI',
  locationValue: 'Bintaro, Tangerang Selatan',
  emailLabel: 'EMAIL',
  emailValue: 'serasakreatif.id@gmail.com',
  instagramLabel: 'INSTAGRAM',
  instagramValue: '@serasakreatif.id',
  phoneLabel: 'WHATSAPP',
  phoneValue: '+62 812-8897-1453',
  ctaStartProject: 'MULAI PROYEK',

  // Form labels
  formCompanyName: 'Nama Perusahaan',
  formContactName: 'Nama Kontak',
  formEmail: 'Email',
  formPhone: 'Nomor WhatsApp / telepon',
  formMessage: 'Pesan singkat (scope / timeline / budget)',
  formSubmit: 'Kirim Pesan',
}

export const footer = {
  // Statement besar - identitas Serasa Kreatif
  statement: 'KAMI MENDESAIN MEREK\nDAN PENGALAMAN\nUNTUK MASA DEPAN\nINDONESIA YANG LEBIH BAIK',
  statementEmoji: '■',
  copyright: '©SERASA KREATIF 2022–SEKARANG',

  // Social links
  socialInstagram: 'Instagram',
  socialTikTok: 'TikTok',
  socialLinkedIn: 'LinkedIn',
  socialEmail: 'Email',

  // Footer links
  linkAbout: 'Tentang Kami',
  linkCareers: 'Karir',
  linkContact: 'Kontak',
  linkPrivacy: 'Pemberitahuan Privasi',
  linkTerms: 'Ketentuan Penggunaan',
}

export const metadata = {
  siteTitle: 'Serasa Kreatif — Agensi Kreatif Indonesia',
  siteDescription:
    'Studio kreatif yang menggabungkan strategi dan estetika untuk hasil yang nyata. Desain merek, kampanye digital, dan manajemen media sosial untuk membantu UMKM di Jabodetabek.',
  siteKeywords:
    'agensi kreatif indonesia, desain merek, manajemen media sosial, digital marketing, creative studio jakarta',
}
