import type { QuestionType } from '../data/models';

export type SkillMechanic =
  | 'ELIMINATE'
  | 'FIRST_STEP'
  | 'AUDIO_ASSIST'
  | 'WARM_UP'
  | 'MASKED_EXAMPLE'
  | 'LETTER_SIEVE'
  | 'PARTIAL_CHECK'
  | 'LENGTH_FIRST'
  | 'DIRECTION_SCOUT'
  | 'ROADMAP'
  | 'ROOT_CLUE'
  | 'SECOND_CHANCE'
  | 'CLUE_BOOST'
  | 'CATEGORY_HINT';

export type SkillIconKey =
  | 'trail'
  | 'nose'
  | 'echo'
  | 'warmup'
  | 'coin'
  | 'sieve'
  | 'ears'
  | 'whisper'
  | 'eye'
  | 'map'
  | 'root'
  | 'shield'
  | 'rebirth'
  | 'flame'
  | 'omni'
  | 'vault';

export interface BeastSkillConfig {
  id: string;
  beastId: string;
  nameId: string;
  descriptionId: string;
  mechanic: SkillMechanic;
  eliminateCount?: number;
  applicableScope: 'question' | 'prelevel';
  applicableTypes: QuestionType[];
  usesPerLevel: number; // -1 = unlimited
  cooldownMs: number;
  typeNamesId: string;
  iconKey: SkillIconKey;
}

export const ACTIVE_LEVEL_QUESTION_TYPES: QuestionType[] = [
  'MULTIPLE_CHOICE',
  'PICTURE_TAP',
  'LISTEN_AND_TYPE',
  'FILL_BLANK',
  'DRAG_AND_MATCH',
  'CATEGORY_SORT',
  'SCRAMBLED_LETTERS',
  'SENTENCE_BUILDER',
  'TRUE_OR_FALSE',
  'WORD_HUNT',
];

export const QUESTION_TYPE_NAME_ID: Record<QuestionType, string> = {
  MULTIPLE_CHOICE: 'Pilihan Ganda',
  PICTURE_TAP: 'Ketuk Gambar',
  DRAG_AND_MATCH: 'Cocokkan Kata',
  CATEGORY_SORT: 'Sortir Kategori',
  FILL_BLANK: 'Isi Rumpang',
  LISTEN_AND_TYPE: 'Dengar & Ketik',
  SCRAMBLED_LETTERS: 'Susun Huruf',
  WORD_UNSCRAMBLE: 'Susun Huruf',
  SENTENCE_BUILDER: 'Susun Kalimat',
  TRUE_OR_FALSE: 'Benar atau Salah',
  WORD_HUNT: 'Cari Kata',
  IMAGE_VOCABULARY: 'Identifikasi Visual',
  SENTENCE_COMPLETION: 'Sintaksis Kalimat',
  MEMORY_FLIP: 'Kartu Memori',
};

const ALL_ACTIVE_TYPES: QuestionType[] = [
  'MULTIPLE_CHOICE',
  'PICTURE_TAP',
  'LISTEN_AND_TYPE',
  'FILL_BLANK',
  'DRAG_AND_MATCH',
  'CATEGORY_SORT',
  'SCRAMBLED_LETTERS',
  'WORD_UNSCRAMBLE',
  'SENTENCE_BUILDER',
  'TRUE_OR_FALSE',
  'WORD_HUNT',
];

const ALL_EXCEPT_CATEGORY_BUCKET: QuestionType[] = ALL_ACTIVE_TYPES.filter(
  (t) => t !== 'CATEGORY_SORT'
);

