import React, { useEffect, useState } from 'react';
import {
  Users,
  HeartHandshake,
  Layers,
  Send,
  ShieldCheck,
  Settings2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Plus,
  Bell,
} from 'lucide-react';
import type {
  AppConfig,
  AuditLog,
  Donation,
  DonationPlan,
  ProgramCategory,
  ProgramStatus,
  PublicStats,
  SOBProgram,
  SOBUser,
  UserRole,
} from '../lib/types';
import {
  CATEGORY_LABELS,
  PAYMENT_STATUS_META,
  PLAN_STATUS_META,
  ROLE_LABELS,
  formatDateTimeID,
  formatRupiah,
  isAdminRole,
  isFinanceRole,
  parseFirestoreErrorMessage,
} from '../lib/format';
import {
  createProgramByAdmin,
  fetchAllDonationsAdmin,
  fetchAllPlansAdmin,
  fetchAllUsersAdmin,
  fetchAuditLogs,
  initializeOfficialPrograms,
  recordDisbursement,
  saveAppConfig,
  sendMonthlyRemindersToMembers,
  syncMemberStatusOnly,
  updateMemberRoleAndStatus,
  updateProgramStatus,
  verifyDonationPayment,
} from '../lib/api';
import { SubPageHeader } from '../components/AppShell';

type AdminTab = 'donasi' | 'program' | 'penyaluran' | 'anggota' | 'audit' | 'pengaturan';

