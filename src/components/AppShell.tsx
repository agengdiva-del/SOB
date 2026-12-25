import React from 'react';
import {
  Bell,
  Home,
  Heart,
  CalendarSync,
  FileText,
  User,
  ArrowLeft,
} from 'lucide-react';
import type { AppRoute } from '../lib/types';
import { MosqueSilhouette, SOBLogoMark } from './Brand';
import { PWAInstallButton } from './PWAComponents';

interface HomeHeaderProps {
  unreadCount: number;
  onNotifications: () => void;
  onProfile: () => void;
  onHome: () => void;
}

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  unreadCount,
  onNotifications,
  onProfile,
  onHome,
}) => {
  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-[#005B42] via-[#006B4F] to-[#008A58] text-white">
      {/* Subtle golden mosque silhouette on right */}
      <MosqueSilhouette className="pointer-events-none absolute right-0 bottom-4 h-[112px] w-[72%] max-w-[460px] opacity-90" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5 pb-9 sm:pb-10">
        <div className="flex items-start justify-between gap-4">
          <button
            onClick={onHome}
            className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2DB7C] rounded-xl"
          >
            <SOBLogoMark className="w-11 h-11 sm:w-14 sm:h-14 shrink-0" />
            <div>
              <div className="text-[26px] sm:text-[32px] font-extrabold tracking-tight leading-none text-white">
                SOB
              </div>
              <div className="text-[12px] sm:text-[14px] font-semibold text-white/95 tracking-tight mt-0.5 leading-none">
                Soul of Brother
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 pt-1">
            <div className="hidden sm:block">
              <PWAInstallButton variant="light" />
            </div>
            <button
              onClick={onNotifications}
              aria-label="Notifikasi"
              className="relative min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white hover:bg-white/15 transition-colors cursor-pointer"
            >
              <Bell className="w-6 h-6" strokeWidth={2.1} />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#EF4444] ring-2 ring-[#006B4F]" />
              )}
            </button>
            <button
              onClick={onProfile}
              aria-label="Profil Anggota"
              className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer hover:bg-white/15 transition-colors"
            >
              <span className="w-8 h-8 rounded-full bg-white text-[#006B4F] flex items-center justify-center shadow-sm">
                <User className="w-5 h-5" strokeWidth={2.4} />
              </span>
            </button>
          </div>
        </div>

        <div className="mt-2 sm:mt-1 flex justify-end pr-1 sm:pr-2">
          <p className="text-[12.5px] sm:text-[14px] font-medium text-white/95 text-right leading-snug max-w-[200px] sm:max-w-none">
            Organisasi Pengumpulan Donasi Sosial
          </p>
        </div>
      </div>

      {/* Curved golden arc wave separating header from canvas — matches mockup */}
      <svg
        viewBox="0 0 1440 76"
        className="absolute bottom-[-1px] left-0 right-0 w-full h-[30px] sm:h-[42px] pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,18 Q520,86 1440,8 L1440,76 L0,76 Z"
          fill="#E5CD67"
        />
        <path
          d="M0,26 Q520,90 1440,14 L1440,76 L0,76 Z"
          fill="#F5F7F6"
        />
      </svg>
    </header>
  );
};

interface SubPageHeaderProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
}

export const SubPageHeader: React.FC<SubPageHeaderProps> = ({
  title,
  subtitle,
  onBack,
  rightSlot,
}) => (
  <header className="sticky top-0 z-30 bg-[#006B4F] text-white shadow-sm">
    <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          onClick={onBack}
          aria-label="Kembali"
          className="min-w-[44px] min-h-[44px] -ml-1 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-[16px] sm:text-[17px] font-bold truncate leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11px] text-white/80 truncate leading-tight">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  </header>
);

interface BottomNavProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const NAV_ITEMS: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number; fill?: string }> }[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'donasi', label: 'Donasi', icon: Heart },
  { id: 'donasi-rutin', label: 'Donasi Rutin', icon: CalendarSync },
  { id: 'laporan', label: 'Laporan', icon: FileText },
  { id: 'profil', label: 'Profil', icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({ currentRoute, onNavigate }) => {
  const resolveActive = (itemId: AppRoute): boolean => {
    if (currentRoute === itemId) return true;
    if (itemId === 'beranda' && (currentRoute === 'program' || currentRoute === 'program-detail' || currentRoute === 'tentang' || currentRoute === 'notifikasi')) {
      return true;
    }
    if (itemId === 'donasi' && (currentRoute === 'pembayaran' || currentRoute === 'status-pembayaran' || currentRoute === 'bukti-donasi')) {
      return true;
    }
    if (itemId === 'profil' && (currentRoute === 'kartu-anggota' || currentRoute === 'riwayat' || currentRoute === 'pengaturan' || currentRoute === 'admin' || currentRoute === 'verifikasi-kartu' || currentRoute === 'login' || currentRoute === 'register')) {
      return true;
    }
    return false;
  };

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E1E9E5] shadow-[0_-4px_20px_rgba(0,107,79,0.06)] pb-safe"
    >
      <div className="max-w-5xl mx-auto grid grid-cols-5 h-[62px]">
        {NAV_ITEMS.map((item) => {
          const active = resolveActive(item.id);
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap px-1 ${
                active ? 'text-[#008A58]' : 'text-[#52675E] hover:text-[#006B4F]'
              }`}
            >
              <Icon
                className="w-[22px] h-[22px]"
                strokeWidth={active ? 2.4 : 1.9}
                fill={active && (item.id === 'beranda' || item.id === 'donasi') ? 'currentColor' : 'none'}
              />
              <span className={`text-[11px] leading-none tracking-tight ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
