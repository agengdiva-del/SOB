import React, { useState } from 'react';
import {
  CalendarSync,
  PauseCircle,
  PlayCircle,
  StopCircle,
  Pencil,
  Check,
  X,
  Info,
  CreditCard,
} from 'lucide-react';
import type {
  DonationPlan,
  PaymentMethod,
  SOBProgram,
  SOBUser,
} from '../lib/types';
import {
  MIN_DONATION_AMOUNT,
  PRESET_AMOUNTS,
  PLAN_STATUS_META,
  formatRupiah,
  parseFirestoreErrorMessage,
} from '../lib/format';
import { createDonationPlan, updateDonationPlan } from '../lib/api';
import { SubPageHeader } from '../components/AppShell';
import type { DonationDraft } from './DonatePages';

interface RecurringDonatePageProps {
  programs: SOBProgram[];
  plans: DonationPlan[];
  profile: SOBUser | null;
  onRequireLogin: () => void;
  onRefreshPlans: () => Promise<void>;
  onPayPlanNow: (draft: DonationDraft) => void;
  onBack: () => void;
}

export const RecurringDonatePage: React.FC<RecurringDonatePageProps> = ({
  programs,
  plans,
  profile,
  onRequireLogin,
  onRefreshPlans,
  onPayPlanNow,
  onBack,
}) => {
  const activePrograms = programs.filter((p) => p.status !== 'Dibatalkan' && p.status !== 'Selesai');
  const [programId, setProgramId] = useState(activePrograms[0]?.id || '');
  const [amount, setAmount] = useState<number>(5000);
  const [customAmount, setCustomAmount] = useState('');
  const [reminderDay, setReminderDay] = useState<number>(5);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [planType, setPlanType] = useState<'pengingat' | 'otomatis_disetujui'>('pengingat');
  const [autoDebitConsent, setAutoDebitConsent] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');

  const resolvedProgram = activePrograms.find((p) => p.id === programId) || activePrograms[0];
  const resolvedAmount =
    customAmount.trim() !== '' ? Number(customAmount.replace(/\D/g, '')) : amount;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!profile) {
      onRequireLogin();
      return;
    }
    if (!resolvedProgram) {
      setError('Program sosial belum tersedia. Hubungi administrator SOB.');
      return;
    }
    if (!Number.isFinite(resolvedAmount) || resolvedAmount < MIN_DONATION_AMOUNT) {
      setError(`Minimal donasi rutin adalah ${formatRupiah(MIN_DONATION_AMOUNT)} per bulan.`);
      return;
    }
    if (!agreedTerms) {
      setError('Harap setujui ketentuan donasi rutin terlebih dahulu.');
      return;
    }
    if (planType === 'otomatis_disetujui' && !autoDebitConsent) {
      setError('Pembayaran berulang otomatis memerlukan persetujuan eksplisit dari Anda.');
      return;
    }

    setSubmitting(true);
    try {
      await createDonationPlan({
        userId: profile.uid,
        programId: resolvedProgram.id,
        programTitle: resolvedProgram.title,
        amount: Math.round(resolvedAmount),
        reminderDay,
        paymentMethod,
        planType,
        autoDebitConsent: planType === 'otomatis_disetujui' ? autoDebitConsent : false,
      });
      setSuccess(
        `Jadwal donasi rutin ${formatRupiah(resolvedAmount)}/bulan berhasil dibuat (tanggal ${reminderDay}).`
      );
      setCustomAmount('');
      setAgreedTerms(false);
      await onRefreshPlans();
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (plan: DonationPlan, status: DonationPlan['status']) => {
    try {
      await updateDonationPlan(plan.id, { status });
      await onRefreshPlans();
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    }
  };

  const handleSaveEditAmount = async (plan: DonationPlan) => {
    const val = Number(editAmount.replace(/\D/g, ''));
    if (!Number.isFinite(val) || val < MIN_DONATION_AMOUNT) {
      setError(`Nominal baru minimal ${formatRupiah(MIN_DONATION_AMOUNT)}.`);
      return;
    }
    try {
      await updateDonationPlan(plan.id, { amount: Math.round(val) });
      setEditingPlanId(null);
      setError('');
      await onRefreshPlans();
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader
        title="Donasi Rutin SOB"
        subtitle="Kebaikan berkelanjutan mulai Rp 5.000/bulan"
        onBack={onBack}
      />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-6">
        {/* Highlight card */}
        <section className="rounded-3xl bg-gradient-to-br from-[#006B4F] to-[#008A58] text-white p-5 sm:p-6 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <CalendarSync className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold leading-tight">Mulai Rp 5.000 / bulan</h2>
            <p className="text-xs sm:text-sm text-white/90 mt-1 leading-relaxed">
              Sukarela tanpa batas maksimal. Anda bebas mengubah nominal, menjeda, atau menghentikan donasi kapan saja.
            </p>
          </div>
        </section>

        {/* Active plans owned by user */}
        {profile && plans.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-base font-extrabold text-[#0B2230]">Jadwal Donasi Rutin Saya</h3>
            {plans.map((plan) => {
              const meta = PLAN_STATUS_META[plan.status];
              const programObj = programs.find((p) => p.id === plan.programId) || activePrograms[0];
              const isEditing = editingPlanId === plan.id;
              return (
                <div key={plan.id} className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="font-bold text-[#0B2230] text-sm truncate">{plan.programTitle}</h4>
                      <p className="text-xs text-[#52675E] mt-0.5">
                        Pengingat tanggal {plan.reminderDay} · {plan.paymentMethod} ·{' '}
                        {plan.planType === 'otomatis_disetujui' ? 'Otomatis (disetujui)' : 'Pengingat manual'}
                      </p>
                    </div>
                    <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full border ${meta.colorClass}`}>
                      {meta.label}
                    </span>
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value.replace(/\D/g, ''))}
                        className="flex-1 rounded-xl border border-[#008A58] px-3 py-2 text-sm font-bold tabular-nums"
                        placeholder="Nominal baru min. 5000"
                      />
                      <button
                        onClick={() => handleSaveEditAmount(plan)}
                        className="p-2 rounded-xl bg-[#008A58] text-white cursor-pointer"
                        aria-label="Simpan nominal"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingPlanId(null)}
                        className="p-2 rounded-xl bg-slate-100 text-slate-600 cursor-pointer"
                        aria-label="Batal"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-xl font-extrabold text-[#006B4F] tabular-nums">
                      {formatRupiah(plan.amount)} <span className="text-xs font-medium text-[#52675E]">/ bulan</span>
                    </div>
                  )}

                  {plan.status !== 'dihentikan' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {programObj && (
                        <button
                          onClick={() =>
                            onPayPlanNow({
                              program: programObj,
                              amount: plan.amount,
                              paymentMethod: plan.paymentMethod,
                              isAnonymous: false,
                              notes: `Pembayaran Donasi Rutin (tanggal ${plan.reminderDay})`,
                              planId: plan.id,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Bayar Bulan Ini
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditingPlanId(plan.id);
                          setEditAmount(String(plan.amount));
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E2DA] text-[#006B4F] hover:bg-[#EAF4EF] px-3 py-2 text-xs font-semibold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Ubah Nominal
                      </button>
                      {plan.status === 'dijeda' ? (
                        <button
                          onClick={() => handleStatusChange(plan, 'aktif')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#008A58]/30 text-[#006B4F] hover:bg-[#EAF4EF] px-3 py-2 text-xs font-semibold cursor-pointer"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          Aktifkan
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStatusChange(plan, 'dijeda')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 text-slate-700 hover:bg-slate-50 px-3 py-2 text-xs font-semibold cursor-pointer"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                          Jeda
                        </button>
                      )}
                      <button
                        onClick={() => handleStatusChange(plan, 'dihentikan')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-200 text-red-700 hover:bg-red-50 px-3 py-2 text-xs font-semibold cursor-pointer"
                      >
                        <StopCircle className="w-3.5 h-3.5" />
                        Hentikan
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* Create new recurring plan form */}
        <form onSubmit={handleCreate} className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
          <h3 className="text-base font-extrabold text-[#0B2230]">
            Buat Jadwal Donasi Rutin Baru
          </h3>

          <div>
            <label className="block text-xs font-bold text-[#3F574E] mb-1.5">
              Pilih Program Sasaran
            </label>
            <select
              value={resolvedProgram?.id || ''}
              onChange={(e) => setProgramId(e.target.value)}
              disabled={activePrograms.length === 0}
              className="w-full rounded-2xl border border-[#D4E2DA] bg-[#F9FCFA] px-4 py-3 text-sm font-medium text-[#0B2230] focus:border-[#008A58] focus:outline-none"
            >
              {activePrograms.length === 0 ? (
                <option value="">Belum ada program aktif</option>
              ) : (
                activePrograms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#3F574E] mb-2">
              Nominal Rutin per Bulan (Minimal Rp 5.000)
            </label>
            <div className="grid grid-cols-3 gap-2">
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
                    className={`py-2.5 rounded-2xl border text-sm font-bold tabular-nums cursor-pointer ${
                      selected
                        ? 'bg-[#008A58] text-white border-[#008A58]'
                        : 'bg-[#F9FCFA] text-[#0B2230] border-[#D4E2DA] hover:border-[#008A58]'
                    }`}
                  >
                    {formatRupiah(val)}
                  </button>
                );
              })}
            </div>
            <div className="relative mt-3">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-[#006B4F]">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={customAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value.replace(/\D/g, ''));
                  setError('');
                }}
                placeholder="Nominal lainnya (min. 5000)"
                className="w-full rounded-2xl border border-[#D4E2DA] bg-[#F9FCFA] pl-11 pr-4 py-3 text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#3F574E] mb-1.5">
                Tanggal Pengingat (1–28)
              </label>
              <select
                value={reminderDay}
                onChange={(e) => setReminderDay(Number(e.target.value))}
                className="w-full rounded-2xl border border-[#D4E2DA] bg-[#F9FCFA] px-4 py-3 text-sm font-medium"
              >
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    Setiap tanggal {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3F574E] mb-1.5">
                Metode Pembayaran Pilihan
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-2xl border border-[#D4E2DA] bg-[#F9FCFA] px-4 py-3 text-sm font-medium"
              >
                <option value="QRIS">QRIS</option>
                <option value="Virtual Account">Virtual Account</option>
                <option value="Transfer Bank">Transfer Bank</option>
                <option value="E-Wallet">E-Wallet</option>
              </select>
            </div>
          </div>

          {/* Distinguish reminder vs auto-debit clearly */}
          <div className="rounded-2xl bg-[#F5F7F6] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#006B4F]">
              <Info className="w-4 h-4" />
              Mekanisme Pembayaran Rutin
            </div>
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#0B2230]">
              <input
                type="radio"
                name="planType"
                checked={planType === 'pengingat'}
                onChange={() => {
                  setPlanType('pengingat');
                  setAutoDebitConsent(false);
                }}
                className="mt-0.5 accent-[#008A58]"
              />
              <span>
                <strong>Berbasis Pengingat (Disarankan)</strong> — Anda menerima pengingat setiap bulan dan melakukan pembayaran sendiri.
              </span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#0B2230]">
              <input
                type="radio"
                name="planType"
                checked={planType === 'otomatis_disetujui'}
                onChange={() => setPlanType('otomatis_disetujui')}
                className="mt-0.5 accent-[#008A58]"
              />
              <span>
                <strong>Siap Pembayaran Otomatis (Menunggu Penyedia Resmi)</strong> — Aktif hanya bila penyedia pembayaran mendukung auto-debit dan dengan persetujuan eksplisit.
              </span>
            </label>

            {planType === 'otomatis_disetujui' && (
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#006B4F] bg-[#EAF4EF] rounded-xl p-3">
                <input
                  type="checkbox"
                  checked={autoDebitConsent}
                  onChange={(e) => setAutoDebitConsent(e.target.checked)}
                  className="mt-0.5 accent-[#008A58]"
                />
                <span>
                  Saya memberikan persetujuan jelas untuk aktivasi pembayaran berulang otomatis hanya setelah integrasi payment gateway resmi aktif.
                </span>
              </label>
            )}
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#3F574E]">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="mt-0.5 accent-[#008A58]"
            />
            <span>
              Saya menyetujui bahwa donasi rutin bersifat sukarela, minimal Rp 5.000/bulan, dan status pembayaran baru sah setelah konfirmasi resmi.
            </span>
          </label>

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-2xl bg-[#EAF4EF] border border-[#008A58]/30 p-3 text-xs font-medium text-[#006B4F]">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3.5 text-sm font-bold shadow-sm transition-colors disabled:opacity-60 cursor-pointer tabular-nums"
          >
            {submitting
              ? 'Menyimpan Jadwal...'
              : profile
              ? `Aktifkan Donasi Rutin · ${formatRupiah(Number.isFinite(resolvedAmount) ? resolvedAmount : 0)}/bln`
              : 'Masuk untuk Mendaftar Donasi Rutin'}
          </button>
        </form>
      </main>
    </div>
  );
};
