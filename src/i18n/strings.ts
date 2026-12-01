import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import type {
  ExplorationRegion,
  LearningPath,
  LearningPathMeta,
  QuestionType,
} from '../data/models';
import {
  QUESTIONNAIRE_QUESTIONS,
  type Question,
  type VocabularyItem,
} from '../data/vocabCatalog';
import type { SeasonId, SeasonPreference, SeasonThemeConfig } from '../utils/seasonTheme';
import type { AppRoute } from '../utils/router';

export type UiLang = 'id' | 'en';

export function getDevUiLangOverride(): UiLang | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  try {
    const raw = new URLSearchParams(window.location.search).get('uiLang');
    if (raw === 'en' || raw === 'id') return raw;
  } catch {
    // Ignore malformed query string
  }
  return null;
}

/**
 * Derives UI language from `profile.currentPath` (selectedPath: LOW -> 'id', MIDDLE/HIGH -> 'en').
 * In development (`import.meta.env.DEV`), `?uiLang=en` or `?uiLang=id` forces the language for testing.
 */
export function resolveUiLanguage(path?: LearningPath | null): UiLang {
  const devOverride = getDevUiLangOverride();
  if (devOverride) return devOverride;
  return path === 'MIDDLE' || path === 'HIGH' ? 'en' : 'id';
}

export function getCurrentUiLang(): UiLang {
  const devOverride = getDevUiLangOverride();
  if (devOverride) return devOverride;
  if (typeof document !== 'undefined' && document.documentElement.lang === 'en') {
    return 'en';
  }
  return 'id';
}

