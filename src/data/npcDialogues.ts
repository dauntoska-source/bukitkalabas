import { BANG_DWI_SPRITE_URL } from '../engine/bangDwiRenderer';
import { BU_NURWATI_SPRITE_URL } from '../engine/buNurwatiRenderer';
import { BU_RINI_SPRITE_URL, PAK_HARTO_SPRITE_URL } from '../engine/hartoRiniRenderer';
import { PAK_SENO_SPRITE_URL } from '../engine/senoRanch';
import { TETEH_TINA_SPRITE_URL } from '../engine/tetehTinaRenderer';
import {
  MAHARANI_SPRITE_URL,
  RIANA_SPRITE_URL,
} from '../engine/maharaniRianaRenderer';
import { VIDIA_SPRITE_URL } from '../engine/vidiaRenderer';
import { WAHYU_SPRITE_URL } from '../engine/wahyuRenderer';
import type { GamePhase, NpcTalkId } from '../types/game';

export const NIDYA_PORTRAIT_URL = '/assets/aistudio/nidya_2_0bd6178d.png';
export const JONI_PORTRAIT_URL = '/assets/aistudio/joni_1_ab83f1e7.png';
export const PAK_WANDI_PORTRAIT_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="pwBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1e3a2f"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
    </defs>
    <rect width="128" height="128" rx="18" fill="url(#pwBg)"/>
    <circle cx="64" cy="54" r="38" fill="#14532d" opacity="0.35"/>
    <path d="M24 128c4-28 20-40 40-40s36 12 40 40z" fill="#3f6212"/>
    <path d="M40 94l24 16 24-16c-6-4-14-6-24-6s-18 2-24 6z" fill="#fef3c7"/>
    <path d="M48 92l16 26 16-26" fill="none" stroke="#92400e" stroke-width="3"/>
    <rect x="55" y="75" width="18" height="16" rx="7" fill="#d99b6c"/>
    <circle cx="64" cy="54" r="24" fill="#e5ab7d"/>
    <path d="M39 51c0-18 11-28 25-28s25 10 25 28c-4-9-11-14-25-14s-21 5-25 14z" fill="#374151"/>
    <path d="M44 37c6-4 14-5 20-5 7 0 14 2 20 5" fill="none" stroke="#9ca3af" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M49 48h7M72 48h7" stroke="#334155" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="53" cy="54" r="2.7" fill="#1e293b"/>
    <circle cx="75" cy="54" r="2.7" fill="#1e293b"/>
    <path d="M52 63c4-2.5 8-2.5 12 0 4-2.5 8-2.5 12 0" fill="#475569"/>
    <path d="M56 68c4 3 12 3 16 0" stroke="#7c2d12" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  </svg>`
)}`;

export type ConversationTopicKey = 'GREETING' | 'DAILY_STORY' | 'PRIVATE_TALK';

export interface NpcDialogueTopicMeta {
  key: ConversationTopicKey;
  label: string;
  minLevel: number;
}

export const CONVERSATION_TOPICS: readonly NpcDialogueTopicMeta[] = [
  { key: 'GREETING', label: 'Sapaan', minLevel: 1 },
  { key: 'DAILY_STORY', label: 'Cerita & Hobi', minLevel: 2 },
  { key: 'PRIVATE_TALK', label: 'Obrolan Pribadi', minLevel: 4 },
] as const;

export interface NpcDialogueProfile {
  id: NpcTalkId;
  name: string;
  role: string;
  portraitUrl: string;
  secondaryPortraitUrl?: string;
  accentGradient: string;
  accentRing: string;
  accentText: string;
  serviceButtonLabel: string;
  servicePhase: GamePhase;
  greetingByLevel: Record<number, (playerName: string, farmName: string) => string>;
  dailyStoryByLevel: Record<number, (playerName: string, farmName: string) => string>;
  privateTalkByLevel: {
    4: (playerName: string, farmName: string) => string;
    5: (playerName: string, farmName: string) => string;
  };
}

