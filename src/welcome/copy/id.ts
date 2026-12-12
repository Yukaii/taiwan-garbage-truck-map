import type { WelcomeCopy } from './types';

export const id: WelcomeCopy = {
  meta: {
    title: 'Cara Buang Sampah & Jadwal Truk Sampah Taiwan | Peta Truk Sampah',
    description:
      'Dengar musik Für Elise di gang? Pelajari cara buang sampah di Taiwan dan cek jadwal serta titik henti truk sampah di Taipei, New Taipei, Taichung, Kaohsiung & lainnya.',
    siteName: 'Peta Truk Sampah Taiwan',
  },
  skipToContent: 'Lompat ke konten utama',
  nav: {
    brand: 'Peta Truk Sampah',
    openMap: 'Buka peta',
    langLabel: 'Pilih bahasa',
    toggleThemeLight: 'Ganti ke mode terang',
    toggleThemeDark: 'Ganti ke mode gelap',
  },
  hero: {
    badge: 'Tradisi musik truk sampah khas Taiwan',
    titleLine1: 'Dengar musiknya?',
    titleLine2: 'Saatnya kejar truk sampah!',
    subtitle:
      'Truk kuning memutar Für Elise atau The Maiden’s Prayer saat warga keluar membawa kantong sampah. Tidak perlu menebak lagi: cek titik henti, rute, dan jam tiba di peta.',
    ctaPrimary: 'Buka peta truk sampah',
    ctaSecondary: 'Lihat tampilannya',
    sceneAriaLabel:
      'Ilustrasi gang sore hari di Taiwan dengan truk sampah kuning bermusik, truk daur ulang putih-hijau di belakangnya, warga membawa kantong sampah, dan pengendara motor mengejar truk sampah di malam hari',
    game: {
      prompt: 'Pemanasan dulu: lempar kantong sampah tepat ke bak truk!',
      tossButton: 'Lempar kantong!',
      scoreLabel: (n) => `${n} kantong masuk`,
      ranks: {
        idle: 'Ketuk tombol atau gambar untuk mencoba melempar',
        first: 'Masuk mulus! Pas banget sebelum truk jalan lagi.',
        good: 'Jagoan lempar gang, tetangga ikut tepuk tangan!',
        great: 'Lemparan seakurat permainan pasar malam!',
        master: 'Master kejar truk sampah! Sudah seperti warga lokal Taiwan.',
      },
      hitFeedback: ['Masuk!', 'Pas!', 'Mantap!', 'Gol!'],
      ariaAnnouncement: (count, feedback) => `${feedback} Total ${count} kantong masuk.`,
    },
  },
  showcase: {
    eyebrow: 'Yang akan Anda lihat',
    title: 'Hitung mundur di setiap titik henti',
    subtitle: 'Setiap titik henti menampilkan sisa waktu kedatangan, dan tiap rute menampilkan urutan pemberhentiannya.',
    card: {
      title: 'Kartu titik henti',
      body: 'Berapa menit lagi truk tiba, jenis sampah yang diambil hari ini, plus arah, favorit, atau berbagi sekali ketuk.',
    },
    route: {
      title: 'Seluruh rute',
      body: 'Diurutkan sesuai arah jalan truk; titik yang sudah lewat berwarna abu-abu. Posisi truk diperkirakan dari jadwal resmi (New Taipei & Taichung juga mendukung GPS langsung).',
    },
    demoNote: 'Contoh tampilan: nama jalan ditampilkan dalam huruf Latin/Mandarin, sedangkan antarmuka mengikuti bahasa pilihan Anda.',
  },
  story: {
    eyebrow: 'Awal mula peta ini',
    quote: '“Menunggu truk sampah terlalu pasif. Aku mau mencarinya sendiri!”',
    nightBadge: '22:00 · Kaohsiung',
    summary:
      'Seorang perempuan Korea yang tinggal di Taiwan ingin sekali merasakan langsung melempar sampah ke truk sampah, tetapi apartemennya di Kaohsiung punya ruang sampah sendiri sehingga ia tak pernah bertemu truknya. Pukul 10 malam, ia mengajak suaminya naik motor mengejar truk sampah. Peta ini dibuat agar siapa saja bisa langsung menemukan truk berikutnya.',
    creditPrefix: 'Terinspirasi dari komik Instagram ',
    creditAuthorHandle: '@yun_san1208',
    creditMiddle: ' berjudul ',
    creditComicTitle: '“Wishlist Orang Korea di Taiwan: Buang Sampah”',
    creditSuffix: '. Terima kasih telah menggambar keseharian Taiwan dengan begitu hangat.',
    creditAriaPost: 'Lihat komik asli @yun_san1208 di Instagram',
    creditAriaAuthor: 'Kunjungi profil Instagram @yun_san1208',
  },
  cities: {
    eyebrow: 'Wilayah cakupan',
    title: 'Mencakup 11 kota & kabupaten di Taiwan',
    subtitle: 'Lebih dari 90.000 jadwal henti resmi yang disinkronkan tiap minggu dari data terbuka pemerintah, plus jadwal per distrik (Mandarin).',
    scheduleCta: 'Lihat jadwal',
    mapCta: 'Jelajahi semua titik di peta',
  },
  tips: {
    eyebrow: 'Panduan buang sampah di Taiwan',
    title: '5 hal penting sebelum membuang sampah',
    items: [
      {
        title: 'Pisahkan sampah umum, daur ulang, dan sisa makanan',
        body: 'Pisahkan sebelum keluar rumah. Tuang sisa makanan langsung ke tong di belakang truk; jangan ikut membuang kantong plastiknya.',
      },
      {
        title: 'Taipei & New Taipei wajib pakai kantong resmi',
        body: 'Sampah umum di Taipei dan New Taipei harus memakai kantong sampah resmi (dibeli di minimarket/supermarket); daur ulang tidak perlu. Keelung, Taoyuan, Hsinchu, Taichung, Tainan, Kaohsiung, Yilan, Changhua & Yunlin boleh memakai kantong biasa.',
      },
      {
        title: 'Truk kuning untuk sampah umum, truk putih untuk daur ulang',
        body: 'Lempar sampah umum ke truk kuning (tong sisa makanan ada di belakang). Truk daur ulang biasanya mengikuti tepat di belakang atau datang di hari tertentu.',
      },
      {
        title: 'Perhatikan hari libur (sering kali Rabu & Minggu)',
        body: 'Taipei dan Kaohsiung libur tiap Rabu dan Minggu; di New Taipei dan Taichung tergantung titik hentinya. Cek dulu di peta sebelum keluar.',
      },
      {
        title: 'Datang 5 menit lebih awal',
        body: 'Lalu lintas dan banyaknya sampah dapat membuat truk datang beberapa menit lebih cepat atau lebih lambat.',
      },
    ],
  },
  bins: {
    eyebrow: 'Sedang di luar rumah?',
    title: 'Di mana tempat sampah jalanan di Taipei?',
    body: 'Tempat sampah umum di Taipei cukup jarang, biasanya di halte bus, pintu keluar MRT, dan pinggir trotoar. Peta dapat menampilkan 600+ tempat sampah pejalan kaki serta 100+ lokasi seperti stasiun MRT dan taman. Hanya untuk sampah kecil saat berjalan; sampah rumah tangga dilarang (denda hingga NT$6.000) dan harus dibuang ke truk sampah.',
    mapCta: 'Tampilkan tempat sampah di peta',
    listCta: 'Daftar per distrik (Mandarin)',
  },
  finalCta: {
    title: 'Siap mengejar truk sampah malam ini?',
    body: 'Tidak perlu unduh dari toko aplikasi. Buka langsung di browser, simpan titik favorit, dan tambahkan ke layar utama agar jadwal bisa dicek offline.',
    button: 'Buka Peta Truk Sampah',
  },
  footer: {
    navLabel: 'Tautan bawah',
    openMap: 'Peta interaktif',
    llms: 'Panduan AI (llms.txt)',
    mcp: 'Server MCP',
    github: 'GitHub',
    privacy: 'Kebijakan privasi',
    disclaimer:
      'Jadwal berasal dari data terbuka pemerintah daerah dan Kementerian Lingkungan Taiwan. Waktu tiba sebenarnya dapat berubah tergantung kondisi lalu lintas.',
  },
};