export const AdminDashboardPage: React.FC<{
  profile: SOBUser;
  programs: SOBProgram[];
  stats: PublicStats;
  appConfig: AppConfig | null;
  onRefreshPublic: () => Promise<void>;
  onBack: () => void;
}> = ({ profile, programs, stats, appConfig, onRefreshPublic, onBack }) => {
  const isSuper = profile.role === 'super_admin';
  const canFinance = isFinanceRole(profile.role);
  const canAdmin = isAdminRole(profile.role);

  const [tab, setTab] = useState<AdminTab>(canFinance ? 'donasi' : 'program');
  const [donations, setDonations] = useState<Donation[]>([]);
  const [plans, setPlans] = useState<DonationPlan[]>([]);
  const [users, setUsers] = useState<SOBUser[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [memberSearch, setMemberSearch] = useState('');

  // New program form
  const [progTitle, setProgTitle] = useState('');
  const [progCat, setProgCat] = useState<ProgramCategory>('pangan');
  const [progLoc, setProgLoc] = useState('');
  const [progTarget, setProgTarget] = useState('');
  const [progDate, setProgDate] = useState('2027-02-01');
  const [progDesc, setProgDesc] = useState('');
  const [progFeatured, setProgFeatured] = useState(false);

  // Disbursement form
  const [disbProgId, setDisbProgId] = useState(programs[0]?.id || '');
  const [disbAmount, setDisbAmount] = useState('');
  const [disbBeneficiaries, setDisbBeneficiaries] = useState('');
  const [disbCategory, setDisbCategory] = useState('Penerima Manfaat');
  const [disbDesc, setDisbDesc] = useState('');
  const [disbReceipt, setDisbReceipt] = useState('');

  // Gateway & Org settings form (no secret keys!)
  const [gatewayMode, setGatewayMode] = useState<AppConfig['gatewayMode']>(
    appConfig?.gatewayMode || 'belum_dikonfigurasi'
  );
  const [gatewayName, setGatewayName] = useState(appConfig?.gatewayName || 'Belum Dikonfigurasi');
  const [bankInfo, setBankInfo] = useState(appConfig?.bankInfo || '');
  const [orgPhone, setOrgPhone] = useState(appConfig?.orgPhone || '');
  const [orgEmail, setOrgEmail] = useState(appConfig?.orgEmail || profile.email);
  const [orgAddress, setOrgAddress] = useState(appConfig?.orgAddress || 'Indonesia');

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const tasks: Promise<void>[] = [];
      if (canFinance) {
        tasks.push(fetchAllDonationsAdmin().then(setDonations));
        tasks.push(fetchAllPlansAdmin().then(setPlans));
        tasks.push(fetchAllUsersAdmin().then(setUsers));
        tasks.push(fetchAuditLogs().then(setLogs));
      }
      await Promise.all(tasks);
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [canFinance]);

  useEffect(() => {
    if (!disbProgId && programs[0]?.id) {
      setDisbProgId(programs[0].id);
    }
  }, [programs, disbProgId]);

  const flash = (msg: string) => {
    setNotice(msg);
    setError('');
  };

  const handleInitTemplates = async () => {
    try {
      const count = await initializeOfficialPrograms(profile);
      await onRefreshPublic();
      await loadAdminData();
      flash(`${count} template program resmi SOB dimuat dengan saldo awal Rp 0.`);
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    }
  };

  const handleVerify = async (d: Donation, status: 'diverifikasi' | 'gagal' | 'dikembalikan') => {
    try {
      await verifyDonationPayment(profile, d, status, `Diproses oleh ${profile.name}`);
      await onRefreshPublic();
      await loadAdminData();
      flash(`Transaksi ${d.paymentReference} berhasil diperbarui ke status ${status}.`);
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    }
  };

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createProgramByAdmin(profile, {
        title: progTitle,
        category: progCat,
        description: progDesc,
        location: progLoc,
        targetAmount: Number(progTarget.replace(/\D/g, '')) || 0,
        executionDate: progDate,
        status: 'Penggalangan Dana',
        featured: progFeatured,
      });
      setProgTitle('');
      setProgLoc('');
      setProgTarget('');
      setProgDesc('');
      await onRefreshPublic();
      await loadAdminData();
      flash('Program sosial baru berhasil ditambahkan dan dicatat di audit log.');
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    }
  };

  const handleRecordDisbursement = async (e: React.FormEvent) => {
    e.preventDefault();
    const prog = programs.find((p) => p.id === disbProgId);
    if (!prog) {
      setError('Pilih program terlebih dahulu.');
      return;
    }
    try {
      await recordDisbursement(profile, prog, {
        amount: Number(disbAmount.replace(/\D/g, '')),
        beneficiariesCount: Number(disbBeneficiaries.replace(/\D/g, '')) || 0,
        description: disbDesc,
        recipientCategory: disbCategory,
        receiptNote: disbReceipt,
      });
      setDisbAmount('');
      setDisbBeneficiaries('');
      setDisbDesc('');
      setDisbReceipt('');
      await onRefreshPublic();
      await loadAdminData();
      flash('Penyaluran bantuan berhasil dicatat dan memperbarui laporan publik.');
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveAppConfig(profile, {
        gatewayMode,
        gatewayName,
        qrisEnabled: true,
        vaEnabled: true,
        ewalletEnabled: true,
        bankTransferEnabled: true,
        bankInfo,
        orgPhone,
        orgEmail,
        orgAddress,
      });
      await onRefreshPublic();
      await loadAdminData();
      flash('Konfigurasi organisasi dan kesiapan payment gateway disimpan.');
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = memberSearch.trim().toLowerCase();
    return (
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.memberNumber.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; show: boolean }[] = [
    { id: 'donasi', label: 'Donasi', icon: HeartHandshake, show: canFinance },
    { id: 'program', label: 'Program', icon: Layers, show: true },
    { id: 'penyaluran', label: 'Penyaluran', icon: Send, show: canFinance },
    { id: 'anggota', label: 'Anggota', icon: Users, show: canFinance },
    { id: 'audit', label: 'Audit Log', icon: ShieldCheck, show: canFinance },
    { id: 'pengaturan', label: 'Sistem', icon: Settings2, show: isSuper },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader
        title="Dashboard Pengurus SOB"
        subtitle={`Peran: ${ROLE_LABELS[profile.role]}`}
        onBack={onBack}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Top metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] text-[#52675E]">Masuk Terverifikasi</div>
            <div className="text-base sm:text-lg font-extrabold text-[#006B4F] tabular-nums mt-0.5">
              {formatRupiah(stats.totalCollected)}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] text-[#52675E]">Total Tersalurkan</div>
            <div className="text-base sm:text-lg font-extrabold text-[#0B2230] tabular-nums mt-0.5">
              {formatRupiah(stats.totalDisbursed)}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] text-[#52675E]">Saldo Dana</div>
            <div className="text-base sm:text-lg font-extrabold text-[#0B2230] tabular-nums mt-0.5">
              {formatRupiah(Math.max(0, stats.totalCollected - stats.totalDisbursed))}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] text-[#52675E]">Menunggu Verifikasi</div>
            <div className="text-base sm:text-lg font-extrabold text-amber-700 tabular-nums mt-0.5">
              {donations.filter((d) => d.paymentStatus === 'menunggu_pembayaran').length}
            </div>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {tabs
            .filter((t) => t.show)
            .map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    tab === t.id
                      ? 'bg-[#006B4F] text-white'
                      : 'bg-white text-[#3F574E] border border-[#D4E2DA] hover:bg-[#EAF4EF]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
        </div>

        {notice && (
          <div className="rounded-2xl bg-[#EAF4EF] border border-[#008A58]/30 p-3 text-xs font-semibold text-[#006B4F]">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {loading && tab !== 'program' && tab !== 'pengaturan' ? (
          <div className="bg-white rounded-3xl p-8 text-center text-sm text-[#52675E]">
            Memuat data pengurus...
          </div>
        ) : null}

        {/* TAB: DONASI */}
        {tab === 'donasi' && canFinance && !loading && (
          <div className="space-y-4">
            <section className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
              <h2 className="text-sm font-extrabold text-[#0B2230]">
                Manajemen Transaksi Donasi ({donations.length})
              </h2>
              {donations.length === 0 ? (
                <p className="text-xs text-[#52675E] py-4">Belum ada transaksi donasi tercatat.</p>
              ) : (
                <div className="divide-y divide-[#EDF3EF]">
                  {donations.map((d) => {
                    const meta = PAYMENT_STATUS_META[d.paymentStatus];
                    return (
                      <div key={d.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-[#006B4F]">
                              {d.paymentReference}
                            </span>
                            <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${meta.colorClass}`}>
                              {meta.label}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-[#0B2230] mt-0.5">
                            {formatRupiah(d.amount)} · {d.programTitle}
                          </div>
                          <div className="text-xs text-[#52675E]">
                            {d.donorDisplayName} ({d.isAnonymous ? 'Anonim publik' : 'Publik'}) · {d.paymentMethod} · {formatDateTimeID(d.createdAt)}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 shrink-0">
                          {d.paymentStatus === 'menunggu_pembayaran' && (
                            <>
                              <button
                                onClick={() => handleVerify(d, 'diverifikasi')}
                                className="inline-flex items-center gap-1 rounded-full bg-[#008A58] text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Verifikasi
                              </button>
                              <button
                                onClick={() => handleVerify(d, 'gagal')}
                                className="inline-flex items-center gap-1 rounded-full border border-red-200 text-red-700 px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Gagal
                              </button>
                            </>
                          )}
                          {d.paymentStatus === 'diverifikasi' && (
                            <button
                              onClick={() => handleVerify(d, 'dikembalikan')}
                              className="inline-flex items-center gap-1 rounded-full border border-blue-200 text-blue-700 px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Refund
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-extrabold text-[#0B2230]">
                Jadwal Donasi Rutin Aktif ({plans.length})
              </h3>
              {plans.length === 0 ? (
                <p className="text-xs text-[#52675E]">Belum ada jadwal donasi rutin.</p>
              ) : (
                <div className="divide-y divide-[#EDF3EF] text-xs">
                  {plans.map((pl) => (
                    <div key={pl.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-[#0B2230]">{pl.programTitle}</div>
                        <div className="text-[#52675E]">
                          Tanggal {pl.reminderDay} · {pl.paymentMethod} · {pl.planType}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-[#006B4F] tabular-nums">{formatRupiah(pl.amount)}/bln</div>
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${PLAN_STATUS_META[pl.status].colorClass}`}>
                          {PLAN_STATUS_META[pl.status].label}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB: PROGRAM */}
        {tab === 'program' && (
          <div className="space-y-4">
            {canAdmin && (
              <section className="bg-[#EAF4EF] border border-[#008A58]/25 rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#0E241C]">
                  <strong>Inisialisasi Program Resmi SOB:</strong> Muat 6 program utama (Pangan, Pendidikan, Bedah Rumah, Kesehatan, Bencana, Pemberdayaan) dengan dana terkumpul awal Rp 0.
                </div>
                <button
                  onClick={handleInitTemplates}
                  className="shrink-0 rounded-full bg-[#006B4F] text-white px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  Muat Template Resmi
                </button>
              </section>
            )}

            {canAdmin && (
              <form onSubmit={handleCreateProgram} className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
                <h2 className="text-sm font-extrabold text-[#0B2230] flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#008A58]" />
                  Buat Program Sosial Baru
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    minLength={3}
                    placeholder="Nama program"
                    value={progTitle}
                    onChange={(e) => setProgTitle(e.target.value)}
                    className="rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
                  />
                  <select
                    value={progCat}
                    onChange={(e) => setProgCat(e.target.value as ProgramCategory)}
                    className="rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
                  >
                    {(Object.keys(CATEGORY_LABELS) as ProgramCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {CATEGORY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Lokasi pelaksanaan"
                    value={progLoc}
                    onChange={(e) => setProgLoc(e.target.value)}
                    className="rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    inputMode="numeric"
                    placeholder="Target dana (IDR)"
                    value={progTarget}
                    onChange={(e) => setProgTarget(e.target.value.replace(/\D/g, ''))}
                    className="rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm tabular-nums"
                  />
                  <input
                    type="date"
                    value={progDate}
                    onChange={(e) => setProgDate(e.target.value)}
                    className="rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
                  />
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#3F574E] px-2">
                    <input
                      type="checkbox"
                      checked={progFeatured}
                      onChange={(e) => setProgFeatured(e.target.checked)}
                      className="accent-[#008A58]"
                    />
                    Tampilkan di Beranda
                  </label>
                </div>
                <textarea
                  required
                  minLength={10}
                  rows={2}
                  placeholder="Deskripsi program sosial..."
                  value={progDesc}
                  onChange={(e) => setProgDesc(e.target.value)}
                  className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
                >
                  Simpan Program
                </button>
              </form>
            )}

            <section className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-extrabold text-[#0B2230]">
                Daftar Program ({programs.length})
              </h3>
              <div className="divide-y divide-[#EDF3EF]">
                {programs.map((p) => (
                  <div key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-sm text-[#0B2230]">{p.title}</div>
                      <div className="text-[#52675E] tabular-nums">
                        Terkumpul {formatRupiah(p.collectedAmount)} / {formatRupiah(p.targetAmount)} · Tersalurkan {formatRupiah(p.disbursedAmount)}
                      </div>
                    </div>
                    {canAdmin && (
                      <select
                        value={p.status}
                        onChange={async (e) => {
                          try {
                            await updateProgramStatus(profile, p, e.target.value as ProgramStatus);
                            await onRefreshPublic();
                            flash(`Status "${p.title}" diubah menjadi ${e.target.value}.`);
                          } catch (err) {
                            setError(parseFirestoreErrorMessage(err));
                          }
                        }}
                        className="rounded-full border border-[#D4E2DA] px-3 py-1.5 text-xs font-semibold"
                      >
                        <option value="Direncanakan">Direncanakan</option>
                        <option value="Penggalangan Dana">Penggalangan Dana</option>
                        <option value="Pelaksanaan">Pelaksanaan</option>
                        <option value="Selesai">Selesai</option>
                        <option value="Dibatalkan">Dibatalkan</option>
                      </select>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB: PENYALURAN */}
        {tab === 'penyaluran' && canFinance && (
          <form onSubmit={handleRecordDisbursement} className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-extrabold text-[#0B2230]">Catat Penyaluran Bantuan</h2>
            <p className="text-xs text-[#52675E]">
              Setiap pencatatan penyaluran akan memperbarui laporan publik dan disimpan dalam audit log kekal.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={disbProgId}
                onChange={(e) => setDisbProgId(e.target.value)}
                required
                className="rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <input
                required
                inputMode="numeric"
                placeholder="Nominal penyaluran (IDR)"
                value={disbAmount}
                onChange={(e) => setDisbAmount(e.target.value.replace(/\D/g, ''))}
                className="rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm tabular-nums"
              />
              <input
                required
                inputMode="numeric"
                placeholder="Jumlah penerima manfaat"
                value={disbBeneficiaries}
                onChange={(e) => setDisbBeneficiaries(e.target.value.replace(/\D/g, ''))}
                className="rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm tabular-nums"
              />
              <input
                required
                placeholder="Kategori penerima (mis. Yatim & Dhuafa)"
                value={disbCategory}
                onChange={(e) => setDisbCategory(e.target.value)}
                className="rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
              />
            </div>
            <textarea
              required
              minLength={5}
              rows={2}
              placeholder="Uraian penyaluran (lokasi, bentuk bantuan, dll.)"
              value={disbDesc}
              onChange={(e) => setDisbDesc(e.target.value)}
              className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="Catatan nomor kwitansi/dokumen (opsional)"
              value={disbReceipt}
              onChange={(e) => setDisbReceipt(e.target.value)}
              className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
            >
              Simpan Penyaluran
            </button>
          </form>
        )}

        {/* TAB: ANGGOTA */}
        {tab === 'anggota' && canFinance && !loading && (
          <section className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[#0B2230]">
                Manajemen Anggota ({users.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={async () => {
                    try {
                      const count = await sendMonthlyRemindersToMembers(profile, users, logs);
                      await loadAdminData();
                      flash(`Pengingat kewajiban donasi Rp 5.000 bulan ini dikirim ke ${count} anggota aktif.`);
                    } catch (err) {
                      setError(parseFirestoreErrorMessage(err));
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Kirim Pengingat Rp 5.000
                </button>
                <input
                  placeholder="Cari nama / ID anggota..."
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  className="rounded-full border border-[#D4E2DA] px-4 py-1.5 text-xs"
                />
              </div>
            </div>
            <div className="divide-y divide-[#EDF3EF]">
              {filteredUsers.map((u) => (
                <div key={u.uid} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-sm text-[#0B2230]">{u.name}</div>
                    <div className="text-[#52675E] font-mono">
                      {u.memberNumber} · {ROLE_LABELS[u.role]} · {u.status}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isSuper && u.uid !== profile.uid && (
                      <select
                        value={u.role}
                        onChange={async (e) => {
                          try {
                            await updateMemberRoleAndStatus(profile, u, e.target.value as UserRole, u.status);
                            await loadAdminData();
                            flash(`Hak akses ${u.name} diperbarui ke ${e.target.value}.`);
                          } catch (err) {
                            setError(parseFirestoreErrorMessage(err));
                          }
                        }}
                        className="rounded-full border border-[#D4E2DA] px-3 py-1 text-xs font-semibold"
                      >
                        <option value="donatur">Donatur</option>
                        <option value="relawan">Relawan</option>
                        <option value="bendahara">Bendahara</option>
                        <option value="admin">Admin</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                    )}
                    {canAdmin && u.uid !== profile.uid && (
                      <button
                        onClick={async () => {
                          const next = u.status === 'aktif' ? 'nonaktif' : 'aktif';
                          try {
                            await syncMemberStatusOnly(profile, u, next);
                            await loadAdminData();
                            flash(`Status anggota ${u.name} diubah menjadi ${next}.`);
                          } catch (err) {
                            setError(parseFirestoreErrorMessage(err));
                          }
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-bold border cursor-pointer ${
                          u.status === 'aktif'
                            ? 'border-red-200 text-red-700 hover:bg-red-50'
                            : 'border-[#008A58]/40 text-[#006B4F] hover:bg-[#EAF4EF]'
                        }`}
                      >
                        {u.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB: AUDIT LOG */}
        {tab === 'audit' && canFinance && !loading && (
          <section className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-extrabold text-[#0B2230]">
              Audit Log Keuangan & Aktivitas ({logs.length})
            </h2>
            {logs.length === 0 ? (
              <p className="text-xs text-[#52675E]">Belum ada catatan audit.</p>
            ) : (
              <div className="divide-y divide-[#EDF3EF] text-xs">
                {logs.map((l) => (
                  <div key={l.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#006B4F]">{l.action}</span>
                      <span className="text-[#52675E]">{formatDateTimeID(l.createdAt)}</span>
                    </div>
                    <p className="text-[#0B2230] mt-0.5">{l.summary}</p>
                    <p className="text-[#52675E] mt-0.5">Oleh: {l.actorName}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB: PENGATURAN SISTEM (SUPER ADMIN ONLY) */}
        {tab === 'pengaturan' && isSuper && (
          <form onSubmit={handleSaveConfig} className="bg-white rounded-3xl p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-extrabold text-[#0B2230]">
              Konfigurasi Organisasi & Kesiapan Payment Gateway
            </h2>
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-2xl p-3 leading-relaxed">
              Demi keamanan, <strong>secret key</strong> payment gateway (Midtrans/Xendit/dsb.) tidak boleh disimpan di kode frontend atau database publik. Gunakan panel konfigurasi server saat mengaktifkan pembayaran otomatis.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#3F574E] mb-1">Status Payment Gateway</label>
                <select
                  value={gatewayMode}
                  onChange={(e) => setGatewayMode(e.target.value as AppConfig['gatewayMode'])}
                  className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
                >
                  <option value="belum_dikonfigurasi">Belum Dikonfigurasi</option>
                  <option value="sandbox">Sandbox / Uji Coba</option>
                  <option value="aktif">Aktif (Produksi Terverifikasi)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3F574E] mb-1">Nama Penyedia</label>
                <input
                  value={gatewayName}
                  onChange={(e) => setGatewayName(e.target.value)}
                  className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3F574E] mb-1">Email Organisasi</label>
                <input
                  value={orgEmail}
                  onChange={(e) => setOrgEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3F574E] mb-1">WhatsApp Resmi</label>
                <input
                  value={orgPhone}
                  onChange={(e) => setOrgPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3F574E] mb-1">Informasi Rekening Resmi</label>
              <textarea
                rows={2}
                value={bankInfo}
                onChange={(e) => setBankInfo(e.target.value)}
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3F574E] mb-1">Alamat Sekretariat</label>
              <input
                value={orgAddress}
                onChange={(e) => setOrgAddress(e.target.value)}
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
            >
              Simpan Konfigurasi
            </button>
          </form>
        )}
      </main>
    </div>
  );
};
