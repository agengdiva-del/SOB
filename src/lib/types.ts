import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'donatur' | 'relawan' | 'bendahara' | 'admin' | 'super_admin';

export type ProgramCategory =
  | 'pangan'
  | 'pendidikan'
  | 'rumah'
  | 'kesehatan'
  | 'bencana'
  | 'lainnya';

export type ProgramStatus =
  | 'Direncanakan'
  | 'Penggalangan Dana'
  | 'Pelaksanaan'
  | 'Selesai'
  | 'Dibatalkan';

export type PaymentMethod = 'QRIS' | 'Virtual Account' | 'Transfer Bank' | 'E-Wallet';

export type PlanStatus =
  | 'aktif'
  | 'menunggu_pembayaran'
  | 'sudah_dibayar'
  | 'terlambat'
  | 'dijeda'
  | 'dihentikan';

export type PaymentStatus =
  | 'menunggu_pembayaran'
  | 'diverifikasi'
  | 'gagal'
  | 'dibatalkan'
  | 'dikembalikan';

export type NotificationType =
  | 'pengingat'
  | 'pembayaran'
  | 'program'
  | 'laporan'
  | 'pengumuman';

export interface SOBUser {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: UserRole;
  memberNumber: string;
  cardCode: string;
  status: 'aktif' | 'nonaktif';
  whatsappConsent?: boolean;
  privacyAccepted: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SOBMembership {
  userId: string;
  memberNumber: string;
  displayName: string;
  status: 'aktif' | 'nonaktif';
  cardCode: string;
  joinedAt?: Timestamp | null;
}

export interface SOBProgram {
  id: string;
  title: string;
  category: ProgramCategory;
  description: string;
  imageKey: ProgramCategory;
  location: string;
  targetAmount: number;
  collectedAmount: number;
  disbursedAmount: number;
  beneficiariesCount: number;
  executionDate?: string;
  status: ProgramStatus;
  featured: boolean;
  documentationNote?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DonationPlan {
  id: string;
  userId: string;
  programId: string;
  programTitle: string;
  amount: number;
  reminderDay: number;
  paymentMethod: PaymentMethod;
  planType: 'pengingat' | 'otomatis_disetujui';
  autoDebitConsent: boolean;
  status: PlanStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Donation {
  id: string;
  userId: string;
  donorDisplayName: string;
  isAnonymous: boolean;
  programId: string;
  programTitle: string;
  planId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  idempotencyKey: string;
  provider: string;
  notes?: string;
  verifiedBy?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PublicDonation {
  id: string;
  donorLabel: string;
  programId: string;
  programTitle: string;
  amount: number;
  paymentMethod: string;
  verifiedAt?: Timestamp | null;
}

export interface Disbursement {
  id: string;
  programId: string;
  programTitle: string;
  amount: number;
  beneficiariesCount: number;
  description: string;
  recipientCategory: string;
  approvedBy: string;
  approvedByName: string;
  receiptNote?: string;
  createdAt?: Timestamp | null;
}

export interface SOBNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  relatedId?: string;
  createdAt?: Timestamp | null;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt?: Timestamp | null;
}

export interface PublicStats {
  totalCollected: number;
  totalDisbursed: number;
  totalDonors: number;
  totalBeneficiaries: number;
  activePrograms: number;
  updatedAt?: Timestamp | null;
}

export interface AppConfig {
  gatewayMode: 'belum_dikonfigurasi' | 'sandbox' | 'aktif';
  gatewayName: string;
  qrisEnabled: boolean;
  vaEnabled: boolean;
  ewalletEnabled: boolean;
  bankTransferEnabled: boolean;
  bankInfo?: string;
  orgPhone?: string;
  orgEmail?: string;
  orgAddress?: string;
  updatedBy: string;
  updatedAt?: Timestamp | null;
}

export type AppRoute =
  | 'splash'
  | 'onboarding'
  | 'login'
  | 'register'
  | 'beranda'
  | 'donasi'
  | 'donasi-rutin'
  | 'program'
  | 'program-detail'
  | 'pembayaran'
  | 'status-pembayaran'
  | 'riwayat'
  | 'bukti-donasi'
  | 'laporan'
  | 'kartu-anggota'
  | 'notifikasi'
  | 'profil'
  | 'pengaturan'
  | 'tentang'
  | 'admin'
  | 'verifikasi-kartu';