export const BEAST_SKILLS_CONFIG: BeastSkillConfig[] = [
  // 1. Rusty the Forest Fox
  {
    id: 'fox_trail',
    beastId: 'fox',
    nameId: 'Jejak Setapak',
    descriptionId: 'Menghapus 1 pilihan yang salah sambil menyisakan minimal 2 pilihan.',
    mechanic: 'ELIMINATE',
    eliminateCount: 1,
    applicableScope: 'question',
    applicableTypes: ['MULTIPLE_CHOICE', 'PICTURE_TAP', 'DRAG_AND_MATCH', 'CATEGORY_SORT'],
    usesPerLevel: 2,
    cooldownMs: 0,
    typeNamesId: 'Pilihan Ganda, Ketuk Gambar, Cocokkan Kata, Sortir (≥3 kantung)',
    iconKey: 'trail',
  },
  {
    id: 'fox_nose',
    beastId: 'fox',
    nameId: 'Hidung Harta',
    descriptionId: 'Menandai langkah pertama di kisi Cari Kata, Susun Huruf, atau Susun Kalimat.',
    mechanic: 'FIRST_STEP',
    applicableScope: 'question',
    applicableTypes: ['WORD_HUNT', 'SCRAMBLED_LETTERS', 'WORD_UNSCRAMBLE', 'SENTENCE_BUILDER'],
    usesPerLevel: 1,
    cooldownMs: 0,
    typeNamesId: 'Cari Kata, Susun Huruf, Susun Kalimat',
    iconKey: 'nose',
  },

  // 2. Echo the Jungle Parrot
  {
    id: 'parrot_echo',
    beastId: 'parrot',
    nameId: 'Tiru Suara',
    descriptionId: 'Membacakan kata atau kalimat dengan suara bahasa Inggris (tanpa membocorkan isi).',
    mechanic: 'AUDIO_ASSIST',
    applicableScope: 'question',
    applicableTypes: ['LISTEN_AND_TYPE', 'MULTIPLE_CHOICE', 'TRUE_OR_FALSE', 'FILL_BLANK'],
    usesPerLevel: -1,
    cooldownMs: 2000,
    typeNamesId: 'Dengar & Ketik, Pilihan Ganda, Benar/Salah, Isi Rumpang',
    iconKey: 'echo',
  },
  {
    id: 'parrot_warmup',
    beastId: 'parrot',
    nameId: 'Pemanasan Kosakata',
    descriptionId: 'Tinjau 10 kata level beserta audio sebelum mulai (maksimal buka 3 arti).',
    mechanic: 'WARM_UP',
    applicableScope: 'prelevel',
    applicableTypes: [],
    usesPerLevel: 1,
    cooldownMs: 0,
    typeNamesId: 'Sebelum level dimulai',
    iconKey: 'warmup',
  },

  // 3. Splash the Island Otter
  {
    id: 'otter_coin',
    beastId: 'otter',
    nameId: 'Koin Kuno',
    descriptionId: 'Menampilkan contoh kalimat dari Lexicon dengan kata target disensor (_____).',
    mechanic: 'MASKED_EXAMPLE',
    applicableScope: 'question',
    applicableTypes: ['MULTIPLE_CHOICE', 'PICTURE_TAP', 'TRUE_OR_FALSE', 'DRAG_AND_MATCH', 'FILL_BLANK'],
    usesPerLevel: 2,
    cooldownMs: 0,
    typeNamesId: 'Pilihan Ganda, Ketuk Gambar, Benar/Salah, Cocokkan Kata, Isi Rumpang',
    iconKey: 'coin',
  },
  {
    id: 'otter_sieve',
    beastId: 'otter',
    nameId: 'Saring Arus',
    descriptionId: 'Memudarkan petak kisi yang hurufnya tidak ada di dalam kata target.',
    mechanic: 'LETTER_SIEVE',
    applicableScope: 'question',
    applicableTypes: ['WORD_HUNT'],
    usesPerLevel: 1,
    cooldownMs: 0,
    typeNamesId: 'Cari Kata',
    iconKey: 'sieve',
  },

  // 4. Zephyr the Desert Fennec
  {
    id: 'fennec_ears',
    beastId: 'fennec',
    nameId: 'Telinga Tajam',
    descriptionId: 'Menandai ubin atau keping kata yang posisinya sudah tepat.',
    mechanic: 'PARTIAL_CHECK',
    applicableScope: 'question',
    applicableTypes: ['SCRAMBLED_LETTERS', 'WORD_UNSCRAMBLE', 'SENTENCE_BUILDER'],
    usesPerLevel: 2,
    cooldownMs: 0,
    typeNamesId: 'Susun Huruf, Susun Kalimat',
    iconKey: 'ears',
  },
  {
    id: 'fennec_whisper',
    beastId: 'fennec',
    nameId: 'Bisikan Gurun',
    descriptionId: 'Menampilkan panjang kata + huruf awal (khusus >3 huruf) & audio pelan 0,6x.',
    mechanic: 'LENGTH_FIRST',
    applicableScope: 'question',
    applicableTypes: ['LISTEN_AND_TYPE', 'FILL_BLANK'],
    usesPerLevel: 2,
    cooldownMs: 0,
    typeNamesId: 'Dengar & Ketik, Isi Rumpang',
    iconKey: 'whisper',
  },

  // 5. Sol the Mountain Hawk
  {
    id: 'hawk_eye',
    beastId: 'hawk',
    nameId: 'Mata Elang',
    descriptionId: 'Memberi tahu arah kata (mendatar/menurun/diagonal) serta zona atas/tengah/bawah.',
    mechanic: 'DIRECTION_SCOUT',
    applicableScope: 'question',
    applicableTypes: ['WORD_HUNT'],
    usesPerLevel: 1,
    cooldownMs: 0,
    typeNamesId: 'Cari Kata',
    iconKey: 'eye',
  },
  {
    id: 'hawk_map',
    beastId: 'hawk',
    nameId: 'Peta Ekspedisi',
    descriptionId: 'Menampilkan urutan 10 jenis soal yang akan dihadapi sebelum level dimulai.',
    mechanic: 'ROADMAP',
    applicableScope: 'prelevel',
    applicableTypes: [],
    usesPerLevel: 1,
    cooldownMs: 0,
    typeNamesId: 'Sebelum level dimulai',
    iconKey: 'map',
  },

  // 6. Aurelius the Celestial Griffin
  {
    id: 'griffin_root',
    beastId: 'griffin',
    nameId: 'Akar Kata',
    descriptionId: 'Menampilkan asal akar kata Latin/Yunani atau awalan tanpa terjemahannya.',
    mechanic: 'ROOT_CLUE',
    applicableScope: 'question',
    applicableTypes: ['MULTIPLE_CHOICE', 'TRUE_OR_FALSE', 'FILL_BLANK'],
    usesPerLevel: 2,
    cooldownMs: 0,
    typeNamesId: 'Pilihan Ganda, Benar/Salah, Isi Rumpang',
    iconKey: 'root',
  },
  {
    id: 'griffin_shield',
    beastId: 'griffin',
    nameId: 'Perisai Reruntuhan',
    descriptionId: 'Siapkan perisai sebelum memeriksa jawaban untuk mendapat 1 kesempatan ulang jika salah.',
    mechanic: 'SECOND_CHANCE',
    applicableScope: 'question',
    applicableTypes: ['SCRAMBLED_LETTERS', 'WORD_UNSCRAMBLE', 'SENTENCE_BUILDER', 'LISTEN_AND_TYPE', 'FILL_BLANK'],
    usesPerLevel: 1,
    cooldownMs: 0,
    typeNamesId: 'Susun Huruf, Susun Kalimat, Dengar & Ketik, Isi Rumpang',
    iconKey: 'shield',
  },

  // 7. Ignis the Solar Phoenix
  {
    id: 'phoenix_rebirth',
    beastId: 'phoenix',
    nameId: 'Bangkit',
    descriptionId: 'Siapkan api kebangkitan sebelum memeriksa jawaban agar mendapat 1 kesempatan ulang.',
    mechanic: 'SECOND_CHANCE',
    applicableScope: 'question',
    applicableTypes: ['MULTIPLE_CHOICE', 'PICTURE_TAP', 'DRAG_AND_MATCH', 'CATEGORY_SORT', 'WORD_HUNT'],
    usesPerLevel: 1,
    cooldownMs: 0,
    typeNamesId: 'Pilihan Ganda, Ketuk Gambar, Cocokkan Kata, Sortir, Cari Kata',
    iconKey: 'rebirth',
  },
  {
    id: 'phoenix_flame',
    beastId: 'phoenix',
    nameId: 'Napas Api',
    descriptionId: 'Menyingkirkan 2 pilihan yang salah bila terdapat 4 pilihan atau lebih.',
    mechanic: 'ELIMINATE',
    eliminateCount: 2,
    applicableScope: 'question',
    applicableTypes: ['MULTIPLE_CHOICE', 'PICTURE_TAP', 'DRAG_AND_MATCH'],
    usesPerLevel: 1,
    cooldownMs: 0,
    typeNamesId: 'Pilihan Ganda, Ketuk Gambar, Cocokkan Kata (≥4 opsi)',
    iconKey: 'flame',
  },

  // 8. Azure the Crystal Dragon
  {
    id: 'dragon_omni',
    beastId: 'dragon',
    nameId: 'Omni Lexicon',
    descriptionId: 'Menampilkan petunjuk fungsi tidak langsung serta detail tambahan kata target.',
    mechanic: 'CLUE_BOOST',
    applicableScope: 'question',
    applicableTypes: ALL_ACTIVE_TYPES,
    usesPerLevel: 1,
    cooldownMs: 0,
    typeNamesId: 'Semua 10 jenis soal',
    iconKey: 'omni',
  },
  {
    id: 'dragon_vault',
    beastId: 'dragon',
    nameId: 'Gudang Kristal',
    descriptionId: 'Menampilkan kelas kata (kata benda/kerja/sifat) dan topik kosakata dari Lexicon.',
    mechanic: 'CATEGORY_HINT',
    applicableScope: 'question',
    applicableTypes: ALL_EXCEPT_CATEGORY_BUCKET,
    usesPerLevel: 2,
    cooldownMs: 0,
    typeNamesId: 'Semua jenis soal kecuali Sortir Kategori',
    iconKey: 'vault',
  },
];

