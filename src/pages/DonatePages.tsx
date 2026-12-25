import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  QrCode,
  ShieldCheck,
  Smartphone,
  Building2,
  AlertCircle,
  XCircle,
  Printer,
} from 'lucide-react';
import type {
  AppConfig,
  AppRoute,
  Donation,
  PaymentMethod,
  SOBProgram,
  SOBUser,
} from '../lib/types';
import {
  MIN_DONATION_AMOUNT,
  PRESET_AMOUNTS,
  PAYMENT_STATUS_META,
  formatDateTimeID,
  formatRupiah,
  parseFirestoreErrorMessage,
} from '../lib/format';
import { cancelOwnDonation, createDonationTransaction } from '../lib/api';
import { exportDonationReceiptPDF } from '../lib/exports';
import { SubPageHeader } from '../components/AppShell';
import { SOBLogoMark } from '../components/Brand';

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'QRIS', label: 'QRIS', desc: 'Scan semua aplikasi bank & e-wallet', icon: QrCode },
  { id: 'Virtual Account', label: 'Virtual Account', desc: 'BCA, Mandiri, BRI, BNI, BSI', icon: CreditCard },
  { id: 'Transfer Bank', label: 'Transfer Bank', desc: 'Transfer manual ke rekening resmi SOB', icon: Building2 },
  { id: 'E-Wallet', label: 'E-Wallet', desc: 'GoPay, OVO, DANA, ShopeePay', icon: Smartphone },
];

export interface DonationDraft {
  program: SOBProgram;
  amount: number;
  paymentMethod: PaymentMethod;
  isAnonymous: boolean;
  notes: string;
  planId?: string;
}

