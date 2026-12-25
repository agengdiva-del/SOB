import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, Heart, BarChart3, Users } from 'lucide-react';
import { SOBLogoMark } from '../components/Brand';
import { SubPageHeader } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { parseFirestoreErrorMessage } from '../lib/format';

export const SplashView: React.FC = () => (
  <div className="min-h-screen bg-gradient-to-br from-[#00503A] via-[#006B4F] to-[#008A58] text-white flex flex-col items-center justify-center p-6">
    <SOBLogoMark className="w-24 h-24 animate-pulse" />
    <h1 className="mt-4 text-4xl font-extrabold tracking-tight">SOB</h1>
    <p className="text-sm font-semibold text-[#F2DB7C] tracking-wide mt-1">Soul of Brother</p>
    <p className="mt-5 text-xs text-white/80">Bersama Berbagi, Menebar Manfaat</p>
  </div>
);

const ONBOARD_SLIDES = [
  {
    icon: Heart,
    title: 'Donasi Rutin Mulai Rp 5.000/Bulan',
    desc: 'Berbagi kebaikan secara ringan, sukarela, dan berkelanjutan setiap bulan untuk sesama.',
  },
  {
    icon: BarChart3,
    title: 'Transparansi Keuangan Terbuka',
    desc: 'Pantau seluruh pemasukan terverifikasi dan penyaluran bantuan secara nyata tanpa rekayasa.',
  },
  {
    icon: Users,
    title: 'Kartu Anggota Digital Resmi',
    desc: 'Dapatkan ID anggota unik dan kode QR verifikasi yang aman tanpa menampilkan data pribadi.',
  },
];

export const OnboardingPage: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const [step, setStep] = useState(0);
  const slide = ONBOARD_SLIDES[step];
  const Icon = slide.icon;

  return (
    <div className="min-h-screen bg-[#F5F7F6] flex flex-col justify-between p-6 max-w-md mx-auto">
      <div className="flex justify-between items-center pt-2">
        <div className="flex items-center gap-2">
          <SOBLogoMark className="w-9 h-9" />
          <span className="font-extrabold text-[#006B4F]">SOB</span>
        </div>
        <button onClick={onFinish} className="text-xs font-bold text-[#52675E] hover:text-[#006B4F] cursor-pointer">
          Lewati
        </button>
      </div>

      <div className="text-center space-y-5 my-auto py-8">
        <div className="mx-auto w-24 h-24 rounded-3xl bg-gradient-to-br from-[#006B4F] to-[#008A58] text-white flex items-center justify-center shadow-lg">
          <Icon className="w-12 h-12" />
        </div>
        <h2 className="text-2xl font-extrabold text-[#0B2230] leading-tight text-balance">
          {slide.title}
        </h2>
        <p className="text-sm text-[#52675E] leading-relaxed max-w-xs mx-auto">
          {slide.desc}
        </p>
        <div className="flex justify-center gap-2 pt-2">
          {ONBOARD_SLIDES.map((s, idx) => (
            <span
              key={s.title}
              className={`h-2 rounded-full transition-all ${idx === step ? 'w-6 bg-[#008A58]' : 'w-2 bg-[#C8DDD2]'}`}
            />
          ))}
        </div>
      </div>

      <button
        onClick={() => (step < ONBOARD_SLIDES.length - 1 ? setStep(step + 1) : onFinish())}
        className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3.5 text-sm font-bold shadow-sm cursor-pointer"
      >
        {step < ONBOARD_SLIDES.length - 1 ? 'Lanjut' : 'Mulai Gunakan SOB'}
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};

export const LoginPage: React.FC<{ onSuccess: () => void; onBack: () => void }> = ({
  onSuccess,
  onBack,
}) => {
  const { signInGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInGoogle();
      onSuccess();
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader title="Masuk Akun SOB" subtitle="Autentikasi aman melalui Google" onBack={onBack} />
      <main className="max-w-md mx-auto px-4 sm:px-6 pt-10">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm text-center space-y-5">
          <div className="mx-auto w-20 h-20 rounded-3xl bg-[#006B4F] flex items-center justify-center">
            <SOBLogoMark className="w-14 h-14" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B2230]">Selamat Datang di SOB</h2>
            <p className="text-sm text-[#52675E] mt-1 leading-relaxed">
              Masuk dengan akun Google Anda untuk mengakses Kartu Anggota Digital, riwayat donasi, dan jadwal donasi rutin.
            </p>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 text-left">
              {error}
            </div>
          )}

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3.5 px-5 text-sm font-bold shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Menghubungkan...' : 'Masuk dengan Akun Google'}
          </button>

          <p className="text-[11px] text-[#52675E] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#008A58]" />
            Kredensial aman & tidak menyimpan kata sandi di perangkat.
          </p>
        </div>
      </main>
    </div>
  );
};

export const RegisterPage: React.FC<{ onDone: () => void; onBack: () => void }> = ({
  onDone,
  onBack,
}) => {
  const { firebaseUser, completeRegistration } = useAuth();
  const [name, setName] = useState(firebaseUser?.displayName || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!privacyAccepted) {
      setError('Mohon setujui Kebijakan Privasi terlebih dahulu.');
      return;
    }
    setLoading(true);
    try {
      await completeRegistration({
        name,
        phone,
        address,
        whatsappConsent,
        privacyAccepted,
      });
      onDone();
    } catch (err) {
      setError(parseFirestoreErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader title="Pendaftaran Anggota SOB" subtitle="Lengkapi profil singkat Anda" onBack={onBack} />
      <main className="max-w-md mx-auto px-4 sm:px-6 pt-6">
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 shadow-sm space-y-4">
          <p className="text-xs text-[#52675E] leading-relaxed">
            Kami hanya meminta data yang diperlukan untuk menerbitkan ID anggota unik dan Kartu Anggota Digital Anda.
          </p>

          <div>
            <label className="block text-xs font-bold text-[#3F574E] mb-1">Nama Lengkap *</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl border border-[#D4E2DA] px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#3F574E] mb-1">Email Akun</label>
            <input
              type="email"
              disabled
              value={firebaseUser?.email || ''}
              className="w-full rounded-2xl border border-[#E2EBE6] bg-[#F5F7F6] px-4 py-2.5 text-sm text-[#52675E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#3F574E] mb-1">Nomor WhatsApp (opsional)</label>
            <input
              type="tel"
              maxLength={24}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full rounded-2xl border border-[#D4E2DA] px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#3F574E] mb-1">Alamat Domisili (opsional)</label>
            <textarea
              rows={2}
              maxLength={300}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Kota / Kecamatan"
              className="w-full rounded-2xl border border-[#D4E2DA] px-4 py-2.5 text-sm"
            />
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#3F574E]">
            <input
              type="checkbox"
              checked={whatsappConsent}
              onChange={(e) => setWhatsappConsent(e.target.checked)}
              className="mt-0.5 accent-[#008A58]"
            />
            <span>Saya bersedia menerima pengingat resmi donasi bulanan melalui WhatsApp bila layanan resmi telah aktif.</span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#0B2230]">
            <input
              type="checkbox"
              checked={privacyAccepted}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
              className="mt-0.5 accent-[#008A58]"
            />
            <span>
              <strong>Saya menyetujui Kebijakan Privasi SOB *</strong> — data pribadi tidak akan ditampilkan pada laporan publik tanpa persetujuan.
            </span>
          </label>

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3.5 text-sm font-bold disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Mendaftarkan...' : 'Aktifkan Keanggotaan SOB'}
          </button>
        </form>
      </main>
    </div>
  );
};