const ID_STRINGS = {
  // Common / App / ErrorBoundary
  'common.close': 'Tutup',
  'common.cancel': 'Batal',
  'common.back': 'Kembali',
  'common.retry': 'Coba lagi',
  'common.loadingPage': 'Memuat halaman ekspedisi...',
  'common.dialogCloseAria': 'Tutup dialog',
  'common.unknown': 'Tidak tersedia',
  'common.active': 'Aktif',
  'common.inactive': 'Nonaktif',
  'common.available': 'Tersedia',
  'common.locked': 'Terkunci',
  'common.unlocked': 'Terbuka',
  'common.completed': 'Selesai',

  // 404 & Error Boundary
  'notFound.heading': 'Halaman Tidak Ditemukan (404)',
  'notFound.bodyPrefix': 'Rute',
  'notFound.bodyMiddle': 'tidak terdaftar di peta',
  'notFound.bodySuffix': '. Mari kembali ke jalur ekspedisi utama.',
  'notFound.backToMap': 'Kembali ke Peta Petualangan',
  'notFound.continueOnboarding': 'Lanjutkan Pengenalan',
  'notFound.backToLogin': 'Kembali ke Halaman Masuk',
  'error.defaultMessage': 'Terjadi kesalahan pada tampilan aplikasi.',
  'error.heading': 'Terjadi Kendala Tampilan',
  'error.body':
    'Ekspedisi mengalami galat tak terduga, namun progres belajarmu tetap tersimpan aman di peramban.',
  'error.detailPrefix': 'Detail:',
  'error.reload': 'Muat Ulang Halaman',
  'error.backToMap': 'Kembali ke Peta',

  // AppShell
  'shell.skipToMain': 'Lewati ke konten utama',
  'shell.appSubtitle': 'Petualangan Kosakata SMP',
  'shell.choosePathMenuAria': 'Pilih jalur belajar',
  'shell.choosePathHeader': 'PILIH JALUR BELAJAR',
  'shell.choosePathSub': 'Sesuaikan tingkat kosakata & bahasa pengantar',
  'shell.learningPathAria': 'Jalur belajar: {title}',
  'shell.pathPrefix': 'Jalur: ',
  'shell.streakAria': 'Streak {days} hari',
  'shell.sidebarStreakAria': 'Streak {days} hari, {xp} XP',
  'shell.streakDaysLabel': 'Streak {days} hari',
  'shell.soundMuteAria': 'Matikan suara efek',
  'shell.soundEnableAria': 'Nyalakan suara efek',
  'shell.settingsAria': 'Pengaturan',
  'shell.logoutAria': 'Keluar dari akun',
  'shell.mainNavAria': 'Navigasi utama',
  'shell.exploreMenuAria': 'Menu eksplorasi',
  'shell.bottomNavAria': 'Navigasi bawah',

  // Auth Screen
  'auth.heroAria': 'Pengantar Word Explorer',
  'auth.heroKicker': 'PETUALANGAN KOSAKATA SMP',
  'auth.heroSub':
    'Jelajahi 5 wilayah fantasi, selesaikan 50 pos survei interaktif, kumpulkan bintang masteri, dan buka sahabat hewan legendaris di browser mana saja.',
  'auth.formAria': 'Formulir Masuk Ekspedisi',
  'auth.heading': 'Masuk Ekspedisi',
  'auth.subheading': 'Masuk dengan akun Google untuk menyimpan progres petualanganmu.',
  'auth.signingIn': 'Memproses Masuk...',
  'auth.signInGoogle': 'Masuk dengan Google',
  'auth.or': 'ATAU',
  'auth.quickDemo': 'Jelajahi Demo (Arka Explorer)',
  'auth.backendStatusBtn': 'Status Backend & Keamanan Integrasi',
  'auth.footerNote':
    'Dirancang untuk siswa SMP belajar kosakata bahasa Inggris dengan seru dan mandiri.',
  'auth.backendDialogTitle': 'Status Konfigurasi Backend',
  'auth.backendDialogDesc':
    'Keterbukaan status layanan autentikasi Google dan batasan harian pada versi web:',
  'auth.oauthTitle': 'Google OAuth 2.0 Web Client ID',
  'auth.oauthConfigured': 'Terkonfigurasi ({preview}...)',
  'auth.serverReady': 'Server siap',
  'auth.oauthMissing':
    'Isi VITE_GOOGLE_WEB_CLIENT_ID & GOOGLE_WEB_CLIENT_ID di environment server.',
  'auth.dailyLimitTitle': 'Batas Petualangan Harian',
  'auth.statusActive': 'AKTIF',
  'auth.statusNeedsEnv': 'PERLU ENV',

  // Onboarding / Questionnaire / Diagnostic
  'onb.slide1Title': 'Selamat Datang di Word Explorer!',
  'onb.slide1Body':
    'Game petualangan edukatif untuk siswa SMP. Taklukkan 5 dunia fantasi dan kuasai ribuan kosakata bahasa Inggris dengan seru!',
  'onb.slide2Title': 'Peta Petualangan Interaktif',
  'onb.slide2Body':
    'Jelajahi Green Forest, Lost Island, Ancient Rome, Mountain Passage, dan Crystal Cave. Pecahkan teka-teki kata dan buka pos berikutnya!',
  'onb.slide3Title': 'Kuis Adaptif & Sahabat Hewan',
  'onb.slide3Body':
    'Sistem remedial adaptif memastikanmu benar-benar paham. Raih streak harian untuk membuka sahabat hewan mitologis!',
  'onb.next': 'Selanjutnya',
  'onb.startQuestionnaire': 'Mulai Kuesioner',
  'onb.dotsAria': 'Tahap pengenalan',
  'quest.title': 'Kuesioner Pengalaman Belajar',
  'quest.kicker': 'PERTANYAAN {current} DARI {total}',
  'quest.selectHint': 'Pilih salah satu jawaban di atas untuk melanjutkan',
  'quest.nextBtn': 'Pertanyaan Berikutnya',
  'quest.finishBtn': 'Lanjut ke Diagnostic Test',
  'diag.resultTitle': 'Hasil Diagnostic Test',
  'diag.scoreText': 'Skor Kamu: {score} / {total}',
  'diag.pathKicker': 'Jalur Pembelajaranmu:',
  'diag.targetSummary': 'Standar Target: {cefr} | Target: {words} kata/hari',
  'diag.disclaimer':
    'Catatan: Hasil ini adalah panduan awal belajar di Word Explorer, bukan sertifikasi resmi CEFR. Kamu tetap dapat berpindah jalur kapan saja sesuai cakupan aksesmu.',
  'diag.enterAdventure': 'Masuki Peta Petualangan!',
  'diag.title': 'Diagnostic Test',
  'diag.subtitle': 'Menentukan jalur belajar yang paling sesuai',
  'diag.questionCounter': 'Soal {current}/{total}',

  // Map Screen & Isometric World Map
  'map.sectionAria': 'Peta Petualangan Word Explorer',
  'map.canvasAria':
    'Kanvas Peta Petualangan interaktif. Gunakan mouse drag, gulir roda zoom, atau tombol panah keyboard.',
  'map.jumpStripAria': 'Lompat cepat ke wilayah peta',
  'map.showMenuAria': 'Tampilkan menu peta',
  'map.hideMenuAria': 'Sembunyikan menu peta',
  'map.statsAria': 'Total bintang {stars}, selesai {completed} dari 50 level',
  'map.imgAlt': 'Ilustrasi Peta Pulau Petualangan Word Explorer',
  'map.regionPillAria': 'Wilayah {name}, status {status}',
  'map.levelCompletedStatus': 'selesai dengan {stars} bintang',
  'map.levelAvailableStatus': 'tersedia untuk dimainkan',
  'map.levelLockedStatus': 'masih terkunci',
  'map.levelNodeAria': 'Level {id}: {title}, {status}',
  'map.lockedLevelToast': 'Selesaikan level sebelumnya untuk membuka {id}!',
  'map.explorerPosAria': 'Posisi kamu: {name}',
  'map.imgErrorText': 'Gambar peta gagal dimuat',
  'map.legendAria': 'Legenda Peta',
  'map.legendHeading': 'LEGENDA PETA',
  'map.legendCloseAria': 'Tutup legenda',
  'map.legendCompleted': 'Level Selesai & Bintang',
  'map.legendAvailable': 'Level Aktif Siap Dimainkan',
  'map.legendLocked': 'Jalur Belum Terbuka',
  'map.legendCloud': 'Tertutup awan = terkunci',
  'map.legendReplayGuide': 'Putar Ulang Panduan',
  'map.legendBtn': 'Legenda',
  'map.zoomDockAria': 'Kontrol zoom dan fokus peta',
  'map.recenterAria': 'Pusatkan ke penjelajah',
  'map.resetAria': 'Reset posisi peta',
  'map.zoomInAria': 'Perbesar peta',
  'map.zoomOutAria': 'Perkecil peta',
  'map.dailyLimitBannerTitle': 'Batas Hari Ini: 3/3 Level Selesai!',
  'map.dailyLimitBannerSub':
    'Kembalilah besok untuk level baru, atau latihan ulang level yang sudah selesai.',
  'map.nextStepPrefix': 'Mulai di sini: Ketuk untuk buka Level {id}',
  'map.dismissNextStepAria': 'Tutup petunjuk awal',
  'map.guideBadge': 'PANDUAN {step} / 3',
  'map.guideSkip': 'Lewati',
  'map.guideStep0Title': 'Langkah 1: Mulai Misi Pertamamu',
  'map.guideStep1Title': 'Langkah 2: Jelajahi Peta & Legenda',
  'map.guideStep2Title': 'Langkah 3: Camp, Lexicon, Lore & Beasts',
  'map.guideStep0Body':
    'Klik angka level emas di peta untuk membuka Level {id}. Kamu bisa menyelesaikan hingga 3 level baru setiap hari.',
  'map.guideStep1Body':
    'Pilih wilayah di bilah atas, geser peta dengan mouse/sentuhan atau tombol panah keyboard, perbesar lewat scroll wheel atau tombol +/-, dan cek Legenda di kiri bawah.',
  'map.guideStep2Body':
    'Gunakan menu navigasi untuk memantau target harian di Camp, melatih pelafalan di Lexicon, membaca Lore, dan membuka Beasts lewat streak harian.',
  'map.guideNextBtn': 'Lanjut ({step}/3)',
  'map.guideLaterBtn': 'Nanti',
  'map.guideStartLevelBtn': 'Mulai Level {id}!',
  'map.closeLevelSheetAria': 'Tutup detail level',
  'map.starsEarned': '{stars}/3 Bintang Diperoleh',
  'map.notCompletedYet': 'Belum diselesaikan',
  'map.targetVocabLabel': 'Target Kosakata:',
  'map.statQuestionsLabel': 'Soal',
  'map.statQuestionsValue': '10 Soal',
  'map.statRemedialLabel': 'Remedial',
  'map.statRemedialValue': 'Adaptif',
  'map.statMaxStarsLabel': 'Maks Bintang',
  'map.levelDailyLimitWarningTitle': 'Batas Harian Tercapai (3/3).',
  'map.levelDailyLimitWarningBody': 'Kembalilah besok untuk membuka level baru!',
  'map.startQuizLocked': 'Batas Harian Tercapai (3/3 Selesai)',
  'map.startQuizReview': 'Latihan Ulang Level (Review)',
  'map.startQuizPlay': 'Mulai Kuis Petualangan',
  'map.regionStatusLocked': 'TERKUNCI',
  'map.regionStatusDone': 'SELESAI',
  'map.regionStatusActive': 'AKTIF',
  'map.closeRegionSheetAria': 'Tutup detail wilayah',
  'map.regionLevelLabel': 'Level',
  'map.regionStarsLabel': 'Bintang',
  'map.regionStatusLabel': 'Status',
  'map.enterRegionBtn': 'Masuk Wilayah {name}',

  // Dashboard (Camp)
  'camp.avatarAlt': 'Avatar Penjelajah',
  'camp.dailyTargetLine': 'Target Harian: {words} kata • Maks {limit} pos/hari',
  'camp.replayGuideBtn': 'Putar Ulang Panduan Peta',
  'camp.logCardAria': 'Log Ekspedisi Hari Ini',
  'camp.resetTitle': 'Reset batas harian',
  'camp.logTitle': "TODAY'S EXPEDITION LOG",
  'camp.vocabKicker': 'VOCABULARY',
  'camp.vocabWords': '{count} Kata',
  'camp.vocabActive': '{count} Aktif',
  'camp.vocabMastered': 'Dikuasai: {count}',
  'camp.waypointsKicker': 'DAILY WAYPOINTS',
  'camp.waypointsDone': '{done} / {limit} Selesai',
  'camp.dailyLimitReached': 'Batas Harian Tercapai ✓',
  'camp.waypointsRemaining': '{remaining} Pos Tersisa',
  'camp.activeRegionKicker': 'WILAYAH AKTIF',
  'camp.activePostKicker': 'POS AKTIF',
  'camp.ctaViewMap': 'Lihat Peta Petualangan',
  'camp.ctaContinue': 'Lanjutkan Petualangan',
  'camp.ctaDonePrefix': '3 pos hari ini selesai • Reset dalam',
  'camp.ctaToward': 'Menuju {title}',
  'camp.streakCardLabel': 'STREAK BELAJAR',
  'camp.streakDays': '{count} Hari',
  'camp.bestRecord': 'Rekor Terbaik: {count} hari',
  'camp.goalBoth': 'Target Ekspedisi & Kosakata Tercapai!',
  'camp.goalLevels': 'Target 3 Pos Harian Tercapai!',
  'camp.goalVocab': 'Target Kosakata Harian Tercapai!',
  'camp.totalStarsLabel': 'TOTAL BINTANG',
  'camp.levelsCompletedCaption': '{done} / 50 level diselesaikan',
  'camp.worldRouteHeading': 'RUTE DUNIA EKSPEDISI',
  'camp.worldRouteSub': '5 Wilayah × 10 Level • Batas {limit} level baru/hari',
  'camp.pathCardHeading': 'JALUR PEMBELAJARAN AKTIF',
  'camp.pathCardSub': 'Pilih jalur belajar sesuai tingkat kemampuanmu:',
  'camp.dailyWordsSummary': '{count} kata harian • {uiLang}',
  'camp.trailAria': '{completed} dari {total} tahap selesai',

  // Vocabulary Screen (Lexicon)
  'lex.subtitle': 'Kamus saku petualangan — pelajari pelafalan, arti, dan contoh kalimat.',
  'lex.wordCount': '{count} Kata',
  'lex.wotdHeading': 'KATA HARI INI',
  'lex.newWordsPrefix': 'Kata baru:',
  'lex.pronounceAria': 'Dengarkan pelafalan {word}',
  'lex.meaningPrefix': 'Arti:',
  'lex.searchPlaceholder': 'Cari kata Inggris atau artinya...',
  'lex.searchAria': 'Cari kosakata',
  'lex.filterAria': 'Filter kategori kosakata',
  'lex.emptySearch': 'Tidak ditemukan kosakata untuk pencarian "{query}".',
  'lex.listenAria': 'Dengarkan {word}',
  'lex.markUnlearnedAria': 'Tandai {word} belum dikuasai',
  'lex.markLearnedAria': 'Tandai {word} sudah dikuasai',

  // Stories Screen (Lore)
  'lore.kicker': 'KISAH WILAYAH',
  'lore.subtitle':
    'Baca cerita petualangan dari tiap wilayah peta, ketuk kosakata yang disorot untuk melihat arti, lalu latih pemahaman bacaanmu.',
  'lore.completedBadge': '{done} / {total} Selesai',
  'lore.doneBadge': 'Selesai Dibaca',
  'lore.openCta': 'Ketuk untuk membaca cerita →',
  'lore.lockedHint': 'Terkunci — Selesaikan seluruh level di wilayah {region} untuk membuka cerita ini.',
  'lore.ttsUnsupported': 'Maaf, fitur suara belum didukung oleh peramban atau perangkat ini.',
  'lore.ttsNoVoice':
    'Suara bahasa Inggris tidak ditemukan di perangkat ini. Kamu tetap bisa membaca cerita secara mandiri.',
  'lore.ttsFailed':
    'Gagal memutar suara bacaan di peramban ini. Pastikan suara teks-ke-ucapan bahasa Inggris aktif di perangkatmu.',
  'lore.ttsCannotStart': 'Maaf, pemutar suara tidak dapat dijalankan di peramban ini.',
  'lore.ttsControlsAria': 'Kontrol bacaan suara cerita',
  'lore.ttsPreparing': 'Menyiapkan Suara...',
  'lore.ttsListen': 'Dengar',
  'lore.ttsPause': 'Jeda',
  'lore.ttsStop': 'Berhenti',
  'lore.ttsResume': 'Lanjutkan',
  'lore.vocabHint': 'Ketuk kata bergaris bawah untuk melihat arti kosakata Lexicon.',
  'lore.seeWordMeaningAria': 'Lihat arti kata {word}',
  'lore.vocabCardAria': 'Kartu kosakata {word}',
  'lore.closeWordCardAria': 'Tutup kartu kata',
  'lore.listenPronunciation': 'Dengar Pelafalan',
  'lore.summaryAria': 'Ringkasan cerita bahasa Indonesia',
  'lore.summaryHeading': 'Ringkasan Cerita (Bahasa Indonesia)',
  'lore.quizAria': 'Latihan pemahaman bacaan',
  'lore.quizHeading': 'Latihan Pemahaman Bacaan',
  'lore.quizTag': 'Latihan Membaca',
  'lore.feedbackCorrect': 'Benar! Jawabanmu tepat.',
  'lore.feedbackWrong': 'Belum tepat. Jawaban benar: {answer}',
  'lore.feedbackProof': 'Bukti dari cerita:',
  'lore.markReadDone': 'Selesai Dibaca ✓',
  'lore.markReadAction': 'Tandai Selesai Dibaca',

  // Companions / BeastDetailDialog
  'beasts.title': 'Sahabat Hewan',
  'beasts.subtitle':
    'Aktifkan hewan untuk menemanimu di peta petualangan dan membantu di kuis.',
  'beasts.streakPill': '{count} Hari Streak',
  'beasts.liveMotionLabel': 'Gerakan hidup:',
  'beasts.liveMotionOn': 'aktif',
  'beasts.liveMotionOff': 'nonaktif',
  'beasts.followSystem': '(mengikuti sistem)',
  'beasts.inspectAria': 'Lihat figur 3D dan detail skill {name}',
  'beasts.mythicBadge': 'Mitologis',
  'beasts.appliesTo': 'Berlaku untuk:',
  'beasts.chooseBtn': 'Pilih',
  'beasts.detailBtn': '3D & Detail',
  'beasts.detailAria': 'Detail 3D {name}',
  'beasts.streakReq': 'Streak {days} hari',
  'beasts.detailStageAriaUnlocked':
    'Model 3D interaktif {name}. Geser mendatar untuk memutar atau tekan Enter untuk reaksi.',
  'beasts.detailStageAriaLocked': 'Siluet terkunci {name}. Buka dengan streak {days} hari.',
  'beasts.detailHintUnlocked': 'Geser kanan/kiri untuk memutar figur, atau ketuk untuk reaksi.',
  'beasts.detailHintLocked':
    'Terkunci — Capai streak {days} hari untuk membuka figur dan skill.',
  'beasts.characterLabel': 'Karakter:',
  'beasts.accessoriesLabel': 'Aksesori Penjelajah:',
  'beasts.skillsHeading': '2 Kemampuan (Skill) Kuis',
  'beasts.unlimited': 'Tak terbatas',
  'beasts.perLevelSuffix': '/ level',
  'beasts.currentlyActive': 'Sedang Aktif',
  'beasts.chooseAndEquip': 'Pilih & Aktifkan',
  'beasts.unlockRequirement': 'Streak {days} hari untuk membuka',

  // Settings
  'settings.title': 'Pengaturan Ekspedisi',
  'settings.subtitle':
    'Kelola suara efek, aksesibilitas tampilan, jalur belajar, cadangan data, dan akunmu.',
  'settings.audioSection': 'Audio & Aksesibilitas',
  'settings.soundTitle': 'Efek Suara & Pelafalan',
  'settings.soundDesc':
    'Bunyi glockenspiel jawaban benar, ketukan papan kayu, dan fanfare kemenangan.',
  'settings.soundOff': 'Mati',
  'settings.contrastTitle': 'Mode Kontras Tinggi',
  'settings.contrastDesc':
    'Mempertebal garis tepi dan kontras teks untuk kenyamanan membaca maksimal.',
  'settings.standard': 'Standar',
  'settings.reducedMotionTitle': 'Kurangi Animasi Gerak',
  'settings.reducedMotionDesc':
    'Menonaktifkan animasi transisi & pin bergerak agar lebih tenang di layar.',
  'settings.motionTitle': 'Mode Animasi',
  'settings.motionDesc':
    'Pilih perilaku animasi: Hidup (selalu animasi penuh), Ikuti HP (mengikuti sistem kurangi gerakan), atau Mati.',
  'settings.motionOn': 'Hidup',
  'settings.motionAuto': 'Ikuti HP',
  'settings.motionOff': 'Mati',
  'settings.motionSystemOverrideNote':
    'HP kamu meminta gerakan dikurangi, tapi animasi tetap hidup karena pengaturan ini.',
  'settings.mapAnimationsTitle': 'Animasi Peta',
  'settings.mapAnimationsDesc':
    'Atur efek hidup di peta (kapal, air, angin, burung, penduduk): Otomatis, Penuh, Ringan, atau Mati.',
  'settings.mapAnimationsAuto': 'Otomatis',
  'settings.mapAnimationsFull': 'Penuh',
  'settings.mapAnimationsLite': 'Ringan',
  'settings.mapAnimationsOff': 'Mati',
  'settings.seasonSection': 'Tema Musiman & Dekorasi Peta',
  'settings.seasonDescPrefix': 'Palet aktif saat ini:',
  'settings.seasonAutoNote': 'Otomatis sesuai kalender',
  'settings.seasonPreviewNote': 'Pratinjau {season}',
  'settings.seasonHolidayNote':
    'Pada bulan liburan (Desember), peta otomatis menampilkan dekorasi perayaan.',
  'settings.seasonRadioAria': 'Pilih tema musiman',
  'settings.pathSection': 'Jalur & Panduan Peta',
  'settings.backupSection': 'Cadangan & Pemulihan Progres',
  'settings.backupDesc':
    'Unduh progres XP, bintang level, streak, dan kosakata dalam format JSON agar bisa dipulihkan di browser atau perangkat lain.',
  'settings.backupDownloadBtn': 'Unduh Cadangan (.json)',
  'settings.backupRestoreBtn': 'Pulihkan dari File JSON',
  'settings.backupFileInputAria': 'Pilih file cadangan JSON Word Explorer',
  'settings.backupNoData': 'Tidak ada data progres aktif untuk diekspor.',
  'settings.backupDownloaded': 'Cadangan {filename} berhasil diunduh.',
  'settings.backupReadError': 'Gagal membaca file dari perangkat.',
  'settings.accountSection': 'Akun Penjelajah',
  'settings.notSignedIn': 'Belum masuk',
  'settings.accountRecord': 'Rekor {days} hari',
  'settings.logoutBtn': 'Keluar dari Akun',

  // Pre-level, SkillBar, Quiz, Interactive Renderers
  'prelevel.revealedCounter': 'Arti dibuka: {count}/3',
  'prelevel.warmupTitle': 'Pemanasan 10 Kata Level',
  'prelevel.warmupSub':
    'Dengarkan pelafalan setiap kata sebelum misi dimulai. Kamu dapat membuka maksimal 3 kartu arti.',
  'prelevel.flipLimitReached': 'Batas 3 kartu tercapai',
  'prelevel.showMeaning': 'Lihat Arti',
  'prelevel.fallbackMeaning': 'Kosakata ekspedisi',
  'prelevel.startMissionBtn': 'MULAI MISI LEVEL',
  'prelevel.roadmapTitle': 'Peta Ekspedisi 10 Soal',
  'prelevel.roadmapSub':
    'Urutan jenis tantangan yang akan kamu hadapi di level ini (tanpa membocorkan kata soal).',

  'skillBar.aria': 'Skill Sahabat Hewan {name}',
  'skillBar.avatarAria': 'Avatar {name}',
  'skillBar.activeKicker': 'SAHABAT AKTIF',
  'skillBar.armedStatus': 'Siaga (Aktif)',
  'skillBar.remainingStatus': 'Sisa: {count}',
  'skillBar.infoAria': 'Info skill {name}',
  'skillBar.detailAria': 'Detail {name}',
  'skillBar.infoFallbackTitle': 'Info Skill',

  'quiz.exitAria': 'Keluar dari kuis ke peta',
  'quiz.soundMuteAria': 'Matikan efek suara',
  'quiz.soundEnableAria': 'Aktifkan efek suara',
  'quiz.stageSeal': 'WILAYAH {stage}-{level}',
  'quiz.scoreSeal': 'SKOR: {score}/10',
  'quiz.trackAria': 'Pertanyaan {current} dari {total}',
  'quiz.trackLabel': 'LOG POS SURVEYOR {current} / {total}',
  'quiz.trackPct': '{pct}% SELESAI',
  'quiz.listenBtn': 'DENGAR',
  'quiz.clueBoxAria': 'Petunjuk Omni Lexicon',
  'quiz.secondChanceStrong': 'Kesempatan Kedua!',
  'quiz.feedbackCorrectHead': 'Langkah Tepat Terverifikasi!',
  'quiz.feedbackWrongHead': 'Analisis Jalur Kurang Tepat!',
  'quiz.checkBtn': 'PERIKSA JAWABAN',
  'quiz.nextBtn': 'PERTANYAAN BERIKUTNYA',
  'quiz.finishBtn': 'SELESAIKAN MISI WILAYAH',
  'quiz.remedialExitAria': 'Keluar dari remedial ke peta',
  'quiz.remedialHeader': 'PEMBETULAN {current}/{total}',
  'quiz.remedialInitialScore': 'SKOR AWAL: {score}/10',
  'quiz.remedialTitle': 'MISI PEMBETULAN JALUR',
  'quiz.remedialSub':
    'Kuasai kata kunci untuk membuka kembali jalur peta ({current}/{total})',
  'quiz.remedialCheckBtn': 'PERIKSA JAWABAN REMEDIAL',
  'quiz.remedialNextBtn': 'LANJUT KE MATERI BERIKUTNYA',
  'quiz.remedialRetryBtn': 'COBA LAGI',
  'quiz.celebrationKicker': 'SERTIFIKAT WILAYAH',
  'quiz.celebrationTitle': 'Wilayah Berhasil Dikuasai!',
  'quiz.celebrationBody':
    'Misi Stage {stage}-{level} (Skor Pertama: {score}/10) berhasil disurvei dan dicatat dalam jurnal kanonikal.',
  'quiz.celebrationStarsAria': '{stars} dari 3 bintang',
  'quiz.celebrationStarsLabel': '{stars} DARI 3 BINTANG DIPEROLEH',
  'quiz.celebrationBackBtn': 'KEMBALI KE PETA',

  // Interactive Quiz Renderers
  'ir.noHintsMaster': 'Tidak ada kisi-kisi di tingkat master',
  'ir.clueStep0': 'BUTUH KISI-KISI?',
  'ir.clueStep1': 'KISI-KISI TAMBAHAN (2/2)',
  'ir.clueStep2': 'TUTUP KISI-KISI',
  'ir.clueFuncLabel': 'Petunjuk Fungsi:',
  'ir.clueExtraLabel': 'Detail Tambahan:',
  'ir.matchInstruction':
    'Seret kata Inggris ke artinya (mouse) atau ketuk berpasangan (sentuh/keyboard):',
  'ir.selectedTag': 'Dipilih',
  'ir.eliminatedTag': 'Dieliminasi',
  'ir.unpairHint': 'Batal',
  'ir.fillBlankKicker': 'LENGKAPI LOG KALIMAT SURVEYOR:',
  'ir.fillBlankPlaceholder': 'Ketik kata bahasa Inggris...',
  'ir.fillBlankAria': 'Ketik jawaban',
  'ir.listenKeywordAria': 'Dengarkan kata kunci',
  'ir.answerKeyPrefix': 'Kunci Jawaban:',
  'ir.scrambleInstruction': 'Ketuk atau seret huruf di bawah untuk menyusun kata:',
  'ir.scramblePlaceholder': 'Ketuk atau seret huruf-huruf di bawah...',
  'ir.scrambleLockedAria': 'Huruf {char} terkunci di posisi 1',
  'ir.scrambleRightAria': 'Huruf {char} tepat di posisi {pos}',
  'ir.scrambleRemoveAria': 'Hapus huruf {char} di posisi {pos}',
  'ir.scrambleEmptySlotAria': 'Slot huruf kosong {pos}',
  'ir.rightTag': 'Tepat',
  'ir.resetOrder': 'ULANGI SUSUNAN',
  'ir.sentenceInstruction':
    'Seret atau ketuk kepingan kata berurutan untuk menyusun kalimat ekspedisi:',
  'ir.sentencePlaceholder': 'Kalimat akan tersusun di sini...',
  'ir.sentencePoolKicker': 'KEPINGAN KATA TERSEDIA:',
  'ir.sentenceOpenerTag': 'Pembuka',
  'ir.resetSentence': 'ULANGI SUSUNAN KALIMAT',
  'ir.listenReplayAria': 'Putar audio pelafalan kata',
  'ir.listenInstruction': 'Dengarkan pelafalan penjelajah dan ketik kata yang terdengar:',
  'ir.listenPlaceholder': 'Ketik kata yang kamu dengar...',
  'ir.listenInputAria': 'Ketik kata yang kamu dengar',
  'ir.correctTag': 'Benar',
  'ir.wrongTag': 'Salah',
  'ir.sortInstruction':
    'Seret kata ke kantung survei atau ketuk kata lalu ketuk kantung tujuan:',
  'ir.sortPoolKicker': 'KATA YANG BELUM DIPILAH:',
  'ir.sortPoolEmpty': 'Semua kata telah dimasukkan ke dalam kantung!',
  'ir.sortBucketEmpty': 'Taruh kata di sini',
  'ir.memoryInstruction': 'Buka kartu dan temukan pasangan kata dengan maknanya:',
  'ir.memoryClosedAria': 'Kartu tertutup {num}',
  'ir.tfKicker': 'PERNYATAAN LOG SURVEI:',
  'ir.tfTrue': 'BENAR (TRUE)',
  'ir.tfFalse': 'SALAH (FALSE)',
  'ir.whSelectedLabel': 'Kata Terpilih:',
  'ir.whPlaceholder': '(Ketuk huruf berurutan lurus pada kisi)',
  'ir.whReset': 'Reset',

  // Store & Skill Controller messages
  'store.storageWarning':
    'Penyimpanan browser penuh atau diblokir mode privat. Unduh cadangan JSON di Pengaturan agar progres tetap aman.',
  'store.dailyLimitStatus':
    'Batas ketat {limit} level baru per hari (reset 00:00 waktu lokal)',
  'store.authServerUnavailable': 'Server login tidak tersedia (status 404/503).',
  'store.authTokenRejected': 'Token Google ditolak.',
  'store.authCodeSuffix': ' (Kode: {code})',
  'store.authNetworkError': 'Masalah jaringan: tidak dapat terhubung ke server.',
  'store.authMissingClientId':
    'Google Sign-In membutuhkan VITE_GOOGLE_WEB_CLIENT_ID & endpoint backend (/api/auth/google).',
  'store.authGisLoading':
    'SDK Google Identity Services masih dimuat. Coba klik tombol masuk Google di bawah atau ulangi sesaat lagi.',
  'store.authPopupBlocked':
    'Popup login Google diblokir peramban; silakan gunakan tombol Google.',
  'store.dailyLimitReached':
    'Kamu sudah menyelesaikan batas {limit} level baru hari ini! Kembalilah besok untuk melanjutkan petualangan.',
  'store.skillUnavailable': 'Skill tidak tersedia',
  'store.skillNotApplicable': 'Tidak berlaku di soal ini',
  'store.secondChancePrompt':
    'Hampir! Coba sekali lagi — perbaiki jawabanmu lalu tekan PERIKSA JAWABAN.',
  'store.secondChanceUsedTitle': 'Kesempatan Kedua Terpakai',
  'store.secondChanceUsedBody':
    'Hampir! Coba sekali lagi. Perbaiki jawabanmu lalu periksa kembali.',
  'store.lockedLevelBanner':
    'Pos Level {id} masih terkunci. Selesaikan pos sebelumnya terlebih dahulu.',
  'store.backupSignInFirst':
    'Silakan masuk ke akun terlebih dahulu sebelum memulihkan cadangan.',
  'store.backupInvalidJson': 'File tidak valid: format JSON rusak atau tidak dapat dibaca.',
  'store.backupBadStructure': 'Struktur cadangan tidak sesuai.',
  'store.backupWrongSchema': 'File bukan cadangan resmi Word Explorer (v1).',
  'store.backupIncomplete': 'Data progres di dalam file tidak lengkap.',
  'store.backupBadPaths':
    'Data jalur level (LOW/MIDDLE/HIGH) pada file cadangan tidak valid.',
  'store.backupRestored': 'Progres belajar berhasil dipulihkan dari file cadangan.',

  'skill.noHintsMaster': 'Tanpa bantuan di level ini',
  'skill.prelevelOnly': 'Dipakai sebelum level dimulai',
  'skill.alreadyChecked': 'Jawaban sudah diperiksa',
  'skill.armedHere': 'Siaga di soal ini',
  'skill.usedHere': 'Sudah dipakai di soal ini',
  'skill.maxOnePerQuestion': 'Maks 1 skill per soal',
  'skill.outOfUses': 'Habis di level ini',
  'skill.waitSeconds': 'Tunggu {sec}d',
  'skill.notApplicable': 'Tidak berlaku di soal ini',
  'skill.pickEnglishFirst': 'Pilih 1 kata Inggris dulu',
  'skill.noEnglishVoice': 'Suara Inggris tidak tersedia di peramban ini',
  'skill.placeOnePieceFirst': 'Susun minimal 1 keping dulu',
  'skill.alreadyUsedAttempt': 'Sudah digunakan di percobaan ini',
} as const;