export const BEAST_PROFILE_DESCRIPTION_ID: Record<
  string,
  { bioId: string; accessoriesId: string }
> = {
  fox: {
    bioId: 'Rubah hutan lincah yang selalu duduk siaga sambil melingkarkan ekornya di dekat perbekalan.',
    accessoriesId: 'Syal daun hijau penjelajah, kacamata penerbang di dahi, serta tas kulit dengan gulungan peta.',
  },
  parrot: {
    bioId: 'Burung makaw tropis penuh semangat yang gemar menirukan pelafalan kata baru dengan jernih.',
    accessoriesId: 'Headphone mini pasir ekspedisi dan not musik akustik di sekitarnya.',
  },
  otter: {
    bioId: 'Berang-berang sungai ceria yang lihai menyelam di arus laguna untuk menemukan koin kuno.',
    accessoriesId: 'Masker snorkel biru laguna di dahi serta koin emas kuno di cakar kanannya.',
  },
  fennec: {
    bioId: 'Rubah gurun bertelinga lebar yang mampu mendengar bisikan kata samar di padang pasir.',
    accessoriesId: 'Syal gurun madu, kacamata bundar di dahi, dan gelombang suara halus.',
  },
  hawk: {
    bioId: 'Elang gunung bermata tajam yang mengawasi jalur peta dari puncak batu bersalju.',
    accessoriesId: 'Topi pilot kulit berbulu dan tabung peta yang diselempangkan di dada.',
  },
  griffin: {
    bioId: 'Penjaga mitologis reruntuhan klasik yang menguasai asal-usul akar kata Latin dan Yunani.',
    accessoriesId: 'Mahkota daun salam hijau, sayap berkilau, dan alas pilar marmer klasik bertatahkan emas.',
  },
  phoenix: {
    bioId: 'Burung api surya mitologis yang bangkit dengan cahaya hangat untuk menjaga kelancaran belajarmu.',
    accessoriesId: 'Halo cakram surya bercahaya, jambul api keemasan, dan ekor kipas bara api.',
  },
  dragon: {
    bioId: 'Naga kristal penjaga gua terdalam yang menyimpan catatan lengkap kosakata Lexicon.',
    accessoriesId: 'Sisik kristal berkilau, tanduk permata ungu lembut, dan lentera kecil di leher.',
  },
};

export function getSkillsForBeast(beastId: string): BeastSkillConfig[] {
  return BEAST_SKILLS_CONFIG.filter((s) => s.beastId === beastId);
}

export function getSkillById(skillId: string): BeastSkillConfig | undefined {
  return BEAST_SKILLS_CONFIG.find((s) => s.id === skillId);
}
