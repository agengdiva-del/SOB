import React, { useState } from 'react';
import {
  ChevronRight,
  CreditCard,
  History,
  IdCard,
  Info,
  LogOut,
  Settings,
  Shield,
  Bell,
  BellRing,
  CheckCheck,
  CheckCircle2,
  Clock,
  Trash2,
} from 'lucide-react';
import type {
  AppConfig,
  AppRoute,
  Donation,
  SOBNotification,
  SOBUser,
} from '../lib/types';
import {
  PAYMENT_STATUS_META,
  ROLE_LABELS,
  formatDateTimeID,
  formatRupiah,
  isStaffRole,
  parseFirestoreErrorMessage,
} from '../lib/format';
import {
  deleteNotificationItem,
  markNotificationRead,
  updateOwnProfile,
} from '../lib/api';
import { SubPageHeader } from '../components/AppShell';
import { SOBLogoMark } from '../components/Brand';
import { PWAInstallButton } from '../components/PWAComponents';

export const ProfilePage: React.FC<{
  profile: SOBUser | null;
  onNavigate: (route: AppRoute) => void;
  onLogOut: () => Promise<void>;
}> = ({ profile, onNavigate, onLogOut }) => {
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F5F7F6] pb-24">
        <SubPageHeader title="Profil Anggota" onBack={() => onNavigate('beranda')} />
        <main className="max-w-md mx-auto px-4 sm:px-6 pt-8">
          <div className="bg-white rounded-3xl p-6 text-center shadow-sm space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#EAF4EF] text-[#006B4F] flex items-center justify-center">
              <IdCard className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-extrabold text-[#0B2230]">Belum Masuk Akun</h2>
            <p className="text-sm text-[#52675E]">
              Masuk atau daftar sebagai anggota SOB untuk mendapatkan Kartu Anggota Digital, riwayat donasi, dan jadwal donasi rutin.
            </p>
            <button
              onClick={() => onNavigate('login')}
              className="w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3 text-sm font-bold cursor-pointer"
            >
              Masuk / Daftar Anggota
            </button>
            <button
              onClick={() => onNavigate('tentang')}
              className="w-full rounded-full border border-[#D4E2DA] text-[#006B4F] py-2.5 text-sm font-semibold cursor-pointer"
            >
              Tentang SOB
            </button>
          </div>
        </main>
      </div>
    );
  }

  const menuItems: { label: string; desc: string; icon: React.ComponentType<{ className?: string }>; route: AppRoute }[] = [
    { label: 'Kartu Anggota Digital', desc: profile.memberNumber, icon: IdCard, route: 'kartu-anggota' },
    { label: 'Riwayat Donasi', desc: 'Pantau status transaksi & bukti PDF', icon: History, route: 'riwayat' },
    { label: 'Donasi Rutin Saya', desc: 'Ubah nominal, jeda, atau hentikan jadwal', icon: CreditCard, route: 'donasi-rutin' },
    { label: 'Notifikasi', desc: 'Pengingat & pembaruan transaksi', icon: Bell, route: 'notifikasi' },
    { label: 'Pengaturan Akun', desc: 'Profil, kontak & privasi', icon: Settings, route: 'pengaturan' },
    { label: 'Tentang SOB', desc: 'Visi, misi & transparansi organisasi', icon: Info, route: 'tentang' },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader title="Profil Anggota" onBack={() => onNavigate('beranda')} />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <section className="bg-gradient-to-br from-[#006B4F] to-[#008A58] text-white rounded-3xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <SOBLogoMark className="w-10 h-10" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-extrabold truncate">{profile.name}</h2>
            <p className="text-xs text-[#F2DB7C] font-mono">{profile.memberNumber}</p>
            <p className="text-xs text-white/85 mt-0.5">{ROLE_LABELS[profile.role]} · Status {profile.status}</p>
          </div>
        </section>

        {isStaffRole(profile.role) && (
          <button
            onClick={() => onNavigate('admin')}
            className="w-full bg-[#EAF4EF] border border-[#008A58]/30 rounded-2xl p-4 flex items-center justify-between gap-3 hover:bg-[#dceee4] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 text-left">
              <span className="w-10 h-10 rounded-xl bg-[#006B4F] text-white flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </span>
              <div>
                <div className="text-sm font-extrabold text-[#006B4F]">Dashboard Pengurus & Admin</div>
                <div className="text-xs text-[#3F574E]">
                  Kelola anggota, verifikasi donasi, program, penyaluran & audit log
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#006B4F]" />
          </button>
        )}

        <div className="flex justify-start empty:hidden">
          <PWAInstallButton variant="primary" />
        </div>

        <section className="bg-white rounded-3xl divide-y divide-[#EDF3EF] shadow-sm overflow-hidden">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.route}
                onClick={() => onNavigate(item.route)}
                className="w-full p-4 flex items-center gap-3 hover:bg-[#F9FCFA] transition-colors text-left cursor-pointer"
              >
                <span className="w-10 h-10 rounded-xl bg-[#EAF4EF] text-[#006B4F] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#0B2230]">{item.label}</div>
                  <div className="text-xs text-[#52675E] truncate">{item.desc}</div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#52675E]" />
              </button>
            );
          })}
        </section>

        <button
          onClick={onLogOut}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-red-200 bg-white text-red-700 hover:bg-red-50 py-3 text-sm font-bold cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Keluar dari Akun
        </button>
      </main>
    </div>
  );
};

