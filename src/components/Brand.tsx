import React from 'react';
import {
  Utensils,
  BookOpen,
  Home,
  HeartPulse,
  ShieldAlert,
  HandHeart,
} from 'lucide-react';
import type { ProgramCategory } from '../lib/types';

export const SOBLogoMark: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 120 110" className={className} fill="none" aria-label="Logo SOB Soul of Brother">
    <defs>
      <linearGradient id="sobGoldGrad" x1="0" y1="0" x2="120" y2="100" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F4E07C" />
        <stop offset="100%" stopColor="#CFA72C" />
      </linearGradient>
    </defs>
    {/* Two head dots forming people inside the heart */}
    <circle cx="31" cy="14" r="7.5" fill="url(#sobGoldGrad)" />
    <circle cx="89" cy="14" r="7.5" fill="url(#sobGoldGrad)" />
    {/* Heart outer arms */}
    <path
      d="M17 50C10 34 19 18 35 18C46 18 54 27 60 36C66 27 74 18 85 18C101 18 110 34 103 50C100 57 95 64 89 70"
      stroke="url(#sobGoldGrad)"
      strokeWidth="12"
      strokeLinecap="round"
    />
    {/* Crisp white handshake inside heart */}
    <path
      d="M27 59L44 43C48 39 55 40 59 44L72 56C76 60 76 66 72 70L57 85"
      stroke="#FFFFFF"
      strokeWidth="8.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M93 59L76 43C71 39 63 39 57 45L45 57C42 60 42 64 45 67C48 70 52 70 55 67L62 60"
      stroke="#FFFFFF"
      strokeWidth="8.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M36 74L49 87M44 68L57 81M64 78L75 67"
      stroke="#FFFFFF"
      strokeWidth="7.5"
      strokeLinecap="round"
    />
    <path
      d="M27 59L57 89C59 91 61 91 63 89L91 61"
      stroke="url(#sobGoldGrad)"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.35"
    />
  </svg>
);

export const MosqueSilhouette: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 360 110"
    className={className}
    fill="none"
    preserveAspectRatio="xMaxYMax slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="mosqueGold" x1="0" y1="0" x2="360" y2="110" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#9ED26B" stopOpacity="0.22" />
        <stop offset="55%" stopColor="#D4AF37" stopOpacity="0.58" />
        <stop offset="100%" stopColor="#F2DB7C" stopOpacity="0.72" />
      </linearGradient>
    </defs>
    <path
      d="M0 110 L0 100 Q50 96 85 88 L85 72 Q95 54 105 72 L105 84 L120 84 L120 50 L124 38 L128 50 L128 84 L145 84 Q158 58 171 84 L182 84 L182 40 L186 24 L190 40 L190 80 Q204 52 222 44 L222 14 L225 4 L228 14 L228 44 Q248 52 260 80 L268 80 Q282 54 298 80 L312 80 L312 46 L316 32 L320 46 L320 76 Q340 72 360 68 L360 110 Z"
      fill="url(#mosqueGold)"
    />
    {/* Tiny crescent finial on main dome */}
    <path
      d="M225 12 A6 6 0 1 1 229 22 A4.5 4.5 0 1 0 225 12 Z"
      fill="#F2DB7C"
      opacity="0.85"
    />
  </svg>
);

export const CategoryIcon: React.FC<{ category: ProgramCategory; className?: string }> = ({
  category,
  className = 'w-4 h-4',
}) => {
  switch (category) {
    case 'pangan':
      return <Utensils className={className} />;
    case 'pendidikan':
      return <BookOpen className={className} />;
    case 'rumah':
      return <Home className={className} />;
    case 'kesehatan':
      return <HeartPulse className={className} />;
    case 'bencana':
      return <ShieldAlert className={className} />;
    default:
      return <HandHeart className={className} />;
  }
};

export const ProgramVisual: React.FC<{
  imageKey: ProgramCategory;
  title: string;
  className?: string;
}> = ({ imageKey, title, className = 'w-full h-full object-cover' }) => {
  const [imgError, setImgError] = React.useState(false);

  const srcMap: Partial<Record<ProgramCategory, string>> = {
    pangan: '/assets/images/prog_pangan.jpg',
    pendidikan: '/assets/images/prog_pendidikan.jpg',
    rumah: '/assets/images/prog_bedah_rumah.jpg',
  };

  const src = srcMap[imageKey];

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={className}
      />
    );
  }

  const themeMap: Record<ProgramCategory, string> = {
    pangan: 'from-[#006B4F] to-[#0E8F63]',
    pendidikan: 'from-[#0A5E4B] to-[#1D8C6D]',
    rumah: 'from-[#165A43] to-[#2B8A68]',
    kesehatan: 'from-[#006B4F] to-[#0A9D73]',
    bencana: 'from-[#0B513E] to-[#1F7A5D]',
    lainnya: 'from-[#005B43] to-[#15835F]',
  };

  return (
    <div
      className={`w-full h-full bg-gradient-to-br ${themeMap[imageKey]} flex items-center justify-center relative overflow-hidden`}
      role="img"
      aria-label={title}
    >
      <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-[#D4AF37]/20" />
      <div className="absolute -left-4 -top-4 w-20 h-20 rounded-full bg-white/10" />
      <CategoryIcon category={imageKey} className="w-10 h-10 text-white/90 relative z-10" />
    </div>
  );
};
