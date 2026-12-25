import React, { useEffect, useState } from 'react';
import {
  Heart,
  Calendar,
  CalendarSync,
  Layers,
  FileText,
  Users,
  ArrowRight,
  ChevronRight,
  Info,
  Coins,
  X,
  Bell,
} from 'lucide-react';
import type { AppRoute, PublicStats, SOBProgram, SOBUser } from '../lib/types';
import { BANNER_SLIDES, OFFICIAL_PROGRAM_TEMPLATES } from '../lib/sobData';
import {
  calcProgressPercent,
  formatNumberID,
  formatRupiah,
  isAdminRole,
} from '../lib/format';
import { CategoryIcon, ProgramVisual } from '../components/Brand';
import { HomeHeader } from '../components/AppShell';
import { PWAInstallButton } from '../components/PWAComponents';

interface HomePageProps {
  programs: SOBProgram[];
  stats: PublicStats;
  profile: SOBUser | null;
  unreadCount: number;
  monthlyStatus?: 'lunas' | 'menunggu' | 'belum';
  loading: boolean;
  onNavigate: (route: AppRoute, program?: SOBProgram) => void;
  onInitTemplates: () => Promise<void>;
}

export const HomePage: React.FC<HomePageProps> = ({
  programs,
  stats,
  profile,
  unreadCount,
  monthlyStatus = 'belum',
  loading,
  onNavigate,
  onInitTemplates,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [showRecurringInfo, setShowRecurringInfo] = useState(false);
  const [bannerImgError, setBannerImgError] = useState(false);
  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % BANNER_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = BANNER_SLIDES[slideIndex];

  // Tampilkan program asli dari database; jika database belum diisi admin,
  // tampilkan pratinjau katalog resmi dengan saldo jujur Rp 0 (0%).
  const displayPrograms: SOBProgram[] =
    programs.length > 0
      ? programs.slice(0, 6)
      : OFFICIAL_PROGRAM_TEMPLATES.slice(0, 3).map((t) => ({
          ...t,
          collectedAmount: 0,
          disbursedAmount: 0,
          beneficiariesCount: 0,
          createdBy: 'system',
        }));

  const featuredPrograms = displayPrograms.slice(0, 3);
  const canBootstrapPrograms = isAdminRole(profile?.role) && programs.length === 0;

  const handleInit = async () => {
    setInitializing(true);
    try {
      await onInitTemplates();
    } finally {
      setInitializing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <HomeHeader
        unreadCount={unreadCount}
        onNotifications={() => onNavigate('notifikasi')}
        onProfile={() => onNavigate('profil')}
        onHome={() => onNavigate('beranda')}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 -mt-2 space-y-5 sm:space-y-6">
        {/* Mobile PWA install button (hidden if already installed or unsupported) */}
        <div className="sm:hidden flex justify-end empty:hidden">
          <PWAInstallButton variant="primary" />
        </div>

        {/* HERO BANNER CAROUSEL — matches mockup layout */}
        <section
          aria-label="Banner Utama SOB"
          className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#EEF5F2] via-[#F4F8F6] to-[#E6F0EB] shadow-[0_6px_24px_rgba(0,107,79,0.08)] overflow-hidden"
        >
          <div className="grid grid-cols-12 items-stretch min-h-[158px] sm:min-h-[210px]">
            <div className="col-span-6 sm:col-span-5 p-4 sm:p-7 flex flex-col justify-center relative z-10">
              <h1 className="text-[19px] sm:text-[30px] font-extrabold text-[#0B2230] leading-[1.12] tracking-tight text-balance">
                {currentSlide.title}
              </h1>
              {/* Signature golden curved brush stroke underline */}
              <svg
                viewBox="0 0 180 16"
                className="w-28 sm:w-44 h-3 sm:h-4 mt-1.5"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 12 C52 3, 128 3, 176 9"
                  stroke="#F2B705"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
              <p className="hidden sm:block mt-2.5 text-sm text-[#4A6158] max-w-sm leading-relaxed">
                {currentSlide.subtitle}
              </p>
            </div>

            <div className="col-span-6 sm:col-span-7 relative overflow-hidden">
              {/* Soft left fade blend matching the mockup */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-[#F1F6F4] to-transparent z-10" />
              {!bannerImgError ? (
                <img
                  src="/assets/images/banner_sob.jpg"
                  alt="Relawan SOB menyerahkan paket bantuan kepada penerima manfaat"
                  referrerPolicy="no-referrer"
                  onError={() => setBannerImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#006B4F] to-[#008A58] flex items-center justify-center">
                  <Heart className="w-14 h-14 text-white/30" />
                </div>
              )}
            </div>
          </div>

          {/* 5 Interactive carousel dots */}
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
            {BANNER_SLIDES.map((s, idx) => (
              <button
                key={s.title}
                onClick={() => setSlideIndex(idx)}
                aria-label={`Slide ${idx + 1}: ${s.title}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === slideIndex
                    ? 'w-2.5 bg-[#004D39]'
                    : 'w-2 bg-[#0E241C]/25 hover:bg-[#0E241C]/45'
                }`}
              />
            ))}
          </div>
        </section>

        {/* 5 QUICK ACTION MENU CARDS — exact mockup order & style */}
        <section aria-label="Menu Utama">
          <div className="grid grid-cols-5 gap-2 sm:gap-4">
            <button
              onClick={() => onNavigate('donasi')}
              className="group bg-white rounded-2xl p-2 sm:p-4 shadow-[0_4px_14px_rgba(0,107,79,0.07)] hover:shadow-[0_6px_20px_rgba(0,107,79,0.12)] active:scale-[0.98] transition-all flex flex-col items-center justify-start gap-1.5 sm:gap-2.5 cursor-pointer min-h-[86px] sm:min-h-[112px]"
            >
              <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] bg-[#008A58] text-white flex items-center justify-center shadow-sm group-hover:bg-[#006B4F] transition-colors shrink-0">
                <Heart className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.2} />
              </span>
              <span className="text-[10.5px] sm:text-[13px] font-bold text-[#0E241C] text-center leading-tight">
                Donasi Sekarang
              </span>
            </button>

            <button
              onClick={() => onNavigate('donasi-rutin')}
              className="group bg-white rounded-2xl p-2 sm:p-4 shadow-[0_4px_14px_rgba(0,107,79,0.07)] hover:shadow-[0_6px_20px_rgba(0,107,79,0.12)] active:scale-[0.98] transition-all flex flex-col items-center justify-start gap-1.5 sm:gap-2.5 cursor-pointer min-h-[86px] sm:min-h-[112px]"
            >
              <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] text-[#007A4E] flex items-center justify-center shrink-0">
                <Calendar className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2} />
              </span>
              <span className="text-[10.5px] sm:text-[13px] font-bold text-[#0E241C] text-center leading-tight">
                Donasi Rutin
              </span>
            </button>

            <button
              onClick={() => onNavigate('program')}
              className="group bg-white rounded-2xl p-2 sm:p-4 shadow-[0_4px_14px_rgba(0,107,79,0.07)] hover:shadow-[0_6px_20px_rgba(0,107,79,0.12)] active:scale-[0.98] transition-all flex flex-col items-center justify-start gap-1.5 sm:gap-2.5 cursor-pointer min-h-[86px] sm:min-h-[112px]"
            >
              <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] text-[#007A4E] flex items-center justify-center shrink-0">
                <Layers className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2} />
              </span>
              <span className="text-[10.5px] sm:text-[13px] font-bold text-[#0E241C] text-center leading-tight">
                Program Sosial
              </span>
            </button>

            <button
              onClick={() => onNavigate('laporan')}
              className="group bg-white rounded-2xl p-2 sm:p-4 shadow-[0_4px_14px_rgba(0,107,79,0.07)] hover:shadow-[0_6px_20px_rgba(0,107,79,0.12)] active:scale-[0.98] transition-all flex flex-col items-center justify-start gap-1.5 sm:gap-2.5 cursor-pointer min-h-[86px] sm:min-h-[112px]"
            >
              <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] text-[#007A4E] flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2} />
              </span>
              <span className="text-[10.5px] sm:text-[13px] font-bold text-[#0E241C] text-center leading-tight">
                Laporan Donasi
              </span>
            </button>

            <button
              onClick={() => onNavigate('tentang')}
              className="group bg-white rounded-2xl p-2 sm:p-4 shadow-[0_4px_14px_rgba(0,107,79,0.07)] hover:shadow-[0_6px_20px_rgba(0,107,79,0.12)] active:scale-[0.98] transition-all flex flex-col items-center justify-start gap-1.5 sm:gap-2.5 cursor-pointer min-h-[86px] sm:min-h-[112px]"
            >
              <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-[14px] text-[#007A4E] flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2} />
              </span>
              <span className="text-[10.5px] sm:text-[13px] font-bold text-[#0E241C] text-center leading-tight">
                Tentang SOB
              </span>
            </button>
          </div>
        </section>

        {/* FEATURED DONASI RUTIN SOB CARD — exact mockup design */}
        <section
          aria-label="Donasi Rutin SOB"
          className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-r from-white via-[#F6FBF8] to-[#DCEEE2] p-4 sm:p-6 shadow-[0_6px_20px_rgba(0,107,79,0.08)] overflow-hidden"
        >
          {/* Decorative soft translucent facets matching mockup right background */}
          <div className="pointer-events-none absolute -right-10 -bottom-12 w-56 h-56 rounded-full bg-[#008A58]/8" />
          <div className="pointer-events-none absolute right-24 -top-10 w-36 h-36 rotate-12 rounded-3xl bg-[#008A58]/5" />

          <div className="relative z-10 flex items-center gap-3 sm:gap-5">
            <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-[#EAF4EF] text-[#007A4E] items-center justify-center shrink-0">
              <CalendarSync className="w-9 h-9" strokeWidth={1.8} />
            </div>
            <div className="sm:hidden text-[#007A4E] shrink-0">
              <CalendarSync className="w-10 h-10" strokeWidth={1.9} />
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-[16px] sm:text-[20px] font-extrabold text-[#0B2230] leading-tight">
                Donasi Rutin SOB
              </h2>
              <p className="text-[12px] sm:text-[14px] text-[#3F574E] mt-0.5 leading-snug">
                Kebaikan yang berkelanjutan dengan donasi mulai dari
              </p>
              <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#008A58] text-white text-[12px] sm:text-[13px] font-bold tabular-nums">
                  Rp 5.000 / bulan
                </span>
                <button
                  onClick={() => setShowRecurringInfo(true)}
                  aria-label="Informasi ketentuan donasi rutin"
                  className="w-7 h-7 rounded-full text-[#008A58] hover:bg-[#008A58]/10 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              onClick={() => onNavigate('donasi-rutin')}
              className="shrink-0 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#008A58] hover:bg-[#006B4F] active:scale-[0.98] text-white px-3.5 sm:px-6 py-2.5 sm:py-3.5 text-[12px] sm:text-[14px] font-bold shadow-[0_6px_16px_rgba(0,138,88,0.28)] transition-all cursor-pointer"
            >
              <span className="text-center leading-tight">
                Daftar<br className="sm:hidden" /> Donasi Rutin
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </section>

        {/* Pengingat kewajiban donasi bulanan Rp 5.000 untuk anggota yang login */}
        {profile && monthlyStatus !== 'lunas' && (
          <section
            aria-label="Pengingat Kewajiban Donasi Bulanan"
            className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-amber-950 truncate">
                  {monthlyStatus === 'menunggu'
                    ? 'Donasi Bulan Ini Menunggu Verifikasi'
                    : 'Kewajiban Donasi Bulan Ini · Rp 5.000'}
                </div>
                <p className="text-[11px] text-amber-900/80 truncate">
                  {monthlyStatus === 'menunggu'
                    ? 'Transaksi Anda sedang diperiksa pengurus SOB.'
                    : 'Mari tunaikan donasi rutin bulan ini untuk sesama.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate(monthlyStatus === 'menunggu' ? 'riwayat' : 'donasi-rutin')}
              className="shrink-0 rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {monthlyStatus === 'menunggu' ? 'Lihat Status' : 'Bayar'}
            </button>
          </section>
        )}

        {/* PROGRAM SOSIAL SAAT INI */}
        <section aria-label="Program Sosial Saat Ini">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[17px] sm:text-[20px] font-extrabold text-[#0B2230]">
              Program Sosial Saat Ini
            </h2>
            <button
              onClick={() => onNavigate('program')}
              className="inline-flex items-center gap-0.5 text-[13px] font-bold text-[#006B4F] hover:text-[#008A58] cursor-pointer whitespace-nowrap"
            >
              Lihat Semua
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {canBootstrapPrograms && (
            <div className="mb-3 rounded-2xl bg-[#EAF4EF] border border-[#008A58]/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#0E241C]">
                Basis data program masih kosong. Sebagai Super Admin, Anda dapat memuat 6 program resmi SOB dengan saldo awal <strong>Rp 0</strong>.
              </p>
              <button
                onClick={handleInit}
                disabled={initializing}
                className="shrink-0 rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {initializing ? 'Memuat...' : 'Muat Program Resmi'}
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="bg-white rounded-2xl h-44 animate-pulse shadow-sm" />
              ))}
            </div>
          ) : (
            <div className="flex sm:grid sm:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
              {featuredPrograms.map((program) => {
                const percent = calcProgressPercent(
                  program.collectedAmount,
                  program.targetAmount
                );
                return (
                  <button
                    key={program.id}
                    onClick={() => onNavigate('program-detail', program)}
                    className="group min-w-[205px] sm:min-w-0 flex-1 bg-white rounded-2xl shadow-[0_4px_14px_rgba(0,107,79,0.07)] hover:shadow-[0_8px_24px_rgba(0,107,79,0.12)] transition-all overflow-hidden text-left flex flex-col cursor-pointer"
                  >
                    <div className="relative h-24 sm:h-36 w-full overflow-hidden bg-[#EAF4EF]">
                      <ProgramVisual
                        imageKey={program.imageKey}
                        title={program.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-2.5 sm:p-3.5 pt-2 flex flex-col flex-1 justify-between">
                      <div className="flex items-start gap-2 -mt-5 sm:-mt-6 relative z-10 mb-2">
                        <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#008A58] text-white flex items-center justify-center ring-[2.5px] ring-white shadow-sm shrink-0">
                          <CategoryIcon category={program.category} className="w-4 h-4 sm:w-5 sm:h-5" />
                        </span>
                        <h3 className="text-[12.5px] sm:text-[14.5px] font-bold text-[#0B2230] leading-tight pt-4 sm:pt-5 line-clamp-2">
                          {program.title}
                        </h3>
                      </div>

                      <div className="mt-auto">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-[#E1EAE5] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#006B4F] to-[#00A86B] transition-all duration-300"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <span className="text-[12px] sm:text-[13px] font-bold text-[#0B2230] tabular-nums shrink-0">
                            {percent}%
                          </span>
                        </div>
                        <p className="hidden sm:block mt-1.5 text-[11.5px] text-[#52675E] tabular-nums">
                          Terkumpul {formatRupiah(program.collectedAmount)} dari {formatRupiah(program.targetAmount)}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* DAMPAK DONASI SOB — strictly real database totals */}
        <section aria-label="Dampak Donasi SOB">
          <h2 className="text-[17px] sm:text-[20px] font-extrabold text-[#0B2230] mb-3">
            Dampak Donasi SOB
          </h2>
          <div className="bg-[#EAF2EE] rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-[0_3px_12px_rgba(0,107,79,0.05)]">
            <div className="grid grid-cols-3 divide-x divide-[#C8DDD2]">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 px-1 sm:px-4 text-center sm:text-left">
                <Users className="w-6 h-6 sm:w-8 sm:h-8 text-[#007A4E] shrink-0" strokeWidth={2} />
                <div>
                  <div className="text-[15px] sm:text-[22px] font-extrabold text-[#0B2230] tabular-nums leading-tight">
                    {formatNumberID(stats.totalBeneficiaries)}
                  </div>
                  <div className="text-[10.5px] sm:text-[12px] text-[#3F574E] font-medium leading-tight mt-0.5">
                    Penerima Manfaat
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 px-1 sm:px-4 text-center sm:text-left">
                <Coins className="w-6 h-6 sm:w-8 sm:h-8 text-[#007A4E] shrink-0" strokeWidth={2} />
                <div>
                  <div className="text-[13px] sm:text-[20px] font-extrabold text-[#0B2230] tabular-nums leading-tight">
                    {formatRupiah(stats.totalDisbursed)}
                  </div>
                  <div className="text-[10.5px] sm:text-[12px] text-[#3F574E] font-medium leading-tight mt-0.5">
                    Total Donasi Tersalurkan
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 px-1 sm:px-4 text-center sm:text-left">
                <Heart className="w-6 h-6 sm:w-8 sm:h-8 text-[#007A4E] shrink-0" strokeWidth={2} />
                <div>
                  <div className="text-[15px] sm:text-[22px] font-extrabold text-[#0B2230] tabular-nums leading-tight">
                    {formatNumberID(stats.activePrograms)}
                  </div>
                  <div className="text-[10.5px] sm:text-[12px] text-[#3F574E] font-medium leading-tight mt-0.5">
                    Program Berjalan
                  </div>
                </div>
              </div>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[#52675E] text-center">
            Seluruh angka dampak bersumber langsung dari transaksi terverifikasi dan penyaluran tercatat pada basis data SOB.
          </p>
        </section>
      </main>

      {/* Modal info ketentuan Donasi Rutin */}
      {showRecurringInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowRecurringInfo(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-extrabold text-[#0B2230]">
                Ketentuan Donasi Rutin SOB
              </h3>
              <button
                onClick={() => setShowRecurringInfo(false)}
                aria-label="Tutup"
                className="p-1.5 rounded-full hover:bg-[#F5F7F6] text-[#52675E] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[#3F574E] leading-relaxed">
              <li>• Minimal donasi rutin sebesar <strong>Rp 5.000 per bulan</strong> tanpa batas maksimal.</li>
              <li>• Bersifat sukarela. Anda dapat mengubah nominal, menjeda, atau menghentikan jadwal kapan saja.</li>
              <li>• <strong>Berbasis Pengingat</strong> (bawaan): sistem mengingatkan setiap tanggal pilihan Anda untuk membayar manual.</li>
              <li>• <strong>Pembayaran Otomatis</strong> hanya diaktifkan jika penyedia pembayaran mendukung dan Anda memberi persetujuan eksplisit.</li>
              <li>• Donasi baru tercatat resmi setelah terkonfirmasi oleh penyedia pembayaran atau verifikasi pengurus.</li>
            </ul>
            <button
              onClick={() => {
                setShowRecurringInfo(false);
                onNavigate('donasi-rutin');
              }}
              className="mt-5 w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3 text-sm font-bold transition-colors cursor-pointer"
            >
              Lanjut ke Donasi Rutin
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