export type I18nKey = keyof typeof ID_STRINGS;

const EN_STRINGS: Record<I18nKey, string> = {
  // Common / App / ErrorBoundary
  'common.close': 'Close',
  'common.cancel': 'Cancel',
  'common.back': 'Back',
  'common.retry': 'Try again',
  'common.loadingPage': 'Loading expedition page...',
  'common.dialogCloseAria': 'Close dialog',
  'common.unknown': 'Unavailable',
  'common.active': 'Active',
  'common.inactive': 'Off',
  'common.available': 'Available',
  'common.locked': 'Locked',
  'common.unlocked': 'Unlocked',
  'common.completed': 'Completed',

  // 404 & Error Boundary
  'notFound.heading': 'Page Not Found (404)',
  'notFound.bodyPrefix': 'Route',
  'notFound.bodyMiddle': 'is not on the',
  'notFound.bodySuffix': ' map. Let us return to the main expedition trail.',
  'notFound.backToMap': 'Back to Adventure Map',
  'notFound.continueOnboarding': 'Continue Introduction',
  'notFound.backToLogin': 'Back to Sign In',
  'error.defaultMessage': 'Something went wrong while rendering the screen.',
  'error.heading': 'Display Error',
  'error.body':
    'The expedition ran into an unexpected error, but your learning progress is safely saved in this browser.',
  'error.detailPrefix': 'Details:',
  'error.reload': 'Reload Page',
  'error.backToMap': 'Back to Map',

  // AppShell
  'shell.skipToMain': 'Skip to main content',
  'shell.appSubtitle': 'Junior High Vocabulary Adventure',
  'shell.choosePathMenuAria': 'Choose learning path',
  'shell.choosePathHeader': 'CHOOSE LEARNING PATH',
  'shell.choosePathSub': 'Match vocabulary depth and interface language',
  'shell.learningPathAria': 'Learning path: {title}',
  'shell.pathPrefix': 'Path: ',
  'shell.streakAria': '{days}-day streak',
  'shell.sidebarStreakAria': '{days}-day streak, {xp} XP',
  'shell.streakDaysLabel': '{days}-day streak',
  'shell.soundMuteAria': 'Mute sound effects',
  'shell.soundEnableAria': 'Turn on sound effects',
  'shell.settingsAria': 'Settings',
  'shell.logoutAria': 'Sign out',
  'shell.mainNavAria': 'Main navigation',
  'shell.exploreMenuAria': 'Exploration menu',
  'shell.bottomNavAria': 'Bottom navigation',

  // Auth Screen
  'auth.heroAria': 'Word Explorer overview',
  'auth.heroKicker': 'JUNIOR HIGH VOCABULARY ADVENTURE',
  'auth.heroSub':
    'Explore 5 fantasy regions, clear 50 interactive waypoints, earn mastery stars, and unlock mythical beasts in any browser.',
  'auth.formAria': 'Expedition Sign-In Form',
  'auth.heading': 'Start Your Expedition',
  'auth.subheading': 'Sign in with Google to save your adventure progress.',
  'auth.signingIn': 'Signing in...',
  'auth.signInGoogle': 'Sign in with Google',
  'auth.or': 'OR',
  'auth.quickDemo': 'Try Demo (Arka Explorer)',
  'auth.backendStatusBtn': 'Backend Status & Integration Security',
  'auth.footerNote':
    'Built for junior high students to practice English vocabulary in a fun, self-paced world.',
  'auth.backendDialogTitle': 'Backend Configuration Status',
  'auth.backendDialogDesc':
    'Current Google authentication service status and daily limits on the web app:',
  'auth.oauthTitle': 'Google OAuth 2.0 Web Client ID',
  'auth.oauthConfigured': 'Configured ({preview}...)',
  'auth.serverReady': 'Server ready',
  'auth.oauthMissing':
    'Set VITE_GOOGLE_WEB_CLIENT_ID and GOOGLE_WEB_CLIENT_ID in the server environment.',
  'auth.dailyLimitTitle': 'Daily Adventure Limit',
  'auth.statusActive': 'ACTIVE',
  'auth.statusNeedsEnv': 'NEEDS ENV',

  // Onboarding / Questionnaire / Diagnostic
  'onb.slide1Title': 'Welcome to Word Explorer!',
  'onb.slide1Body':
    'An educational adventure game for junior high students. Explore 5 realms and master English vocabulary step by step!',
  'onb.slide2Title': 'Interactive Adventure Map',
  'onb.slide2Body':
    'Travel across Forest, Island, Rome, Mountain, and Cave. Solve word challenges to unlock the next waypoint!',
  'onb.slide3Title': 'Adaptive Practice & Beasts',
  'onb.slide3Body':
    'Adaptive review makes sure every word sticks. Build daily study streaks to unlock mythical companion beasts!',
  'onb.next': 'Next',
  'onb.startQuestionnaire': 'Start Questionnaire',
  'onb.dotsAria': 'Introduction step',
  'quest.title': 'Learning Experience Check',
  'quest.kicker': 'QUESTION {current} OF {total}',
  'quest.selectHint': 'Choose one option above to continue',
  'quest.nextBtn': 'Next Question',
  'quest.finishBtn': 'Continue to Diagnostic Test',
  'diag.resultTitle': 'Diagnostic Test Results',
  'diag.scoreText': 'Your Score: {score} / {total}',
  'diag.pathKicker': 'Your Learning Path:',
  'diag.targetSummary': 'Target Level: {cefr} | Daily Goal: {words} words/day',
  'diag.disclaimer':
    'Note: This result gives a starting path inside Word Explorer, not an official CEFR certificate. You can switch unlocked paths anytime.',
  'diag.enterAdventure': 'Enter Adventure Map!',
  'diag.title': 'Diagnostic Test',
  'diag.subtitle': 'Finding the best learning path for you',
  'diag.questionCounter': 'Question {current}/{total}',

  // Map Screen & Isometric World Map
  'map.sectionAria': 'Word Explorer Adventure Map',
  'map.canvasAria':
    'Interactive Adventure Map canvas. Drag with mouse or touch, scroll to zoom, or use arrow keys.',
  'map.jumpStripAria': 'Quick jump to map regions',
  'map.showMenuAria': 'Show map menu',
  'map.hideMenuAria': 'Hide map menu',
  'map.statsAria': 'Total stars {stars}, completed {completed} of 50 levels',
  'map.imgAlt': 'Word Explorer Adventure Island Map illustration',
  'map.regionPillAria': '{name} region, status {status}',
  'map.levelCompletedStatus': 'completed with {stars} stars',
  'map.levelAvailableStatus': 'ready to play',
  'map.levelLockedStatus': 'locked',
  'map.levelNodeAria': 'Level {id}: {title}, {status}',
  'map.lockedLevelToast': 'Finish the previous level to unlock {id}!',
  'map.explorerPosAria': 'Your position: {name}',
  'map.imgErrorText': 'Map image failed to load',
  'map.legendAria': 'Map Legend',
  'map.legendHeading': 'MAP LEGEND',
  'map.legendCloseAria': 'Close legend',
  'map.legendCompleted': 'Completed Level & Stars',
  'map.legendAvailable': 'Active Level Ready to Play',
  'map.legendLocked': 'Locked Path',
  'map.legendCloud': 'Hidden by clouds = locked',
  'map.legendReplayGuide': 'Replay Map Guide',
  'map.legendBtn': 'Legend',
  'map.zoomDockAria': 'Map zoom and focus controls',
  'map.recenterAria': 'Center on explorer',
  'map.resetAria': 'Reset map view',
  'map.zoomInAria': 'Zoom in',
  'map.zoomOutAria': 'Zoom out',
  'map.dailyLimitBannerTitle': 'Daily Limit: 3/3 Levels Done!',
  'map.dailyLimitBannerSub':
    'Come back tomorrow for new levels, or replay any completed level for practice.',
  'map.nextStepPrefix': 'Start here: Tap to open Level {id}',
  'map.dismissNextStepAria': 'Dismiss starter tip',
  'map.guideBadge': 'GUIDE {step} / 3',
  'map.guideSkip': 'Skip',
  'map.guideStep0Title': 'Step 1: Start Your First Mission',
  'map.guideStep1Title': 'Step 2: Explore the Map & Legend',
  'map.guideStep2Title': 'Step 3: Camp, Lexicon, Lore & Beasts',
  'map.guideStep0Body':
    'Tap the golden level node on the map to open Level {id}. You can complete up to 3 new levels each day.',
  'map.guideStep1Body':
    'Pick a region in the top bar, pan the map by dragging or using arrow keys, zoom with the wheel or +/- buttons, and check the Legend at bottom left.',
  'map.guideStep2Body':
    'Use the menu to track daily goals in Camp, hear word pronunciation in Lexicon, read stories in Lore, and unlock Beasts with your daily streak.',
  'map.guideNextBtn': 'Next ({step}/3)',
  'map.guideLaterBtn': 'Later',
  'map.guideStartLevelBtn': 'Start Level {id}!',
  'map.closeLevelSheetAria': 'Close level details',
  'map.starsEarned': '{stars}/3 Stars Earned',
  'map.notCompletedYet': 'Not completed yet',
  'map.targetVocabLabel': 'Target Words:',
  'map.statQuestionsLabel': 'Questions',
  'map.statQuestionsValue': '10 Items',
  'map.statRemedialLabel': 'Review',
  'map.statRemedialValue': 'Adaptive',
  'map.statMaxStarsLabel': 'Max Stars',
  'map.levelDailyLimitWarningTitle': 'Daily Limit Reached (3/3).',
  'map.levelDailyLimitWarningBody': 'Come back tomorrow to unlock new levels!',
  'map.startQuizLocked': 'Daily Limit Reached (3/3 Done)',
  'map.startQuizReview': 'Replay Level (Review)',
  'map.startQuizPlay': 'Start Adventure Quiz',
  'map.regionStatusLocked': 'LOCKED',
  'map.regionStatusDone': 'DONE',
  'map.regionStatusActive': 'ACTIVE',
  'map.closeRegionSheetAria': 'Close region details',
  'map.regionLevelLabel': 'Levels',
  'map.regionStarsLabel': 'Stars',
  'map.regionStatusLabel': 'Status',
  'map.enterRegionBtn': 'Enter {name}',

  // Dashboard (Camp)
  'camp.avatarAlt': 'Explorer Avatar',
  'camp.dailyTargetLine': 'Daily Goal: {words} words • Max {limit} levels/day',
  'camp.replayGuideBtn': 'Replay Map Guide',
  'camp.logCardAria': "Today's Expedition Log",
  'camp.resetTitle': 'Daily limit reset',
  'camp.logTitle': "TODAY'S EXPEDITION LOG",
  'camp.vocabKicker': 'VOCABULARY',
  'camp.vocabWords': '{count} Words',
  'camp.vocabActive': '{count} Active',
  'camp.vocabMastered': 'Mastered: {count}',
  'camp.waypointsKicker': 'DAILY WAYPOINTS',
  'camp.waypointsDone': '{done} / {limit} Done',
  'camp.dailyLimitReached': 'Daily Limit Reached ✓',
  'camp.waypointsRemaining': '{remaining} Waypoints Left',
  'camp.activeRegionKicker': 'ACTIVE REGION',
  'camp.activePostKicker': 'ACTIVE LEVEL',
  'camp.ctaViewMap': 'View Adventure Map',
  'camp.ctaContinue': 'Continue Adventure',
  'camp.ctaDonePrefix': '3 levels done today • Resets in',
  'camp.ctaToward': 'Next up: {title}',
  'camp.streakCardLabel': 'STUDY STREAK',
  'camp.streakDays': '{count} Days',
  'camp.bestRecord': 'Best Streak: {count} days',
  'camp.goalBoth': 'Daily Levels & Vocabulary Complete!',
  'camp.goalLevels': 'Daily 3-Level Goal Complete!',
  'camp.goalVocab': 'Daily Vocabulary Goal Complete!',
  'camp.totalStarsLabel': 'TOTAL STARS',
  'camp.levelsCompletedCaption': '{done} / 50 levels completed',
  'camp.worldRouteHeading': 'EXPEDITION WORLD ROUTE',
  'camp.worldRouteSub': '5 Regions × 10 Levels • Limit {limit} new levels/day',
  'camp.pathCardHeading': 'ACTIVE LEARNING PATH',
  'camp.pathCardSub': 'Switch between your unlocked learning paths:',
  'camp.dailyWordsSummary': '{count} daily words • {uiLang}',
  'camp.trailAria': '{completed} of {total} steps completed',

  // Vocabulary Screen (Lexicon)
  'lex.subtitle':
    'Your pocket expedition dictionary — practice pronunciation, meanings, and example sentences.',
  'lex.wordCount': '{count} Words',
  'lex.wotdHeading': 'WORDS OF THE DAY',
  'lex.newWordsPrefix': 'New words:',
  'lex.pronounceAria': 'Listen to pronunciation of {word}',
  'lex.meaningPrefix': 'Meaning:',
  'lex.searchPlaceholder': 'Search English word or meaning...',
  'lex.searchAria': 'Search vocabulary',
  'lex.filterAria': 'Filter vocabulary by category',
  'lex.emptySearch': 'No vocabulary found for "{query}".',
  'lex.listenAria': 'Listen to {word}',
  'lex.markUnlearnedAria': 'Mark {word} as not mastered yet',
  'lex.markLearnedAria': 'Mark {word} as mastered',

  // Stories Screen (Lore)
  'lore.kicker': 'REGION TALES',
  'lore.subtitle':
    'Read adventure stories from each region, tap underlined words to check their meanings, and test your reading skills.',
  'lore.completedBadge': '{done} / {total} Read',
  'lore.doneBadge': 'Finished Reading',
  'lore.openCta': 'Tap to read story →',
  'lore.lockedHint': 'Locked — Complete all levels in {region} to unlock this story.',
  'lore.ttsUnsupported': 'Sorry, voice playback is not supported on this browser or device.',
  'lore.ttsNoVoice':
    'No English voice was found on this device. You can still read the story at your own pace.',
  'lore.ttsFailed':
    'Could not play story audio in this browser. Make sure an English text-to-speech voice is enabled.',
  'lore.ttsCannotStart': 'Sorry, the audio reader could not start in this browser.',
  'lore.ttsControlsAria': 'Story audio playback controls',
  'lore.ttsPreparing': 'Preparing Voice...',
  'lore.ttsListen': 'Listen',
  'lore.ttsPause': 'Pause',
  'lore.ttsStop': 'Stop',
  'lore.ttsResume': 'Resume',
  'lore.vocabHint': 'Tap any underlined word to view its Lexicon definition.',
  'lore.seeWordMeaningAria': 'View meaning of {word}',
  'lore.vocabCardAria': 'Vocabulary card for {word}',
  'lore.closeWordCardAria': 'Close word card',
  'lore.listenPronunciation': 'Hear Pronunciation',
  'lore.summaryAria': 'Indonesian story summary',
  'lore.summaryHeading': 'Story Summary (Indonesian)',
  'lore.quizAria': 'Reading comprehension practice',
  'lore.quizHeading': 'Reading Comprehension Check',
  'lore.quizTag': 'Reading Practice',
  'lore.feedbackCorrect': 'Correct! Well done.',
  'lore.feedbackWrong': 'Not quite. Correct answer: {answer}',
  'lore.feedbackProof': 'Evidence from the story:',
  'lore.markReadDone': 'Read ✓',
  'lore.markReadAction': 'Mark as Read',

  // Companions / BeastDetailDialog
  'beasts.title': 'Companion Beasts',
  'beasts.subtitle':
    'Equip a companion beast to travel with you on the map and use special quiz skills.',
  'beasts.streakPill': '{count}-Day Streak',
  'beasts.liveMotionLabel': 'Live animation:',
  'beasts.liveMotionOn': 'on',
  'beasts.liveMotionOff': 'off',
  'beasts.followSystem': '(following system)',
  'beasts.inspectAria': 'View 3D model and skills for {name}',
  'beasts.mythicBadge': 'Mythical',
  'beasts.appliesTo': 'Works on:',
  'beasts.chooseBtn': 'Select',
  'beasts.detailBtn': '3D & Details',
  'beasts.detailAria': '3D details for {name}',
  'beasts.streakReq': '{days}-day streak',
  'beasts.detailStageAriaUnlocked':
    'Interactive 3D model of {name}. Drag horizontally to rotate or press Enter for a reaction.',
  'beasts.detailStageAriaLocked':
    'Locked silhouette of {name}. Unlock with a {days}-day streak.',
  'beasts.detailHintUnlocked': 'Swipe left or right to rotate, or tap for a reaction.',
  'beasts.detailHintLocked':
    'Locked — Reach a {days}-day streak to unlock this beast and its skills.',
  'beasts.characterLabel': 'Character:',
  'beasts.accessoriesLabel': 'Explorer Gear:',
  'beasts.skillsHeading': '2 Quiz Skills',
  'beasts.unlimited': 'Unlimited',
  'beasts.perLevelSuffix': '/ level',
  'beasts.currentlyActive': 'Equipped',
  'beasts.chooseAndEquip': 'Select & Equip',
  'beasts.unlockRequirement': '{days}-day streak to unlock',

  // Settings
  'settings.title': 'Expedition Settings',
  'settings.subtitle':
    'Manage sound effects, display accessibility, learning path, progress backup, and your account.',
  'settings.audioSection': 'Audio & Accessibility',
  'settings.soundTitle': 'Sound Effects & Pronunciation',
  'settings.soundDesc':
    'Plays answer chimes, card flips, tile taps, and level celebration fanfare.',
  'settings.soundOff': 'Muted',
  'settings.contrastTitle': 'High Contrast Mode',
  'settings.contrastDesc':
    'Thickens borders and boosts text contrast for clearer reading.',
  'settings.standard': 'Standard',
  'settings.reducedMotionTitle': 'Reduce Motion',
  'settings.reducedMotionDesc':
    'Replaces big motion transitions and sliding effects with gentle fades.',
  'settings.motionTitle': 'Animation Mode',
  'settings.motionDesc':
    'Choose animation behavior: On (always animate fully), Auto (follows system reduce motion), or Off.',
  'settings.motionOn': 'On',
  'settings.motionAuto': 'Auto',
  'settings.motionOff': 'Off',
  'settings.motionSystemOverrideNote':
    'Your phone requested reduced motion, but animations remain enabled because of this setting.',
  'settings.mapAnimationsTitle': 'Map animations',
  'settings.mapAnimationsDesc':
    'Choose how much living scenery animates on the world map (ships, water, wind, birds, people).',
  'settings.mapAnimationsAuto': 'Auto',
  'settings.mapAnimationsFull': 'Full',
  'settings.mapAnimationsLite': 'Lite',
  'settings.mapAnimationsOff': 'Off',
  'settings.seasonSection': 'Seasonal Theme & Map Decor',
  'settings.seasonDescPrefix': 'Active theme:',
  'settings.seasonAutoNote': 'Automatic by calendar',
  'settings.seasonPreviewNote': 'Preview: {season}',
  'settings.seasonHolidayNote':
    'During December, the map automatically shows festive holiday decorations.',
  'settings.seasonRadioAria': 'Choose seasonal theme',
  'settings.pathSection': 'Learning Path & Map Guide',
  'settings.backupSection': 'Backup & Restore Progress',
  'settings.backupDesc':
    'Download your XP, stars, streak, and vocabulary progress as a JSON file so you can restore it anytime.',
  'settings.backupDownloadBtn': 'Download Backup (.json)',
  'settings.backupRestoreBtn': 'Restore from JSON File',
  'settings.backupFileInputAria': 'Choose a Word Explorer JSON backup file',
  'settings.backupNoData': 'No active progress data available to export.',
  'settings.backupDownloaded': 'Backup {filename} downloaded.',
  'settings.backupReadError': 'Could not read the selected file.',
  'settings.accountSection': 'Explorer Account',
  'settings.notSignedIn': 'Not signed in',
  'settings.accountRecord': 'Best streak: {days} days',
  'settings.logoutBtn': 'Sign Out',

  // Pre-level, SkillBar, Quiz, Interactive Renderers
  'prelevel.revealedCounter': 'Revealed: {count}/3',
  'prelevel.warmupTitle': '10-Word Level Warm-Up',
  'prelevel.warmupSub':
    'Listen to each word before starting the mission. You can flip up to 3 meaning cards.',
  'prelevel.flipLimitReached': '3-card limit reached',
  'prelevel.showMeaning': 'Reveal Meaning',
  'prelevel.fallbackMeaning': 'Expedition term',
  'prelevel.startMissionBtn': 'START LEVEL MISSION',
  'prelevel.roadmapTitle': '10-Question Expedition Map',
  'prelevel.roadmapSub':
    'Order of challenge types coming up in this level (without spoiling the words).',

  'skillBar.aria': 'Companion skills for {name}',
  'skillBar.avatarAria': '{name} avatar',
  'skillBar.activeKicker': 'ACTIVE COMPANION',
  'skillBar.armedStatus': 'Armed (Ready)',
  'skillBar.remainingStatus': 'Left: {count}',
  'skillBar.infoAria': 'Skill info for {name}',
  'skillBar.detailAria': 'Details for {name}',
  'skillBar.infoFallbackTitle': 'Skill Info',

  'quiz.exitAria': 'Exit quiz to map',
  'quiz.soundMuteAria': 'Mute sound effects',
  'quiz.soundEnableAria': 'Turn on sound effects',
  'quiz.stageSeal': 'STAGE {stage}-{level}',
  'quiz.scoreSeal': 'SCORE: {score}/10',
  'quiz.trackAria': 'Question {current} of {total}',
  'quiz.trackLabel': 'SURVEY LOG {current} / {total}',
  'quiz.trackPct': '{pct}% DONE',
  'quiz.listenBtn': 'LISTEN',
  'quiz.clueBoxAria': 'Omni Lexicon Clues',
  'quiz.secondChanceStrong': 'Second Chance!',
  'quiz.feedbackCorrectHead': 'Correct Answer!',
  'quiz.feedbackWrongHead': 'Not Quite Right!',
  'quiz.checkBtn': 'CHECK ANSWER',
  'quiz.nextBtn': 'NEXT QUESTION',
  'quiz.finishBtn': 'COMPLETE LEVEL',
  'quiz.remedialExitAria': 'Exit review to map',
  'quiz.remedialHeader': 'REVIEW {current}/{total}',
  'quiz.remedialInitialScore': 'FIRST SCORE: {score}/10',
  'quiz.remedialTitle': 'PATH RECOVERY REVIEW',
  'quiz.remedialSub': 'Master this keyword to reopen the expedition trail ({current}/{total})',
  'quiz.remedialCheckBtn': 'CHECK REVIEW ANSWER',
  'quiz.remedialNextBtn': 'NEXT REVIEW WORD',
  'quiz.remedialRetryBtn': 'TRY AGAIN',
  'quiz.celebrationKicker': 'REGION CERTIFICATE',
  'quiz.celebrationTitle': 'Stage Cleared!',
  'quiz.celebrationBody':
    'Stage {stage}-{level} mission (First Attempt: {score}/10) is complete and recorded in your logbook.',
  'quiz.celebrationStarsAria': '{stars} of 3 stars',
  'quiz.celebrationStarsLabel': '{stars} OF 3 STARS EARNED',
  'quiz.celebrationBackBtn': 'BACK TO MAP',

  // Interactive Quiz Renderers
  'ir.noHintsMaster': 'No hints available at Master level',
  'ir.clueStep0': 'NEED A CLUE?',
  'ir.clueStep1': 'MORE DETAILS (2/2)',
  'ir.clueStep2': 'HIDE CLUES',
  'ir.clueFuncLabel': 'Function Clue:',
  'ir.clueExtraLabel': 'Extra Detail:',
  'ir.matchInstruction':
    'Drag an English word to its meaning (mouse) or tap pairs one by one:',
  'ir.selectedTag': 'Selected',
  'ir.eliminatedTag': 'Removed',
  'ir.unpairHint': 'Undo',
  'ir.fillBlankKicker': 'COMPLETE THE SURVEY SENTENCE:',
  'ir.fillBlankPlaceholder': 'Type the English word...',
  'ir.fillBlankAria': 'Type your answer',
  'ir.listenKeywordAria': 'Hear keyword audio',
  'ir.answerKeyPrefix': 'Answer Key:',
  'ir.scrambleInstruction': 'Tap or drag the letters below to build the word:',
  'ir.scramblePlaceholder': 'Tap or drag the letters below...',
  'ir.scrambleLockedAria': 'Letter {char} locked in position 1',
  'ir.scrambleRightAria': 'Letter {char} is right at position {pos}',
  'ir.scrambleRemoveAria': 'Remove letter {char} from position {pos}',
  'ir.scrambleEmptySlotAria': 'Empty letter slot {pos}',
  'ir.rightTag': 'Right',
  'ir.resetOrder': 'RESET LETTERS',
  'ir.sentenceInstruction':
    'Drag or tap the word chips in order to build the expedition sentence:',
  'ir.sentencePlaceholder': 'Your sentence will appear here...',
  'ir.sentencePoolKicker': 'AVAILABLE WORD CHIPS:',
  'ir.sentenceOpenerTag': 'First',
  'ir.resetSentence': 'RESET SENTENCE',
  'ir.listenReplayAria': 'Play spoken word',
  'ir.listenInstruction': 'Listen to the explorer audio and type the word you hear:',
  'ir.listenPlaceholder': 'Type the word you hear...',
  'ir.listenInputAria': 'Type the word you hear',
  'ir.correctTag': 'Correct',
  'ir.wrongTag': 'Wrong',
  'ir.sortInstruction':
    'Drag each word into its matching category box, or tap a word then tap a box:',
  'ir.sortPoolKicker': 'WORDS TO SORT:',
  'ir.sortPoolEmpty': 'All words have been placed into category boxes!',
  'ir.sortBucketEmpty': 'Drop words here',
  'ir.memoryInstruction': 'Flip cards to match each English word with its meaning:',
  'ir.memoryClosedAria': 'Face-down card {num}',
  'ir.tfKicker': 'SURVEY STATEMENT:',
  'ir.tfTrue': 'TRUE',
  'ir.tfFalse': 'FALSE',
  'ir.whSelectedLabel': 'Selected Word:',
  'ir.whPlaceholder': '(Tap letters in a straight line on the grid)',
  'ir.whReset': 'Reset',

  // Store & Skill Controller messages
  'store.storageWarning':
    'Browser storage is full or blocked in private mode. Download a JSON backup in Settings to keep your progress safe.',
  'store.dailyLimitStatus': 'Strict limit of {limit} new levels per day (resets 00:00 local time)',
  'store.authServerUnavailable': 'Sign-in server unavailable (status 404/503).',
  'store.authTokenRejected': 'Google token was rejected.',
  'store.authCodeSuffix': ' (Code: {code})',
  'store.authNetworkError': 'Network issue: unable to reach the server.',
  'store.authMissingClientId':
    'Google Sign-In requires VITE_GOOGLE_WEB_CLIENT_ID and the /api/auth/google backend endpoint.',
  'store.authGisLoading':
    'Google Identity Services SDK is still loading. Try the Google button below or wait a moment.',
  'store.authPopupBlocked':
    'Google login popup was blocked by your browser; please use the Google button below.',
  'store.dailyLimitReached':
    'You have completed today’s limit of {limit} new levels! Come back tomorrow to continue.',
  'store.skillUnavailable': 'Skill unavailable',
  'store.skillNotApplicable': 'Not available for this question',
  'store.secondChancePrompt':
    'Close! Try once more — adjust your answer and press CHECK ANSWER.',
  'store.secondChanceUsedTitle': 'Second Chance Used',
  'store.secondChanceUsedBody':
    'Close! Try once more. Fix your answer and check again.',
  'store.lockedLevelBanner':
    'Level {id} is still locked. Finish the previous level first.',
  'store.backupSignInFirst': 'Please sign in to an account before restoring a backup.',
  'store.backupInvalidJson': 'Invalid file: JSON format is damaged or unreadable.',
  'store.backupBadStructure': 'Backup structure does not match.',
  'store.backupWrongSchema': 'This file is not an official Word Explorer (v1) backup.',
  'store.backupIncomplete': 'Progress data inside the file is incomplete.',
  'store.backupBadPaths':
    'Level path data (LOW/MIDDLE/HIGH) in the backup file is invalid.',
  'store.backupRestored': 'Your learning progress has been restored from the backup file.',

  'skill.noHintsMaster': 'No hints at Master level',
  'skill.prelevelOnly': 'Used before level starts',
  'skill.alreadyChecked': 'Answer already checked',
  'skill.armedHere': 'Armed on this question',
  'skill.usedHere': 'Already used on this question',
  'skill.maxOnePerQuestion': 'Max 1 skill per question',
  'skill.outOfUses': 'No uses left this level',
  'skill.waitSeconds': 'Wait {sec}s',
  'skill.notApplicable': 'Not valid for this question',
  'skill.pickEnglishFirst': 'Pick 1 English word first',
  'skill.noEnglishVoice': 'English voice unavailable in this browser',
  'skill.placeOnePieceFirst': 'Place at least 1 item first',
  'skill.alreadyUsedAttempt': 'Already used on this attempt',
};

