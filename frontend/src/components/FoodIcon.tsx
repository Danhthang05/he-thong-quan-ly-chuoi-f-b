import React from 'react';

interface FoodIconProps {
  name?: string;
  imageUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-14 h-14',
};

function detectKind(name = ''): 'pho' | 'com' | 'roll' | 'banhmi' | 'drink' | 'default' {
  const n = name.toLowerCase();
  if (n.includes('phở') || n.includes('pho') || n.includes('bún') || n.includes('bun') || n.includes('mì') || n.includes('mi ') || n.includes('hủ tiếu') || n.includes('soup')) {
    return 'pho';
  }
  if (n.includes('cơm') || n.includes('com') || n.includes('tấm') || n.includes('sườn') || n.includes('rice')) {
    return 'com';
  }
  if (n.includes('gỏi') || n.includes('cuốn') || n.includes('nem') || n.includes('chả') || n.includes('roll') || n.includes('khai vị')) {
    return 'roll';
  }
  if (n.includes('bánh mì') || n.includes('banh mi') || n.includes('bánh') || n.includes('bread') || n.includes('sandwich')) {
    return 'banhmi';
  }
  if (n.includes('trà') || n.includes('cà phê') || n.includes('cafe') || n.includes('coffee') || n.includes('latte') || n.includes('nước') || n.includes('sinh tố') || n.includes('soda') || n.includes('đá') || n.includes('drink') || n.includes('bạc xỉu') || n.includes('matcha')) {
    return 'drink';
  }
  return 'default';
}

export const FoodIcon: React.FC<FoodIconProps> = ({ name, imageUrl, size = 'md', className = '' }) => {
  const sz = SIZE_MAP[size];
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`${sz} rounded-full overflow-hidden shrink-0 border-2 border-kf-creamDeep bg-white ${className}`}>
        <img
          src={imageUrl}
          alt={name || 'Món ăn'}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  const kind = detectKind(name);

  if (kind === 'pho') {
    return (
      <svg viewBox="0 0 64 64" className={`${sz} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#CE871A" stroke="#FFFFFF" strokeWidth="3" />
        <path d="M14 35c5-6 11 4 17-2s11 6 19 0" fill="none" stroke="#FFE39E" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M16 42c6-5 12 4 18-1s10 5 15 0" fill="none" stroke="#FFE39E" strokeWidth="3.2" strokeLinecap="round" />
        <rect x="20" y="18" width="13" height="10" rx="2" fill="#7D3B18" transform="rotate(-12 26 23)" />
        <circle cx="43" cy="24" r="4.5" fill="#0E7647" />
        <circle cx="37" cy="17" r="3" fill="#C0321B" />
      </svg>
    );
  }

  if (kind === 'com') {
    return (
      <svg viewBox="0 0 64 64" className={`${sz} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#199E89" strokeWidth="3.5" />
        <circle cx="25" cy="31" r="10" fill="#F9F2E2" />
        <ellipse cx="40" cy="28" rx="9" ry="7" fill="#7D3B18" transform="rotate(14 40 28)" />
        <circle cx="28" cy="44" r="5" fill="#FFCA40" />
        <circle cx="41" cy="42" r="4" fill="#0E7647" />
        <circle cx="19" cy="43" r="3.5" fill="#C0321B" />
      </svg>
    );
  }

  if (kind === 'roll') {
    return (
      <svg viewBox="0 0 64 64" className={`${sz} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="#FFFFFF" stroke="#0E7647" strokeWidth="3.5" />
        <rect x="18" y="19" width="8" height="24" rx="4" fill="#FDF3DF" stroke="#E5C99A" strokeWidth="1" transform="rotate(-12 22 31)" />
        <rect x="28" y="18" width="8" height="26" rx="4" fill="#FDF3DF" stroke="#E5C99A" strokeWidth="1" transform="rotate(-4 32 31)" />
        <rect x="38" y="19" width="8" height="24" rx="4" fill="#FDF3DF" stroke="#E5C99A" strokeWidth="1" transform="rotate(6 42 31)" />
        <line x1="21" y1="26" x2="23" y2="36" stroke="#D95338" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="31" y1="25" x2="32" y2="37" stroke="#D95338" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="42" y1="26" x2="41" y2="36" stroke="#D95338" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'banhmi') {
    return (
      <svg viewBox="0 0 64 64" className={`${sz} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#C0321B" />
        <ellipse cx="32" cy="33" rx="20" ry="11.5" fill="#E39A27" transform="rotate(-18 32 33)" />
        <path d="M18 36c6-7 18-10 28-8" fill="none" stroke="#F8D26E" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M21 37c4-4 15-7 22-6" fill="none" stroke="#0E7647" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'drink') {
    return (
      <svg viewBox="0 0 64 64" className={`${sz} shrink-0 ${className}`} aria-hidden="true">
        <circle cx="32" cy="32" r="29" fill="#E8F2FC" stroke="#1663A8" strokeWidth="3.5" />
        <path d="M22 22h20l-3 26H25L22 22z" fill="#6F3E1D" />
        <path d="M21 22h22" stroke="#1663A8" strokeWidth="3" strokeLinecap="round" />
        <path d="M35 12l-3 14" stroke="#FF8420" strokeWidth="3" strokeLinecap="round" />
        <rect x="26" y="28" width="6" height="6" rx="1.5" fill="#FFFFFF" opacity="0.7" />
        <rect x="33" y="34" width="5" height="5" rx="1.5" fill="#FFFFFF" opacity="0.55" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={`${sz} shrink-0 ${className}`} aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="#FFF2D6" stroke="#FF8420" strokeWidth="3.5" />
      <circle cx="32" cy="32" r="14" fill="#FFFFFF" />
      <circle cx="28" cy="29" r="5" fill="#C0321B" />
      <circle cx="37" cy="35" r="4.5" fill="#0E7647" />
      <circle cx="37" cy="26" r="3.5" fill="#FFCA40" />
    </svg>
  );
};

export const HeroBowlDecoration: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 220 180" className={className} aria-hidden="true">
    <circle cx="155" cy="40" r="88" fill="#FFFFFF" />
    <circle cx="155" cy="40" r="76" fill="#CE871A" />
    <path d="M100 58c16-20 34 10 52-6s32 16 54-2" fill="none" stroke="#FFE39E" strokeWidth="9" strokeLinecap="round" />
    <path d="M108 82c16-16 32 12 48-2s30 14 44-4" fill="none" stroke="#FFE39E" strokeWidth="8" strokeLinecap="round" />
    <rect x="112" y="16" width="32" height="22" rx="4" fill="#7D3B18" transform="rotate(-14 128 27)" />
    <circle cx="174" cy="28" r="11" fill="#0E7647" />
    <circle cx="192" cy="14" r="8" fill="#C0321B" />
    <circle cx="62" cy="142" r="44" fill="#FFFFFF" />
    <circle cx="62" cy="142" r="38" fill="#FFFFFF" stroke="#199E89" strokeWidth="6" />
    <circle cx="52" cy="140" r="13" fill="#F9F2E2" />
    <ellipse cx="74" cy="134" rx="12" ry="10" fill="#7D3B18" transform="rotate(14 74 134)" />
    <circle cx="58" cy="158" r="7" fill="#FFCA40" />
    <circle cx="76" cy="156" r="5" fill="#0E7647" />
  </svg>
);
