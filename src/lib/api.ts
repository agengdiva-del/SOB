import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
  increment,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AppConfig,
  AuditLog,
  Disbursement,
  Donation,
  DonationPlan,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  PlanStatus,
  ProgramCategory,
  ProgramStatus,
  PublicDonation,
  PublicStats,
  SOBMembership,
  SOBNotification,
  SOBProgram,
  SOBUser,
  UserRole,
} from './types';
import {
  BOOTSTRAP_SUPER_ADMIN_EMAIL,
  MIN_DONATION_AMOUNT,
  generateCardCode,
  generateIdempotencyKey,
  generateMemberNumber,
  generatePaymentRef,
  sanitizeId,
} from './format';
import { OFFICIAL_PROGRAM_TEMPLATES } from './sobData';

// ------------------------------------------------------------------
// Public Reads
// ------------------------------------------------------------------

export async function fetchPrograms(): Promise<SOBProgram[]> {
  try {
    const q = query(collection(db, 'programs'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SOBProgram, 'id'>) }))
      .sort((a, b) => Number(b.featured) - Number(a.featured));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'programs');
  }
}

export async function fetchProgramById(id: string): Promise<SOBProgram | null> {
  const safeId = sanitizeId(id);
  if (!safeId) return null;
  try {
    const snap = await getDoc(doc(db, 'programs', safeId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<SOBProgram, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `programs/${safeId}`);
  }
}

export async function fetchPublicStats(): Promise<PublicStats> {
  try {
    const snap = await getDoc(doc(db, 'stats', 'public'));
    if (!snap.exists()) {
      return {
        totalCollected: 0,
        totalDisbursed: 0,
        totalDonors: 0,
        totalBeneficiaries: 0,
        activePrograms: 0,
      };
    }
    return snap.data() as PublicStats;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'stats/public');
  }
}