export const UI_STRING_DICTIONARIES: Record<UiLang, Record<I18nKey, string>> = {
  id: ID_STRINGS,
  en: EN_STRINGS,
};

export const UI_STRING_KEY_COUNT = Object.keys(ID_STRINGS).length;

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, token: string) => {
    return Object.prototype.hasOwnProperty.call(params, token) ? String(params[token]) : match;
  });
}

export function tFor(
  lang: UiLang,
  key: I18nKey,
  params?: Record<string, string | number>
): string {
  const dict = UI_STRING_DICTIONARIES[lang] ?? ID_STRINGS;
  const raw = dict[key] ?? ID_STRINGS[key] ?? key;
  return interpolate(raw, params);
}

interface UiLangContextValue {
  lang: UiLang;
  t: (key: I18nKey, params?: Record<string, string | number>) => string;
}

const UiLangContext = createContext<UiLangContextValue>({
  lang: 'id',
  t: (key, params) => tFor('id', key, params),
});

export function UiLangProvider({ lang, children }: { lang: UiLang; children: ReactNode }) {
  const value = useMemo<UiLangContextValue>(
    () => ({
      lang,
      t: (key, params) => tFor(lang, key, params),
    }),
    [lang]
  );
  return createElement(UiLangContext.Provider, { value }, children);
}

