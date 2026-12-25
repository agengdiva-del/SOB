import React, { useState } from 'react';
import {
  MapPin,
  Calendar,
  Search,
  Heart,
  Users,
  FileCheck2,
} from 'lucide-react';
import type { ProgramCategory, SOBProgram, SOBUser } from '../lib/types';
import {
  CATEGORY_LABELS,
  calcProgressPercent,
  formatNumberID,
  formatRupiah,
  isStaffRole,
  parseFirestoreErrorMessage,
} from '../lib/format';
import { updateProgramDocumentation } from '../lib/api';
import { CategoryIcon, ProgramVisual } from '../components/Brand';
import { SubPageHeader } from '../components/AppShell';

export const ProgramsListPage: React.FC<{
  programs: SOBProgram[];
  onSelectProgram: (program: SOBProgram) => void;
  onBack: () => void;
}> = ({ programs, onSelectProgram, onBack }) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'semua' | ProgramCategory>('semua');

  const filtered = programs.filter((p) => {
    const matchCat = categoryFilter === 'semua' || p.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q || p.title.toLowerCase().includes(q) || p.location.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader
        title="Program Sosial SOB"
        subtitle={`${programs.length} program terdaftar di basis data`}
        onBack={onBack}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#52675E] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari program atau lokasi..."
            className="w-full rounded-2xl bg-white border border-[#D4E2DA] pl-10 pr-4 py-3 text-sm focus:border-[#008A58] focus:outline-none"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setCategoryFilter('semua')}
            className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              categoryFilter === 'semua'
                ? 'bg-[#008A58] text-white'
                : 'bg-white text-[#3F574E] border border-[#D4E2DA]'
            }`}
          >
            Semua
          </button>
          {(Object.keys(CATEGORY_LABELS) as ProgramCategory[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#008A58] text-white'
                  : 'bg-white text-[#3F574E] border border-[#D4E2DA]'
              }`}
            >
              {CATEGORY_LABELS[cat].split(' ')[0]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center shadow-sm">
            <p className="text-sm font-semibold text-[#0B2230]">Belum ada program yang cocok.</p>
            <p className="text-xs text-[#52675E] mt-1">
              Administrator dapat menambahkan program sosial baru melalui Dashboard Admin.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((program) => {
              const percent = calcProgressPercent(program.collectedAmount, program.targetAmount);
              return (
                <button
                  key={program.id}
                  onClick={() => onSelectProgram(program)}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow text-left flex flex-col cursor-pointer"
                >
                  <div className="h-36 w-full bg-[#EAF4EF] overflow-hidden">
                    <ProgramVisual imageKey={program.imageKey} title={program.title} />
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <div className="flex items-start gap-2.5 -mt-8 mb-2 relative z-10">
                      <span className="w-10 h-10 rounded-full bg-[#008A58] text-white flex items-center justify-center ring-[3px] ring-white shrink-0">
                        <CategoryIcon category={program.category} className="w-5 h-5" />
                      </span>
                      <div className="pt-5 min-w-0">
                        <h3 className="font-bold text-[#0B2230] text-sm leading-snug line-clamp-2">
                          {program.title}
                        </h3>
                        <p className="text-[11px] text-[#52675E] mt-0.5 truncate">
                          {program.status} · {program.location}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[#52675E] line-clamp-2 mb-3">
                      {program.description}
                    </p>

                    <div className="mt-auto">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-[#E1EAE5] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#008A58]"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-[#0B2230] tabular-nums">{percent}%</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-[#52675E] mt-1.5 tabular-nums">
                        <span>Terkumpul {formatRupiah(program.collectedAmount)}</span>
                        <span>Target {formatRupiah(program.targetAmount)}</span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export const ProgramDetailPage: React.FC<{
  program: SOBProgram;
  profile: SOBUser | null;
  onDonate: (program: SOBProgram) => void;
  onRefresh: () => Promise<void>;
  onBack: () => void;
}> = ({ program, profile, onDonate, onRefresh, onBack }) => {
  const percent = calcProgressPercent(program.collectedAmount, program.targetAmount);
  const canDocument = isStaffRole(profile?.role);
  const [docNote, setDocNote] = useState(program.documentationNote || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSaveDoc = async () => {
    if (!profile) return;
    setSaving(true);
    setMsg('');
    try {
      await updateProgramDocumentation(profile, program.id, docNote);
      setMsg('Catatan dokumentasi kegiatan berhasil diperbarui.');
      await onRefresh();
    } catch (err) {
      setMsg(parseFirestoreErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-28">
      <SubPageHeader title={program.title} subtitle={program.status} onBack={onBack} />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        <div className="bg-white rounded-3xl overflow-hidden shadow-sm">
          <div className="h-52 sm:h-64 w-full bg-[#EAF4EF]">
            <ProgramVisual imageKey={program.imageKey} title={program.title} />
          </div>
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#52675E]">
              <span>{CATEGORY_LABELS[program.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#006B4F]">{program.status}</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2230] leading-tight">
              {program.title}
            </h2>

            <div className="flex flex-wrap gap-4 text-xs text-[#3F574E]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#008A58]" />
                {program.location}
              </span>
              {program.executionDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#008A58]" />
                  Target: {program.executionDate}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Users className="w-4 h-4 text-[#008A58]" />
                {formatNumberID(program.beneficiariesCount)} Penerima Manfaat
              </span>
            </div>

            {/* Real verified progress */}
            <div className="bg-[#F5F7F6] rounded-2xl p-4 space-y-2.5">
              <div className="flex justify-between items-baseline">
                <div>
                  <div className="text-[11px] text-[#52675E]">Dana Terkumpul Terverifikasi</div>
                  <div className="text-xl font-extrabold text-[#006B4F] tabular-nums">
                    {formatRupiah(program.collectedAmount)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#52675E]">Target Dana</div>
                  <div className="text-sm font-bold text-[#0B2230] tabular-nums">
                    {formatRupiah(program.targetAmount)}
                  </div>
                </div>
              </div>
              <div className="h-2.5 rounded-full bg-[#DCE6E1] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#008A58]"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-[#52675E] tabular-nums">
                <span>Capaian {percent}%</span>
                <span>Tersalurkan: {formatRupiah(program.disbursedAmount)}</span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#0B2230] mb-1.5">Deskripsi Program</h3>
              <p className="text-sm text-[#3F574E] leading-relaxed">{program.description}</p>
            </div>

            {program.documentationNote && (
              <div className="bg-[#EAF4EF] rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#006B4F] mb-1">
                  <FileCheck2 className="w-4 h-4" />
                  Dokumentasi Kegiatan
                </div>
                <p className="text-sm text-[#0E241C] whitespace-pre-line">
                  {program.documentationNote}
                </p>
              </div>
            )}

            {canDocument && (
              <div className="border border-[#D4E2DA] rounded-2xl p-4 space-y-2.5">
                <div className="text-xs font-bold text-[#006B4F]">
                  Catatan Dokumentasi (Relawan / Pengurus)
                </div>
                <textarea
                  rows={3}
                  value={docNote}
                  onChange={(e) => setDocNote(e.target.value)}
                  maxLength={1000}
                  placeholder="Catat perkembangan penyaluran atau kegiatan lapangan..."
                  className="w-full rounded-xl border border-[#D4E2DA] p-3 text-sm"
                />
                {msg && <p className="text-xs text-[#006B4F] font-medium">{msg}</p>}
                <button
                  onClick={handleSaveDoc}
                  disabled={saving}
                  className="rounded-full bg-[#006B4F] text-white px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Dokumentasi'}
                </button>
              </div>
            )}

            <button
              onClick={() => onDonate(program)}
              disabled={program.status === 'Dibatalkan' || program.status === 'Selesai'}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3.5 text-sm font-bold shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Heart className="w-4 h-4" />
              Donasi untuk Program Ini
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