export async function fetchPublicDonations(): Promise<PublicDonation[]> {
  try {
    const q = query(
      collection(db, 'public_donations'),
      orderBy('verifiedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PublicDonation, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'public_donations');
  }
}

export async function fetchDisbursements(): Promise<Disbursement[]> {
  try {
    const q = query(
      collection(db, 'disbursements'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Disbursement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'disbursements');
  }
}

export async function fetchAppConfig(): Promise<AppConfig | null> {
  try {
    const snap = await getDoc(doc(db, 'app_config', 'public'));
    if (!snap.exists()) return null;
    return snap.data() as AppConfig;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'app_config/public');
  }
}

export async function verifyMembershipCard(cardCode: string): Promise<SOBMembership | null> {
  const safe = sanitizeId(cardCode);
  if (!safe || safe.length < 6) return null;
  try {
    const snap = await getDoc(doc(db, 'memberships', safe));
    if (!snap.exists()) return null;
    return snap.data() as SOBMembership;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `memberships/${safe}`);
  }
}

// ------------------------------------------------------------------
// User Profile & Registration
// ------------------------------------------------------------------

export async function fetchUserProfile(uid: string): Promise<SOBUser | null> {
  const safe = sanitizeId(uid);
  try {
    const snap = await getDoc(doc(db, 'users', safe));
    if (!snap.exists()) return null;
    return snap.data() as SOBUser;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${safe}`);
  }
}

export async function fetchUserRoleDoc(uid: string): Promise<UserRole | null> {
  const safe = sanitizeId(uid);
  try {
    const snap = await getDoc(doc(db, 'roles', safe));
    if (!snap.exists()) return null;
    return (snap.data() as { role: UserRole }).role;
  } catch {
    return null;
  }
}

export async function registerUserProfile(params: {
  uid: string;
  email: string;
  name: string;
  phone?: string;
  address?: string;
  whatsappConsent: boolean;
  privacyAccepted: boolean;
}): Promise<SOBUser> {
  if (!params.privacyAccepted) {
    throw new Error('Anda harus menyetujui Kebijakan Privasi untuk mendaftar.');
  }
  const cleanName = params.name.trim().slice(0, 100);
  if (cleanName.length < 2) {
    throw new Error('Nama lengkap minimal 2 karakter.');
  }

  const isBootstrapAdmin =
    params.email.toLowerCase() === BOOTSTRAP_SUPER_ADMIN_EMAIL.toLowerCase();
  const memberNumber = generateMemberNumber(params.uid);
  const cardCode = generateCardCode(params.uid);
  const role: UserRole = isBootstrapAdmin ? 'super_admin' : 'donatur';

  const userPayload = {
    uid: params.uid,
    name: cleanName,
    email: params.email.trim().slice(0, 150),
    phone: (params.phone || '').trim().slice(0, 24),
    address: (params.address || '').trim().slice(0, 300),
    role,
    memberNumber,
    cardCode,
    status: 'aktif' as const,
    whatsappConsent: params.whatsappConsent,
    privacyAccepted: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const membershipPayload = {
    userId: params.uid,
    memberNumber,
    displayName: cleanName,
    status: 'aktif' as const,
    cardCode,
    joinedAt: serverTimestamp(),
  };

  const notifRef = doc(collection(db, 'notifications'));
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', params.uid), userPayload);
    batch.set(doc(db, 'memberships', cardCode), membershipPayload);
    batch.set(notifRef, {
      userId: params.uid,
      title: 'Selamat Datang di SOB',
      message: `Akun dan Kartu Anggota Digital ${memberNumber} Anda telah aktif.`,
      type: 'pengumuman' as NotificationType,
      isRead: false,
      relatedId: memberNumber,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { ...userPayload, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function updateOwnProfile(
  uid: string,
  cardCode: string,
  updates: {
    name: string;
    phone: string;
    address: string;
    whatsappConsent: boolean;
  }
): Promise<void> {
  const cleanName = updates.name.trim().slice(0, 100);
  if (cleanName.length < 2) {
    throw new Error('Nama lengkap minimal 2 karakter.');
  }
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      name: cleanName,
      phone: updates.phone.trim().slice(0, 24),
      address: updates.address.trim().slice(0, 300),
      whatsappConsent: updates.whatsappConsent,
      updatedAt: serverTimestamp(),
    });
    if (cardCode) {
      batch.update(doc(db, 'memberships', sanitizeId(cardCode)), {
        displayName: cleanName,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// ------------------------------------------------------------------
// Donor: Donations & Recurring Plans
// ------------------------------------------------------------------

export async function createDonationTransaction(params: {
  user: SOBUser;
  program: SOBProgram;
  planId?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  isAnonymous: boolean;
  notes?: string;
}): Promise<Donation> {
  const safeAmount = Math.round(Number(params.amount));
  if (!Number.isFinite(safeAmount) || safeAmount < MIN_DONATION_AMOUNT) {
    throw new Error(`Nominal donasi minimal adalah Rp${MIN_DONATION_AMOUNT.toLocaleString('id-ID')}.`);
  }

  const ref = doc(collection(db, 'donations'));
  const paymentReference = generatePaymentRef();
  const idempotencyKey = generateIdempotencyKey(params.user.uid, params.program.id);
  const payload = {
    userId: params.user.uid,
    donorDisplayName: params.isAnonymous ? 'Hamba Allah' : params.user.name.slice(0, 100),
    isAnonymous: params.isAnonymous,
    programId: params.program.id,
    programTitle: params.program.title.slice(0, 120),
    planId: (params.planId || '').slice(0, 128),
    amount: safeAmount,
    paymentMethod: params.paymentMethod,
    paymentStatus: 'menunggu_pembayaran' as PaymentStatus,
    paymentReference,
    idempotencyKey,
    provider: 'Siap Konfigurasi Payment Gateway',
    notes: (params.notes || '').trim().slice(0, 300),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(ref, payload);
    const notifRef = doc(collection(db, 'notifications'));
    batch.set(notifRef, {
      userId: params.user.uid,
      title: 'Menunggu Pembayaran Donasi',
      message: `Transaksi ${paymentReference} untuk ${params.program.title} sebesar Rp${safeAmount.toLocaleString('id-ID')} sedang menunggu konfirmasi pembayaran.`,
      type: 'pembayaran' as NotificationType,
      isRead: false,
      relatedId: ref.id,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { id: ref.id, ...payload, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'donations');
  }
}

export async function cancelOwnDonation(donationId: string): Promise<void> {
  const safeId = sanitizeId(donationId);
  try {
    await updateDoc(doc(db, 'donations', safeId), {
      paymentStatus: 'dibatalkan' as PaymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `donations/${safeId}`);
  }
}

export async function fetchUserDonations(uid: string): Promise<Donation[]> {
  try {
    const q = query(
      collection(db, 'donations'),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Donation, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donations');
  }
}

export async function createDonationPlan(params: {
  userId: string;
  programId: string;
  programTitle: string;
  amount: number;
  reminderDay: number;
  paymentMethod: PaymentMethod;
  planType: 'pengingat' | 'otomatis_disetujui';
  autoDebitConsent: boolean;
}): Promise<DonationPlan> {
  const safeAmount = Math.round(Number(params.amount));
  if (!Number.isFinite(safeAmount) || safeAmount < MIN_DONATION_AMOUNT) {
    throw new Error(`Minimal donasi rutin adalah Rp${MIN_DONATION_AMOUNT.toLocaleString('id-ID')} per bulan.`);
  }
  const safeDay = Math.min(28, Math.max(1, Math.round(params.reminderDay)));
  if (params.planType === 'otomatis_disetujui' && !params.autoDebitConsent) {
    throw new Error('Pembayaran berulang otomatis memerlukan persetujuan eksplisit.');
  }

  const ref = doc(collection(db, 'donation_plans'));
  const payload = {
    userId: params.userId,
    programId: params.programId,
    programTitle: params.programTitle.slice(0, 120),
    amount: safeAmount,
    reminderDay: safeDay,
    paymentMethod: params.paymentMethod,
    planType: params.planType,
    autoDebitConsent: params.autoDebitConsent,
    status: 'aktif' as PlanStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(ref, payload);
    const notifRef = doc(collection(db, 'notifications'));
    batch.set(notifRef, {
      userId: params.userId,
      title: 'Donasi Rutin Diaktifkan',
      message: `Jadwal donasi rutin Rp${safeAmount.toLocaleString('id-ID')}/bulan setiap tanggal ${safeDay} berhasil disimpan.`,
      type: 'pengingat' as NotificationType,
      isRead: false,
      relatedId: ref.id,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { id: ref.id, ...payload, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'donation_plans');
  }
}

export async function updateDonationPlan(
  planId: string,
  updates: {
    amount?: number;
    reminderDay?: number;
    paymentMethod?: PaymentMethod;
    status?: PlanStatus;
  }
): Promise<void> {
  const safeId = sanitizeId(planId);
  const body: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.amount !== undefined) {
    const safeAmount = Math.round(Number(updates.amount));
    if (!Number.isFinite(safeAmount) || safeAmount < MIN_DONATION_AMOUNT) {
      throw new Error(`Minimal donasi rutin adalah Rp${MIN_DONATION_AMOUNT.toLocaleString('id-ID')}.`);
    }
    body.amount = safeAmount;
  }
  if (updates.reminderDay !== undefined) {
    body.reminderDay = Math.min(28, Math.max(1, Math.round(updates.reminderDay)));
  }
  if (updates.paymentMethod) {
    body.paymentMethod = updates.paymentMethod;
  }
  if (updates.status) {
    body.status = updates.status;
  }
  try {
    await updateDoc(doc(db, 'donation_plans', safeId), body);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `donation_plans/${safeId}`);
  }
}

export async function fetchUserPlans(uid: string): Promise<DonationPlan[]> {
  try {
    const q = query(
      collection(db, 'donation_plans'),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<DonationPlan, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donation_plans');
  }
}

// ------------------------------------------------------------------
// Notifications
// ------------------------------------------------------------------

export async function fetchUserNotifications(uid: string): Promise<SOBNotification[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SOBNotification, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const safeId = sanitizeId(id);
  try {
    await updateDoc(doc(db, 'notifications', safeId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${safeId}`);
  }
}