export function useT(): UiLangContextValue {
  return useContext(UiLangContext);
}

/* =========================================================
   DOMAIN METADATA LOCALIZATION HELPERS
   ========================================================= */

export function getLocalizedLearningPathMeta(
  meta: LearningPathMeta,
  lang: UiLang
): LearningPathMeta {
  if (lang === 'id') return meta;
  switch (meta.code) {
    case 'LOW':
      return {
        ...meta,
        description: 'Core fundamentals and everyday words with Indonesian guidance',
        uiLanguage: 'Indonesian UI',
      };
    case 'MIDDLE':
      return {
        ...meta,
        description: 'Broader topics and contextual phrases with simple English UI',
        uiLanguage: 'Simple English',
      };
    case 'HIGH':
      return {
        ...meta,
        description: 'Advanced vocabulary, collocations, and full comprehension',
        uiLanguage: 'English',
      };
  }
}

export function getLocalizedRegionCopy(
  region: ExplorationRegion,
  lang: UiLang
): { subtitle: string; description: string } {
  if (lang === 'id') {
    return { subtitle: region.subtitle, description: region.description };
  }
  switch (region.stageNumber) {
    case 1:
      return {
        subtitle: 'Lush Green Woodland',
        description:
          'Starting exploration area in a lush tropical forest with dense trees and woodland trails.',
      };
    case 2:
      return {
        subtitle: 'Tropical Shore & Lagoon',
        description:
          'A tropical island surrounded by blue sea, sandy beaches, coconut palms, and coastal rocks.',
      };
    case 3:
      return {
        subtitle: 'Colosseum & Classical Ruins',
        description:
          'An ancient Roman city with historic ruins, the monumental Colosseum, pillars, and stone arches.',
      };
    case 4:
      return {
        subtitle: 'Rocky & Snowy Peaks',
        description:
          'A towering snowy mountain region above Ancient Rome with rocky switchback trails and high cliffs.',
      };
    case 5:
      return {
        subtitle: 'Glowing Blue Crystal Cavern',
        description:
          'The final destination featuring a mysterious underground cavern entrance lit by glowing blue crystals.',
      };
    default:
      return { subtitle: region.subtitle, description: region.description };
  }
}