export const DonationHistoryPage: React.FC<{
  donations: Donation[];
  onSelect: (donation: Donation) => void;
  onBack: () => void;
}> = ({ donations, onSelect, onBack }) => (
  <div className="min-h-screen bg-[#F5F7F6] pb-24">
    <SubPageHeader title="Riwayat Donasi" subtitle={`${donations.length} transaksi tercatat`} onBack={onBack} />
    <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 space-y-3">
      {donations.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center shadow-sm">
          <p className="text-sm font-bold text-[#0B2230]">Belum ada riwayat donasi.</p>
          <p className="text-xs text-[#52675E] mt-1">
            Setiap donasi yang Anda buat akan muncul beserta nomor referensi dan bukti transaksi.
          </p>
        </div>
      ) : (
        donations.map((d) => {
          const meta = PAYMENT_STATUS_META[d.paymentStatus];
          return (
            <button
              key={d.id}
              onClick={() => onSelect(d)}
              className="w-full bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow text-left flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#0B2230] truncate">{d.programTitle}</div>
                <div className="text-xs text-[#52675E] mt-0.5">
                  {d.paymentReference} · {formatDateTimeID(d.createdAt)}
                </div>
                <span className={`mt-2 inline-block text-[11px] font-bold px-2 py-0.5 rounded-full border ${meta.colorClass}`}>
                  {meta.label}
                </span>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-extrabold text-[#006B4F] tabular-nums">
                  {formatRupiah(d.amount)}
                </div>
                <div className="text-[11px] text-[#52675E] mt-0.5">{d.paymentMethod}</div>
              </div>
            </button>
          );
        })
      )}
    </main>
  </div>
);