export const DonateNowPage: React.FC<{
  programs: SOBProgram[];
  selectedProgram: SOBProgram | null;
  profile: SOBUser | null;
  onRequireLogin: () => void;
  onProceedPayment: (draft: DonationDraft) => void;
  onBack: () => void;
}> = ({ programs, selectedProgram, profile, onRequireLogin, onProceedPayment, onBack }) => {
  const activePrograms = programs.filter((p) => p.status !== 'Dibatalkan' && p.status !== 'Selesai');
  const [programId, setProgramId] = useState(
    selectedProgram?.id || activePrograms[0]?.id || ''
  );
  const [amount, setAmount] = useState<number>(25000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const resolvedProgram = activePrograms.find((p) => p.id === programId) || activePrograms[0];
  const resolvedAmount = customAmount.trim() !== '' ? Number(customAmount.replace(/\D/g, '')) : amount;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!profile) {
      onRequireLogin();
      return;
    }
    if (!resolvedProgram) {
      setError('Belum ada program sosial aktif. Hubungi administrator SOB.');
      return;
    }
    if (!Number.isFinite(resolvedAmount) || resolvedAmount < MIN_DONATION_AMOUNT) {
      setError(`Minimal donasi adalah ${formatRupiah(MIN_DONATION_AMOUNT)}. Nominal di bawah batas ditolak.`);
      return;
    }
    onProceedPayment({
      program: resolvedProgram,
      amount: Math.round(resolvedAmount),
      paymentMethod,
      isAnonymous,
      notes,
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader
        title="Donasi Sekarang"
        subtitle="Donasi sekali bayar untuk program sosial SOB"
        onBack={onBack}
      />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5">
        {activePrograms.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center shadow-sm">
            <AlertCircle className="w-10 h-10 text-amber-600 mx-auto mb-3" />
            <h2 className="text-base font-bold text-[#0B2230]">Belum Ada Program Aktif</h2>
            <p className="text-sm text-[#52675E] mt-1">
              Administrator perlu menambahkan atau memuat program sosial terlebih dahulu sebelum transaksi donasi dapat dibuka.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Program */}
            <section className="bg-white rounded-3xl p-5 shadow-sm">
              <label className="block text-sm font-bold text-[#0B2230] mb-2">
                1. Pilih Program Sosial
              </label>
              <select
                value={resolvedProgram?.id || ''}
                onChange={(e) => setProgramId(e.target.value)}
                className="w-full rounded-2xl border border-[#D4E2DA] bg-[#F9FCFA] px-4 py-3 text-sm font-medium text-[#0B2230] focus:border-[#008A58] focus:outline-none focus:ring-2 focus:ring-[#008A58]/20"
              >
                {activePrograms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — {p.location}
                  </option>
                ))}
              </select>
            </section>

            {/* Nominal */}
            <section className="bg-white rounded-3xl p-5 shadow-sm">
              <label className="block text-sm font-bold text-[#0B2230] mb-3">
                2. Pilih Nominal Donasi (Minimal Rp 5.000)
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {PRESET_AMOUNTS.map((val) => {
                  const selected = customAmount.trim() === '' && amount === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setAmount(val);
                        setCustomAmount('');
                        setError('');
                      }}
                      className={`py-3 px-2 rounded-2xl border text-sm font-bold tabular-nums transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#008A58] text-white border-[#008A58] shadow-sm'
                          : 'bg-[#F9FCFA] text-[#0B2230] border-[#D4E2DA] hover:border-[#008A58]'
                      }`}
                    >
                      {formatRupiah(val)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-[#52675E] mb-1.5">
                  Atau masukkan nominal lainnya (minimal Rp 5.000)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#006B4F]">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Contoh: 75000"
                    value={customAmount}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '');
                      setCustomAmount(digits);
                      setError('');
                    }}
                    className="w-full rounded-2xl border border-[#D4E2DA] bg-[#F9FCFA] pl-11 pr-4 py-3 text-sm font-bold tabular-nums text-[#0B2230] focus:border-[#008A58] focus:outline-none focus:ring-2 focus:ring-[#008A58]/20"
                  />
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section className="bg-white rounded-3xl p-5 shadow-sm">
              <label className="block text-sm font-bold text-[#0B2230] mb-3">
                3. Pilih Metode Pembayaran
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PAYMENT_METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#EAF4EF] border-[#008A58] ring-1 ring-[#008A58]'
                          : 'bg-[#F9FCFA] border-[#D4E2DA] hover:border-[#008A58]/60'
                      }`}
                    >
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#008A58] text-white' : 'bg-white text-[#006B4F] border border-[#D4E2DA]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0B2230]">{m.label}</div>
                        <div className="text-[11.5px] text-[#52675E] truncate">{m.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Anonymity & Notes */}
            <section className="bg-white rounded-3xl p-5 shadow-sm space-y-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#008A58] rounded"
                />
                <span className="text-sm text-[#0B2230]">
                  <strong>Tampilkan sebagai Hamba Allah (Anonim)</strong>
                  <span className="block text-xs text-[#52675E] mt-0.5">
                    Identitas tetap disimpan aman untuk keperluan administrasi dan bukti transaksi Anda.
                  </span>
                </span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#52675E] mb-1.5">
                  Doa atau pesan dukungan (opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Semoga bermanfaat bagi saudara kita yang membutuhkan..."
                  className="w-full rounded-2xl border border-[#D4E2DA] bg-[#F9FCFA] px-4 py-2.5 text-sm text-[#0B2230] focus:border-[#008A58] focus:outline-none focus:ring-2 focus:ring-[#008A58]/20"
                />
              </div>
            </section>

            {error && (
              <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3.5 text-sm font-bold shadow-[0_6px_18px_rgba(0,138,88,0.28)] transition-all cursor-pointer tabular-nums"
            >
              Lanjut ke Pembayaran · {formatRupiah(Number.isFinite(resolvedAmount) ? resolvedAmount : 0)}
            </button>
          </form>
        )}
      </main>
    </div>
  );
};

export const PaymentPage: React.FC<{
  draft: DonationDraft;
  profile: SOBUser;
  appConfig: AppConfig | null;
  onCreated: (donation: Donation) => void;
  onBack: () => void;
}> = ({ draft, profile, appConfig, onCreated, onBack }) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setError('');
    setSubmitting(true);
    try {
      const created = await createDonationTransaction({
        user: profile,
        program: draft.program,
        planId: draft.planId,
        amount: draft.amount,
        paymentMethod: draft.paymentMethod,
        isAnonymous: draft.isAnonymous,
        notes: draft.notes,
      });
      onCreated(created);
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader title="Konfirmasi Pembayaran" subtitle="Periksa rincian transaksi" onBack={onBack} />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-4 flex gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <strong>Status Integrasi Payment Gateway: {appConfig?.gatewayMode === 'aktif' ? 'Aktif' : appConfig?.gatewayMode === 'sandbox' ? 'Sandbox' : 'Siap Dikonfigurasi'}.</strong>{' '}
            Aplikasi SOB tidak menyimpan PIN, OTP, CVV, atau data kartu pembayaran. Pembayaran baru berstatus <em>Diverifikasi</em> setelah ada konfirmasi resmi penyedia pembayaran atau pengurus berwenang.
          </div>
        </div>

        <section className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-[#0B2230]">Ringkasan Donasi</h2>
          <div className="divide-y divide-[#EDF3EF] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-[#52675E]">Program</span>
              <span className="font-semibold text-[#0B2230] text-right">{draft.program.title}</span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-[#52675E]">Nama di Publik</span>
              <span className="font-semibold text-[#0B2230]">
                {draft.isAnonymous ? 'Hamba Allah (Anonim)' : profile.name}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-[#52675E]">Metode</span>
              <span className="font-semibold text-[#0B2230]">{draft.paymentMethod}</span>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <span className="font-bold text-[#0B2230]">Total Pembayaran</span>
              <span className="text-lg font-extrabold text-[#006B4F] tabular-nums">
                {formatRupiah(draft.amount)}
              </span>
            </div>
          </div>
        </section>

        {appConfig?.bankInfo && (
          <section className="bg-white rounded-3xl p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[#0B2230] mb-1.5">Informasi Rekening Resmi SOB</h3>
            <p className="text-sm text-[#3F574E] whitespace-pre-line">{appConfig.bankInfo}</p>
          </section>
        )}

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        <button
          onClick={handleConfirm}
          disabled={submitting}
          className="w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3.5 text-sm font-bold shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Membuat Tagihan...' : 'Buat Transaksi Menunggu Pembayaran'}
        </button>
      </main>
    </div>
  );
};

export const PaymentStatusPage: React.FC<{
  donation: Donation;
  onUpdateLocal: (updated: Donation) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenReceipt: (donation: Donation) => void;
}> = ({ donation, onUpdateLocal, onNavigate, onOpenReceipt }) => {
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');
  const meta = PAYMENT_STATUS_META[donation.paymentStatus];

  const handleCancel = async () => {
    setCancelling(true);
    setError('');
    try {
      await cancelOwnDonation(donation.id);
      onUpdateLocal({ ...donation, paymentStatus: 'dibatalkan' });
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader
        title="Status Pembayaran"
        subtitle={donation.paymentReference}
        onBack={() => onNavigate('riwayat')}
      />

      <main className="max-w-xl mx-auto px-4 sm:px-6 pt-6 space-y-4">
        <div className="bg-white rounded-3xl p-6 shadow-sm text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4 bg-[#EAF4EF] text-[#008A58]">
            {donation.paymentStatus === 'diverifikasi' ? (
              <CheckCircle2 className="w-9 h-9" />
            ) : donation.paymentStatus === 'gagal' || donation.paymentStatus === 'dibatalkan' ? (
              <XCircle className="w-9 h-9 text-red-600" />
            ) : (
              <Clock className="w-9 h-9 text-amber-600" />
            )}
          </div>

          <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full border ${meta.colorClass}`}>
            {meta.label}
          </span>

          <h2 className="mt-3 text-xl font-extrabold text-[#0B2230] tabular-nums">
            {formatRupiah(donation.amount)}
          </h2>
          <p className="text-sm text-[#52675E] mt-1">{donation.programTitle}</p>

          <p className="mt-4 text-xs text-[#52675E] leading-relaxed bg-[#F5F7F6] rounded-2xl p-3">
            {donation.paymentStatus === 'diverifikasi'
              ? 'Terima kasih! Pembayaran Anda telah diverifikasi resmi dan masuk ke laporan keuangan transparan SOB.'
              : donation.paymentStatus === 'menunggu_pembayaran'
              ? 'Transaksi tercatat sebagai Menunggu Pembayaran. Dana baru dihitung pada laporan publik setelah diverifikasi oleh payment gateway resmi atau bendahara SOB.'
              : 'Transaksi ini tidak dihitung ke dalam total dana terkumpul program.'}
          </p>

          <div className="mt-5 text-left divide-y divide-[#EDF3EF] text-sm">
            <div className="py-2 flex justify-between">
              <span className="text-[#52675E]">Referensi</span>
              <span className="font-mono font-semibold text-[#0B2230]">{donation.paymentReference}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-[#52675E]">Metode</span>
              <span className="font-semibold text-[#0B2230]">{donation.paymentMethod}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-[#52675E]">Idempotency Key</span>
              <span className="font-mono text-xs text-[#52675E] truncate max-w-[180px]">{donation.idempotencyKey}</span>
            </div>
          </div>

          {error && (
            <div className="mt-3 rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              onClick={() => onOpenReceipt(donation)}
              className="w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3 text-sm font-bold cursor-pointer"
            >
              Lihat & Unduh Bukti Donasi
            </button>
            {donation.paymentStatus === 'menunggu_pembayaran' && (
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="w-full rounded-full border border-red-200 text-red-700 hover:bg-red-50 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {cancelling ? 'Membatalkan...' : 'Batalkan Transaksi'}
              </button>
            )}
            <button
              onClick={() => onNavigate('beranda')}
              className="w-full rounded-full border border-[#D4E2DA] text-[#006B4F] hover:bg-[#EAF4EF] py-2.5 text-sm font-semibold cursor-pointer"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export const ReceiptPage: React.FC<{
  donation: Donation;
  onBack: () => void;
}> = ({ donation, onBack }) => {
  const meta = PAYMENT_STATUS_META[donation.paymentStatus];
  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader title="Bukti Donasi" subtitle={donation.paymentReference} onBack={onBack} />
      <main className="max-w-lg mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-[#E1E9E5]">
          <div className="bg-gradient-to-r from-[#006B4F] to-[#008A58] p-5 text-white flex items-center gap-3 border-b-4 border-[#D4AF37]">
            <SOBLogoMark className="w-11 h-11 shrink-0" />
            <div>
              <div className="text-lg font-extrabold leading-tight">SOB — Soul of Brother</div>
              <div className="text-xs text-white/90">Bukti Pencatatan Donasi</div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#52675E]">Status Transaksi</span>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${meta.colorClass}`}>
                {meta.label}
              </span>
            </div>

            <div className="bg-[#F5F7F6] rounded-2xl p-4 text-center">
              <div className="text-xs text-[#52675E]">Nominal Donasi</div>
              <div className="text-2xl font-extrabold text-[#006B4F] tabular-nums mt-0.5">
                {formatRupiah(donation.amount)}
              </div>
            </div>

            <div className="divide-y divide-[#EDF3EF] text-sm">
              <div className="py-2 flex justify-between gap-4">
                <span className="text-[#52675E]">Nomor Referensi</span>
                <span className="font-mono font-semibold text-[#0B2230]">{donation.paymentReference}</span>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <span className="text-[#52675E]">Tanggal</span>
                <span className="text-[#0B2230]">{formatDateTimeID(donation.createdAt)}</span>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <span className="text-[#52675E]">Program</span>
                <span className="font-semibold text-[#0B2230] text-right">{donation.programTitle}</span>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <span className="text-[#52675E]">Nama Publik</span>
                <span className="text-[#0B2230]">
                  {donation.isAnonymous ? 'Hamba Allah (Anonim)' : donation.donorDisplayName}
                </span>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <span className="text-[#52675E]">Metode</span>
                <span className="text-[#0B2230]">{donation.paymentMethod}</span>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <span className="text-[#52675E]">Penyedia</span>
                <span className="text-[#0B2230] text-right">{donation.provider}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 print:hidden">
              <button
                onClick={() => exportDonationReceiptPDF(donation)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-2.5 text-sm font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Unduh PDF
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D4E2DA] text-[#006B4F] hover:bg-[#EAF4EF] py-2.5 text-sm font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