const SEASON_COPY_EN: Record<
  SeasonId,
  { label: string; shortLabel: string; mapBannerTitle: string; mapBannerSubtitle: string }
> = {
  spring: {
    label: 'Spring',
    shortLabel: 'Spring',
    mapBannerTitle: 'Spring Expedition',
    mapBannerSubtitle: 'Fresh blossoms drift along the adventure trail.',
  },
  summer: {
    label: 'Summer',
    shortLabel: 'Summer',
    mapBannerTitle: 'Summer Expedition',
    mapBannerSubtitle: 'Bright blue waters and warm sunlight guide your journey.',
  },
  autumn: {
    label: 'Autumn',
    shortLabel: 'Autumn',
    mapBannerTitle: 'Autumn Expedition',
    mapBannerSubtitle: 'Amber leaves fall across the forest and ancient valley.',
  },
  winter: {
    label: 'Winter',
    shortLabel: 'Winter',
    mapBannerTitle: 'Winter Expedition',
    mapBannerSubtitle: 'Soft snow blankets the mountain peaks and crystal cave.',
  },
  holiday: {
    label: 'Holiday Season',
    shortLabel: 'Holiday',
    mapBannerTitle: 'Year-End Festival',
    mapBannerSubtitle: 'Festive lights and sparkling snow decorate the whole map!',
  },
};

export function getLocalizedSeasonConfig(
  config: SeasonThemeConfig,
  lang: UiLang
): SeasonThemeConfig {
  if (lang === 'id') return config;
  const en = SEASON_COPY_EN[config.id];
  if (!en) return config;
  return { ...config, ...en };
}

export function getLocalizedSeasonOptions(
  options: Array<{ id: SeasonPreference; label: string; emoji: string }>,
  lang: UiLang
): Array<{ id: SeasonPreference; label: string; emoji: string }> {
  if (lang === 'id') return options;
  return options.map((opt) => {
    if (opt.id === 'auto') return { ...opt, label: 'Auto (Calendar)' };
    const en = SEASON_COPY_EN[opt.id];
    return en ? { ...opt, label: en.label } : opt;
  });
}

const SKILL_COPY_EN: Record<string, { name: string; description: string; typeNames: string }> = {
  fox_trail: {
    name: 'Trail Sense',
    description: 'Removes 1 wrong option while keeping at least 2 choices.',
    typeNames: 'Multiple Choice, Picture Tap, Word Match, Category Sort (3+ boxes)',
  },
  fox_nose: {
    name: 'Treasure Nose',
    description: 'Marks or locks the first step in Word Hunt, Scrambled Letters, or Sentence Builder.',
    typeNames: 'Word Hunt, Scrambled Letters, Sentence Builder',
  },
  parrot_echo: {
    name: 'Voice Echo',
    description: 'Reads the word or sentence aloud in English without giving away the answer.',
    typeNames: 'Listen & Type, Multiple Choice, Fill in the Blank',
  },
  parrot_warmup: {
    name: 'Word Warm-Up',
    description: 'Preview all 10 level words with audio before starting (flip up to 3 meanings).',
    typeNames: 'Before level starts',
  },
  otter_coin: {
    name: 'Ancient Coin',
    description: 'Shows a Lexicon example sentence with the target word blanked out (_____).',
    typeNames: 'Multiple Choice, Picture Tap, Word Match, Fill in the Blank',
  },
  otter_sieve: {
    name: 'Current Sieve',
    description: 'Dims grid tiles whose letters are not in the target word.',
    typeNames: 'Word Hunt',
  },
  fennec_ears: {
    name: 'Keen Ears',
    description: 'Highlights tiles or word chips that are already in the right position.',
    typeNames: 'Scrambled Letters, Sentence Builder',
  },
  fennec_whisper: {
    name: 'Desert Whisper',
    description: 'Shows word length + first letter (if >3 letters) and plays slow 0.6x audio.',
    typeNames: 'Listen & Type, Fill in the Blank',
  },
  hawk_eye: {
    name: 'Hawk Eye',
    description: 'Reveals word direction (horizontal/vertical/diagonal) and grid zone.',
    typeNames: 'Word Hunt',
  },
  hawk_map: {
    name: 'Expedition Map',
    description: 'Shows the order of all 10 question types before the level begins.',
    typeNames: 'Before level starts',
  },
  griffin_root: {
    name: 'Word Root',
    description: 'Shows the Latin/Greek root or prefix without revealing the translation.',
    typeNames: 'Multiple Choice, Fill in the Blank',
  },
  griffin_shield: {
    name: 'Ruins Shield',
    description: 'Arm before checking to get 1 free retry if your first check is wrong.',
    typeNames: 'Scrambled Letters, Sentence Builder, Listen & Type, Fill in the Blank',
  },
  phoenix_rebirth: {
    name: 'Rebirth',
    description: 'Arm before checking to earn 1 free retry if your answer is incorrect.',
    typeNames: 'Multiple Choice, Picture Tap, Word Match, Category Sort, Word Hunt',
  },
  phoenix_flame: {
    name: 'Flame Breath',
    description: 'Removes 2 wrong options when 4 or more choices are shown.',
    typeNames: 'Multiple Choice, Picture Tap, Word Match (4+ options)',
  },
  dragon_omni: {
    name: 'Omni Lexicon',
    description: 'Displays extra function clues and details for the target word.',
    typeNames: 'All 10 question types',
  },
  dragon_vault: {
    name: 'Crystal Vault',
    description: 'Shows part of speech (Noun/Verb/Adjective) and topic from the Lexicon.',
    typeNames: 'All question types except Category Sort',
  },
};

export function getLocalizedSkillCopy(
  skill: { id: string; nameId: string; descriptionId: string; typeNamesId: string },
  lang: UiLang
): { name: string; description: string; typeNames: string } {
  if (lang === 'en') {
    const en = SKILL_COPY_EN[skill.id];
    if (en) return en;
  }
  return {
    name: skill.nameId,
    description: skill.descriptionId,
    typeNames: skill.typeNamesId,
  };
}

const BEAST_PROFILE_EN: Record<string, { bio: string; accessories: string }> = {
  fox: {
    bio: 'An agile woodland fox always on watch beside your camp gear with its tail curled tight.',
    accessories: 'Leaf-green explorer scarf, aviator goggles, and a leather map satchel.',
  },
  parrot: {
    bio: 'A lively tropical macaw that loves echoing new English pronunciations loud and clear.',
    accessories: 'Sand-toned mini expedition headphones and acoustic music notes.',
  },
  otter: {
    bio: 'A cheerful river otter skilled at diving into clear lagoon currents for ancient coins.',
    accessories: 'Lagoon-blue snorkel mask and an ancient gold coin held in its paw.',
  },
  fennec: {
    bio: 'A wide-eared desert fennec tuned to faint whispers across the dunes.',
    accessories: 'Honey-gold desert scarf, round goggles, and soft sound-wave ripples.',
  },
  hawk: {
    bio: 'A sharp-eyed mountain hawk scanning expedition trails from snowy cliff tops.',
    accessories: 'Fur-trimmed pilot cap and a strapped brass map tube.',
  },
  griffin: {
    bio: 'Mythical guardian of classical ruins and master of Latin and Greek word origins.',
    accessories: 'Green laurel crown, shimmering wings, and a gold-inlaid marble pedestal.',
  },
  phoenix: {
    bio: 'Mythical solar firebird rising with warm light to protect your study streak.',
    accessories: 'Glowing solar halo, golden flame crest, and ember tail plumes.',
  },
  dragon: {
    bio: 'Ancient crystal dragon guarding the deep cavern vault of Lexicon knowledge.',
    accessories: 'Glittering crystal scales, violet gem horns, and a glowing neck lantern.',
  },
};