export const NPC_DIALOGUE_PROFILES: Record<NpcTalkId, NpcDialogueProfile> = {
  nidya: {
    id: 'nidya',
    name: 'Nidya',
    role: 'Calon CEO PT TMD · Peneliti & Pemilik Saham',
    portraitUrl: NIDYA_PORTRAIT_URL,
    accentGradient: 'from-violet-950/60 via-stone-900 to-stone-950',
    accentRing: 'border-violet-500/40',
    accentText: 'text-violet-300',
    serviceButtonLabel: 'Profil & Aset PT TMD',
    servicePhase: 'NIDYA_OPEN',
    greetingByLevel: {
      1: (p, f) =>
        `Selamat sore, ${p}. Saya Nidya dari tim riset PT TMD. Senang bisa menyapa pengelola ${f} di sela jadwal inspeksi saya hari ini.`,
      2: (p, f) =>
        `Hai ${p}, kebetulan sekali kita bertemu lagi! Kopi hitam di gelas ini baru saja menemani saya meninjau laporan ${f} dan kawasan niaga.`,
      3: (p, f) =>
        `Sore, ${p}! Selalu lega rasanya melihat wajah yang akrab di tengah padatnya jadwal inspeksi Lab dan Alun-Alun. Bagaimana kabar ${f} hari ini?`,
      4: (p) =>
        `Ah, ${p}... akhirnya kamu datang juga. Dari tadi saya berdiri memegang kopi ini sambil diam-diam berharap bisa mengobrol berdua denganmu sebentar.`,
      5: (p) =>
        `Selamat datang kembali, ${p}. Kamu tahu? Di seluruh Desa Nusantara ini, cuma saat melihatmu datang senyum saya benar-benar terasa tulus tanpa topeng kerja.`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Setiap pukul 16.00 saya wajib mengecek Lab PT TMD di Area 1C bersama Robot Api, lalu turun ke Vending Machine dan Arcade AVG by TMD sampai malam.`,
      2: (p) =>
        `Keluarga saya tergabung lewat CV Agraria Boga Utara yang dulu dirintis kakek. Kadang jadwalnya padat sekali, ${p}, jadi segelas kopi hangat seperti ini penolong utama saya.`,
      3: (p, f) =>
        `Sebenarnya saya lebih suka suasana tenang di teras kebun buah 1D daripada ruang rapat yang kaku, ${p}. Melihat cara kamu merawat ${f} diam-diam membuat saya ikut tenang.`,
      4: (p) =>
        `Kalau Robot Api sedang menjaga jarak di belakang, saya suka curi-curi waktu menikmati angin sore sambil memikirkan obrolan kita kemarin, ${p}.`,
      5: (p, f) =>
        `Nanti kalau semua urusan kuartal beres, saya ingin sekali duduk santai tanpa jadwal di teras ${f}, sambil menyeduh kopi sendiri dan mendengar cerita harianmu, ${p}.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Jujur saja ya, ${p}... jangan cerita ke siapa-siapa. Menjadi calon CEO di perusahaan keluarga seperti PT TMD itu melelahkan. Semua orang cuma melihat jabatan dan saham kakek saya, tapi bersamamu saya merasa dianggap sebagai Nidya yang biasa saja.`,
      5: (p, f) =>
        `Boleh saya jujur lebih jauh, ${p}? Malam-malam setelah pulang dari desa, saya sering teringat ketulusanmu. Kalau suatu hari nanti saya harus memilih antara tekanan kota dan ketenangan ${f} di sini, kamu adalah alasan terbesar saya ingin terus kembali—bukan karena PT TMD, tapi karena dirimu.`,
    },
  },
  vidia: {
    id: 'vidia',
    name: 'Vidia',
    role: 'Pembeli Hasil Desa · Swalayan Desa',
    portraitUrl: VIDIA_SPRITE_URL,
    accentGradient: 'from-pink-950/55 via-stone-900 to-stone-950',
    accentRing: 'border-pink-500/40',
    accentText: 'text-pink-300',
    serviceButtonLabel: 'Jual Hasil Panen',
    servicePhase: 'VIDIA_OPEN',
    greetingByLevel: {
      1: (p, f) =>
        `Halo ${p}! Saya Vidia, petugas pengadaan Swalayan Desa. Jika ada hasil panen dari ${f}, langsung serahkan ke saya ya—bebas potongan pajak!`,
      2: (p, f) =>
        `Hai ${p}! Semangat banget sore ini. Hasil kebun ${f} selalu rapi dan segar, saya senang menerima setoranmu hari ini.`,
      3: (p) =>
        `Eh, ${p}! Pas banget kamu mampir. Tadi saya sempat menyisihkan waktu jalan sore sambil menebak-nebak hasil panen apa yang bakal kamu bawa hari ini.`,
      4: (p) =>
        `Hei, ${p}... senang sekali rasanya melihatmu datang ke sini. Rasanya sore hari di depan Swalayan selalu kurang lengkap sebelum melihat senyummu.`,
      5: (p, f) =>
        `Hai ${p}, orang favoritku di seluruh desa! Mau bawa hasil dari ${f} atau cuma sekadar menyapa di tepi sungai, waktuku selalu terbuka untukmu.`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Dari pukul 16.00 saya berjaga di depan Swalayan, lalu menjelang magrib menyusuri pinggir sungai sebelum naik KBT terakhir pukul 21.20.`,
      2: () =>
        `Ayah (Pak Harto) dan Ibu (Bu Rini) selalu berpesan agar saya adil dengan semua petani. Makanya saya pastikan harga di Swalayan 100% utuh tanpa potongan.`,
      3: (p) =>
        `Biasanya pukul 18.00 saat angin sungai mulai sejuk, saya suka melihat pantulan lampu Alun-Alun di air. Kapan-kapan temani saya jalan di tepi sungai ya, ${p}!`,
      4: (p) =>
        `Setiap kali menunggu KBT terakhir pukul 21.00, saya sering memperhatikan jalan ke arah kebunmu dari jauh, ${p}—memastikan kamu tidak terlalu memforsir tenaga sampai malam.`,
      5: (p, f) =>
        `Ayah dan Ibu bahkan sudah sering menanyakan kabarmu ke saya di rumah lho, ${p}! Mereka ikut senang melihat kedekatan kita dan perkembangan ${f}.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Pelan-pelan saja ngobrolnya ya, ${p}. Di depan orang tua dan warga saya harus selalu tampak ceria sebagai putri Pak Kepala Desa. Padahal kadang saya ingin punya tempat pulang di mana saya boleh mengeluh capek... dan rasanya di dekatmu saya bisa bernapas lega.`,
      5: (p) =>
        `Aku mau berbisik sesuatu yang nggak pernah kukatakan ke siapa pun, ${p}. Alasan terbesarku tetap memilih rute KBT sore ke desa ini bukan cuma tugas Swalayan—melainkan karena di sinilah satu-satunya orang yang membuat hatiku berdebar tiap kali melihatnya dari kejauhan.`,
    },
  },
  bu_nurwati: {
    id: 'bu_nurwati',
    name: 'Bu Nurwati',
    role: 'Admin Umum PT TMD · Asisten Pribadi Nidya',
    portraitUrl: BU_NURWATI_SPRITE_URL,
    accentGradient: 'from-rose-950/55 via-stone-900 to-stone-950',
    accentRing: 'border-rose-500/40',
    accentText: 'text-rose-300',
    serviceButtonLabel: 'Jadwal & Ensiklopedia',
    servicePhase: 'BU_NURWATI_OPEN',
    greetingByLevel: {
      1: (p) =>
        `Selamat bekerja, Nak ${p}. Saya Bu Nurwati, admin umum PT TMD. Pastikan jadwal dan dokumen operasionalmu berjalan rapi ya.`,
      2: (p, f) =>
        `Halo Nak ${p}! Ibu baru selesai meninjau catatan di sekitar sini. Bagaimana perkembangan ${f} hari ini?`,
      3: (p) =>
        `Senang bertemu lagi, ${p}. Melihat anak muda yang tekun dan sopan sepertimu selalu bikin suasana kerja Ibu terasa lebih ringan.`,
      4: (p) =>
        `Nak ${p}, mari duduk sebentar. Ibu sudah anggap kamu seperti keponakan sendiri di desa ini—jangan sungkan bercerita kalau ada apa-apa.`,
      5: (p, f) =>
        `Nak ${p} kesayangan Ibu! Dari pagi Ibu menanti bisa bertemu kamu di sela patroli. Jangan lupa makan teratur selama mengurus ${f}, ya.`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Tugas Ibu cukup panjang: pagi menjaga Lab 1C, lalu pukul 09.00 turun memeriksa Kebun 1D hingga Alun-Alun sebelum kembali ke Lab pukul 15.00.`,
      2: () =>
        `Non Nidya itu orangnya perfeksionis tapi sebenarnya hatinya sangat lembut. Ibu sering membantu menyiapkan jadwalnya agar tidak terlalu kelelahan.`,
      3: (p) =>
        `Tadi di jalan Ibu sempat melihat bunga liar mekar di lereng Kebun 1D. Ibu sampai berpikir pasti cocok kalau kamu jadikan hiasan meja rumahmu, ${p}.`,
      4: (p) =>
        `Ibu perhatikan Non Nidya belakangan ini sering tersenyum sendiri setelah pulang dari desa. Sepertinya kamu memberi warna baru di hari-harinya yang kaku, ${p}.`,
      5: (p) =>
        `Kalau nanti ada kendala soal administrasi atau urusan dengan pihak PT TMD, bilang langsung ke Ibu ya, ${p}. Ibu pasti berdiri di pihakmu.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Dengarkan Ibu sebentar ya, Nak ${p}. Sudah belasan tahun Ibu bekerja mendampingi keluarga pemilik PT TMD, dan baru kali ini Ibu melihat seorang warga desa bisa berdiri sejajar dengan penuh kehormatan tanpa menjilat. Ibu bangga sekali padamu.`,
      5: (p) =>
        `Ini rahasia antara kita berdua saja ya, ${p}. Ibu sudah menganggapmu seperti keluarga sendiri. Di usia Ibu sekarang, melihatmu dan anak-anak muda desa tumbuh jujur serta saling menjaga adalah kebahagiaan terbesar yang Ibu simpan dalam doa setiap malam.`,
    },
  },
  joni: {
    id: 'joni',
    name: 'Joni',
    role: 'Anak Bu Nurwati · Mahasiswa Teknologi & Riset Bukit Kalabas',
    portraitUrl: JONI_PORTRAIT_URL,
    accentGradient: 'from-teal-950/60 via-stone-900 to-stone-950',
    accentRing: 'border-teal-500/45',
    accentText: 'text-teal-300',
    serviceButtonLabel: 'Info Rumah & Riset',
    servicePhase: 'JONI_OPEN',
    greetingByLevel: {
      1: (p, f) =>
        `Eh, Kak ${p}! Kenalkan, aku Joni, anak Bu Nurwati. Aku mahasiswa semester akhir jurusan teknologi dan pemrograman. Sedang ada proyek riset di Bukit Kalabas. Salam kenal untuk ${f}!`,
      2: (p, f) =>
        `Halo Kak ${p}! Kebetulan banget berpapasan. Aku baru saja mengecek modul sensor dan script pemrograman untuk data botani Kalabas. Bagaimana kabar kebun ${f}?`,
      3: (p) =>
        `Kak ${p}! Senang sekali ketemu Kakak di sela riset lapangan. Ibu sering memuji ketelitian Kakak saat mengelola kebun dan berinteraksi di desa.`,
      4: (p) =>
        `Kak ${p}! Dari tadi aku berharap Kakak lewat ke sini. Ada banyak ide algoritma dan hasil pengujian mikrokontroler di Bukit Kalabas yang ingin kudiskusikan denganmu.`,
      5: (p, f) =>
        `Halo Kak ${p}, orang yang paling kuhormati di desa! Setiap kali melihat Kakak, rasanya motivasiku meneliti dan mengembangkan sistem untuk ${f} dan Bukit Kalabas langsung terisi penuh!`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Setiap pukul 10.00 sampai 16.00 aku naik ke Bukit Kalabas dekat Lab PT TMD untuk mengambil data telemetri tanah dan memprogram sensor kelembapan otomatis.`,
      2: () =>
        `Aku beruntung sekali mendapat beasiswa penuh dari PT TMD. Kata jajaran direksi, ini bentuk apresiasi atas loyalitas pengabdian Ibu Nurwati bertahun-tahun, sekaligus rencana masa depan PT TMD yang butuh ahli teknologi muda.`,
      3: (p) =>
        `Di Bukit Kalabas, tanah vulkaniknya punya konduktivitas unik. Aku sedang menulis algoritma komputasi untuk memprediksi siklus jatuhan Buah Kalabas, Kak ${p}.`,
      4: (p) =>
        `Ibu selalu berpesan agar ilmu teknologi dan pemrograman yang kupelajari tidak cuma berhenti di layar monitor, tapi harus nyata membantu petani seperti Kak ${p}.`,
      5: (p, f) =>
        `Setelah lulus nanti, impian terbesarku adalah mengintegrasikan stasiun cuaca dan sistem irigasi pintar langsung antara Bukit Kalabas dan ${f}, Kak ${p}!`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Boleh aku curhat sedikit ya, Kak ${p}? Terkadang aku merasa memikul beban besar sebagai penerima beasiswa PT TMD. Semua orang menaruh harapan tinggi, sementara Ibu banting tulang agar aku bisa kuliah tanpa utang. Tapi setiap mengobrol dengan Kakak, rasanya kepalaku jadi jernih dan tenang lagi.`,
      5: (p) =>
        `Ini pengakuanku yang paling tulus, Kak ${p}. Ibu membesarkanku dengan penuh perjuangan sendirian di rumah Area 1B ini. Melihat ada sosok seperti Kakak yang begitu tulus, jujur, dan selalu peduli pada keluargaku, aku merasa seperti punya figur kakak kandung yang bisa kupercaya selamanya di Desa Nusantara ini.`,
    },
  },
  pak_wandi: {
    id: 'pak_wandi',
    name: 'Pak Wandi',
    role: 'Kakak Ayah Pemain (Pakde) · Petani Kopi & Tembakau Area 2A',
    portraitUrl: PAK_WANDI_PORTRAIT_URL,
    accentGradient: 'from-emerald-950/60 via-stone-900 to-stone-950',
    accentRing: 'border-emerald-500/45',
    accentText: 'text-emerald-300',
    serviceButtonLabel: 'Kios Panen & Info Kebun',
    servicePhase: 'PAK_WANDI_OPEN',
    greetingByLevel: {
      1: (p, f) =>
        `Eh, ${p}! Ini Pakde Wandi, kakak sulung ayahmu. Bagaimana kabar ${f} di sebelah barat sana? Senang sekali kamu sempat menyeberang jembatan ke kebun kopi dan tembakau Pakde di Area 2A.`,
      2: (p) =>
        `Selamat datang kembali, ${p}! Dari jam 06.00 pagi Pakde sudah keliling mengurus lahan kiri dan pohon Kopi Arabika di kanan rumah. Udara tepi sungai di sini bikin kerja di ladang terasa adem.`,
      3: (p, f) =>
        `Nah, keponakan kebanggaan Pakde datang juga! ${p}, tadi pagi Pakde mencium aroma kopi sangrai sambil teringat betapa rapinya kamu mengelola ${f}. Mau lihat-lihat panen hari ini?`,
      4: (p) =>
        `${p}, setiap kali melihat langkahmu meniti jembatan kayu menuju kebun hijau ini, Pakde merasa seperti melihat ayahmu semasa muda dulu. Selalu ada ketenangan tersendiri tiap kita berbincang di sela barisan kopi.`,
      5: (p, f) =>
        `Nak ${p}, darah petani kita memang tidak pernah bohong! Dari Area 2A ini Pakde selalu mendoakan kejayaan ${f}—dan hasil panen kopi serta tembakau Pakde selalu siap dibagi buat kamu.`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Di sebelah kanan rumah, pohon Kopi Arabika 6×6 tumbuh terus sepanjang tahun dan cerinya Pakde panen setiap 2 hari sekali pas musim Labuh. Di sebelah kiri 6×6, Pakde menanam Tembakau Lokal 12 hari sekali panen saat Mareng dan Kemarau.`,
      2: () =>
        `Saat musim Labuh dan Penghujan datang, lahan kiri tidak Pakde tanami tembakau supaya tidak busuk—melainkan Pakde tanami komoditas musiman seperti kacang, tomat, terong, padi, dan kangkung persis seperti petani desa lainnya.`,
      3: (p) =>
        `Ayahmu dulu sering membantu Pakde mencangkul guludan tembakau 12 hari sebelum kamu lahir, ${p}. Kalau musim panen kopi atau tembakau tiba, kamu boleh membeli hasilnya langsung di kios Pakde.`,
      4: (p) =>
        `Setiap jam 06.00 sampai 17.00 Pakde aktif berkeliling kebun kanan-kiri rumah, baru pukul 17.00 masuk beristirahat sambil mengeringkan rajangan tembakau atau menyangrai biji kopi arabika, ${p}.`,
      5: (p, f) =>
        `Kopi arabika Labuh dan daun tembakau pilihan Pakde sudah sering dipuji warga Alun-Alun, tapi kebanggaan terbesar tetap melihat ${f} tumbuh makmur di tangan keponakan sendiri, ${p}.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Sini duduk sebentar di teras, ${p}. Jujur ya, sebagai kakak tertua ayahmu, dulu Pakde sempat khawatir saat melihatmu merintis kebun dari awal seorang diri. Rasanya berat tidak bisa selalu mendampingi di Area 0. Tapi melihat ketekunanmu sampai sekarang membuat dada Pakde sesak oleh rasa bangga.`,
      5: (p) =>
        `Dengarkan pesan hati Pakde baik-baik ya, Nak ${p}. Rumah hijau beserta kebun kopi dan tembakau di Area 2A ini Pakde rawat bukan sekadar untuk hari tua sendiri. Kamu sudah seperti anak kandung bagi Pakde, dan selama Pakde masih kuat mencangkul, seluruh ilmu serta doa terbaik Pakde selalu menjaga langkahmu.`,
    },
  },
  pak_seno: {
    id: 'pak_seno',
    name: 'Pak Seno',
    role: 'Peternak Lokal · Pemilik Ternak Seno',
    portraitUrl: PAK_SENO_SPRITE_URL,
    accentGradient: 'from-amber-950/55 via-stone-900 to-stone-950',
    accentRing: 'border-amber-500/40',
    accentText: 'text-amber-300',
    serviceButtonLabel: 'Info Ternak Seno',
    servicePhase: 'SENO_OPEN',
    greetingByLevel: {
      1: (p, f) =>
        `Halo ${p} dari ${f}. Selamat datang di Peternakan Ternak Seno di Lembah Barat! Silakan lihat-lihat kandang kambing, domba, dan sapi kami.`,
      2: (p) =>
        `Eh ${p}, mampir lagi ke lembah! Kambing Jawa dan domba di kandang langsung ribut begitu mencium langkah kakimu datang.`,
      3: (p, f) =>
        `Selamat datang, sahabatku ${p}! Udara Lembah Barat sedang sejuk sekali hari ini. Bagaimana kabar tanah dan tanaman di ${f}?`,
      4: (p) =>
        `Masuklah, ${p}. Bapak baru saja menyeduh teh hangat di teras kandang—rasanya paling pas minum berdua sambil bercerita denganmu.`,
      5: (p, f) =>
        `Nak ${p}! Rumah dan peternakan ini sudah seperti rumah keduamu sendiri. Kapan pun kamu lelah mengurus ${f}, pintu Pak Seno selalu terbuka.`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Di kandang tiga sekat itu ada 4 Kambing Jawa di utara, 4 Domba Gembel di tengah, dan 3 Sapiloka kekar di selatan.`,
      2: () =>
        `Rumput liar di sekitar halaman selalu Bapak biarkan tumbuh subur buat cadangan pakan, tapi kalau mau kamu babat pakai Sabit silakan saja.`,
      3: (p) =>
        `Bapak dan Pak Wahyu sering bertukar cerita di PT3. Ternak butuh pakan kebun, kebun butuh pupuk kandang—kita semua saling menguatkan, ${p}.`,
      4: (p) =>
        `Sapiloka paling besar di petak selatan itu sekarang bahkan nggak kaget lagi kalau kamu dekati, ${p}. Hewan pun tahu mana orang yang berhati tulus.`,
      5: (p) =>
        `Suatu hari nanti kalau Bapak sudah terlalu tua mengurus ketiga petak kandang ini, orang pertama yang Bapak percaya menjaga warisan lembah ini ya kamu, ${p}.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Duduk di sini sebentar, ${p}... jarang sekali ada yang mau mendengarkan cerita orang tua di ujung lembah ini. Dulu Bapak merintis kandang ini sendirian dari sepasang kambing kurus sambil menahan sepi bertahun-tahun. Kehadiranmu yang rutin mampir benar-benar menghangatkan tempat ini.`,
      5: (p) =>
        `Bapak nggak punya anak yang tinggal di desa, ${p}. Setiap malam setelah semua ternak tidur, rumah kayu ini sepi sekali. Sejak mengenalmu sedekat ini, Bapak merasa akhirnya punya keluarga penerus yang tulus menyayangi tanah dan makhluk hidup di lembah ini.`,
    },
  },
  pak_wahyu: {
    id: 'pak_wahyu',
    name: 'Pak Wahyu',
    role: 'Pengusaha Perikanan · Pemilik Tambak Mina Jaya',
    portraitUrl: WAHYU_SPRITE_URL,
    accentGradient: 'from-sky-950/60 via-stone-900 to-stone-950',
    accentRing: 'border-sky-500/40',
    accentText: 'text-sky-300',
    serviceButtonLabel: 'Info Tambak Mina Jaya',
    servicePhase: 'WAHYU_OPEN',
    greetingByLevel: {
      1: (p, f) =>
        `Salam kenal, ${p} dari ${f}. Saya Wahyu, pengelola Tambak Mina Jaya. Angin pantai selatan hari ini bersahabat sekali.`,
      2: (p) =>
        `Halo ${p}! Baru saja selesai mengecek kincir kolam ikan dan bubu lobster. Senang melihatmu menyempatkan diri turun ke pesisir.`,
      3: (p, f) =>
        `Selamat datang di pesisir, ${p}! Ombak selatan hari ini tenang—pas sekali untuk bertukar kabar soal hasil tambak dan ${f}.`,
      4: (p) =>
        `Hei ${p}, ayo duduk di pinggir dermaga sebentar! Rasanya pikiran langsung jernih tiap kali berbagi cerita laut bersamamu.`,
      5: (p) =>
        `Kawan sejatiku, ${p}! Laut, tambak, dan dermaga ini selalu menyambutmu pulang kapan saja kamu butuh ketenangan.`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Selain mengelola tiga kolam Tambak Mina Jaya di pesisir, saat musim Labuh dan Penghujan saya juga menanam Padi Sawah dan Kangkung di lahan 12×5 sisi bawah-kanan Area 0.`,
      2: () =>
        `Di musim Mareng dan Kemarau lahan 12×5 saya di Area 0 sengaja saya istirahatkan bera tanpa tanaman agar fokus mengurusi tambak, plus tiap tiga hari mengecek hulu air di Hutan Timur.`,
      3: (p) =>
        `Kualitas air payau itu mirip membangun kepercayaan, ${p}—tidak bisa dipaksa cepat, harus sabar menjaga arusnya tetap bersih tiap hari.`,
      4: (p) =>
        `Kadang pukul 16.00 saat membereskan jaring di dermaga, saya sengaja menyisihkan hasil tangkapan terbaik untuk kubagikan kalau kamu lewat, ${p}.`,
      5: (p) =>
        `Kalau nanti badai musim penghujan datang lagi, kita hadapi sama-sama ya, ${p}. Selama ada rekan seperti kamu, tambak dan kebun desa pasti aman.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Biar suara ombak yang jadi saksi ya, ${p}. Orang-orang mengira usaha tambak saya selalu untung besar, padahal beberapa tahun lalu saya hampir bangkrut karena gagal panen udang semalaman. Saya cuma bisa bertahan karena bertekad tidak mau melihat nelayan pesisir ikut kehilangan harapan.`,
      5: (p) =>
        `Ada satu hal pribadi yang belum pernah kuceritakan ke warga lain, ${p}. Di dermaga selatan ini dulu saya berjanji hanya akan membuka rahasia teknik pembenihan keluarga kepada seseorang yang menganggap alam bukan sekadar uang. Dan sekarang, kamu adalah saudara kepercayaanku.`,
    },
  },
  bang_dwi: {
    id: 'bang_dwi',
    name: 'Bang Dwi',
    role: 'Kepala Keamanan Malam · Penjaga Bukit Kalabas',
    portraitUrl: BANG_DWI_SPRITE_URL,
    accentGradient: 'from-lime-950/55 via-stone-900 to-stone-950',
    accentRing: 'border-lime-500/40',
    accentText: 'text-lime-300',
    serviceButtonLabel: 'Laporan Keamanan',
    servicePhase: 'BANG_DWI_OPEN',
    greetingByLevel: {
      1: (p) =>
        `Siap, ${p}! Saya Bang Dwi, kepala jaga malam desa. Kalau beraktivitas hingga larut, tetap waspada dan perhatikan sekeliling ya.`,
      2: (p, f) =>
        `Halo ${p}! Jalur dari ${f} sampai Bukit Kalabas tadi malam terpantau aman terkendali. Semangat terus berkebunnya!`,
      3: (p) =>
        `Oi ${p}, sobat ronda! Pas sekali ketemu, senter saya masih penuh dan kopi pos juga masih hangat kalau mau ngobrol sebentar.`,
      4: (p, f) =>
        `Eh ${p}... kamu tahu nggak, tiap lewat depan pagar ${f} jam sembilan malam, Abang selalu cek dua kali biar kebunmu aman dari gangguan apa pun.`,
      5: (p) =>
        `Adikku ${p}! Selama Bang Dwi masih pegang senter di desa ini, nggak ada satu hal pun yang bakal kubiarkan menyakiti atau mengusik ketenanganmu.`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Shift saya mulai pukul 18.00 dari Pos Jaga 4B, menyisir Bukit Kalabas, Kebun Kita, Pantai, Hutan, lalu berdiri di Alun-Alun pukul 00.00 sampai fajar.`,
      2: () =>
        `Malam hari di Bukit Kalabas memang agak sunyi dan dingin, apalagi kalau unit Robot Tanah mulai keluyuran turun dari Lab 1C.`,
      3: (p) =>
        `Di sela patroli dini hari, Abang suka melihat bintang di atas tebing 4B sambil mendengarkan jangkrik—rasanya damai banget, ${p}.`,
      4: (p) =>
        `Jujur, kadang melihat lampu rumahmu masih menyala lewat jam 10 malam bikin Abang ikut lega karena tahu kamu sudah pulang dengan selamat, ${p}.`,
      5: (p) =>
        `Kalau kamu butuh pengawalan malam atau ragu menembus jalur gelap, panggil saja Abang, ${p}. Untukmu, jadwal pos bisa langsung Abang sesuaikan!`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Sini agak merapat, ${p}, Abang mau cerita jujur. Dulu sebelum bertugas jaga malam di desa ini, Abang pernah kehilangan sahabat karena telat bertindak saat tugas di kota. Sejak itu Abang bersumpah nggak akan pernah tertidur saat orang-orang yang Abang sayangi sedang terlelap.`,
      5: (p) =>
        `Jangan ketawa ya, ${p}... di balik tampang sangar dan seragam jaga ini, sebenarnya rasa sepi paling berat itu saat pukul tiga subuh ketika semua orang tidur nyenyak. Tapi sejak mengenalmu sedekat adik kandung sendiri, rasanya Abang selalu punya rumah yang benar-benar layak dijaga seumur hidup.`,
    },
  },
  teteh_tina: {
    id: 'teteh_tina',
    name: 'Teteh Tina',
    role: 'Wirausaha Kuliner · Pemilik Kafe Bawah Alun-Alun',
    portraitUrl: TETEH_TINA_SPRITE_URL,
    accentGradient: 'from-amber-950/50 via-stone-900 to-stone-950',
    accentRing: 'border-amber-400/40',
    accentText: 'text-amber-300',
    serviceButtonLabel: 'Catatan Survei Kafe',
    servicePhase: 'TETEH_TINA_OPEN',
    greetingByLevel: {
      1: (p, f) =>
        `Punten, ${p} dari ${f}! Kenalkan, saya Teteh Tina. Sekarang lagi survei titik yang pas di bawah Alun-Alun buat rencana kafe kopi rumahan.`,
      2: (p) =>
        `Eh ${p}, ketemu lagi! Gimana menurutmu sudut barat atau teras selatan Alun-Alun? Cocok nggak buat meja kopi sore?`,
      3: (p, f) =>
        `Hai ${p}! Senang banget lihat kamu lewat. Teteh baru saja membayangkan betapa enaknya kalau hasil panen ${f} bisa jadi menu andalan kafe nanti!`,
      4: (p) =>
        `Sini dong, ${p}! Teteh dari tadi menyimpan cerita seru sekaligus resep rahasia yang cuma pengen Teteh bahas berdua sama kamu.`,
      5: (p) =>
        `${p} sayang! Ketemu kamu tuh selalu bikin energi Teteh balik seratus persen. Duduk sebentar yuk, Teteh kangen banget ngobrol panjang sama kamu!`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Setiap pukul 12.00 sampai 19.00 Teteh berkeliling sisi kiri, pelataran bawah, dan taman selatan Alun-Alun sambil mencatat arus pengunjung.`,
      2: () =>
        `Impian Teteh sederhana: punya kafe kecil yang menyajikan kopi sangrai lokal, kue hangat, dan hasil panen segar langsung dari petani desa.`,
      3: (p) =>
        `Nanti pas kafe buka, meja sudut paling teduh di dekat taman bakal Teteh kasih nama khusus buat kamu dan teman-teman terdekat kita, ${p}!`,
      4: (p) =>
        `Setiap sore melihat Teteh dan warga saling sapa bikin kerinduan di hati sedikit terobati—apalagi kalau sempat ngobrol hangat berdua denganmu, ${p}.`,
      5: (p) =>
        `Keluarga Teteh di rumah sampai hafal nama ${p}, lho! Katanya kapan-kapan kamu harus ikut mencicipi masakan rumahan Teteh langsung di meja makan.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Boleh Teteh curhat jujur sebentar ya, ${p}? Sebenarnya modal dan perjuangan membangun Kafe Bawah Alun-Alun ini sempat bikin Teteh hampir menyerah karena beberapa kali ditolak sewa tempat. Tapi setiap lihat kegigihanmu menggarap tanah dari nol, Teteh jadi berani bermimpi lagi.`,
      5: (p) =>
        `Rahasia hati Teteh cuma kamu yang tahu sekarang, ${p}. Dulu Teteh merasa sendirian berjuang demi masa depan keluarga di desa ini. Tapi sekarang setiap merancang menu kafe impian, kamu selalu jadi orang pertama yang Teteh bayangkan duduk tersenyum di kursi paling depan saat pembukaan nanti.`,
    },
  },
  harto_rini: {
    id: 'harto_rini',
    name: 'Pak Harto & Bu Rini',
    role: 'Kepala Desa & Ibu Kepala Desa · Orang Tua Vidia',
    portraitUrl: PAK_HARTO_SPRITE_URL,
    secondaryPortraitUrl: BU_RINI_SPRITE_URL,
    accentGradient: 'from-amber-950/55 via-stone-900 to-stone-950',
    accentRing: 'border-amber-500/40',
    accentText: 'text-amber-300',
    serviceButtonLabel: 'Kabar Balai Desa',
    servicePhase: 'HARTO_RINI_OPEN',
    greetingByLevel: {
      1: (p, f) =>
        `Selamat datang di kawasan Balai Desa, Nak ${p}. Saya Harto, Kepala Desa Nusantara, bersama istri saya Rini. Terus majukan ${f} ya.`,
      2: (p) =>
        `Salam hangat, Nak ${p}! Pagi atau sore begini senang rasanya melihat warga yang rajin menjaga silaturahmi di sekitar Alun-Alun.`,
      3: (p, f) =>
        `Eh Nak ${p}! Ibu Rini baru saja membicarakan betapa tertib dan suburnya ${f} belakangan ini. Mari berbincang sebentar bersama kami.`,
      4: (p) =>
        `Nak ${p}, jangan terlalu formal di depan Bapak dan Ibu. Sekarang kamu sudah seperti bagian dari keluarga besar Balai Desa kami sendiri.`,
      5: (p) =>
        `Nak ${p} kebanggaan kami! Bapak dan Ibu selalu mendoakan kesehatanmu di setiap langkah—bahkan Vidia sering tersenyum tiap kami menyebut namamu.`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Pukul 05.00–07.00 dan 15.00–16.00 kami berkeliling Alun-Alun menyapa warga, sementara jam kerja kami berada di dalam Balai Desa.`,
      2: () =>
        `Bu Rini aktif menggerakkan kegiatan PKK desa, dan kami berdua selalu memantau kesiapan Swalayan sebelum putri kami Vidia bertugas pukul 16.00.`,
      3: (p) =>
        `Kalau ada gagasan untuk membangun desa atau acara gotong royong di PT3, sampaikan saja langsung ke Bapak dan Ibu, ${p}.`,
      4: (p) =>
        `Vidia cerita banyak tentang kebaikanmu membantu pasokan Swalayan, ${p}. Sebagai orang tua, hati kami tenang melihatnya dikelilingi orang baik sepertimu.`,
      5: (p, f) =>
        `Balai Desa dan seluruh pengurus warga sudah menganggap ${f} sebagai teladan utama Desa Nusantara, dan kamu adalah tumpuan masa depan desa ini, ${p}.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Dengarkan pesan pribadi Bapak dan Ibu baik-baik ya, Nak ${p}. Menjadi Kepala Desa itu sering membuat kami harus terlihat kuat saat musim paceklik melanda. Di balik pintu Balai Desa, kami sering cemas memikirkan masa depan anak-anak desa—tapi melihat keteguhan hatimu membuat beban itu terasa jauh lebih ringan.`,
      5: (p) =>
        `Ini pengakuan paling tulus dari kami berdua sebagai orang tua, ${p}. Seandainya suatu hari nanti waktu kami memimpin sudah selesai, maupun jika kelak kamu dan Vidia terus melangkah lebih dekat, tidak ada orang di Desa Nusantara yang lebih kami percayai untuk menjaga keluarga dan desa ini selain dirimu.`,
    },
  },
  maharani_cs: {
    id: 'maharani_cs',
    name: 'Maharani CS',
    role: 'Ilmuwan Muda Jerman · Future Technology Corp',
    portraitUrl: MAHARANI_SPRITE_URL,
    accentGradient: 'from-sky-950/60 via-stone-900 to-stone-950',
    accentRing: 'border-sky-500/45',
    accentText: 'text-sky-300',
    serviceButtonLabel: 'Profil & Jadwal Riset',
    servicePhase: 'MAHARANI_OPEN',
    greetingByLevel: {
      1: (p, f) =>
        `Guten Tag, ${p}. Saya Maharani CS dari Future Technology Corp di Jerman. Saya dan Riana GM sedang menjalankan penugasan riset ekologi di kawasan ${f} dan Area 2B.`,
      2: (p) =>
        `Hallo, ${p}! Kebetulan sekali bertemu. Catatan sensor lingkungan saya hari ini jauh lebih rapi berkat suasana sejuk di sekitar taman Area 2B.`,
      3: (p, f) =>
        `Senang berjumpa lagi, ${p}! Di antara bebatuan Area 2B ini, obrolan dengan pengelola ${f} selalu jadi penyegar terbaik selain merawat tanaman bunga di halaman rumah.`,
      4: (p) =>
        `Ah, ${p}... senang kamu mampir. Tadi saya sempat melamun menatap jalur Area 2A, berharap kamu lewat dan mengajak mengobrol sebentar.`,
      5: (p, f) =>
        `Willkommen zurück, ${p}! Rasanya Desa Nusantara—dan terutama kamu bersama ${f}—sudah seperti rumah kedua terbaik yang pernah saya kenal di luar Jerman.`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Setiap pukul 06.30 saya memeriksa kelembapan taman hijau di depan rumah Area 2B, lalu pukul 09.30 menyurvei formasi tebing batu dan ngarai sambil dikawal Riana.`,
      2: () =>
        `Setiap kelipatan 3 hari di pukul 12.00 hingga 15.30, saya dan Riana turun ke Area 2A untuk memantau arus sungai serta membandingkan data ekologi dengan tim Lab PT TMD.`,
      3: (p, f) =>
        `Future Technology Corp mengirim tim kami ke kawasan ini karena kombinasi unik antara tebing mineral Area 2B dan suburnya lahan agraria seperti ${f}, ${p}.`,
      4: (p) =>
        `Riana sering bercanda kalau saya terlalu serius menatap angka di tablet sensor, padahal sejak akrab denganmu saya jadi lebih sering menengok ke jalan taman, ${p}.`,
      5: (p, f) =>
        `Suatu sore nanti, ${p}, saya ingin mengajakmu duduk santai di bawah pohon teduh Rumah Blok Barat sambil bercerita tentang kehidupan kampus di Jerman dan cita-cita untuk ${f}.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Boleh jujur ya, ${p}... di kantor Future Technology Corp di Jerman, semua bergerak cepat dan penuh target dingin. Baru di Desa Nusantara ini saya belajar menghargai ritme alam yang tenang—apalagi ketika kamu sering datang menyapa tanpa banyak tuntutan.`,
      5: (p, f) =>
        `Jujur saja, ${p}, kontrak penugasan luar negeri saya di Indonesia sebenarnya punya batas waktu. Tapi semakin lama mengenal ketulusanmu dan damainya taman kami di sini bersama warga ${f}, saya mulai mencari segala alasan ilmiah agar perpanjangan riset saya terus disetujui.`,
    },
  },
  riana_gm: {
    id: 'riana_gm',
    name: 'Riana GM',
    role: 'Tentara Wamil · Penjaga & Rekan Maharani CS',
    portraitUrl: RIANA_SPRITE_URL,
    accentGradient: 'from-lime-950/55 via-stone-900 to-stone-950',
    accentRing: 'border-lime-500/45',
    accentText: 'text-lime-300',
    serviceButtonLabel: 'Profil & Jadwal Patroli',
    servicePhase: 'RIANA_OPEN',
    greetingByLevel: {
      1: (p) =>
        `Siap, ${p}! Saya Riana GM, personel wajib militer yang bertugas menjaga keamanan sekaligus mendampingi ilmuwan Maharani CS di kawasan Area 2B.`,
      2: (p, f) =>
        `Halo lagi, ${p}! Laporan situasi Area 2B aman terkendali. Bagaimana keamanan dan hasil panen di ${f} hari ini?`,
      3: (p) =>
        `Senang lihat kamu sehat terus, ${p}. Kalau sedang patroli keliling dari taman rumah sampai jalur KBT1, melihatmu lewat itu bikin tugas wamil terasa jauh lebih santai.`,
      4: (p) =>
        `Hei ${p}, pas sekali lewat sini. Maharani sedang fokus mencatat sampel, jadi saya bisa curi waktu ngobrol lebih leluasa denganmu sebentar.`,
      5: (p) =>
        `Lapor, ${p}: sektor Area 2B aman 100%, tapi hati penjaganya langsung luluh tiap lihat kamu datang menyapa. Selamat datang kembali di pos taman kami!`,
    },
    dailyStoryByLevel: {
      1: () =>
        `Mulai pukul 06.30 saya berpatroli di taman Rumah Blok Barat dan jalan masuk menuju KBT1, lalu mengawal Maharani menyurvei bebatuan Area 2B pada pukul 09.30.`,
      2: () =>
        `Tiap kelipatan 3 hari pukul 12.00–15.30 saya mengawal Maharani ekspedisi melintasi gerbang barat menuju sungai dan hutan Area 2A sebelum kembali masuk rumah pukul 18.00.`,
      3: (p) =>
        `Awalnya penugasan wamil mengawal ilmuwan asing terasa kaku, ${p}. Tapi Maharani orangnya baik dan rendah hati—lama-lama kami berdua justru kompak seperti saudara seperjuangan.`,
      4: (p, f) =>
        `Jujur, sepulang tugas malam jam 18.00 di dalam rumah, kadang saya dan Maharani suka membahas betapa gigihnya kamu membangun ${f} dari nol, ${p}.`,
      5: (p) =>
        `Kalau masa wajib militer saya selesai nanti, ${p}, rasanya tempat pertama yang ingin saya kunjungi lagi untuk liburan tanpa seragam tempur adalah taman hijau di desa ini bersamamu.`,
    },
    privateTalkByLevel: {
      4: (p) =>
        `Jangan bilang ke komandan ya, ${p}. Orang sering mengira tentara wamil itu selalu kuat tanpa beban, padahal kadang rasa rindu rumah datang diam-diam saat jaga malam di tebing. Mengobrol denganmu membuat tugas jauh dari negeri sendiri terasa jauh lebih hangat.`,
      5: (p) =>
        `Ini rahasia di luar buku laporan militer saya, ${p}: di antara sekian banyak penugasan yang pernah saya jalani, menjaga kawasan ini sambil berteman dekat denganmu adalah kenangan yang paling tidak rela saya tinggalkan saat wamil selesai kelak.`,
    },
  },
};

export function resolveNpcDialogueText(
  talkId: NpcTalkId,
  topic: ConversationTopicKey,
  level: number,
  playerName: string,
  farmName: string,
  liveGreeting?: string
): { headline: string; body: string } {
  const profile = NPC_DIALOGUE_PROFILES[talkId];
  const clampedLevel = Math.max(1, Math.min(5, Math.floor(level)));

  if (topic === 'GREETING') {
    const levelText = profile.greetingByLevel[clampedLevel]?.(playerName, farmName) ?? '';
    const body =
      clampedLevel >= 4
        ? levelText
        : liveGreeting && clampedLevel <= 2
        ? `${levelText} ${liveGreeting}`
        : levelText;
    return {
      headline: `Sapaan Harian · Relasi Level ${clampedLevel}`,
      body,
    };
  }

  if (topic === 'DAILY_STORY') {
    const body = profile.dailyStoryByLevel[clampedLevel]?.(playerName, farmName) ?? '';
    return {
      headline:
        clampedLevel >= 4
          ? `Cerita Dekat · Relasi Level ${clampedLevel}`
          : `Keseharian & Cerita · Relasi Level ${clampedLevel}`,
      body,
    };
  }

  // PRIVATE_TALK (Level 4+)
  if (clampedLevel >= 5) {
    return {
      headline: 'Pengakuan Hati & Rahasia · Relasi Level 5',
      body: profile.privateTalkByLevel[5](playerName, farmName),
    };
  }

  return {
    headline: 'Obrolan Pribadi & Intim · Relasi Level 4',
    body: profile.privateTalkByLevel[4](playerName, farmName),
  };
}
