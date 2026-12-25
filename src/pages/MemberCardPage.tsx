import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck, Search, CheckCircle2, XCircle } from 'lucide-react';
import type { SOBMembership, SOBUser } from '../lib/types';
import { ROLE_LABELS, formatDateID, parseFirestoreErrorMessage } from '../lib/format';
import { verifyMembershipCard } from '../lib/api';
import { SOBLogoMark } from '../components/Brand';
import { SubPageHeader } from '../components/AppShell';

export const MemberCardPage: React.FC<{
  profile: SOBUser;
  onOpenVerify: () => void;
  onBack: () => void;
}> = ({ profile, onOpenVerify, onBack }) => {
  // QR hanya berisi kode verifikasi buram (tanpa email/telepon/alamat)
  const verificationValue = `${window.location.origin}/?verify=${encodeURIComponent(profile.cardCode)}`;

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader title="Kartu Anggota Digital" subtitle="Identitas resmi anggota SOB" onBack={onBack} />

      <main className="max-w-md mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {/* Premium Emerald & Gold Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#004E3A] via-[#006B4F] to-[#008A58] text-white p-6 shadow-[0_14px_34px_rgba(0,107,79,0.28)] border border-[#D4AF37]/40">
          <div className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-[#D4AF37]/20" />
          <div className="pointer-events-none absolute -left-8 -bottom-10 w-36 h-36 rounded-full bg-white/10" />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <SOBLogoMark className="w-11 h-11" />
              <div>
                <div className="text-xl font-extrabold leading-none">SOB</div>
                <div className="text-[11px] text-[#F2DB7C] font-semibold mt-0.5">Soul of Brother</div>
              </div>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/15 border border-white/25 uppercase tracking-wide">
              {profile.status}
            </span>
          </div>

          <div className="relative z-10 mt-6 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[10.5px] uppercase tracking-wider text-white/75">Nama Anggota</div>
              <div className="text-lg font-extrabold truncate leading-tight mt-0.5">{profile.name}</div>
              <div className="mt-3 text-[10.5px] uppercase tracking-wider text-white/75">ID Anggota</div>
              <div className="font-mono text-sm font-bold text-[#F2DB7C] tracking-wider">
                {profile.memberNumber}
              </div>
              <div className="mt-2 text-[11px] text-white/80">
                Peran: {ROLE_LABELS[profile.role]}
              </div>
            </div>

            <div className="bg-white p-2.5 rounded-2xl shadow-md shrink-0">
              <QRCodeSVG
                value={verificationValue}
                size={84}
                bgColor="#FFFFFF"
                fgColor="#004E3A"
                level="M"
              />
            </div>
          </div>

          <div className="relative z-10 mt-5 pt-3 border-t border-white/15 flex items-center justify-between text-[11px] text-white/80">
            <span>Kode QR bebas data pribadi sensitif</span>
            <span className="font-mono">{profile.cardCode.slice(0, 12)}</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-4 shadow-sm flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#008A58] shrink-0 mt-0.5" />
          <p className="text-xs text-[#3F574E] leading-relaxed">
            QR Code pada kartu ini tidak memuat nomor WhatsApp, alamat, maupun email Anda. Validitas keanggotaan diperiksa langsung ke basis data server SOB.
          </p>
        </div>

        <button
          onClick={onOpenVerify}
          className="w-full rounded-full border border-[#008A58] text-[#006B4F] hover:bg-[#EAF4EF] py-3 text-sm font-bold transition-colors cursor-pointer"
        >
          Verifikasi Kartu Anggota
        </button>
      </main>
    </div>
  );
};

export const VerifyCardPage: React.FC<{
  initialCode?: string;
  onBack: () => void;
}> = ({ initialCode = '', onBack }) => {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [result, setResult] = useState<SOBMembership | null>(null);
  const [error, setError] = useState('');

  const handleVerify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setSearched(false);
    setLoading(true);
    try {
      const found = await verifyMembershipCard(code.trim());
      setResult(found);
      setSearched(true);
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader title="Verifikasi Kartu Anggota" subtitle="Cek keaslian kode QR melalui server" onBack={onBack} />
      <main className="max-w-md mx-auto px-4 sm:px-6 pt-6 space-y-4">
        <form onSubmit={handleVerify} className="bg-white rounded-3xl p-5 shadow-sm space-y-3">
          <label className="block text-xs font-bold text-[#3F574E]">
            Masukkan Kode Verifikasi Kartu
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#52675E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="card_xxxxxxxx_xxxxxx"
              className="w-full rounded-2xl border border-[#D4E2DA] pl-10 pr-4 py-3 text-sm font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3 text-sm font-bold disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Memeriksa...' : 'Verifikasi Sekarang'}
          </button>
        </form>

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{error}</div>
        )}

        {searched && result && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#008A58]/30 space-y-2.5">
            <div className="flex items-center gap-2 text-[#006B4F] font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              Kartu Anggota Terdaftar Resmi
            </div>
            <div className="text-sm divide-y divide-[#EDF3EF]">
              <div className="py-2 flex justify-between">
                <span className="text-[#52675E]">Nama</span>
                <span className="font-bold text-[#0B2230]">{result.displayName}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#52675E]">ID Anggota</span>
                <span className="font-mono font-semibold text-[#006B4F]">{result.memberNumber}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#52675E]">Status</span>
                <span className="font-semibold capitalize">{result.status}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-[#52675E]">Bergabung</span>
                <span>{formatDateID(result.joinedAt)}</span>
              </div>
            </div>
          </div>
        )}

        {searched && !result && (
          <div className="bg-white rounded-3xl p-5 shadow-sm border border-red-200 flex items-center gap-3 text-red-700 text-sm">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>Kode kartu tidak ditemukan dalam daftar resmi anggota SOB.</span>
          </div>
        )}
      </main>
    </div>
  );
};