export async function deleteNotificationItem(id: string): Promise<void> {
  const safeId = sanitizeId(id);
  try {
    await deleteDoc(doc(db, 'notifications', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${safeId}`);
  }
}

export function getCurrentMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}_${m}`;
}

export function getCurrentMonthLabel(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
}

export function getMonthlyObligationNotifId(uid: string, date: Date = new Date()): string {
  const safeUid = sanitizeId(uid).slice(0, 24);
  return `kewajiban_${safeUid}_${getCurrentMonthKey(date)}`;
}

export function hasPaidMonthlyObligation(
  donations: Donation[],
  date: Date = new Date()
): 'lunas' | 'menunggu' | 'belum' {
  const y = date.getFullYear();
  const m = date.getMonth();
  const thisMonth = donations.filter((d) => {
    const dt = d.createdAt?.toDate ? d.createdAt.toDate() : null;
    return dt && dt.getFullYear() === y && dt.getMonth() === m;
  });
  const verifiedTotal = thisMonth
    .filter((d) => d.paymentStatus === 'diverifikasi')
    .reduce((acc, d) => acc + d.amount, 0);
  if (verifiedTotal >= MIN_DONATION_AMOUNT) return 'lunas';

  const pendingTotal = thisMonth
    .filter((d) => d.paymentStatus === 'menunggu_pembayaran')
    .reduce((acc, d) => acc + d.amount, 0);
  if (pendingTotal >= MIN_DONATION_AMOUNT) return 'menunggu';

  return 'belum';
}

export async function ensureMonthlyObligationNotification(params: {
  uid: string;
  existingNotifications: SOBNotification[];
  donations: Donation[];
  plans: DonationPlan[];
}): Promise<SOBNotification | null> {
  const now = new Date();
  const status = hasPaidMonthlyObligation(params.donations, now);
  if (status === 'lunas') return null;

  const notifId = getMonthlyObligationNotifId(params.uid, now);
  if (params.existingNotifications.some((n) => n.id === notifId)) {
    return null;
  }

  const activePlan = params.plans.find((p) => p.status === 'aktif' || p.status === 'terlambat');
  const amount = activePlan ? Math.max(MIN_DONATION_AMOUNT, activePlan.amount) : MIN_DONATION_AMOUNT;
  const monthLabel = getCurrentMonthLabel(now);
  const dueText = activePlan
    ? `sesuai jadwal tanggal ${activePlan.reminderDay}`
    : `minimal Rp${MIN_DONATION_AMOUNT.toLocaleString('id-ID')} setiap bulan`;

  const payload = {
    userId: params.uid,
    title: `Kewajiban Donasi ${monthLabel}`,
    message:
      status === 'menunggu'
        ? `Pembayaran donasi bulan ${monthLabel} sedang menunggu verifikasi pengurus. Terima kasih telah menunaikan amanah Rp${amount.toLocaleString('id-ID')}.`
        : `Pengingat bulanan: silakan tunaikan donasi rutin bulan ${monthLabel} sebesar Rp${amount.toLocaleString('id-ID')} (${dueText}).`,
    type: 'pengingat' as NotificationType,
    isRead: false,
    relatedId: activePlan ? activePlan.id : 'kewajiban_5000',
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'notifications', notifId), payload);
    return { id: notifId, ...payload, createdAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notifId}`);
  }
}

export async function sendMonthlyRemindersToMembers(
  actor: SOBUser,
  members: SOBUser[],
  existingLogs: AuditLog[] = []
): Promise<number> {
  const now = new Date();
  const monthKey = getCurrentMonthKey(now);
  const monthLabel = getCurrentMonthLabel(now);
  const alreadySent = existingLogs.some(
    (l) => l.action === 'KIRIM_PENGINGAT_BULANAN' && l.entityId === monthKey
  );
  if (alreadySent) {
    throw new Error(`Pengingat kewajiban donasi bulan ${monthLabel} sudah pernah dikirim bulan ini.`);
  }

  const activeMembers = members.filter((m) => m.status === 'aktif');
  if (activeMembers.length === 0) return 0;

  const batch = writeBatch(db);
  for (const member of activeMembers) {
    const safeUid = sanitizeId(member.uid).slice(0, 24);
    const notifId = `pengingat_admin_${safeUid}_${monthKey}`;
    batch.set(doc(db, 'notifications', notifId), {
      userId: member.uid,
      title: `Kewajiban Donasi ${monthLabel}`,
      message: `Pengingat resmi SOB: mari tunaikan donasi rutin bulan ${monthLabel} minimal Rp${MIN_DONATION_AMOUNT.toLocaleString('id-ID')}. Abaikan bila sudah membayar.`,
      type: 'pengingat' as NotificationType,
      isRead: false,
      relatedId: 'kewajiban_5000',
      createdAt: serverTimestamp(),
    });
  }

  batch.set(doc(collection(db, 'audit_logs')), {
    actorId: actor.uid,
    actorName: actor.name,
    action: 'KIRIM_PENGINGAT_BULANAN',
    entityType: 'notifications',
    entityId: monthKey,
    summary: `Mengirim pengingat kewajiban donasi Rp5.000 bulan ${monthLabel} ke ${activeMembers.length} anggota aktif.`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return activeMembers.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'notifications');
  }
}

// ------------------------------------------------------------------
// Admin, Bendahara & Relawan Operations
// ------------------------------------------------------------------

export async function initializeOfficialPrograms(actor: SOBUser): Promise<number> {
  const existingPrograms = await fetchPrograms();
  const existingIds = new Set(existingPrograms.map((p) => p.id));
  const missing = OFFICIAL_PROGRAM_TEMPLATES.filter((t) => !existingIds.has(t.id));

  const batch = writeBatch(db);
  for (const tpl of missing) {
    batch.set(doc(db, 'programs', tpl.id), {
      title: tpl.title,
      category: tpl.category,
      description: tpl.description,
      imageKey: tpl.imageKey,
      location: tpl.location,
      targetAmount: tpl.targetAmount,
      collectedAmount: 0,
      disbursedAmount: 0,
      beneficiariesCount: 0,
      executionDate: tpl.executionDate,
      status: tpl.status,
      featured: tpl.featured,
      documentationNote: '',
      createdBy: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const totalActive =
    existingPrograms.filter((p) => p.status !== 'Dibatalkan' && p.status !== 'Selesai').length +
    missing.filter((p) => p.status !== 'Dibatalkan' && p.status !== 'Selesai').length;

  const statsSnap = await getDoc(doc(db, 'stats', 'public'));
  if (!statsSnap.exists()) {
    batch.set(doc(db, 'stats', 'public'), {
      totalCollected: 0,
      totalDisbursed: 0,
      totalDonors: 0,
      totalBeneficiaries: 0,
      activePrograms: totalActive,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(doc(db, 'stats', 'public'), {
      activePrograms: totalActive,
      updatedAt: serverTimestamp(),
    });
  }

  const configSnap = await getDoc(doc(db, 'app_config', 'public'));
  if (!configSnap.exists()) {
    batch.set(doc(db, 'app_config', 'public'), {
      gatewayMode: 'belum_dikonfigurasi',
      gatewayName: 'Belum Dikonfigurasi',
      qrisEnabled: true,
      vaEnabled: true,
      ewalletEnabled: true,
      bankTransferEnabled: true,
      bankInfo: 'Masukkan nomor rekening resmi organisasi melalui Pengaturan Super Admin.',
      orgPhone: '',
      orgEmail: actor.email,
      orgAddress: 'Indonesia',
      updatedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
  }

  const logRef = doc(collection(db, 'audit_logs'));
  batch.set(logRef, {
    actorId: actor.uid,
    actorName: actor.name,
    action: 'INISIALISASI_PROGRAM',
    entityType: 'programs',
    entityId: 'official_templates',
    summary: `Memuat ${missing.length} template program resmi SOB (saldo awal Rp 0).`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'programs');
  }
}

export async function createProgramByAdmin(
  actor: SOBUser,
  data: {
    title: string;
    category: ProgramCategory;
    description: string;
    location: string;
    targetAmount: number;
    executionDate: string;
    status: ProgramStatus;
    featured: boolean;
  }
): Promise<string> {
  const ref = doc(collection(db, 'programs'));
  const batch = writeBatch(db);
  batch.set(ref, {
    title: data.title.trim().slice(0, 120),
    category: data.category,
    description: data.description.trim().slice(0, 2000),
    imageKey: data.category,
    location: data.location.trim().slice(0, 160),
    targetAmount: Math.max(0, Math.round(data.targetAmount)),
    collectedAmount: 0,
    disbursedAmount: 0,
    beneficiariesCount: 0,
    executionDate: data.executionDate.slice(0, 32),
    status: data.status,
    featured: data.featured,
    documentationNote: '',
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (data.status !== 'Dibatalkan' && data.status !== 'Selesai') {
    batch.set(
      doc(db, 'stats', 'public'),
      { activePrograms: increment(1), updatedAt: serverTimestamp() },
      { merge: true }
    );
  }

  batch.set(doc(collection(db, 'audit_logs')), {
    actorId: actor.uid,
    actorName: actor.name,
    action: 'TAMBAH_PROGRAM',
    entityType: 'program',
    entityId: ref.id,
    summary: `Membuat program "${data.title.trim()}" dengan target Rp${Math.round(data.targetAmount).toLocaleString('id-ID')}.`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'programs');
  }
}

export async function updateProgramDocumentation(
  actor: SOBUser,
  programId: string,
  documentationNote: string
): Promise<void> {
  const safeId = sanitizeId(programId);
  const batch = writeBatch(db);
  batch.update(doc(db, 'programs', safeId), {
    documentationNote: documentationNote.trim().slice(0, 1000),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, 'audit_logs')), {
    actorId: actor.uid,
    actorName: actor.name,
    action: 'UPDATE_DOKUMENTASI',
    entityType: 'program',
    entityId: safeId,
    summary: `Memperbarui catatan dokumentasi kegiatan program.`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `programs/${safeId}`);
  }
}

export async function updateProgramStatus(
  actor: SOBUser,
  program: SOBProgram,
  status: ProgramStatus
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'programs', program.id), {
    status,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, 'audit_logs')), {
    actorId: actor.uid,
    actorName: actor.name,
    action: 'UBAH_STATUS_PROGRAM',
    entityType: 'program',
    entityId: program.id,
    summary: `Mengubah status "${program.title}" menjadi ${status}.`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `programs/${program.id}`);
  }
}

export async function fetchAllDonationsAdmin(): Promise<Donation[]> {
  try {
    const q = query(collection(db, 'donations'), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Donation, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donations');
  }
}

export async function fetchAllPlansAdmin(): Promise<DonationPlan[]> {
  try {
    const q = query(collection(db, 'donation_plans'), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<DonationPlan, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donation_plans');
  }
}

export async function fetchAllUsersAdmin(): Promise<SOBUser[]> {
  try {
    const q = query(collection(db, 'users'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SOBUser);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  try {
    const q = query(
      collection(db, 'audit_logs'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'audit_logs');
  }
}

export async function verifyDonationPayment(
  actor: SOBUser,
  donation: Donation,
  newStatus: 'diverifikasi' | 'gagal' | 'dikembalikan',
  note: string
): Promise<void> {
  if (donation.paymentStatus === newStatus) return;

  const batch = writeBatch(db);
  batch.update(doc(db, 'donations', donation.id), {
    paymentStatus: newStatus,
    verifiedBy: actor.uid,
    notes: note.trim().slice(0, 300),
    updatedAt: serverTimestamp(),
  });

  if (newStatus === 'diverifikasi' && donation.paymentStatus !== 'diverifikasi') {
    batch.set(doc(db, 'public_donations', donation.id), {
      donorLabel: donation.isAnonymous ? 'Hamba Allah' : donation.donorDisplayName,
      programId: donation.programId,
      programTitle: donation.programTitle,
      amount: donation.amount,
      paymentMethod: donation.paymentMethod,
      verifiedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'programs', donation.programId), {
      collectedAmount: increment(donation.amount),
      updatedAt: serverTimestamp(),
    });
    const statsRef = doc(db, 'stats', 'public');
    const statsSnap = await getDoc(statsRef);
    if (statsSnap.exists()) {
      batch.update(statsRef, {
        totalCollected: increment(donation.amount),
        totalDonors: increment(1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(statsRef, {
        totalCollected: donation.amount,
        totalDisbursed: 0,
        totalDonors: 1,
        totalBeneficiaries: 0,
        activePrograms: 1,
        updatedAt: serverTimestamp(),
      });
    }
    if (donation.planId) {
      batch.update(doc(db, 'donation_plans', donation.planId), {
        status: 'sudah_dibayar' as PlanStatus,
        updatedAt: serverTimestamp(),
      });
    }
  }

  batch.set(doc(collection(db, 'notifications')), {
    userId: donation.userId,
    title:
      newStatus === 'diverifikasi'
        ? 'Donasi Berhasil Diverifikasi'
        : newStatus === 'gagal'
        ? 'Pembayaran Donasi Gagal'
        : 'Donasi Dikembalikan',
    message: `Transaksi ${donation.paymentReference} sebesar Rp${donation.amount.toLocaleString('id-ID')} berstatus: ${newStatus}.`,
    type: 'pembayaran' as NotificationType,
    isRead: false,
    relatedId: donation.id,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(collection(db, 'audit_logs')), {
    actorId: actor.uid,
    actorName: actor.name,
    action: `DONASI_${newStatus.toUpperCase()}`,
    entityType: 'donation',
    entityId: donation.id,
    summary: `Status transaksi ${donation.paymentReference} (Rp${donation.amount.toLocaleString('id-ID')}) diubah menjadi ${newStatus}.`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `donations/${donation.id}`);
  }
}

export async function recordDisbursement(
  actor: SOBUser,
  program: SOBProgram,
  data: {
    amount: number;
    beneficiariesCount: number;
    description: string;
    recipientCategory: string;
    receiptNote: string;
  }
): Promise<string> {
  const safeAmount = Math.round(Number(data.amount));
  const safeBeneficiaries = Math.max(0, Math.round(Number(data.beneficiariesCount)));
  if (!Number.isFinite(safeAmount) || safeAmount < 1) {
    throw new Error('Nominal penyaluran harus lebih besar dari Rp 0.');
  }

  const ref = doc(collection(db, 'disbursements'));
  const batch = writeBatch(db);
  batch.set(ref, {
    programId: program.id,
    programTitle: program.title,
    amount: safeAmount,
    beneficiariesCount: safeBeneficiaries,
    description: data.description.trim().slice(0, 500),
    recipientCategory: data.recipientCategory.trim().slice(0, 100),
    approvedBy: actor.uid,
    approvedByName: actor.name.slice(0, 100),
    receiptNote: data.receiptNote.trim().slice(0, 200),
    createdAt: serverTimestamp(),
  });

  batch.update(doc(db, 'programs', program.id), {
    disbursedAmount: increment(safeAmount),
    beneficiariesCount: increment(safeBeneficiaries),
    updatedAt: serverTimestamp(),
  });

  const statsRef = doc(db, 'stats', 'public');
  const statsSnap = await getDoc(statsRef);
  if (statsSnap.exists()) {
    batch.update(statsRef, {
      totalDisbursed: increment(safeAmount),
      totalBeneficiaries: increment(safeBeneficiaries),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(statsRef, {
      totalCollected: 0,
      totalDisbursed: safeAmount,
      totalDonors: 0,
      totalBeneficiaries: safeBeneficiaries,
      activePrograms: 1,
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(collection(db, 'audit_logs')), {
    actorId: actor.uid,
    actorName: actor.name,
    action: 'CATAT_PENYALURAN',
    entityType: 'disbursement',
    entityId: ref.id,
    summary: `Penyaluran Rp${safeAmount.toLocaleString('id-ID')} untuk ${program.title} (${safeBeneficiaries} penerima manfaat).`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'disbursements');
  }
}

export async function updateMemberRoleAndStatus(
  actor: SOBUser,
  target: SOBUser,
  newRole: UserRole,
  newStatus: 'aktif' | 'nonaktif'
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', target.uid), {
    role: newRole,
    status: newStatus,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'roles', target.uid), {
    userId: target.uid,
    role: newRole,
    assignedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
  if (target.cardCode) {
    batch.update(doc(db, 'memberships', sanitizeId(target.cardCode)), {
      status: newStatus,
    });
  }
  batch.set(doc(collection(db, 'audit_logs')), {
    actorId: actor.uid,
    actorName: actor.name,
    action: 'UBAH_HAK_AKSES',
    entityType: 'user',
    entityId: target.uid,
    summary: `Mengubah peran ${target.name} menjadi ${newRole} (status: ${newStatus}).`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${target.uid}`);
  }
}