export function getLocalizedBeastProfileCopy(
  beastId: string,
  idCopy: { bioId: string; accessoriesId: string } | undefined,
  lang: UiLang
): { bio: string; accessories: string } | null {
  if (lang === 'en') {
    return BEAST_PROFILE_EN[beastId] ?? null;
  }
  return idCopy ? { bio: idCopy.bioId, accessories: idCopy.accessoriesId } : null;
}

const QUESTION_TYPE_NAME_EN: Record<QuestionType, string> = {
  MULTIPLE_CHOICE: 'Multiple Choice',
  PICTURE_TAP: 'Picture Tap',
  DRAG_AND_MATCH: 'Word Match',
  CATEGORY_SORT: 'Category Sort',
  FILL_BLANK: 'Fill in the Blank',
  LISTEN_AND_TYPE: 'Listen & Type',
  SCRAMBLED_LETTERS: 'Scrambled Letters',
  WORD_UNSCRAMBLE: 'Scrambled Letters',
  SENTENCE_BUILDER: 'Sentence Builder',
  TRUE_OR_FALSE: 'True or False',
  WORD_HUNT: 'Word Hunt',
  IMAGE_VOCABULARY: 'Visual Check',
  SENTENCE_COMPLETION: 'Sentence Check',
  MEMORY_FLIP: 'Memory Flip',
};

const QUESTION_TYPE_BADGE_EN: Record<QuestionType, string> = {
  DRAG_AND_MATCH: 'WORD MATCH',
  FILL_BLANK: 'FILL THE LOG',
  IMAGE_VOCABULARY: 'VISUAL CHECK',
  WORD_UNSCRAMBLE: 'UNSCRAMBLE',
  SCRAMBLED_LETTERS: 'SCRAMBLED LETTERS',
  SENTENCE_COMPLETION: 'SENTENCE CHECK',
  MULTIPLE_CHOICE: 'MULTIPLE CHOICE',
  SENTENCE_BUILDER: 'SENTENCE BUILDER',
  LISTEN_AND_TYPE: 'LISTEN & TYPE',
  PICTURE_TAP: 'PICTURE TAP',
  CATEGORY_SORT: 'CATEGORY SORT',
  MEMORY_FLIP: 'MEMORY FLIP',
  TRUE_OR_FALSE: 'TRUE OR FALSE',
  WORD_HUNT: 'WORD HUNT',
};

export function getLocalizedQuestionTypeName(
  type: QuestionType,
  idMap: Record<QuestionType, string>,
  lang: UiLang
): string {
  return lang === 'en' ? QUESTION_TYPE_NAME_EN[type] ?? type : idMap[type] ?? type;
}

export function getLocalizedQuestionTypeBadge(
  type: QuestionType,
  idMap: Record<QuestionType, string>,
  lang: UiLang
): string {
  return lang === 'en' ? QUESTION_TYPE_BADGE_EN[type] ?? type : idMap[type] ?? type;
}

const QUESTIONNAIRE_EN: Array<{ question: string; options: string[] }> = [
  {
    question: 'How long have you been studying English at school?',
    options: ['Just started in junior high', '1–2 years', '3–4 years', 'More than 4 years'],
  },
  {
    question: 'How confident are you with everyday English vocabulary?',
    options: [
      'Still need translation help',
      'Know basic everyday words',
      'Understand many common words',
      'Very confident',
    ],
  },
  {
    question: 'How often would you like to study English?',
    options: ['5–10 minutes a day', '15–20 minutes a day', '30 minutes a day', 'Every weekend'],
  },
  {
    question: 'How comfortable are you reading short English sentences or stories?',
    options: [
      'Prefer Indonesian meanings alongside',
      'Understand with picture clues',
      'Comfortable with simple stories',
      'Can read longer passages',
    ],
  },
  {
    question: 'What is your biggest challenge when learning vocabulary?',
    options: [
      'Forgetting word meanings easily',
      'Using words correctly in sentences',
      'Pronunciation',
      'Staying motivated to practice',
    ],
  },
  {
    question: 'What is your main goal in Word Explorer?',
    options: [
      'Improve school exam scores',
      'Hold casual conversations',
      'Read English books or comics',
      'Explore an educational adventure',
    ],
  },
];

export function getLocalizedQuestionnaireItem(
  index: number,
  lang: UiLang
): { question: string; options: string[]; optionValues: string[] } {
  const canonical = QUESTIONNAIRE_QUESTIONS[index];
  if (lang === 'en' && QUESTIONNAIRE_EN[index]) {
    return {
      question: QUESTIONNAIRE_EN[index].question,
      options: QUESTIONNAIRE_EN[index].options,
      optionValues: canonical.options,
    };
  }
  return {
    question: canonical.question,
    options: canonical.options,
    optionValues: canonical.options,
  };
}

export function getLocalizedRouteTitle(route: AppRoute, lang: UiLang): string {
  if (lang === 'id') {
    switch (route.kind) {
      case 'auth':
        return 'Masuk — Word Explorer';
      case 'onboarding':
        return 'Selamat Datang — Word Explorer';
      case 'questionnaire':
        return 'Kuesioner Belajar — Word Explorer';
      case 'diagnostic':
        return 'Diagnostic Test — Word Explorer';
      case 'tab':
        switch (route.tab) {
          case 'map':
            return 'Peta Petualangan — Word Explorer';
          case 'camp':
            return 'Camp Penjelajah — Word Explorer';
          case 'lexicon':
            return 'Explorer Lexicon — Word Explorer';
          case 'lore':
            return 'Adventure Lore — Word Explorer';
          case 'beasts':
            return 'Sahabat Hewan — Word Explorer';
          case 'settings':
            return 'Pengaturan — Word Explorer';
        }
        break;
      case 'quiz':
        return `Misi Level ${route.levelId} — Word Explorer`;
      case 'not_found':
        return 'Halaman Tidak Ditemukan — Word Explorer';
      case 'root':
        return 'Word Explorer — Petualangan Kosakata SMP';
    }
  }

  switch (route.kind) {
    case 'auth':
      return 'Sign In — Word Explorer';
    case 'onboarding':
      return 'Welcome — Word Explorer';
    case 'questionnaire':
      return 'Learning Questionnaire — Word Explorer';
    case 'diagnostic':
      return 'Diagnostic Test — Word Explorer';
    case 'tab':
      switch (route.tab) {
        case 'map':
          return 'Adventure Map — Word Explorer';
        case 'camp':
          return 'Explorer Camp — Word Explorer';
        case 'lexicon':
          return 'Explorer Lexicon — Word Explorer';
        case 'lore':
          return 'Adventure Lore — Word Explorer';
        case 'beasts':
          return 'Companion Beasts — Word Explorer';
        case 'settings':
          return 'Settings — Word Explorer';
      }
      break;
    case 'quiz':
      return `Stage ${route.levelId} Mission — Word Explorer`;
    case 'not_found':
      return 'Page Not Found — Word Explorer';
    case 'root':
      return 'Word Explorer — English Vocabulary Adventure';
  }
}

const CATEGORY_BUCKET_EN: Record<string, string> = {
  'Alat Navigasi & Panduan': 'Navigation & Guide Tools',
  'Bentang Alam & Vegetasi': 'Landscapes & Plants',
  'Perkemahan & Hunian': 'Camp & Shelter',
  'Penerangan & Sumber Api': 'Lighting & Fire Gear',
  'Perlengkapan Membawa & Memakai': 'Packs & Footwear',
  'Peralatan Tali & Perkakas': 'Ropes & Field Tools',
  'Arus & Jalur Perairan': 'Streams & Water Flow',
  'Struktur Titian Jalur': 'Crossings & Bridges',
  'Satwa & Fauna Rimba': 'Forest Wildlife',
  'Lingkungan & Sarang Alami': 'Habitats & Dens',
  'Flora & Tanaman Liar': 'Wild Plants & Vines',
  'Formasi Batuan Medan': 'Stone & Rock Terrain',
  'Peralatan Komunikasi': 'Signaling Gear',
  'Kondisi Cuaca Rimba': 'Forest Weather',
  'Instrumen Observasi': 'Observation Tools',
  'Fenomena Langit': 'Night Sky & Stars',
  'Logistik & Makanan': 'Food & Rations',
  'Alat Masak Lapangan': 'Camp Cooking Gear',
  'Pusaka & Peta Wilayah': 'Relics & Scrolls',
  'Penjaga & Pemandu Rimba': 'Rangers & Scouts',
  'Navigasi & Kemudi Bahari': 'Sea Navigation & Sailing',
  'Biota & Lautan Tropis': 'Marine Life & Reefs',
  'Arsitektur & Peninggalan Klasik': 'Classical Ruins & Architecture',
  'Masyarakat & Lembaga Sipil': 'Roman Society & Civic Life',
  'Peralatan Alpine & Perlindungan': 'Alpine Climbing Gear',
  'Relief & Cuaca Pegunungan': 'Mountain Peaks & Weather',
  'Mineral Kristal & Formasi Batuan': 'Crystals & Rock Formations',
  'Eksplorasi & Perkakas Gua': 'Cave Gear & Exploration',
  'Divisi Ekspedisi A': 'Expedition Group A',
  'Divisi Ekspedisi B': 'Expedition Group B',
};

export function translateCategoryBucketLabel(bucketName: string, lang: UiLang): string {
  if (lang === 'id') return bucketName;
  return CATEGORY_BUCKET_EN[bucketName] ?? bucketName;
}

/**
 * Localizes quiz/remedial question UI instructions and feedback text at render time
 * without altering target words, definitions, example sentences, answers, or correctness keys.
 */
