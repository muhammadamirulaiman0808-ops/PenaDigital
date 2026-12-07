export type UiLang = 'ms' | 'en';

export const UI_TEXT = {
  ms: {
    brandSub: 'Penjana Surat Rasmi Standard Kerajaan & Korporat',
    tabSurat: 'Penjana Surat Rasmi',
    tabDialect: 'Penterjemah Dialek',
    tabAudio: 'Transkripsi Audio',
    freeQuotaLabel: 'Had Percuma',
    creditLabel: 'Kredit',
    proActiveBadge: 'PRO AKTIF · Tanpa Had',
    proBtnActive: 'Pro Aktif',
    proBtnLabel: 'Pas Pro (RM10)',
    loginBtn: 'Log Masuk',
    installApp: 'Pasang App',
    step1: 'Pilih Templat',
    step2: 'Isi Maklumat',
    step3: 'Semak & Eksport',
    selectorBadge: 'Format Rasmi Terkini 2026',
    selectorTitle: 'Pilih Templat Surat Rasmi Anda',
    selectorDesc:
      'Isi beberapa butiran penting dalam 30 saat. AI akan menyusun surat mengikut piawaian rasmi Malaysia, siap untuk dimuat turun ke Word atau PDF.',
    searchPlaceholder: 'Cari templat...',
    useTemplate: 'Gunakan Templat',
    selected: 'Dipilih',
    whyTitle: 'Kenapa Guna PenaDigital AI?',
    faqTitle: 'Soalan Lazim (FAQ)',
    recentTitle: 'Surat Terkini Anda',
    clearHistory: 'Padam Rekod',
    dialectBadge: 'Penterjemah Dialek Malaysia',
    dialectTitle: 'Tukar Dialek & Manglish ke Bahasa Baku',
    dialectDesc:
      'Taip dalam loghat Kelantan, Utara, Sabah, Sarawak, atau Manglish — AI tukarkan kepada Bahasa Melayu Baku atau Formal English.',
    audioBadge: 'Transkripsi Audio & Minit AI',
    audioTitle: 'Rakam atau Muat Naik Audio Jadi Teks',
    audioDesc:
      'Rakam suara terus menggunakan mikrofon atau muat naik fail audio (.mp3, .wav, .m4a, .webm — maks 10MB). AI akan transkripsikan dan hasilkan minit mesyuarat atau nota ringkas.',
    pricingBadge: 'Bayar Sekali Sahaja · Tiada Auto-Debit',
    pricingTitle: 'Pilih Pelan PenaDigital AI Anda',
    pricingSub:
      'Bayaran FPX ToyyibPay sekali sahaja. Kami TIDAK membuat potongan automatik bulanan daripada akaun bank anda.',
    proCardTitle: 'Pas Pro 30 Hari',
    proCardDesc:
      'Bayar RM10 sekali sahaja untuk akses tanpa had selama 30 hari bagi semua 3 alat (Surat, Dialek & Audio). Tiada auto-debit.',
  },
  en: {
    brandSub: 'Official Malaysian Government & Corporate Letter Generator',
    tabSurat: 'Letter Generator',
    tabDialect: 'Dialect Translator',
    tabAudio: 'Audio Transcription',
    freeQuotaLabel: 'Free Quota',
    creditLabel: 'Credits',
    proActiveBadge: 'PRO ACTIVE · Unlimited',
    proBtnActive: 'Pro Active',
    proBtnLabel: 'Pro Pass (RM10)',
    loginBtn: 'Sign In',
    installApp: 'Install App',
    step1: 'Choose Template',
    step2: 'Fill Details',
    step3: 'Review & Export',
    selectorBadge: 'Latest Official Format 2026',
    selectorTitle: 'Choose Your Official Letter Template',
    selectorDesc:
      'Fill in a few quick details in 30 seconds. AI drafts your letter in official Malaysian format, ready to download as Word or PDF.',
    searchPlaceholder: 'Search templates...',
    useTemplate: 'Use Template',
    selected: 'Selected',
    whyTitle: 'Why Use PenaDigital AI?',
    faqTitle: 'Frequently Asked Questions (FAQ)',
    recentTitle: 'Your Recent Letters',
    clearHistory: 'Clear History',
    dialectBadge: 'Malaysian Dialect Translator',
    dialectTitle: 'Convert Dialects & Manglish to Standard Language',
    dialectDesc:
      'Type in Kelantan, Northern, Sabah, Sarawak dialect or Manglish — AI translates accurately into Standard Malay or Formal English.',
    audioBadge: 'AI Audio Transcription & Minutes',
    audioTitle: 'Record or Upload Audio to Text',
    audioDesc:
      'Record directly with your microphone or upload an audio file (.mp3, .wav, .m4a, .webm — max 10MB). AI transcribes and summarizes meeting minutes or lecture notes.',
    pricingBadge: 'One-Time Payment Only · No Auto-Debit',
    pricingTitle: 'Choose Your PenaDigital AI Plan',
    pricingSub:
      'One-time FPX ToyyibPay payment only. We NEVER auto-deduct monthly payments from your bank account.',
    proCardTitle: '30-Day Pro Pass',
    proCardDesc:
      'Pay RM10 once for 30 days of unlimited access across all 3 tools (Letters, Dialects & Audio). No auto-debit.',
  },
} as const;

export const CATEGORY_LABELS_EN: Record<string, string> = {
  semua: 'All Templates',
  kerja: 'Jobs & Career',
  pelajar: 'Students & University',
  aduan_rayuan: 'Complaints & Appeals',
  perniagaan: 'Business & Community',
};

export const TEMPLATE_TRANSLATIONS_EN: Record<string, { name: string; description: string; category: string }> = {
  cuti_kerja: {
    name: 'Leave Application Letter',
    description: 'Apply for annual, emergency, or personal leave from your employer.',
    category: 'Work',
  },
  letak_jawatan: {
    name: 'Resignation Letter',
    description: 'Official notice of resignation according to your contract notice period.',
    category: 'Work',
  },
  rayuan_kenaikan: {
    name: 'Salary Review / Promotion Appeal',
    description: 'Submit a polite appeal for salary adjustment based on your contributions.',
    category: 'Work',
  },
  tunjuk_sebab: {
    name: 'Show Cause Reply Letter',
    description: 'Provide an official and respectful explanation to an employer show-cause letter.',
    category: 'Work',
  },
  cuti_pelajar: {
    name: 'Class Exemption / Medical Leave Letter',
    description: 'Request class exemption or medical leave from your dean, lecturer, or tutor.',
    category: 'Student',
  },
  rayuan_peperiksaan: {
    name: 'Grade Review / Academic Appeal Letter',
    description: 'Submit an official appeal for exam grade review or continuation of study.',
    category: 'Student',
  },
  aduan_pbt: {
    name: 'Municipal Council (PBT) Public Complaint',
    description: 'Report road damage, broken streetlights, clogged drains, or public nuisances.',
    category: 'Complaint',
  },
  rayuan_saman: {
    name: 'Summons / Compound Reduction Appeal',
    description: 'Appeal for compound discount on PBT, PDRM, or JPJ traffic summonses.',
    category: 'Appeal',
  },
  tuntutan_bayaran: {
    name: 'Overdue Invoice Payment Reminder',
    description: 'Polite reminder or official demand notice for overdue business invoices.',
    category: 'Business',
  },
  jemputan_rasmi: {
    name: 'Official VIP / Speaker Invitation Letter',
    description: 'Formal invitation to VIPs, guest speakers, or officiators for community/school events.',
    category: 'Community',
  },
};
