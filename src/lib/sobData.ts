import type { ProgramCategory, ProgramStatus } from './types';

export interface InitialProgramTemplate {
  id: string;
  title: string;
  category: ProgramCategory;
  description: string;
  imageKey: ProgramCategory;
  location: string;
  targetAmount: number;
  executionDate: string;
  status: ProgramStatus;
  featured: boolean;
}

// Template program resmi SOB (selalu dimulai dengan dana terkumpul & tersalurkan Rp 0)
export const OFFICIAL_PROGRAM_TEMPLATES: InitialProgramTemplate[] = [
  {
    id: 'pangan-untuk-sesama',
    title: 'Pangan untuk Sesama',
    category: 'pangan',
    description:
      'Penyaluran paket sembako dan makanan siap santap mingguan bagi keluarga prasejahtera, lansia sebatang kara, serta pekerja harian di wilayah binaan SOB.',
    imageKey: 'pangan',
    location: 'Jabodetabek & Jawa Barat',
    targetAmount: 25000000,
    executionDate: '2026-12-30',
    status: 'Penggalangan Dana',
    featured: true,
  },
  {
    id: 'pendidikan-yatim-dhuafa',
    title: 'Pendidikan Yatim & Dhuafa',
    category: 'pendidikan',
    description:
      'Bantuan biaya sekolah, perlengkapan belajar, Al-Quran, dan beasiswa pembinaan rutin bagi anak yatim dan dhuafa agar terus berprestasi tanpa putus sekolah.',
    imageKey: 'pendidikan',
    location: 'Bandung, Bogor & Sekitarnya',
    targetAmount: 40000000,
    executionDate: '2027-01-15',
    status: 'Penggalangan Dana',
    featured: true,
  },
  {
    id: 'bedah-rumah-tidak-layak',
    title: 'Bedah Rumah Tidak Layak',
    category: 'rumah',
    description:
      'Renovasi atap, dinding, lantai, dan sanitasi rumah tidak layak huni milik warga dhuafa bersama relawan SOB secara gotong royong.',
    imageKey: 'rumah',
    location: 'Pelosok Desa Jawa Tengah',
    targetAmount: 75000000,
    executionDate: '2027-02-20',
    status: 'Penggalangan Dana',
    featured: true,
  },
  {
    id: 'bantuan-kesehatan',
    title: 'Bantuan Kesehatan',
    category: 'kesehatan',
    description:
      'Layanan pemeriksaan kesehatan gratis, obat-obatan dasar, dan bantuan biaya pengobatan darurat bagi masyarakat kurang mampu.',
    imageKey: 'kesehatan',
    location: 'Nasional (Wilayah Mitra)',
    targetAmount: 30000000,
    executionDate: '2027-01-25',
    status: 'Penggalangan Dana',
    featured: false,
  },
  {
    id: 'bantuan-bencana',
    title: 'Bantuan Bencana',
    category: 'bencana',
    description:
      'Dana siaga tanggap darurat untuk tenda, logistik makanan, air bersih, dan selimut bagi penyintas bencana alam di Indonesia.',
    imageKey: 'bencana',
    location: 'Siaga Seluruh Indonesia',
    targetAmount: 50000000,
    executionDate: '2027-03-01',
    status: 'Penggalangan Dana',
    featured: false,
  },
  {
    id: 'program-sosial-lainnya',
    title: 'Pemberdayaan Ekonomi Umat',
    category: 'lainnya',
    description:
      'Dukungan modal usaha mikro dan pendampingan keterampilan bagi keluarga binaan agar mandiri secara ekonomi.',
    imageKey: 'lainnya',
    location: 'Binaan Komunitas SOB',
    targetAmount: 20000000,
    executionDate: '2027-02-10',
    status: 'Direncanakan',
    featured: false,
  },
];

export const BANNER_SLIDES = [
  {
    title: 'Bersama Berbagi, Menebar Manfaat',
    subtitle: 'Gerakan donasi sosial transparan dari anggota untuk sesama.',
  },
  {
    title: 'Donasi Rutin Mulai Rp5.000/Bulan',
    subtitle: 'Nominal ringan dan sukarela, berdampak besar jika konsisten bersama.',
  },
  {
    title: 'Laporan Keuangan Terbuka',
    subtitle: 'Pantau seluruh pemasukan dan penyaluran terverifikasi setiap saat.',
  },
  {
    title: 'Pangan, Pendidikan & Rumah Layak',
    subtitle: 'Enam pilar program sosial yang dikelola terarah dan amanah.',
  },
  {
    title: 'Kartu Anggota Digital SOB',
    subtitle: 'Tanda keikutsertaan resmi dengan kode QR verifikasi tanpa membocorkan data pribadi.',
  },
];
