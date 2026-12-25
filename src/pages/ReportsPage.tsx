import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download, FileSpreadsheet, ShieldCheck, Wallet, ArrowDownLeft, ArrowUpRight, Users } from 'lucide-react';
import type { Disbursement, PublicDonation, PublicStats, SOBProgram } from '../lib/types';
import { formatDateID, formatNumberID, formatRupiah } from '../lib/format';
import { exportPublicReportExcel, exportPublicReportPDF } from '../lib/exports';
import { SubPageHeader } from '../components/AppShell';

type TimeFilter = 'semua' | 'harian' | 'bulanan' | 'tahunan';

export const ReportsPage: React.FC<{
  stats: PublicStats;
  programs: SOBProgram[];
  publicDonations: PublicDonation[];
  disbursements: Disbursement[];
  onBack: () => void;
}> = ({ stats, programs, publicDonations, disbursements, onBack }) => {
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('semua');
  const [programFilter, setProgramFilter] = useState<string>('semua');

  const now = new Date();

  const matchesTime = (ts?: { toDate?: () => Date } | null) => {
    if (timeFilter === 'semua') return true;
    if (!ts || typeof ts.toDate !== 'function') return false;
    const d = ts.toDate();
    if (timeFilter === 'harian') {
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    }
    if (timeFilter === 'bulanan') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }
    return d.getFullYear() === now.getFullYear();
  };

  const filteredDonations = useMemo(
    () =>
      publicDonations.filter(
        (d) =>
          (programFilter === 'semua' || d.programId === programFilter) &&
          matchesTime(d.verifiedAt)
      ),
    [publicDonations, programFilter, timeFilter]
  );

  const filteredDisbursements = useMemo(
    () =>
      disbursements.filter(
        (d) =>
          (programFilter === 'semua' || d.programId === programFilter) &&
          matchesTime(d.createdAt)
      ),
    [disbursements, programFilter, timeFilter]
  );

  const totalMasuk = filteredDonations.reduce((acc, d) => acc + d.amount, 0);
  const totalKeluar = filteredDisbursements.reduce((acc, d) => acc + d.amount, 0);
  const saldoGlobal = Math.max(0, stats.totalCollected - stats.totalDisbursed);

  const chartData = useMemo(() => {
    const map = new Map<string, { label: string; masuk: number; keluar: number }>();
    const addEntry = (key: string, label: string, masuk: number, keluar: number) => {
      const cur = map.get(key) || { label, masuk: 0, keluar: 0 };
      cur.masuk += masuk;
      cur.keluar += keluar;
      map.set(key, cur);
    };

    filteredDonations.forEach((d) => {
      const dt = d.verifiedAt?.toDate ? d.verifiedAt.toDate() : new Date();
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit' }).format(dt);
      addEntry(key, label, d.amount, 0);
    });

    filteredDisbursements.forEach((d) => {
      const dt = d.createdAt?.toDate ? d.createdAt.toDate() : new Date();
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit' }).format(dt);
      addEntry(key, label, 0, d.amount);
    });

    if (map.size === 0) {
      return [{ label: 'Saat Ini', masuk: 0, keluar: 0 }];
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
  }, [filteredDonations, filteredDisbursements]);

  const filterLabel =
    timeFilter === 'semua'
      ? 'Semua Periode'
      : timeFilter === 'harian'
      ? 'Hari Ini'
      : timeFilter === 'bulanan'
      ? 'Bulan Ini'
      : 'Tahun Ini';

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader
        title="Laporan Keuangan"
        subtitle="Transparansi donasi masuk & penyaluran SOB"
        onBack={onBack}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Privacy assurance */}
        <div className="bg-[#EAF4EF] border border-[#008A58]/20 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-[#0E241C]">
          <ShieldCheck className="w-4 h-4 text-[#006B4F] shrink-0 mt-0.5" />
          <span>
            Laporan publik hanya memuat transaksi terverifikasi dan <strong>tidak menampilkan</strong> nomor telepon, alamat, email, atau data pribadi donatur tanpa persetujuan.
          </span>
        </div>

        {/* Summary KPI cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-[#52675E]">
              <ArrowDownLeft className="w-4 h-4 text-[#008A58]" />
              Donasi Masuk
            </div>
            <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#006B4F] tabular-nums">
              {formatRupiah(stats.totalCollected)}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-[#52675E]">
              <ArrowUpRight className="w-4 h-4 text-[#D4AF37]" />
              Tersalurkan
            </div>
            <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#0B2230] tabular-nums">
              {formatRupiah(stats.totalDisbursed)}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-[#52675E]">
              <Wallet className="w-4 h-4 text-[#008A58]" />
              Saldo Dana
            </div>
            <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#0B2230] tabular-nums">
              {formatRupiah(saldoGlobal)}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-[#52675E]">
              <Users className="w-4 h-4 text-[#008A58]" />
              Donasi / Program
            </div>
            <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#0B2230] tabular-nums">
              {formatNumberID(stats.totalDonors)} / {formatNumberID(stats.activePrograms)}
            </div>
          </div>
        </section>

        {/* Filters & Exports */}
        <section className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['semua', 'harian', 'bulanan', 'tahunan'] as TimeFilter[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeFilter(tf)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer transition-colors ${
                  timeFilter === tf
                    ? 'bg-[#008A58] text-white'
                    : 'bg-[#F5F7F6] text-[#3F574E] hover:bg-[#EAF4EF]'
                }`}
              >
                {tf === 'semua' ? 'Semua' : tf}
              </button>
            ))}

            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="rounded-full border border-[#D4E2DA] bg-[#F9FCFA] px-3 py-1.5 text-xs font-semibold text-[#0B2230]"
            >
              <option value="semua">Semua Program</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => exportPublicReportPDF(stats, filteredDonations, filteredDisbursements, filterLabel)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#006B4F] hover:bg-[#00553E] text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh PDF
            </button>
            <button
              onClick={() => exportPublicReportExcel(filteredDonations, filteredDisbursements, filterLabel)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#008A58]/40 text-[#006B4F] hover:bg-[#EAF4EF] px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel
            </button>
          </div>
        </section>

        {/* Chart */}
        <section className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-sm sm:text-base font-extrabold text-[#0B2230]">
              Grafik Pemasukan & Penyaluran ({filterLabel})
            </h2>
            <span className="text-xs text-[#52675E] tabular-nums">
              Masuk {formatRupiah(totalMasuk)} · Keluar {formatRupiah(totalKeluar)}
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EEE9" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#52675E' }} />
                <YAxis tick={{ fontSize: 11, fill: '#52675E' }} width={58} />
                <Tooltip
                  formatter={(value: unknown) => formatRupiah(Number(value || 0))}
                  contentStyle={{ borderRadius: 12, borderColor: '#D4E2DA', fontSize: 12 }}
                />
                <Bar dataKey="masuk" name="Pemasukan" fill="#008A58" radius={[8, 8, 0, 0]} />
                <Bar dataKey="keluar" name="Penyaluran" fill="#D4AF37" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Two transparent ledger tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white rounded-3xl p-5 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#0B2230] mb-3">
              Pemasukan Terverifikasi ({filteredDonations.length})
            </h3>
            {filteredDonations.length === 0 ? (
              <p className="text-xs text-[#52675E] py-6 text-center">
                Belum ada transaksi terverifikasi pada filter ini.
              </p>
            ) : (
              <div className="divide-y divide-[#EDF3EF]">
                {filteredDonations.slice(0, 20).map((d) => (
                  <div key={d.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-[#0B2230] truncate">{d.donorLabel}</div>
                      <div className="text-[#52675E] truncate">
                        {d.programTitle} · {formatDateID(d.verifiedAt)}
                      </div>
                    </div>
                    <div className="font-bold text-[#006B4F] tabular-nums shrink-0">
                      +{formatRupiah(d.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-3xl p-5 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#0B2230] mb-3">
              Riwayat Penyaluran ({filteredDisbursements.length})
            </h3>
            {filteredDisbursements.length === 0 ? (
              <p className="text-xs text-[#52675E] py-6 text-center">
                Belum ada catatan penyaluran pada filter ini.
              </p>
            ) : (
              <div className="divide-y divide-[#EDF3EF]">
                {filteredDisbursements.slice(0, 20).map((d) => (
                  <div key={d.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-[#0B2230] truncate">{d.description}</div>
                      <div className="text-[#52675E] truncate">
                        {d.programTitle} · {d.beneficiariesCount} jiwa · {formatDateID(d.createdAt)}
                      </div>
                    </div>
                    <div className="font-bold text-[#0B2230] tabular-nums shrink-0">
                      -{formatRupiah(d.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
