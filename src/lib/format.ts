import type { Timestamp } from 'firebase/firestore';
import type { PaymentStatus, PlanStatus, ProgramCategory, UserRole } from './types';

export const MIN_DONATION_AMOUNT = 5000;
export const PRESET_AMOUNTS = [5000, 10000, 20000, 25000, 50000, 100000];
export const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'aluncell@gmail.com';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(safe)
    .replace(/\u00a0/g, ' ');
}

export function formatNumberID(num: number): string {
  const safe = Number.isFinite(num) ? Math.round(num) : 0;
  return new Intl.NumberFormat('id-ID').format(safe);
}

export function formatDateID(value?: Timestamp | Date | string | null): string {
  if (!value) return '-';
  let date: Date;
  if (typeof value === 'string') {
    date = new Date(value);
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value.toDate === 'function') {
    date = value.toDate();
  } else {
    return '-';
  }
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeID(value?: Timestamp | Date | string | null): string {
  if (!value) return '-';
  let date: Date;
  if (typeof value === 'string') {
    date = new Date(value);
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value.toDate === 'function') {
    date = value.toDate();
  } else {
    return '-';
  }
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function calcProgressPercent(collected: number, target: number): number {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.round((Math.max(0, collected) / target) * 100));
}

export function generateMemberNumber(uid: string): string {
  const year = new Date().getFullYear();
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = clean.slice(0, 6).padEnd(6, '0');
  return `SOB-${year}-${suffix}`;
}

export function generateCardCode(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '');
  const rand = Math.random().toString(36).slice(2, 8);
  return `card_${clean.slice(0, 10)}_${rand}`;
}

export function generatePaymentRef(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `SOB${y}${m}${d}-${rand}`;
}

export function generateIdempotencyKey(uid: string, programId: string): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  const u = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
  const p = programId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
  return `idem_${u}_${p}_${stamp}_${rand}`;
}

export const CATEGORY_LABELS: Record<ProgramCategory, string> = {
  pangan: 'Pangan untuk Sesama',
  pendidikan: 'Pendidikan Yatim & Dhuafa',
  rumah: 'Bedah Rumah Tidak Layak',
  kesehatan: 'Bantuan Kesehatan',
  bencana: 'Bantuan Bencana',
  lainnya: 'Program Sosial Lainnya',
};

export const PROGRAM_IMAGES: Partial<Record<ProgramCategory, string>> = {
  pangan: '/assets/images/prog_pangan.jpg',
  pendidikan: '/assets/images/prog_pendidikan.jpg',
  rumah: '/assets/images/prog_bedah_rumah.jpg',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Administrator',
  bendahara: 'Bendahara',
  relawan: 'Relawan',
  donatur: 'Donatur & Anggota',
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; colorClass: string }
> = {
  menunggu_pembayaran: {
    label: 'Menunggu Pembayaran',
    colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  diverifikasi: {
    label: 'Diverifikasi',
    colorClass: 'bg-[#EAF4EF] text-[#006B4F] border-[#008A58]/30',
  },
  gagal: {
    label: 'Gagal',
    colorClass: 'bg-red-50 text-red-700 border-red-200',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    colorClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  dikembalikan: {
    label: 'Dikembalikan',
    colorClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
};

export const PLAN_STATUS_META: Record<
  PlanStatus,
  { label: string; colorClass: string }
> = {
  aktif: {
    label: 'Aktif',
    colorClass: 'bg-[#EAF4EF] text-[#006B4F] border-[#008A58]/30',
  },
  menunggu_pembayaran: {
    label: 'Menunggu Pembayaran',
    colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  sudah_dibayar: {
    label: 'Sudah Dibayar',
    colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  terlambat: {
    label: 'Terlambat',
    colorClass: 'bg-red-50 text-red-700 border-red-200',
  },
  dijeda: {
    label: 'Dijeda',
    colorClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  dihentikan: {
    label: 'Dihentikan',
    colorClass: 'bg-zinc-100 text-zinc-600 border-zinc-200',
  },
};

export function sanitizeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function isFinanceRole(role?: UserRole): boolean {
  return role === 'super_admin' || role === 'admin' || role === 'bendahara';
}

export function isAdminRole(role?: UserRole): boolean {
  return role === 'super_admin' || role === 'admin';
}

export function isStaffRole(role?: UserRole): boolean {
  return (
    role === 'super_admin' ||
    role === 'admin' ||
    role === 'bendahara' ||
    role === 'relawan'
  );
}

export function parseFirestoreErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error?.includes('Missing or insufficient permissions')) {
        return 'Akses ditolak oleh aturan keamanan. Pastikan akun Anda memiliki izin yang sesuai.';
      }
      if (parsed.error?.includes('Quota exceeded')) {
        return 'Batas kuota harian database telah tercapai. Silakan coba kembali besok setelah pukul 00.00 Waktu Pasifik.';
      }
      return parsed.error || error.message;
    } catch {
      return error.message;
    }
  }
  return 'Terjadi kesalahan saat memproses data.';
}
