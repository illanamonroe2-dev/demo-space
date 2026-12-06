/**
 * KALA SPACE & ROASTERY — Pusat Konfigurasi Bisnis (data.js)
 * ---------------------------------------------------------------------------
 * Seluruh parameter operasional, daftar ruang, simulasi jadwal terisi,
 * katalog menu F&B beserta varian, paket sewa venue, hingga detail undangan
 * dikelola dari satu file ini agar mudah dikustomisasi untuk klien.
 */

window.KALA_DATA = {
  // 1. Identitas & Kontak Utama Bisnis
  brand: {
    name: 'Kala Space & Roastery',
    shortName: 'KALA',
    tagline: 'Ruang Bertumbuh, Seduhan Berkarakter, & Perayaan Bersahaja.',
    edition: 'EDISI IV — SENOPATI, JAKARTA SELATAN',
    established: 2021,
    whatsappNumber: '6281294802710', // Format internasional tanpa '+' atau '0' di depan
    whatsappDisplay: '+62 812-9480-2710',
    email: 'concierge@kalaspace.id',
    instagram: '@kalaspace.jkt',
    address:
      'Jl. Tulodong Atas No. 28, Senopati, Kebayoran Baru, Jakarta Selatan 12190',
    shortLocation: 'Senopati, Jakarta Selatan'
  },

  // 2. Jam Operasional Harian (Format 24 Jam)
  operationalHours: {
    openHour: 8,   // 08:00 WIB
    closeHour: 22, // 22:00 WIB (Batas akhir sewa ruang & operasional)
    timezoneLabel: 'WIB',
    minBookingDuration: 1,
    maxBookingDuration: 6
  },

  // 3. Modul A — Daftar Ruang Reservasi & Simulasi Slot Terisi (Booked)
  spaces: [
    {
      id: 'coworking',
      code: 'R-01',
      name: 'Co-working Desk',
      pricePerHour: 35000,
      capacityLabel: '1 Orang / Kursi Kerja',
      areaLabel: 'Quiet Zone Lt. 1',
      description:
        'Meja kerja kayu jati ergonomis dengan pencahayaan alami, internet fiber simetris 300 Mbps, dan akses stopkontak di setiap kursi.',
      highlights: ['Wi-Fi 300 Mbps', 'Kursi Ergonomis', 'Free Mineral Refill']
    },
    {
      id: 'meeting',
      code: 'R-02',
      name: 'Private Meeting Room',
      pricePerHour: 150000,
      capacityLabel: 'Hingga 10 Orang',
      areaLabel: 'Boardroom Lt. 2',
      description:
        'Ruang diskusi kedap suara untuk presentasi klien, sprint tim, atau wawancara privat. Dilengkapi Smart Display 65" & glassboard.',
      highlights: ['Kedap Suara', 'Smart TV 65" HDMI', 'Glass Whiteboard']
    },
    {
      id: 'hall',
      code: 'R-03',
      name: 'Event Hall',
      pricePerHour: 450000,
      capacityLabel: 'Hingga 150 Orang',
      areaLabel: 'Main Pavilion',
      description:
        'Aula arsitektural berlangit-langit tinggi dengan akses taman dalam, tata cahaya hangat yang dapat diredupkan, dan tata letak kursi modular.',
      highlights: ['Kapasitas 150 Pax', 'Akses Courtyard', 'Tata Cahaya Modular']
    }
  ],

  /**
   * Simulasi slot jam yang sudah terisi (booked) per ruang.
   * - `defaultBookedHours`: berlaku setiap hari agar pengujian anti-bentrok
   *   selalu aktif baik hari ini (sore/malam) maupun tanggal mendatang (pagi-malam).
   * - `dateOverrides`: opsional, jika ingin menetapkan jadwal khusus pada tanggal YYYY-MM-DD tertentu.
   * Catatan: angka jam merepresentasikan blok 1 jam (misal 19 berarti 19:00–20:00 terisi).
   */
  bookedSlots: {
    coworking: {
      defaultBookedHours: [10, 11, 19],
      weekendBookedHours: [11, 14, 19],
      dateOverrides: {}
    },
    meeting: {
      defaultBookedHours: [9, 13, 14, 18],
      weekendBookedHours: [10, 13, 18],
      dateOverrides: {}
    },
    hall: {
      defaultBookedHours: [11, 12, 13, 20],
      weekendBookedHours: [10, 11, 12, 20],
      dateOverrides: {}
    }
  },

  // 4. Modul B — Katalog Menu Digital F&B & Konfigurasi Diskon
  fnbConfig: {
    discountThreshold: 100000, // Diskon otomatis aktif mulai Rp100.000
    discountRate: 0.1,          // 10%
    categories: [
      { id: 'all', label: 'Semua' },
      { id: 'Coffee', label: 'Coffee' },
      { id: 'Non-Coffee', label: 'Non-Coffee' },
      { id: 'Meals & Pastry', label: 'Meals & Pastry' }
    ],
    pickupIntervalsMinutes: 30
  },

  menuItems: [
    {
      id: 'kala-signature-white',
      category: 'Coffee',
      code: 'CF-01',
      name: 'Kala Signature Kopi Susu',
      basePrice: 34000,
      description:
        'Double ristretto house blend (70% Gayo, 30% Toraja) dengan susu segar tertekstur dan reduksi gula aren organik.',
      variantGroups: [
        {
          name: 'Suhu',
          options: [
            { label: 'Hot', priceDelta: 0 },
            { label: 'Ice', priceDelta: 3000 }
          ]
        },
        {
          name: 'Ukuran',
          options: [
            { label: 'Regular', priceDelta: 0 },
            { label: 'Large', priceDelta: 8000 }
          ]
        }
      ]
    },
    {
      id: 'manual-brew-filter',
      category: 'Coffee',
      code: 'CF-02',
      name: 'Single Origin Pour Over V60',
      basePrice: 42000,
      description:
        'Seduhan manual biji sangrai pekan ini dengan karakter bersih, floral melati, dan akhir rasa manis jeruk keprok.',
      variantGroups: [
        {
          name: 'Suhu',
          options: [
            { label: 'Hot', priceDelta: 0 },
            { label: 'Japanese Iced', priceDelta: 4000 }
          ]
        },
        {
          name: 'Biji Kopi',
          options: [
            { label: 'Flores Bajawa', priceDelta: 0 },
            { label: 'Argopuro Natural', priceDelta: 6000 }
          ]
        }
      ]
    },
    {
      id: 'espresso-tonic',
      category: 'Coffee',
      code: 'CF-03',
      name: 'Botanical Espresso Tonic',
      basePrice: 38000,
      description:
        'Single origin espresso di atas botanical tonic water dingin dengan aroma rosemary panggang dan kulit lemon.',
      variantGroups: [
        {
          name: 'Penyajian',
          options: [
            { label: 'Ice Classic', priceDelta: 0 },
            { label: 'Extra Shot Ice', priceDelta: 9000 }
          ]
        },
        {
          name: 'Ukuran',
          options: [
            { label: 'Regular', priceDelta: 0 },
            { label: 'Large', priceDelta: 7000 }
          ]
        }
      ]
    },
    {
      id: 'flat-white-oat',
      category: 'Coffee',
      code: 'CF-04',
      name: 'Velvet Flat White',
      basePrice: 36000,
      description:
        'Micro-foam lembut berpadu espresso medium-roast bernuansa cokelat hitam dan kacang hazelnut.',
      variantGroups: [
        {
          name: 'Suhu',
          options: [
            { label: 'Hot', priceDelta: 0 },
            { label: 'Ice', priceDelta: 3000 }
          ]
        },
        {
          name: 'Susu',
          options: [
            { label: 'Fresh Dairy', priceDelta: 0 },
            { label: 'Barista Oat Milk', priceDelta: 10000 }
          ]
        }
      ]
    },
    {
      id: 'uji-matcha-latte',
      category: 'Non-Coffee',
      code: 'NC-01',
      name: 'Ceremonial Uji Matcha Latte',
      basePrice: 40000,
      description:
        'Matcha first-harvest dari Uji, Kyoto yang dikocok chasen tradisional untuk umami pekat tanpa rasa getir berlebih.',
      variantGroups: [
        {
          name: 'Suhu',
          options: [
            { label: 'Hot', priceDelta: 0 },
            { label: 'Ice', priceDelta: 3000 }
          ]
        },
        {
          name: 'Ukuran',
          options: [
            { label: 'Regular', priceDelta: 0 },
            { label: 'Large', priceDelta: 9000 }
          ]
        }
      ]
    },
    {
      id: 'kulit-kakao-chocolate',
      category: 'Non-Coffee',
      code: 'NC-02',
      name: '72% Bali Single-Estate Chocolate',
      basePrice: 37000,
      description:
        'Cokelat murni Tabanan Bali 72% dengan tekstur kental lembut dan sentuhan garam laut Kusamba.',
      variantGroups: [
        {
          name: 'Suhu',
          options: [
            { label: 'Hot', priceDelta: 0 },
            { label: 'Ice', priceDelta: 3000 }
          ]
        },
        {
          name: 'Ukuran',
          options: [
            { label: 'Regular', priceDelta: 0 },
            { label: 'Large', priceDelta: 8000 }
          ]
        }
      ]
    },
    {
      id: 'cascara-hibiscus-tea',
      category: 'Non-Coffee',
      code: 'NC-03',
      name: 'Cascara & Rosella Artisan Tea',
      basePrice: 32000,
      description:
        'Seduhan kulit ceri kopi kering dari Gayo dengan kelopak rosella merah, kayu manis, dan madu hutan.',
      variantGroups: [
        {
          name: 'Suhu',
          options: [
            { label: 'Hot Pot', priceDelta: 0 },
            { label: 'Cold Steeped', priceDelta: 3000 }
          ]
        },
        {
          name: 'Manis',
          options: [
            { label: 'Normal Honey', priceDelta: 0 },
            { label: 'Less Sweet', priceDelta: 0 }
          ]
        }
      ]
    },
    {
      id: 'butter-croissant',
      category: 'Meals & Pastry',
      code: 'MP-01',
      name: 'French Cultured Butter Croissant',
      basePrice: 29000,
      description:
        'Viennoiserie berlapis renyah yang dipanggang setiap pagi dengan mentega fermentasi Prancis.',
      variantGroups: [
        {
          name: 'Varian',
          options: [
            { label: 'Classic Plain', priceDelta: 0 },
            { label: 'Almond Frangipane', priceDelta: 9000 }
          ]
        },
        {
          name: 'Pendamping',
          options: [
            { label: 'Tanpa Tambahan', priceDelta: 0 },
            { label: 'House Berry Compote & Butter', priceDelta: 6000 }
          ]
        }
      ]
    },
    {
      id: 'truffle-mushroom-sourdough',
      category: 'Meals & Pastry',
      code: 'MP-02',
      name: 'Wild Mushroom & Poached Egg Sourdough',
      basePrice: 58000,
      description:
        'Roti country sourdough panggang dengan tumisan tiga jenis jamur lokal, ricotta segar, minyak truffle, dan telur kampung.',
      variantGroups: [
        {
          name: 'Porsi',
          options: [
            { label: 'Regular (1 Slice Besar)', priceDelta: 0 },
            { label: 'Full Plate (2 Slices)', priceDelta: 22000 }
          ]
        },
        {
          name: 'Tambahan',
          options: [
            { label: 'Standar', priceDelta: 0 },
            { label: 'Smoked Beef Brisket', priceDelta: 18000 }
          ]
        }
      ]
    },
    {
      id: 'sei-sapi-sambal-luat',
      category: 'Meals & Pastry',
      code: 'MP-03',
      name: 'Smoked Sei Sapi Rice Bowl',
      basePrice: 64000,
      description:
        'Irisan daging sapi asap kayu kosambi khas Kupang di atas nasi hangat organik, daun singkong tumbuk, dan sambal luat jeruk.',
      variantGroups: [
        {
          name: 'Porsi',
          options: [
            { label: 'Regular', priceDelta: 0 },
            { label: 'Double Meat', priceDelta: 24000 }
          ]
        },
        {
          name: 'Tingkat Pedas',
          options: [
            { label: 'Sambal Pisah / Mild', priceDelta: 0 },
            { label: 'Pedas Autentik', priceDelta: 0 }
          ]
        }
      ]
    }
  ],

  // 5. Modul C — Kalkulator Paket Sewa Venue & Gathering
  venueCalculator: {
    minGuests: 10,
    maxGuests: 150,
    defaultGuests: 35,
    minDuration: 3,
    maxDuration: 12,
    defaultDuration: 4,
    smallRoomMaxCapacity: 40, // Jika tamu > 40 orang, otomatis kunci ke Main Event Hall
    dpPercentage: 0.3,        // DP 30%
    settlementPercentage: 0.7,// Pelunasan 70%

    rooms: [
      {
        id: 'studio-lounge',
        name: 'Intimate Studio Lounge',
        maxCapacity: 40,
        pricePerHour: 275000,
        subtitle: 'Maks. 40 Tamu · Ruang Semi-Privat & Teras Dalam',
        description:
          'Ideal untuk lokakarya kreatif, diskusi buku, rapat dewan, atau jamuan makan malam intim hingga 40 orang.'
      },
      {
        id: 'main-event-hall',
        name: 'Main Event Hall',
        maxCapacity: 150,
        pricePerHour: 450000,
        subtitle: 'Maks. 150 Tamu · Aula Utama & Courtyard Penuh',
        description:
          'Aula utama berkapasitas besar untuk peluncuran produk, townhall perusahaan, pertunjukan akustik, hingga resepsi pernikahan intim.'
      }
    ],

    cateringPackages: [
      {
        id: 'none',
        name: 'Tanpa Konsumsi',
        pricePerPax: 0,
        detail: 'Hanya penggunaan ruang & air mineral stasiun refill'
      },
      {
        id: 'coffee-break',
        name: 'Coffee Break',
        pricePerPax: 45000,
        detail: 'Specialty Coffee / Artisan Tea + 2 Kudapan Gurih & Manis per orang'
      },
      {
        id: 'buffet',
        name: 'Buffet',
        pricePerPax: 110000,
        detail: 'Hidangan Prasmanan Nusantara Modern (Pembuka, 3 Menu Utama, Penutup & Minuman)'
      }
    ],

    addons: [
      {
        id: 'sound-system',
        name: 'Sound System',
        price: 750000,
        detail: 'Acoustic Array Speaker, 2 Wireless Microphone & Audio Mixer'
      },
      {
        id: 'projector-screen',
        name: 'Projector & Screen',
        price: 450000,
        detail: 'Laser Projector Full HD 4.500 Lumens + Layar Proyeksi 120 Inci'
      },
      {
        id: 'photo-doc',
        name: 'Dokumentasi Foto',
        price: 1500000,
        detail: '1 Fotografer In-House (4 Jam Liputan + 80 Foto Kurasi Resolusi Tinggi)'
      }
    ]
  },

  // 6. Modul D — Contoh Undangan Digital & RSVP (Hosted at Kala Space)
  invitation: {
    defaultGuestName: 'Tamu Undangan',
    eventCategory: 'INTIMATE EVENING RECEPTION & GATHERING',
    hostsTitle: 'Arka Pradipta & Nadin Saraswati',
    eventSubtitle: 'Perayaan Pernikahan Intim & Jamuan Makan Malam Keluarga',
    // Tanggal acara mendatang (format ISO dengan zona waktu WIB +07:00)
    eventDateISO: '2027-01-24T18:30:00+07:00',
    eventDateFormatted: 'Minggu, 24 Januari 2027',
    eventTimeFormatted: '18:30 – 21:30 WIB',
    venueName: 'Main Event Hall — Kala Space & Roastery',
    venueAddress:
      'Jl. Tulodong Atas No. 28, Senopati, Kebayoran Baru, Jakarta Selatan 12190',
    dressCode: 'Monokrom Hangat / Earth Tone Formal',
    bankInfo: {
      bankName: 'Bank Central Asia (BCA)',
      accountNumber: '5410889201',
      accountHolder: 'Arka Pradipta',
      note: 'Tanda kasih digital (opsional)'
    },
    initialGuestbook: [
      {
        id: 'seed-1',
        name: 'Rendra Mahendra',
        attendance: 'Hadir',
        guestsCount: 2,
        message:
          'Selamat menempuh babak baru Arka & Nadin. Tidak sabar merayakan malam hangat bersama kalian di Kala Space!',
        createdAt: '2 hari lalu'
      },
      {
        id: 'seed-2',
        name: 'Clarissa Wijaya',
        attendance: 'Hadir',
        guestsCount: 1,
        message:
          'Turut berbahagia untuk kalian berdua! Semoga perjalanan ke depan selalu dipenuhi ketenangan dan saling pengertian.',
        createdAt: 'Kemarin'
      },
      {
        id: 'seed-3',
        name: 'Dimas & Larasati',
        attendance: 'Tidak Hadir',
        guestsCount: 0,
        message:
          'Mohon maaf kami sedang berada di luar kota pada akhir pekan tersebut. Doa terbaik kami kirimkan untuk Arka & Nadin.',
        createdAt: '3 jam lalu'
      }
    ]
  }
};