export async function saveAppConfig(actor: SOBUser, config: Omit<AppConfig, 'updatedBy' | 'updatedAt'>): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'app_config', 'public'), {
    ...config,
    updatedBy: actor.uid,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, 'audit_logs')), {
    actorId: actor.uid,
    actorName: actor.name,
    action: 'UBAH_KONFIGURASI',
    entityType: 'app_config',
    entityId: 'public',
    summary: `Memperbarui konfigurasi organisasi & status payment gateway (${config.gatewayMode}).`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'app_config/public');
  }
}

export async function syncMemberStatusOnly(
  actor: SOBUser,
  target: SOBUser,
  newStatus: 'aktif' | 'nonaktif'
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', target.uid), {
    status: newStatus,
    updatedAt: serverTimestamp(),
  });
  if (target.cardCode) {
    batch.update(doc(db, 'memberships', sanitizeId(target.cardCode)), {
      status: newStatus,
    });
  }
  batch.set(doc(collection(db, 'audit_logs')), {
    actorId: actor.uid,
    actorName: actor.name,
    action: 'UBAH_STATUS_ANGGOTA',
    entityType: 'user',
    entityId: target.uid,
    summary: `Mengubah status keanggotaan ${target.name} menjadi ${newStatus}.`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${target.uid}`);
  }
}

export async function setDocSafeExample(path: string, data: Record<string, unknown>) {
  return setDoc(doc(db, path), data);
}