export const NotificationsPage: React.FC<{
  notifications: SOBNotification[];
  monthlyStatus: 'lunas' | 'menunggu' | 'belum';
  onPayNow: () => void;
  onRefresh: () => Promise<void>;
  onBack: () => void;
}> = ({ notifications, monthlyStatus, onPayNow, onRefresh, onBack }) => {
  const [deviceNotifMsg, setDeviceNotifMsg] = useState('');
  const [perm, setPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const monthLabel = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const handleEnableDeviceNotif = async () => {
    setDeviceNotifMsg('');
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setDeviceNotifMsg('Browser ini tidak mendukung notifikasi perangkat.');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPerm(result);
      if (result === 'granted') {
        new Notification(`Pengingat Donasi SOB — ${monthLabel}`, {
          body:
            monthlyStatus === 'lunas'
              ? `Terima kasih! Kewajiban donasi bulan ${monthLabel} sudah terverifikasi.`
              : `Kewajiban donasi rutin bulan ${monthLabel} minimal Rp 5.000 sudah dapat ditunaikan.`,
          icon: '/pwa-192x192.png',
        });
        setDeviceNotifMsg('Notifikasi perangkat berhasil diaktifkan.');
      } else {
        setDeviceNotifMsg('Izin notifikasi ditolak. Anda tetap bisa melihat pengingat di halaman ini.');
      }
    } catch {
      setDeviceNotifMsg('Tidak dapat meminta izin notifikasi pada perangkat ini.');
    }
  };

  const handleRead = async (n: SOBNotification) => {
    if (n.isRead) return;
    await markNotificationRead(n.id);
    await onRefresh();
  };

  const handleDelete = async (id: string) => {
    await deleteNotificationItem(id);
    await onRefresh();
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader title="Notifikasi" subtitle="Pengingat donasi Rp 5.000/bulan & pembaruan SOB" onBack={onBack} />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {/* Kartu Status Kewajiban Donasi Bulanan Rp 5.000 */}
        <section
          className={`rounded-3xl p-5 shadow-sm border ${
            monthlyStatus === 'lunas'
              ? 'bg-[#EAF4EF] border-[#008A58]/30'
              : monthlyStatus === 'menunggu'
              ? 'bg-amber-50 border-amber-200'
              : 'bg-white border-[#D4E2DA]'
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                monthlyStatus === 'lunas'
                  ? 'bg-[#008A58] text-white'
                  : monthlyStatus === 'menunggu'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-[#EAF4EF] text-[#006B4F]'
              }`}
            >
              {monthlyStatus === 'lunas' ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : monthlyStatus === 'menunggu' ? (
                <Clock className="w-6 h-6" />
              ) : (
                <BellRing className="w-6 h-6" />
              )}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-extrabold text-[#0B2230]">
                Kewajiban Donasi {monthLabel}
              </div>
              <p className="text-xs text-[#3F574E] mt-1 leading-relaxed">
                {monthlyStatus === 'lunas'
                  ? 'Terima kasih! Donasi bulanan minimal Rp 5.000 Anda untuk bulan ini sudah terverifikasi.'
                  : monthlyStatus === 'menunggu'
                  ? 'Pembayaran bulan ini sedang menunggu verifikasi pengurus SOB.'
                  : 'Pengingat bulanan: silakan tunaikan donasi rutin minimal Rp 5.000 untuk mendukung program sosial SOB.'}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {monthlyStatus === 'belum' && (
                  <button
                    onClick={onPayNow}
                    className="rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Bayar Rp 5.000 Sekarang
                  </button>
                )}
                {perm !== 'unsupported' && (
                  <button
                    onClick={handleEnableDeviceNotif}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#008A58]/40 bg-white text-[#006B4F] hover:bg-[#EAF4EF] px-3.5 py-2 text-xs font-bold cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {perm === 'granted' ? 'Kirim Tes Notifikasi' : 'Aktifkan Notifikasi Perangkat'}
                  </button>
                )}
              </div>

              {deviceNotifMsg && (
                <p className="mt-2 text-[11px] font-medium text-[#006B4F]">{deviceNotifMsg}</p>
              )}
            </div>
          </div>
        </section>

        {notifications.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center shadow-sm">
            <p className="text-sm font-bold text-[#0B2230]">Belum ada notifikasi.</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`bg-white rounded-2xl p-4 shadow-sm border ${
                n.isRead ? 'border-transparent' : 'border-[#008A58]/40 bg-[#F9FCFA]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0B2230]">{n.title}</div>
                  <p className="text-xs text-[#3F574E] mt-1 leading-relaxed">{n.message}</p>
                  <div className="mt-2 flex items-center gap-3 flex-wrap">
                    <span className="text-[11px] text-[#52675E]">{formatDateTimeID(n.createdAt)}</span>
                    {n.type === 'pengingat' && monthlyStatus === 'belum' && (
                      <button
                        onClick={onPayNow}
                        className="text-[11px] font-bold text-[#008A58] hover:underline cursor-pointer"
                      >
                        Bayar Rp 5.000 →
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!n.isRead && (
                    <button
                      onClick={() => handleRead(n)}
                      aria-label="Tandai sudah dibaca"
                      className="p-2 rounded-full text-[#008A58] hover:bg-[#EAF4EF] cursor-pointer"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(n.id)}
                    aria-label="Hapus notifikasi"
                    className="p-2 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
};

export const SettingsPage: React.FC<{
  profile: SOBUser;
  onUpdated: () => Promise<void>;
  onBack: () => void;
}> = ({ profile, onUpdated, onBack }) => {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone || '');
  const [address, setAddress] = useState(profile.address || '');
  const [waConsent, setWaConsent] = useState(Boolean(profile.whatsappConsent));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await updateOwnProfile(profile.uid, profile.cardCode, {
        name,
        phone,
        address,
        whatsappConsent: waConsent,
      });
      await onUpdated();
      setMsg('Profil berhasil diperbarui.');
    } catch (err) {
      setMsg(parseFirestoreErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] pb-24">
      <SubPageHeader title="Pengaturan Akun" onBack={onBack} />
      <main className="max-w-lg mx-auto px-4 sm:px-6 pt-5">
        <form onSubmit={handleSave} className="bg-white rounded-3xl p-5 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#3F574E] mb-1">Nama Lengkap</label>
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
            <label className="block text-xs font-bold text-[#3F574E] mb-1">Nomor WhatsApp</label>
            <input
              type="tel"
              maxLength={24}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-2xl border border-[#D4E2DA] px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#3F574E] mb-1">Alamat</label>
            <textarea
              rows={2}
              maxLength={300}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-2xl border border-[#D4E2DA] px-4 py-2.5 text-sm"
            />
          </div>
          <label className="flex items-start gap-2.5 text-xs text-[#3F574E] cursor-pointer">
            <input
              type="checkbox"
              checked={waConsent}
              onChange={(e) => setWaConsent(e.target.checked)}
              className="mt-0.5 accent-[#008A58]"
            />
            <span>Izinkan pengingat donasi rutin melalui layanan WhatsApp resmi bila tersedia.</span>
          </label>
          {msg && <p className="text-xs font-medium text-[#006B4F]">{msg}</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-[#008A58] hover:bg-[#006B4F] text-white py-3 text-sm font-bold disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </form>
      </main>
    </div>
  );
};

export const AboutPage: React.FC<{
  appConfig: AppConfig | null;
  onNavigate: (route: AppRoute) => void;
}> = ({ appConfig, onNavigate }) => (
  <div className="min-h-screen bg-[#F5F7F6] pb-24">
    <SubPageHeader title="Tentang SOB" subtitle="Soul of Brother" onBack={() => onNavigate('beranda')} />
    <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
      <div className="bg-gradient-to-br from-[#006B4F] to-[#008A58] text-white rounded-3xl p-6 text-center space-y-2 shadow-sm">
        <SOBLogoMark className="w-16 h-16 mx-auto" />
        <h2 className="text-2xl font-extrabold">SOB — Soul of Brother</h2>
        <p className="text-sm text-[#F2DB7C] font-semibold">"Bersama Berbagi, Menebar Manfaat"</p>
      </div>

      <section className="bg-white rounded-3xl p-5 shadow-sm space-y-3 text-sm text-[#3F574E] leading-relaxed">
        <h3 className="font-extrabold text-[#0B2230]">Misi Kami</h3>
        <p>
          Soul of Brother (SOB) adalah organisasi sosial yang menghimpun donasi masyarakat secara transparan, aman, dan berkelanjutan—melalui donasi rutin minimal Rp 5.000 per bulan maupun donasi sekali bayar.
        </p>
        <ul className="list-disc list-inside space-y-1">
          <li>Pencatatan pemasukan dan pengeluaran yang dapat diaudit.</li>
          <li>Perlindungan penuh atas data pribadi donatur.</li>
          <li>Penyaluran terukur untuk pangan, pendidikan, rumah layak, kesehatan, dan tanggap bencana.</li>
        </ul>
      </section>

      <section className="bg-white rounded-3xl p-5 shadow-sm space-y-2 text-sm text-[#3F574E]">
        <h3 className="font-extrabold text-[#0B2230]">Kontak Resmi</h3>
        <p>Email: {appConfig?.orgEmail || 'Belum dikonfigurasi'}</p>
        <p>WhatsApp: {appConfig?.orgPhone || 'Belum dikonfigurasi'}</p>
        <p>Alamat: {appConfig?.orgAddress || 'Indonesia'}</p>
      </section>
    </main>
  </div>
);