export function localizeQuestionForUi(
  question: Question,
  vocab: VocabularyItem | undefined,
  lang: UiLang
): Question {
  if (lang === 'id') return question;

  const targetWord = question.targetWord;
  const engDef = vocab?.englishDef ?? '';
  const indoMeaning = vocab?.indonesian ?? '';
  const exampleSentence = vocab?.exampleSentence ?? '';
  const pron = vocab?.pronunciation ?? '';

  const englishClue1 = engDef || question.clue || question.hint;
  const englishClue2 = targetWord
    ? `Used in expedition notes (${targetWord.length} letters).`
    : question.clue2;

  let prompt = question.prompt;
  let subText = question.subText;
  let explanation = question.explanation;
  let failureFeedback = question.failureFeedback;

  if (question.id.startsWith('remedial_')) {
    prompt = `Practice word '${targetWord}' (${indoMeaning}):`;
    explanation = `'${targetWord}' means '${indoMeaning}'. Example: ${exampleSentence}`;
  } else {
    switch (question.type) {
      case 'MULTIPLE_CHOICE': {
        const quotedDef = prompt.match(/untuk:\s*'([^']+)':?/)?.[1] ?? engDef;
        prompt = `Choose the adventure word matching '${quotedDef}':`;
        subText = englishClue1;
        explanation = `'${targetWord}' means '${indoMeaning}'. Example: ${exampleSentence}`;
        break;
      }
      case 'PICTURE_TAP': {
        const quotedDef = prompt.match(/istilah:\s*'([^']+)':?/)?.[1] ?? engDef;
        prompt = `Tap the picture matching '${quotedDef}':`;
        subText = englishClue1;
        explanation = `'${targetWord}' means ${indoMeaning}. Definition: ${engDef}.`;
        break;
      }
      case 'MEMORY_FLIP': {
        const quotedTopic = prompt.match(/wilayah\s+'([^']+)'/)?.[1];
        prompt = quotedTopic
          ? `Flip cards to match '${quotedTopic}' terms with their meanings:`
          : 'Flip cards to match each English word with its meaning:';
        subText = 'Match all 3 card pairs to complete this challenge';
        if (question.matchingPairs) {
          explanation =
            'All pairs matched: ' +
            Object.entries(question.matchingPairs)
              .map(([w, m]) => `'${w}' = '${m}'`)
              .join('; ');
        }
        break;
      }
      case 'DRAG_AND_MATCH': {
        const quotedTopic = prompt.match(/wilayah\s+'([^']+)'/)?.[1];
        prompt = quotedTopic
          ? `Match '${quotedTopic}' expedition terms with their meanings:`
          : 'Match each English term with its meaning:';
        subText = englishClue1;
        if (question.matchingPairs) {
          explanation =
            'Correct matches: ' +
            Object.entries(question.matchingPairs)
              .map(([w, m]) => `'${w}' = '${m}'`)
              .join('; ');
        }
        break;
      }
      case 'CATEGORY_SORT': {
        const quotedTopic = prompt.match(/wilayah\s+'([^']+)'/)?.[1];
        prompt = quotedTopic
          ? `Sort '${quotedTopic}' words into their matching category boxes:`
          : 'Sort each word into its matching category box:';
        subText = 'Place every word into the category where it belongs';
        const buckets = Object.entries(question.categoryBuckets ?? {});
        if (buckets.length >= 2) {
          const [b1, w1] = buckets[0];
          const [b2, w2] = buckets[1];
          const b1En = translateCategoryBucketLabel(b1, 'en');
          const b2En = translateCategoryBucketLabel(b2, 'en');
          explanation = `Well done! ${w1.join(', ')} belong to '${b1En}', and ${w2.join(', ')} belong to '${b2En}'.`;
          if (failureFeedback?.startsWith('Pengelompokan belum tepat:')) {
            failureFeedback =
              'Some words are in the wrong box: ' +
              buckets
                .flatMap(([bName, words]) =>
                  words.map((w) => `'${w}' -> '${translateCategoryBucketLabel(bName, 'en')}'`)
                )
                .join('; ') +
              '.';
          } else {
            failureFeedback = `Incorrect sorting: ${w1.join(', ')} go in '${b1En}', while ${w2.join(', ')} go in '${b2En}'.`;
          }
        }
        break;
      }
      case 'WORD_HUNT': {
        prompt = `Find the hidden adventure word (${targetWord.length} letters):`;
        subText = englishClue1;
        explanation = `'${targetWord}' (${indoMeaning}) found on the letter grid! Definition: ${engDef}.`;
        break;
      }
      case 'SCRAMBLED_LETTERS':
      case 'WORD_UNSCRAMBLE': {
        prompt = 'Unscramble the letters to spell the adventure word:';
        subText = englishClue1;
        explanation = `'${targetWord}' (${indoMeaning}) spelled correctly! Example: ${exampleSentence}`;
        break;
      }
      case 'SENTENCE_BUILDER': {
        prompt = 'Arrange the word chips in order to form a complete expedition sentence:';
        // subText is vocab.exampleTranslation (meaning clue for which sentence to build)
        explanation = `Correct sentence: '${question.orderedSentence ?? question.correctAnswer}'`;
        break;
      }
      case 'LISTEN_AND_TYPE': {
        prompt = 'Listen to the spoken word and type what you hear:';
        subText = 'Tap the bronze speaker button to replay the audio';
        explanation = `The spoken word is '${targetWord}' (${pron}), meaning '${indoMeaning}'.`;
        break;
      }
      case 'FILL_BLANK':
      default: {
        prompt = 'Type the missing word to complete the expedition note:';
        explanation = `The missing word is '${targetWord}' (${indoMeaning}): ${exampleSentence}`;
        break;
      }
    }
  }

  return {
    ...question,
    prompt,
    subText,
    clue: englishClue1,
    clue2: englishClue2,
    explanation,
    failureFeedback,
  };
}

const ROOT_HINT_EN: Record<string, string> = {
  compass: 'Latin "com-" (together) + "passus" (step); a full-circle direction instrument.',
  forest: 'Latin "foris" (outside the settlement or village).',
  discover: 'Latin prefix "dis-" (uncover) + "cooperire" (cover completely).',
  adventure: 'Latin "ad-" (toward) + "venire" (come); a new experience arriving.',
  ancient: 'Latin "ante" (before); referring to very distant past times.',
  journey: 'Latin "diurnum" (daily); a day’s travel distance.',
  lantern: 'Greek "lampein" (to shine); a protective housing for a flame.',
  expedition: 'Latin prefix "ex-" (out) + "pes/pedis" (foot); stepping out on a mission.',
  pillar: 'Latin "pila" (vertical column supporting classical architecture).',
  cavern: 'Latin "cavus" (hollow); a natural chamber inside a rock hill.',
  stalactite: 'Greek "stalaktos" (dripping); mineral formation hanging from a cave ceiling.',
  navigate: 'Latin "navis" (ship) + "agere" (to guide); guiding a voyage’s course.',
  navigation: 'Latin "navis" (ship) + "agere" (to guide) + suffix "-tion".',
  surround: 'Latin prefix "super-" (around) + "undare" (flow around).',
  preserve: 'Latin prefix "prae-" (beforehand) + "servare" (keep safe/intact).',
  courageous: 'Latin "cor" (heart) + suffix "-ous" (full of); bold and steady.',
  summit: 'Latin "summus" (highest); the top elevation of a climb.',
  archaeology: 'Greek "arkhaios" (ancient) + "-logia" (study of).',
  luminescence: 'Latin "lumen" (light) + suffix "-escence" (process of glowing).',
  bioluminescence: 'Greek "bios" (life) + Latin "lumen" (light) + "-escence".',
  monumental: 'Latin "monere" (remind) + suffix "-al"; built on a grand scale.',
  precipice: 'Latin prefix "prae-" (forward) + "caput" (head); a steep cliff edge.',
  subterranean: 'Latin prefix "sub-" (under) + "terra" (earth); deep underground.',
  inconspicuous: 'Latin prefix "in-" (not) + "conspicere" (notice clearly); quiet and hard to spot.',
  ingenuity: 'Latin "ingenium" (inborn cleverness); skill at solving tough problems.',
  decipher: 'Prefix "de-" (undo) + Arabic root "sifr" (cipher/secret code).',
  panorama: 'Greek "pan-" (all) + "horama" (view); wide horizon view from high up.',
  horizon: 'Greek "horizein" (to bound); the line where earth meets sky.',
  canopy: 'Greek "konopeion" (overhead cover or curtained roof).',
  herb: 'Latin "herba" (green plant); soft-stemmed aromatic plant.',
  toxic: 'Greek "toxikon" (poison used on arrow tips).',
  edible: 'Latin "edere" (to eat) + suffix "-ible" (safe to eat).',
  predator: 'Latin "praedari" (to hunt) + agent suffix "-or".',
  passage: 'Latin "passus" (step) + suffix "-age" (a narrow path through).',
  terrain: 'Latin "terra" (land); surface features of a landscape.',
  latitude: 'Latin "latus" (wide); horizontal globe coordinate.',
  longitude: 'Latin "longus" (long); vertical meridian coordinate on a globe.',
  meridian: 'Latin "meridies" (midday); reference line for the sun’s position.',
  voyage: 'Latin "viaticum" from "via" (way); a long journey across the sea.',
  archipelago: 'Greek "arkhi-" (chief) + "pelagos" (sea); a chain of islands.',
  peninsula: 'Latin "paene" (almost) + "insula" (island).',
  current: 'Latin "currere" (to run/flow); steady stream movement in water.',
  barometer: 'Greek "baros" (pressure) + "metron" (measuring tool).',
  aqueduct: 'Latin "aqua" (water) + "ducere" (to lead/channel).',
  amphitheater: 'Greek "amphi-" (both sides around) + "theatron" (viewing arena).',
  centurion: 'Latin "centum" (hundred); commander of a hundred soldiers.',
  legion: 'Latin "legere" (to choose/levy); an official Roman army division.',
  gladiator: 'Latin "gladius" (short sword) + agent suffix "-ator".',
  senate: 'Latin "senex" (elder); the governing council of lawmakers.',
  republic: 'Latin "res" (affair) + "publica" (shared by citizens).',
  colosseum: 'Latin "colosseus" (giant, referring to the statue Colossus).',
  sanctuary: 'Latin "sanctus" (sacred/protected); a sheltered refuge area.',
  inscription: 'Latin prefix "in-" (upon) + "scribere" (to write); ancient stone carving.',
  manuscript: 'Latin "manus" (hand) + "scriptus" (written).',
  chronicle: 'Greek "khronos" (time); a sequence of historical records.',
  altitude: 'Latin "altus" (high) + suffix "-tude" (vertical height).',
  glacier: 'Latin "glacies" (ice); a thick mass of slow-moving ice.',
  avalanche: 'Alpine/Latin root "labi" (to slide down a steep slope).',
  fossil: 'Latin "fodere" (to dig); ancient preserved trace of past life.',
  crystal: 'Greek "krystallos" (clear ice); symmetrical faceted mineral.',
  geode: 'Greek "geoides" (earth-like, from "ge").',
  refraction: 'Latin prefix "re-" (back) + "frangere" (to bend); bending of light beams.',
  resonance: 'Latin prefix "re-" (again) + "sonare" (to sound); echoing sound amplification.',
  vibration: 'Latin "vibrare" (to shake back and forth) + suffix "-tion".',
  frequency: 'Latin "frequens" (repeated often); rate of cycles per unit time.',
  monolith: 'Greek "monos" (single) + "lithos" (stone); pillar carved from one block.',
  catacomb: 'Late Latin "catacumbas" (underground passages and chambers).',
  hieroglyph: 'Greek "hieros" (sacred) + "glyphe" (carving); ancient Egyptian picture writing.',
  emerald: 'Greek "smaragdos" (bright green gemstone).',
  amethyst: 'Greek prefix "a-" (not) + "methyein" (intoxicated); rare violet quartz.',
  prism: 'Greek "priein" (to saw/cut); geometric glass that splits a light spectrum.',
  explorer: 'Latin prefix "ex-" (out) + "plorare" (search) + "-er" (doer).',
  eternity: 'Latin "aeternus" (endless in time) + suffix "-ity".',
  victory: 'Latin "vincere" (to overcome/win).',
  basilica: 'Greek "basilike" (grand royal pillared hall).',
  pantheon: 'Greek "pan-" (all) + "theos" (god); round Roman temple.',
  mosaic: 'Latin "musaicum" (tiled artwork dedicated to the Muses).',
  fresco: 'Italian "affrescare" (to paint onto fresh damp lime plaster).',
  aquarium: 'Latin "aqua" (water) + "-arium" (container/place).',
  visibility: 'Latin "visibilis" (able to be seen, from "videre") + suffix "-ity".',
  oxygen: 'Greek "oxys" (sharp/acid) + "-gen" (producer); breathable gas element.',
  gravity: 'Latin "gravis" (heavy) + suffix "-ity"; planetary pull.',
  temperature: 'Latin "temperare" (to regulate/measure); degree of heat or cold.',
  lexicon: 'Greek "lexikon" from "lexis" (word); collection of vocabulary.',
  equinox: 'Latin "aequus" (equal) + "nox" (night).',
  plateau: 'Old French "plat" (flat); elevated highland with a flat top.',
  estuary: 'Latin "aestuarium" from "aestus" (tidal surge).',
  tributary: 'Latin "tribuere" (to contribute); branch stream feeding a main river.',
  lagoon: 'Latin "lacuna" (calm coastal basin sheltered from waves).',
  monument: 'Latin "monere" (to remind); structure honoring a historic event.',
  temple: 'Latin "templum" (sacred space for sky observation and ceremony).',
  fortress: 'Latin "fortis" (strong); thick-walled defensive stronghold.',
  aquifer: 'Latin "aqua" (water) + "ferre" (to carry); porous rock holding groundwater.',
  stalagmite: 'Greek "stalagma" (drop); mineral mound growing up from a cave floor.',
  thermometer: 'Greek "thermos" (heat) + "metron" (measuring instrument).',
  hypothermia: 'Greek prefix "hypo-" (below normal) + "therme" (heat); drop in body temperature.',
  elevation: 'Latin prefix "e-" (out) + "levare" (to lift); vertical height above ground.',
};

export function getLocalizedRootHint(
  targetWord: string,
  rawHint: string,
  lang: UiLang
): string {
  if (lang === 'id') return rawHint;
  return ROOT_HINT_EN[targetWord.trim().toLowerCase()] ?? rawHint;
}

const STORY_SUMMARY_EN: Record<string, string> = {
  story_1:
    'Mowgli, a human child raised by wolves in the jungle, learns the laws of the wild and uses fire to drive away Shere Khan the tiger.',
  story_2:
    'Jim Hawkins discovers an old sailor’s treasure map, sails to a distant island, and uncovers the ship’s cook’s secret pirate plot.',
  story_3:
    'Androcles, a runaway slave, pulls a thorn from a lion’s paw in a cave; years later the lion recognizes him in the Roman arena.',
  story_4:
    'Heidi, a young orphan girl, lives with her grandfather in the Swiss Alps, misses her mountain home while in the city, and later welcomes Clara to the peaks.',
  story_5:
    'Ali Baba finds a secret treasure cave opened by the password "Open, Sesame"; his clever servant Morgiana outsmarts the forty thieves.',
};

export function getLocalizedStorySummary(
  storyId: string,
  summaryId: string,
  lang: UiLang
): string {
  if (lang === 'id') return summaryId;
  return STORY_SUMMARY_EN[storyId] ?? summaryId;
}

